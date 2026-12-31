ALTER TABLE public.households ADD COLUMN shopping_finished_at timestamptz, ADD COLUMN shopping_finished_by uuid, ADD COLUMN shopping_finished_name text;
CREATE OR REPLACE FUNCTION public.set_shopping_completion(_household_id uuid, _finished boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_household_member(_household_id) THEN RAISE EXCEPTION 'Unauthorized'; END IF;
 IF _finished THEN
 UPDATE public.households SET shopping_finished_at=now(), shopping_finished_by=auth.uid(), shopping_finished_name=coalesce(nullif(auth.jwt()->'user_metadata'->>'name',''), nullif(auth.jwt()->'user_metadata'->>'full_name',''), 'אחד מבני המשפחה') WHERE id=_household_id AND shopping_finished_at IS NULL;
 ELSE
 UPDATE public.households SET shopping_finished_at=NULL, shopping_finished_by=NULL, shopping_finished_name=NULL WHERE id=_household_id;
 END IF;
END; $$;
REVOKE ALL ON FUNCTION public.set_shopping_completion(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_shopping_completion(uuid, boolean) TO authenticated;
ALTER PUBLICATION supabase_realtime ADD TABLE public.households;