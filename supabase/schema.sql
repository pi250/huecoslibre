-- =============================================================================
-- GAPPY · Esquema de base de datos para Supabase (Postgres 15+)
-- -----------------------------------------------------------------------------
-- Ejecuta este fichero completo en Supabase → SQL Editor (una sola vez).
-- Es idempotente en lo posible: puedes volver a ejecutarlo tras cambios.
--
-- Modelo de seguridad
--   * Todas las tablas tienen RLS activado.
--   * Los roles `anon` y `authenticated` SOLO pueden hacer SELECT (y solo sobre
--     las filas que les corresponden). No pueden hacer INSERT/UPDATE/DELETE.
--   * Toda escritura pasa por funciones RPC `security definer` que validan:
--     identidad (auth.uid()), rol, propiedad, rangos de valores, límites de uso
--     (rate limiting) y calculan en el servidor precios y PIN.
--   * El rol de un usuario (cliente / negocio) NUNCA se toma de los metadatos
--     que envía el navegador: todo registro es 'cli'; solo un administrador
--     convierte una cuenta en negocio con public.admin_make_business().
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. Limpieza de permisos por defecto
-- -----------------------------------------------------------------------------
-- Supabase concede por defecto ALL sobre las tablas nuevas de `public` a anon y
-- authenticated. Lo retiramos y damos solo lo necesario tabla a tabla.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 1. Tablas
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id                     uuid primary key references auth.users (id) on delete cascade,
  role                   text not null default 'cli' check (role in ('cli', 'biz')),
  name                   text not null check (char_length(name) between 1 and 80),
  phone                  text not null default '' check (char_length(phone) <= 20 and phone ~ '^[0-9 +()-]*$'),
  neighborhood           text not null default 'Salamanca'
                         check (neighborhood in ('Salamanca', 'Malasaña', 'Chamberí', 'Chueca', 'Retiro', 'La Latina')),
  radar_phone            text not null default '' check (char_length(radar_phone) <= 20 and radar_phone ~ '^[0-9 +()-]*$'),
  radar_cats             text[] not null default array['Peluquería', 'Estética']
                         check (cardinality(radar_cats) between 1 and 6
                                and radar_cats <@ array['Peluquería', 'Estética', 'Barbería', 'Uñas', 'Masajes', 'Fisio']),
  notif_whatsapp_urgent  boolean not null default true,
  notif_reminder30       boolean not null default true,
  notif_barrio_digest    boolean not null default false,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create table if not exists public.businesses (
  id                   uuid primary key references public.profiles (id) on delete cascade,
  name                 text not null check (char_length(name) between 1 and 80),
  address              text not null check (char_length(address) between 3 and 140),
  neighborhood         text not null default 'Salamanca'
                       check (neighborhood in ('Salamanca', 'Malasaña', 'Chamberí', 'Chueca', 'Retiro', 'La Latina')),
  default_walk_meters  integer not null default 400 check (default_walk_meters between 0 and 5000),
  default_walk_mins    integer not null default 5 check (default_walk_mins between 0 and 60),
  rating               numeric(2, 1) not null default 0 check (rating between 0 and 5),
  reviews_count        integer not null default 0 check (reviews_count >= 0),
  created_at           timestamptz not null default now()
);

