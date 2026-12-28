create table public.themes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  thumbnail_url text not null,
  price integer not null check (price > 0),
  is_active boolean not null default true
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  theme_id uuid not null references public.themes(id),
  slug text not null unique check (
    length(slug) between 3 and 64 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and slug not in ('api', 'auth', 'dashboard', 'login', 'daftar', 'tema', 'demo')
  ),
  status text not null default 'draft' check (status in ('draft', 'pending_payment', 'active', 'expired')),
  content_json jsonb not null default '{}'::jsonb check (jsonb_typeof(content_json) = 'object'),
  created_at timestamptz not null default now(),
  published_at timestamptz
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  merchant_order_id text not null unique,
  duitku_reference text,
  payment_method text not null check (payment_method in ('BC', 'M2', 'I1', 'BR', 'NQ')),
  amount integer not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  paid_at timestamptz,
  expires_at timestamptz not null,
  va_number text,
  qr_string text,
  payment_url text,
  last_checked_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 100),
  phone_number text check (phone_number ~ '^[0-9]{8,15}$'),
  wa_sent_status boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_name text not null check (length(btrim(guest_name)) between 1 and 100),
  attendance text not null check (attendance in ('hadir', 'tidak_hadir')),
  guest_count integer not null,
  message text not null default '' check (length(message) <= 500),
  created_at timestamptz not null default now(),
  check ((attendance = 'hadir' and guest_count between 1 and 10)
      or (attendance = 'tidak_hadir' and guest_count = 0))
);

create index invitations_owner_idx on public.invitations(user_id, created_at desc);
create index transactions_invitation_idx on public.transactions(invitation_id, created_at desc);
create unique index transactions_one_pending_idx on public.transactions(invitation_id) where status = 'pending';
create index guests_invitation_idx on public.guests(invitation_id, created_at desc);
create index rsvps_invitation_idx on public.rsvps(invitation_id, created_at desc);

alter table public.themes enable row level security;
alter table public.invitations enable row level security;
alter table public.transactions enable row level security;
alter table public.guests enable row level security;
alter table public.rsvps enable row level security;

revoke all on public.themes, public.invitations, public.transactions, public.guests, public.rsvps from anon, authenticated;
grant select on public.themes to anon, authenticated;
grant select on public.invitations, public.transactions, public.rsvps to authenticated;
grant insert (id, theme_id, slug, content_json), update (theme_id, slug, content_json) on public.invitations to authenticated;
grant select, insert, update, delete on public.guests to authenticated;
grant all on public.themes, public.invitations, public.transactions, public.guests, public.rsvps to service_role;

create function public.owns_theme_invitation(theme uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.invitations i where i.theme_id = theme and i.user_id = auth.uid());
$$;
revoke execute on function public.owns_theme_invitation(uuid) from public, anon;
grant execute on function public.owns_theme_invitation(uuid) to authenticated;

create policy "Read public catalog" on public.themes for select to anon using (is_active);
create policy "Read creator catalog" on public.themes for select to authenticated
  using (is_active or public.owns_theme_invitation(id));
create policy "Read owned invitations" on public.invitations for select to authenticated using (user_id = (select auth.uid()));
create policy "Create draft" on public.invitations for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'draft'
    and exists (select 1 from public.themes t where t.id = theme_id and t.is_active));
create policy "Edit owned invitations" on public.invitations for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Read owned transactions" on public.transactions for select to authenticated
  using (exists (select 1 from public.invitations i where i.id = invitation_id and i.user_id = (select auth.uid())));
create policy "Manage owned guests" on public.guests for all to authenticated
  using (exists (select 1 from public.invitations i where i.id = invitation_id and i.user_id = (select auth.uid())))
  with check (exists (select 1 from public.invitations i where i.id = invitation_id and i.user_id = (select auth.uid())));
create policy "Read owned RSVPs" on public.rsvps for select to authenticated
  using (exists (select 1 from public.invitations i where i.id = invitation_id and i.user_id = (select auth.uid())));

