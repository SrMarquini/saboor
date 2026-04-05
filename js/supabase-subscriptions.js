// js/supabase-subscriptions.js - Regras de negocio: Programadas + Clube de Vantagens
//
// Regras de negocio:
// - Programadas: tipo='programada', tiers 6/10/14 pratos. Referencia semanal: R$249,00 / R$373,50 / R$490,00
// - Clube: tipo='clube', R$34,90/mes. Beneficio: 10% OFF + frete R$9,90 no checkout manual
// - Pode ter 1 assinatura ativa por tipo (1 programada + 1 clube simultaneamente)
// - Cancelamento preserva historico (nao apaga, apenas troca status)

const PROGRAMMED_TIER_META = Object.freeze({
    '6': { name: 'Básico', discountRate: 0.10, shippingFee: 15.0, referencePrice: 249.0 },
    '10': { name: 'Padrão', discountRate: 0.15, shippingFee: 0, referencePrice: 373.5 },
    '14': { name: 'Premium', discountRate: 0.20, shippingFee: 0, referencePrice: 490.0 }
});

let programmedSyncPromise = null;

function getProgrammedTierMeta(tier) {
    return PROGRAMMED_TIER_META[String(tier)] || null;
}

function getTodayISODate() {
    return new Date().toISOString().split('T')[0];
}

function nextProgrammedDateFrom(dateLike) {
    const reference = new Date(`${dateLike || getTodayISODate()}T12:00:00`);
    const today = new Date(`${getTodayISODate()}T00:00:00`);

    if (Number.isNaN(reference.getTime())) {
        const fallback = new Date(`${getTodayISODate()}T12:00:00`);
        fallback.setDate(fallback.getDate() + 7);
        return fallback.toISOString().split('T')[0];
    }

    reference.setDate(reference.getDate() + 7);
    while (reference <= today) {
        reference.setDate(reference.getDate() + 7);
    }

    return reference.toISOString().split('T')[0];
}

function buildProgrammedOrderAddress(addressRecord, profile, session) {
    if (!addressRecord || !session?.user) return null;

    const metadata = session.user.user_metadata || {};
    const fullName = profile?.full_name || metadata.full_name || metadata.name || session.user.email?.split('@')[0] || null;
    const addressLine1 = [addressRecord.street, addressRecord.number].filter(Boolean).join(', ');

    return {
        fullName,
        postalCode: addressRecord.zip_code || null,
        addressLine1: addressLine1 || addressRecord.street || null,
        addressLine2: addressRecord.complement || null,
        city: addressRecord.city || null,
        state: String(addressRecord.state || '').trim().toUpperCase() || null,
        email: session.user.email || null,
        phone: profile?.phone || metadata.phone || null
    };
}

