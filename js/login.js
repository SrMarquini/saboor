document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form-view');
    const registerForm = document.getElementById('register-form-view');
    const forgotForm = document.getElementById('forgot-form-view');
    const viewTitle = document.getElementById('auth-title');
    const viewDesc = document.getElementById('auth-desc');
    const statusBanner = document.getElementById('auth-status');

    const toggleToRegister = document.getElementById('toggle-register');
    const toggleToLogin = document.getElementById('toggle-login');
    const forgotBtn = document.getElementById('forgot-password');
    const toggleBackLogin = document.getElementById('toggle-back-login');

    const blockedRedirectPages = new Set(['login.html', 'reset-password.html']);

    function hideAll() {
        loginForm?.classList.add('hidden');
        registerForm?.classList.add('hidden');
        forgotForm?.classList.add('hidden');
    }

    function showStatus(type, message) {
        if (!statusBanner) return;

        if (!message) {
            statusBanner.textContent = '';
            statusBanner.className = 'hidden mt-4 rounded-2xl border px-4 py-3 text-sm';
            return;
        }

        const toneClasses = {
            info: 'border-[rgba(240,235,229,0.08)] bg-[rgba(240,235,229,0.03)] text-text-secondary',
            success: 'border-status-success/25 bg-status-success/10 text-text-primary',
            warning: 'border-accent-primary/25 bg-accent-primary/10 text-text-primary',
            error: 'border-status-error/30 bg-status-error/10 text-text-primary'
        };

        statusBanner.className = `mt-4 rounded-2xl border px-4 py-3 text-sm ${toneClasses[type] || toneClasses.info}`;
        statusBanner.textContent = message;
    }

    function showLogin() {
        hideAll();
        loginForm?.classList.remove('hidden');
        if (viewTitle) viewTitle.textContent = 'Bem-vindo de volta';
        if (viewDesc) viewDesc.textContent = 'Acesse sua conta para acompanhar pedidos e assinaturas.';
    }

    function showRegister() {
        hideAll();
        registerForm?.classList.remove('hidden');
        if (viewTitle) viewTitle.textContent = 'Criar conta';
        if (viewDesc) viewDesc.textContent = 'Crie sua conta para acompanhar pedidos, assinaturas e preferências.';
    }

    function showForgot() {
        hideAll();
        forgotForm?.classList.remove('hidden');
        if (viewTitle) viewTitle.textContent = 'Recuperar senha';
        if (viewDesc) viewDesc.textContent = 'Enviaremos um link para redefinir sua senha no seu e-mail.';
        document.getElementById('forgot-email-input')?.focus();
    }

    function setLoading(button, loading, originalText) {
        if (!button) return;
        button.disabled = loading;
        button.innerHTML = loading
            ? `<svg class="animate-spin inline-block w-5 h-5 mr-2 -ml-1" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path></svg>Aguarde...`
            : (originalText || button.textContent);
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

    function clearError(container) {
        container.querySelector('.auth-error')?.remove();
    }

    function getSafeRedirect(profile = null) {
        const raw = new URLSearchParams(window.location.search).get('redirect');
        if (!raw) return null;

        try {
            const url = new URL(raw, window.location.href);
            const currentProtocol = window.location.protocol;
            const fileName = (url.pathname.split('/').pop() || '').toLowerCase();

            if (/^(javascript|data):/i.test(raw.trim())) return null;
            if (currentProtocol === 'file:' && url.protocol !== 'file:') return null;
            if (currentProtocol !== 'file:' && url.origin !== window.location.origin) return null;
            if (blockedRedirectPages.has(fileName)) return null;
            if (fileName.includes('admin') && profile?.role !== 'admin') return null;

            return url.href;
        } catch (_error) {
            return null;
        }
    }

    async function getProfileForRedirect() {
        if (!window.SaborProfiles?.getProfile) return null;

        try {
            return await window.SaborProfiles.getProfile();
        } catch (_error) {
            return null;
        }
    }

    function getDefaultAuthedDestination(profile = null) {
        return profile?.role === 'admin' ? './admin.html' : './profile.html';
    }

    async function resolvePostAuthDestination() {
        const profile = await getProfileForRedirect();
        return getSafeRedirect(profile) || getDefaultAuthedDestination(profile);
    }

    function describeEntryState() {
        const params = new URLSearchParams(window.location.search);
        const reason = params.get('reason');
        const hasRedirect = params.has('redirect');

        if (reason === 'auth_unavailable' || reason === 'session_error') {
            showStatus('warning', 'Não conseguimos validar sua sessão agora. Entre novamente para continuar.');
            return;
        }

        if (hasRedirect || reason === 'auth_required') {
            showStatus('info', 'Faça login para continuar exatamente de onde você parou.');
        }
    }

    if (toggleToRegister) toggleToRegister.addEventListener('click', showRegister);
    if (toggleToLogin) toggleToLogin.addEventListener('click', showLogin);
    if (forgotBtn) forgotBtn.addEventListener('click', showForgot);
    if (toggleBackLogin) toggleBackLogin.addEventListener('click', showLogin);

    if (new URLSearchParams(window.location.search).get('register') === '1') {
        showRegister();
    } else {
        showLogin();
    }

    (async () => {
        try {
            if (!window.SaborAuth) {
                describeEntryState();
                return;
            }

            const session = await window.SaborAuth.getSession();
            if (!session) {
                describeEntryState();
                return;
            }

            window.location.replace(await resolvePostAuthDestination());
        } catch (error) {
            console.warn('[Login] Não foi possível verificar sessão:', error);
            describeEntryState();
        }
    })();

    if (!window.SaborAuth) {
        document.querySelectorAll('form').forEach((form) => {
            form.addEventListener('submit', (event) => {
                event.preventDefault();
                const button = event.target.querySelector('button[type="submit"]');
                setLoading(button, true);
                window.setTimeout(() => {
                    window.location.href = getSafeRedirect() || './catalog.html';
                }, 1200);
            });
        });
        return;
    }

    const loginFormEl = loginForm?.querySelector('form');
    if (loginFormEl) {
        const button = loginFormEl.querySelector('button[type="submit"]');
        const originalText = button?.innerHTML;

        loginFormEl.addEventListener('submit', async (event) => {
            event.preventDefault();
            clearError(loginFormEl);

            const email = loginFormEl.querySelector('input[type="email"]')?.value?.trim();
            const password = loginFormEl.querySelector('input[type="password"]')?.value;

            if (!email || !password) {
                showError(loginFormEl, 'Preencha e-mail e senha.');
                return;
            }

            setLoading(button, true, originalText);
            const { error } = await window.SaborAuth.signIn(email, password);
            setLoading(button, false, originalText);

            if (error) {
                const message = error.message.includes('Invalid login credentials')
                    ? 'E-mail ou senha incorretos.'
                    : error.message;
                showError(loginFormEl, message);
                return;
            }

            window.location.replace(await resolvePostAuthDestination());
        });
    }

    const registerFormEl = registerForm?.querySelector('form');
    if (registerFormEl) {
        const button = registerFormEl.querySelector('button[type="submit"]');
        const originalText = button?.innerHTML;

        registerFormEl.addEventListener('submit', async (event) => {
            event.preventDefault();
            clearError(registerFormEl);

            const name = registerFormEl.querySelector('input[type="text"]')?.value?.trim();
            const email = registerFormEl.querySelector('input[type="email"]')?.value?.trim();
            const password = registerFormEl.querySelector('input[type="password"]')?.value;

            if (!name || !email || !password) {
                showError(registerFormEl, 'Preencha todos os campos.');
                return;
            }

            setLoading(button, true, originalText);
            const { data, error } = await window.SaborAuth.signUp(email, password, name);
            setLoading(button, false, originalText);

            if (error) {
                const message = error.message.includes('already registered')
                    ? 'Este e-mail já está cadastrado.'
                    : error.message;
                showError(registerFormEl, message);
                return;
            }

            if (data?.session) {
                window.location.replace(await resolvePostAuthDestination());
                return;
            }

            showLogin();
            showStatus('success', 'Conta criada. Verifique seu e-mail para ativar o acesso antes de entrar.');
            const loginEmailInput = loginForm?.querySelector('input[type="email"]');
            if (loginEmailInput && !loginEmailInput.value) loginEmailInput.value = email;
        });
    }

    const forgotFormEl = document.getElementById('forgot-password-form');
    if (forgotFormEl) {
        const button = forgotFormEl.querySelector('button[type="submit"]');
        const originalText = button?.innerHTML;
        const feedback = document.getElementById('forgot-feedback');

        forgotFormEl.addEventListener('submit', async (event) => {
            event.preventDefault();
            clearError(forgotFormEl);
            if (feedback) feedback.classList.add('hidden');

            const email = document.getElementById('forgot-email-input')?.value?.trim();
            if (!email) {
                showError(forgotFormEl, 'Digite seu e-mail para continuar.');
                return;
            }

            setLoading(button, true, originalText);
            const { error } = await window.SaborAuth.resetPasswordForEmail(email);
            setLoading(button, false, originalText);

            if (error) {
                showError(forgotFormEl, `Erro ao enviar: ${error.message}`);
                return;
            }

            if (feedback) feedback.classList.remove('hidden');
            if (button) button.disabled = true;
        });
    }
});
