window.SaborOrders = (() => {
    const client = () => window.supabaseClient;

    const DEFAULT_MANUAL_BENEFITS = Object.freeze({
        isClubMember: false,
        hasProgrammed: false,
        activeProgrammed: false,
        bestDiscount: 0,
        discountLabel: '',
        pixDiscount: 0.05,
        shippingFee: 15.0
    });

    const DEFAULT_PROGRAMMED_BENEFITS = Object.freeze({
        isClubMember: false,
        hasProgrammed: true,
        activeProgrammed: true,
        bestDiscount: 0,
        discountLabel: '',
        pixDiscount: 0,
        shippingFee: 15.0
    });

    function cloneBenefits(base, overrides = {}) {
        return { ...base, ...overrides };
    }

    function normalizeAddress(address) {
        if (!address || typeof address !== 'object') return null;

        const normalized = {
            fullName: address.fullName || address.full_name || null,
            postalCode: address.postalCode || address.postal_code || address.zipCode || address.cep || null,
            addressLine1: address.addressLine1 || address.street || null,
            addressLine2: address.addressLine2 || address.number || address.complement || null,
            city: address.city || null,
            state: String(address.state || '').trim().toUpperCase() || null,
            email: address.email || null,
            phone: address.phone || null
        };

        return Object.values(normalized).some(Boolean) ? normalized : null;
    }

    function normalizeItems(items) {
        if (!Array.isArray(items)) return [];

        return items
            .map((item) => ({
                id: item?.id,
                qty: Number.parseInt(item?.qty, 10)
            }))
            .filter((item) => item.id && Number.isFinite(item.qty) && item.qty > 0);
    }

    async function hydrateItems(normalizedItems) {
        const itemIds = [...new Set(normalizedItems.map((item) => item.id))];
        const { data: dbProducts, error } = await client()
            .from('products')
            .select('id, name, price, image, category')
            .in('id', itemIds);

        if (error || !dbProducts) {
            return { realItems: [], subtotal: 0, error: new Error('Erro ao validar produtos na base de dados.') };
        }

        let subtotal = 0;
        const realItems = [];

        try {
            normalizedItems.forEach((selectedItem) => {
                const dbProd = dbProducts.find((product) => product.id === selectedItem.id);
                if (!dbProd) throw new Error(`Produto não encontrado: ${selectedItem.id}`);

                const price = Number(dbProd.price) || 0;
                subtotal += price * selectedItem.qty;
                realItems.push({
                    id: dbProd.id,
                    name: dbProd.name,
                    price,
                    qty: selectedItem.qty,
                    image: dbProd.image,
                    category: dbProd.category
                });
            });
        } catch (hydrationError) {
            return { realItems: [], subtotal: 0, error: hydrationError };
        }

        if (!realItems.length || subtotal <= 0) {
            return { realItems: [], subtotal: 0, error: new Error('Não foi possível montar um pedido válido com os itens selecionados.') };
        }

        return { realItems, subtotal, error: null };
    }

    function calculateTotals(subtotal, benefits, paymentMethod = 'credit', allowPixDiscount = true) {
        const shipping = Number(benefits?.shippingFee || 0);
        const subscriptionDiscount = subtotal * Number(benefits?.bestDiscount || 0);
        const pixDiscount = allowPixDiscount && paymentMethod === 'pix'
            ? subtotal * Number(benefits?.pixDiscount || 0.05)
            : 0;
        const discount = subscriptionDiscount + pixDiscount;
        const total = Math.max(subtotal + shipping - discount, 0);

        return {
            shipping,
            discount,
            total
        };
    }

    async function insertPreparedOrder({
        session,
        normalizedItems,
        address,
        cpf = null,
        paymentMethod = 'credit',
        paymentStatus = 'pago_simulado',
        orderType = 'avulso',
        benefits = DEFAULT_MANUAL_BENEFITS,
        allowPixDiscount = true
    }) {
        const normalizedAddress = normalizeAddress(address);
        if (
            !normalizedAddress?.fullName ||
            !normalizedAddress?.postalCode ||
            !normalizedAddress?.addressLine1 ||
            !normalizedAddress?.city ||
            !normalizedAddress?.state
        ) {
            return { data: null, error: { message: 'Dados essenciais de entrega não foram informados corretamente.' } };
        }

        const { realItems, subtotal, error: hydrationError } = await hydrateItems(normalizedItems);
        if (hydrationError) {
            return { data: null, error: { message: hydrationError.message } };
        }

        const totals = calculateTotals(subtotal, benefits, paymentMethod, allowPixDiscount);
        const payload = {
            user_id: session.user.id,
            items: realItems,
            subtotal: Number(subtotal.toFixed(2)),
            shipping: Number(totals.shipping.toFixed(2)),
            discount: Number(totals.discount.toFixed(2)),
            total: Number(totals.total.toFixed(2)),
            payment_method: paymentMethod,
            status: 'recebido',
            address: normalizedAddress,
            cpf,
            payment_status: paymentStatus,
            order_type: orderType
        };

        const { data, error } = await client()
            .from('orders')
            .insert(payload)
            .select()
            .single();

        return { data, error };
    }

    return {
        async insertOrder(orderData) {
            if (!client()) return { error: { message: 'Supabase não disponível.' } };

            const session = await window.SaborAuth.getSession();
            if (!session) return { error: { message: 'Usuário não autenticado.' } };

            const normalizedItems = normalizeItems(orderData?.items);
            if (!normalizedItems.length) {
                return { error: { message: 'Carrinho vazio ou inválido.' } };
            }

            let benefits = cloneBenefits(DEFAULT_MANUAL_BENEFITS);
            if (window.SaborSubscriptions?.getUserBenefits) {
                try {
                    benefits = await window.SaborSubscriptions.getUserBenefits({ scope: 'manual' });
                } catch (_error) {
                    benefits = cloneBenefits(DEFAULT_MANUAL_BENEFITS);
                }
            }

            const paymentMethod = orderData?.paymentMethod === 'pix' ? 'pix' : 'credit';
            const orderType = benefits.isClubMember ? 'clube' : 'avulso';

            return insertPreparedOrder({
                session,
                normalizedItems,
                address: orderData?.address,
                cpf: orderData?.cpf || null,
                paymentMethod,
                paymentStatus: 'pago_simulado',
                orderType,
                benefits,
                allowPixDiscount: true
            });
        },

        async insertProgrammedOrder(orderData) {
            if (!client()) return { error: { message: 'Supabase não disponível.' } };

            const session = await window.SaborAuth.getSession();
            if (!session) return { error: { message: 'Usuário não autenticado.' } };

            const normalizedItems = normalizeItems(orderData?.items);
            if (!normalizedItems.length) {
                return { error: { message: 'A semana programada está vazia ou inválida.' } };
            }

            let benefits = cloneBenefits(DEFAULT_PROGRAMMED_BENEFITS);
            if (window.SaborSubscriptions?.getUserBenefits) {
                try {
                    benefits = await window.SaborSubscriptions.getUserBenefits({
                        scope: 'programada',
                        forcedProgrammedTier: orderData?.tier || null
                    });
                } catch (_error) {
                    benefits = cloneBenefits(DEFAULT_PROGRAMMED_BENEFITS);
                }
            }

            return insertPreparedOrder({
                session,
                normalizedItems,
                address: orderData?.address,
                cpf: orderData?.cpf || null,
                paymentMethod: 'credit',
                paymentStatus: 'pago_simulado',
                orderType: 'programada',
                benefits,
                allowPixDiscount: false
            });
        },

        async fetchUserOrders() {
            if (!client()) return { data: [], error: null };

            const session = await window.SaborAuth.getSession();
            if (!session) return { data: [], error: { message: 'Usuário não autenticado.' } };

            const { data, error } = await client()
                .from('orders')
                .select('*')
                .eq('user_id', session.user.id)
                .order('created_at', { ascending: false });

            return { data: data || [], error };
        }
    };
})();
