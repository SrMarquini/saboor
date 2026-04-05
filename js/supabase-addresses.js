// js/supabase-addresses.js

window.SaborAddresses = {
    async getAddresses() {
        const session = await window.SaborAuth.getSession();
        if (!session) return { data: null, error: new Error('Não autenticado') };

        const { data, error } = await window.supabaseClient
            .from('addresses')
            .select('*')
            .order('is_default', { ascending: false })
            .order('created_at', { ascending: false });
        
        return { data, error };
    },

    async addAddress(addressData) {
        const session = await window.SaborAuth.getSession();
        if (!session) return { data: null, error: new Error('Não autenticado') };

        // Se for o único ou is_default, garante que os outros deixem de ser default
        if (addressData.is_default) {
            await window.supabaseClient
                .from('addresses')
                .update({ is_default: false })
                .eq('user_id', session.user.id);
        }

        const { data, error } = await window.supabaseClient
            .from('addresses')
            .insert({ ...addressData, user_id: session.user.id })
            .select()
            .single();

        return { data, error };
    },

    async updateAddress(id, addressData) {
        const session = await window.SaborAuth.getSession();
        if (!session) return { data: null, error: new Error('Não autenticado') };

        if (addressData.is_default) {
            await window.supabaseClient
                .from('addresses')
                .update({ is_default: false })
                .eq('user_id', session.user.id);
        }

        const { data, error } = await window.supabaseClient
            .from('addresses')
            .update(addressData)
            .eq('id', id)
            .eq('user_id', session.user.id)
            .select()
            .single();

        return { data, error };
    },

    async deleteAddress(id) {
        const session = await window.SaborAuth.getSession();
        if (!session) return { error: new Error('Não autenticado') };

        const { error } = await window.supabaseClient
            .from('addresses')
            .delete()
            .eq('id', id)
            .eq('user_id', session.user.id);

        return { error };
    }
};
