/**
 * Configuración pública de Supabase.
 *
 * - supabaseUrl: Project Settings → API → Project URL
 * - supabaseAnonKey: Project Settings → API → clave "anon" / "publishable"
 *
 * Estas dos claves son PÚBLICAS por diseño (cualquier usuario las ve en el
 * navegador); la protección de los datos la dan las políticas RLS y las
 * funciones de supabase/schema.sql.
 *
 * ⚠️  NUNCA pongas aquí la clave "service_role" ni una clave "sb_secret_...":
 *     dan acceso total a la base de datos. La app se niega a arrancar si la
 *     detecta.
 */
window.GAPPY_CONFIG = Object.freeze({
  supabaseUrl: 'https://qgojmdzpnkhbcwijhsjv.supabase.co',
  supabaseAnonKey: 'sb_publishable_zqtgk569qLECotMYW3VQAg_JHbjlLbt'
});
