// js/reset-password.js
// Lida com o reset final da senha quando o usuário clica no link do e-mail.

document.addEventListener('DOMContentLoaded', () => {
    const form          = document.getElementById('reset-password-form');
    const errorBanner   = document.getElementById('reset-error-banner');
    const errorMessage  = document.getElementById('reset-error-message');

    // -----------------------------------------------
    // Verificar erro no hash da URL (ex: link expirado)
    // -----------------------------------------------
    const hash = new URLSearchParams(window.location.hash.replace('#', '?').slice(1));
    const urlError = hash.get('error');
    const urlErrorCode = hash.get('error_code');
    const urlErrorDesc = hash.get('error_description');

    if (urlError) {
        let msg = 'O link de recuperação é inválido ou expirou.';
        if (urlErrorCode === 'otp_expired') {
            msg = 'O link de recuperação expirou. Por favor, solicite um novo link na página de login.';
        }

        if (errorBanner && errorMessage) {
            errorMessage.textContent = msg;
            errorBanner.classList.remove('hidden');
        }

        if (form) form.classList.add('hidden');
        return; // não configurar o formulário
    }

    // -----------------------------------------------
    // Formulário de troca de senha
    // -----------------------------------------------
    if (!form) return;

    function setLoading(btn, loading) {
        if (!btn) return;
        btn.disabled = loading;
        btn.innerHTML = loading
            ? `<svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-current inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path></svg>Salvando...`
            : btn.getAttribute('data-original-text') || 'Salvar Nova Senha';
    }

    function showFormError(msg) {
        let el = form.querySelector('.form-error');
        if (!el) {
            el = document.createElement('p');
            el.className = 'form-error text-sm font-medium text-center mt-2';
            el.style.color = 'var(--color-status-error, #ef4444)';
            form.querySelector('button[type="submit"]')?.before(el);
        }
        el.textContent = msg;
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const pwd        = document.getElementById('new-password')?.value;
        const confirmPwd = document.getElementById('confirm-password')?.value;

        if (!pwd || pwd.length < 6) {
            showFormError('A senha deve ter pelo menos 6 caracteres.');
            return;
        }
        if (pwd !== confirmPwd) {
            showFormError('As senhas não coincidem.');
            return;
        }

        const btn = form.querySelector('button[type="submit"]');
        if (btn) btn.setAttribute('data-original-text', btn.innerHTML);
        setLoading(btn, true);

        const { error } = await window.SaborAuth.updatePassword(pwd);
        setLoading(btn, false);

        if (error) {
            showFormError('Erro ao atualizar senha: ' + error.message);
        } else {
            // Mostrar feedback de sucesso
            form.innerHTML = `
                <div class="flex flex-col items-center gap-4 text-center">
                    <div class="w-16 h-16 rounded-full bg-status-success/10 flex items-center justify-center">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-status-success)" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </div>
                    <p class="font-display text-2xl font-bold">Senha atualizada!</p>
                    <p class="text-text-muted">Sua senha foi redefinida com sucesso.</p>
                    <a href="./login.html" class="btn btn-primary w-full py-4 text-base font-bold mt-2">Fazer Login</a>
                </div>
            `;
        }
    });
});
