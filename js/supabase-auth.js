// js/supabase-auth.js
// API de autenticação Supabase para o Sabôor

window.SaborAuth = (() => {
    const client = () => window.supabaseClient;

    return {
        /** Login com email + senha */
        async signIn(email, password) {
            if (!client()) return { error: { message: 'Supabase não disponível.' } };
            return client().auth.signInWithPassword({ email, password });
        },

        /** Dispara email de redefinição de senha */
        async resetPasswordForEmail(email) {
            if (!client()) return { error: { message: 'Supabase não disponível.' } };
            const redirectUrl = window.location.origin + window.location.pathname.replace(/[^/]+$/, '') + 'reset-password.html';
            return client().auth.resetPasswordForEmail(email, {
                redirectTo: redirectUrl
            });
        },

        /** Atualiza a senha (exige que o usuário já esteja com sessão iniciada via token do email) */
        async updatePassword(newPassword) {
            if (!client()) return { error: { message: 'Supabase não disponível.' } };
            return client().auth.updateUser({ password: newPassword });
        },

        /** Cadastro com email + senha + nome */
        async signUp(email, password, name) {
            if (!client()) return { error: { message: 'Supabase não disponível.' } };
            return client().auth.signUp({
                email,
                password,
                options: { data: { name, full_name: name } }
            });
        },

        /** Logout local e redirect para login */
        async signOut(redirectPath = './login.html') {
            if (!client()) {
                window.location.href = redirectPath;
                return { error: null };
            }

            try {
                await client().auth.signOut({ scope: 'local' });
            } catch (localError) {
                try {
                    await client().auth.signOut();
                } catch (fallbackError) {
                    console.warn('[Auth] Falha ao encerrar sessao:', fallbackError || localError);
                }
            }

            window.location.href = redirectPath;
            return { error: null };
        },

        /** Retorna a sessão atual (ou null) */
        async getSession() {
            if (!client()) return null;
            const { data: { session } } = await client().auth.getSession();
            return session;
        },

        /** Retorna o usuário autenticado (ou null) */
        async getUser() {
            if (!client()) return null;
            const { data: { user } } = await client().auth.getUser();
            return user;
        },

        /** Atualiza metadados do usuário (nome, telefone, etc.) */
        async updateUserData(metadata) {
            if (!client()) return { error: { message: 'Supabase não disponível.' } };
            return client().auth.updateUser({ data: metadata });
        },

        /** Listener de mudança de auth state */
        onAuthChange(callback) {
            if (!client()) return;
            client().auth.onAuthStateChange((_event, session) => callback(session));
        },

        /** Verifica se o cliente Supabase está disponível (NÃO verifica sessão ativa) */
        isClientAvailable() {
            return !!window.supabaseClient?.auth;
        }
    };
})();
