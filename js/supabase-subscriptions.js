// js/supabase-subscriptions.js — Regras de Negócio: Programadas + Clube de Vantagens
//
// Regras de negócio:
// ─ Programadas: tipo='programada', tiers 6/10/14 pratos. Preços: R$227,40 / R$359 / R$474,60
// ─ Clube: tipo='clube', R$34,90/mês. Benefício: 10% OFF + frete R$9,90
// ─ Pode ter 1 assinatura ATIVA por tipo (1 programada + 1 clube simultaneamente)
// ─ Cancelamento deve preservar o histórico (não apaga, apenas troca status)
// ─ Constraint no banco: UNIQUE(user_id, type) WHERE status = 'ativa' (índice parcial)

window.SaborSubscriptions = {

    // ─── Consultas ──────────────────────────────────────────────────────────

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

        const active = data.filter(s => s.status === 'ativa');
        if (type) {
            return { data: active.find(s => s.type === type) || null, error: null };
        }
        // Sem filtro: retorna a primeira ativa (ordem cronológica DESC)
        return { data: active[0] || null, error: null };
    },

    // ─── Assinar ───────────────────────────────────────────────────────────
    //
    // Fluxo: cancela qualquer assinatura ATIVA do mesmo tipo antes de criar a nova.
    // Desta forma garantimos que o índice parcial não seja violado.

    async subscribe(type, tier = null, price_monthly) {
        const session = await window.SaborAuth.getSession();
        if (!session) return { error: new Error('Faça login primeiro para assinar.') };

        // Validação de tipo
        if (!['clube', 'programada'].includes(type)) {
            return { error: new Error(`Tipo de assinatura inválido: ${type}`) };
        }

        // Validação de tier para programadas
        if (type === 'programada' && !['6', '10', '14'].includes(String(tier))) {
            return { error: new Error('Tier inválido. Escolha 6, 10 ou 14 refeições.') };
        }

        // Preço canônico — calculado aqui para garantir consistência
        const canonicalPrice = this._getPrice(type, tier);
        const finalPrice = canonicalPrice ?? price_monthly;

        if (!finalPrice) return { error: new Error('Preço não definido para esta assinatura.') };

        // Cancela assinatura ATIVA do mesmo tipo (se houver) antes de criar nova
        const { data: existingActive } = await this.getActiveSubscription(type);
        if (existingActive) {
            await window.supabaseClient
                .from('subscriptions')
                .update({ status: 'cancelada', cancelled_at: new Date().toISOString() })
                .eq('id', existingActive.id)
                .eq('user_id', session.user.id);
        }

        // Cria nova assinatura
        const { data, error } = await window.supabaseClient
            .from('subscriptions')
            .insert({
                user_id:       session.user.id,
                type,
                tier:          tier ? String(tier) : null,
                price_monthly: finalPrice,
                status:        'ativa',
                started_at:    new Date().toISOString()
            })
            .select()
            .single();

        return { data, error };
    },

    // ─── Cancelar ──────────────────────────────────────────────────────────
    //
    // Apenas troca o status para 'cancelada'. Não deleta — preserva histórico.

    async cancelSubscription(id) {
        const session = await window.SaborAuth.getSession();
        if (!session) return { data: null, error: new Error('Não autenticado') };

        const { data, error } = await window.supabaseClient
            .from('subscriptions')
            .update({ status: 'cancelada', cancelled_at: new Date().toISOString() })
            .eq('id', id)
            .eq('user_id', session.user.id) // SEGURANÇA: só cancela assinatura própria
            .eq('status', 'ativa')          // Só cancela se ainda estiver ativa
            .select()
            .single();

        if (error && error.code === 'PGRST116') {
            // PGRST116 = nenhuma linha encontrada (já cancelada ou não pertence ao usuário)
            return { data: null, error: new Error('Assinatura não encontrada ou já foi cancelada.') };
        }

        return { data, error };
    },

    // ─── Helpers de regra de negócio ────────────────────────────────────────

    /** Verifica se o usuário é membro ativo do Clube de Vantagens */
    async isClubMember() {
        const { data } = await this.getActiveSubscription('clube');
        return !!data;
    },

    /** Verifica se o usuário tem uma assinatura programada ativa */
    async hasProgrammedSubscription() {
        const { data } = await this.getActiveSubscription('programada');
        return !!data;
    },

    /** Retorna os benefícios do usuário com base nas assinaturas ativas */
    async getUserBenefits() {
        const { data: subs } = await this.getSubscriptions();
        const active = (subs || []).filter(s => s.status === 'ativa');

        const isClub       = active.some(s => s.type === 'clube');
        const progSub      = active.find(s => s.type === 'programada') || null;
        const progTier     = progSub?.tier || null;

        // Desconto progressivo por tier do Programadas
        const tierDiscounts = { '6': 0.10, '10': 0.15, '14': 0.20 };
        const clubDiscount  = isClub ? 0.10 : 0;
        const progDiscount  = progTier ? (tierDiscounts[String(progTier)] || 0) : 0;

        // Aplica o maior desconto (Clube OU Programadas — não acumulam entre si)
        const bestDiscount = Math.max(clubDiscount, progDiscount);
        let discountLabel  = '';
        if (bestDiscount > 0) {
            if (isClub && clubDiscount >= progDiscount) {
                discountLabel = 'Desconto Clube (10%)';
            } else if (progTier) {
                discountLabel = `Desconto Programadas Tier ${progTier} (${Math.round(progDiscount * 100)}%)`;
            }
        }

        return {
            isClubMember:     isClub,
            hasProgrammed:    !!progSub,
            programmedTier:   progTier,
            clubDiscount:     clubDiscount,
            programmedDiscount: progDiscount,
            bestDiscount:     bestDiscount,      // Desconto final aplicado no checkout
            discountLabel:    discountLabel,      // Texto para exibir na UI
            pixDiscount:      0.05,              // 5% para todos ao pagar com PIX
            shippingFee:      isClub ? 9.90 : 15.00,   // Frete especial para Clube
        };
    },

    // ─── Tabela de preços canônicos ─────────────────────────────────────────
    _getPrice(type, tier) {
        if (type === 'clube') return 34.90;
        if (type === 'programada') {
            const prices = { '6': 227.40, '10': 359.00, '14': 474.60 };
            return prices[String(tier)] ?? null;
        }
        return null;
    }
};
