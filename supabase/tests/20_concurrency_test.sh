#!/usr/bin/env bash
# Prueba de carrera: N clientes intentan reservar a la vez un hueco de 2 plazas.
# Uso: PGHOST=... PGPORT=... ./20_concurrency_test.sh [N]
set -euo pipefail
N=${1:-40}
PSQL="psql -U postgres -qtA -v ON_ERROR_STOP=1"

$PSQL <<SQL
delete from public.slots where id = 900;
delete from auth.users where email like 'race%@test.local';
insert into auth.users (id, email, raw_user_meta_data)
  select ('00000000-0000-0000-0001-' || lpad(g::text, 12, '0'))::uuid, 'race' || g || '@test.local', '{"name":"Race"}'
  from generate_series(1, $N) g;
insert into public.slots (id, business_id, cat, service, price, discount, duration_min, starts_at, capacity, spots_left)
  overriding system value
  values (900, '00000000-0000-0000-0000-0000000000b1', 'Peluquería', 'Carrera', 40, 30, 45, now() + interval '2 hours', 2, 2);
SQL

for g in $(seq 1 "$N"); do
  uid="00000000-0000-0000-0001-$(printf '%012d' "$g")"
  ( $PSQL -c "set role authenticated; select set_config('request.jwt.claims', '{\"sub\":\"$uid\"}', false); select public.book_slot(900, 'salon');" >/dev/null 2>&1 && echo ok || echo fail ) &
done > /tmp/race_results.$$ ; wait

ok=$(grep -c ok /tmp/race_results.$$ || true); rm -f /tmp/race_results.$$
booked=$($PSQL -c "select count(*) from public.bookings where slot_id = 900 and status = 'active'")
state=$($PSQL -c "select status || '/' || spots_left from public.slots where id = 900")
echo "Peticiones simultáneas: $N · reservas aceptadas: $ok · filas en BD: $booked · estado hueco: $state"
if [ "$ok" = "2" ] && [ "$booked" = "2" ] && [ "$state" = "booked/0" ]; then
  echo "OK  sin overbooking bajo concurrencia"
else
  echo "FALLO: overbooking o estado inconsistente"; exit 1
fi
