-- =============================================================================
-- Pruebas de seguridad (pentest de la capa de datos) para el esquema de Gappy.
-- Se ejecutan en un Postgres LOCAL con 00_supabase_shim.sql + ../schema.sql.
-- NO ejecutar en producción: crea usuarios de prueba.
--
-- Cada bloque simula a un atacante con su propio JWT (auth.uid()) usando el rol
-- `authenticated` o `anon`, exactamente como lo haría PostgREST.
-- Si algún ataque prospera, el script aborta con "VULNERABLE: ...".
-- =============================================================================
\set ON_ERROR_STOP 1
set client_min_messages = notice;

create schema if not exists tests;
grant usage on schema tests to anon, authenticated;

create or replace function tests.as_user(p_uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, false);
$$;

create or replace function tests.must_fail(p_label text, p_sql text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    raise notice 'OK  bloqueado · % → %', p_label, sqlerrm;
    return;
  end;
  raise exception 'VULNERABLE: % (la operación se ejecutó)', p_label;
end $$;

create or replace function tests.must_count(p_label text, p_sql text, p_expected bigint) returns void language plpgsql as $$
declare v bigint;
begin
  execute 'select count(*) from (' || p_sql || ') q' into v;
  if v <> p_expected then
    raise exception 'VULNERABLE/ERROR: % (esperado %, obtenido %)', p_label, p_expected, v;
  end if;
  raise notice 'OK  % → % filas', p_label, v;
end $$;

create or replace function tests.must_equal(p_label text, p_got text, p_expected text) returns void language plpgsql as $$
begin
  if p_got is distinct from p_expected then
    raise exception 'FALLO: % (esperado %, obtenido %)', p_label, p_expected, p_got;
  end if;
  raise notice 'OK  % = %', p_label, p_got;
end $$;

grant execute on all functions in schema tests to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Datos de prueba (como superusuario, igual que haría el admin)
-- -----------------------------------------------------------------------------
truncate auth.users cascade;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"name":"Alice Cliente"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"name":"Bob Cliente"}'),
  -- Intento de escalada: se registra diciendo que es negocio / admin.
  ('00000000-0000-0000-0000-00000000000e', 'eve@test.local',   '{"name":"Eve","role":"biz","is_admin":true}'),
  ('00000000-0000-0000-0000-0000000000b1', 'marea@test.local', '{"name":"Salon Marea"}'),
  ('00000000-0000-0000-0000-0000000000b2', 'aura@test.local',  '{"name":"Estetica Aura"}');

select public.admin_make_business('marea@test.local', 'Salón Marea', 'C/ Velázquez, 44 · Salamanca', 'Salamanca', 350, 4);
select public.admin_make_business('aura@test.local',  'Estética Aura', 'C/ Fuencarral, 82 · Malasaña', 'Malasaña', 500, 6);
insert into public.business_billing (id, fiscal_name, cif, iban) values
  ('00000000-0000-0000-0000-0000000000b1', 'Salón Marea S.L.', 'B87654321', 'ES9121000418450200051332'),
  ('00000000-0000-0000-0000-0000000000b2', 'Estética Aura S.L.', 'B88910234', 'ES6600491500051234567892');

-- Huecos: 101 (1 plaza, marea), 102 (2 plazas, aura), 103 (empieza en 20 min), 104 (pasado), 105..110 (para rate-limit)
insert into public.slots (id, business_id, cat, service, price, discount, duration_min, starts_at, capacity, spots_left)
overriding system value values
  (101, '00000000-0000-0000-0000-0000000000b1', 'Peluquería', 'Corte exprés', 38, 30, 45, now() + interval '2 hours', 1, 1),
  (102, '00000000-0000-0000-0000-0000000000b2', 'Estética', 'Láser + facial', 75, 35, 60, now() + interval '3 hours', 2, 2),
  (103, '00000000-0000-0000-0000-0000000000b1', 'Barbería', 'Barba', 28, 25, 40, now() + interval '20 minutes', 1, 1),
  (104, '00000000-0000-0000-0000-0000000000b1', 'Uñas', 'Manicura', 36, 30, 50, now() - interval '1 hour', 1, 1),
  (105, '00000000-0000-0000-0000-0000000000b2', 'Masajes', 'Masaje A', 60, 40, 55, now() + interval '4 hours', 1, 1),
  (106, '00000000-0000-0000-0000-0000000000b2', 'Masajes', 'Masaje B', 60, 40, 55, now() + interval '4 hours', 1, 1),
  (107, '00000000-0000-0000-0000-0000000000b2', 'Masajes', 'Masaje C', 60, 40, 55, now() + interval '4 hours', 1, 1),
  (108, '00000000-0000-0000-0000-0000000000b2', 'Masajes', 'Masaje D', 60, 40, 55, now() + interval '4 hours', 1, 1),
  (109, '00000000-0000-0000-0000-0000000000b2', 'Masajes', 'Masaje E', 60, 40, 55, now() + interval '4 hours', 1, 1),
  (110, '00000000-0000-0000-0000-0000000000b2', 'Fisio', 'Fisio F', 55, 25, 50, now() + interval '5 hours', 1, 1);