window.SaborSubscriptions = {

    async getSubscriptions() {
        const session = await window.SaborAuth.getSession();
        if (!session) return { data: null, error: new Error('Não autenticado') };

        const { data, error } = await window.supabaseClient
            .from('subscriptions')
            .select('*')
            .eq('user_id', session.user.id)
            .order('created_at', { ascending: false });

        return { data, error };
    },

    async getActiveSubscription(type = null) {
        const { data, error } = await this.getSubscriptions();
        if (error || !data) return { data: null, error };

        const active = data.filter((subscription) => subscription.status === 'ativa');
        if (type) {
            return { data: active.find((subscription) => subscription.type === type) || null, error: null };
        }

        return { data: active[0] || null, error: null };
    },

    async subscribe(type, tier = null, price_monthly) {
        const session = await window.SaborAuth.getSession();
        if (!session) return { error: new Error('Faça login primeiro para assinar.') };

        if (!['clube', 'programada'].includes(type)) {
            return { error: new Error(`Tipo de assinatura inválido: ${type}`) };
        }

        if (type === 'programada' && !['6', '10', '14'].includes(String(tier))) {
            return { error: new Error('Tier inválido. Escolha 6, 10 ou 14 refeições.') };
        }

        const canonicalPrice = this._getPrice(type, tier);
        const finalPrice = canonicalPrice ?? price_monthly;
        if (!finalPrice) return { error: new Error('Preço não definido para esta assinatura.') };

        const { data: existingActive } = await this.getActiveSubscription(type);
        if (existingActive) {
            await window.supabaseClient
                .from('subscriptions')
                .update({ status: 'cancelada', cancelled_at: new Date().toISOString() })
                .eq('id', existingActive.id)
                .eq('user_id', session.user.id);
        }

        const { data, error } = await window.supabaseClient
            .from('subscriptions')
            .insert({
                user_id: session.user.id,
                type,
                tier: tier ? String(tier) : null,
                price_monthly: finalPrice,
                status: 'ativa',
                started_at: new Date().toISOString()
            })
            .select()
            .single();

        return { data, error };
    },

    async cancelSubscription(id) {
        const session = await window.SaborAuth.getSession();
        if (!session) return { data: null, error: new Error('Não autenticado') };

        const { data, error } = await window.supabaseClient
            .from('subscriptions')
            .update({ status: 'cancelada', cancelled_at: new Date().toISOString() })
            .eq('id', id)
            .eq('user_id', session.user.id)
            .eq('status', 'ativa')
            .select()
            .single();

        if (error && error.code === 'PGRST116') {
            return { data: null, error: new Error('Assinatura não encontrada ou já foi cancelada.') };
        }

        return { data, error };
    },

    getProgrammedTierMeta(tier) {
        return getProgrammedTierMeta(tier);
    },

    async isClubMember() {
        const { data } = await this.getActiveSubscription('clube');
        return !!data;
    },

    async hasProgrammedSubscription() {
        const { data } = await this.getActiveSubscription('programada');
        return !!data;
    },

    async getUserBenefits(options = {}) {
        const { scope = 'manual', forcedProgrammedTier = null } = options;
        const { data: subs } = await this.getSubscriptions();
        const active = (subs || []).filter((subscription) => subscription.status === 'ativa');

        const isClub = active.some((subscription) => subscription.type === 'clube');
        const activeProgrammed = active.find((subscription) => subscription.type === 'programada') || null;
        const programmedTier = String(forcedProgrammedTier || activeProgrammed?.tier || '');
        const programmedMeta = getProgrammedTierMeta(programmedTier);
        const isProgrammedScope = scope === 'programada';

        const clubDiscount = !isProgrammedScope && isClub ? 0.10 : 0;
        const programmedDiscount = isProgrammedScope && programmedMeta ? programmedMeta.discountRate : 0;
        const bestDiscount = Math.max(clubDiscount, programmedDiscount);

        let discountLabel = '';
        if (bestDiscount > 0) {
            if (!isProgrammedScope && isClub) {
                discountLabel = 'Desconto Clube (10%)';
            } else if (programmedMeta) {
                discountLabel = `Programadas ${programmedMeta.name} (${Math.round(programmedMeta.discountRate * 100)}%)`;
            }
        }

        const shippingFee = isProgrammedScope
            ? (programmedMeta?.shippingFee ?? 15.0)
            : (isClub ? 9.9 : 15.0);

        return {
            isClubMember: isClub,
            hasProgrammed: isProgrammedScope ? !!(activeProgrammed || programmedMeta) : false,
            activeProgrammed: !!activeProgrammed,
            programmedTier,
            clubDiscount,
            programmedDiscount,
            bestDiscount,
            discountLabel,
            pixDiscount: isProgrammedScope ? 0 : 0.05,
            shippingFee
        };
    },

    async syncProgrammedOrders() {
        if (programmedSyncPromise) return programmedSyncPromise;

        programmedSyncPromise = (async () => {
            const result = {
                generatedCount: 0,
                pendingAddressCount: 0,
                needsAddress: false,
                errors: []
            };

            const session = await window.SaborAuth?.getSession?.();
            if (!session || !window.supabaseClient) return result;

            const { data: activeProgrammed, error: activeProgrammedError } = await this.getActiveSubscription('programada');
            if (activeProgrammedError || !activeProgrammed) return result;

            const { data: dueSchedules, error: dueSchedulesError } = await window.supabaseClient
                .from('scheduled_orders')
                .select('*')
                .eq('subscription_id', activeProgrammed.id)
                .eq('status', 'agendado')
                .lte('scheduled_for', getTodayISODate())
                .order('scheduled_for', { ascending: true });

            if (dueSchedulesError) {
                result.errors.push(dueSchedulesError.message || 'Erro ao buscar semanas programadas.');
                return result;
            }

            if (!Array.isArray(dueSchedules) || dueSchedules.length === 0) {
                return result;
            }

            let addressesResult = { data: [], error: null };
            if (window.SaborAddresses?.getAddresses) {
                addressesResult = await window.SaborAddresses.getAddresses();
            } else {
                const { data, error } = await window.supabaseClient
                    .from('addresses')
                    .select('*')
                    .eq('user_id', session.user.id)
                    .order('is_default', { ascending: false })
                    .order('created_at', { ascending: false });
                addressesResult = { data, error };
            }

            const { data: addresses, error: addressesError } = addressesResult;
            if (addressesError) {
                result.errors.push(addressesError.message || 'Erro ao buscar endereços.');
                return result;
            }

            const defaultAddress = (addresses || []).find((address) => address.is_default) || addresses?.[0] || null;
            if (!defaultAddress) {
                result.pendingAddressCount = dueSchedules.length;
                result.needsAddress = true;
                return result;
            }

            const profile = await window.SaborProfiles?.getProfile?.() || {};
            const orderAddress = buildProgrammedOrderAddress(defaultAddress, profile, session);
            if (
                !orderAddress?.fullName ||
                !orderAddress?.postalCode ||
                !orderAddress?.addressLine1 ||
                !orderAddress?.city ||
                !orderAddress?.state
            ) {
                result.pendingAddressCount = dueSchedules.length;
                result.needsAddress = true;
                return result;
            }

            if (!window.SaborOrders?.insertProgrammedOrder) {
                result.errors.push('Serviço de pedidos indisponível para gerar a semana programada.');
                return result;
            }

            for (const schedule of dueSchedules) {
                const { error: orderError } = await window.SaborOrders.insertProgrammedOrder({
                    items: schedule.items,
                    address: orderAddress,
                    cpf: profile?.cpf || null,
                    tier: activeProgrammed.tier
                });

                if (orderError) {
                    result.errors.push(orderError.message || 'Erro ao gerar o pedido programado.');
                    continue;
                }

                const { error: closeScheduleError } = await window.supabaseClient
                    .from('scheduled_orders')
                    .update({ status: 'processado' })
                    .eq('id', schedule.id)
                    .eq('subscription_id', activeProgrammed.id);

                if (closeScheduleError) {
                    result.errors.push(closeScheduleError.message || 'Erro ao concluir a semana programada atual.');
                    continue;
                }

                const { error: createNextScheduleError } = await window.supabaseClient
                    .from('scheduled_orders')
                    .insert({
                        user_id: session.user.id,
                        subscription_id: activeProgrammed.id,
                        items: Array.isArray(schedule.items) ? schedule.items : [],
                        delivery_day: schedule.delivery_day,
                        status: 'agendado',
                        scheduled_for: nextProgrammedDateFrom(schedule.scheduled_for)
                    });

                if (createNextScheduleError) {
                    result.errors.push(createNextScheduleError.message || 'Erro ao agendar a próxima semana.');
                    continue;
                }

                result.generatedCount += 1;
            }

            return result;
        })().finally(() => {
            programmedSyncPromise = null;
        });

        return programmedSyncPromise;
    },

    _getPrice(type, tier) {
        if (type === 'clube') return 34.90;
        if (type === 'programada') {
            return getProgrammedTierMeta(tier)?.referencePrice ?? null;
        }
        return null;
    }
};
