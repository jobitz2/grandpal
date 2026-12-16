-- Trigger functions and Supabase's own helper are not part of the app's API.
revoke execute on function public.handle_new_user() from authenticated, anon, public;
revoke execute on function public.guard_profile_update() from authenticated, anon, public;
revoke execute on function public.cancel_open_visits() from authenticated, anon, public;
revoke execute on function public.rls_auto_enable() from authenticated;