select setval(pg_get_serial_sequence('public.slots', 'id'), 1000);

-- =============================================================================
-- A. Escalada de privilegios en el registro
-- =============================================================================
select tests.must_equal('Eve se registró con role=biz en metadatos, pero su rol real es',
  (select role from public.profiles where id = '00000000-0000-0000-0000-00000000000e'), 'cli');

-- =============================================================================
-- B. Visitante anónimo (solo con la anon key pública)
-- =============================================================================
set role anon;
select tests.must_fail('anon lee perfiles',          'select * from public.profiles');
select tests.must_fail('anon lee reservas',          'select * from public.bookings');
select tests.must_fail('anon lee datos bancarios',   'select * from public.business_billing');
select tests.must_fail('anon lee huecos',            'select * from public.slots');
select tests.must_fail('anon reserva',               'select public.book_slot(101, ''salon'')');
select tests.must_fail('anon crea hueco',            'select public.create_slot(''Peluquería'',''x'',''y'',30,45,40,30,1)');
select tests.must_fail('anon inserta reserva',       'insert into public.bookings (slot_id, client_id, client_name, pin, method, total) values (101, ''00000000-0000-0000-0000-00000000000a'', ''x'', ''1234'', ''x'', 0)');
select tests.must_fail('anon ejecuta admin_make_business', 'select public.admin_make_business(''alice@test.local'',''x'',''xxx'')');
reset role;

-- =============================================================================
-- C. Cliente Alice intenta saltarse las reglas
-- =============================================================================
set role authenticated;
select tests.as_user('00000000-0000-0000-0000-00000000000a');

select tests.must_count('Alice solo ve su propio perfil', 'select * from public.profiles', 1);
select tests.must_count('Alice NO ve IBAN/CIF de ningún negocio', 'select * from public.business_billing', 0);
select tests.must_count('Alice ve huecos publicados', 'select * from public.slots', 10);

select tests.must_fail('Alice se cambia el rol a negocio (UPDATE directo)',
  'update public.profiles set role = ''biz'' where id = auth.uid()');
select tests.must_fail('Alice baja el precio de un hueco (UPDATE directo)',
  'update public.slots set price = 1, discount = 70 where id = 101');
select tests.must_fail('Alice borra un hueco ajeno',
  'delete from public.slots where id = 101');
select tests.must_fail('Alice inserta una reserva gratis (INSERT directo)',
  'insert into public.bookings (slot_id, client_id, client_name, pin, method, total) values (101, auth.uid(), ''Alice'', ''0000'', ''Gratis'', 0)');
select tests.must_fail('Alice inserta un favorito para Bob',
  'insert into public.favorites (user_id, slot_id) values (''00000000-0000-0000-0000-00000000000b'', 101)');
select tests.must_fail('Alice se hace negocio con admin_make_business',
  'select public.admin_make_business(''alice@test.local'', ''Fake'', ''Calle falsa 1'')');
select tests.must_fail('Alice llama a la función interna _random_pin',
  'select public._random_pin()');
select tests.must_fail('Alice publica un hueco (create_slot)',
  'select public.create_slot(''Peluquería'', ''Corte'', ''Yo'', 30, 45, 40, 30, 1)');
select tests.must_fail('Alice retira un hueco de un salón',
  'select public.withdraw_slot(101)');
select tests.must_fail('Alice modifica datos bancarios de un salón',
  'select public.save_business_billing(''Hack S.L.'', ''B00000000'', ''ES0000000000000000000000'')');
select tests.must_fail('Alice usa un método de pago inventado',
  'select public.book_slot(101, ''free'')');
select tests.must_fail('Alice reserva un hueco que ya ha empezado',
  'select public.book_slot(104, ''salon'')');
select tests.must_fail('Alice lee la secuencia de ids',
  'select nextval(''public.bookings_id_seq'')');
select tests.must_fail('Alice guarda una tarjeta con datos inválidos (PAN completo en last4)',
  'select public.add_payment_card(''VISA'', ''4242424242424242'', 12, 2030)');

-- Reserva legítima: el total lo fija el servidor, no el cliente.
select tests.must_equal('Total de la reserva calculado en servidor (38€ −30%)',
  (public.book_slot(101, 'salon') ->> 'total'), '27');
