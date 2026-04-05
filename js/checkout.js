document.addEventListener('DOMContentLoaded', () => {
    const orderItemsContainer = document.getElementById('checkout-items');
    const orderSubtotal = document.getElementById('checkout-subtotal');
    const orderTotal = document.getElementById('checkout-total');
    const shippingEl = document.getElementById('checkout-shipping');
    const discountRow = document.getElementById('checkout-discount-row');
    const discountLabelEl = document.getElementById('checkout-discount-label');
    const discountValueEl = document.getElementById('checkout-discount');
    const summaryNote = document.getElementById('checkout-summary-note');
    const paymentHelper = document.getElementById('checkout-payment-helper');
    const formSection = document.getElementById('checkout-form');
    const checkoutEmpty = document.getElementById('checkout-empty');
    const checkoutForm = document.getElementById('main-checkout-form');
    const feedbackEl = document.getElementById('checkout-feedback');
    const submitBtn = document.getElementById('btn-submit-order');
    const submitCaption = document.getElementById('checkout-submit-caption');
    const paymentRadios = Array.from(document.querySelectorAll('input[name="paymentMethod"]'));
    const paymentPanels = Array.from(document.querySelectorAll('[data-payment-panel]'));

    if (!orderItemsContainer || !orderSubtotal || !orderTotal || !shippingEl || !formSection || !checkoutEmpty || !checkoutForm || !submitBtn) {
        return;
    }

    const fields = {
        email: checkoutForm.querySelector('#checkout-email'),
        phone: checkoutForm.querySelector('#checkout-phone'),
        cpf: checkoutForm.querySelector('#checkout-cpf'),
        fullName: checkoutForm.querySelector('#checkout-name'),
        postalCode: checkoutForm.querySelector('#checkout-cep'),
        addressLine1: checkoutForm.querySelector('#checkout-address'),
        addressLine2: checkoutForm.querySelector('#checkout-complement'),
        city: checkoutForm.querySelector('#checkout-city'),
        state: checkoutForm.querySelector('#checkout-uf'),
        ccNumber: checkoutForm.querySelector('#cc-number'),
        ccExp: checkoutForm.querySelector('#cc-exp'),
        ccCvv: checkoutForm.querySelector('#cc-cvv')
    };

    const state = {
        benefits: getDefaultBenefits(),
        benefitsLoading: true,
        isSubmitting: false,
        isRedirecting: false
    };

    function getDefaultBenefits() {
        return {
            isClubMember: false,
            hasProgrammed: false,
            activeProgrammed: false,
            bestDiscount: 0,
            discountLabel: '',
            pixDiscount: 0.05,
            shippingFee: 15.0
        };
    }

    function getCartItems() {
        return window.CartManager?.getItems?.() || [];
    }

    function getCartSubtotal() {
        return Number(window.CartManager?.getTotal?.() || 0);
    }

    function formatCurrency(value) {
        return `R$ ${Number(value || 0).toFixed(2).replace('.', ',')}`;
    }

    function normalizeDigits(value) {
        return String(value || '').replace(/\D/g, '');
    }

    function getSelectedPaymentMethod() {
        return document.querySelector('input[name="paymentMethod"]:checked')?.value === 'pix' ? 'pix' : 'credit';
    }

    function setFeedback(type, message) {
        if (!feedbackEl) return;

        if (!message) {
            feedbackEl.textContent = '';
            feedbackEl.className = 'hidden rounded-2xl border px-4 py-3 text-sm';
            feedbackEl.removeAttribute('data-state');
            feedbackEl.setAttribute('role', 'status');
            return;
        }

        const toneClasses = {
            info: 'border-[rgba(240,235,229,0.08)] bg-[rgba(240,235,229,0.03)] text-text-secondary',
            success: 'border-status-success/25 bg-status-success/10 text-text-primary',
            warning: 'border-accent-primary/25 bg-accent-primary/10 text-text-primary',
            error: 'border-status-error/30 bg-status-error/10 text-text-primary'
        };

        feedbackEl.className = `rounded-2xl border px-4 py-3 text-sm ${toneClasses[type] || toneClasses.info}`;
        feedbackEl.textContent = message;
        feedbackEl.dataset.state = type;
        feedbackEl.setAttribute('role', type === 'error' ? 'alert' : 'status');
    }

    function setFieldError(input, message = '') {
        if (!input) return;
        input.setCustomValidity(message);
        input.classList.toggle('border-status-error', Boolean(message));
        input.setAttribute('aria-invalid', message ? 'true' : 'false');
    }

    function clearFieldErrors() {
        Object.values(fields).forEach((input) => setFieldError(input, ''));
    }

    function markInvalid(input, message, errors) {
        if (!input || !message) return;
        setFieldError(input, message);
        errors.push({ input, message });
    }

    function validateExpiry(value) {
        const match = /^(\d{2})\/(\d{2})$/.exec(String(value || '').trim());
        if (!match) return false;

        const month = Number(match[1]);
        const year = 2000 + Number(match[2]);

        if (!month || month < 1 || month > 12) return false;

        const now = new Date();
        const expiresAt = new Date(year, month, 0, 23, 59, 59, 999);
        return expiresAt >= new Date(now.getFullYear(), now.getMonth(), 1);
    }

    function collectFormData() {
        return {
            email: fields.email?.value.trim() || '',
            phone: fields.phone?.value.trim() || '',
            cpf: fields.cpf?.value.trim() || '',
            fullName: fields.fullName?.value.trim() || '',
            postalCode: fields.postalCode?.value.trim() || '',
            addressLine1: fields.addressLine1?.value.trim() || '',
            addressLine2: fields.addressLine2?.value.trim() || '',
            city: fields.city?.value.trim() || '',
            state: (fields.state?.value || '').trim().toUpperCase(),
            paymentMethod: getSelectedPaymentMethod(),
            ccNumber: fields.ccNumber?.value.trim() || '',
            ccExp: fields.ccExp?.value.trim() || '',
            ccCvv: fields.ccCvv?.value.trim() || ''
        };
    }

    function validateCheckout() {
        clearFieldErrors();

        const data = collectFormData();
        const items = getCartItems();
        const errors = [];

        if (!items.length) {
            return { ok: false, message: 'Seu carrinho ficou vazio. Adicione itens antes de finalizar o pedido.' };
        }

        if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
            markInvalid(fields.email, 'Informe um e-mail válido.', errors);
        }

        if (normalizeDigits(data.phone).length < 10 || normalizeDigits(data.phone).length > 11) {
            markInvalid(fields.phone, 'Informe um telefone com DDD válido.', errors);
        }

        if (!window.SaborValidators?.isValidCPF?.(data.cpf)) {
            markInvalid(fields.cpf, 'Informe um CPF válido.', errors);
        }

        if (data.fullName.split(/\s+/).filter(Boolean).length < 2) {
            markInvalid(fields.fullName, 'Informe nome e sobrenome.', errors);
        }

        if (normalizeDigits(data.postalCode).length !== 8) {
            markInvalid(fields.postalCode, 'Informe um CEP válido com 8 dígitos.', errors);
        }

        if (data.addressLine1.length < 6) {
            markInvalid(fields.addressLine1, 'Informe rua e número para a entrega.', errors);
        }

        if (data.city.length < 2) {
            markInvalid(fields.city, 'Informe a cidade de entrega.', errors);
        }

        if (!/^[A-Z]{2}$/.test(data.state)) {
            markInvalid(fields.state, 'Informe a sigla do estado com 2 letras.', errors);
        }

        if (data.paymentMethod === 'credit') {
            if (normalizeDigits(data.ccNumber).length < 13) {
                markInvalid(fields.ccNumber, 'Informe um número de cartão demonstrativo válido.', errors);
            }

            if (!validateExpiry(data.ccExp)) {
                markInvalid(fields.ccExp, 'Informe uma validade no formato MM/AA e ainda vigente.', errors);
            }

            if (![3, 4].includes(normalizeDigits(data.ccCvv).length)) {
                markInvalid(fields.ccCvv, 'Informe um CVV demonstrativo de 3 ou 4 dígitos.', errors);
            }
        }

        if (errors.length) {
            const firstError = errors[0];
            firstError.input?.focus();
            firstError.input?.reportValidity?.();
            return { ok: false, message: firstError.message };
        }

        if (fields.state) fields.state.value = data.state;

        return { ok: true, data };
    }

    function calculateTotals(subtotal) {
        const benefits = state.benefits || getDefaultBenefits();
        const shipping = Number(benefits.shippingFee || 0);
        const paymentMethod = getSelectedPaymentMethod();
        const subscriptionDiscount = subtotal * Number(benefits.bestDiscount || 0);
        const pixDiscount = paymentMethod === 'pix' ? subtotal * Number(benefits.pixDiscount || 0.05) : 0;
        const totalDiscount = subscriptionDiscount + pixDiscount;
        const total = Math.max(subtotal + shipping - totalDiscount, 0);
        const labels = [];

        if (subscriptionDiscount > 0 && benefits.discountLabel) {
            labels.push(benefits.discountLabel);
        }
        if (pixDiscount > 0) {
            labels.push('PIX (5% OFF)');
        }

        return {
            shipping,
            subscriptionDiscount,
            pixDiscount,
            totalDiscount,
            discountLabel: labels.join(' + '),
            total
        };
    }

    function renderSummaryNote(totals) {
        if (!summaryNote) return;

        if (state.benefitsLoading) {
            summaryNote.textContent = 'Conferindo frete e vantagens disponíveis para esta finalização demonstrativa.';
            return;
        }

        const paymentCopy = getSelectedPaymentMethod() === 'pix'
            ? 'Pagamento PIX simulado com confirmação imediata.'
            : 'Autorização de cartão simulada internamente.';

        if (state.benefits.activeProgrammed && !state.benefits.isClubMember) {
            summaryNote.textContent = `Sua assinatura Programadas vale para a semana salva no perfil. Este checkout manual segue os valores avulsos. ${paymentCopy}`;
            return;
        }

        if (totals.totalDiscount > 0) {
            const label = totals.discountLabel ? `${totals.discountLabel}. ` : '';
            summaryNote.textContent = `${label}Frete ${formatCurrency(totals.shipping)}. ${paymentCopy}`;
            return;
        }

        summaryNote.textContent = `Frete ${formatCurrency(totals.shipping)}. ${paymentCopy}`;
    }

    function renderItems() {
        const items = getCartItems();

        if (!items.length) {
            orderItemsContainer.innerHTML = '';
            formSection.classList.add('hidden');
            checkoutEmpty.classList.remove('hidden');
            checkoutEmpty.classList.add('flex');
            return false;
        }

        formSection.classList.remove('hidden');
        checkoutEmpty.classList.add('hidden');
        checkoutEmpty.classList.remove('flex');

        orderItemsContainer.innerHTML = items.map((item) => `
            <div class="flex items-center gap-4 py-3">
                <div class="relative w-16 h-16 rounded-xl bg-surface-dark shrink-0 overflow-hidden">
                    <img src="${item.image || ''}" alt="${item.name}" class="w-full h-full object-cover" onerror="this.style.display='none'">
                    <span class="absolute -top-2 -right-2 bg-text-primary text-surface-page text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">${item.qty}</span>
                </div>
                <div class="flex-grow min-w-0">
                    <p class="font-bold text-sm text-text-primary line-clamp-1">${item.name}</p>
                    <p class="text-xs text-text-muted mt-0.5">${item.category || ''}</p>
                </div>
                <div class="text-right shrink-0">
                    <p class="font-bold text-sm whitespace-nowrap">${formatCurrency(item.price * item.qty)}</p>
                </div>
            </div>
        `).join('');

        return true;
    }

    function syncPaymentPanels() {
        const paymentMethod = getSelectedPaymentMethod();
        const isCredit = paymentMethod === 'credit';

        paymentPanels.forEach((panel) => {
            panel.classList.toggle('hidden', panel.dataset.paymentPanel !== paymentMethod);
        });

        if (fields.ccNumber) fields.ccNumber.disabled = !isCredit;
        if (fields.ccExp) fields.ccExp.disabled = !isCredit;
        if (fields.ccCvv) fields.ccCvv.disabled = !isCredit;
        if (fields.ccNumber) fields.ccNumber.required = isCredit;
        if (fields.ccExp) fields.ccExp.required = isCredit;
        if (fields.ccCvv) fields.ccCvv.required = isCredit;

        if (paymentHelper) {
            paymentHelper.textContent = isCredit
                ? 'O cartão é tratado apenas como uma simulação interna de autorização para este ambiente demonstrativo.'
                : 'O PIX desta tela é apenas uma confirmação simulada para fins internos e de apresentação.';
        }
    }

    function syncSubmitState() {
        const hasItems = getCartItems().length > 0;
        const paymentMethod = getSelectedPaymentMethod();
        const isDisabled = !hasItems || state.benefitsLoading || state.isSubmitting;

        submitBtn.disabled = isDisabled;
        submitBtn.classList.toggle('opacity-70', isDisabled);
        submitBtn.classList.toggle('cursor-not-allowed', isDisabled);

        if (state.isSubmitting) {
            const actionLabel = paymentMethod === 'pix'
                ? 'Simulando pagamento via PIX...'
                : 'Simulando autorização do cartão...';

            submitBtn.innerHTML = `<svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>${actionLabel}`;
        } else if (state.benefitsLoading) {
            submitBtn.textContent = 'Calculando resumo do pedido...';
        } else {
            submitBtn.textContent = paymentMethod === 'pix'
                ? 'Finalizar pedido demonstrativo via PIX'
                : 'Finalizar pedido demonstrativo';
        }

        if (submitCaption) {
            if (state.benefitsLoading) {
                submitCaption.textContent = 'Aguarde: estamos conferindo frete, descontos e condições desta finalização demonstrativa.';
            } else if (paymentMethod === 'pix') {
                submitCaption.textContent = 'O fluxo abaixo simula um pagamento via PIX com confirmação imediata. Nenhuma cobrança real será feita.';
            } else {
                submitCaption.textContent = 'Os dados do cartão são usados apenas para simular a autorização neste ambiente interno, sem gateway real.';
            }
        }
    }

    function updateTotals() {
        const subtotal = getCartSubtotal();
        const totals = calculateTotals(subtotal);

        orderSubtotal.textContent = formatCurrency(subtotal);

        if (state.benefitsLoading) {
            shippingEl.textContent = 'Calculando...';
            orderTotal.textContent = 'Calculando...';
            if (discountRow) {
                discountRow.classList.add('hidden');
                discountRow.classList.remove('flex');
            }
            renderSummaryNote(totals);
            syncSubmitState();
            return;
        }

        shippingEl.textContent = formatCurrency(totals.shipping);
        orderTotal.textContent = formatCurrency(totals.total);

        if (discountRow && discountLabelEl && discountValueEl) {
            if (totals.totalDiscount > 0) {
                discountLabelEl.textContent = totals.discountLabel
                    ? `Desconto (${totals.discountLabel})`
                    : 'Desconto';
                discountValueEl.textContent = `-${formatCurrency(totals.totalDiscount)}`;
                discountRow.classList.remove('hidden');
                discountRow.classList.add('flex');
            } else {
                discountRow.classList.add('hidden');
                discountRow.classList.remove('flex');
            }
        }

        renderSummaryNote(totals);
        syncSubmitState();
    }

    function buildOrderAddress(data) {
        return {
            fullName: data.fullName,
            postalCode: data.postalCode,
            addressLine1: data.addressLine1,
            addressLine2: data.addressLine2 || null,
            city: data.city,
            state: data.state,
            email: data.email,
            phone: data.phone
        };
    }

    async function prefillUserData() {
        try {
            const [userResult, profileResult] = await Promise.allSettled([
                window.SaborAuth?.getUser?.(),
                window.SaborProfiles?.getProfile?.()
            ]);

            const user = userResult.status === 'fulfilled' ? userResult.value : null;
            const profile = profileResult.status === 'fulfilled' ? profileResult.value : null;

            const metadata = user?.user_metadata || {};
            const profileName = profile?.full_name || metadata.full_name || metadata.name || '';
            const profilePhone = profile?.phone || user?.phone || metadata.phone || '';
            const profileCpf = profile?.cpf || '';

            if (fields.email && !fields.email.value && user?.email) fields.email.value = user.email;
            if (fields.fullName && !fields.fullName.value && profileName) fields.fullName.value = profileName;
            if (fields.phone && !fields.phone.value && profilePhone) fields.phone.value = profilePhone;
            if (fields.cpf && !fields.cpf.value && profileCpf) fields.cpf.value = profileCpf;
        } catch (error) {
            console.error('[Checkout] Falha ao preencher dados iniciais:', error);
        }
    }

    async function loadBenefits() {
        state.benefitsLoading = true;
        updateTotals();

        try {
            if (window.SaborSubscriptions?.syncProgrammedOrders) {
                await window.SaborSubscriptions.syncProgrammedOrders();
            }

            if (window.SaborSubscriptions?.getUserBenefits) {
                state.benefits = await window.SaborSubscriptions.getUserBenefits({ scope: 'manual' });
            } else {
                state.benefits = getDefaultBenefits();
            }
        } catch (error) {
            console.error('[Checkout] Falha ao carregar benefícios:', error);
            state.benefits = getDefaultBenefits();
            setFeedback('warning', 'Não foi possível carregar benefícios personalizados agora. A finalização seguirá com os valores padrão.');
        } finally {
            state.benefitsLoading = false;
            updateTotals();
        }
    }

    function renderCheckout() {
        const hasItems = renderItems();
        if (!hasItems) {
            syncSubmitState();
            return;
        }

        syncPaymentPanels();
        updateTotals();
    }

    function handleCartUpdated() {
        if (state.isRedirecting) return;
        renderCheckout();

        if (!getCartItems().length) {
            setFeedback('warning', 'Seu carrinho ficou vazio. Adicione itens para concluir esta finalização demonstrativa.');
        }
    }

    paymentRadios.forEach((radio) => {
        radio.addEventListener('change', () => {
            syncPaymentPanels();
            updateTotals();
        });
    });

    checkoutForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        if (state.isSubmitting) return;

        if (state.benefitsLoading) {
            setFeedback('info', 'Aguarde alguns instantes: estamos terminando de calcular frete e vantagens do pedido.');
            return;
        }

        const validation = validateCheckout();
        if (!validation.ok) {
            setFeedback('error', validation.message);
            return;
        }

        const items = getCartItems();
        const orderData = {
            items: items.map((item) => ({ id: item.id, qty: item.qty })),
            paymentMethod: validation.data.paymentMethod,
            cpf: validation.data.cpf,
            address: buildOrderAddress(validation.data)
        };

        if (!window.SaborOrders?.insertOrder) {
            setFeedback('error', 'A finalização está indisponível no momento. Tente novamente em instantes.');
            return;
        }

        state.isSubmitting = true;
        checkoutForm.setAttribute('aria-busy', 'true');
        syncSubmitState();

        setFeedback(
            'info',
            validation.data.paymentMethod === 'pix'
                ? 'Simulando confirmação via PIX e registrando seu pedido...'
                : 'Simulando autorização do cartão e registrando seu pedido...'
        );

        try {
            const { data, error } = await window.SaborOrders.insertOrder(orderData);

            if (error) {
                if (error.message === 'Usuário não autenticado.' || error.message === 'Usuario nao autenticado.') {
                    window.location.href = `./login.html?redirect=${encodeURIComponent('./checkout.html')}`;
                    return;
                }

                throw error;
            }

            state.isRedirecting = true;
            setFeedback(
                'success',
                validation.data.paymentMethod === 'pix'
                    ? 'Pedido demonstrativo registrado com PIX simulado. Redirecionando...'
                    : 'Pedido demonstrativo registrado com autorização simulada do cartão. Redirecionando...'
            );

            window.setTimeout(() => {
                window.CartManager?.clear?.();
                window.location.href = `./index.html?success=true&order=${encodeURIComponent(data?.id || 'demo')}`;
            }, 900);
        } catch (error) {
            console.error('[Checkout] Erro ao finalizar pedido:', error);
            state.isSubmitting = false;
            state.isRedirecting = false;
            checkoutForm.setAttribute('aria-busy', 'false');
            syncSubmitState();
            setFeedback('error', `Não foi possível finalizar o pedido demonstrativo: ${error.message || 'tente novamente.'}`);
        }
    });

    document.addEventListener('cart:updated', handleCartUpdated);

    syncPaymentPanels();
    renderCheckout();
    prefillUserData();

    if (getCartItems().length) {
        loadBenefits();
    } else {
        state.benefitsLoading = false;
        syncSubmitState();
    }
});
