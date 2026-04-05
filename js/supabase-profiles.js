// js/supabase-profiles.js

window.SaborProfiles = {
    /**
     * Obter o perfil do usuário atual
     */
    async getProfile() {
        try {
            const session = await window.SaborAuth.getSession();
            if (!session) return null;

            const { data, error } = await window.supabaseClient
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .single();

            if (error) {
                console.error('Erro ao buscar perfil:', error.message);
                return null;
            }

            return data;
        } catch (error) {
            console.error('Erro inesperado em getProfile:', error);
            return null;
        }
    },

    /**
     * Atualizar dados do perfil
     */
    async updateProfile(updates) {
        try {
            const session = await window.SaborAuth.getSession();
            if (!session) throw new Error('Usuário não autenticado');

            const { data, error } = await window.supabaseClient
                .from('profiles')
                .update({
                    ...updates,
                    updated_at: new Date().toISOString()
                })
                .eq('id', session.user.id)
                .select()
                .single();

            if (error) throw error;
            return { data, error: null };
        } catch (error) {
            console.error('Erro ao atualizar perfil:', error.message);
            return { data: null, error };
        }
    },

    /**
     * Verificar se o usuário atual é admin
     */
    async isAdmin() {
        const profile = await this.getProfile();
        return profile?.role === 'admin';
    }
};
