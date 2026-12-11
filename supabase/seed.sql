-- =============================================================================
-- GAPPY · Datos de demostración (OPCIONAL)
-- -----------------------------------------------------------------------------
-- 1. En Supabase → Authentication → Users → "Add user", crea las cuentas de los
--    negocios de demo con contraseñas FUERTES (nunca "123"), por ejemplo:
--      marea@tu-dominio.es  ·  aura@tu-dominio.es
-- 2. Cambia los emails de abajo por los que hayas creado.
-- 3. Ejecuta este fichero en el SQL Editor. Puedes repetirlo cada día para
--    regenerar huecos con horas futuras.
-- =============================================================================
do $$
declare
  v_marea uuid;
  v_aura  uuid;
begin
  v_marea := public.admin_make_business('marea@tu-dominio.es', 'Salón Marea', 'C/ Velázquez, 44 · Salamanca', 'Salamanca', 350, 4);
  v_aura  := public.admin_make_business('aura@tu-dominio.es', 'Estética Aura', 'C/ Fuencarral, 82 · Malasaña', 'Malasaña', 500, 6);

  update public.businesses set rating = 4.9, reviews_count = 148 where id = v_marea;
  update public.businesses set rating = 5.0, reviews_count = 112 where id = v_aura;

  delete from public.reviews where business_id in (v_marea, v_aura);
  insert into public.reviews (business_id, author, rating, body) values
    (v_marea, 'Sofía R.', 5, 'Cogí el hueco 25 minutos antes y Bea me dejó el pelo espectacular. Puntualidad absoluta.'),
    (v_marea, 'Marta G.', 5, 'A 4 minutos de la oficina y con un 30% real de descuento.'),
    (v_aura,  'Elena T.', 5, 'Cabina impecable, cero esperas y trato súper cercano de Claudia.'),
    (v_aura,  'Carmen S.', 5, 'Un oasis en medio de la ciudad, precio irrepetible.');

  -- Borra los huecos de demo sin reservas y crea unos nuevos relativos a "ahora".
  delete from public.slots s
   where s.business_id in (v_marea, v_aura)
     and not exists (select 1 from public.bookings b where b.slot_id = s.id);

  insert into public.slots (business_id, cat, service, price, discount, duration_min, starts_at, capacity, spots_left,
                            walk_meters, walk_mins, tags, stylist_name, stylist_role, stylist_note, includes) values
    (v_marea, 'Peluquería', 'Corte, lavado y secado exprés', 38, 30, 45, now() + interval '35 minutes', 2, 2, 350, 4,
     array['peluqueria','corte','pelo','secado','salon marea'], 'Bea Mendoza', 'Directora Artística · 9 años exp.',
     'Acaba de liberarse este hueco de última hora. Te preparo un café de especialidad mientras vemos qué corte te favorece más.',
     array['Diagnóstico capilar exprés','Lavado con masaje craneal','Corte personalizado y secado','Café o infusión orgánica']),
    (v_marea, 'Peluquería', 'Hidratación profunda y peinado', 45, 20, 45, now() + interval '160 minutes', 1, 1, 350, 4,
     array['peluqueria','hidratacion','peinado'], 'Bea Mendoza', 'Directora Artística', 'Te esperamos en el salón.',
     array['Tratamiento brillo','Peinado']),
    (v_aura, 'Estética', 'Depilación láser + higiene facial', 75, 35, 60, now() + interval '50 minutes', 1, 1, 500, 6,
     array['estetica','depilacion','laser','facial','limpieza','aura'], 'Claudia Ríos', 'Especialista Dermocosmética',
     'Se nos ha caído una cita de cabina ahora mismo. Aprovecha nuestra tecnología láser indolora con hidratación calmante incluida.',
     array['Sesión láser de última generación','Limpieza facial oxigenante','Mascarilla calmante de ácido hialurónico']),
    (v_aura, 'Masajes', 'Masaje relajante aromaterapia', 60, 40, 55, now() + interval '115 minutes', 1, 1, 500, 6,
     array['masaje','masajes','relajante','spa','estetica','aura'], 'Claudia Ríos', 'Terapeuta Corporal',
     'Desconecta casi una hora con aceites esenciales templados de lavanda y bergamota al 40% de descuento.',
     array['Masaje corporal completo 55 min','Aceites esenciales templados','Infusión relajante al terminar']);
end;
$$;
