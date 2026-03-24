// js/checkout.js

document.addEventListener('DOMContentLoaded', () => {
    const orderItemsContainer = document.getElementById('checkout-items');
    const orderSubtotal = document.getElementById('checkout-subtotal');
    const orderTotal = document.getElementById('checkout-total');

    // Forms
    const formSection = document.getElementById('checkout-form');
    const checkoutEmpty = document.getElementById('checkout-empty');

    function renderCheckoutSummary() {
        const items = CartManager.getItems();

        if (items.length === 0) {
            formSection.classList.add('hidden');
            checkoutEmpty.classList.remove('hidden');
            checkoutEmpty.classList.add('flex');
            return;
        }

        formSection.classList.remove('hidden');
        checkoutEmpty.classList.add('hidden');
        checkoutEmpty.classList.remove('flex');

        const subtotal = CartManager.getTotal();
        let shipping = 15.00; // Mock fixed shipping
        let total = subtotal + shipping;

        if (orderSubtotal) orderSubtotal.textContent = `R$ ${subtotal.toFixed(2).replace('.', ',')}`;
        // Shipping is hardcoded in HTML for now, can be dynamic
        if (orderTotal) orderTotal.textContent = `R$ ${total.toFixed(2).replace('.', ',')}`;

        if (orderItemsContainer) {
            orderItemsContainer.innerHTML = items.map(item => `
                <div class="flex items-center gap-4 py-3">
                    <div class="relative w-16 h-16 rounded-xl bg-surface-dark shrink-0" style="background: ${item.image}">
                        <span class="absolute -top-2 -right-2 bg-text-primary text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">${item.qty}</span>
                    </div>
                    <div class="flex-grow">
                        <p class="font-bold text-sm text-text-primary line-clamp-1">${item.name}</p>
                        <p class="text-xs text-text-muted mt-0.5">${item.category || 'Categoria não informada'}</p>
                    </div>
                    <div class="text-right">
                        <p class="font-bold text-sm whitespace-nowrap">R$ ${(item.price * item.qty).toFixed(2).replace('.', ',')}</p>
                    </div>
                </div>
            `).join('');
        }
    }

    renderCheckoutSummary();

    // Mock Submit with Validations
    document.querySelectorAll('form').forEach(form => {
        form.addEventListener('submit', (e) => {
            e.preventDefault();

            // Validate CPF
            const cpfInput = form.querySelector('input[name="cpf"], #cpf');
            if (cpfInput && window.SaborValidators && !window.SaborValidators.isValidCPF(cpfInput.value)) {
                if (window.AppLog) window.AppLog.warn('Tentativa de checkout com CPF invalido.');
                cpfInput.classList.add('border-status-error');
                cpfInput.focus();
                alert('Por favor, informe um CPF válido.');
                return;
            }
            if (cpfInput) cpfInput.classList.remove('border-status-error');

            const btn = e.target.querySelector('button[type="submit"]');
            const originalText = btn.innerHTML;

            btn.innerHTML = `
                <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processando...
            `;
            btn.disabled = true;

            setTimeout(() => {
                CartManager.clear(); // Limpa estado em memória e localStorage e dispara evento.
                window.location.href = './index.html?success=true'; // simple redirect
            }, 2000);
        });
    });
});