-- Datos fiscales y bancarios: SOLO los ve el propio negocio.
create table if not exists public.business_billing (
  id           uuid primary key references public.businesses (id) on delete cascade,
  fiscal_name  text not null check (char_length(fiscal_name) between 2 and 120),
  cif          text not null check (cif ~ '^[A-Z0-9]{8,10}$'),
  iban         text not null check (iban ~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{10,30}$'),
  updated_at   timestamptz not null default now()
);

create table if not exists public.slots (
  id            bigint generated always as identity primary key,
  business_id   uuid not null references public.businesses (id) on delete cascade,
  cat           text not null check (cat in ('Peluquería', 'Estética', 'Barbería', 'Uñas', 'Masajes', 'Fisio')),
  service       text not null check (char_length(service) between 3 and 80),
  price         integer not null check (price between 5 and 500),
  discount      integer not null check (discount between 0 and 70),
  final_price   integer generated always as (round(price * (100 - discount) / 100.0)::integer) stored,
  duration_min  integer not null check (duration_min between 15 and 180),
  starts_at     timestamptz not null,
  capacity      integer not null default 1 check (capacity between 1 and 5),
  spots_left    integer not null check (spots_left >= 0),
  status        text not null default 'live' check (status in ('live', 'booked', 'withdrawn')),
  walk_meters   integer not null default 400 check (walk_meters between 0 and 5000),
  walk_mins     integer not null default 5 check (walk_mins between 0 and 60),
  tags          text[] not null default '{}' check (cardinality(tags) <= 12),
  stylist_name  text not null default 'Equipo del Salón' check (char_length(stylist_name) between 1 and 60),
  stylist_role  text not null default 'Especialista' check (char_length(stylist_role) <= 60),
  stylist_note  text not null default '' check (char_length(stylist_note) <= 300),
  includes      text[] not null default '{}' check (cardinality(includes) <= 8),
  created_at    timestamptz not null default now(),
  constraint spots_le_capacity check (spots_left <= capacity)
);

create table if not exists public.reviews (
  id           bigint generated always as identity primary key,
  business_id  uuid not null references public.businesses (id) on delete cascade,
  author       text not null check (char_length(author) between 1 and 40),
  rating       integer not null check (rating between 1 and 5),
  body         text not null check (char_length(body) between 1 and 500),
  created_at   timestamptz not null default now()
);

create table if not exists public.bookings (
  id            bigint generated always as identity primary key,
  slot_id       bigint not null references public.slots (id) on delete cascade,
  client_id     uuid not null references public.profiles (id) on delete cascade,
  client_name   text not null check (char_length(client_name) between 1 and 80),
  qty           integer not null default 1 check (qty = 1),
  pin           text not null check (pin ~ '^[0-9]{4}$'),
  method        text not null check (char_length(method) <= 40),
  total         integer not null check (total >= 0),
  status        text not null default 'active' check (status in ('active', 'cancelled')),
  created_at    timestamptz not null default now(),
  cancelled_at  timestamptz
);

create table if not exists public.favorites (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  slot_id     bigint not null references public.slots (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, slot_id)
);

-- Solo se guardan marca y últimos 4 dígitos. NUNCA el PAN completo ni el CVC.
create table if not exists public.payment_cards (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  brand       text not null check (brand in ('VISA', 'MASTERCARD', 'AMEX', 'CARD')),
  last4       text not null check (last4 ~ '^[0-9]{4}$'),
  exp_month   integer not null check (exp_month between 1 and 12),
  exp_year    integer not null check (exp_year between 2000 and 2100),
  created_at  timestamptz not null default now(),
  unique (user_id, brand, last4)
);

create table if not exists public.support_tickets (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  message     text not null check (char_length(message) between 5 and 2000),
  created_at  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. Índices (escalabilidad: las consultas calientes van por índice)
-- -----------------------------------------------------------------------------
create index if not exists slots_live_starts_idx on public.slots (starts_at) where status = 'live';
create index if not exists slots_business_starts_idx on public.slots (business_id, starts_at);
create index if not exists reviews_business_idx on public.reviews (business_id, created_at desc);
create index if not exists bookings_client_idx on public.bookings (client_id, created_at desc);
create index if not exists bookings_slot_idx on public.bookings (slot_id);
create unique index if not exists bookings_one_active_per_client_slot
  on public.bookings (slot_id, client_id) where status = 'active';
create index if not exists favorites_slot_idx on public.favorites (slot_id);
create index if not exists payment_cards_user_idx on public.payment_cards (user_id);
create index if not exists support_tickets_user_idx on public.support_tickets (user_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 3. Row Level Security + permisos de solo lectura
-- -----------------------------------------------------------------------------
alter table public.profiles         enable row level security;
alter table public.businesses       enable row level security;
alter table public.business_billing enable row level security;
alter table public.slots            enable row level security;
alter table public.reviews          enable row level security;
alter table public.bookings         enable row level security;
alter table public.favorites        enable row level security;
alter table public.payment_cards    enable row level security;
alter table public.support_tickets  enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.businesses, public.business_billing, public.slots,
                public.reviews, public.bookings, public.favorites, public.payment_cards,
                public.support_tickets
  to authenticated;
-- `anon` (sin sesión) no puede leer nada.

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists businesses_select_all on public.businesses;
create policy businesses_select_all on public.businesses
  for select to authenticated using (true);

drop policy if exists billing_select_own on public.business_billing;
create policy billing_select_own on public.business_billing
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists slots_select_visible on public.slots;
create policy slots_select_visible on public.slots
  for select to authenticated
  using (status <> 'withdrawn' or business_id = (select auth.uid()));

drop policy if exists reviews_select_all on public.reviews;
create policy reviews_select_all on public.reviews
  for select to authenticated using (true);

drop policy if exists bookings_select_client_or_business on public.bookings;
create policy bookings_select_client_or_business on public.bookings
  for select to authenticated
  using (
    client_id = (select auth.uid())
    or exists (
      select 1 from public.slots s
      where s.id = bookings.slot_id and s.business_id = (select auth.uid())
    )
  );

drop policy if exists favorites_select_own on public.favorites;
create policy favorites_select_own on public.favorites
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists cards_select_own on public.payment_cards;
create policy cards_select_own on public.payment_cards
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists tickets_select_own on public.support_tickets;
create policy tickets_select_own on public.support_tickets
  for select to authenticated using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- 4. Alta automática de perfil al registrarse (siempre como cliente)
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  -- raw_user_meta_data lo controla el usuario: solo usamos el nombre, saneado.
  v_name := left(btrim(coalesce(new.raw_user_meta_data ->> 'name', '')), 80);
  if v_name = '' then
    v_name := 'Usuario Gappy';
  end if;

  insert into public.profiles (id, role, name)
  values (new.id, 'cli', v_name)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 5. Utilidades internas (no expuestas por la API)
-- -----------------------------------------------------------------------------
create or replace function public._require_user()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Necesitas iniciar sesión.' using errcode = 'P0001';
  end if;
  return v_uid;
end;
$$;

create or replace function public._require_role(p_role text)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_user();
begin
  if not exists (select 1 from public.profiles where id = v_uid and role = p_role) then
    raise exception 'No tienes permiso para esta acción.' using errcode = 'P0001';
  end if;
  return v_uid;
end;
$$;

-- PIN de 4 cifras con aleatoriedad criptográfica (gen_random_uuid usa el CSPRNG).
create or replace function public._random_pin()
returns text
language sql
volatile
set search_path = ''
as $$
  select lpad(((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint % 9000) + 1000)::text, 4, '0');
$$;

create or replace function public._clean_text(p text, p_max integer)
returns text
language sql
immutable
set search_path = ''
as $$
  -- Quita caracteres de control y recorta espacios. El escapado HTML se hace al pintar.
  select left(btrim(regexp_replace(coalesce(p, ''), '[[:cntrl:]]', ' ', 'g')), p_max);
$$;

-- -----------------------------------------------------------------------------
-- 6. RPC de cliente
-- -----------------------------------------------------------------------------
create or replace function public.book_slot(p_slot_id bigint, p_method text, p_card_id bigint default null)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := public._require_role('cli');
  v_slot     public.slots%rowtype;
  v_biz      public.businesses%rowtype;
  v_card     public.payment_cards%rowtype;
  v_method   text;
  v_pin      text;
  v_booking  bigint;
  v_name     text;
begin
  -- Serializa las reservas de un mismo usuario para que el rate limit no se
  -- pueda saltar lanzando muchas peticiones en paralelo.
  perform 1 from public.profiles where id = v_uid for update;

  -- Rate limiting: evita bots que acaparen huecos.
  if (select count(*) from public.bookings
        where client_id = v_uid and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Has hecho demasiadas reservas en poco tiempo. Inténtalo más tarde.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.bookings b join public.slots s on s.id = b.slot_id
        where b.client_id = v_uid and b.status = 'active' and s.starts_at > now()) >= 5 then
    raise exception 'Ya tienes 5 citas activas. Libera alguna antes de reservar otra.' using errcode = 'P0001';
  end if;

  if p_method = 'apple_pay' then
    v_method := 'Apple Pay';
  elsif p_method = 'salon' then
    v_method := 'Pago en el salón';
  elsif p_method = 'card' then
    select * into v_card from public.payment_cards where id = p_card_id and user_id = v_uid;
    if not found then
      raise exception 'Tarjeta no válida.' using errcode = 'P0001';
    end if;
    v_method := 'Tarjeta •••• ' || v_card.last4;
  else
    raise exception 'Método de pago no válido.' using errcode = 'P0001';
  end if;

  -- Bloqueo de fila: dos clientes no pueden coger la misma última plaza.
  select * into v_slot from public.slots where id = p_slot_id for update;
  if not found or v_slot.status <> 'live' or v_slot.spots_left < 1 or v_slot.starts_at <= now() then
    raise exception 'Este hueco acaba de ocuparse.' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.bookings
               where slot_id = p_slot_id and client_id = v_uid and status = 'active') then
    raise exception 'Ya tienes este hueco reservado.' using errcode = 'P0001';
  end if;

  select name into v_name from public.profiles where id = v_uid;
  v_pin := public._random_pin();

  insert into public.bookings (slot_id, client_id, client_name, qty, pin, method, total)
  values (p_slot_id, v_uid, v_name, 1, v_pin, v_method, v_slot.final_price)
  returning id into v_booking;

  update public.slots
     set spots_left = spots_left - 1,
         status = case when spots_left - 1 <= 0 then 'booked' else 'live' end
   where id = p_slot_id;

  select * into v_biz from public.businesses where id = v_slot.business_id;

  return json_build_object(
    'booking_id', v_booking,
    'pin', v_pin,
    'method', v_method,
    'total', v_slot.final_price,
    'service', v_slot.service,
    'biz', v_biz.name,
    'address', v_biz.address,
    'starts_at', v_slot.starts_at
  );
end;
$$;

create or replace function public.cancel_booking(p_booking_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := public._require_user();
  v_booking public.bookings%rowtype;
  v_slot    public.slots%rowtype;
begin
  select * into v_booking from public.bookings
   where id = p_booking_id and client_id = v_uid and status = 'active'
   for update;
  if not found then
    raise exception 'Reserva no encontrada.' using errcode = 'P0001';
  end if;

  select * into v_slot from public.slots where id = v_booking.slot_id for update;
  if v_slot.starts_at - now() <= interval '30 minutes' then
    raise exception 'Solo puedes liberar el turno hasta 30 minutos antes.' using errcode = 'P0001';
  end if;

  update public.bookings set status = 'cancelled', cancelled_at = now() where id = v_booking.id;

  update public.slots
     set spots_left = least(capacity, spots_left + v_booking.qty),
         status = case when status = 'withdrawn' then 'withdrawn' else 'live' end
   where id = v_slot.id;
end;
$$;

create or replace function public.toggle_favorite(p_slot_id bigint)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_role('cli');
begin
  if exists (select 1 from public.favorites where user_id = v_uid and slot_id = p_slot_id) then
    delete from public.favorites where user_id = v_uid and slot_id = p_slot_id;
    return false;
  end if;

  if not exists (select 1 from public.slots where id = p_slot_id and status <> 'withdrawn') then
    raise exception 'Hueco no encontrado.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.favorites where user_id = v_uid) >= 200 then
    raise exception 'Has alcanzado el máximo de favoritos.' using errcode = 'P0001';
  end if;

  insert into public.favorites (user_id, slot_id) values (v_uid, p_slot_id);
  return true;
end;
$$;

create or replace function public.save_radar(p_phone text, p_cats text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := public._require_role('cli');
  v_phone text := public._clean_text(p_phone, 20);
begin
  if v_phone = '' or v_phone !~ '^[0-9 +()-]{6,20}$' then
    raise exception 'Introduce un teléfono válido.' using errcode = 'P0001';
  end if;
  update public.profiles
     set radar_phone = v_phone,
         radar_cats = p_cats,
         phone = case when phone = '' then v_phone else phone end,
         updated_at = now()
   where id = v_uid;
end;
$$;

create or replace function public.add_payment_card(p_brand text, p_last4 text, p_exp_month integer, p_exp_year integer)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_role('cli');
  v_id  bigint;
begin
  if (select count(*) from public.payment_cards where user_id = v_uid) >= 5 then
    raise exception 'Máximo 5 tarjetas guardadas.' using errcode = 'P0001';
  end if;
  if p_exp_month is null or p_exp_month not between 1 and 12
     or p_exp_year is null or p_exp_year not between 2000 and 2100
     or p_last4 is null or p_last4 !~ '^[0-9]{4}$'
     or p_brand is null or p_brand not in ('VISA', 'MASTERCARD', 'AMEX', 'CARD') then
    raise exception 'Datos de tarjeta no válidos.' using errcode = 'P0001';
  end if;
  if make_date(p_exp_year, p_exp_month, 1) + interval '1 month' <= now() then
    raise exception 'La tarjeta está caducada.' using errcode = 'P0001';
  end if;

  insert into public.payment_cards (user_id, brand, last4, exp_month, exp_year)
  values (v_uid, p_brand, p_last4, p_exp_month, p_exp_year)
  on conflict (user_id, brand, last4) do update set exp_month = excluded.exp_month, exp_year = excluded.exp_year
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.remove_payment_card(p_card_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_user();
begin
  delete from public.payment_cards where id = p_card_id and user_id = v_uid;
end;
$$;

-- -----------------------------------------------------------------------------
-- 7. RPC comunes de cuenta
-- -----------------------------------------------------------------------------
create or replace function public.update_profile(p_name text, p_phone text, p_neighborhood text, p_address text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := public._require_user();
  v_role  text;
  v_name  text := public._clean_text(p_name, 80);
  v_phone text := public._clean_text(p_phone, 20);
  v_addr  text := public._clean_text(p_address, 140);
begin
  if v_name = '' then
    raise exception 'El nombre es obligatorio.' using errcode = 'P0001';
  end if;
  if v_phone !~ '^[0-9 +()-]{6,20}$' then
    raise exception 'Introduce un teléfono válido.' using errcode = 'P0001';
  end if;

  select role into v_role from public.profiles where id = v_uid;

  update public.profiles
     set name = v_name,
         phone = v_phone,
         neighborhood = p_neighborhood,
         radar_phone = case when v_role = 'cli' then v_phone else radar_phone end,
         updated_at = now()
   where id = v_uid;

  if v_role = 'cli' then
    -- El nombre se copia en las reservas activas (lo ve el salón en recepción).
    update public.bookings set client_name = v_name where client_id = v_uid and status = 'active';
  else
    update public.businesses
       set name = v_name,
           neighborhood = p_neighborhood,
           address = case when v_addr <> '' then v_addr else address end
     where id = v_uid;
  end if;
end;
$$;

create or replace function public.update_notifications(p_whatsapp_urgent boolean, p_reminder30 boolean, p_barrio_digest boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_user();
begin
  update public.profiles
     set notif_whatsapp_urgent = coalesce(p_whatsapp_urgent, notif_whatsapp_urgent),
         notif_reminder30 = coalesce(p_reminder30, notif_reminder30),
         notif_barrio_digest = coalesce(p_barrio_digest, notif_barrio_digest),
         updated_at = now()
   where id = v_uid;
end;
$$;

create or replace function public.send_support_ticket(p_message text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_user();
  v_msg text := public._clean_text(p_message, 2000);
begin
  if char_length(v_msg) < 5 then
    raise exception 'Escribe un mensaje un poco más largo.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.support_tickets
        where user_id = v_uid and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Has enviado varias consultas seguidas. Te responderemos pronto.' using errcode = 'P0001';
  end if;
  insert into public.support_tickets (user_id, message) values (v_uid, v_msg);
end;
$$;

-- Derecho de acceso (RGPD): devuelve todos los datos del usuario.
create or replace function public.export_my_data()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_user();
begin
  return json_build_object(
    'exported_at', now(),
    'email', (select email from auth.users where id = v_uid),
    'profile', (select row_to_json(p) from public.profiles p where p.id = v_uid),
    'business', (select row_to_json(b) from public.businesses b where b.id = v_uid),
    'billing', (select row_to_json(bb) from public.business_billing bb where bb.id = v_uid),
    'bookings', coalesce((select json_agg(b order by b.created_at desc) from public.bookings b where b.client_id = v_uid), '[]'::json),
    'favorites', coalesce((select json_agg(f) from public.favorites f where f.user_id = v_uid), '[]'::json),
    'payment_cards', coalesce((select json_agg(json_build_object('brand', c.brand, 'last4', c.last4, 'exp_month', c.exp_month, 'exp_year', c.exp_year))
                                 from public.payment_cards c where c.user_id = v_uid), '[]'::json),
    'support_tickets', coalesce((select json_agg(t) from public.support_tickets t where t.user_id = v_uid), '[]'::json)
  );
end;
$$;

-- Derecho de supresión (RGPD): borra la cuenta y, en cascada, todos sus datos.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_user();
begin
  if exists (select 1 from public.bookings b join public.slots s on s.id = b.slot_id
              where s.business_id = v_uid and b.status = 'active' and s.starts_at > now()) then
    raise exception 'Tu negocio tiene reservas activas. Cancélalas antes de borrar la cuenta.' using errcode = 'P0001';
  end if;
  delete from auth.users where id = v_uid;
end;
$$;

-- -----------------------------------------------------------------------------
-- 8. RPC de negocio
-- -----------------------------------------------------------------------------
create or replace function public.create_slot(
  p_cat text, p_service text, p_stylist text, p_starts_in_min integer,
  p_duration_min integer, p_price integer, p_discount integer, p_capacity integer
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := public._require_role('biz');
  v_biz     public.businesses%rowtype;
  v_service text := public._clean_text(p_service, 80);
  v_stylist text := public._clean_text(p_stylist, 60);
  v_id      bigint;
begin
  select * into v_biz from public.businesses where id = v_uid;
  if not found then
    raise exception 'Completa la ficha de tu negocio primero.' using errcode = 'P0001';
  end if;
  if p_starts_in_min is null or p_starts_in_min not between 15 and 720 then
    raise exception 'La hora de inicio no es válida.' using errcode = 'P0001';
  end if;
  if p_discount is null or p_discount not in (20, 30, 35, 40, 50) then
    raise exception 'Descuento no válido.' using errcode = 'P0001';
  end if;
  if p_price is null or p_price not between 5 and 500 then
    raise exception 'El precio debe estar entre 5 y 500 €.' using errcode = 'P0001';
  end if;
  if p_duration_min is null or p_duration_min not in (30, 45, 60, 90) then
    raise exception 'Duración no válida.' using errcode = 'P0001';
  end if;
  if p_cat is null or p_cat not in ('Peluquería', 'Estética', 'Barbería', 'Uñas', 'Masajes', 'Fisio') then
    raise exception 'Categoría no válida.' using errcode = 'P0001';
  end if;
  if p_capacity is null or p_capacity not between 1 and 2 then
    raise exception 'Número de plazas no válido.' using errcode = 'P0001';
  end if;
  if char_length(v_service) < 3 then
    raise exception 'Describe el servicio (mínimo 3 caracteres).' using errcode = 'P0001';
  end if;
  if (select count(*) from public.slots where business_id = v_uid and created_at > now() - interval '24 hours') >= 40 then
    raise exception 'Has alcanzado el límite diario de huecos publicados.' using errcode = 'P0001';
  end if;

  insert into public.slots (
    business_id, cat, service, price, discount, duration_min, starts_at, capacity, spots_left,
    status, walk_meters, walk_mins, tags, stylist_name, stylist_role, stylist_note, includes
  ) values (
    v_uid, p_cat, v_service, p_price, p_discount, p_duration_min,
    now() + make_interval(mins => p_starts_in_min), p_capacity, p_capacity,
    'live', v_biz.default_walk_meters, v_biz.default_walk_mins,
    array[lower(p_cat), lower(v_service), lower(v_biz.name)],
    coalesce(nullif(v_stylist, ''), 'Equipo del Salón'), 'Especialista',
    '',
    '{}'::text[]
  ) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.withdraw_slot(p_slot_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_role('biz');
begin
  perform 1 from public.slots where id = p_slot_id and business_id = v_uid for update;
  if not found then
    raise exception 'Turno no encontrado.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.bookings where slot_id = p_slot_id and status = 'active') then
    raise exception 'Este turno ya tiene clientes reservados.' using errcode = 'P0001';
  end if;
  update public.slots set status = 'withdrawn', spots_left = 0 where id = p_slot_id;
end;
$$;

create or replace function public.update_business(p_name text, p_address text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := public._require_role('biz');
  v_name text := public._clean_text(p_name, 80);
  v_addr text := public._clean_text(p_address, 140);
begin
  if v_name = '' or char_length(v_addr) < 3 then
    raise exception 'Nombre y dirección son obligatorios.' using errcode = 'P0001';
  end if;
  update public.businesses set name = v_name, address = v_addr where id = v_uid;
  update public.profiles set name = v_name, updated_at = now() where id = v_uid;
end;
$$;

create or replace function public.save_business_billing(p_fiscal_name text, p_cif text, p_iban text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := public._require_role('biz');
  v_fiscal text := public._clean_text(p_fiscal_name, 120);
  v_cif    text := upper(regexp_replace(coalesce(p_cif, ''), '[^A-Za-z0-9]', '', 'g'));
  v_iban   text := upper(regexp_replace(coalesce(p_iban, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if v_cif !~ '^[A-Z0-9]{8,10}$' then
    raise exception 'NIF/CIF no válido.' using errcode = 'P0001';
  end if;
  if v_iban !~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{10,30}$' then
    raise exception 'IBAN no válido.' using errcode = 'P0001';
  end if;
  insert into public.business_billing (id, fiscal_name, cif, iban, updated_at)
  values (v_uid, v_fiscal, v_cif, v_iban, now())
  on conflict (id) do update
    set fiscal_name = excluded.fiscal_name, cif = excluded.cif, iban = excluded.iban, updated_at = now();
end;
$$;

-- -----------------------------------------------------------------------------
-- 9. Administración (SOLO desde el SQL Editor / service_role, nunca desde la web)
-- -----------------------------------------------------------------------------
create or replace function public.admin_make_business(
  p_email text, p_name text, p_address text, p_neighborhood text default 'Salamanca',
  p_walk_meters integer default 400, p_walk_mins integer default 5
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  select id into v_uid from auth.users where lower(email) = lower(p_email);
  if v_uid is null then
    raise exception 'No existe ningún usuario con el email %', p_email;
  end if;

  update public.profiles set role = 'biz', name = p_name, neighborhood = p_neighborhood where id = v_uid;
  insert into public.businesses (id, name, address, neighborhood, default_walk_meters, default_walk_mins)
  values (v_uid, p_name, p_address, p_neighborhood, p_walk_meters, p_walk_mins)
  on conflict (id) do update
    set name = excluded.name, address = excluded.address, neighborhood = excluded.neighborhood,
        default_walk_meters = excluded.default_walk_meters, default_walk_mins = excluded.default_walk_mins;
  return v_uid;
end;
$$;

-- -----------------------------------------------------------------------------
-- 9B. Panel de administración (lectura de clientes y comercios)
-- -----------------------------------------------------------------------------
-- El rol 'admin' solo se concede desde el SQL Editor con admin_grant_admin().
-- Los administradores NO tienen permisos directos sobre las tablas: solo pueden
-- leer a través de estas funciones, que comprueban el rol en cada llamada.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('cli', 'biz', 'admin'));
alter table public.businesses alter column rating set default 0;

create or replace function public.admin_grant_admin(p_email text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  select id into v_uid from auth.users where lower(email) = lower(p_email);
  if v_uid is null then
    raise exception 'No existe ningún usuario con el email %', p_email;
  end if;
  insert into public.profiles (id, role, name) values (v_uid, 'admin', 'Administrador')
  on conflict (id) do update set role = 'admin';
  delete from public.businesses where id = v_uid
    and not exists (select 1 from public.slots s where s.business_id = v_uid);
  return v_uid;
end;
$$;

create or replace function public.admin_stats()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_role('admin');
begin
  return json_build_object(
    'clients', (select count(*) from public.profiles where role = 'cli'),
    'businesses', (select count(*) from public.profiles where role = 'biz'),
    'live_slots', (select count(*) from public.slots where status = 'live' and starts_at > now() and spots_left > 0),
    'active_bookings', (select count(*) from public.bookings b join public.slots s on s.id = b.slot_id
                          where b.status = 'active' and s.starts_at > now()),
    'bookings_today', (select count(*) from public.bookings where created_at >= date_trunc('day', now())),
    'revenue_today', (select coalesce(sum(total), 0) from public.bookings
                       where status = 'active' and created_at >= date_trunc('day', now()))
  );
end;
$$;

create or replace function public.admin_list_clients(p_search text default '', p_limit integer default 50, p_offset integer default 0)
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_role('admin');
  v_q   text := '%' || lower(public._clean_text(p_search, 80)) || '%';
begin
  return coalesce((
    select json_agg(row_to_json(t) order by t.created_at desc)
    from (
      select p.id, p.name, u.email, p.phone, p.neighborhood, p.created_at,
             (select count(*) from public.bookings b where b.client_id = p.id) as bookings_total,
             (select count(*) from public.bookings b join public.slots s on s.id = b.slot_id
               where b.client_id = p.id and b.status = 'active' and s.starts_at > now()) as bookings_active,
             (select coalesce(sum(b.total), 0) from public.bookings b where b.client_id = p.id and b.status = 'active') as spent
        from public.profiles p
        join auth.users u on u.id = p.id
       where p.role = 'cli'
         and (lower(p.name) like v_q or lower(u.email) like v_q or p.phone like v_q)
       order by p.created_at desc
       limit least(greatest(coalesce(p_limit, 50), 1), 200)
      offset greatest(coalesce(p_offset, 0), 0)
    ) t
  ), '[]'::json);
end;
$$;

create or replace function public.admin_list_businesses(p_search text default '', p_limit integer default 50, p_offset integer default 0)
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_role('admin');
  v_q   text := '%' || lower(public._clean_text(p_search, 80)) || '%';
begin
  return coalesce((
    select json_agg(row_to_json(t) order by t.created_at desc)
    from (
      select b.id, b.name, u.email, p.phone, b.address, b.neighborhood, b.rating, b.reviews_count, b.created_at,
             bb.fiscal_name, bb.cif,
             case when bb.iban is null then null else '•••• ' || right(bb.iban, 4) end as iban_masked,
             (select count(*) from public.slots s where s.business_id = b.id and s.status <> 'withdrawn') as slots_total,
             (select count(*) from public.slots s where s.business_id = b.id and s.status = 'live'
                and s.starts_at > now() and s.spots_left > 0) as slots_live,
             (select count(*) from public.bookings bk join public.slots s on s.id = bk.slot_id
               where s.business_id = b.id and bk.status = 'active') as bookings_total,
             (select coalesce(sum(bk.total), 0) from public.bookings bk join public.slots s on s.id = bk.slot_id
               where s.business_id = b.id and bk.status = 'active') as revenue
        from public.businesses b
        join public.profiles p on p.id = b.id
        join auth.users u on u.id = b.id
        left join public.business_billing bb on bb.id = b.id
       where lower(b.name) like v_q or lower(u.email) like v_q or lower(b.address) like v_q
       order by b.created_at desc
       limit least(greatest(coalesce(p_limit, 50), 1), 200)
      offset greatest(coalesce(p_offset, 0), 0)
    ) t
  ), '[]'::json);
end;
$$;

create or replace function public.admin_recent_bookings(p_limit integer default 50)
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_role('admin');
begin
  return coalesce((
    select json_agg(row_to_json(t) order by t.created_at desc)
    from (
      select bk.id, bk.client_name, cu.email as client_email, b.name as business_name,
             s.service, s.starts_at, bk.total, bk.method, bk.status, bk.created_at
        from public.bookings bk
        join public.slots s on s.id = bk.slot_id
        join public.businesses b on b.id = s.business_id
        left join auth.users cu on cu.id = bk.client_id
       order by bk.created_at desc
       limit least(greatest(coalesce(p_limit, 50), 1), 200)
    ) t
  ), '[]'::json);
end;
$$;

-- Bandeja de soporte: mensajes enviados desde "Centro de ayuda", con el email
-- de quien escribe para poder responderle.
create or replace function public.admin_list_tickets(p_limit integer default 50)
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_role('admin');
begin
  return coalesce((
    select json_agg(row_to_json(t) order by t.created_at desc)
    from (
      select st.id, p.name, u.email, p.role, st.message, st.created_at
        from public.support_tickets st
        join public.profiles p on p.id = st.user_id
        left join auth.users u on u.id = st.user_id
       order by st.created_at desc
       limit least(greatest(coalesce(p_limit, 50), 1), 200)
    ) t
  ), '[]'::json);
end;
$$;

-- El administrador puede convertir un cliente en comercio desde el panel.
create or replace function public.admin_set_business(p_user_id uuid, p_name text, p_address text, p_neighborhood text default 'Salamanca')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public._require_role('admin');
  v_name  text := public._clean_text(p_name, 80);
  v_addr  text := public._clean_text(p_address, 140);
begin
  if v_name = '' or char_length(v_addr) < 3 then
    raise exception 'Nombre y dirección son obligatorios.' using errcode = 'P0001';
  end if;
  if p_neighborhood not in ('Salamanca', 'Malasaña', 'Chamberí', 'Chueca', 'Retiro', 'La Latina') then
    raise exception 'Barrio no válido.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id and role = 'cli') then
    raise exception 'Solo se puede convertir en comercio a un cliente.' using errcode = 'P0001';
  end if;
  update public.profiles set role = 'biz', name = v_name, neighborhood = p_neighborhood where id = p_user_id;
  insert into public.businesses (id, name, address, neighborhood)
  values (p_user_id, v_name, v_addr, p_neighborhood)
  on conflict (id) do update set name = excluded.name, address = excluded.address, neighborhood = excluded.neighborhood;
end;
$$;

-- -----------------------------------------------------------------------------
-- 10. Permisos de ejecución de funciones
-- -----------------------------------------------------------------------------
-- Por defecto Postgres concede EXECUTE a PUBLIC: lo quitamos de todas.
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function
  public.book_slot(bigint, text, bigint),
  public.cancel_booking(bigint),
  public.toggle_favorite(bigint),
  public.save_radar(text, text[]),
  public.add_payment_card(text, text, integer, integer),
  public.remove_payment_card(bigint),
  public.update_profile(text, text, text, text),
  public.update_notifications(boolean, boolean, boolean),
  public.send_support_ticket(text),
  public.export_my_data(),
  public.delete_my_account(),
  public.create_slot(text, text, text, integer, integer, integer, integer, integer),
  public.withdraw_slot(bigint),
  public.update_business(text, text),
  public.save_business_billing(text, text, text),
  public.admin_stats(),
  public.admin_list_clients(text, integer, integer),
  public.admin_list_businesses(text, integer, integer),
  public.admin_recent_bookings(integer),
  public.admin_list_tickets(integer),
  public.admin_set_business(uuid, text, text, text)
to authenticated;
-- (admin_stats / admin_list_* / admin_set_business comprueban internamente que
--  quien llama tiene rol 'admin'; para el resto devuelven "No tienes permiso".)
-- Las funciones con prefijo _ y admin_* no se conceden a nadie: PostgREST no
-- las expone y solo se pueden ejecutar desde el SQL Editor.

-- -----------------------------------------------------------------------------
-- 11. Realtime: los clientes reciben cambios de huecos sin hacer polling
-- -----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'slots') then
    alter publication supabase_realtime add table public.slots;
  end if;
end;
$$;
