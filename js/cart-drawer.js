// js/cart-drawer.js

document.addEventListener('DOMContentLoaded', () => {
    // Inject Drawer HTML into Body
    const drawerHTML = `
        <div id="cart-drawer-overlay" class="fixed inset-0 bg-surface-dark/40 backdrop-blur-sm z-[60] opacity-0 pointer-events-none transition-opacity duration-300"></div>
        <div id="cart-drawer" class="fixed top-0 right-0 bottom-0 w-full md:w-[400px] bg-surface-section-alt z-[70] shadow-float transform translate-x-full transition-transform duration-400 ease-out sm:rounded-l-[24px] flex flex-col">
            
            <!-- Header -->
            <div class="px-6 py-5 border-b border-[rgba(240,235,229,0.06)] flex items-center justify-between bg-surface-card relative z-10 sm:rounded-tl-[24px]">
                <h2 class="font-display text-2xl font-bold flex items-center gap-2">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="9" cy="21" r="1"></circle>
                        <circle cx="20" cy="21" r="1"></circle>
                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                    </svg>
                    Seu Carrinho
                </h2>
                <button type="button" id="close-drawer-btn" class="p-2 text-text-muted hover:text-text-primary hover:bg-[rgba(240,235,229,0.06)] rounded-full transition-colors">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>

            <!-- Items Flow -->
            <div id="cart-items-container" class="flex-grow overflow-y-auto p-6 bg-surface-page relative shadow-inner">
                <!-- Items injected here by JS -->
            </div>

            <!-- Footer -->
            <div class="p-6 bg-surface-card border-t border-[rgba(240,235,229,0.06)] relative z-10 sm:rounded-bl-[24px]">
                <div class="flex justify-between items-center mb-4">
                    <span class="text-text-muted font-medium">Subtotal</span>
                    <span id="cart-subtotal" class="font-display font-bold text-xl text-text-primary">R$ 0,00</span>
                </div>
                <p class="text-xs text-text-muted mb-6">Frete será calculado no próximo passo.</p>
                <a href="./cart.html" class="btn magnetic-btn btn-primary w-full py-4 text-lg">
                    Revisar Pedido
                </a>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', drawerHTML);

    const drawer = document.getElementById('cart-drawer');
    const overlay = document.getElementById('cart-drawer-overlay');
    const closeBtn = document.getElementById('close-drawer-btn');
    const itemsContainer = document.getElementById('cart-items-container');
    const subtotalEl = document.getElementById('cart-subtotal');
    let isOpen = false;

    // Toggle logic
    function toggleDrawer(forceOpen = false) {
        if (!drawer || !overlay) {
            if (window.AppLog) window.AppLog.warn('Cart Drawer elements missing.');
            return;
        }

        isOpen = forceOpen ? true : !isOpen;
        if (isOpen) {
            drawer.classList.remove('translate-x-full');
            overlay.classList.remove('opacity-0', 'pointer-events-none');
            document.body.style.overflow = 'hidden';
            renderDrawerItems();
        } else {
            drawer.classList.add('translate-x-full');
            overlay.classList.add('opacity-0', 'pointer-events-none');
            document.body.style.overflow = '';
        }
    }

    // Attach to universal open event
    document.addEventListener('cart:open', () => toggleDrawer(true));
    document.addEventListener('cart:toggle', () => toggleDrawer());

    // Attach close events
    if (closeBtn) closeBtn.addEventListener('click', () => toggleDrawer(false));
    if (overlay) overlay.addEventListener('click', () => toggleDrawer(false));

    // Listen to updates from CartManager
    document.addEventListener('cart:updated', () => {
        updateNavbarBadges();
        if (isOpen) {
            renderDrawerItems();
        }
    });

    // Handle Navbar toggle buttons
    document.querySelectorAll('.cart-toggle-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            toggleDrawer();
        });
    });

    // Render Items
    function renderDrawerItems() {
        const items = CartManager.getItems();

        if (items.length === 0) {
            itemsContainer.innerHTML = `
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
            subtotalEl.textContent = 'R$ 0,00';
            return;
        }

        itemsContainer.innerHTML = items.map(item => `
            <div class="flex gap-4 bg-surface-card p-3 rounded-[16px] mb-3 shadow-sm border border-[rgba(240,235,229,0.06)] group">
                <div class="w-20 h-20 rounded-[12px] bg-surface-dark overflow-hidden shrink-0" style="background: ${item.image}"></div>
                <div class="flex flex-col flex-grow justify-between py-1">
                    <div class="flex justify-between items-start">
                        <h4 class="font-display font-bold text-sm leading-tight pr-4">${item.name}</h4>
                        <button type="button" class="remove-item-btn text-text-muted hover:text-accent-primary transition-colors shrink-0" data-id="${item.id}" aria-label="Remover">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    </div>
                    <div class="flex items-center justify-between mt-2">
                            <div class="flex items-center border border-[rgba(240,235,229,0.08)] rounded-lg overflow-hidden">
                            <button class="qty-btn minus w-7 h-7 flex items-center justify-center text-text-muted hover:bg-[rgba(240,235,229,0.06)] transition-colors" data-id="${item.id}">-</button>
                            <span class="w-8 text-center text-sm font-semibold">${item.qty}</span>
                            <button class="qty-btn plus w-7 h-7 flex items-center justify-center text-text-muted hover:bg-[rgba(240,235,229,0.06)] transition-colors" data-id="${item.id}">+</button>
                        </div>
                        <span class="font-semibold text-sm">R$ ${(item.price * item.qty).toFixed(2).replace('.', ',')}</span>
                    </div>
                </div>
            </div>
        `).join('');

        // Attach quantity buttons
        itemsContainer.querySelectorAll('.qty-btn.minus').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                const item = CartManager.getItems().find(i => i.id === id);
                if (item) CartManager.updateQty(id, item.qty - 1);
            });
        });

        itemsContainer.querySelectorAll('.qty-btn.plus').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                const item = CartManager.getItems().find(i => i.id === id);
                if (item) CartManager.updateQty(id, item.qty + 1);
            });
        });

        itemsContainer.querySelectorAll('.remove-item-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                CartManager.removeItem(id);
            });
        });

        subtotalEl.textContent = `R$ ${CartManager.getTotal().toFixed(2).replace('.', ',')}`;
    }

    function updateNavbarBadges() {
        const count = CartManager.getCount();
        document.querySelectorAll('.cart-badge').forEach(badge => {
            if (count > 0) {
                badge.textContent = count;
                badge.classList.remove('opacity-0', 'scale-0');
                badge.classList.add('opacity-100', 'scale-100');
            } else {
                badge.classList.remove('opacity-100', 'scale-100');
                badge.classList.add('opacity-0', 'scale-0');
            }
        });
    }

    // Initial badge update
    updateNavbarBadges();
});