-- Keep draft photos private. Public pages sign only photo paths under the invitation owner's prefix.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invitation-photos', 'invitation-photos', false, 249999, array['image/webp']);
create policy "Read owned photos" on storage.objects for select to authenticated
  using (bucket_id = 'invitation-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Upload owned photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'invitation-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create function public.slug_available(candidate text, editing uuid default null) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (
    select 1 from public.invitations
    where slug = candidate and (editing is null or id <> editing or user_id <> auth.uid())
  );
$$;

create function public.begin_checkout(owner_id uuid, invite_id uuid, order_id text, method text)
returns public.transactions language plpgsql security definer set search_path = '' as $$
declare
  invite public.invitations;
  payment public.transactions;
  theme_price integer;
begin
  select * into invite from public.invitations where id = invite_id and user_id = owner_id for update;
  if not found or invite.status = 'active' then return null; end if;
  select * into payment from public.transactions where invitation_id = invite_id and status = 'pending';
  if found then return payment; end if;
  select price into theme_price from public.themes where id = invite.theme_id and is_active;
  if theme_price is null then return null; end if;

  insert into public.transactions (invitation_id, merchant_order_id, payment_method, amount, expires_at)
    values (invite_id, order_id, method, theme_price, now() + interval '62 minutes')
    returning * into payment;
  update public.invitations set status = 'pending_payment' where id = invite_id;
  return payment;
end;
$$;

create function public.confirm_payment(order_id text, expected_amount integer, reference_id text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  payment public.transactions;
begin
  if coalesce(length(reference_id), 0) = 0 then return false; end if;
  select * into payment from public.transactions where merchant_order_id = order_id;
  if not found then return false; end if;
  perform 1 from public.invitations where id = payment.invitation_id for update;
  select * into payment from public.transactions where merchant_order_id = order_id for update;
  if not found or payment.amount <> expected_amount
     or (payment.duitku_reference is not null and payment.duitku_reference <> reference_id) then
    return false;
  end if;
  if payment.status = 'paid' then return true; end if;
  update public.transactions set status = 'paid', paid_at = now(), duitku_reference = reference_id
    where id = payment.id;
  update public.invitations set status = 'active', published_at = coalesce(published_at, now())
    where id = payment.invitation_id;
  return true;
end;
$$;

create function public.fail_payment(order_id text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  invite_id uuid;
begin
  select invitation_id into invite_id from public.transactions where merchant_order_id = order_id;
  if not found then return; end if;
  perform 1 from public.invitations where id = invite_id for update;
  update public.transactions set status = 'failed' where merchant_order_id = order_id and status = 'pending';
  if found then
    update public.invitations set status = 'draft'
      where id = invite_id and status = 'pending_payment';
  end if;
end;
$$;

revoke execute on function public.slug_available(text, uuid) from public, anon;
grant execute on function public.slug_available(text, uuid) to authenticated;
revoke execute on function public.begin_checkout(uuid, uuid, text, text), public.confirm_payment(text, integer, text), public.fail_payment(text) from public, anon, authenticated;
grant execute on function public.begin_checkout(uuid, uuid, text, text), public.confirm_payment(text, integer, text), public.fail_payment(text) to service_role;

insert into public.themes (id, name, slug, thumbnail_url, price) values
  ('9e160000-0000-4000-8000-000000000001', 'Minimalist Clean', 'minimalist-clean', '/themes/minimalist.webp', 49000),
  ('9e160000-0000-4000-8000-000000000002', 'Javanese Tradisional', 'javanese-tradisional', '/themes/javanese.webp', 69000),
  ('9e160000-0000-4000-8000-000000000003', 'Floral Modern', 'floral-modern', '/themes/floral.webp', 59000);




create function public.lock_purchased_invitation_identity() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status in ('pending_payment', 'active') and
     (old.slug is distinct from new.slug or old.theme_id is distinct from new.theme_id) then
    raise exception 'Slug dan tema terkunci selama pembayaran atau setelah aktivasi';
  end if;
  if old.theme_id is distinct from new.theme_id and not exists (
    select 1 from public.themes where id = new.theme_id and is_active
  ) then
    raise exception 'Tema tidak tersedia';
  end if;
  return new;
end;
$$;
create trigger lock_purchased_invitation_identity before update of slug, theme_id
  on public.invitations for each row execute function public.lock_purchased_invitation_identity();

create function public.submit_rsvp(target_slug text, visitor_name text, response text, party_size integer, wish text)
returns public.rsvps language plpgsql security definer set search_path = '' as $$
declare
  invite_id uuid;
  reply public.rsvps;
begin
  select id into invite_id from public.invitations where slug = target_slug and status = 'active' for share;
  if not found then raise exception 'Invitation unavailable' using errcode = 'P0002'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(invite_id::text || ':' || lower(btrim(visitor_name)), 0));
  if exists (
    select 1 from public.rsvps where invitation_id = invite_id and lower(guest_name) = lower(btrim(visitor_name))
      and created_at > now() - interval '15 seconds'
  ) then raise exception 'RSVP sent recently' using errcode = 'P0003'; end if;
  insert into public.rsvps (invitation_id, guest_name, attendance, guest_count, message)
    values (invite_id, btrim(visitor_name), response, party_size, wish) returning * into reply;
  return reply;
end;
$$;
revoke execute on function public.submit_rsvp(text, text, text, integer, text) from public, anon, authenticated;
grant execute on function public.submit_rsvp(text, text, text, integer, text) to service_role;

create unique index guests_unique_name_idx on public.guests (invitation_id, lower(btrim(name)));

