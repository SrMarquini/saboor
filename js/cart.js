// js/cart.js

document.addEventListener('DOMContentLoaded', () => {
    const cartItemsContainer = document.getElementById('cart-page-items');
    const orderSubtotal = document.getElementById('order-subtotal');
    const orderTotal = document.getElementById('order-total');
    const emptyState = document.getElementById('cart-empty-state');
    const cartContent = document.getElementById('cart-content');

    // This module only owns the dedicated cart page UI.
    if (!cartItemsContainer || !orderSubtotal || !orderTotal || !emptyState || !cartContent) {
        return;
    }

    const pendingRemovalIds = new Set();
    let lastStructureKey = '';

    const fmt = (value) => `R$ ${Number(value).toFixed(2).replace('.', ',')}`;
    const getStructureKey = (items) => items.map((item) => String(item.id)).join(',');

    function findRow(id) {
        return cartItemsContainer.querySelector(`[data-row-id="${String(id)}"]`);
    }

    function syncPendingRemovals(items) {
        const liveIds = new Set(items.map((item) => String(item.id)));
        pendingRemovalIds.forEach((id) => {
            if (!liveIds.has(id)) pendingRemovalIds.delete(id);
        });
    }

    function updateSummary() {
        const subtotal = CartManager.getTotal();
        orderSubtotal.textContent = fmt(subtotal);
        orderTotal.textContent = fmt(subtotal);
    }

    function patchItem(item) {
        const row = findRow(item.id);
        if (!row) return;

        const nameEl = row.querySelector('.item-name');
        const categoryEl = row.querySelector('.item-category');
        const qtyEl = row.querySelector('.item-qty-display');
        const priceEl = row.querySelector('.item-line-price');
        const mediaEl = row.querySelector('.item-media');

        if (nameEl) nameEl.textContent = item.name;
        if (categoryEl) categoryEl.textContent = String(item.category || 'outros').replace('-', ' ');
        if (qtyEl) qtyEl.textContent = String(item.qty);
        if (priceEl) priceEl.textContent = fmt(item.price * item.qty);
        if (mediaEl) mediaEl.style.background = item.image;
    }

    function buildItemHTML(item) {
        return `
            <div class="flex flex-col sm:flex-row gap-6 p-6 bg-surface-card border-b border-[rgba(240,235,229,0.06)] last:border-0 relative group"
                 data-row-id="${item.id}">
                <a href="./product.html?id=${item.id}"
                   class="item-media w-full sm:w-32 h-32 rounded-2xl bg-surface-dark overflow-hidden shrink-0 block"
                   style="background: ${item.image}">
                    <div class="w-full h-full bg-black/10 hover:bg-transparent transition-colors"></div>
                </a>

                <div class="flex flex-col flex-grow justify-between">
                    <div class="flex justify-between items-start gap-4">
                        <div>
                            <a href="./product.html?id=${item.id}"
                               class="item-name font-display font-bold text-lg text-text-primary hover:text-accent-primary transition-colors line-clamp-1">
                                ${item.name}
                            </a>
                            <p class="item-category text-sm text-text-muted mt-1 capitalize">${String(item.category || 'outros').replace('-', ' ')}</p>
                        </div>
                        <span class="item-line-price font-display font-bold text-lg whitespace-nowrap">${fmt(item.price * item.qty)}</span>
                    </div>

                    <div class="flex items-center justify-between mt-6 sm:mt-0">
                        <div class="flex items-center border border-[rgba(240,235,229,0.08)] rounded-xl overflow-hidden bg-surface-page">
                            <button type="button"
                                    class="qty-btn w-10 h-10 flex items-center justify-center text-text-muted hover:bg-[rgba(240,235,229,0.06)] transition-colors"
                                    data-action="minus" data-id="${item.id}" aria-label="Diminuir quantidade">-</button>
                            <span class="item-qty-display w-10 text-center font-bold text-sm bg-surface-card h-10 flex items-center justify-center border-x border-[rgba(240,235,229,0.06)]">
                                ${item.qty}
                            </span>
                            <button type="button"
                                    class="qty-btn w-10 h-10 flex items-center justify-center text-text-muted hover:bg-[rgba(240,235,229,0.06)] transition-colors"
                                    data-action="plus" data-id="${item.id}" aria-label="Aumentar quantidade">+</button>
                        </div>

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

    function renderCartPage() {
        const items = CartManager.getItems();
        const structureKey = getStructureKey(items);

        syncPendingRemovals(items);

        if (items.length === 0) {
            cartContent.classList.add('hidden');
            cartContent.classList.remove('grid');
            emptyState.classList.remove('hidden');
            emptyState.classList.add('flex');
            cartItemsContainer.innerHTML = '';
            lastStructureKey = '';
            updateSummary();
            return;
        }

        cartContent.classList.remove('hidden');
        cartContent.classList.add('grid');
        emptyState.classList.add('hidden');
        emptyState.classList.remove('flex');

        if (structureKey === lastStructureKey) {
            items.forEach(patchItem);
            updateSummary();
            return;
        }

        lastStructureKey = structureKey;
        cartItemsContainer.innerHTML = items.map(buildItemHTML).join('');
        updateSummary();
    }

    function handleCartClick(event) {
        const button = event.target.closest('[data-action][data-id]');
        if (!button || !cartItemsContainer.contains(button)) return;

        const action = button.dataset.action;
        const id = String(button.dataset.id);

        if (!action || !id || pendingRemovalIds.has(id)) return;

        const item = CartManager.getItems().find((entry) => String(entry.id) === id);

        if (action === 'minus' && item) {
            CartManager.updateQty(id, item.qty - 1);
            return;
        }

        if (action === 'plus' && item) {
            CartManager.updateQty(id, item.qty + 1);
            return;
        }

        if (action === 'remove') {
            const row = findRow(id);
            pendingRemovalIds.add(id);

            if (row) {
                row.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
                row.style.opacity = '0';
                row.style.transform = 'translateX(16px)';
                row.style.pointerEvents = 'none';
            }

            setTimeout(() => {
                CartManager.removeItem(id);
            }, 200);
        }
    }

    cartItemsContainer.addEventListener('click', handleCartClick);
    renderCartPage();
    document.addEventListener('cart:updated', renderCartPage);
});
