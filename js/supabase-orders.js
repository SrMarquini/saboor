// js/supabase-orders.js
// API de pedidos do Sabôor

window.SaborOrders = (() => {
    const client = () => window.supabaseClient;

    return {
        async insertOrder(orderData) {
            if (!client()) return { error: { message: 'Supabase não disponível.' } };

            const session = await window.SaborAuth.getSession();
            if (!session) return { error: { message: 'Usuário não autenticado.' } };

            // FASE 1: Revalidar itens diretamente no banco para evitar spoofing no localStorage
            const itemIds = orderData.items.map(i => i.id);
            const { data: dbProducts, error: dbErr } = await client()
                .from('products')
                .select('id, name, price, image, category')
                .in('id', itemIds);

            if (dbErr || !dbProducts) return { error: { message: 'Erro ao validar produtos na base de dados.' } };

            let subtotal = 0;
            const realItems = [];

            try {
                orderData.items.forEach(cartItem => {
                    const dbProd = dbProducts.find(p => p.id === cartItem.id);
                    if (!dbProd) throw new Error(`Produto não encontrado: ${cartItem.id}`);
                    const price = Number(dbProd.price) || 0;
                    subtotal += price * cartItem.qty;
                    realItems.push({
                        id: dbProd.id,
                        name: dbProd.name,
                        price: price, // Preço AUTÊNTICO recém-puxado
                        qty: cartItem.qty,
                        image: dbProd.image,
                        category: dbProd.category
                    });
                });
            } catch (err) {
                return { error: { message: err.message } };
            }

            const paymentMethod = orderData.paymentMethod || 'cartao';

            // Busca benefícios reais do usuário (Clube / Programadas)
            let benefits = { isClubMember: false, hasProgrammed: false, bestDiscount: 0, pixDiscount: 0.05, shippingFee: 15.00 };
            if (window.SaborSubscriptions) {
                try {
                    benefits = await window.SaborSubscriptions.getUserBenefits();
                } catch(e) { /* mantém defaults */ }
            }

            const shipping    = benefits.shippingFee;
            const subDiscount = subtotal * (benefits.bestDiscount || 0);              // Clube OU Programadas
            const pixDiscount = paymentMethod === 'pix' ? subtotal * (benefits.pixDiscount || 0.05) : 0;
            const discount    = subDiscount + pixDiscount;
            const total       = subtotal + shipping - discount;

            // order_type: programada > clube > avulso (prioridade de contexto)
            let orderType = 'avulso';
            if (benefits.hasProgrammed)  orderType = 'programada';
            else if (benefits.isClubMember) orderType = 'clube';

            const payload = {
                user_id:        session.user.id,
                items:          realItems,
                subtotal:       Number(subtotal.toFixed(2)),
                shipping:       Number(shipping.toFixed(2)),
                discount:       Number(discount.toFixed(2)),
                total:          Number(total.toFixed(2)),
                payment_method: paymentMethod,
                status:         'recebido',
                address:        orderData.address || null,
                cpf:            orderData.cpf || null,
                payment_status: 'pago_simulado',
                order_type:     orderType
            };

            const { data, error } = await client()
                .from('orders')
                .insert(payload)
                .select()
                .single();

            return { data, error };
        },

        /** Busca pedidos do usuário logado, do mais novo para o mais antigo. */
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
