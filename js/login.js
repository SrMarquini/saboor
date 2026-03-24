// js/login.js

document.addEventListener('DOMContentLoaded', () => {
    // Basic toggle between login and register views (if implemented structurally)
    const toggleToRegister = document.getElementById('toggle-register');
    const toggleToLogin = document.getElementById('toggle-login');
    const loginForm = document.getElementById('login-form-view');
    const registerForm = document.getElementById('register-form-view');
    const viewTitle = document.getElementById('auth-title');
    const viewDesc = document.getElementById('auth-desc');

    function showRegister(e) {
        if (e) e.preventDefault();
        if (loginForm && registerForm) {
            loginForm.classList.add('hidden');
            registerForm.classList.remove('hidden');
            if (viewTitle) viewTitle.textContent = 'Criar Conta';
            if (viewDesc) viewDesc.textContent = 'Junte-se ao SABÔR para gerenciar seus pedidos e progresso.';
        }
    }

    function showLogin(e) {
        if (e) e.preventDefault();
        if (loginForm && registerForm) {
            registerForm.classList.add('hidden');
            loginForm.classList.remove('hidden');
            if (viewTitle) viewTitle.textContent = 'Bem-vindo de volta';
            if (viewDesc) viewDesc.textContent = 'Acesse sua conta para continuar sua jornada fit.';
        }
    }

    if (toggleToRegister) toggleToRegister.addEventListener('click', showRegister);
    if (toggleToLogin) toggleToLogin.addEventListener('click', showLogin);

    // Mock Submit
    document.querySelectorAll('form').forEach(form => {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const btn = e.target.querySelector('button[type="submit"]');
            if (!btn) return;

            const originalText = btn.innerHTML;
            btn.innerHTML = `
                <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-current inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Carregando...
            `;
            btn.disabled = true;

            setTimeout(() => {
                // Mock login success
                window.location.href = './catalog.html';
            }, 1500);
        });
    });
});
