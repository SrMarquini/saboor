// js/cart.js

document.addEventListener('DOMContentLoaded', () => {
    const cartItemsContainer = document.getElementById('cart-page-items');
    const orderSubtotal = document.getElementById('order-subtotal');
    const orderTotal = document.getElementById('order-total');
    const emptyState = document.getElementById('cart-empty-state');
    const cartContent = document.getElementById('cart-content');

    function renderCartPage() {
        if (window.AppLog) window.AppLog.info('Rendering cart page (cart.js)');
        const items = CartManager.getItems();

        // Update Summary
        const subtotal = CartManager.getTotal();
        if (orderSubtotal) orderSubtotal.textContent = `R$ ${subtotal.toFixed(2).replace('.', ',')}`;
        if (orderTotal) orderTotal.textContent = `R$ ${subtotal.toFixed(2).replace('.', ',')}`; // Assuming free shipping or calculated later

        if (items.length === 0) {
            if (cartContent) cartContent.classList.add('hidden');
            if (emptyState) {
                emptyState.classList.remove('hidden');
                emptyState.classList.add('flex');
            }
            return;
        }

        if (cartContent) cartContent.classList.remove('hidden');
        if (cartContent) cartContent.classList.add('grid');
        if (emptyState) {
            emptyState.classList.add('hidden');
            emptyState.classList.remove('flex');
        }

        if (cartItemsContainer) {
            cartItemsContainer.innerHTML = items.map(item => `
                <div class="flex flex-col sm:flex-row gap-6 p-6 bg-surface-card border-b border-[rgba(240,235,229,0.06)] last:border-0 relative group">
                    <!-- Image -->
                    <a href="./product.html?id=${item.id}" class="w-full sm:w-32 h-32 rounded-2xl bg-surface-dark overflow-hidden shrink-0 block" style="background: ${item.image}">
                        <div class="w-full h-full bg-black/10 hover:bg-transparent transition-colors"></div>
                    </a>
                    
                    <!-- Details -->
                    <div class="flex flex-col flex-grow justify-between">
                        <div class="flex justify-between items-start gap-4">
                            <div>
                                <a href="./product.html?id=${item.id}" class="font-display font-bold text-lg text-text-primary hover:text-accent-primary transition-colors line-clamp-1">${item.name}</a>
                                <p class="text-sm text-text-muted mt-1 capitalize">${String(item.category || 'outros').replace('-', ' ')}</p>
                            </div>
                            <span class="font-display font-bold text-lg whitespace-nowrap">R$ ${(item.price * item.qty).toFixed(2).replace('.', ',')}</span>
                        </div>
                        
                        <!-- Actions -->
                        <div class="flex items-center justify-between mt-6 sm:mt-0">
                            <!-- Qty -->
                            <div class="flex items-center border border-[rgba(240,235,229,0.08)] rounded-xl overflow-hidden bg-surface-page">
                                <button class="qty-btn minus w-10 h-10 flex items-center justify-center text-text-muted hover:bg-[rgba(240,235,229,0.06)] transition-colors" data-id="${item.id}">-</button>
                                <span class="w-10 text-center font-bold text-sm bg-surface-card h-10 flex items-center justify-center border-x border-[rgba(240,235,229,0.06)]">${item.qty}</span>
                                <button class="qty-btn plus w-10 h-10 flex items-center justify-center text-text-muted hover:bg-[rgba(240,235,229,0.06)] transition-colors" data-id="${item.id}">+</button>
                            </div>
                            
                            <!-- Remove -->
                            <button type="button" class="remove-item text-text-muted hover:text-status-error hover:bg-status-error/10 p-2 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium" data-id="${item.id}">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <line x1="18" y1="6" x2="6" y2="18"></line>
                                    <line x1="6" y1="6" x2="18" y2="18"></line>
                                </svg>
                                <span class="hidden sm:inline">Remover</span>
                            </button>
                        </div>
                    </div>
                </div>
            `).join('');

            // Re-attach listeners precisely for this page
            cartItemsContainer.querySelectorAll('.qty-btn.minus').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const id = e.currentTarget.getAttribute('data-id');
                    const item = CartManager.getItems().find(i => i.id === id);
                    if (item) CartManager.updateQty(id, item.qty - 1);
                });
            });

            cartItemsContainer.querySelectorAll('.qty-btn.plus').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const id = e.currentTarget.getAttribute('data-id');
                    const item = CartManager.getItems().find(i => i.id === id);
                    if (item) CartManager.updateQty(id, item.qty + 1);
                });
            });

            cartItemsContainer.querySelectorAll('.remove-item').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const id = e.currentTarget.getAttribute('data-id');
                    CartManager.removeItem(id);
                });
            });
        }
    }

    // Initial render
    renderCartPage();

    // Re-render when global cart changes (e.g. from drawer)
    document.addEventListener('cart:updated', () => {
        renderCartPage();
    });
});

