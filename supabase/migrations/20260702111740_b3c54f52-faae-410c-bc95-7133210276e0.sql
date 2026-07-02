
REVOKE EXECUTE ON FUNCTION public.ensure_household() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.create_household_invite() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.accept_household_invite(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_household_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_household() TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_household_invite() TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_household_invite(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_household_member(uuid) TO authenticated;
