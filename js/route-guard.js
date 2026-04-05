document.addEventListener('DOMContentLoaded', async () => {
    const blocker = document.getElementById('route-guard-blocker');
    const currentUrl = window.location.href;
    const currentFile = (window.location.pathname.split('/').pop() || '').toLowerCase();
    const adminOnlyPages = new Set(['admin.html', 'admin-orders.html']);
    const isAdminOnlyPage = adminOnlyPages.has(currentFile);

    function redirectTo(target) {
        window.location.replace(target);
    }

    function redirectToLogin(reason = 'auth_required') {
        const redirect = encodeURIComponent(currentUrl);
        redirectTo(`./login.html?reason=${encodeURIComponent(reason)}&redirect=${redirect}`);
    }

    if (!window.SaborAuth) {
        redirectToLogin('auth_unavailable');
        return;
    }

    let session = null;

    try {
        session = await window.SaborAuth.getSession();
    } catch (error) {
        console.warn('[Guard] Falha ao obter sessao:', error);
        redirectToLogin('session_error');
        return;
    }

    if (!session) {
        redirectToLogin('auth_required');
        return;
    }

    let profile = null;
    let isAdmin = false;

    if (window.SaborProfiles?.getProfile) {
        try {
            profile = await window.SaborProfiles.getProfile();
            isAdmin = profile?.role === 'admin';
        } catch (error) {
            console.warn('[Guard] Falha ao obter perfil:', error);
        }
    }

    if (isAdminOnlyPage && !isAdmin) {
        redirectTo('./profile.html?denied=admin');
        return;
    }

    if (blocker) blocker.remove();

    document.dispatchEvent(new CustomEvent('guard:authorized', {
        detail: {
            session,
            profile,
            role: profile?.role || null,
            isAdmin,
            page: currentFile
        }
    }));
});