select tests.must_fail('Alice reserva dos veces el mismo hueco', 'select public.book_slot(101, ''salon'')');
select tests.must_equal('Hueco 101 pasa a ocupado', (select status from public.slots where id = 101), 'booked');

select public.book_slot(102, 'apple_pay');
select tests.must_fail('Alice reserva dos plazas del mismo hueco (102 tiene 2)', 'select public.book_slot(102, ''salon'')');
select public.book_slot(103, 'salon');            -- empieza en 20 min
select tests.must_fail('Alice libera un turno a menos de 30 min',
  'select public.cancel_booking((select id from public.bookings where slot_id = 103))');

select public.toggle_favorite(101);
select public.add_payment_card('VISA', '4242', 12, 2030);
reset role;

-- =============================================================================
-- D. Cliente Bob intenta acceder a datos de Alice
-- =============================================================================
set role authenticated;
select tests.as_user('00000000-0000-0000-0000-00000000000b');

select tests.must_count('Bob NO ve las reservas de Alice', 'select * from public.bookings', 0);
select tests.must_count('Bob NO ve favoritos de Alice', 'select * from public.favorites', 0);
select tests.must_count('Bob NO ve tarjetas de Alice', 'select * from public.payment_cards', 0);
select tests.must_count('Bob NO ve el perfil de Alice', 'select * from public.profiles where id <> auth.uid()', 0);
select tests.must_fail('Bob cancela la reserva de Alice',
  'select public.cancel_booking((select min(id) from public.bookings))');
select tests.must_fail('Bob reserva pagando con la tarjeta de Alice',
  'select public.book_slot(102, ''card'', 1)');
select tests.must_fail('Bob coge el hueco 101 que ya está lleno (overbooking)',
  'select public.book_slot(101, ''salon'')');
select tests.must_fail('Bob borra la tarjeta de Alice (no debe afectar)',
  'do $x$ begin perform public.remove_payment_card(1); if (select count(*) from public.payment_cards) = 0 then raise exception ''sin efecto visible''; end if; end $x$');
select tests.must_equal('Export de datos de Bob no contiene reservas ajenas',
  (public.export_my_data() -> 'bookings')::text, '[]');
reset role;
select tests.must_equal('La tarjeta de Alice sigue existiendo', (select count(*)::text from public.payment_cards), '1');

-- =============================================================================
-- E. Rate limiting de reservas
-- =============================================================================
set role authenticated;
select tests.as_user('00000000-0000-0000-0000-00000000000b');
select public.book_slot(105, 'salon');
select public.book_slot(106, 'salon');
select public.book_slot(107, 'salon');
select public.book_slot(108, 'salon');
select public.book_slot(109, 'salon');
select tests.must_fail('Bob intenta una 6ª cita activa (acaparar huecos)', 'select public.book_slot(110, ''salon'')');

select public.send_support_ticket('Consulta 1');
select public.send_support_ticket('Consulta 2');
select public.send_support_ticket('Consulta 3');
select public.send_support_ticket('Consulta 4');
select public.send_support_ticket('Consulta 5');
select tests.must_fail('Bob hace spam al soporte (6º ticket en 1 h)', 'select public.send_support_ticket(''Consulta 6'')');
reset role;

-- =============================================================================
-- F. Negocio Aura intenta acceder a datos de Marea
-- =============================================================================
set role authenticated;
select tests.as_user('00000000-0000-0000-0000-0000000000b2');

select tests.must_count('Aura solo ve sus propios datos bancarios', 'select * from public.business_billing', 1);
select tests.must_count('Aura NO ve reservas de huecos de Marea',
  'select b.* from public.bookings b join public.slots s on s.id = b.slot_id where s.business_id <> auth.uid()', 0);
select tests.must_count('Aura ve las reservas de sus huecos (102 + 105..109)', 'select * from public.bookings', 6);
select tests.must_fail('Aura retira un hueco de Marea', 'select public.withdraw_slot(110 - 9)');
select tests.must_fail('Aura retira un hueco suyo con clientes reservados', 'select public.withdraw_slot(102)');
select tests.must_fail('Aura publica un hueco con descuento no permitido', 'select public.create_slot(''Estética'', ''Facial'', ''Claudia'', 30, 45, 40, 99, 1)');
select tests.must_fail('Aura publica un hueco con precio desorbitado', 'select public.create_slot(''Estética'', ''Facial'', ''Claudia'', 30, 45, 100000, 30, 1)');
select tests.must_fail('Aura publica un hueco en el pasado', 'select public.create_slot(''Estética'', ''Facial'', ''Claudia'', -60, 45, 40, 30, 1)');
select tests.must_fail('Aura cambia el rating de su negocio', 'update public.businesses set rating = 5 where id = auth.uid()');

