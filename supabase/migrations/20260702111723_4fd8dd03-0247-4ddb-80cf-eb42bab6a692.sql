
-- Households
CREATE TABLE public.households (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid NOT NULL,
  name text NOT NULL DEFAULT 'העגלה שלי',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.households TO authenticated;
GRANT ALL ON public.households TO service_role;
ALTER TABLE public.households ENABLE ROW LEVEL SECURITY;

-- Members (one household per user)
CREATE TABLE public.household_members (
  user_id uuid PRIMARY KEY,
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.household_members(household_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.household_members TO authenticated;
GRANT ALL ON public.household_members TO service_role;
ALTER TABLE public.household_members ENABLE ROW LEVEL SECURITY;

-- Invites
CREATE TABLE public.household_invites (
  token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days')
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.household_invites TO authenticated;
GRANT ALL ON public.household_invites TO service_role;
ALTER TABLE public.household_invites ENABLE ROW LEVEL SECURITY;

-- Helper: is caller a member of a household
CREATE OR REPLACE FUNCTION public.is_household_member(_household_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.household_members
    WHERE household_id = _household_id AND user_id = auth.uid()
  );
$$;

-- RLS policies
CREATE POLICY "members can view their households" ON public.households
  FOR SELECT USING (public.is_household_member(id));
CREATE POLICY "members can update their households" ON public.households
  FOR UPDATE USING (public.is_household_member(id)) WITH CHECK (public.is_household_member(id));

CREATE POLICY "members can view members of their households" ON public.household_members
  FOR SELECT USING (public.is_household_member(household_id));

-- No direct policies on household_invites: access only via SECURITY DEFINER RPCs.

-- Extend shopping_items with household_id
ALTER TABLE public.shopping_items ADD COLUMN household_id uuid REFERENCES public.households(id) ON DELETE CASCADE;

-- Backfill: create a personal household per existing user, add membership, set household_id on items
DO $$
DECLARE
  r record;
  new_hid uuid;
BEGIN
  FOR r IN
    SELECT DISTINCT user_id FROM public.shopping_items
    WHERE user_id NOT IN (SELECT user_id FROM public.household_members)
  LOOP
    INSERT INTO public.households (created_by) VALUES (r.user_id) RETURNING id INTO new_hid;
    INSERT INTO public.household_members (user_id, household_id) VALUES (r.user_id, new_hid);
  END LOOP;

  UPDATE public.shopping_items si
  SET household_id = hm.household_id
  FROM public.household_members hm
  WHERE hm.user_id = si.user_id AND si.household_id IS NULL;
END $$;

-- Enforce NOT NULL now that backfill is done
ALTER TABLE public.shopping_items ALTER COLUMN household_id SET NOT NULL;
CREATE INDEX ON public.shopping_items(household_id);

-- Replace old per-user RLS on shopping_items with household-based RLS
DROP POLICY IF EXISTS "users select own items" ON public.shopping_items;
DROP POLICY IF EXISTS "users insert own items" ON public.shopping_items;
DROP POLICY IF EXISTS "users update own items" ON public.shopping_items;
DROP POLICY IF EXISTS "users delete own items" ON public.shopping_items;

CREATE POLICY "household members view items" ON public.shopping_items
  FOR SELECT USING (public.is_household_member(household_id));
CREATE POLICY "household members add items" ON public.shopping_items
  FOR INSERT WITH CHECK (public.is_household_member(household_id) AND user_id = auth.uid());
CREATE POLICY "household members update items" ON public.shopping_items
  FOR UPDATE USING (public.is_household_member(household_id))
  WITH CHECK (public.is_household_member(household_id));
CREATE POLICY "household members delete items" ON public.shopping_items
  FOR DELETE USING (public.is_household_member(household_id));

-- Ensure current user has a household (creates personal one on first use)
CREATE OR REPLACE FUNCTION public.ensure_household()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE hid uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  SELECT household_id INTO hid FROM public.household_members WHERE user_id = auth.uid();
  IF hid IS NOT NULL THEN RETURN hid; END IF;
  INSERT INTO public.households (created_by) VALUES (auth.uid()) RETURNING id INTO hid;
  INSERT INTO public.household_members (user_id, household_id) VALUES (auth.uid(), hid);
  RETURN hid;
END $$;

-- Create a shareable invite for the caller's household
CREATE OR REPLACE FUNCTION public.create_household_invite()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE hid uuid; tok uuid;
BEGIN
  hid := public.ensure_household();
  INSERT INTO public.household_invites (household_id, created_by)
  VALUES (hid, auth.uid())
  RETURNING token INTO tok;
  RETURN tok;
END $$;

-- Accept an invite: move caller (and their items) to the invited household
CREATE OR REPLACE FUNCTION public.accept_household_invite(_token uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE inv record; old_hid uuid; new_hid uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  SELECT * INTO inv FROM public.household_invites
   WHERE token = _token AND expires_at > now();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'invite not found or expired';
  END IF;
  new_hid := inv.household_id;

  SELECT household_id INTO old_hid FROM public.household_members WHERE user_id = auth.uid();
  IF old_hid = new_hid THEN RETURN new_hid; END IF;

  IF old_hid IS NOT NULL THEN
    UPDATE public.shopping_items
      SET household_id = new_hid
      WHERE household_id = old_hid AND user_id = auth.uid();
    DELETE FROM public.household_members WHERE user_id = auth.uid();
    IF NOT EXISTS (SELECT 1 FROM public.household_members WHERE household_id = old_hid) THEN
      DELETE FROM public.households WHERE id = old_hid;
    END IF;
  END IF;

  INSERT INTO public.household_members (user_id, household_id)
  VALUES (auth.uid(), new_hid)
  ON CONFLICT (user_id) DO UPDATE SET household_id = EXCLUDED.household_id;

  RETURN new_hid;
END $$;

-- Realtime for shared updates
ALTER TABLE public.shopping_items REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.shopping_items;

-- updated_at trigger for households
CREATE TRIGGER households_set_updated_at
BEFORE UPDATE ON public.households
FOR EACH ROW EXECUTE FUNCTION public.tg_update_updated_at();
