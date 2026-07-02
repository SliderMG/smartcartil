
CREATE TABLE public.shopping_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('market','supermarket','general')),
  name TEXT NOT NULL,
  quantity TEXT,
  note TEXT,
  is_purchased BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.shopping_items TO authenticated;
GRANT ALL ON public.shopping_items TO service_role;

ALTER TABLE public.shopping_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users select own items" ON public.shopping_items FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users insert own items" ON public.shopping_items FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users update own items" ON public.shopping_items FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users delete own items" ON public.shopping_items FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX shopping_items_user_cat_idx ON public.shopping_items(user_id, category, is_purchased, created_at DESC);

CREATE OR REPLACE FUNCTION public.tg_update_updated_at() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER shopping_items_updated_at BEFORE UPDATE ON public.shopping_items
FOR EACH ROW EXECUTE FUNCTION public.tg_update_updated_at();
