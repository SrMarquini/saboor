// js/supabase.js
// Inicializa o cliente Supabase e expõe como window.supabaseClient

const SUPABASE_URL = 'https://dfrmeqocglueswljtzey.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRmcm1lcW9jZ2x1ZXN3bGp0emV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ0NjAzMTEsImV4cCI6MjA5MDAzNjMxMX0.PPcu-b4GKAiFasHZJS8DLQtcqNNCf2VTf0oiSpWgN00';

(() => {
    if (typeof supabase === 'undefined') {
        console.warn('[Sabôor] Supabase SDK não carregado. Operando em modo mock.');
        return;
    }
    window.supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
            persistSession: true,         // Mantém sessão no localStorage
            autoRefreshToken: true,
            detectSessionInUrl: true      // Lida com magic links / OAuth redirects
        }
    });

    if (window.AppLog) window.AppLog.info('[Supabase] Cliente inicializado.');
})();
