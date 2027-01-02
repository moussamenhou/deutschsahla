-- Premium membership rows are granted by the site owner after payment clears.
-- Keep the service-role key out of the public GitHub repository and browser.
create table if not exists public.premium_memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null check (plan in ('monthly', 'yearly')),
  status text not null default 'active' check (status in ('active', 'expired', 'revoked')),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.premium_memberships enable row level security;
revoke all on public.premium_memberships from anon;
revoke insert, update, delete on public.premium_memberships from authenticated;
grant select on public.premium_memberships to authenticated;

drop policy if exists "Members can read their own membership" on public.premium_memberships;
create policy "Members can read their own membership"
  on public.premium_memberships for select to authenticated
  using (auth.uid() = user_id);

-- Create the private storage bucket. The objects in it are readable only while
-- the signed-in user has an active membership that has not expired.
insert into storage.buckets (id, name, public)
values ('premium-content', 'premium-content', false)
on conflict (id) do update set public = false;

create or replace function public.has_active_premium()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.premium_memberships m
    where m.user_id = auth.uid()
      and m.status = 'active'
      and m.expires_at > now()
  );
$$;

revoke all on function public.has_active_premium() from public;
grant execute on function public.has_active_premium() to authenticated;

drop policy if exists "Active Premium members can read premium content" on storage.objects;
create policy "Active Premium members can read premium content"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'premium-content'
    and public.has_active_premium()
  );
