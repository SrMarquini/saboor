// js/profile.js

document.addEventListener('DOMContentLoaded', () => {
    if (window.AppLog) window.AppLog.info('Initializing Profile Module');

    const tabs = document.querySelectorAll('.profile-tab');
    const contents = document.querySelectorAll('.profile-content');
    const indicator = document.getElementById('tab-indicator');
    const ordersContainer = document.getElementById('orders-container');

    // Tab Switching Logic
    if (tabs.length > 0) {
        tabs.forEach((tab, index) => {
            tab.addEventListener('click', () => {
                // Update indicator (desktop only visually, but logic applies)
                if (indicator) {
                    indicator.style.transform = `translateY(${index * 56}px)`; // 56px is approx button height + gap
                }

                // Reset styles
                tabs.forEach(t => {
                    t.classList.remove('text-accent-primary', 'bg-accent-subtle');
                    t.classList.add('text-text-muted', 'hover:text-text-primary', 'hover:bg-[rgba(240,235,229,0.04)]');
                });

                // Set active style
                tab.classList.add('text-accent-primary', 'bg-accent-subtle');
                tab.classList.remove('text-text-muted', 'hover:text-text-primary', 'hover:bg-[rgba(240,235,229,0.04)]');

                // Switch content
                const targetId = `tab-${tab.getAttribute('data-target')}`;
                contents.forEach(c => {
                    if (c.id === targetId) {
                        c.classList.remove('hidden');
                        // Small timeout to allow display:block to apply before opacity transition
                        setTimeout(() => c.classList.remove('opacity-0'), 10);
                    } else {
                        c.classList.add('opacity-0', 'hidden');
                    }
                });
            });
        });
    }

    // Render Orders
    function renderOrders() {
        if (!ordersContainer) return;

        const orders = AppData.orders || [];

        if (orders.length === 0) {
            ordersContainer.innerHTML = `
                <div class="text-center py-12 bg-surface-card rounded-[var(--radius-card)] border border-[rgba(240,235,229,0.06)]">
                    <p class="text-text-muted">Você ainda não possui pedidos.</p>
                </div>
            `;
            return;
        }

        const statusColors = {
            'preparo': 'bg-amber-100 text-amber-800',
            'caminho': 'bg-blue-100 text-blue-800',
            'entregue': 'bg-status-success/10 text-status-success'
        };

        const statusLabels = {
            'preparo': 'Em Preparo',
            'caminho': 'A Caminho',
            'entregue': 'Entregue'
        };

        ordersContainer.innerHTML = orders.map(order => {
            const dateObj = new Date(order.date);
            const dateStr = dateObj.toLocaleDateString('pt-BR');
            const colorClass = statusColors[order.status] || 'bg-gray-100 text-gray-800';
            const labelStr = statusLabels[order.status] || order.status;

            return `
                <div class="bg-surface-card rounded-[var(--radius-card)] border border-[rgba(240,235,229,0.06)] shadow-sm overflow-hidden transition-all hover:shadow-md">
                    <div class="p-6 border-b border-[rgba(240,235,229,0.06)] flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <p class="font-bold text-text-primary text-lg">Pedido ${order.id}</p>
                            <p class="text-sm text-text-muted">Realizado em ${dateStr}</p>
                        </div>
                        <div class="flex items-center gap-4">
                            <span class="inline-flex px-3 py-1 rounded-full text-xs font-bold ${colorClass}">
                                ${labelStr}
                            </span>
                            <span class="font-display font-bold text-xl text-text-primary">
                                R$ ${order.total.toFixed(2).replace('.', ',')}
                            </span>
                        </div>
                    </div>
                    <div class="p-6 bg-[rgba(240,235,229,0.03)]">
                        <h4 class="text-sm font-bold text-text-primary mb-4">Itens do Pedido</h4>
                        <div class="space-y-3">
                            ${order.items.map(item => `
                                <div class="flex items-center gap-3">
                                    <div class="w-10 h-10 rounded-lg bg-surface-dark overflow-hidden shrink-0" style="background: ${item.image}"></div>
                                    <div class="flex-grow flex justify-between items-center">
                                        <p class="text-sm font-medium text-text-secondary"><span class="text-text-muted mr-1">${item.qty}x</span> ${item.name}</p>
                                        <p class="text-sm font-medium text-text-primary">R$ ${(item.price * item.qty).toFixed(2).replace('.', ',')}</p>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                        
                        ${order.status === 'entregue' ? `
                            <div class="mt-6 pt-4 border-t border-[rgba(240,235,229,0.06)] flex justify-end">
                                <button type="button" class="btn btn-outline text-sm py-2 px-4 whitespace-nowrap">Pedir Novamente</button>
                            </div>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');
    }

    renderOrders();
});
