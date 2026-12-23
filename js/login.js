// js/login.js — Fase 2: auth real via Supabase

document.addEventListener('DOMContentLoaded', () => {
    // -----------------------------------------------
    // DOM refs — três views
    // -----------------------------------------------
    const loginForm       = document.getElementById('login-form-view');
    const registerForm    = document.getElementById('register-form-view');
    const forgotForm      = document.getElementById('forgot-form-view');
    const viewTitle       = document.getElementById('auth-title');
    const viewDesc        = document.getElementById('auth-desc');

    // Toggles
    const toggleToRegister  = document.getElementById('toggle-register');
    const toggleToLogin     = document.getElementById('toggle-login');
    const forgotBtn         = document.getElementById('forgot-password');
    const toggleBackLogin   = document.getElementById('toggle-back-login');

    // -----------------------------------------------
    // View switchers
    // -----------------------------------------------
    function hideAll() {
        loginForm?.classList.add('hidden');
        registerForm?.classList.add('hidden');
        forgotForm?.classList.add('hidden');
    }

    function showLogin() {
        hideAll();
        loginForm?.classList.remove('hidden');
        if (viewTitle) viewTitle.textContent = 'Bem-vindo de volta';
        if (viewDesc)  viewDesc.textContent  = 'Acesse sua conta para continuar sua jornada fit.';
    }

    function showRegister() {
        hideAll();
        registerForm?.classList.remove('hidden');
        if (viewTitle) viewTitle.textContent = 'Criar Conta';
        if (viewDesc)  viewDesc.textContent  = 'Junte-se ao SABÔR para gerenciar seus pedidos e progresso.';
    }

    function showForgot() {
        hideAll();
        forgotForm?.classList.remove('hidden');
        if (viewTitle) viewTitle.textContent = 'Recuperar Senha';
        if (viewDesc)  viewDesc.textContent  = 'Enviaremos um link de acesso para o seu email.';
        document.getElementById('forgot-email-input')?.focus();
    }

    // Attach toggle listeners
    if (toggleToRegister) toggleToRegister.addEventListener('click', showRegister);
    if (toggleToLogin)    toggleToLogin.addEventListener('click', showLogin);
    if (forgotBtn)        forgotBtn.addEventListener('click', showForgot);
    if (toggleBackLogin)  toggleBackLogin.addEventListener('click', showLogin);

    // Auto-show register view if ?register=1
    if (new URLSearchParams(window.location.search).get('register') === '1') showRegister();

    // -----------------------------------------------
    // Guardião Inverso — redireciona logados (async, isolado)
    // -----------------------------------------------
    (async () => {
        try {
            if (window.SaborAuth) {
                const session = await window.SaborAuth.getSession();
                if (session) { window.location.replace('./profile.html'); }
            }
        } catch (err) {
            console.warn('[Login] Não foi possível verificar sessão:', err);
        }
    })();

    // -----------------------------------------------
    // Helpers
    // -----------------------------------------------
    function setLoading(btn, loading, originalText) {
        if (!btn) return;
        btn.disabled = loading;
        btn.innerHTML = loading
            ? `<svg class="animate-spin inline-block w-5 h-5 mr-2 -ml-1" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path></svg>Aguarde...`
            : (originalText || btn.textContent);
    }

    function showError(container, message) {
        let el = container.querySelector('.auth-error');
        if (!el) {
            el = document.createElement('p');
            el.className = 'auth-error text-sm font-medium text-center mt-2';
            el.style.color = 'var(--color-status-error, #ef4444)';
            container.querySelector('button[type="submit"]')?.before(el);
        }
        el.textContent = message;
    }

    function clearError(container) { container.querySelector('.auth-error')?.remove(); }

    function getRedirect() {
        const p = new URLSearchParams(window.location.search).get('redirect');
        return p || './catalog.html';
    }

    // -----------------------------------------------
    // Sem Supabase — mock
    // -----------------------------------------------
    if (!window.SaborAuth) {
        document.querySelectorAll('form').forEach(form => {
            form.addEventListener('submit', e => {
                e.preventDefault();
                const btn = e.target.querySelector('button[type="submit"]');
                const orig = btn?.innerHTML;
                setLoading(btn, true);
                setTimeout(() => { window.location.href = getRedirect(); }, 1500);
            });
        });
        return;
    }

    // -----------------------------------------------
    // LOGIN FORM
    // -----------------------------------------------
    const loginFormEl = loginForm?.querySelector('form');
    if (loginFormEl) {
        const btn = loginFormEl.querySelector('button[type="submit"]');
        const origText = btn?.innerHTML;
        loginFormEl.addEventListener('submit', async e => {
            e.preventDefault();
            clearError(loginFormEl);
            const email    = loginFormEl.querySelector('input[type="email"]')?.value?.trim();
            const password = loginFormEl.querySelector('input[type="password"]')?.value;
            if (!email || !password) { showError(loginFormEl, 'Preencha email e senha.'); return; }
            setLoading(btn, true, origText);
            const { error } = await window.SaborAuth.signIn(email, password);
            setLoading(btn, false, origText);
            if (error) {
                const msg = error.message.includes('Invalid login credentials')
                    ? 'Email ou senha incorretos.' : error.message;
                showError(loginFormEl, msg);
            } else {
                window.location.href = getRedirect();
            }
        });
    }

    // -----------------------------------------------
    // REGISTER FORM
    // -----------------------------------------------
    const registerFormEl = registerForm?.querySelector('form');
    if (registerFormEl) {
        const btn = registerFormEl.querySelector('button[type="submit"]');
        const origText = btn?.innerHTML;
        registerFormEl.addEventListener('submit', async e => {
            e.preventDefault();
            clearError(registerFormEl);
            const name     = registerFormEl.querySelector('input[type="text"]')?.value?.trim();
            const email    = registerFormEl.querySelector('input[type="email"]')?.value?.trim();
            const password = registerFormEl.querySelector('input[type="password"]')?.value;
            if (!email || !password) { showError(registerFormEl, 'Preencha todos os campos.'); return; }
            setLoading(btn, true, origText);
            const { error } = await window.SaborAuth.signUp(email, password, name);
            setLoading(btn, false, origText);
            if (error) {
                const msg = error.message.includes('already registered')
                    ? 'Este email já está cadastrado.' : error.message;
                showError(registerFormEl, msg);
            } else {
                window.location.href = getRedirect();
            }
        });
    }

    // -----------------------------------------------
    // FORGOT PASSWORD FORM
    // -----------------------------------------------
    const forgotFormEl = document.getElementById('forgot-password-form');
    if (forgotFormEl) {
        const btn = forgotFormEl.querySelector('button[type="submit"]');
        const origText = btn?.innerHTML;
        const feedback = document.getElementById('forgot-feedback');

        forgotFormEl.addEventListener('submit', async e => {
            e.preventDefault();
            clearError(forgotFormEl);
            if (feedback) feedback.classList.add('hidden');

            const email = document.getElementById('forgot-email-input')?.value?.trim();
            if (!email) { showError(forgotFormEl, 'Digite seu email para continuar.'); return; }

            setLoading(btn, true, origText);
            const { error } = await window.SaborAuth.resetPasswordForEmail(email);
            setLoading(btn, false, origText);

            if (error) {
                showError(forgotFormEl, 'Erro ao enviar: ' + error.message);
            } else {
                if (feedback) feedback.classList.remove('hidden');
                if (btn) btn.disabled = true;
            }
        });
    }
});
