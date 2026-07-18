
-- Add household_id to coupons for family sharing
ALTER TABLE public.coupons ADD COLUMN household_id uuid REFERENCES public.households(id) ON DELETE CASCADE;

-- Backfill existing coupons with the owner's household
UPDATE public.coupons c
SET household_id = hm.household_id
FROM public.household_members hm
WHERE hm.user_id = c.user_id AND c.household_id IS NULL;

-- Any orphan coupons (owner never had a household) get one
DO $$
DECLARE r record; hid uuid;
BEGIN
  FOR r IN SELECT DISTINCT user_id FROM public.coupons WHERE household_id IS NULL LOOP
    INSERT INTO public.households (created_by) VALUES (r.user_id) RETURNING id INTO hid;
    INSERT INTO public.household_members (user_id, household_id) VALUES (r.user_id, hid)
      ON CONFLICT DO NOTHING;
    UPDATE public.coupons SET household_id = hid WHERE user_id = r.user_id AND household_id IS NULL;
  END LOOP;
END $$;

ALTER TABLE public.coupons ALTER COLUMN household_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS coupons_household_id_idx ON public.coupons(household_id);

-- Replace per-user RLS with household-scoped RLS
DROP POLICY IF EXISTS "users select own coupons" ON public.coupons;
DROP POLICY IF EXISTS "users insert own coupons" ON public.coupons;
DROP POLICY IF EXISTS "users update own coupons" ON public.coupons;
DROP POLICY IF EXISTS "users delete own coupons" ON public.coupons;

CREATE POLICY "household members view coupons" ON public.coupons
  FOR SELECT USING (public.is_household_member(household_id));
CREATE POLICY "household members add coupons" ON public.coupons
  FOR INSERT WITH CHECK (public.is_household_member(household_id) AND user_id = auth.uid());
CREATE POLICY "household members update coupons" ON public.coupons
  FOR UPDATE USING (public.is_household_member(household_id))
  WITH CHECK (public.is_household_member(household_id));
CREATE POLICY "household members delete coupons" ON public.coupons
  FOR DELETE USING (public.is_household_member(household_id));

-- Storage: allow any household member to read/delete coupon images belonging to their household
DROP POLICY IF EXISTS "users read own coupon files" ON storage.objects;
DROP POLICY IF EXISTS "users delete own coupon files" ON storage.objects;
DROP POLICY IF EXISTS "users update own coupon files" ON storage.objects;

CREATE POLICY "household read coupon files" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'coupons' AND EXISTS (
      SELECT 1 FROM public.coupons c
      WHERE c.image_path = storage.objects.name
        AND public.is_household_member(c.household_id)
    )
  );

CREATE POLICY "household delete coupon files" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'coupons' AND EXISTS (
      SELECT 1 FROM public.coupons c
      WHERE c.image_path = storage.objects.name
        AND public.is_household_member(c.household_id)
    )
  );

-- Realtime for coupons so household members see live updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.coupons;
