// js/checkout.js

document.addEventListener('DOMContentLoaded', () => {
    const orderItemsContainer = document.getElementById('checkout-items');
    const orderSubtotal       = document.getElementById('checkout-subtotal');
    const orderTotal          = document.getElementById('checkout-total');
    const shippingEl          = document.getElementById('checkout-shipping');
    const formSection         = document.getElementById('checkout-form');
    const checkoutEmpty       = document.getElementById('checkout-empty');

    // ── 1. Render items ──────────────────────────────────────────────────────
    function renderItems() {
        const items = CartManager.getItems();

        if (items.length === 0) {
            formSection?.classList.add('hidden');
            checkoutEmpty?.classList.remove('hidden');
            checkoutEmpty?.classList.add('flex');
            return false;
        }

        formSection?.classList.remove('hidden');
        checkoutEmpty?.classList.add('hidden');
        checkoutEmpty?.classList.remove('flex');

        if (orderItemsContainer) {
            orderItemsContainer.innerHTML = items.map(item => `
                <div class="flex items-center gap-4 py-3">
                    <div class="relative w-16 h-16 rounded-xl bg-surface-dark shrink-0 overflow-hidden">
                        <img src="${item.image || ''}" alt="${item.name}" class="w-full h-full object-cover" onerror="this.style.display='none'">
                        <span class="absolute -top-2 -right-2 bg-text-primary text-surface-page text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">${item.qty}</span>
                    </div>
                    <div class="flex-grow">
                        <p class="font-bold text-sm text-text-primary line-clamp-1">${item.name}</p>
                        <p class="text-xs text-text-muted mt-0.5">${item.category || ''}</p>
                    </div>
                    <div class="text-right">
                        <p class="font-bold text-sm whitespace-nowrap">R$ ${(item.price * item.qty).toFixed(2).replace('.', ',')}</p>
                    </div>
                </div>
            `).join('');
        }
        return true;
    }

    const hasItems = renderItems();
    if (!hasItems) return;

    // ── 2. Estado de benefícios — mostra "calculando" até resolver ───────────
    let userBenefits = null; // null = ainda carregando

    // Exibe "Calculando benefícios..." enquanto espera
    if (orderTotal) orderTotal.innerHTML = `<span class="text-text-muted text-sm animate-pulse">Calculando...</span>`;

    function loadBenefits() {
        if (window.SaborSubscriptions) {
            window.SaborSubscriptions.getUserBenefits()
                .then(b => { userBenefits = b; updateTotals(); })
                .catch(() => { userBenefits = _defaultBenefits(); updateTotals(); });
        } else {
            // Aguarda até o script estar disponível (máx 3s)
            let tries = 0;
            const wait = setInterval(() => {
                tries++;
                if (window.SaborSubscriptions) {
                    clearInterval(wait);
                    window.SaborSubscriptions.getUserBenefits()
                        .then(b => { userBenefits = b; updateTotals(); })
                        .catch(() => { userBenefits = _defaultBenefits(); updateTotals(); });
                } else if (tries >= 30) {
                    clearInterval(wait);
                    userBenefits = _defaultBenefits();
                    updateTotals();
                }
            }, 100);
        }
    }

    function _defaultBenefits() {
        return { isClubMember: false, hasProgrammed: false, bestDiscount: 0,
                 discountLabel: '', pixDiscount: 0.05, shippingFee: 15.00 };
    }

    loadBenefits();

    // ── 3. Cálculo e renderização de totais ──────────────────────────────────
    function calculateTotal(subtotal) {
        const b          = userBenefits || _defaultBenefits();
        const shipping   = b.shippingFee;
        const isPix      = document.querySelector('input[name="paymentMethod"]:checked')?.value === 'pix';

        // Desconto de assinatura: melhor entre Clube e Programadas (não acumulam)
        const subDiscount   = b.bestDiscount || 0;
        const pixDiscount   = isPix ? subtotal * (b.pixDiscount || 0.05) : 0;
        const subAmount     = subtotal * subDiscount;

        // Labels
        let labels = [];
        if (subDiscount > 0 && b.discountLabel) labels.push(b.discountLabel);
        if (isPix) labels.push('PIX 5%');
        const discountLabel = labels.length ? labels.join(' + ') : '';

        const totalDiscount = subAmount + pixDiscount;
        const total         = subtotal + shipping - totalDiscount;

        return { shipping, subAmount, pixDiscount, totalDiscount, discountLabel, total };
    }

    function updateTotals() {
        const subtotal = CartManager.getTotal();
        const { shipping, totalDiscount, discountLabel, total } = calculateTotal(subtotal);

        if (orderSubtotal) orderSubtotal.textContent = `R$ ${subtotal.toFixed(2).replace('.', ',')}`;
        if (shippingEl)    shippingEl.textContent    = `R$ ${shipping.toFixed(2).replace('.', ',')}`;
        if (orderTotal)    orderTotal.textContent    = `R$ ${total.toFixed(2).replace('.', ',')}`;

        // Exibe / remove linha de desconto
        let discountRow = document.getElementById('checkout-discount-row');
        if (totalDiscount > 0) {
            if (!discountRow) {
                const parent = orderSubtotal?.closest('.space-y-3') || orderSubtotal?.parentElement;
                if (parent) {
                    discountRow = document.createElement('div');
                    discountRow.id = 'checkout-discount-row';
                    discountRow.className = 'flex justify-between text-status-success font-medium';
                    discountRow.innerHTML = `<span id="checkout-discount-label"></span><span id="checkout-discount"></span>`;
                    // Insere antes da linha de total
                    const totalRow = orderTotal?.parentElement;
                    parent.insertBefore(discountRow, totalRow || null);
                }
            }
            const labelEl = document.getElementById('checkout-discount-label');
            const valEl   = document.getElementById('checkout-discount');
            if (labelEl) labelEl.textContent = discountLabel ? `Desconto (${discountLabel})` : 'Desconto';
            if (valEl)   valEl.textContent   = `-R$ ${totalDiscount.toFixed(2).replace('.', ',')}`;
        } else if (discountRow) {
            discountRow.remove();
        }
    }

    // Recalcula ao mudar método de pagamento
    document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
        radio.addEventListener('change', updateTotals);
    });

    // ── 4. Submit ────────────────────────────────────────────────────────────
    document.querySelectorAll('form').forEach(form => {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const cpfInput = form.querySelector('input[name="cpf"], #cpf');
            let cpfValue = null;
            if (cpfInput) {
                if (window.SaborValidators && !window.SaborValidators.isValidCPF(cpfInput.value)) {
                    cpfInput.classList.add('border-status-error');
                    cpfInput.focus();
                    alert('Por favor, informe um CPF válido.');
                    return;
                }
                cpfInput.classList.remove('border-status-error');
                cpfValue = cpfInput.value;
            } else if (window.SaborProfiles) {
                const profile = await window.SaborProfiles.getProfile();
                if (profile?.cpf) cpfValue = profile.cpf;
            }

            const btn = e.target.querySelector('button[type="submit"]');
            const originalHTML = btn?.innerHTML;
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = `<svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>Processando...`;
            }

            const orderData = {
                items: CartManager.getItems().map(i => ({ id: i.id, qty: i.qty })),
                paymentMethod: document.querySelector('input[name="paymentMethod"]:checked')?.value || 'cartao',
                cpf: cpfValue,
                address: {
                    fullName:     form.querySelector('input[name="fullName"]')?.value?.trim(),
                    postalCode:   form.querySelector('input[name="postalCode"]')?.value?.trim(),
                    addressLine1: form.querySelector('input[name="addressLine1"]')?.value?.trim(),
                    addressLine2: form.querySelector('input[name="addressLine2"]')?.value?.trim(),
                    city:         form.querySelector('input[name="city"]')?.value?.trim()
                }
            };

            if (window.SaborOrders) {
                const { error } = await window.SaborOrders.insertOrder(orderData);
                if (error) {
                    if (error.message === 'Usuário não autenticado.') {
                        window.location.href = './login.html?redirect=' + encodeURIComponent('./checkout.html');
                        return;
                    }
                    console.error('[Checkout] Erro ao salvar pedido:', error.message);
                    alert('Falha ao processar o pedido: ' + error.message);
                    if (btn) { btn.disabled = false; btn.innerHTML = originalHTML; }
                    return;
                }
            }

            CartManager.clear();
            window.location.href = './index.html?success=true';
        });
    });
});
