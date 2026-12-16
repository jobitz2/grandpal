-- The SQL editor and server-side code run with no signed-in user (auth.uid() is null);
-- they may set roles, screening and organizations. Signed-in non-admins still can't.
create or replace function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_admin() and (
       new.role is distinct from old.role or
       new.screening_stage is distinct from old.screening_stage or
       new.org_id is distinct from old.org_id) then
    raise exception 'Only an admin can change role, screening stage or organization';
  end if;
  return new;
end;
$$;
revoke execute on function public.guard_profile_update() from authenticated, anon, public;