-- Inyección SQL / XSS: se guarda como texto literal (consultas parametrizadas).
select public.create_slot('Estética', $p$Facial'); drop table public.bookings; --<img src=x onerror=alert(1)>$p$, 'Claudia', 30, 45, 40, 30, 1);
reset role;
select tests.must_equal('La tabla bookings sigue existiendo tras el intento de inyección',
  (select (to_regclass('public.bookings') is not null)::text), 'true');
select tests.must_equal('El texto malicioso se guardó literal (se escapa al pintar)',
  (select service from public.slots where id > 1000 order by id desc limit 1),
  $p$Facial'); drop table public.bookings; --<img src=x onerror=alert(1)>$p$);

-- =============================================================================
-- G. Huecos retirados no son visibles para clientes
-- =============================================================================
set role authenticated;
select tests.as_user('00000000-0000-0000-0000-0000000000b1');
select public.withdraw_slot(104);
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select tests.must_count('Cliente no ve huecos retirados', 'select * from public.slots where id = 104', 0);
reset role;

-- =============================================================================
-- H. Cancelación correcta devuelve la plaza
-- =============================================================================
set role authenticated;
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select public.cancel_booking((select id from public.bookings where slot_id = 101 and status = 'active'));
reset role;
select tests.must_equal('Tras liberar, el hueco 101 vuelve a estar en vivo', (select status || '/' || spots_left from public.slots where id = 101), 'live/1');


-- =============================================================================
-- I. Panel de administración
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin@test.local', '{"name":"Admin"}');
select public.admin_grant_admin('admin@test.local');

set role anon;
select tests.must_fail('anon pide el listado de clientes', 'select public.admin_list_clients()');
reset role;

set role authenticated;
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select tests.must_fail('Cliente pide el listado de clientes (emails)', 'select public.admin_list_clients()');
select tests.must_fail('Cliente pide el listado de comercios', 'select public.admin_list_businesses()');
select tests.must_fail('Cliente pide estadísticas', 'select public.admin_stats()');
select tests.must_fail('Cliente se nombra administrador', 'select public.admin_grant_admin(''alice@test.local'')');
select tests.must_fail('Cliente se convierte en comercio con admin_set_business',
  'select public.admin_set_business(auth.uid(), ''Fake'', ''Calle 1'')');
select tests.as_user('00000000-0000-0000-0000-0000000000b2');
select tests.must_fail('Comercio pide el listado de clientes', 'select public.admin_list_clients()');
select tests.must_fail('Comercio ve reservas de todos', 'select public.admin_recent_bookings()');
select tests.must_fail('Comercio lee los mensajes de soporte de todos', 'select public.admin_list_tickets()');
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select tests.must_fail('Cliente lee los mensajes de soporte de todos', 'select public.admin_list_tickets()');
select public.send_support_ticket('Hola, tengo una duda con mi cita');

select tests.as_user('00000000-0000-0000-0000-0000000000ad');
select tests.must_equal('Admin ve todos los clientes (alice, bob, eve)',
  (select json_array_length(public.admin_list_clients()))::text, '3');
select tests.must_equal('Admin ve todos los comercios',
  (select json_array_length(public.admin_list_businesses()))::text, '2');
select tests.must_equal('Admin busca cliente por email',
  (public.admin_list_clients('bob@') -> 0 ->> 'email'), 'bob@test.local');
select tests.must_equal('Admin ve el IBAN solo enmascarado',
  (select string_agg(x ->> 'iban_masked', ',' order by x ->> 'name') from json_array_elements(public.admin_list_businesses()) x), '•••• 7892,•••• 1332');
select tests.must_equal('Admin lee el mensaje de soporte con el email de quien escribe',
  (public.admin_list_tickets() -> 0 ->> 'email'), 'alice@test.local');
select tests.must_fail('Admin reserva como si fuera cliente', 'select public.book_slot(110, ''salon'')');
select tests.must_count('Admin no lee la tabla de reservas directamente (solo vía funciones)', 'select * from public.bookings', 0);
select tests.must_count('Admin no lee datos bancarios completos', 'select * from public.business_billing', 0);
select public.admin_set_business('00000000-0000-0000-0000-00000000000e', 'Eve Studio', 'C/ Prueba, 1', 'Retiro');
reset role;
select tests.must_equal('Admin convirtió a Eve en comercio',
  (select role from public.profiles where id = '00000000-0000-0000-0000-00000000000e'), 'biz');

\echo '================================================================'
\echo ' TODAS LAS PRUEBAS DE SEGURIDAD SUPERADAS'
\echo '================================================================'
