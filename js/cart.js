// js/cart.js — Reescrito para performance máxima
// Técnicas: event delegation, granular DOM update, render inicial vs update incremental

document.addEventListener('DOMContentLoaded', () => {
    const cartItemsContainer = document.getElementById('cart-page-items');
    const orderSubtotal      = document.getElementById('order-subtotal');
    const orderTotal         = document.getElementById('order-total');
    const emptyState         = document.getElementById('cart-empty-state');
    const cartContent        = document.getElementById('cart-content');

    // ─── Helpers ───────────────────────────────────────────────
    const fmt = (val) => `R$ ${Number(val).toFixed(2).replace('.', ',')}`;

    function updateSummary() {
        const subtotal = CartManager.getTotal();
        if (orderSubtotal) orderSubtotal.textContent = fmt(subtotal);
        if (orderTotal)    orderTotal.textContent    = fmt(subtotal);
    }

    // ─── Granular update ────────────────────────────────────────
    // Atualiza somente qty e preço de um item no DOM sem recriar nada
    function patchItem(id, qty, price) {
        const row = cartItemsContainer?.querySelector(`[data-row-id="${id}"]`);
        if (!row) return;

        const qtyEl    = row.querySelector('.item-qty-display');
        const priceEl  = row.querySelector('.item-line-price');

        if (qtyEl)   qtyEl.textContent   = qty;
        if (priceEl) priceEl.textContent = fmt(price * qty);
    }

    // ─── Full render (só quando a lista de itens mudou) ─────────
    function buildItemHTML(item) {
        return `
            <div class="flex flex-col sm:flex-row gap-6 p-6 bg-surface-card border-b border-[rgba(240,235,229,0.06)] last:border-0 relative group"
                 data-row-id="${item.id}">
                <!-- Image -->
                <a href="./product.html?id=${item.id}"
                   class="w-full sm:w-32 h-32 rounded-2xl bg-surface-dark overflow-hidden shrink-0 block"
                   style="background: ${item.image}">
                    <div class="w-full h-full bg-black/10 hover:bg-transparent transition-colors"></div>
                </a>

                <!-- Details -->
                <div class="flex flex-col flex-grow justify-between">
                    <div class="flex justify-between items-start gap-4">
                        <div>
                            <a href="./product.html?id=${item.id}"
                               class="font-display font-bold text-lg text-text-primary hover:text-accent-primary transition-colors line-clamp-1">
                                ${item.name}
                            </a>
                            <p class="text-sm text-text-muted mt-1 capitalize">${String(item.category || 'outros').replace('-', ' ')}</p>
                        </div>
                        <span class="item-line-price font-display font-bold text-lg whitespace-nowrap">${fmt(item.price * item.qty)}</span>
                    </div>

                    <!-- Actions -->
                    <div class="flex items-center justify-between mt-6 sm:mt-0">
                        <!-- Qty -->
                        <div class="flex items-center border border-[rgba(240,235,229,0.08)] rounded-xl overflow-hidden bg-surface-page">
                            <button class="qty-btn w-10 h-10 flex items-center justify-center text-text-muted hover:bg-[rgba(240,235,229,0.06)] transition-colors"
                                    data-action="minus" data-id="${item.id}" aria-label="Diminuir quantidade">−</button>
                            <span class="item-qty-display w-10 text-center font-bold text-sm bg-surface-card h-10 flex items-center justify-center border-x border-[rgba(240,235,229,0.06)]">
                                ${item.qty}
                            </span>
                            <button class="qty-btn w-10 h-10 flex items-center justify-center text-text-muted hover:bg-[rgba(240,235,229,0.06)] transition-colors"
                                    data-action="plus" data-id="${item.id}" aria-label="Aumentar quantidade">+</button>
                        </div>

                        <!-- Remove -->
                        <button type="button"
                                class="text-text-muted hover:text-status-error hover:bg-status-error/10 p-2 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
                                data-action="remove" data-id="${item.id}">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                            <span class="hidden sm:inline">Remover</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    // Fingerprint da lista de IDs para saber se o conjunto de itens mudou
    let lastItemIds = '';

    function renderCartPage() {
        const items     = CartManager.getItems();
        const currentIds = items.map(i => i.id).join(',');

        // Mostra ou esconde empty/content states
        if (items.length === 0) {
            if (cartContent) cartContent.classList.add('hidden');
            if (emptyState) {
                emptyState.classList.remove('hidden');
                emptyState.classList.add('flex');
            }
            if (cartItemsContainer) cartItemsContainer.innerHTML = '';
            lastItemIds = '';
            updateSummary();
            return;
        }

        if (cartContent) { cartContent.classList.remove('hidden'); cartContent.classList.add('grid'); }
        if (emptyState)  { emptyState.classList.add('hidden');     emptyState.classList.remove('flex'); }

        // Se o conjunto de IDs não mudou: só atualiza qtys e preços no lugar
        if (currentIds === lastItemIds && cartItemsContainer) {
            items.forEach(item => patchItem(item.id, item.qty, item.price));
            updateSummary();
            return;
        }

        // Rebuild completo apenas quando a lista de itens mudou (add/remove)
        lastItemIds = currentIds;
        if (cartItemsContainer) {
            cartItemsContainer.innerHTML = items.map(buildItemHTML).join('');
            // Event delegation: 1 listener no container (em vez de N por item)
            cartItemsContainer.addEventListener('click', handleCartClick);
        }
        updateSummary();
    }

    // ─── Event delegation ───────────────────────────────────────
    // Busca o item mais próximo com data-action ao invés de
    // attachar listener em cada botão individualmente
    function handleCartClick(e) {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;

        const action = btn.dataset.action;
        const id     = btn.dataset.id;
        if (!id) return;

        if (action === 'minus') {
            const item = CartManager.getItems().find(i => i.id === id);
            if (item) CartManager.updateQty(id, item.qty - 1);
        } else if (action === 'plus') {
            const item = CartManager.getItems().find(i => i.id === id);
            if (item) CartManager.updateQty(id, item.qty + 1);
        } else if (action === 'remove') {
            // Animação de saída antes de remover do DOM
            const row = cartItemsContainer.querySelector(`[data-row-id="${id}"]`);
            if (row) {
                row.style.transition = 'opacity 0.2s, transform 0.2s';
                row.style.opacity    = '0';
                row.style.transform  = 'translateX(16px)';
                setTimeout(() => CartManager.removeItem(id), 200);
            } else {
                CartManager.removeItem(id);
            }
        }
    }

    // ─── Init & subscription ────────────────────────────────────
    renderCartPage();

    // Reagindo ao CartManager — granular update se só qty mudou
    document.addEventListener('cart:updated', () => {
        renderCartPage();
    });
});
