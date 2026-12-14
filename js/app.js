(function () {
  'use strict';
    /**
     * ==========================================================================
     * GAPPY · RESERVAS DE ÚLTIMA HORA CERCA DE TI
     * - Logotipos vectoriales oficiales de Gappy (Squircle App Icon + Horizontal Pill)
     * - Inicio de sesión primero con autodetección automática de rol (Cliente / Salón)
     * - Búsqueda inteligente insensible a tildes, diacríticos y mayúsculas
     * ==========================================================================
     */

    const $ = id => document.getElementById(id);

    /** Sanitización segura contra XSS */
    function esc(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    /**
     * Normalización de texto sin tildes, diacríticos ni mayúsculas.
     * Ejemplo: "Salón Marea" -> "salon marea", "Estética" -> "estetica", "Uñas" -> "unas"
     */
    function normalizeText(str) {
      return String(str ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
    }

    const eur = n => `${n}€`;
    const formatHour = ms => new Date(ms).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const minsUntil = ms => Math.max(5, Math.round((ms - Date.now()) / 60000));
    const finalPrice = slot => (slot.fp != null ? slot.fp : Math.round(slot.p * (1 - slot.disc / 100)));

    /* ==========================================================================
       1. LOGOTIPOS OFICIALES DE GAPPY (SVG DE ALTA PRECISIÓN)
       ========================================================================== */
    function renderGappySquircle(size = 76) {
      const uid = 'gappySq_' + Math.random().toString(36).slice(2, 7);
      return `
        <svg width="${size}" height="${size}" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Icono de Gappy">
          <defs>
            <linearGradient id="${uid}_bg" x1="14" y1="8" x2="106" y2="112" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#0C2A6E"/>
              <stop offset="55%" stop-color="#06183D"/>
              <stop offset="100%" stop-color="#030D24"/>
            </linearGradient>
            <linearGradient id="${uid}_mint" x1="72" y1="54" x2="102" y2="98" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#00F0C8"/>
              <stop offset="100%" stop-color="#00C4A7"/>
            </linearGradient>
          </defs>
          <!-- Fondo Squircle azul marino profundo -->
          <rect x="2" y="2" width="116" height="116" rx="28" fill="url(#${uid}_bg)"/>
          <path d="M2 30C2 14.536 14.536 2 30 2H90C105.464 2 118 14.536 118 30V44C84 56 38 64 2 52V30Z" fill="#FFFFFF" fill-opacity="0.04"/>

          <!-- Dos pestañas superiores del calendario -->
          <rect x="40" y="22" width="9" height="17" rx="4.5" fill="#FFFFFF"/>
          <rect x="66" y="22" width="9" height="17" rx="4.5" fill="#FFFFFF"/>

          <!-- Cuerpo redondeado blanco calendario + G -->
          <path d="M84 46C84 37.1634 76.8366 30 68 30H44C31.8497 30 22 39.8497 22 52V66C22 78.1503 31.8497 88 44 88H67L61 76H44C38.4772 76 34 71.5228 34 66V52C34 46.4772 38.4772 42 44 42H68C70.2091 42 72 43.7909 72 46H84Z" fill="#FFFFFF"/>

          <!-- Manecillas de reloj en el centro -->
          <path d="M56 49V60H66" stroke="#FFFFFF" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>

          <!-- Dos destellos diagonales verde menta arriba a la derecha -->
          <rect x="89" y="34" width="14" height="6.5" rx="3.25" transform="rotate(-42 89 34)" fill="url(#${uid}_mint)"/>
          <rect x="93" y="42" width="14" height="6.5" rx="3.25" transform="rotate(-16 93 42)" fill="url(#${uid}_mint)"/>

          <!-- Pin de ubicación verde menta abajo a la derecha -->
          <path d="M85 55C76.7157 55 70 61.563 70 69.659C70 79.963 85 95 85 95C85 95 100 79.963 100 69.659C100 61.563 93.2843 55 85 55ZM85 75C81.9624 75 79.5 72.5376 79.5 69.5C79.5 66.4624 81.9624 64 85 64C88.0376 64 90.5 66.4624 90.5 69.5C90.5 72.5376 88.0376 75 85 75Z" fill="url(#${uid}_mint)"/>
        </svg>
      `;
    }

    function renderGappyHeaderLogo() {
      return `
        <button type="button" data-action="navTo" data-arg="home" aria-label="Ir al inicio de Gappy" style="display:inline-flex; align-items:center; background:#06183D; padding:6px 14px 6px 10px; border-radius:14px; gap:8px; box-shadow:0 6px 16px rgba(6,24,61,0.18);">
          <svg width="28" height="26" viewBox="0 0 92 84" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <!-- Pestañas -->
            <rect x="22" y="8" width="7" height="14" rx="3.5" fill="#FFFFFF"/>
            <rect x="44" y="8" width="7" height="14" rx="3.5" fill="#FFFFFF"/>
            <!-- Calendario-G blanco -->
            <path d="M60 28C60 20.8203 54.1797 15 47 15H26C16.0589 15 8 23.0589 8 33V46C8 55.9411 16.0589 64 26 64H46L41 54H26C21.5817 54 18 50.4183 18 46V33C18 28.5817 21.5817 25 26 25H47C48.6569 25 50 26.3431 50 28H60Z" fill="#FFFFFF"/>
            <!-- Manecillas reloj -->
            <path d="M36 31V41H45" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
            <!-- Destellos menta -->
            <rect x="64" y="18" width="12" height="5.5" rx="2.75" transform="rotate(-42 64 18)" fill="#00D8B6"/>
            <rect x="68" y="25" width="12" height="5.5" rx="2.75" transform="rotate(-16 68 25)" fill="#00D8B6"/>
            <!-- Pin menta -->
            <path d="M61 36C53.8203 36 48 41.688 48 48.704C48 57.634 61 71 61 71C61 71 74 57.634 74 48.704C74 41.688 68.1797 36 61 36ZM61 53.5C58.3766 53.5 56.25 51.3734 56.25 48.75C56.25 46.1266 58.3766 44 61 44C63.6234 44 65.75 46.1266 65.75 48.75C65.75 51.3734 63.6234 53.5 61 53.5Z" fill="#00D8B6"/>
          </svg>
          <span style="color:#FFFFFF; font-weight:800; font-size:18px; letter-spacing:-0.03em; line-height:1;">Gappy</span>
        </button>
      `;
    }

    /* ==========================================================================
       2. ICONOS DE INTERFAZ Y CATEGORÍAS
       ========================================================================== */
    const ICONS = {
      menu: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#06183D" stroke-width="2.4" stroke-linecap="round"><line x1="4" y1="7" x2="15" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="12" y2="17"/></svg>`,
      bag: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#06183D" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/></svg>`,
      search: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8892A2" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>`,
      sliders: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2.5" fill="currentColor"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2.5" fill="currentColor"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="10" cy="18" r="2.5" fill="currentColor"/></svg>`,
      back: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#06183D" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,
      heart: (filled) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="${filled ? '#E53935' : 'none'}" stroke="${filled ? '#E53935' : 'currentColor'}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
      share: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`,
      star: `<svg width="13" height="13" viewBox="0 0 24 24" fill="#F5A623" stroke="#F5A623" stroke-width="1.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
      walk: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00A88D" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="4" r="2"/><path d="M7 21l3-7 3 2v5"/><path d="M10 14l2-5 4 2 2-2"/></svg>`,
      clock: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FF6B35" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>`,
      shield: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00A88D" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>`,
      pin: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00A88D" stroke-width="2.2" stroke-linecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
      check: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#00A88D" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
      radar: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20a8 8 0 1 0-8-8"/><path d="M12 16a4 4 0 1 0-4-4"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`,
      help: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
      logout: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
      plus: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
      user: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
      mail: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><polyline points="22,6 12,13 2,6"/></svg>`,
      lock: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="3"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
      bell: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
      card: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`,
      fileText: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
      cookie: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"/><circle cx="8.5" cy="11.5" r="1" fill="currentColor"/><circle cx="11.5" cy="15.5" r="1" fill="currentColor"/><circle cx="15.5" cy="13.5" r="1" fill="currentColor"/></svg>`,
      chevronRight: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.45; flex-shrink:0;"><polyline points="9 18 15 12 9 6"/></svg>`
    };

    const CAT_ICONS = {
      'Todos': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>`,
      'Peluquería': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>`,
      'Estética': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 10.7l-5 3.6 1.9 5.7-4.9-3.6-4.9 3.6 1.9-5.7-5-3.6 6.1-1.9L12 3z"/></svg>`,
      'Barbería': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v4H7z"/><path d="M9 8v4a3 3 0 0 0 6 0V8"/><line x1="12" y1="15" x2="12" y2="21"/><line x1="9" y1="21" x2="15" y2="21"/></svg>`,
      'Uñas': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6v5H9z"/><path d="M7 8h10l1 11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L7 8z"/><path d="M12 12v4"/></svg>`,
      'Masajes': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/><path d="M12 17a3 3 0 0 0 3-3"/></svg>`,
      'Fisio': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`
    };

    /** Valoración real; si el negocio aún no tiene reseñas se muestra "Nuevo". */
    function ratingText(s) {
      return s.reviewsCount > 0 ? `${esc(s.rating)} (${esc(s.reviewsCount)})` : 'Nuevo';
    }

    function renderServiceArt(cat, size = 56) {
      const map = {
        'Peluquería': `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="26" fill="#00D8B6" fill-opacity="0.16"/><circle cx="20" cy="22" r="6.5" stroke="#06183D" stroke-width="3"/><circle cx="20" cy="42" r="6.5" stroke="#00A88D" stroke-width="3"/><path d="M47 17L25 37" stroke="#06183D" stroke-width="3.2" stroke-linecap="round"/><path d="M25 27L47 47" stroke="#FF6B35" stroke-width="3.2" stroke-linecap="round"/></svg>`,
        'Estética': `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="26" fill="#00D8B6" fill-opacity="0.16"/><path d="M32 15L36.5 26.5L48 31L36.5 35.5L32 47L27.5 35.5L16 31L27.5 26.5L32 15Z" fill="#00D8B6" fill-opacity="0.28" stroke="#06183D" stroke-width="2.8" stroke-linejoin="round"/><circle cx="46" cy="18" r="3" fill="#FF6B35"/></svg>`,
        'Barbería': `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="26" fill="#00D8B6" fill-opacity="0.16"/><rect x="21" y="16" width="22" height="9" rx="3" stroke="#06183D" stroke-width="3"/><path d="M25 25V33C25 36.866 28.134 40 32 40C35.866 40 39 36.866 39 33V25" stroke="#00A88D" stroke-width="3"/><path d="M32 40V49" stroke="#06183D" stroke-width="3.2" stroke-linecap="round"/></svg>`,
        'Uñas': `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="26" fill="#FF6B35" fill-opacity="0.14"/><rect x="26" y="15" width="12" height="10" rx="2.5" stroke="#06183D" stroke-width="3"/><path d="M21 27C21 25.8954 21.8954 25 23 25H41C42.1046 25 43 25.8954 43 27L41 46C40.8 47.7 39.4 49 37.7 49H26.3C24.6 49 23.2 47.7 23 46L21 27Z" fill="#FF6B35" fill-opacity="0.24" stroke="#FF6B35" stroke-width="3"/></svg>`,
        'Masajes': `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="26" fill="#00D8B6" fill-opacity="0.16"/><path d="M32 17C32 17 45 27 45 37C45 44.1797 39.1797 50 32 50C24.8203 50 19 44.1797 19 37C19 27 32 17 32 17Z" fill="#00D8B6" fill-opacity="0.22" stroke="#06183D" stroke-width="3"/><path d="M32 28V41M26 35H38" stroke="#00A88D" stroke-width="2.8" stroke-linecap="round"/></svg>`,
        'Fisio': `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="26" fill="#00D8B6" fill-opacity="0.16"/><path d="M16 33H24L29 21L35 43L40 33H48" stroke="#06183D" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="46" cy="21" r="3.5" fill="#FF6B35"/></svg>`
      };
      return map[cat] || map['Peluquería'];
    }


    /* ==========================================================================
       3. CONEXIÓN CON SUPABASE
       --------------------------------------------------------------------------
       La URL y la clave "anon"/"publishable" de Supabase son PÚBLICAS por diseño:
       cualquier app web las expone. La seguridad real está en las políticas RLS
       y en las funciones RPC de supabase/schema.sql. La clave service_role /
       secret NUNCA debe llegar al navegador: si se detecta, la app se niega a
       arrancar.
       ========================================================================== */
    const CATEGORIES = ['Peluquería', 'Estética', 'Barbería', 'Uñas', 'Masajes', 'Fisio'];
    const BARRIOS = ['Salamanca', 'Malasaña', 'Chamberí', 'Chueca', 'Retiro', 'La Latina'];
    const KEEP_SIGNED_KEY = 'gappy_keep_signed_in';
    const COOKIE_PREFS_KEY = 'gappy_cookie_prefs';
    const MAX_LIVE_SLOTS = 120;

    const SLOT_COLUMNS = 'id,business_id,cat,service,price,discount,final_price,duration_min,starts_at,capacity,spots_left,status,walk_meters,walk_mins,tags,stylist_name,stylist_role,stylist_note,includes,business:businesses(name,address,rating,reviews_count)';

    function readConfig() {
      const cfg = window.GAPPY_CONFIG || {};
      const url = String(cfg.supabaseUrl || '').trim();
      const key = String(cfg.supabaseAnonKey || '').trim();
      if (!url || !key || url.includes('TU-PROYECTO') || key.includes('TU-CLAVE')) {
        return { error: 'missing' };
      }
      if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(url)) {
        return { error: 'bad_url' };
      }
      // Bloqueo de seguridad: nunca permitir una clave privilegiada en el navegador.
      if (/^sb_secret_/i.test(key)) return { error: 'secret_key' };
      try {
        const parts = key.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
          if (payload.role && payload.role !== 'anon') return { error: 'secret_key' };
        }
      } catch (e) { /* claves publishable nuevas no son JWT */ }
      return { url, key };
    }

    const CONFIG = readConfig();
    let sb = null;
    if (!CONFIG.error && window.supabase && typeof window.supabase.createClient === 'function') {
      const keepSigned = safeStorageGet(localStorage, KEEP_SIGNED_KEY) !== '0';
      sb = window.supabase.createClient(CONFIG.url, CONFIG.key, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: 'pkce',
          storage: keepSigned ? window.localStorage : window.sessionStorage
        },
        realtime: { params: { eventsPerSecond: 5 } }
      });
    }

    function safeStorageGet(store, key) {
      try { return store.getItem(key); } catch (e) { return null; }
    }
    function safeStorageSet(store, key, val) {
      try { store.setItem(key, val); } catch (e) { /* modo privado */ }
    }

    /** Traduce errores a mensajes seguros (sin filtrar detalles internos). */
    function friendlyError(err) {
      if (!err) return 'Algo ha fallado. Inténtalo de nuevo.';
      if (err.code === 'P0001' && err.message) return err.message;
      const msg = String(err.message || '');
      if (/Invalid login credentials/i.test(msg)) return 'Email o contraseña incorrectos.';
      if (/Email not confirmed/i.test(msg)) return 'Confirma tu email antes de entrar (revisa tu bandeja de entrada).';
      if (/User already registered/i.test(msg)) return 'Ese email ya está registrado. Inicia sesión.';
      if (/rate limit|too many/i.test(msg)) return 'Demasiados intentos. Espera un momento y vuelve a probar.';
      if (/Password should be|weak password/i.test(msg)) return 'La contraseña es demasiado débil. Usa al menos 8 caracteres combinando letras y números.';
      if (/Failed to fetch|NetworkError|network/i.test(msg)) return 'Sin conexión con el servidor. Revisa tu internet.';
      if (/JWT|session/i.test(msg)) return 'Tu sesión ha caducado. Vuelve a iniciar sesión.';
      return 'Algo ha fallado. Inténtalo de nuevo.';
    }

    async function rpc(fn, params) {
      const { data, error } = await sb.rpc(fn, params || {});
      if (error) throw error;
      return data;
    }

    /* ==========================================================================
       4. ESTADO GLOBAL Y CACHÉ EN MEMORIA
       ========================================================================== */
    const STATE = {
      view: 'boot',
      authMode: 'login',   // 'login' | 'register' | 'forgot'
      authError: '',
      authInfo: '',
      user: null,          // uuid de auth.users
      email: '',
      role: null,          // 'cli' | 'biz'
      busy: false,
      drawerOpen: false,
      filterOpen: false,
      searchQuery: '',
      selectedCat: 'Todos',
      sortBy: 'soon',
      maxWalkMins: 99,
      featuredIndex: 0,
      detailSlotId: null,
      detailSlide: 0,
      cardReturnView: 'checkout',
      lastConfirmation: null,
      radarDraft: null,
      adminTab: 'clients',  // 'clients' | 'businesses' | 'bookings'
      adminSearch: ''
    };

    const ADMIN = { stats: null, clients: [], businesses: [], bookings: [], loading: false };

    const CACHE = {
      profile: null,
      business: null,
      billing: null,
      slots: [],            // huecos en vivo (escaparate)
      bookings: [],         // reservas del cliente
      favorites: new Set(), // ids de huecos favoritos
      favoriteSlots: [],
      cards: [],
      bizSlots: [],         // agenda del negocio
      reviews: {},          // business_id -> reseñas
      bizById: {}           // business_id -> {name,address,rating,reviews_count}
    };

    function loadCookiePrefs() {
      try {
        const p = JSON.parse(safeStorageGet(localStorage, COOKIE_PREFS_KEY) || 'null');
        if (p && typeof p === 'object') {
          return { essential: true, personalization: p.personalization !== false, analytics: p.analytics === true };
        }
      } catch (e) { /* ignorar */ }
      return { essential: true, personalization: true, analytics: false };
    }
    let COOKIE_PREFS = loadCookiePrefs();

    /** Convierte una fila de `slots` al formato que usan las vistas. */
    function mapSlot(row) {
      const biz = row.business || CACHE.bizById[row.business_id] || {};
      if (row.business) CACHE.bizById[row.business_id] = row.business;
      return {
        id: row.id,
        bizId: row.business_id,
        cat: row.cat,
        s: row.service,
        p: row.price,
        disc: row.discount,
        fp: row.final_price,
        d: row.duration_min,
        t: Date.parse(row.starts_at),
        capacity: row.capacity,
        spotsLeft: row.spots_left,
        st: row.status,
        walkMeters: row.walk_meters,
        walkMins: row.walk_mins,
        tags: row.tags || [],
        rating: biz.reviews_count > 0 && biz.rating != null ? Number(biz.rating) : 0,
        reviewsCount: biz.reviews_count || 0,
        biz: biz.name || 'Salón Gappy',
        address: biz.address || '',
        stylist: {
          name: row.stylist_name || 'Equipo del Salón',
          role: row.stylist_role || 'Especialista',
          note: row.stylist_note || '',
          includes: (row.includes && row.includes.length) ? row.includes : []
        },
        bookings: (row.bookings || []).filter(b => b.status === 'active').map(b => ({
          id: b.id, cliName: b.client_name, pin: b.pin, total: b.total, qty: b.qty, method: b.method
        }))
      };
    }

    /** Usuario actual con la forma que esperan las vistas. */
    function currentUser() {
      const p = CACHE.profile || {};
      const b = CACHE.business || {};
      const bill = CACHE.billing || {};
      return {
        name: (STATE.role === 'biz' ? b.name : p.name) || p.name || 'Usuario',
        email: STATE.email,
        phone: p.phone || '',
        neighborhood: p.neighborhood || 'Salamanca',
        address: b.address || '',
        radarPhone: p.radar_phone || '',
        radarCats: p.radar_cats || ['Peluquería'],
        notifications: {
          whatsappUrgent: !!p.notif_whatsapp_urgent,
          reminder30: !!p.notif_reminder30,
          barrioDigest: !!p.notif_barrio_digest
        },
        cards: CACHE.cards,
        favorites: [...CACHE.favorites],
        fiscalName: bill.fiscal_name || b.name || '',
        cif: bill.cif || '',
        iban: bill.iban || ''
      };
    }

    /* ---------- Carga de datos (consultas acotadas e indexadas) ---------- */
    async function fetchProfile() {
      const { data, error } = await sb.from('profiles').select('*').eq('id', STATE.user).maybeSingle();
      if (error) throw error;
      if (!data) throw new Error('profile_missing');
      CACHE.profile = data;
      STATE.role = data.role;
      if (data.role === 'biz') {
        const [biz, bill] = await Promise.all([
          sb.from('businesses').select('*').eq('id', STATE.user).maybeSingle(),
          sb.from('business_billing').select('*').eq('id', STATE.user).maybeSingle()
        ]);
        if (biz.error) throw biz.error;
        CACHE.business = biz.data;
        CACHE.billing = bill.data || null;
      }
    }

    async function fetchLiveSlots() {
      const { data, error } = await sb.from('slots')
        .select(SLOT_COLUMNS)
        .eq('status', 'live')
        .gt('spots_left', 0)
        .gt('starts_at', new Date().toISOString())
        .order('starts_at', { ascending: true })
        .limit(MAX_LIVE_SLOTS);
      if (error) throw error;
      CACHE.slots = (data || []).map(mapSlot);
    }

    async function fetchClientData() {
      const since = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
      const [bk, fav, cards] = await Promise.all([
        sb.from('bookings')
          .select(`id,pin,method,total,qty,status,slot:slots!inner(${SLOT_COLUMNS})`)
          .eq('client_id', STATE.user)
          .eq('status', 'active')
          .gte('slot.starts_at', since)
          .order('created_at', { ascending: false })
          .limit(50),
        sb.from('favorites')
          .select(`slot_id,slot:slots(${SLOT_COLUMNS})`)
          .eq('user_id', STATE.user)
          .order('created_at', { ascending: false })
          .limit(200),
        sb.from('payment_cards').select('id,brand,last4,exp_month,exp_year').eq('user_id', STATE.user).order('created_at', { ascending: false })
      ]);
      if (bk.error) throw bk.error;
      if (fav.error) throw fav.error;
      if (cards.error) throw cards.error;

      CACHE.bookings = (bk.data || [])
        .filter(b => b.slot)
        .map(b => ({ id: b.id, pin: b.pin, method: b.method, total: b.total, qty: b.qty, slot: mapSlot(b.slot) }))
        .sort((a, b) => a.slot.t - b.slot.t);
      CACHE.favorites = new Set((fav.data || []).map(f => f.slot_id));
      CACHE.favoriteSlots = (fav.data || []).filter(f => f.slot).map(f => mapSlot(f.slot));
      CACHE.cards = cards.data || [];
    }

    async function fetchBizSlots() {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const { data, error } = await sb.from('slots')
        .select(`${SLOT_COLUMNS},bookings(id,client_name,pin,total,qty,method,status)`)
        .eq('business_id', STATE.user)
        .neq('status', 'withdrawn')
        .gte('starts_at', startOfDay.toISOString())
        .order('starts_at', { ascending: true })
        .limit(200);
      if (error) throw error;
      CACHE.bizSlots = (data || []).map(mapSlot);
    }

    async function fetchReviews(bizId) {
      if (!bizId || CACHE.reviews[bizId]) return;
      CACHE.reviews[bizId] = [];
      const { data, error } = await sb.from('reviews')
        .select('author,rating,body')
        .eq('business_id', bizId)
        .order('created_at', { ascending: false })
        .limit(5);
      if (!error) {
        CACHE.reviews[bizId] = (data || []).map(r => ({ author: r.author, rating: r.rating, text: r.body }));
        if (STATE.view === 'detail') render();
      }
    }

    async function fetchAdmin() {
      ADMIN.loading = true;
      const tab = STATE.adminTab;
      try {
        const q = STATE.adminSearch.trim();
        const [stats, list] = await Promise.all([
          rpc('admin_stats'),
          STATE.adminTab === 'clients' ? rpc('admin_list_clients', { p_search: q, p_limit: 100, p_offset: 0 })
            : STATE.adminTab === 'businesses' ? rpc('admin_list_businesses', { p_search: q, p_limit: 100, p_offset: 0 })
            : rpc('admin_recent_bookings', { p_limit: 100 })
        ]);
        ADMIN.stats = stats;
        ADMIN[tab] = list || [];
      } finally {
        ADMIN.loading = false;
      }
    }

    async function refreshAll() {
      if (!STATE.user) return;
      if (STATE.role === 'admin') {
        await fetchAdmin();
      } else if (STATE.role === 'biz') {
        await fetchBizSlots();
      } else {
        await Promise.all([fetchLiveSlots(), fetchClientData()]);
      }
    }

    /* ---------- Realtime: cambios de huecos en vivo sin polling ---------- */
    let realtimeChannel = null;
    let realtimeRenderTimer = null;

    function scheduleRealtimeRender() {
      clearTimeout(realtimeRenderTimer);
      realtimeRenderTimer = setTimeout(() => {
        if (['home', 'detail', 'favorites', 'biz_dash'].includes(STATE.view) && !STATE.busy) render();
      }, 400);
    }

    function startRealtime() {
      stopRealtime();
      // Un negocio solo se suscribe a SUS huecos (filtro en el servidor).
      const changes = { event: '*', schema: 'public', table: 'slots' };
      if (STATE.role === 'biz') changes.filter = `business_id=eq.${STATE.user}`;
      realtimeChannel = sb.channel(STATE.role === 'biz' ? `slots-biz-${STATE.user}` : 'slots-live')
        .on('postgres_changes', changes, payload => {
          const row = payload.new && payload.new.id ? payload.new : null;
          const oldId = payload.old && payload.old.id;
          if (STATE.role === 'biz') {
            // El negocio recarga su agenda (incluye nombres y PIN de reservas).
            fetchBizSlots().then(scheduleRealtimeRender).catch(() => {});
            return;
          }
          const id = row ? row.id : oldId;
          CACHE.slots = CACHE.slots.filter(s => s.id !== id);
          if (row && row.status === 'live' && row.spots_left > 0 && Date.parse(row.starts_at) > Date.now()) {
            if (!CACHE.bizById[row.business_id]) {
              // Negocio nuevo: recarga acotada en lugar de una consulta por fila.
              fetchLiveSlots().then(scheduleRealtimeRender).catch(() => {});
              return;
            }
            CACHE.slots.push(mapSlot(row));
            CACHE.slots.sort((a, b) => a.t - b.t);
            CACHE.slots = CACHE.slots.slice(0, MAX_LIVE_SLOTS);
          }
          scheduleRealtimeRender();
        })
        .subscribe();
    }

    function stopRealtime() {
      if (realtimeChannel) {
        sb.removeChannel(realtimeChannel);
        realtimeChannel = null;
      }
    }

    /* ==========================================================================
       5. BÚSQUEDA INSENSIBLE A TILDES Y FILTROS (sobre la caché local)
       ========================================================================== */
    function getFilteredLiveSlots() {
      const now = Date.now();
      const normalizedQuery = normalizeText(STATE.searchQuery);
      const queryTokens = normalizedQuery ? normalizedQuery.split(/\s+/) : [];

      let list = CACHE.slots.filter(s => s.st === 'live' && s.spotsLeft > 0 && s.t > now);

      if (STATE.selectedCat !== 'Todos') {
        const normCat = normalizeText(STATE.selectedCat);
        list = list.filter(s => normalizeText(s.cat) === normCat);
      }

      if (STATE.maxWalkMins < 99) {
        list = list.filter(s => (s.walkMins || 10) <= STATE.maxWalkMins);
      }

      if (queryTokens.length > 0) {
        list = list.filter(s => {
          const haystack = normalizeText([
            s.biz, s.s, s.cat, s.address,
            s.stylist ? s.stylist.name : '',
            s.stylist ? s.stylist.role : '',
            ...(s.tags || [])
          ].join(' '));
          return queryTokens.every(token => haystack.includes(token));
        });
      }

      if (STATE.sortBy === 'discount') {
        list.sort((a, b) => b.disc - a.disc);
      } else if (STATE.sortBy === 'price') {
        list.sort((a, b) => finalPrice(a) - finalPrice(b));
      } else if (STATE.sortBy === 'rating') {
        list.sort((a, b) => b.rating - a.rating);
      } else {
        list.sort((a, b) => a.t - b.t);
      }
      return list;
    }

    function getUserBookings() {
      if (!STATE.user || STATE.role !== 'cli') return [];
      return CACHE.bookings;
    }

    function isFavorite(slotId) {
      if (!STATE.user || STATE.role !== 'cli') return false;
      return CACHE.favorites.has(slotId);
    }

    function findSlot(id) {
      return CACHE.slots.find(s => s.id === id)
        || CACHE.favoriteSlots.find(s => s.id === id)
        || (CACHE.bookings.find(b => b.slot.id === id) || {}).slot
        || null;
    }


    /* ==========================================================================
       6. PANTALLA 1: INICIO DE SESIÓN UNIFICADO (AUTODETECCIÓN DE ROL)
       ========================================================================== */
    function viewLogin() {
      const mode = STATE.authMode;
      const isReg = mode === 'register';
      const isForgot = mode === 'forgot';
      return `
        <div class="scroll-area fade-in" style="display:flex; flex-direction:column; justify-content:center;">
          <div style="text-align:center; margin-bottom:22px;">
            <div style="display:inline-block; margin-bottom:12px; filter:drop-shadow(0 14px 26px rgba(6,24,61,0.22));">
              ${renderGappySquircle(80)}
            </div>
            <h1 style="font-size:30px; font-weight:800; color:var(--navy); letter-spacing:-0.03em; margin-bottom:5px;">Gappy</h1>
            <p style="font-size:13.5px; color:var(--ink-soft); max-width:295px; margin:0 auto; line-height:1.4;">
              ${isReg
                ? 'Crea tu cuenta en segundos y caza citas de última hora en tu barrio.'
                : isForgot
                  ? 'Te enviaremos un enlace para crear una contraseña nueva.'
                  : 'Inicia sesión con tu cuenta. Detectamos automáticamente si eres cliente o negocio.'}
            </p>
          </div>

          <div class="input-card">
            <div style="display:flex; gap:6px; background:var(--card-soft); padding:5px; border-radius:14px; margin-bottom:16px;">
              <button type="button" data-action="setAuthMode" data-arg="login" style="flex:1; padding:9px; border-radius:10px; font-size:13px; font-weight:800; ${!isReg ? 'background:var(--navy); color:#FFFFFF;' : 'color:var(--mute);'}">Iniciar sesión</button>
              <button type="button" data-action="setAuthMode" data-arg="register" style="flex:1; padding:9px; border-radius:10px; font-size:13px; font-weight:800; ${isReg ? 'background:var(--navy); color:#FFFFFF;' : 'color:var(--mute);'}">Crear cuenta</button>
            </div>

            <div id="auth-msg">${renderAuthError()}</div>
            ${STATE.authInfo ? `
              <div style="background:var(--mint-soft); border-left:3px solid var(--mint-dark); padding:10px 12px; border-radius:10px; font-size:12.5px; font-weight:600; color:var(--ink); margin-bottom:14px;" role="status">
                ${esc(STATE.authInfo)}
              </div>
            ` : ''}

            ${isReg ? `
              <form data-submit="handleRegister" novalidate>
                <div class="field">
                  <label for="reg-name">Nombre y apellidos</label>
                  <input type="text" id="reg-name" autocomplete="name" maxlength="80" placeholder="Tu nombre" required>
                </div>
                <div class="field">
                  <label for="reg-user">Email</label>
                  <input type="email" id="reg-user" autocomplete="email" maxlength="254" placeholder="tu@email.com" required>
                </div>
                <div class="field">
                  <label for="reg-pass">Contraseña</label>
                  <input type="password" id="reg-pass" autocomplete="new-password" minlength="8" maxlength="72" placeholder="Mínimo 8 caracteres, letras y números" required>
                </div>
                <button type="submit" class="btn-pill navy" style="margin-top:6px;">Crear cuenta</button>
              </form>
            ` : isForgot ? `
              <form data-submit="handleForgot" novalidate>
                <div class="field">
                  <label for="forgot-email">Email de tu cuenta</label>
                  <input type="email" id="forgot-email" autocomplete="email" maxlength="254" placeholder="tu@email.com" required>
                </div>
                <button type="submit" class="btn-pill navy" style="margin-top:6px;">Enviar enlace</button>
              </form>
            ` : `
              <form data-submit="handleUnifiedLogin" novalidate>
                <div class="field">
                  <label for="auth-id">Email</label>
                  <input type="email" id="auth-id" autocomplete="username" maxlength="254" placeholder="tu@email.com" required>
                </div>
                <div class="field">
                  <label for="auth-pw">Contraseña</label>
                  <input type="password" id="auth-pw" autocomplete="current-password" maxlength="72" placeholder="••••••••" required>
                </div>
                <button type="submit" class="btn-pill navy" style="margin-top:6px;">Entrar en Gappy</button>
              </form>
            `}
          </div>

          <div style="text-align:center; margin-top:4px;">
            ${isForgot
              ? `<button type="button" data-action="setAuthMode" data-arg="login" style="font-size:12.5px; font-weight:700; color:var(--navy);">← Volver a iniciar sesión</button>`
              : `<button type="button" data-action="setAuthMode" data-arg="forgot" style="font-size:12.5px; font-weight:700; color:var(--navy);">¿Has olvidado tu contraseña?</button>`}
          </div>
        </div>
      `;
    }

    function renderAuthError() {
      return STATE.authError ? `
        <div style="background:var(--coral-soft); border-left:3px solid var(--coral); padding:10px 12px; border-radius:10px; font-size:12.5px; font-weight:600; color:var(--ink); margin-bottom:14px;" role="alert">
          ${esc(STATE.authError)}
        </div>
      ` : '';
    }

    function viewResetPassword() {
      return `
        <div class="scroll-area fade-in" style="display:flex; flex-direction:column; justify-content:center;">
          <div style="text-align:center; margin-bottom:18px;">${renderGappySquircle(64)}</div>
          <form class="input-card" data-submit="handleResetPassword" novalidate>
            <h1 style="font-size:18px; font-weight:800; color:var(--navy); margin-bottom:12px;">Crea una contraseña nueva</h1>
            <div class="field">
              <label for="reset-pw">Nueva contraseña</label>
              <input type="password" id="reset-pw" autocomplete="new-password" minlength="8" maxlength="72" required>
            </div>
            <div class="field">
              <label for="reset-rep">Repite la contraseña</label>
              <input type="password" id="reset-rep" autocomplete="new-password" minlength="8" maxlength="72" required>
            </div>
            <button type="submit" class="btn-pill navy">Guardar contraseña</button>
          </form>
        </div>
      `;
    }

    /* ==========================================================================
       7. BARRA SUPERIOR Y MENÚ LATERAL DESLIZABLE (DRAWER)
       ========================================================================== */
    function renderConsumerTopbar() {
      const u = currentUser();
      const initials = u.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
      const bookingsCount = getUserBookings().length;

      return `
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="icon-btn" data-action="toggleDrawer" data-arg="true" aria-label="Abrir menú lateral">
              ${ICONS.menu}
            </button>
            ${renderGappyHeaderLogo()}
          </div>
          <div class="topbar-right">
            <button type="button" class="icon-btn" data-action="navTo" data-arg="bookings" aria-label="Mis citas reservadas">
              ${ICONS.bag}
              ${bookingsCount > 0 ? `<span class="badge-count">${bookingsCount}</span>` : ''}
            </button>
            <button type="button" class="avatar-pill" data-action="toggleDrawer" data-arg="true" aria-label="Perfil de ${esc(u.name)}">
              ${esc(initials)}
            </button>
          </div>
        </header>
      `;
    }

    function renderDrawer() {
      const u = currentUser();
      if (!u) return '';
      const isBiz = STATE.role === 'biz';
      const isAdmin = STATE.role === 'admin';
      const bookingsCount = getUserBookings().length;
      const favCount = (u.favorites || []).length;
      const initials = u.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

      return `
        <div class="drawer-backdrop ${STATE.drawerOpen ? 'open' : ''}" data-action="toggleDrawer" data-arg="false"></div>
        <aside class="drawer-panel ${STATE.drawerOpen ? 'open' : ''}" aria-label="Menú principal de Gappy">
          <!-- 1. CABECERA DEL MENÚ LATERAL (PERFIL DEL USUARIO) -->
          <button type="button" class="drawer-profile-card" data-action="drawerNav" data-arg="account_profile" aria-label="Editar perfil de ${esc(u.name)}">
            <div class="avatar-pill" style="width:44px; height:44px; font-size:14px;">${esc(initials)}</div>
            <div style="min-width:0; flex:1;">
              <div style="font-weight:800; font-size:14.5px; color:var(--navy); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(u.name)}</div>
              <div style="font-size:11.5px; color:var(--ink-soft); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(u.email || '')}</div>
              <div style="display:flex; align-items:center; gap:6px; margin-top:4px; flex-wrap:wrap;">
                <span style="font-size:10.5px; font-weight:800; background:${isBiz ? 'var(--mint-soft)' : 'var(--coral-soft)'}; color:${isBiz ? 'var(--mint-dark)' : 'var(--coral-dark)'}; padding:2px 8px; border-radius:999px;">
                  ${isAdmin ? 'Administrador' : isBiz ? 'Salón Asociado' : 'Cliente Gappy'}
                </span>
                ${u.phone ? `<span style="font-size:10.5px; color:var(--mute); font-weight:600;">${esc(u.phone)}</span>` : ''}
              </div>
            </div>
            ${ICONS.chevronRight}
          </button>

          <div class="drawer-nav-scroll">
            <!-- 2. APARTADO 1 · EXPLORAR / GESTIÓN -->
            <div class="drawer-section-label">${isAdmin ? 'Administración' : isBiz ? 'Gestión de Salón' : 'Explorar'}</div>
            ${isAdmin ? `
              <button type="button" class="drawer-item ${STATE.view === 'admin_dash' ? 'active' : ''}" data-action="drawerNav" data-arg="admin_dash">
                <span class="drawer-item-left">${ICONS.shield} <span>Panel de administración</span></span>
              </button>
            ` : isBiz ? `
              <button type="button" class="drawer-item ${STATE.view === 'biz_dash' ? 'active' : ''}" data-action="drawerNav" data-arg="biz_dash">
                <span class="drawer-item-left">${ICONS.clock} <span>Agenda de Hoy</span></span>
              </button>
              <button type="button" class="drawer-item ${STATE.view === 'biz_new' ? 'active' : ''}" data-action="drawerNav" data-arg="biz_new">
                <span class="drawer-item-left">${ICONS.plus} <span>Publicar Nuevo Hueco</span></span>
              </button>
              <button type="button" class="drawer-item ${STATE.view === 'biz_settings' ? 'active' : ''}" data-action="drawerNav" data-arg="biz_settings">
                <span class="drawer-item-left">${ICONS.pin} <span>Ficha del Salón</span></span>
              </button>
            ` : `
              <button type="button" class="drawer-item ${STATE.view === 'home' ? 'active' : ''}" data-action="drawerNav" data-arg="home">
                <span class="drawer-item-left">${CAT_ICONS['Todos'].replace('24', '18').replace('24', '18')} <span>Inicio (Explorar huecos)</span></span>
              </button>
              <button type="button" class="drawer-item ${STATE.view === 'bookings' ? 'active' : ''}" data-action="drawerNav" data-arg="bookings">
                <span class="drawer-item-left">${ICONS.bag} <span>Mis Citas y PIN</span></span>
                ${bookingsCount > 0 ? `<span style="background:${STATE.view === 'bookings' ? 'var(--mint)' : 'var(--coral)'}; color:${STATE.view === 'bookings' ? 'var(--navy)' : '#fff'}; font-size:11px; font-weight:800; padding:2px 8px; border-radius:999px;">${bookingsCount}</span>` : ''}
              </button>
              <button type="button" class="drawer-item ${STATE.view === 'favorites' ? 'active' : ''}" data-action="drawerNav" data-arg="favorites">
                <span class="drawer-item-left">${ICONS.heart(false)} <span>Salones Favoritos</span></span>
                ${favCount > 0 ? `<span style="font-size:11px; font-weight:800; opacity:0.85;">${favCount}</span>` : ''}
              </button>
              <button type="button" class="drawer-item ${STATE.view === 'radar' ? 'active' : ''}" data-action="drawerNav" data-arg="radar">
                <span class="drawer-item-left">${ICONS.radar} <span>Radar WhatsApp</span></span>
              </button>
            `}

            <!-- 3. APARTADO 2 · MI CUENTA Y AJUSTES -->
            <div class="drawer-section-label">Mi Cuenta y Ajustes</div>
            <button type="button" class="drawer-item ${STATE.view === 'account_profile' ? 'active' : ''}" data-action="drawerNav" data-arg="account_profile">
              <span class="drawer-item-left">${ICONS.user} <span>Datos personales</span></span>
              ${ICONS.chevronRight}
            </button>
            <button type="button" class="drawer-item ${STATE.view === 'account_email' ? 'active' : ''}" data-action="drawerNav" data-arg="account_email">
              <span class="drawer-item-left">${ICONS.mail} <span>Cambiar correo electrónico</span></span>
              ${ICONS.chevronRight}
            </button>
            <button type="button" class="drawer-item ${STATE.view === 'account_security' ? 'active' : ''}" data-action="drawerNav" data-arg="account_security">
              <span class="drawer-item-left">${ICONS.lock} <span>Contraseña y seguridad</span></span>
              ${ICONS.chevronRight}
            </button>
            <button type="button" class="drawer-item ${STATE.view === 'account_notifications' ? 'active' : ''}" data-action="drawerNav" data-arg="account_notifications">
              <span class="drawer-item-left">${ICONS.bell} <span>Notificaciones</span></span>
              ${ICONS.chevronRight}
            </button>
            ${isAdmin ? '' : `
            <button type="button" class="drawer-item ${STATE.view === 'account_payments' ? 'active' : ''}" data-action="drawerNav" data-arg="account_payments">
              <span class="drawer-item-left">${ICONS.card} <span>${isBiz ? 'Cuenta de cobros y NIF' : 'Métodos de pago'}</span></span>
              ${ICONS.chevronRight}
            </button>`}

            <!-- 4. APARTADO 3 · AYUDA Y LEGAL -->
            <div class="drawer-section-label">Ayuda y Legal</div>
            <button type="button" class="drawer-item ${STATE.view === 'legal_help' ? 'active' : ''}" data-action="drawerNav" data-arg="legal_help">
              <span class="drawer-item-left">${ICONS.help} <span>Centro de ayuda</span></span>
              ${ICONS.chevronRight}
            </button>
            <button type="button" class="drawer-item ${STATE.view === 'legal_privacy' ? 'active' : ''}" data-action="drawerNav" data-arg="legal_privacy">
              <span class="drawer-item-left">${ICONS.shield} <span>Política de privacidad</span></span>
              ${ICONS.chevronRight}
            </button>
            <button type="button" class="drawer-item ${STATE.view === 'legal_terms' ? 'active' : ''}" data-action="drawerNav" data-arg="legal_terms">
              <span class="drawer-item-left">${ICONS.fileText} <span>Términos y condiciones</span></span>
              ${ICONS.chevronRight}
            </button>
            <button type="button" class="drawer-item ${STATE.view === 'legal_cookies' ? 'active' : ''}" data-action="drawerNav" data-arg="legal_cookies">
              <span class="drawer-item-left">${ICONS.cookie} <span>Política de cookies y datos</span></span>
              ${ICONS.chevronRight}
            </button>
          </div>

          <!-- 5. PIE DEL MENÚ -->
          <div style="padding-top:10px; border-top:1px solid var(--line);">
            <button type="button" class="drawer-item" data-action="logout" style="color:#D32F2F; margin-bottom:4px;">
              <span class="drawer-item-left">${ICONS.logout} <span>Cerrar sesión</span></span>
            </button>
            <div style="text-align:center; font-size:11px; font-weight:700; color:var(--mute); padding-top:2px;">
              Gappy · Edición Barrio v2.0
            </div>
          </div>
        </aside>
      `;
    }

    /* ==========================================================================
       8. ESCAPARATE DE CONSUMIDOR (HOME)
       ========================================================================== */
    function viewConsumerHome() {
      const filteredSlots = getFilteredLiveSlots();
      const categories = ['Todos', 'Peluquería', 'Estética', 'Barbería', 'Uñas', 'Masajes', 'Fisio'];
      const hasActiveFilters = STATE.sortBy !== 'soon' || STATE.maxWalkMins < 99;

      // Huecos Urgentes (próximas 2h = <= 120 min) dentro de los resultados filtrados
      const urgentSlots = filteredSlots.filter(s => minsUntil(s.t) <= 120);
      const carouselSlots = urgentSlots.length ? urgentSlots : filteredSlots;
      if (STATE.featuredIndex >= carouselSlots.length) STATE.featuredIndex = 0;

      // Mejores ofertas de hoy (ordenadas por mayor descuento o criterio activo)
      const bestDeals = [...filteredSlots].sort((a, b) => b.disc - a.disc);

      return `
        <div class="scroll-area fade-in">
          ${renderConsumerTopbar()}

          <h1 class="hero-title">
            Aprovecha los
            <strong>Huecos libres hoy</strong>
          </h1>

          <!-- Buscador sin distinción de tildes + botón de filtros -->
          <div class="search-bar">
            ${ICONS.search}
            <input
              type="search"
              id="search-input"
              value="${esc(STATE.searchQuery)}"
              placeholder="Busca servicio, salón o barrio..."
              data-input="handleSearchInput"
              aria-label="Buscar negocio, servicio o barrio sin importar tildes"
            >
            ${STATE.searchQuery ? `
              <button type="button" data-action="handleSearchInput" style="padding:4px 6px; color:var(--mute); font-weight:800;" aria-label="Limpiar búsqueda">×</button>
            ` : ''}
            <button type="button" class="filter-trigger ${hasActiveFilters ? 'has-filters' : ''}" data-action="toggleFilterSheet" data-arg="true" aria-label="Ordenar y filtrar">
              ${ICONS.sliders}
            </button>
          </div>

          <!-- Categorías -->
          <div class="section-head">
            <h2 class="section-title">Categorías</h2>
            <span class="section-sub">${filteredSlots.length} disponibles</span>
          </div>

          <div class="cat-row" role="tablist" aria-label="Categorías de servicios">
            ${categories.map(cat => `
              <button
                type="button"
                role="tab"
                aria-selected="${STATE.selectedCat === cat}"
                class="cat-item ${STATE.selectedCat === cat ? 'active' : ''}"
                data-action="selectCategory" data-arg="${cat}"
              >
                <div class="cat-box">${CAT_ICONS[cat]}</div>
                <span class="cat-label">${cat}</span>
              </button>
            `).join('')}
          </div>

          <!-- Carrusel horizontal: Huecos Urgentes (Próximas 2h) -->
          <div class="section-head">
            <h2 class="section-title">Huecos Urgentes (Próximas 2h)</h2>
            <span class="section-sub">En vivo</span>
          </div>

          ${carouselSlots.length ? `
            <div class="featured-row" id="featured-carousel" data-scroll="handleCarouselScroll">
              ${carouselSlots.map((s, idx) => {
                const isElevated = idx === STATE.featuredIndex;
                const fav = isFavorite(s.id);
                return `
                  <article
                    class="slot-card ${isElevated ? 'elevated' : ''}"
                    data-action="openSlotDetail" data-arg="${s.id}"
                  >
                    <div class="slot-top-badges">
                      <span class="disc-pill">−${esc(s.disc)}%</span>
                      <span class="time-pill">En ${minsUntil(s.t)} min</span>
                    </div>

                    <div class="slot-visual">
                      ${renderServiceArt(s.cat, isElevated ? 64 : 54)}
                    </div>

                    <h3 class="slot-name">${esc(s.s)}</h3>
                    <p class="slot-salon">${esc(s.biz)} · ${esc(s.walkMins)} min</p>

                    <div class="slot-rating">
                      ${ICONS.star}
                      <span>${ratingText(s)}</span>
                    </div>

                    <div class="slot-bottom">
                      <div class="price-group tabular">
                        <span class="price-now">${eur(finalPrice(s))}</span>
                        <span class="price-old">${eur(s.p)}</span>
                      </div>
                      <div class="mini-actions">
                        <button
                          type="button"
                          class="mini-icon-btn ${fav ? 'fav-on' : ''}"
                          data-action="toggleFavorite" data-arg="${s.id}"
                          aria-label="Guardar en favoritos"
                        >
                          ${ICONS.heart(fav)}
                        </button>
                        <button
                          type="button"
                          class="mini-icon-btn book-quick"
                          data-action="quickBookFromCard" data-arg="${s.id}"
                          aria-label="Bloquear hueco rápido"
                        >
                          ${ICONS.plus}
                        </button>
                      </div>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>

            <!-- Sección: Mejores ofertas de hoy -->
            <div class="section-head" style="margin-top:6px;">
              <h2 class="section-title">Mejores ofertas de hoy</h2>
              <span class="section-sub">Cerca de ti</span>
            </div>

            <div class="deals-list">
              ${bestDeals.map(s => `
                <article class="deal-row-card" data-action="openSlotDetail" data-arg="${s.id}">
                  <div class="deal-row-art">
                    <span class="deal-row-badge">−${esc(s.disc)}%</span>
                    ${renderServiceArt(s.cat, 42)}
                  </div>
                  <div class="deal-row-body">
                    <h3 class="deal-row-title">${esc(s.s)}</h3>
                    <div class="deal-row-biz">${esc(s.biz)} · Hoy ${esc(formatHour(s.t))}</div>
                    <div class="deal-row-meta">
                      <span style="display:inline-flex; align-items:center; gap:3px; color:var(--mint-dark);">${ICONS.walk} ${esc(s.walkMeters)} m · ${esc(s.walkMins)} min</span>
                      <span>· ★ ${ratingText(s)}</span>
                    </div>
                  </div>
                  <div class="deal-row-right tabular">
                    <div class="price-now" style="font-size:17px;">${eur(finalPrice(s))}</div>
                    <div class="price-old" style="font-size:11.5px;">${eur(s.p)}</div>
                  </div>
                </article>
              `).join('')}
            </div>
          ` : `
            <div class="input-card" style="text-align:center; padding:34px 20px;">
              ${CACHE.slots.length === 0 ? `
                <p style="font-weight:800; font-size:16px; color:var(--navy); margin-bottom:6px;">Todavía no hay huecos publicados</p>
                <p style="font-size:13px; color:var(--mute);">Cuando un negocio de tu zona libere una cita aparecerá aquí al momento.</p>
              ` : `
                <p style="font-weight:800; font-size:16px; color:var(--navy); margin-bottom:6px;">No encontramos huecos con esa búsqueda</p>
                <p style="font-size:13px; color:var(--mute); margin-bottom:18px;">Prueba con otro negocio, servicio o amplía la distancia máxima.</p>
                <button type="button" class="btn-pill navy" style="padding:13px 20px; font-size:13.5px;" data-action="resetFilters">Ver todos los huecos</button>
              `}
            </div>
          `}
        </div>

        <!-- Bottom Sheet de Filtros Rápidos -->
        <div class="drawer-backdrop ${STATE.filterOpen ? 'open' : ''}" data-action="toggleFilterSheet" data-arg="false"></div>
        <div class="sheet-panel ${STATE.filterOpen ? 'open' : ''}" role="dialog" aria-label="Ordenar y filtrar">
          <div style="width:40px; height:4px; border-radius:99px; background:var(--line); margin:0 auto 16px;"></div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px;">
            <h3 style="font-size:18px; font-weight:800; color:var(--navy);">Ordenar y filtrar</h3>
            <button type="button" data-action="resetFilters" style="font-size:13px; font-weight:800; color:var(--coral);">Restablecer</button>
          </div>

          <p style="font-size:11.5px; font-weight:800; color:var(--ink-soft); text-transform:uppercase; letter-spacing:0.05em;">Ordenar por</p>
          <div class="chip-group" style="margin-bottom:20px;">
            <button type="button" class="filter-chip ${STATE.sortBy === 'soon' ? 'active' : ''}" data-action="setSort" data-arg="soon">Hora más cercana</button>
            <button type="button" class="filter-chip ${STATE.sortBy === 'discount' ? 'active' : ''}" data-action="setSort" data-arg="discount">Mayor descuento</button>
            <button type="button" class="filter-chip ${STATE.sortBy === 'price' ? 'active' : ''}" data-action="setSort" data-arg="price">Menor precio</button>
            <button type="button" class="filter-chip ${STATE.sortBy === 'rating' ? 'active' : ''}" data-action="setSort" data-arg="rating">Mejor valorado</button>
          </div>

          <p style="font-size:11.5px; font-weight:800; color:var(--ink-soft); text-transform:uppercase; letter-spacing:0.05em;">Distancia máxima a pie</p>
          <div class="chip-group" style="margin-bottom:24px;">
            <button type="button" class="filter-chip ${STATE.maxWalkMins === 99 ? 'active' : ''}" data-action="setWalk" data-arg="99">Toda la ciudad</button>
            <button type="button" class="filter-chip ${STATE.maxWalkMins === 5 ? 'active' : ''}" data-action="setWalk" data-arg="5">&lt; 5 min (400 m)</button>
            <button type="button" class="filter-chip ${STATE.maxWalkMins === 10 ? 'active' : ''}" data-action="setWalk" data-arg="10">&lt; 10 min (800 m)</button>
            <button type="button" class="filter-chip ${STATE.maxWalkMins === 15 ? 'active' : ''}" data-action="setWalk" data-arg="15">&lt; 15 min (1,2 km)</button>
          </div>

          <button type="button" class="btn-pill navy" data-action="toggleFilterSheet" data-arg="false">Aplicar filtros</button>
        </div>
      `;
    }

    /* ==========================================================================
       9. PANTALLA DE DETALLE DEL HUECO
       ========================================================================== */
    function viewSlotDetail() {
      const s = findSlot(STATE.detailSlotId);
      if (!s) {
        setTimeout(() => navTo('home'), 0);
        return '';
      }
      fetchReviews(s.bizId);
      const fav = isFavorite(s.id);
      const bookingsCount = getUserBookings().length;
      const priceFinal = finalPrice(s);
      const otherLive = CACHE.slots.filter(x => x.id !== s.id && x.st === 'live' && x.spotsLeft > 0 && x.t > Date.now());
      const st = s.stylist || {
        name: 'Equipo del Salón',
        role: 'Especialista',
        note: '',
        includes: []
      };

      let slideHtml = '';
      if (STATE.detailSlide === 0) {
        slideHtml = `
          <div style="text-align:center;">
            <div style="display:inline-flex; gap:8px; margin-bottom:10px; flex-wrap:wrap; justify-content:center;">
              <span class="disc-pill">−${esc(s.disc)}% AHORRO</span>
              <span class="time-pill">Hoy ${esc(formatHour(s.t))} · En ${minsUntil(s.t)} min</span>
            </div>
            <div style="margin:6px auto;">${renderServiceArt(s.cat, 102)}</div>
            <div class="tabular" style="display:flex; justify-content:center; align-items:baseline; gap:8px; margin-top:4px;">
              <span style="font-size:24px; font-weight:800; color:var(--navy);">${eur(priceFinal)}</span>
              <span style="font-size:14px; color:var(--mute); text-decoration:line-through;">${eur(s.p)}</span>
            </div>
          </div>
        `;
      } else if (STATE.detailSlide === 1) {
        slideHtml = `
          <div style="width:100%;">
            <div style="font-size:12.5px; font-weight:800; color:var(--navy); margin-bottom:10px;">Qué incluye este turno:</div>
            <div style="display:flex; flex-direction:column; gap:8px;">
              ${(st.includes.length ? st.includes : [`${s.s} · ${s.d} min`]).map(item => `
                <div style="display:flex; align-items:center; gap:8px; font-size:12.5px; font-weight:600; color:var(--ink-soft);">
                  ${ICONS.check}
                  <span>${esc(item)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      } else {
        const cachedRevs = CACHE.reviews[s.bizId] || [];
        const revs = cachedRevs;
        slideHtml = `
          <div style="width:100%; display:flex; flex-direction:column; gap:9px;">
            <div style="font-size:12px; font-weight:800; color:var(--navy);">Reseñas (${esc(revs.length)})</div>
            ${revs.length ? '' : '<p style="font-size:12.5px; color:var(--mute);">Este negocio todavía no tiene reseñas.</p>'}
            ${revs.map(r => `
              <div style="background:var(--card-soft); padding:10px 12px; border-radius:14px;">
                <div style="display:flex; justify-content:space-between; font-size:11.5px; font-weight:800; margin-bottom:3px;">
                  <span>${esc(r.author)}</span>
                  <span style="color:var(--gold);">${'★'.repeat(Math.max(1, Math.min(5, Number(r.rating) || 0)))}</span>
                </div>
                <p style="font-size:12px; color:var(--ink-soft); line-height:1.35;">“${esc(r.text)}”</p>
              </div>
            `).join('')}
          </div>
        `;
      }

      return `
        <div class="scroll-area with-sticky-cta fade-in">
          <header class="topbar">
            <button type="button" class="icon-btn" data-action="navTo" data-arg="home" aria-label="Volver atrás">
              ${ICONS.back}
            </button>
            ${renderGappyHeaderLogo()}
            <button type="button" class="icon-btn" data-action="navTo" data-arg="bookings" aria-label="Mis citas">
              ${ICONS.bag}
              ${bookingsCount > 0 ? `<span class="badge-count">${bookingsCount}</span>` : ''}
            </button>
          </header>

          <!-- Cabecera visual interactiva -->
          <div class="detail-viewer" data-swipe="detail">
            <div class="slide-stage">
              <button type="button" class="slide-arrow prev" data-action="stepDetailSlide" data-arg="-1" aria-label="Anterior">‹</button>
              ${slideHtml}
              <button type="button" class="slide-arrow next" data-action="stepDetailSlide" data-arg="1" aria-label="Siguiente">›</button>
            </div>
            <div class="dots-row" role="tablist">
              <button type="button" class="dot ${STATE.detailSlide === 0 ? 'active' : ''}" data-action="setDetailSlide" data-arg="0" aria-label="Precio y hora"></button>
              <button type="button" class="dot ${STATE.detailSlide === 1 ? 'active' : ''}" data-action="setDetailSlide" data-arg="1" aria-label="Servicios incluidos"></button>
              <button type="button" class="dot ${STATE.detailSlide === 2 ? 'active' : ''}" data-action="setDetailSlide" data-arg="2" aria-label="Opiniones"></button>
            </div>
          </div>

          <!-- Título y acciones -->
          <div class="detail-header-row">
            <h1 class="detail-title">${esc(s.s)}</h1>
            <div class="detail-actions">
              <button type="button" class="icon-btn ${fav ? 'fav-on' : ''}" data-action="toggleFavorite" data-arg="${s.id}" aria-label="Guardar en favoritos">
                ${ICONS.heart(fav)}
              </button>
              <button type="button" class="icon-btn" data-action="shareSlot" data-arg="${s.id}" aria-label="Compartir oferta">
                ${ICONS.share}
              </button>
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:5px; font-size:13px; font-weight:600; color:var(--ink-soft); margin-bottom:6px;">
            ${ICONS.pin}
            <span>${esc(s.biz)} · ${esc(s.address)}</span>
          </div>

          <div style="display:flex; align-items:center; gap:6px; font-size:13px; font-weight:700;">
            ${ICONS.star}
            <span>${s.reviewsCount > 0 ? `${esc(s.rating)}` : 'Nuevo en Gappy'}</span>
            ${s.reviewsCount > 0 ? `<span style="color:var(--mute); font-weight:500;">(${esc(s.reviewsCount)} reseñas)</span>` : ''}
          </div>

          <!-- Píldoras de información clave: Duración, Distancia, Cancelación gratis -->
          <div class="pills-strip">
            <div class="info-chip">
              ${ICONS.clock}
              <span>Duración: ${esc(s.d)} min</span>
            </div>
            <div class="info-chip">
              ${ICONS.walk}
              <span>Distancia: ${esc(s.walkMeters)} m · ${esc(s.walkMins)} min</span>
            </div>
            <div class="info-chip">
              ${ICONS.shield}
              <span>Cancelación gratis hasta 30 min antes</span>
            </div>
          </div>

          <!-- Nota humana del profesional que atiende -->
          <div class="human-note-card">
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">
              <div class="avatar-pill" style="width:36px; height:36px; font-size:12px;">
                ${esc(st.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase())}
              </div>
              <div>
                <div style="font-size:13px; font-weight:800; color:var(--navy);">Te atiende ${esc(st.name)}</div>
                <div style="font-size:11.5px; color:var(--mint-dark); font-weight:700;">${esc(st.role)}</div>
              </div>
            </div>
            ${st.note ? `<p style="font-size:12.5px; color:var(--ink-soft); line-height:1.45; font-style:italic;">“${esc(st.note)}”</p>` : ''}
          </div>

          <!-- También libre hoy -->
          ${otherLive.length ? `
            <div class="section-head">
              <h2 class="section-title" style="font-size:15px;">También libre hoy</h2>
            </div>
            <div class="also-free-row">
              ${otherLive.map(other => `
                <article class="mini-deal-card" data-action="openSlotDetail" data-arg="${other.id}">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                    <span class="disc-pill" style="font-size:10px; padding:3px 7px;">−${esc(other.disc)}%</span>
                    <span style="font-size:11px; font-weight:700; color:var(--mute);">${esc(formatHour(other.t))}</span>
                  </div>
                  <div style="font-size:12.5px; font-weight:800; color:var(--ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:2px;">${esc(other.s)}</div>
                  <div style="font-size:11px; color:var(--mute); margin-bottom:6px;">${esc(other.biz)}</div>
                  <div class="tabular" style="font-size:14px; font-weight:800; color:var(--navy);">${eur(finalPrice(other))}</div>
                </article>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <!-- Botón fijo inferior grande -->
        <div class="sticky-cta-bar">
          <button type="button" class="btn-pill" data-action="navTo" data-arg="checkout">
            ${ICONS.bag.replace('#06183D', '#FFFFFF')}
            <span>Bloquear hueco · ${eur(priceFinal)}</span>
          </button>
        </div>
      `;
    }

    /* ==========================================================================
       10. FLUJO COMPLETO DE PAGO Y CONFIRMACIÓN
       ========================================================================== */
    function viewCheckout() {
      const s = findSlot(STATE.detailSlotId);
      if (!s || s.st !== 'live' || s.spotsLeft < 1 || s.t <= Date.now()) {
        setTimeout(() => { toast('Este hueco ya no está disponible'); navTo('home'); }, 0);
        return '';
      }
      const u = currentUser();
      const savedCard = (u.cards || [])[0];
      const savedLabel = savedCard ? `${savedCard.brand} •••• ${savedCard.last4}` : '';
      const priceFinal = finalPrice(s);
      const savedAmount = s.p - priceFinal;

      return `
        <div class="scroll-area fade-in">
          <header class="topbar">
            <button type="button" class="icon-btn" data-action="navTo" data-arg="detail" aria-label="Volver">
              ${ICONS.back}
            </button>
            <span style="font-weight:800; font-size:16px; color:var(--navy);">Finalizar reserva</span>
            <div style="width:40px;"></div>
          </header>

          <div class="input-card" style="display:flex; gap:14px; align-items:center;">
            <div style="width:62px; height:62px; border-radius:18px; background:#E7F6F3; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
              ${renderServiceArt(s.cat, 44)}
            </div>
            <div style="flex:1; min-width:0;">
              <h2 style="font-size:15.5px; font-weight:800; color:var(--navy); margin-bottom:2px;">${esc(s.s)}</h2>
              <p style="font-size:12.5px; color:var(--ink-soft); font-weight:600;">${esc(s.biz)} · Hoy ${esc(formatHour(s.t))}</p>
              <div style="display:flex; justify-content:space-between; align-items:baseline; margin-top:8px;">
                <span style="font-size:12px; font-weight:800; color:var(--mint-dark);">Ahorras ${eur(savedAmount)} (−${esc(s.disc)}%)</span>
                <span class="tabular" style="font-size:21px; font-weight:800; color:var(--navy);">${eur(priceFinal)}</span>
              </div>
            </div>
          </div>

          <p style="font-size:11.5px; font-weight:800; color:var(--ink-soft); text-transform:uppercase; letter-spacing:0.05em; margin:18px 0 12px;">Elige método de pago</p>

          <div style="display:flex; flex-direction:column; gap:10px;">
            <button type="button" class="btn-pill apple" data-action="completeBooking" data-arg="apple_pay">
               Pagar con Apple Pay
            </button>

            ${savedCard ? `
              <button type="button" class="btn-pill navy" data-action="completeBooking" data-arg="card:${esc(savedCard.id)}">
                Pagar con tarjeta ${esc(savedLabel)}
              </button>
            ` : ''}

            <button type="button" class="btn-pill secondary" data-action="openCardForm" data-arg="checkout">
              ${savedCard ? '+ Añadir otra tarjeta' : '+ Pagar con tarjeta de crédito / débito'}
            </button>
          </div>

          <!-- Compromiso anti no-show para pago en el salón -->
          <div class="input-card" style="margin-top:18px; border-left:4px solid var(--coral);">
            <button type="button" data-action="completeBooking" data-arg="salon" style="width:100%; text-align:left; font-weight:800; font-size:14.5px; color:var(--navy); display:flex; justify-content:space-between; align-items:center;">
              <span>Pagar en el salón al llegar</span>
              <span style="color:var(--coral); font-size:18px;">→</span>
            </button>
            <p style="font-size:12px; color:var(--ink-soft); margin-top:6px; line-height:1.45;">
              <strong>Compromiso anti no-show:</strong> El negocio bloquea esta silla solo para ti. Puedes cancelar gratis hasta 30 min antes; si no asistes sin avisar, se suspenderá tu acceso a ofertas de última hora en Gappy.
            </p>
          </div>
        </div>
      `;
    }

    function viewCardForm() {
      const isCheckout = STATE.cardReturnView === 'checkout';
      return `
        <div class="scroll-area fade-in">
          <header class="topbar">
            <button type="button" class="icon-btn" data-action="navTo" data-arg="${STATE.cardReturnView}" aria-label="Cancelar">
              ${ICONS.back}
            </button>
            <span style="font-weight:800; font-size:16px; color:var(--navy);">Nueva tarjeta</span>
            <div style="width:40px;"></div>
          </header>

          <div class="input-card" style="background:var(--coral-soft); box-shadow:none; font-size:12px; color:var(--ink); line-height:1.45;">
            <strong>Modo demostración:</strong> no se realiza ningún cobro. El número completo y el CVC no salen de tu dispositivo; solo se guardan la marca y los 4 últimos dígitos. Para cobros reales integra una pasarela PCI-DSS (p. ej. Stripe Elements).
          </div>

          <form class="input-card" data-submit="handleCardSubmit" autocomplete="off">
            <div class="field">
              <label for="card-num">Número de tarjeta</label>
               <input type="text" id="card-num" inputmode="numeric" maxlength="23" autocomplete="cc-number" placeholder="4242 4242 4242 4242" data-input="formatCardNum" required>
            </div>
            <div class="form-grid-2">
              <div class="field">
                <label for="card-exp">Caducidad</label>
                <input type="text" id="card-exp" inputmode="numeric" maxlength="5" autocomplete="cc-exp" placeholder="MM/AA" data-input="formatCardExp" required>
              </div>
              <div class="field">
                <label for="card-cvc">CVC</label>
                <input type="password" id="card-cvc" inputmode="numeric" maxlength="4" autocomplete="cc-csc" placeholder="123" required>
              </div>
            </div>
            <div class="field">
              <label for="card-holder">Titular</label>
              <input type="text" id="card-holder" autocomplete="cc-name" placeholder="Nombre y apellidos" required>
            </div>
            <button type="submit" class="btn-pill" style="margin-top:8px;">
              ${isCheckout ? 'Pagar y bloquear hueco' : 'Guardar tarjeta'}
            </button>
          </form>
        </div>
      `;
    }

    function viewBookingSuccess() {
      const conf = STATE.lastConfirmation;
      if (!conf) {
        navTo('home');
        return '';
      }
      return `
        <div class="scroll-area fade-in" style="display:flex; flex-direction:column; justify-content:center; text-align:center;">
          <div style="width:74px; height:74px; border-radius:26px; background:var(--mint-soft); color:var(--mint-dark); margin:0 auto 16px; display:flex; align-items:center; justify-content:center;">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </div>

          <span style="display:inline-block; margin:0 auto 10px; background:var(--navy); color:var(--mint); font-size:12px; font-weight:800; padding:5px 14px; border-radius:999px;">
            ¡Hueco bloqueado en Gappy!
          </span>
          <h1 style="font-size:28px; font-weight:800; color:var(--navy); margin-bottom:8px;">Te esperan a las ${esc(formatHour(conf.time))}</h1>
          <p style="font-size:14px; color:var(--ink-soft); margin-bottom:20px;">
            <strong>${esc(conf.service)}</strong> en ${esc(conf.biz)}<br>
            <span style="font-size:12.5px; color:var(--mute);">${esc(conf.address)}</span>
          </p>

          <div class="input-card" style="background:#FFFFFF; border:2px dashed var(--mint-dark);">
            <div style="font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:var(--mute); margin-bottom:4px;">Código de reserva en recepción</div>
            <div class="tabular" style="font-size:34px; font-weight:800; letter-spacing:0.14em; color:var(--navy);">#${esc(conf.pin)}</div>
            <div style="font-size:12.5px; font-weight:700; color:var(--mint-dark); margin-top:6px;">${esc(conf.method)} · ${eur(conf.total)}</div>
          </div>

          <button type="button" class="btn-pill navy" style="margin-top:8px;" data-action="navTo" data-arg="bookings">Ver mis citas</button>
          <button type="button" class="btn-pill secondary" style="margin-top:10px;" data-action="navTo" data-arg="home">Volver al escaparate</button>
        </div>
      `;
    }

    /* ==========================================================================
       11. VISTAS SECUNDARIAS CONSUMIDOR: MIS CITAS, FAVORITOS, RADAR, CÓMO FUNCIONA
       ========================================================================== */
    function viewBookings() {
      const list = getUserBookings();
      return `
        <div class="scroll-area fade-in">
          ${renderConsumerTopbar()}
          <h1 class="hero-title" style="font-size:24px;">Mis citas <strong>activas</strong></h1>

          ${list.length ? list.map(booking => {
            const slot = booking.slot;
            const canRelease = (slot.t - Date.now()) > 30 * 60000;
            return `
              <div class="input-card">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                  <span style="background:var(--mint-soft); color:var(--mint-dark); font-size:11.5px; font-weight:800; padding:4px 10px; border-radius:999px;">Hoy · ${esc(formatHour(slot.t))}</span>
                  <span class="tabular" style="font-weight:800; font-size:14px; color:var(--navy); background:var(--card-soft); padding:4px 10px; border-radius:10px;">PIN #${esc(booking.pin)}</span>
                </div>
                <h3 style="font-size:16px; font-weight:800; color:var(--navy); margin-bottom:3px;">${esc(slot.s)}</h3>
                <p style="font-size:12.5px; font-weight:600; color:var(--ink-soft); margin-bottom:12px;">${esc(slot.biz)} · ${esc(slot.address)}</p>
                <div style="display:flex; justify-content:space-between; align-items:center; padding-top:10px; border-top:1px solid var(--line);">
                  <span style="font-size:12.5px; font-weight:700; color:var(--ink);">${esc(booking.method)} · ${eur(booking.total)}</span>
                  ${canRelease ? `
                    <button type="button" data-action="releaseUserBooking" data-arg="${esc(booking.id)}" style="font-size:12px; font-weight:800; color:var(--coral);">Liberar turno</button>
                  ` : `<span style="font-size:11px; color:var(--mute);">Menos de 30 min</span>`}
                </div>
              </div>
            `;
          }).join('') : `
            <div class="input-card" style="text-align:center; padding:34px 20px;">
              <p style="font-weight:800; color:var(--navy); margin-bottom:6px;">No tienes citas activas ahora mismo</p>
              <p style="font-size:13px; color:var(--mute); margin-bottom:18px;">Explora los huecos libres de última hora en tu barrio.</p>
              <button type="button" class="btn-pill navy" data-action="navTo" data-arg="home">Explorar huecos</button>
            </div>
          `}
        </div>
      `;
    }

    function viewFavorites() {
      const favSlots = CACHE.favoriteSlots;
      return `
        <div class="scroll-area fade-in">
          ${renderConsumerTopbar()}
          <h1 class="hero-title" style="font-size:24px;">Favoritos <strong>guardados</strong></h1>

          ${favSlots.length ? favSlots.map(s => `
            <div class="input-card" style="display:flex; align-items:center; gap:12px; cursor:pointer;" data-action="openSlotDetail" data-arg="${s.id}">
              <div style="width:56px; height:56px; border-radius:16px; background:#E7F6F3; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                ${renderServiceArt(s.cat, 40)}
              </div>
              <div style="flex:1; min-width:0;">
                <h3 style="font-size:14.5px; font-weight:800; color:var(--navy); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(s.s)}</h3>
                <p style="font-size:12px; color:var(--ink-soft); font-weight:600;">${esc(s.biz)} · −${esc(s.disc)}%</p>
                <span class="tabular" style="font-weight:800; font-size:14.5px; color:var(--coral);">${eur(finalPrice(s))}</span>
              </div>
              <button type="button" class="mini-icon-btn fav-on" data-action="toggleFavorite" data-arg="${s.id}" aria-label="Quitar de favoritos">
                ${ICONS.heart(true)}
              </button>
            </div>
          `).join('') : `
            <div class="input-card" style="text-align:center; padding:34px 20px;">
              <p style="font-weight:800; color:var(--navy); margin-bottom:6px;">Aún no tienes favoritos guardados</p>
              <p style="font-size:13px; color:var(--mute); margin-bottom:18px;">Pulsa el corazón en cualquier servicio para tenerlo siempre a mano.</p>
              <button type="button" class="btn-pill navy" data-action="navTo" data-arg="home">Ver huecos de hoy</button>
            </div>
          `}
        </div>
      `;
    }

    function viewRadar() {
      const u = currentUser();
      const allCats = CATEGORIES;
      const selected = STATE.radarDraft || u.radarCats || ['Peluquería'];

      return `
        <div class="scroll-area fade-in">
          ${renderConsumerTopbar()}
          <h1 class="hero-title" style="font-size:24px;">Radar <strong>WhatsApp</strong></h1>
          <p style="font-size:13.5px; color:var(--ink-soft); margin-bottom:18px; line-height:1.45;">
            Activa alertas instantáneas en tu WhatsApp cuando un salón o clínica de tu zona publique una cancelación de última hora.
          </p>

          <form class="input-card" data-submit="saveRadar">
            <div class="field">
              <label for="radar-tel">Tu número de WhatsApp</label>
              <input type="tel" id="radar-tel" maxlength="20" autocomplete="tel" value="${esc(u.radarPhone || '')}" placeholder="600 123 456" required>
            </div>

            <div class="field">
              <label>Categorías que te interesan</label>
              <div class="chip-group">
                ${allCats.map(cat => `
                  <button type="button" class="filter-chip ${selected.includes(cat) ? 'active' : ''}" data-action="toggleRadarCat" data-arg="${esc(cat)}">
                    ${cat}
                  </button>
                `).join('')}
              </div>
            </div>

            <button type="submit" class="btn-pill navy" style="margin-top:8px;">
              ${u.radarPhone ? 'Actualizar alerta WhatsApp' : 'Activar Radar WhatsApp'}
            </button>
          </form>

          ${u.radarPhone ? `
            <div class="input-card" style="background:var(--mint-soft); box-shadow:none; border:1px solid rgba(0,216,182,0.3);">
              <div style="font-weight:800; font-size:13.5px; color:var(--navy); margin-bottom:3px;">● Radar activo en ${esc(u.radarPhone)}</div>
              <p style="font-size:12px; color:var(--ink-soft);">Te avisaremos al instante en cuanto quede libre un hueco de ${esc(selected.join(', '))}.</p>
            </div>
          ` : ''}
        </div>
      `;
    }

    function viewHowItWorks() {
      const steps = [
        { n: '01', title: 'Caza huecos reales cerca de ti', desc: 'Cuando alguien cancela su cita a última hora, el negocio publica ese turno en Gappy con descuentos directos del 20% al 40%.' },
        { n: '02', title: 'Bloquéalo en 15 segundos', desc: 'Sin llamadas ni esperas. Reserva con Apple Pay, tarjeta o pago en el local y obtén tu código PIN de recepción.' },
        { n: '03', title: 'Llega y disfruta al precio cerrado', desc: 'Acércate caminando al salón a la hora indicada, muestra tu código PIN y disfruta del servicio sin sorpresas.' }
      ];
      return `
        <div class="scroll-area fade-in">
          ${renderConsumerTopbar()}
          <h1 class="hero-title" style="font-size:24px;">Cómo funciona <strong>Gappy</strong></h1>
          ${steps.map(st => `
            <div class="input-card" style="display:flex; gap:14px; align-items:flex-start;">
              <div style="width:36px; height:36px; border-radius:12px; background:var(--navy); color:var(--mint); font-weight:800; font-size:13px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                ${st.n}
              </div>
              <div>
                <h3 style="font-size:15px; font-weight:800; color:var(--navy); margin-bottom:4px;">${st.title}</h3>
                <p style="font-size:13px; color:var(--ink-soft); line-height:1.45;">${st.desc}</p>
              </div>
            </div>
          `).join('')}
          <button type="button" class="btn-pill navy" style="margin-top:8px;" data-action="navTo" data-arg="home">Explorar huecos de hoy</button>
        </div>
      `;
    }

    /* ==========================================================================
       11B. APARTADO 2: MI CUENTA Y AJUSTES (PANTALLAS DEDICADAS CON LOCALSTORAGE)
       ========================================================================== */
    function renderSubpageTopbar(title) {
      const homeRoute = homeViewFor(STATE.role);
      return `
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="icon-btn" data-action="navTo" data-arg="${homeRoute}" aria-label="Volver al inicio">
              ${ICONS.back}
            </button>
            <span style="font-weight:800; font-size:15.5px; color:var(--navy);">${esc(title)}</span>
          </div>
          <button type="button" class="icon-btn" data-action="toggleDrawer" data-arg="true" aria-label="Abrir menú lateral">
            ${ICONS.menu}
          </button>
        </header>
      `;
    }

    function viewAccountProfile() {
      const u = currentUser();
      const isBiz = STATE.role === 'biz';
      const initials = u.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
      const barrios = ['Salamanca', 'Malasaña', 'Chamberí', 'Chueca', 'Retiro', 'La Latina'];

      return `
        <div class="scroll-area fade-in">
          ${renderSubpageTopbar('Datos personales')}

          <div class="input-card" style="display:flex; align-items:center; gap:14px;">
            <div class="avatar-pill" style="width:54px; height:54px; font-size:17px;">${esc(initials)}</div>
            <div>
              <div style="font-weight:800; font-size:16px; color:var(--navy);">${esc(u.name)}</div>
              <div style="font-size:12.5px; color:var(--mute);">Cuenta: <strong>${esc(u.email)}</strong></div>
              <span style="display:inline-block; margin-top:4px; font-size:11px; font-weight:800; background:${isBiz ? 'var(--mint-soft)' : 'var(--coral-soft)'}; color:${isBiz ? 'var(--mint-dark)' : 'var(--coral-dark)'}; padding:2px 9px; border-radius:999px;">
                ${STATE.role === 'admin' ? 'Administrador' : isBiz ? 'Salón Asociado' : 'Cliente Gappy'}
              </span>
            </div>
          </div>

          <form class="input-card" data-submit="saveAccountProfile">
            <div class="field">
              <label for="prof-name">${isBiz ? 'Nombre comercial del salón' : 'Nombre y apellidos'}</label>
              <input type="text" id="prof-name" maxlength="80" value="${esc(u.name)}" required>
            </div>

            <div class="field">
              <label for="prof-phone">Número de teléfono móvil</label>
              <input type="tel" id="prof-phone" maxlength="20" autocomplete="tel" value="${esc(u.phone || '')}" placeholder="600 123 456" required>
            </div>

            <div class="field">
              <label for="prof-hood">${isBiz ? 'Barrio del establecimiento' : 'Barrio o zona favorita'}</label>
              <select id="prof-hood">
                ${barrios.map(b => `<option value="${esc(b)}" ${u.neighborhood === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}
              </select>
            </div>

            ${isBiz ? `
              <div class="field">
                <label for="prof-address">Dirección completa</label>
                <input type="text" id="prof-address" maxlength="140" value="${esc(u.address || '')}" required>
              </div>
            ` : ''}

            <button type="submit" class="btn-pill navy" style="margin-top:6px;">Guardar datos personales</button>
          </form>
        </div>
      `;
    }

    function viewAccountEmail() {
      const u = currentUser();
      return `
        <div class="scroll-area fade-in">
          ${renderSubpageTopbar('Cambiar correo')}

          <div class="input-card" style="background:var(--mint-soft); box-shadow:none; border:1px solid rgba(0,216,182,0.3);">
            <div style="font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; color:var(--mint-dark); margin-bottom:3px;">Correo electrónico actual</div>
            <div style="font-size:15.5px; font-weight:800; color:var(--navy);">${esc(u.email || 'Sin correo asignado')}</div>
          </div>

          <form class="input-card" data-submit="saveAccountEmail">
            <div class="field">
              <label for="email-new">Nuevo correo electrónico</label>
              <input type="email" id="email-new" placeholder="nuevo@correo.es" required>
            </div>

            <div class="field">
              <label for="email-confirm">Confirmar nuevo correo</label>
              <input type="email" id="email-confirm" placeholder="Repite el nuevo correo" required>
            </div>

            <div class="field">
              <label for="email-pw">Contraseña actual (para confirmar)</label>
              <input type="password" id="email-pw" autocomplete="current-password" maxlength="72" placeholder="Introduce tu contraseña" required>
            </div>

            <button type="submit" class="btn-pill navy" style="margin-top:6px;">Actualizar correo electrónico</button>
          </form>
        </div>
      `;
    }

    function viewAccountSecurity() {
      const u = currentUser();
      const sec = { keepSignedIn: safeStorageGet(localStorage, KEEP_SIGNED_KEY) !== '0' };
      return `
        <div class="scroll-area fade-in">
          ${renderSubpageTopbar('Contraseña y seguridad')}

          <form class="input-card" data-submit="saveAccountSecurity">
            <h2 style="font-size:15px; font-weight:800; color:var(--navy); margin-bottom:14px;">Cambiar contraseña</h2>

            <div class="field">
              <label for="sec-old">Contraseña actual</label>
              <input type="password" id="sec-old" autocomplete="current-password" maxlength="72" placeholder="••••••••" required>
            </div>

            <div class="field">
              <label for="sec-new">Nueva contraseña (mín. 8 caracteres, letras y números)</label>
              <input type="password" id="sec-new" autocomplete="new-password" maxlength="72" placeholder="Escribe una contraseña segura" data-input="updatePasswordStrength" required>
              <div class="strength-meter" id="pw-strength-meter">
                <div class="strength-seg"></div>
                <div class="strength-seg"></div>
                <div class="strength-seg"></div>
                <div class="strength-seg"></div>
              </div>
              <div id="pw-strength-label" style="font-size:11.5px; font-weight:700; color:var(--mute); margin-top:5px;">Seguridad: pendiente de escribir</div>
            </div>

            <div class="field">
              <label for="sec-rep">Repetir nueva contraseña</label>
              <input type="password" id="sec-rep" autocomplete="new-password" maxlength="72" placeholder="Repite la nueva contraseña" required>
            </div>

            <button type="submit" class="btn-pill navy" style="margin-top:6px;">Guardar nueva contraseña</button>
          </form>

          <div class="input-card">
            <h2 style="font-size:15px; font-weight:800; color:var(--navy); margin-bottom:8px;">Protección de acceso</h2>

            <div class="switch-row">
              <div>
                <div style="font-size:13.5px; font-weight:800; color:var(--ink);">Mantener sesión iniciada</div>
                <div style="font-size:12px; color:var(--mute);">Si lo desactivas, la sesión se cierra al cerrar el navegador (útil en ordenadores compartidos).</div>
              </div>
              <button type="button" role="switch" aria-checked="${sec.keepSignedIn}" class="toggle-switch ${sec.keepSignedIn ? 'on' : ''}" data-action="toggleSecurityPref" data-arg="keepSignedIn" aria-label="Mantener sesión iniciada"></button>
            </div>
          </div>
        </div>
      `;
    }

    function viewAccountNotifications() {
      const u = currentUser();
      const n = u.notifications || { whatsappUrgent: true, reminder30: true, barrioDigest: false };
      const isBiz = STATE.role === 'biz';

      return `
        <div class="scroll-area fade-in">
          ${renderSubpageTopbar('Notificaciones')}

          <div class="input-card">
            <div class="switch-row">
              <div>
                <div style="font-size:14px; font-weight:800; color:var(--navy);">${isBiz ? 'Avisos instantáneos de reserva' : 'Avisos urgentes por WhatsApp'}</div>
                <div style="font-size:12px; color:var(--ink-soft); margin-top:2px;">
                  ${isBiz
                    ? 'Recibe un WhatsApp al segundo cuando un vecino bloquee uno de tus huecos.'
                    : 'Entérate al momento cuando un salón cercano publique una cancelación.'}
                </div>
              </div>
              <button type="button" role="switch" aria-checked="${n.whatsappUrgent}" class="toggle-switch ${n.whatsappUrgent ? 'on' : ''}" data-action="toggleNotifPref" data-arg="whatsappUrgent" aria-label="Avisos urgentes por WhatsApp"></button>
            </div>

            <div class="switch-row">
              <div>
                <div style="font-size:14px; font-weight:800; color:var(--navy);">Recordatorios 30 min antes</div>
                <div style="font-size:12px; color:var(--ink-soft); margin-top:2px;">
                  ${isBiz
                    ? 'Aviso previo con el nombre y código PIN del cliente que está por llegar.'
                    : 'Te recordamos tu cita y el código PIN 30 minutos antes de empezar.'}
                </div>
              </div>
              <button type="button" role="switch" aria-checked="${n.reminder30}" class="toggle-switch ${n.reminder30 ? 'on' : ''}" data-action="toggleNotifPref" data-arg="reminder30" aria-label="Recordatorios 30 minutos antes"></button>
            </div>

            <div class="switch-row">
              <div>
                <div style="font-size:14px; font-weight:800; color:var(--navy);">Resumen de descuentos del barrio</div>
                <div style="font-size:12px; color:var(--ink-soft); margin-top:2px;">
                  ${isBiz
                    ? 'Informe semanal con los ingresos rescatados y franjas con más demanda.'
                    : 'Selección diaria a mediodía con las mejores ofertas cerca de tu zona.'}
                </div>
              </div>
              <button type="button" role="switch" aria-checked="${n.barrioDigest}" class="toggle-switch ${n.barrioDigest ? 'on' : ''}" data-action="toggleNotifPref" data-arg="barrioDigest" aria-label="Resumen de descuentos del barrio"></button>
            </div>
          </div>
        </div>
      `;
    }

    function viewAccountPayments() {
      const u = currentUser();
      const isBiz = STATE.role === 'biz';

      if (isBiz) {
        return `
          <div class="scroll-area fade-in">
            ${renderSubpageTopbar('Cobros y datos fiscales')}

            <form class="input-card" data-submit="saveBizBank">
              <p style="font-size:12.5px; color:var(--ink-soft); margin-bottom:14px; line-height:1.45;">
                Las reservas pagadas desde Gappy se liquidan automáticamente cada 48h en tu cuenta bancaria sin comisiones ocultas.
              </p>

              <div class="field">
                <label for="biz-fiscal-name">Razón social o titular</label>
                <input type="text" id="biz-fiscal-name" value="${esc(u.fiscalName || u.name)}" required>
              </div>

              <div class="field">
                <label for="biz-cif">NIF / CIF del establecimiento</label>
                <input type="text" id="biz-cif" value="${esc(u.cif || '')}" placeholder="B12345678" required>
              </div>

              <div class="field">
                <label for="biz-iban">Cuenta IBAN de liquidación</label>
                <input type="text" id="biz-iban" value="${esc(u.iban || '')}" placeholder="ES00 0000 0000 0000 0000 0000" required>
              </div>

              <button type="submit" class="btn-pill navy" style="margin-top:6px;">Guardar datos de cobro</button>
            </form>
          </div>
        `;
      }

      const cards = u.cards || [];
      return `
        <div class="scroll-area fade-in">
          ${renderSubpageTopbar('Métodos de pago')}

          <div class="input-card">
            <h2 style="font-size:15px; font-weight:800; color:var(--navy); margin-bottom:12px;">Tus tarjetas guardadas</h2>

            ${cards.length ? cards.map((c, idx) => `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:12px; background:var(--card-soft); border-radius:14px; margin-bottom:8px;">
                <div style="display:flex; align-items:center; gap:10px;">
                  <span style="width:36px; height:26px; border-radius:7px; background:var(--navy); color:var(--mint); font-size:10px; font-weight:800; display:flex; align-items:center; justify-content:center;">${esc(c.brand === 'MASTERCARD' ? 'MC' : c.brand)}</span>
                  <div>
                    <div style="font-weight:800; font-size:14px; color:var(--navy);">•••• ${esc(c.last4)} <span style="font-size:11px; color:var(--mute); font-weight:700;">${esc(String(c.exp_month).padStart(2, '0'))}/${esc(String(c.exp_year).slice(-2))}</span></div>
                    <div style="font-size:11px; color:var(--mint-dark); font-weight:700;">${idx === 0 ? 'Predeterminada · Pago en 1 toque' : 'Tarjeta secundaria'}</div>
                  </div>
                </div>
                <button type="button" data-action="removeUserCard" data-arg="${esc(c.id)}" style="font-size:12px; font-weight:800; color:#D32F2F; padding:6px 8px;">Quitar</button>
              </div>
            `).join('') : `
              <p style="font-size:13px; color:var(--mute); padding:8px 0;">Aún no tienes tarjetas guardadas. Añade una para reservar huecos urgentes en segundos.</p>
            `}

            <button type="button" class="btn-pill navy" style="margin-top:10px;" data-action="openCardForm" data-arg="account_payments">
              + Añadir nueva tarjeta
            </button>
          </div>

          <div class="legal-section">
            <h2>Pagos protegidos y Apple Pay</h2>
            <p>También puedes pagar con <strong>Apple Pay</strong> o directamente en el salón al llegar. Gappy nunca almacena el código CVV ni los dígitos completos de tu tarjeta: solo la marca y los 4 últimos dígitos.</p>
          </div>
        </div>
      `;
    }

    /* ==========================================================================
       11C. APARTADO 3: AYUDA Y LEGAL (LECTURA CÓMODA Y CERCANA EN ESPAÑOL)
       ========================================================================== */
    function viewLegalHelp() {
      const faqs = [
        {
          q: '¿Por qué los precios tienen hasta un 40% de descuento?',
          a: 'Cuando un cliente cancela a última hora, esa silla o cabina quedaría vacía. Los salones asociados a Gappy prefieren ofrecer ese turno con un descuento real a un vecino que pueda acercarse en las próximas horas.'
        },
        {
          q: '¿Cómo uso mi código PIN al llegar al salón?',
          a: 'Al bloquear un hueco recibes un PIN numérico de 4 cifras (disponible siempre en "Mis Citas y PIN"). Solo tienes que decirlo en recepción al entrar para validar tu turno al precio cerrado.'
        },
        {
          q: '¿Hasta cuándo puedo cancelar gratis si me surge un imprevisto?',
          a: 'Puedes liberar tu turno sin coste hasta 30 minutos antes de la hora de inicio desde "Mis Citas y PIN". Así el hueco vuelve automáticamente al escaparate para que otro vecino pueda aprovecharlo.'
        },
        {
          q: '¿Qué ocurre si reservo con pago en el salón y no acudo?',
          a: 'El negocio bloquea esa hora exclusivamente para ti. Si no asistes sin haber liberado el turno con al menos 30 minutos de antelación, tu cuenta quedará suspendida temporalmente para proteger a los salones del barrio.'
        }
      ];

      return `
        <div class="scroll-area fade-in">
          ${renderSubpageTopbar('Centro de ayuda')}

          <h1 class="hero-title" style="font-size:22px;">¿En qué podemos <strong>ayudarte?</strong></h1>

          ${faqs.map((item, i) => `
            <details class="faq-item" ${i === 0 ? 'open' : ''}>
              <summary>
                <span>${esc(item.q)}</span>
                <span style="color:var(--mint-dark); font-size:18px; line-height:1;">+</span>
              </summary>
              <p>${esc(item.a)}</p>
            </details>
          `).join('')}

          <form class="input-card" style="margin-top:16px;" data-submit="sendSupportTicket">
            <h2 style="font-size:15px; font-weight:800; color:var(--navy); margin-bottom:4px;">Escríbenos directamente</h2>
            <p style="font-size:12.5px; color:var(--ink-soft); margin-bottom:12px;">Respondemos desde Madrid en menos de 15 minutos en horario de apertura de salones.</p>
            <div class="field">
              <label for="sup-msg">Cuéntanos qué necesitas</label>
              <textarea id="sup-msg" rows="3" maxlength="2000" placeholder="Ej. Tengo una duda con mi reserva de hoy..." required></textarea>
            </div>
            <button type="submit" class="btn-pill navy">Enviar consulta al equipo Gappy</button>
          </form>
        </div>
      `;
    }

    function viewLegalPrivacy() {
      return `
        <div class="scroll-area fade-in">
          ${renderSubpageTopbar('Política de privacidad')}

          <div class="legal-section">
            <h2>1. Responsable del tratamiento</h2>
            <p><strong>Gappy Local S.L.</strong>, con domicilio en Madrid (España) y correo de contacto <strong>privacidad@gappy.es</strong>, es responsable del tratamiento de los datos personales que nos facilitas al crear tu cuenta o reservar citas de última hora.</p>
          </div>

          <div class="legal-section">
            <h2>2. Uso de tus datos y alertas WhatsApp</h2>
            <p>Tratamos únicamente los datos imprescindibles para gestionar tus reservas:</p>
            <ul>
              <li><strong>Nombre y correo electrónico:</strong> identificación de cuenta, envío de justificantes y código PIN de recepción.</li>
              <li><strong>Teléfono móvil:</strong> envío de recordatorios 30 minutos antes de tu cita y alertas del Radar WhatsApp solo si las has activado expresamente.</li>
              <li><strong>Barrio favorito:</strong> mostrarte primero los salones y clínicas a pocos minutos a pie de ti.</li>
            </ul>
          </div>

          <div class="legal-section">
            <h2>3. Seguridad en los pagos</h2>
            <p>Los pagos con tarjeta o Apple Pay se procesan mediante pasarelas certificadas PCI-DSS. Gappy nunca almacena el código CVV ni los dígitos completos de tu tarjeta: solo la marca y los 4 últimos dígitos.</p>
          </div>

          <div class="legal-section">
            <h2>4. Tus derechos (RGPD)</h2>
            <p>Puedes modificar tus datos en cualquier momento desde <em>Mi Cuenta y Ajustes</em>, o solicitar una copia completa o la supresión definitiva de tu perfil con un solo toque.</p>
            <button type="button" class="btn-pill secondary" style="margin-top:12px; padding:12px 16px; font-size:13px;" data-action="requestDataExport">
              Descargar copia de mis datos personales
            </button>
            <button type="button" class="btn-pill secondary" style="margin-top:10px; padding:12px 16px; font-size:13px; color:#D32F2F;" data-action="requestAccountDeletion">
              Eliminar mi cuenta y todos mis datos
            </button>
          </div>
        </div>
      `;
    }

    function viewLegalTerms() {
      return `
        <div class="scroll-area fade-in">
          ${renderSubpageTopbar('Términos y condiciones')}

          <div class="legal-section">
            <h2>1. Funcionamiento de las ofertas de última hora</h2>
            <p>Gappy conecta a usuarios con peluquerías, centros de estética, barberías y clínicas que disponen de huecos libres en las próximas horas a precios promocionales cerrados.</p>
          </div>

          <div class="legal-section">
            <h2>2. Puntualidad y código PIN</h2>
            <p>Al tratarse de turnos inmediatos, te recomendamos llegar 5 minutos antes de la hora reservada y facilitar tu código PIN de 4 dígitos en recepción. El precio mostrado en Gappy incluye IVA y no admite recargos sorpresa en el local.</p>
          </div>

          <div class="legal-section">
            <h2>3. Cancelación gratuita y compromiso anti no-show</h2>
            <ul>
              <li>Puedes liberar cualquier cita sin coste hasta <strong>30 minutos antes</strong> del inicio.</li>
              <li>Si acumulas inasistencias injustificadas sin avisar, Gappy restringirá el acceso a ofertas de última hora para proteger la agenda de los negocios locales.</li>
            </ul>
          </div>

          <div class="legal-section">
            <h2>4. Condiciones para salones asociados</h2>
            <p>Los negocios se comprometen a respetar íntegramente el servicio, duración y descuento publicado en Gappy, garantizando la misma calidad profesional que en una cita de tarifa habitual.</p>
          </div>
        </div>
      `;
    }

    function viewLegalCookies() {
      const c = COOKIE_PREFS;
      return `
        <div class="scroll-area fade-in">
          ${renderSubpageTopbar('Cookies y datos locales')}

          <div class="legal-section">
            <h2>Cómo usamos el almacenamiento local</h2>
            <p>Gappy guarda en el almacenamiento local del navegador únicamente el token de tu sesión (para no pedirte la contraseña cada vez) y estas preferencias. Tus reservas, favoritos y datos de cuenta se guardan cifrados en tránsito en nuestros servidores. No usamos rastreadores publicitarios de terceros.</p>
          </div>

          <div class="input-card">
            <h2 style="font-size:15px; font-weight:800; color:var(--navy); margin-bottom:8px;">Preferencias de privacidad</h2>

            <div class="switch-row">
              <div>
                <div style="font-size:13.5px; font-weight:800; color:var(--ink);">Técnicas y de sesión (Obligatorias)</div>
                <div style="font-size:12px; color:var(--mute);">Necesarias para iniciar sesión, guardar reservas y mostrar tu código PIN.</div>
              </div>
              <button type="button" role="switch" aria-checked="true" class="toggle-switch on" style="opacity:0.65; cursor:default;" aria-label="Cookies técnicas obligatorias"></button>
            </div>

            <div class="switch-row">
              <div>
                <div style="font-size:13.5px; font-weight:800; color:var(--ink);">Preferencias de barrio y filtros</div>
                <div style="font-size:12px; color:var(--mute);">Recuerda tu barrio favorito y tus salones guardados.</div>
              </div>
              <button type="button" role="switch" aria-checked="${c.personalization}" class="toggle-switch ${c.personalization ? 'on' : ''}" data-action="toggleCookiePref" data-arg="personalization" aria-label="Preferencias de barrio"></button>
            </div>

            <div class="switch-row">
              <div>
                <div style="font-size:13.5px; font-weight:800; color:var(--ink);">Analítica anónima de uso</div>
                <div style="font-size:12px; color:var(--mute);">Nos ayuda a saber qué horarios tienen más demanda en tu ciudad.</div>
              </div>
              <button type="button" role="switch" aria-checked="${c.analytics}" class="toggle-switch ${c.analytics ? 'on' : ''}" data-action="toggleCookiePref" data-arg="analytics" aria-label="Analítica anónima"></button>
            </div>

            <button type="button" class="btn-pill navy" style="margin-top:14px;" data-action="saveCookiePrefs">Guardar preferencias</button>
          </div>

        </div>
      `;
    }

    /* ==========================================================================
       12. PANEL DE GESTIÓN DE NEGOCIO / SALÓN (DETECTADO AUTOMÁTICAMENTE)
       ========================================================================== */
    function renderBizTopbar() {
      return `
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="icon-btn" data-action="toggleDrawer" data-arg="true" aria-label="Menú del negocio">
              ${ICONS.menu}
            </button>
            ${renderGappyHeaderLogo()}
          </div>
          <span style="font-size:11.5px; font-weight:800; background:var(--mint-soft); color:var(--mint-dark); padding:6px 11px; border-radius:999px;">
            ● En vivo
          </span>
        </header>
      `;
    }

    function viewBizDash() {
      const biz = currentUser();
      const mySlots = CACHE.bizSlots;

      let savedCount = 0;
      let rescuedEur = 0;
      mySlots.forEach(s => {
        (s.bookings || []).forEach(b => {
          savedCount += b.qty;
          rescuedEur += b.total;
        });
      });

      return `
        <div class="scroll-area fade-in">
          ${renderBizTopbar()}

          <h1 class="hero-title">
            Panel de
            <strong>${esc(biz.name)}</strong>
          </h1>

          <!-- Métricas de caja rescatada y huecos salvados -->
          <div class="form-grid-2" style="margin-bottom:16px;">
            <div class="input-card" style="margin-bottom:0; padding:16px;">
              <div style="font-size:11.5px; font-weight:700; color:var(--mute); margin-bottom:4px;">Caja rescatada hoy</div>
              <div class="tabular" style="font-size:26px; font-weight:800; color:var(--navy);">${eur(rescuedEur)}</div>
            </div>
            <div class="input-card" style="margin-bottom:0; padding:16px;">
              <div style="font-size:11.5px; font-weight:700; color:var(--mute); margin-bottom:4px;">Huecos salvados</div>
              <div class="tabular" style="font-size:26px; font-weight:800; color:var(--mint-dark);">${savedCount} <span style="font-size:13px; color:var(--mute); font-weight:700;">citas</span></div>
            </div>
          </div>

          <button type="button" class="btn-pill" style="margin-bottom:22px;" data-action="navTo" data-arg="biz_new">
            ${ICONS.plus}
            <span>Publicar nuevo hueco</span>
          </button>

          <div class="section-head">
            <h2 class="section-title">Turnos publicados hoy</h2>
            <span class="section-sub">${mySlots.length} total</span>
          </div>

          ${mySlots.map(s => {
            const hasBookings = (s.bookings || []).length > 0;
            const isFull = s.spotsLeft <= 0 || s.st === 'booked';
            return `
              <div class="input-card" style="padding:16px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                  <span class="tabular" style="font-size:18px; font-weight:800; color:var(--navy);">${esc(formatHour(s.t))} <span style="font-size:12px; font-weight:600; color:var(--mute);">· ${esc(s.d)} min</span></span>
                  ${isFull
                    ? `<span style="background:var(--mint-soft); color:var(--mint-dark); font-size:11px; font-weight:800; padding:4px 10px; border-radius:999px;">Salvado</span>`
                    : `<span style="background:var(--coral-soft); color:var(--coral-dark); font-size:11px; font-weight:800; padding:4px 10px; border-radius:999px;">Disponible · −${esc(s.disc)}%</span>`}
                </div>

                <h3 style="font-size:15px; font-weight:800; color:var(--ink); margin-bottom:4px;">${esc(s.s)}</h3>

                ${hasBookings ? s.bookings.map(b => `
                  <div style="background:var(--card-soft); padding:9px 12px; border-radius:12px; font-size:12.5px; margin-top:8px; display:flex; justify-content:space-between; align-items:center;">
                    <span><strong>${esc(b.cliName)}</strong></span>
                    <span class="tabular" style="font-weight:800; color:var(--navy);">PIN #${esc(b.pin)} · ${eur(b.total)}</span>
                  </div>
                `).join('') : `
                  <p style="font-size:12.5px; color:var(--mute); margin-bottom:8px;">
                    En escaparate por <strong>${eur(finalPrice(s))}</strong> (antes ${eur(s.p)}) · ${s.spotsLeft} ${s.spotsLeft === 1 ? 'plaza' : 'plazas'}
                  </p>
                `}

                ${!isFull ? `
                  <div style="margin-top:8px; display:flex; justify-content:flex-end;">
                    <button type="button" data-action="removeBizSlot" data-arg="${s.id}" style="font-size:12px; font-weight:800; color:#D32F2F; padding:4px 8px;">Retirar turno</button>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    function viewBizNew() {
      const biz = currentUser();
      const defaultCat = 'Peluquería';
      return `
        <div class="scroll-area fade-in">
          <header class="topbar">
            <button type="button" class="icon-btn" data-action="navTo" data-arg="biz_dash" aria-label="Volver">
              ${ICONS.back}
            </button>
            <span style="font-weight:800; font-size:16px; color:var(--navy);">Publicar hueco</span>
            <div style="width:40px;"></div>
          </header>

          <form class="input-card" data-submit="createBizSlot">
            <div class="form-grid-2">
              <div class="field">
                <label for="new-cat">Categoría</label>
                <select id="new-cat">
                  <option value="Peluquería" ${defaultCat === 'Peluquería' ? 'selected' : ''}>Peluquería</option>
                  <option value="Estética" ${defaultCat === 'Estética' ? 'selected' : ''}>Estética</option>
                  <option value="Barbería">Barbería</option>
                  <option value="Uñas">Uñas</option>
                  <option value="Masajes">Masajes</option>
                  <option value="Fisio">Fisio</option>
                </select>
              </div>
              <div class="field">
                <label for="new-spots">Plazas</label>
                <select id="new-spots">
                  <option value="1" selected>1 cita</option>
                  <option value="2">2 citas</option>
                </select>
              </div>
            </div>

            <div class="field">
              <label for="new-service">Servicio disponible</label>
              <input type="text" id="new-service" maxlength="80" placeholder="Ej. Corte y secado, Depilación láser, Masaje..." required>
            </div>

            <div class="field">
              <label for="new-stylist">Profesional que atiende</label>
              <input type="text" id="new-stylist" maxlength="60" placeholder="Nombre del profesional" required>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label for="new-in">Empieza en</label>
                <select id="new-in">
                  <option value="30">30 min</option>
                  <option value="45" selected>45 min</option>
                  <option value="60">1 hora</option>
                  <option value="90">1 h 30 min</option>
                  <option value="120">2 horas</option>
                </select>
              </div>
              <div class="field">
                <label for="new-dur">Duración</label>
                <select id="new-dur">
                  <option value="30">30 min</option>
                  <option value="45" selected>45 min</option>
                  <option value="60">60 min</option>
                  <option value="90">90 min</option>
                </select>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label for="new-price">Precio habitual (€)</label>
                <input type="number" id="new-price" min="5" max="500" value="40" data-input="updateBizPreview" required>
              </div>
              <div class="field">
                <label for="new-disc">Descuento</label>
                <select id="new-disc" data-change="updateBizPreview">
                  <option value="20">−20%</option>
                  <option value="30" selected>−30%</option>
                  <option value="35">−35%</option>
                  <option value="40">−40%</option>
                  <option value="50">−50%</option>
                </select>
              </div>
            </div>

            <div id="biz-price-preview" style="background:var(--mint-soft); color:var(--navy); padding:12px 14px; border-radius:14px; font-size:13px; font-weight:800; margin-bottom:16px;">
              Precio final Gappy: 28€ (el cliente ahorra 12€)
            </div>

            <button type="submit" class="btn-pill navy">Publicar en Gappy ahora</button>
          </form>
        </div>
      `;
    }

    function viewBizSettings() {
      const biz = currentUser();
      return `
        <div class="scroll-area fade-in">
          ${renderBizTopbar()}
          <h1 class="hero-title" style="font-size:24px;">Perfil de <strong>${esc(biz.name)}</strong></h1>

          <form class="input-card" data-submit="saveBizProfile">
            <div class="field">
              <label for="biz-name">Nombre del negocio</label>
              <input type="text" id="biz-name" maxlength="80" value="${esc(biz.name)}" required>
            </div>
            <div class="field">
              <label for="biz-addr">Dirección y barrio</label>
              <input type="text" id="biz-addr" maxlength="140" value="${esc(biz.address)}" required>
            </div>
            <button type="submit" class="btn-pill navy">Guardar cambios</button>
          </form>
        </div>
      `;
    }


    /* ==========================================================================
       12B. PANEL DE ADMINISTRACIÓN (CLIENTES, COMERCIOS Y RESERVAS)
       ========================================================================== */
    function fmtDate(iso) {
      if (!iso) return '';
      return new Date(iso).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
    }

    function adminRow(label, value) {
      return `<div style="display:flex; justify-content:space-between; gap:10px; font-size:12.5px; padding:3px 0;">
        <span style="color:var(--mute); font-weight:600;">${esc(label)}</span>
        <span style="color:var(--ink); font-weight:700; text-align:right; word-break:break-word;">${esc(value)}</span>
      </div>`;
    }

    function viewAdminDash() {
      const st = ADMIN.stats || {};
      const tab = STATE.adminTab;
      const tabs = [['clients', 'Clientes'], ['businesses', 'Comercios'], ['bookings', 'Reservas']];
      const statBox = (label, value) => `
        <div class="input-card" style="margin-bottom:0; padding:14px;">
          <div style="font-size:11px; font-weight:700; color:var(--mute); margin-bottom:4px;">${esc(label)}</div>
          <div class="tabular" style="font-size:22px; font-weight:800; color:var(--navy);">${esc(value)}</div>
        </div>`;

      let list = '';
      if (ADMIN.loading) {
        list = '<p style="font-size:13px; color:var(--mute); padding:12px 0;">Cargando…</p>';
      } else if (tab === 'clients') {
        list = ADMIN.clients.length ? ADMIN.clients.map(c => `
          <div class="input-card" style="padding:14px 16px;">
            <div style="font-weight:800; font-size:15px; color:var(--navy); margin-bottom:6px;">${esc(c.name)}</div>
            ${adminRow('Email', c.email || '—')}
            ${adminRow('Teléfono', c.phone || '—')}
            ${adminRow('Barrio', c.neighborhood)}
            ${adminRow('Alta', fmtDate(c.created_at))}
            ${adminRow('Citas activas / totales', `${c.bookings_active} / ${c.bookings_total}`)}
            ${adminRow('Gastado (reservas activas)', eur(c.spent))}
            <div style="display:flex; justify-content:flex-end; margin-top:8px;">
              <button type="button" data-action="adminMakeBusiness" data-arg="${esc(c.id)}" style="font-size:12px; font-weight:800; color:var(--mint-dark); padding:4px 8px;">Convertir en comercio</button>
            </div>
          </div>
        `).join('') : '<p style="font-size:13px; color:var(--mute); padding:12px 0;">No hay clientes que coincidan.</p>';
      } else if (tab === 'businesses') {
        list = ADMIN.businesses.length ? ADMIN.businesses.map(b => `
          <div class="input-card" style="padding:14px 16px;">
            <div style="font-weight:800; font-size:15px; color:var(--navy); margin-bottom:6px;">${esc(b.name)}</div>
            ${adminRow('Email', b.email || '—')}
            ${adminRow('Teléfono', b.phone || '—')}
            ${adminRow('Dirección', b.address)}
            ${adminRow('Barrio', b.neighborhood)}
            ${adminRow('Razón social / CIF', b.fiscal_name ? `${b.fiscal_name} · ${b.cif}` : 'Sin completar')}
            ${adminRow('IBAN', b.iban_masked || 'Sin completar')}
            ${adminRow('Huecos en vivo / publicados', `${b.slots_live} / ${b.slots_total}`)}
            ${adminRow('Reservas activas', b.bookings_total)}
            ${adminRow('Facturación (reservas activas)', eur(b.revenue))}
            ${adminRow('Alta', fmtDate(b.created_at))}
          </div>
        `).join('') : '<p style="font-size:13px; color:var(--mute); padding:12px 0;">No hay comercios que coincidan.</p>';
      } else {
        list = ADMIN.bookings.length ? ADMIN.bookings.map(b => `
          <div class="input-card" style="padding:14px 16px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <span style="font-weight:800; font-size:14.5px; color:var(--navy);">${esc(b.service)}</span>
              <span style="font-size:11px; font-weight:800; padding:3px 9px; border-radius:999px; background:${b.status === 'active' ? 'var(--mint-soft)' : 'var(--coral-soft)'}; color:${b.status === 'active' ? 'var(--mint-dark)' : 'var(--coral-dark)'};">${b.status === 'active' ? 'Activa' : 'Cancelada'}</span>
            </div>
            ${adminRow('Cliente', `${b.client_name}${b.client_email ? ' · ' + b.client_email : ''}`)}
            ${adminRow('Comercio', b.business_name)}
            ${adminRow('Cita', fmtDate(b.starts_at))}
            ${adminRow('Pago', `${b.method} · ${eur(b.total)}`)}
            ${adminRow('Reservada', fmtDate(b.created_at))}
          </div>
        `).join('') : '<p style="font-size:13px; color:var(--mute); padding:12px 0;">Todavía no hay reservas.</p>';
      }

      return `
        <div class="scroll-area fade-in">
          <header class="topbar">
            <div class="topbar-left">
              <button type="button" class="icon-btn" data-action="toggleDrawer" data-arg="true" aria-label="Menú">${ICONS.menu}</button>
              ${renderGappyHeaderLogo()}
            </div>
            <span style="font-size:11.5px; font-weight:800; background:var(--navy); color:var(--mint); padding:6px 11px; border-radius:999px;">Admin</span>
          </header>

          <h1 class="hero-title">Panel de <strong>administración</strong></h1>

          <div class="form-grid-2" style="margin-bottom:10px;">
            ${statBox('Clientes', st.clients ?? '—')}
            ${statBox('Comercios', st.businesses ?? '—')}
          </div>
          <div class="form-grid-2" style="margin-bottom:10px;">
            ${statBox('Huecos en vivo', st.live_slots ?? '—')}
            ${statBox('Citas activas', st.active_bookings ?? '—')}
          </div>
          <div class="form-grid-2" style="margin-bottom:18px;">
            ${statBox('Reservas hoy', st.bookings_today ?? '—')}
            ${statBox('Ingresos hoy', st.revenue_today != null ? eur(st.revenue_today) : '—')}
          </div>

          <div style="display:flex; gap:6px; background:var(--card-soft); padding:5px; border-radius:14px; margin-bottom:12px;">
            ${tabs.map(([k, label]) => `
              <button type="button" data-action="adminTab" data-arg="${k}" style="flex:1; padding:9px; border-radius:10px; font-size:13px; font-weight:800; ${tab === k ? 'background:var(--navy); color:#FFFFFF;' : 'color:var(--mute);'}">${label}</button>
            `).join('')}
          </div>

          ${tab !== 'bookings' ? `
            <div class="search-bar">
              ${ICONS.search}
              <input type="search" id="admin-search" value="${esc(STATE.adminSearch)}" maxlength="80"
                placeholder="${tab === 'clients' ? 'Buscar por nombre, email o teléfono' : 'Buscar por nombre, email o dirección'}"
                data-input="adminSearch" aria-label="Buscar">
            </div>
          ` : ''}

          <div class="section-head">
            <h2 class="section-title">${tab === 'clients' ? 'Clientes' : tab === 'businesses' ? 'Comercios' : 'Últimas reservas'}</h2>
            <button type="button" data-action="adminRefresh" class="section-sub" style="font-weight:800;">Actualizar</button>
          </div>
          ${list}
        </div>
      `;
    }

    /* ==========================================================================
       13. CONTROLADOR PRINCIPAL
       ========================================================================== */
    function viewBoot() {
      return `
        <div class="scroll-area fade-in" style="display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center;">
          <div style="filter:drop-shadow(0 14px 26px rgba(6,24,61,0.22)); margin-bottom:14px;">${renderGappySquircle(72)}</div>
          <p style="font-size:13.5px; font-weight:700; color:var(--ink-soft);">Cargando Gappy…</p>
        </div>
      `;
    }

    function viewConfigError() {
      const msgs = {
        missing: 'Falta configurar la conexión con Supabase. Edita <code>js/config.js</code> y rellena la URL y la clave <strong>anon/publishable</strong> de tu proyecto.',
        bad_url: 'La URL de Supabase no es válida. Debe tener la forma <code>https://xxxx.supabase.co</code>.',
        secret_key: '<strong>Bloqueado por seguridad:</strong> has puesto una clave privilegiada (<em>service_role</em> / <em>secret</em>). Esa clave da acceso total a la base de datos y NUNCA debe estar en la web. Usa la clave <strong>anon / publishable</strong> y rota la clave secreta en Supabase inmediatamente.',
        sdk: 'No se pudo cargar la librería de Supabase (<code>vendor/supabase.js</code>).'
      };
      return `
        <div class="scroll-area fade-in" style="display:flex; flex-direction:column; justify-content:center;">
          <div style="text-align:center; margin-bottom:18px;">${renderGappySquircle(64)}</div>
          <div class="input-card" style="border-left:4px solid var(--coral);">
            <h1 style="font-size:18px; font-weight:800; color:var(--navy); margin-bottom:8px;">Configuración pendiente</h1>
            <p style="font-size:13px; color:var(--ink-soft); line-height:1.5;">${msgs[CONFIG.error || 'sdk']}</p>
          </div>
        </div>
      `;
    }

    function render() {
      const views = {
        boot: viewBoot,
        config_error: viewConfigError,
        login: viewLogin,
        reset_password: viewResetPassword,
        home: viewConsumerHome,
        detail: viewSlotDetail,
        checkout: viewCheckout,
        card_form: viewCardForm,
        success: viewBookingSuccess,
        bookings: viewBookings,
        favorites: viewFavorites,
        radar: viewRadar,
        how: viewHowItWorks,
        account_profile: viewAccountProfile,
        account_email: viewAccountEmail,
        account_security: viewAccountSecurity,
        account_notifications: viewAccountNotifications,
        account_payments: viewAccountPayments,
        legal_help: viewLegalHelp,
        legal_privacy: viewLegalPrivacy,
        legal_terms: viewLegalTerms,
        legal_cookies: viewLegalCookies,
        biz_dash: viewBizDash,
        biz_new: viewBizNew,
        biz_settings: viewBizSettings,
        admin_dash: viewAdminDash
      };

      // Control de acceso en el cliente (la autorización real la hace el servidor).
      const publicViews = ['boot', 'config_error', 'login', 'reset_password'];
      const bizViews = ['biz_dash', 'biz_new', 'biz_settings'];
      const cliViews = ['home', 'detail', 'checkout', 'card_form', 'success', 'bookings', 'favorites', 'radar', 'how'];
      if (!publicViews.includes(STATE.view) && !STATE.user) STATE.view = 'login';
      const adminViews = ['admin_dash'];
      if (STATE.role === 'biz' && (cliViews.includes(STATE.view) || adminViews.includes(STATE.view))) STATE.view = 'biz_dash';
      if (STATE.role === 'cli' && (bizViews.includes(STATE.view) || adminViews.includes(STATE.view))) STATE.view = 'home';
      if (STATE.role === 'admin' && (cliViews.includes(STATE.view) || bizViews.includes(STATE.view) || STATE.view === 'account_payments')) STATE.view = 'admin_dash';

      const activeRenderer = views[STATE.view] || viewLogin;
      const drawerHtml = STATE.user && !publicViews.includes(STATE.view) ? renderDrawer() : '';
      $('view-container').innerHTML = `${activeRenderer()}${drawerHtml}`;
    }

    function homeViewFor(role) {
      return role === 'admin' ? 'admin_dash' : role === 'biz' ? 'biz_dash' : 'home';
    }

    function navTo(view) {
      STATE.view = view;
      STATE.drawerOpen = false;
      STATE.filterOpen = false;
      render();
    }

    /** Ejecuta una acción de red evitando dobles envíos y mostrando errores seguros. */
    async function withBusy(fn) {
      if (STATE.busy) return;
      STATE.busy = true;
      document.body.classList.add('is-busy');
      try {
        await fn();
      } catch (err) {
        console.warn('[gappy]', err && (err.code || err.name));
        toast(friendlyError(err));
      } finally {
        STATE.busy = false;
        document.body.classList.remove('is-busy');
      }
    }

    /* ---------- Autenticación (Supabase Auth) ---------- */
    function setAuthMode(mode) {
      STATE.authMode = ['login', 'register', 'forgot'].includes(mode) ? mode : 'login';
      STATE.authError = '';
      STATE.authInfo = '';
      render();
    }

    /** Muestra el error sin repintar el formulario (no se pierde lo escrito). */
    function authFail(msg) {
      STATE.authError = msg;
      const box = $('auth-msg');
      if (box && STATE.view === 'login') {
        box.innerHTML = renderAuthError();
      } else {
        render();
      }
    }

    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function handleUnifiedLogin(e) {
      const email = $('auth-id').value.trim().toLowerCase();
      const password = $('auth-pw').value;
      if (!EMAIL_RE.test(email) || !password) return authFail('Introduce tu email y contraseña.');
      withBusy(async () => {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) return authFail(friendlyError(error));
        // onAuthStateChange se encarga de cargar el perfil y navegar.
      });
    }

    function handleRegister(e) {
      const name = $('reg-name').value.trim().slice(0, 80);
      const email = $('reg-user').value.trim().toLowerCase();
      const password = $('reg-pass').value;
      if (!name) return authFail('Introduce tu nombre.');
      if (!EMAIL_RE.test(email)) return authFail('Introduce un email válido.');
      if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
        return authFail('La contraseña debe tener al menos 8 caracteres con letras y números.');
      }
      withBusy(async () => {
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: { data: { name }, emailRedirectTo: appUrl() }
        });
        if (error) return authFail(friendlyError(error));
        if (!data.session) {
          STATE.authMode = 'login';
          STATE.authError = '';
          STATE.authInfo = 'Cuenta creada. Te hemos enviado un email para confirmarla; después podrás iniciar sesión.';
          render();
        }
      });
    }

    function handleForgot(e) {
      const email = $('forgot-email').value.trim().toLowerCase();
      if (!EMAIL_RE.test(email)) return authFail('Introduce un email válido.');
      withBusy(async () => {
        await sb.auth.resetPasswordForEmail(email, { redirectTo: appUrl() });
        // Mismo mensaje exista o no la cuenta: no revelamos qué emails están registrados.
        STATE.authMode = 'login';
        STATE.authError = '';
        STATE.authInfo = 'Si existe una cuenta con ese email, recibirás un enlace para restablecer la contraseña.';
        render();
      });
    }

    function handleResetPassword(e) {
      const pw = $('reset-pw').value;
      const rep = $('reset-rep').value;
      if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return toast('Mínimo 8 caracteres con letras y números.');
      if (pw !== rep) return toast('Las contraseñas no coinciden.');
      withBusy(async () => {
        const { error } = await sb.auth.updateUser({ password: pw });
        if (error) throw error;
        toast('Contraseña actualizada');
        await enterApp();
      });
    }

    function appUrl() {
      return window.location.origin + window.location.pathname;
    }

    async function enterApp() {
      const { data } = await sb.auth.getSession();
      const session = data && data.session;
      if (!session) {
        STATE.user = null;
        STATE.role = null;
        navTo('login');
        return;
      }
      STATE.user = session.user.id;
      STATE.email = session.user.email || '';
      STATE.view = 'boot';
      render();
      try {
        await fetchProfile();
        await refreshAll();
        if (STATE.role !== 'admin') startRealtime();
        navTo(homeViewFor(STATE.role));
      } catch (err) {
        console.warn('[gappy]', err && (err.code || err.message));
        toast(friendlyError(err));
        await sb.auth.signOut();
      }
    }

    function logout() {
      withBusy(async () => {
        stopRealtime();
        await sb.auth.signOut();
        resetSessionState();
        navTo('login');
        toast('Has cerrado sesión');
      });
    }

    function resetSessionState() {
      STATE.user = null;
      STATE.role = null;
      STATE.email = '';
      STATE.drawerOpen = false;
      STATE.authMode = 'login';
      STATE.authError = '';
      STATE.authInfo = '';
      STATE.lastConfirmation = null;
      CACHE.profile = null;
      CACHE.business = null;
      CACHE.billing = null;
      CACHE.slots = [];
      CACHE.bookings = [];
      CACHE.favorites = new Set();
      CACHE.favoriteSlots = [];
      CACHE.cards = [];
      CACHE.bizSlots = [];
      ADMIN.stats = null;
      ADMIN.clients = [];
      ADMIN.businesses = [];
      ADMIN.bookings = [];
      STATE.adminSearch = '';
      STATE.adminTab = 'clients';
    }

    /* ---------- Navegación y filtros ---------- */
    function toggleDrawer(open) {
      STATE.drawerOpen = open === true || open === 'true';
      render();
    }

    function drawerNav(view) {
      STATE.drawerOpen = false;
      navTo(view);
    }

    function toggleFilterSheet(open) {
      STATE.filterOpen = open === true || open === 'true';
      render();
    }

    function handleSearchInput(val) {
      STATE.searchQuery = String(val || '').slice(0, 80);
      STATE.featuredIndex = 0;
      render();
      const inp = $('search-input');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(STATE.searchQuery.length, STATE.searchQuery.length);
      }
    }

    function selectCategory(cat) {
      STATE.selectedCat = (cat === 'Todos' || CATEGORIES.includes(cat)) ? cat : 'Todos';
      STATE.featuredIndex = 0;
      render();
    }

    function setSort(sortBy) {
      STATE.sortBy = ['soon', 'discount', 'price', 'rating'].includes(sortBy) ? sortBy : 'soon';
      render();
    }

    function setWalk(maxWalkMins) {
      const n = Number(maxWalkMins);
      STATE.maxWalkMins = [5, 10, 15, 99].includes(n) ? n : 99;
      render();
    }

    function resetFilters() {
      STATE.selectedCat = 'Todos';
      STATE.searchQuery = '';
      STATE.sortBy = 'soon';
      STATE.maxWalkMins = 99;
      STATE.featuredIndex = 0;
      STATE.filterOpen = false;
      render();
    }

    function handleCarouselScroll(el) {
      const cardWidth = 218;
      const newIdx = Math.round(el.scrollLeft / cardWidth);
      if (newIdx !== STATE.featuredIndex) {
        STATE.featuredIndex = newIdx;
        const cards = el.querySelectorAll('.slot-card');
        cards.forEach((c, i) => c.classList.toggle('elevated', i === newIdx));
      }
    }

    function openSlotDetail(slotId) {
      STATE.detailSlotId = Number(slotId);
      STATE.detailSlide = 0;
      navTo('detail');
    }

    function quickBookFromCard(slotId) {
      STATE.detailSlotId = Number(slotId);
      navTo('checkout');
    }

    function stepDetailSlide(dir) {
      STATE.detailSlide = (STATE.detailSlide + Number(dir) + 3) % 3;
      render();
    }

    function setDetailSlide(idx) {
      const n = Number(idx);
      STATE.detailSlide = [0, 1, 2].includes(n) ? n : 0;
      render();
    }

    async function shareSlot(slotId) {
      const s = findSlot(Number(slotId));
      if (!s) return;
      const text = `${s.s} en ${s.biz} hoy a las ${formatHour(s.t)} por ${eur(finalPrice(s))} (−${s.disc}%) en Gappy`;
      try {
        if (navigator.share) {
          await navigator.share({ text, url: appUrl() });
          return;
        }
        await navigator.clipboard.writeText(text);
        toast('Oferta copiada para compartir');
      } catch (e) {
        if (e && e.name !== 'AbortError') toast('No se pudo compartir');
      }
    }

    /* ---------- Acciones del cliente ---------- */
    function toggleFavorite(slotId) {
      if (!STATE.user || STATE.role !== 'cli') return;
      const id = Number(slotId);
      withBusy(async () => {
        const nowFav = await rpc('toggle_favorite', { p_slot_id: id });
        if (nowFav) {
          CACHE.favorites.add(id);
          const s = findSlot(id);
          if (s && !CACHE.favoriteSlots.some(f => f.id === id)) CACHE.favoriteSlots.unshift(s);
        } else {
          CACHE.favorites.delete(id);
          CACHE.favoriteSlots = CACHE.favoriteSlots.filter(f => f.id !== id);
        }
        toast(nowFav ? 'Guardado en favoritos' : 'Quitado de favoritos');
        render();
      });
    }

    function openCardForm(returnView) {
      STATE.cardReturnView = returnView === 'account_payments' ? 'account_payments' : 'checkout';
      navTo('card_form');
    }

    function formatCardNum(inp) {
      const digits = inp.value.replace(/\D/g, '').slice(0, 19);
      inp.value = digits.replace(/(.{4})/g, '$1 ').trim();
    }

    function formatCardExp(inp) {
      const digits = inp.value.replace(/\D/g, '').slice(0, 4);
      inp.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
    }

    function luhnValid(digits) {
      let sum = 0;
      let dbl = false;
      for (let i = digits.length - 1; i >= 0; i--) {
        let d = Number(digits[i]);
        if (dbl) { d *= 2; if (d > 9) d -= 9; }
        sum += d;
        dbl = !dbl;
      }
      return sum % 10 === 0;
    }

    function handleCardSubmit(e) {
      const numInput = $('card-num');
      const digits = numInput.value.replace(/\D/g, '');
      const exp = $('card-exp').value.match(/^(\d{2})\/(\d{2})$/);
      const cvc = $('card-cvc').value.replace(/\D/g, '');
      if (digits.length < 13 || digits.length > 19 || !luhnValid(digits)) return toast('Introduce un número de tarjeta válido');
      if (!exp || Number(exp[1]) < 1 || Number(exp[1]) > 12) return toast('Caducidad no válida (MM/AA)');
      if (cvc.length < 3) return toast('CVC no válido');

      const brand = /^4/.test(digits) ? 'VISA' : /^(5[1-5]|2[2-7])/.test(digits) ? 'MASTERCARD' : /^3[47]/.test(digits) ? 'AMEX' : 'CARD';
      const params = { p_brand: brand, p_last4: digits.slice(-4), p_exp_month: Number(exp[1]), p_exp_year: 2000 + Number(exp[2]) };

      // El número completo y el CVC NUNCA salen del navegador: se borran ya.
      numInput.value = '';
      $('card-cvc').value = '';

      withBusy(async () => {
        const cardId = await rpc('add_payment_card', params);
        await fetchClientData();
        if (STATE.cardReturnView === 'checkout') {
          await bookNow(`card:${cardId}`);
        } else {
          toast('Tarjeta guardada');
          navTo('account_payments');
        }
      });
    }

    function completeBooking(method) {
      withBusy(() => bookNow(method));
    }

    function bookNow(method) {
      const raw = String(method || '');
      let p_method = raw;
      let p_card_id = null;
      if (raw.startsWith('card:')) {
        p_method = 'card';
        p_card_id = Number(raw.slice(5));
      }
      if (!['apple_pay', 'salon', 'card'].includes(p_method)) return Promise.resolve();
      return (async () => {
        try {
          const res = await rpc('book_slot', { p_slot_id: STATE.detailSlotId, p_method, p_card_id });
          STATE.lastConfirmation = {
            service: res.service,
            biz: res.biz,
            address: res.address,
            time: Date.parse(res.starts_at),
            pin: res.pin,
            method: res.method,
            total: res.total
          };
          await Promise.all([fetchLiveSlots(), fetchClientData()]);
          navTo('success');
        } catch (err) {
          await fetchLiveSlots().catch(() => {});
          toast(friendlyError(err));
          navTo('home');
        }
      })();
    }

    function releaseUserBooking(bookingId) {
      withBusy(async () => {
        await rpc('cancel_booking', { p_booking_id: Number(bookingId) });
        await Promise.all([fetchLiveSlots(), fetchClientData()]);
        toast('Turno liberado · Vuelve a estar disponible');
        render();
      });
    }

    function toggleRadarCat(cat) {
      if (!CATEGORIES.includes(cat)) return;
      const list = STATE.radarDraft ? [...STATE.radarDraft] : [...currentUser().radarCats];
      const idx = list.indexOf(cat);
      if (idx >= 0 && list.length > 1) list.splice(idx, 1);
      else if (idx < 0) list.push(cat);
      STATE.radarDraft = list;
      render();
    }

    function saveRadar(e) {
      const tel = $('radar-tel').value.trim();
      if (!tel) return;
      const cats = STATE.radarDraft || currentUser().radarCats;
      withBusy(async () => {
        await rpc('save_radar', { p_phone: tel, p_cats: cats });
        await fetchProfile();
        STATE.radarDraft = null;
        toast('Radar WhatsApp guardado');
        render();
      });
    }

    /* ==========================================================================
       13B. ACCIONES DE MI CUENTA, SEGURIDAD Y LEGAL
       ========================================================================== */
    function saveAccountProfile(e) {
      const name = $('prof-name').value.trim();
      const phone = $('prof-phone').value.trim();
      const neighborhood = $('prof-hood').value;
      const addrInput = $('prof-address');
      if (!name || !phone || !BARRIOS.includes(neighborhood)) return;
      withBusy(async () => {
        await rpc('update_profile', {
          p_name: name,
          p_phone: phone,
          p_neighborhood: neighborhood,
          p_address: addrInput ? addrInput.value.trim() : null
        });
        await fetchProfile();
        if (STATE.role === 'biz') await fetchBizSlots();
        toast('Datos personales guardados');
        render();
      });
    }

    /** Verifica la contraseña actual antes de cambios sensibles. */
    async function reauthenticate(password) {
      const { error } = await sb.auth.signInWithPassword({ email: STATE.email, password });
      if (error) {
        const err = new Error('reauth');
        err.code = 'P0001';
        err.message = 'La contraseña actual no es correcta.';
        throw err;
      }
    }

    function saveAccountEmail(e) {
      const newEmail = $('email-new').value.trim().toLowerCase();
      const confirmEmail = $('email-confirm').value.trim().toLowerCase();
      const currentPw = $('email-pw').value;
      if (!EMAIL_RE.test(newEmail)) return toast('Introduce un correo electrónico válido');
      if (newEmail !== confirmEmail) return toast('Los correos electrónicos no coinciden');
      if (!currentPw) return toast('Introduce tu contraseña actual');
      withBusy(async () => {
        await reauthenticate(currentPw);
        const { error } = await sb.auth.updateUser({ email: newEmail }, { emailRedirectTo: appUrl() });
        if (error) throw error;
        toast('Te hemos enviado un enlace de confirmación al nuevo correo');
        navTo('account_email');
      });
    }

    function updatePasswordStrength(val) {
      const meter = $('pw-strength-meter');
      const label = $('pw-strength-label');
      if (!meter || !label) return;

      let score = 0;
      if (val.length >= 8) score++;
      if (val.length >= 12) score++;
      if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
      if (/[0-9]/.test(val) && /[^A-Za-z0-9]/.test(val)) score++;

      const colors = ['#E5531E', '#F5A623', '#00A88D', '#06183D'];
      const texts = ['Seguridad: débil', 'Seguridad: aceptable', 'Seguridad: buena', 'Seguridad: muy alta'];

      meter.querySelectorAll('.strength-seg').forEach((seg, idx) => {
        seg.style.backgroundColor = idx < score ? colors[score - 1] : 'rgba(6, 24, 61, 0.1)';
      });
      label.textContent = val.length === 0
        ? 'Seguridad: pendiente de escribir'
        : (val.length < 8 ? 'Seguridad: demasiado corta' : texts[Math.max(0, score - 1)]);
    }

    function saveAccountSecurity(e) {
      const oldPw = $('sec-old').value;
      const newPw = $('sec-new').value;
      const repPw = $('sec-rep').value;
      if (newPw.length < 8 || !/[A-Za-z]/.test(newPw) || !/[0-9]/.test(newPw)) {
        return toast('La nueva contraseña debe tener al menos 8 caracteres con letras y números');
      }
      if (newPw !== repPw) return toast('Las nuevas contraseñas no coinciden');
      if (newPw === oldPw) return toast('La nueva contraseña debe ser distinta');
      withBusy(async () => {
        await reauthenticate(oldPw);
        const { error } = await sb.auth.updateUser({ password: newPw });
        if (error) throw error;
        toast('Contraseña actualizada con éxito');
        navTo('account_security');
      });
    }

    function toggleSecurityPref(key) {
      if (key !== 'keepSignedIn') return;
      const current = safeStorageGet(localStorage, KEEP_SIGNED_KEY) !== '0';
      safeStorageSet(localStorage, KEEP_SIGNED_KEY, current ? '0' : '1');
      toast(current ? 'La sesión se cerrará al cerrar el navegador (desde el próximo inicio)' : 'Mantendremos tu sesión iniciada');
      render();
    }

    function toggleNotifPref(key) {
      const map = { whatsappUrgent: 'notif_whatsapp_urgent', reminder30: 'notif_reminder30', barrioDigest: 'notif_barrio_digest' };
      const col = map[key];
      if (!col || !CACHE.profile) return;
      const next = !CACHE.profile[col];
      withBusy(async () => {
        await rpc('update_notifications', {
          p_whatsapp_urgent: key === 'whatsappUrgent' ? next : null,
          p_reminder30: key === 'reminder30' ? next : null,
          p_barrio_digest: key === 'barrioDigest' ? next : null
        });
        CACHE.profile[col] = next;
        toast('Preferencia de notificación actualizada');
        render();
      });
    }

    function removeUserCard(cardId) {
      withBusy(async () => {
        await rpc('remove_payment_card', { p_card_id: Number(cardId) });
        await fetchClientData();
        toast('Tarjeta eliminada');
        render();
      });
    }

    function saveBizBank(e) {
      const fiscalName = $('biz-fiscal-name').value.trim();
      const cif = $('biz-cif').value.trim();
      const iban = $('biz-iban').value.trim();
      if (!fiscalName || !cif || !iban) return;
      withBusy(async () => {
        await rpc('save_business_billing', { p_fiscal_name: fiscalName, p_cif: cif, p_iban: iban });
        await fetchProfile();
        toast('Datos bancarios y fiscales guardados');
        render();
      });
    }

    function sendSupportTicket(e) {
      const msg = $('sup-msg').value.trim();
      if (!msg) return;
      withBusy(async () => {
        await rpc('send_support_ticket', { p_message: msg });
        $('sup-msg').value = '';
        toast('Consulta enviada · Te respondemos en breve');
      });
    }

    function requestDataExport() {
      withBusy(async () => {
        const data = await rpc('export_my_data');
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'gappy-mis-datos.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast('Descarga de tus datos preparada');
      });
    }

    function requestAccountDeletion() {
      if (!window.confirm('¿Seguro que quieres borrar tu cuenta y todos tus datos? Esta acción no se puede deshacer.')) return;
      withBusy(async () => {
        await rpc('delete_my_account');
        stopRealtime();
        await sb.auth.signOut();
        resetSessionState();
        navTo('login');
        toast('Tu cuenta se ha eliminado');
      });
    }

    function toggleCookiePref(key) {
      if (!['personalization', 'analytics'].includes(key)) return;
      COOKIE_PREFS[key] = !COOKIE_PREFS[key];
      render();
    }

    function saveCookiePrefs() {
      safeStorageSet(localStorage, COOKIE_PREFS_KEY, JSON.stringify(COOKIE_PREFS));
      toast('Preferencias de cookies guardadas');
    }

    /* ==========================================================================
       14. ACCIONES DEL PANEL DE NEGOCIO
       ========================================================================== */
    function updateBizPreview() {
      const p = Number(($('new-price') || {}).value || 0);
      const d = Number(($('new-disc') || {}).value || 0);
      const fp = Math.round(p * (1 - d / 100));
      const box = $('biz-price-preview');
      if (box) {
        box.textContent = `Precio final Gappy: ${eur(fp)} (el cliente ahorra ${eur(Math.max(0, p - fp))})`;
      }
    }

    function createBizSlot(e) {
      const params = {
        p_cat: $('new-cat').value,
        p_service: $('new-service').value.trim(),
        p_stylist: $('new-stylist').value.trim(),
        p_starts_in_min: Number($('new-in').value),
        p_duration_min: Number($('new-dur').value),
        p_price: Math.round(Number($('new-price').value)),
        p_discount: Number($('new-disc').value),
        p_capacity: Number($('new-spots').value)
      };
      if (params.p_service.length < 3) return toast('Describe el servicio (mínimo 3 caracteres)');
      if (!(params.p_price >= 5 && params.p_price <= 500)) return toast('El precio debe estar entre 5 y 500 €');
      withBusy(async () => {
        await rpc('create_slot', params);
        await fetchBizSlots();
        toast('Hueco publicado en Gappy');
        navTo('biz_dash');
      });
    }

    function removeBizSlot(slotId) {
      withBusy(async () => {
        await rpc('withdraw_slot', { p_slot_id: Number(slotId) });
        await fetchBizSlots();
        toast('Turno retirado del escaparate');
        render();
      });
    }

    function saveBizProfile(e) {
      const name = $('biz-name').value.trim();
      const addr = $('biz-addr').value.trim();
      if (!name || !addr) return;
      withBusy(async () => {
        await rpc('update_business', { p_name: name, p_address: addr });
        await fetchProfile();
        await fetchBizSlots();
        toast('Perfil del negocio actualizado');
        navTo('biz_dash');
      });
    }

    /* ---------- Acciones del panel de administración ---------- */
    function adminTab(tab) {
      if (!['clients', 'businesses', 'bookings'].includes(tab)) return;
      STATE.adminTab = tab;
      STATE.adminSearch = '';
      ADMIN.loading = true;
      render();
      // No usa withBusy: cambiar de pestaña siempre debe cargar su lista.
      const requested = tab;
      fetchAdmin()
        .catch(err => toast(friendlyError(err)))
        .finally(() => { if (STATE.adminTab === requested && STATE.view === 'admin_dash') render(); });
    }

    let adminSearchTimer = null;
    function adminSearch(el) {
      STATE.adminSearch = String(el.value || '').slice(0, 80);
      clearTimeout(adminSearchTimer);
      adminSearchTimer = setTimeout(async () => {
        try { await fetchAdmin(); } catch (err) { toast(friendlyError(err)); }
        render();
        const inp = $('admin-search');
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      }, 350);
    }

    function adminRefresh() {
      withBusy(async () => { await fetchAdmin(); render(); toast('Datos actualizados'); });
    }

    function adminMakeBusiness(userId) {
      const client = ADMIN.clients.find(c => c.id === userId);
      if (!client) return;
      const name = window.prompt(`Nombre comercial para ${client.name} (${client.email}):`, client.name);
      if (!name) return;
      const address = window.prompt('Dirección completa del comercio:');
      if (!address) return;
      const hood = window.prompt(`Barrio (${BARRIOS.join(', ')}):`, 'Salamanca');
      if (!hood || !BARRIOS.includes(hood.trim())) return toast('Barrio no válido');
      withBusy(async () => {
        await rpc('admin_set_business', { p_user_id: userId, p_name: name.trim(), p_address: address.trim(), p_neighborhood: hood.trim() });
        await fetchAdmin();
        toast(`${name.trim()} ya es un comercio`);
        render();
      });
    }

    let toastTimer;
    function toast(msg) {
      const t = $('toast');
      t.textContent = msg;
      t.classList.add('on');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => t.classList.remove('on'), 3200);
    }

    /* ==========================================================================
       15. DELEGACIÓN DE EVENTOS (sin JavaScript inline → CSP estricta)
       Solo se pueden invocar las acciones de esta lista blanca.
       ========================================================================== */
    const CLICK_ACTIONS = {
      navTo, setAuthMode, logout, toggleDrawer, drawerNav, toggleFilterSheet, resetFilters,
      openSlotDetail, toggleFavorite, quickBookFromCard, stepDetailSlide, setDetailSlide,
      shareSlot, openCardForm, completeBooking, releaseUserBooking, toggleRadarCat,
      toggleSecurityPref, toggleNotifPref, removeUserCard, requestDataExport, requestAccountDeletion,
      toggleCookiePref, saveCookiePrefs, removeBizSlot, selectCategory, setSort, setWalk,
      adminTab, adminRefresh, adminMakeBusiness,
      handleSearchInput: () => handleSearchInput('')
    };
    const SUBMIT_ACTIONS = {
      handleUnifiedLogin, handleRegister, handleForgot, handleResetPassword, handleCardSubmit,
      saveRadar, saveAccountProfile, saveAccountEmail, saveAccountSecurity, saveBizBank,
      sendSupportTicket, createBizSlot, saveBizProfile
    };
    const INPUT_ACTIONS = {
      handleSearchInput: el => handleSearchInput(el.value),
      updatePasswordStrength: el => updatePasswordStrength(el.value),
      formatCardNum, formatCardExp, adminSearch,
      updateBizPreview: () => updateBizPreview()
    };

    document.addEventListener('click', ev => {
      const el = ev.target.closest('[data-action]');
      if (!el) return;
      const fn = Object.prototype.hasOwnProperty.call(CLICK_ACTIONS, el.dataset.action) ? CLICK_ACTIONS[el.dataset.action] : null;
      if (!fn) return;
      ev.preventDefault();
      ev.stopPropagation();
      fn(el.dataset.arg);
    });

    document.addEventListener('submit', ev => {
      const form = ev.target;
      ev.preventDefault();
      const name = form.dataset && form.dataset.submit;
      if (name && Object.prototype.hasOwnProperty.call(SUBMIT_ACTIONS, name)) SUBMIT_ACTIONS[name](ev);
    });

    function dispatchInput(ev, attr) {
      const el = ev.target;
      const name = el.dataset && el.dataset[attr];
      if (name && Object.prototype.hasOwnProperty.call(INPUT_ACTIONS, name)) INPUT_ACTIONS[name](el);
    }
    document.addEventListener('input', ev => dispatchInput(ev, 'input'));
    document.addEventListener('change', ev => dispatchInput(ev, 'change'));

    // `scroll` no burbujea: se escucha en fase de captura.
    document.addEventListener('scroll', ev => {
      const el = ev.target;
      if (el && el.dataset && el.dataset.scroll === 'handleCarouselScroll') handleCarouselScroll(el);
    }, true);

    let touchStartX = 0;
    document.addEventListener('touchstart', ev => {
      if (ev.target.closest('[data-swipe]')) touchStartX = ev.changedTouches[0].clientX;
    }, { passive: true });
    document.addEventListener('touchend', ev => {
      if (!ev.target.closest('[data-swipe]')) return;
      const dx = ev.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 40) stepDetailSlide(dx < 0 ? 1 : -1);
    }, { passive: true });

    /* ==========================================================================
       16. ARRANQUE
       ========================================================================== */
    // Refresco ligero de los "en X min" y de los datos si la pestaña está visible.
    setInterval(() => {
      if (document.visibilityState === 'visible' && STATE.view === 'home' && !STATE.filterOpen && !STATE.drawerOpen && !STATE.busy) {
        render();
      }
    }, 30000);

    let lastRefresh = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && STATE.user && Date.now() - lastRefresh > 60000) {
        lastRefresh = Date.now();
        refreshAll().then(() => { if (!STATE.busy) render(); }).catch(() => {});
      }
    });

    function boot() {
      if (!sb) {
        STATE.view = 'config_error';
        render();
        return;
      }
      render();
      let booted = false;
      sb.auth.onAuthStateChange((event, session) => {
        // Las llamadas a Supabase se hacen fuera del callback (recomendación oficial).
        setTimeout(() => {
          if (event === 'PASSWORD_RECOVERY') {
            STATE.user = session ? session.user.id : null;
            STATE.email = session && session.user ? session.user.email : '';
            navTo('reset_password');
            return;
          }
          if (event === 'SIGNED_OUT') {
            stopRealtime();
            resetSessionState();
            navTo('login');
            return;
          }
          if (event === 'INITIAL_SESSION' || (event === 'SIGNED_IN' && (!booted || STATE.user !== (session && session.user.id)))) {
            booted = true;
            if (STATE.view === 'reset_password') return;
            enterApp();
          }
          if (event === 'USER_UPDATED' && session && session.user) {
            STATE.email = session.user.email || STATE.email;
          }
        }, 0);
      });
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }

})();
