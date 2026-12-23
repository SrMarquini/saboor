// js/route-guard.js
// Redireciona para login.html se o usuário não estiver autenticado.
// Também lida com a restrição de role admin.

document.addEventListener('DOMContentLoaded', async () => {
    if (!window.supabaseClient || !window.SaborAuth) return; // sem Supabase → sem guard

    const session = await window.SaborAuth.getSession();
    
    // Redirect se não logado
    if (!session) {
        const redirect = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.replace('./login.html?redirect=' + redirect);
        return;
    }

    // Role check
    let authorized = true;
    
    // Admin guard — BUG-002: envolto em try/catch; qualquer falha nega acesso
    if (window.location.pathname.includes('admin')) {
        try {
            const profile = window.SaborProfiles ? await window.SaborProfiles.getProfile() : null;
            if (!profile || profile.role !== 'admin') {
                authorized = false;
            }
        } catch (err) {
            console.warn('[Guard] Falha ao verificar role admin — acesso negado por segurança.', err);
            authorized = false;
        }
    }

    if (!authorized) {
        window.location.replace('./index.html');
        return;
    }

    // FASE 3: Revelar o conteúdo da tela protegida se autenticado e autorizado
    const blocker = document.getElementById('route-guard-blocker');
    if (blocker) blocker.remove();

    // Despachar evento para componentes que dependem do usuário logado (ex: sidebar do admin)
    document.dispatchEvent(new CustomEvent('guard:authorized'));
});
