// js/cart-drawer.js

document.addEventListener('DOMContentLoaded', () => {
    if (window.__SABOR_CART_DRAWER_INIT__ || !window.CartManager) return;
    window.__SABOR_CART_DRAWER_INIT__ = true;
    const uiLayer = window.SaborUI;
    const DRAWER_LAYER = 'cart-drawer';

    const drawerHTML = `
        <div id="cart-drawer-overlay" class="fixed inset-0 bg-surface-dark/40 backdrop-blur-sm z-[80] opacity-0 pointer-events-none transition-opacity duration-300"></div>
        <div id="cart-drawer" class="fixed top-0 right-0 bottom-0 w-full md:w-[400px] bg-surface-section-alt z-[100] shadow-float transform translate-x-full transition-transform duration-400 ease-out sm:rounded-l-[24px] flex flex-col">
            <div class="px-6 py-5 border-b border-[rgba(240,235,229,0.06)] flex items-center justify-between bg-surface-card relative z-10 sm:rounded-tl-[24px]">
                <h2 class="font-display text-2xl font-bold flex items-center gap-2">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="9" cy="21" r="1"></circle>
                        <circle cx="20" cy="21" r="1"></circle>
                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                    </svg>
                    Seu Carrinho
                </h2>
                <button type="button" id="close-drawer-btn" aria-label="Fechar carrinho" class="p-2 text-text-muted hover:text-text-primary hover:bg-[rgba(240,235,229,0.06)] rounded-full transition-colors">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>

            <div id="cart-items-container" class="flex-grow overflow-y-auto p-6 bg-surface-page relative shadow-inner">
                <!-- Items injected here by JS -->
            </div>

            <div class="p-6 bg-surface-card border-t border-[rgba(240,235,229,0.06)] relative z-10 sm:rounded-bl-[24px]">
                <div class="flex justify-between items-center mb-4">
                    <span class="text-text-muted font-medium">Subtotal</span>
                    <span id="cart-subtotal" class="font-display font-bold text-xl text-text-primary">R$ 0,00</span>
                </div>
                <p class="text-xs text-text-muted mb-6">O frete será calculado na próxima etapa.</p>
                <a href="./cart.html" class="btn magnetic-btn btn-primary w-full py-4 text-lg">
                    Revisar Pedido
                </a>
            </div>
        </div>
    `;

    const mountTarget = document.getElementById('cart-drawer-container') || document.body;
    if (!document.getElementById('cart-drawer')) {
        mountTarget.insertAdjacentHTML('beforeend', drawerHTML);
    }

    const drawer = document.getElementById('cart-drawer');
    const overlay = document.getElementById('cart-drawer-overlay');
    const closeBtn = document.getElementById('close-drawer-btn');
    const itemsContainer = document.getElementById('cart-items-container');
    const subtotalEl = document.getElementById('cart-subtotal');

    if (!drawer || !overlay || !itemsContainer || !subtotalEl) return;
    drawer.setAttribute('aria-hidden', 'true');
    overlay.setAttribute('aria-hidden', 'true');
    itemsContainer.style.overscrollBehavior = 'contain';

    let isOpen = false;
    let lastStructureKey = '';

    const fmt = (value) => `R$ ${Number(value).toFixed(2).replace('.', ',')}`;
    const getStructureKey = (items) => items.map((item) => String(item.id)).join(',');

    function findRow(id) {
        return itemsContainer.querySelector(`[data-row-id="${String(id)}"]`);
    }

    function setDrawerOpen(nextState = null) {
        isOpen = typeof nextState === 'boolean' ? nextState : !isOpen;

        if (isOpen) {
            if (uiLayer) uiLayer.announceLayerWillOpen(DRAWER_LAYER);
            drawer.classList.remove('translate-x-full');
            overlay.classList.remove('opacity-0', 'pointer-events-none');
            drawer.setAttribute('aria-hidden', 'false');
            overlay.setAttribute('aria-hidden', 'false');
            if (uiLayer) uiLayer.lockScroll(DRAWER_LAYER);
            else document.body.style.overflow = 'hidden';
            renderDrawerItems();
            return;
        }

        drawer.classList.add('translate-x-full');
        overlay.classList.add('opacity-0', 'pointer-events-none');
        drawer.setAttribute('aria-hidden', 'true');
        overlay.setAttribute('aria-hidden', 'true');
        if (uiLayer) uiLayer.unlockScroll(DRAWER_LAYER);
        else document.body.style.overflow = '';
    }

    function buildEmptyState() {
        return `
            <div class="h-full flex flex-col items-center justify-center text-center opacity-70">
                <div class="w-16 h-16 bg-[rgba(240,235,229,0.06)] rounded-full flex items-center justify-center mb-4 text-text-muted">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="9" cy="21" r="1"></circle>
                        <circle cx="20" cy="21" r="1"></circle>
                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                    </svg>
                </div>
                <p class="text-text-primary font-medium mb-1">Seu carrinho está vazio</p>
                <p class="text-sm text-text-muted">Adicione itens do nosso cardápio.</p>
            </div>
        `;
    }

    function buildItemHTML(item) {
        return `
            <div class="flex gap-4 bg-surface-card p-3 rounded-[16px] mb-3 shadow-sm border border-[rgba(240,235,229,0.06)] group"
                 data-row-id="${item.id}">
                <div class="drawer-item-media w-20 h-20 rounded-[12px] bg-surface-dark overflow-hidden shrink-0" style="background: ${item.image}"></div>
                <div class="flex flex-col flex-grow justify-between py-1">
                    <div class="flex justify-between items-start">
                        <h4 class="drawer-item-name font-display font-bold text-sm leading-tight pr-4">${item.name}</h4>
                        <button type="button" class="text-text-muted hover:text-accent-primary transition-colors shrink-0" data-action="remove" data-id="${item.id}" aria-label="Remover">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    </div>
                    <div class="flex items-center justify-between mt-2">
                        <div class="flex items-center border border-[rgba(240,235,229,0.08)] rounded-lg overflow-hidden">
                            <button type="button" class="w-7 h-7 flex items-center justify-center text-text-muted hover:bg-[rgba(240,235,229,0.06)] transition-colors" data-action="minus" data-id="${item.id}">-</button>
                            <span class="drawer-item-qty w-8 text-center text-sm font-semibold">${item.qty}</span>
                            <button type="button" class="w-7 h-7 flex items-center justify-center text-text-muted hover:bg-[rgba(240,235,229,0.06)] transition-colors" data-action="plus" data-id="${item.id}">+</button>
                        </div>
                        <span class="drawer-item-price font-semibold text-sm">${fmt(item.price * item.qty)}</span>
                    </div>
                </div>
            </div>
        `;
    }

    function patchDrawerItem(item) {
        const row = findRow(item.id);
        if (!row) return;

        const mediaEl = row.querySelector('.drawer-item-media');
        const nameEl = row.querySelector('.drawer-item-name');
        const qtyEl = row.querySelector('.drawer-item-qty');
        const priceEl = row.querySelector('.drawer-item-price');

        if (mediaEl) mediaEl.style.background = item.image;
        if (nameEl) nameEl.textContent = item.name;
        if (qtyEl) qtyEl.textContent = String(item.qty);
        if (priceEl) priceEl.textContent = fmt(item.price * item.qty);
    }

    function renderDrawerItems() {
        const items = CartManager.getItems();
        const structureKey = getStructureKey(items);

        if (items.length === 0) {
            if (lastStructureKey !== '__empty__') {
                itemsContainer.innerHTML = buildEmptyState();
            }
            lastStructureKey = '__empty__';
            subtotalEl.textContent = fmt(0);
            return;
        }

        if (structureKey === lastStructureKey) {
            items.forEach(patchDrawerItem);
            subtotalEl.textContent = fmt(CartManager.getTotal());
            return;
        }

        lastStructureKey = structureKey;
        itemsContainer.innerHTML = items.map(buildItemHTML).join('');
        subtotalEl.textContent = fmt(CartManager.getTotal());
    }

    function updateNavbarBadges() {
        const count = CartManager.getCount();
        document.querySelectorAll('.cart-badge').forEach((badge) => {
            if (count > 0) {
                badge.textContent = count;
                badge.classList.remove('opacity-0', 'scale-0');
                badge.classList.add('opacity-100', 'scale-100');
                return;
            }

            badge.classList.remove('opacity-100', 'scale-100');
            badge.classList.add('opacity-0', 'scale-0');
        });
    }

    function handleDrawerItemClick(event) {
        const button = event.target.closest('[data-action][data-id]');
        if (!button || !itemsContainer.contains(button)) return;

        const action = button.dataset.action;
        const id = String(button.dataset.id);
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
            CartManager.removeItem(id);
        }
    }

    function handleToggleClick(event) {
        const button = event.target.closest('.cart-toggle-btn');
        if (!button) return;

        event.preventDefault();
        setDrawerOpen();
    }

    document.addEventListener('cart:open', () => setDrawerOpen(true));
    document.addEventListener('cart:toggle', () => setDrawerOpen());
    document.addEventListener('cart:updated', () => {
        updateNavbarBadges();
        if (isOpen) renderDrawerItems();
    });
    document.addEventListener('ui:layer-will-open', (event) => {
        if (event.detail?.layer !== DRAWER_LAYER && isOpen) {
            setDrawerOpen(false);
        }
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && isOpen) {
            setDrawerOpen(false);
        }
    });
    document.addEventListener('click', handleToggleClick);
    itemsContainer.addEventListener('click', handleDrawerItemClick);

    closeBtn.addEventListener('click', () => setDrawerOpen(false));
    overlay.addEventListener('click', () => setDrawerOpen(false));

    updateNavbarBadges();
});
