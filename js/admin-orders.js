// js/admin-orders.js

document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const tableBody = document.getElementById('admin-table-body');
    const emptyState = document.getElementById('admin-empty-state');
    const filterStatus = document.getElementById('admin-filter-status');

    // Metrics
    const metricTotal = document.getElementById('metric-total');
    const metricRecebidos = document.getElementById('metric-recebidos');
    const metricPreparo = document.getElementById('metric-preparo');
    const metricEnviados = document.getElementById('metric-enviados');

    // Sidebar overlay
    const sidebar = document.getElementById('admin-sidebar');
    const sidebarOverlay = document.getElementById('sidebar-overlay');
    const openSidebarBtn = document.getElementById('open-sidebar');
    const closeSidebarBtn = document.getElementById('close-sidebar');

    let orders = [];
    let currentFilter = { status: 'all' };
    const db = () => window.supabaseClient;

    // Load user data
    document.addEventListener('guard:authorized', async () => {
        try {
            const profile = await window.SaborProfiles.getProfile();
            if (profile) {
                const nameEl = document.getElementById('admin-name');
                const initialsEl = document.getElementById('admin-initials');
                if (nameEl) nameEl.textContent = profile.full_name || 'Admin';
                if (initialsEl && profile.full_name) {
                    const names = profile.full_name.split(' ');
                    const initials = names.length > 1 ? names[0][0] + names[names.length-1][0] : names[0].substring(0,2);
                    initialsEl.textContent = initials.toUpperCase();
                }
            }
        } catch (error) {
            console.error('Erro ao carregar dados do admin:', error);
        }
    });

    if (openSidebarBtn) {
        openSidebarBtn.addEventListener('click', () => {
            sidebar.classList.add('open');
            sidebarOverlay.classList.remove('hidden');
        });
    }

    if (closeSidebarBtn || sidebarOverlay) {
        const close = () => {
            sidebar.classList.remove('open');
            sidebarOverlay.classList.add('hidden');
        };
        if(closeSidebarBtn) closeSidebarBtn.addEventListener('click', close);
        if(sidebarOverlay) sidebarOverlay.addEventListener('click', close);
    }

    // Load Orders
    async function loadOrders() {
        if (!db()) return;
        
        try {
            // Nota: Se não houver policy do Supabase para Admin listar *os pedidos de todos*, vai voltar array vazio
            const { data, error } = await db()
                .from('orders')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) {
                console.error('Erro buscando pedidos:', error);
                return;
            }

            orders = data || [];
            
            // Buscar contatos simulado (idealmente teríamos join, mas profiles e admin precisam de permissão)
            renderTable();
        } catch(e) {
            console.error('Falha geral', e);
        }
    }

    filterStatus.addEventListener('change', (e) => {
        currentFilter.status = e.target.value;
        renderTable();
    });

    function calculateMetrics() {
        if (metricTotal) metricTotal.textContent = orders.length;
        if (metricRecebidos) metricRecebidos.textContent = orders.filter(o => o.status === 'recebido').length;
        if (metricPreparo) metricPreparo.textContent = orders.filter(o => o.status === 'em_preparo').length;
        
        const concluidos = orders.filter(o => o.status === 'entregue' || o.status === 'a_caminho').length;
        if (metricEnviados) metricEnviados.textContent = concluidos;
    }

    function renderTable() {
        calculateMetrics();

        let filtered = orders.filter(o => {
            if (currentFilter.status === 'all') return true;
            return o.status === currentFilter.status;
        });

        if (filtered.length === 0) {
            tableBody.innerHTML = '';
            tableBody.parentElement.classList.add('hidden');
            emptyState.classList.remove('hidden');
            emptyState.classList.add('flex');
            return;
        }

        tableBody.parentElement.classList.remove('hidden');
        emptyState.classList.add('hidden');
        emptyState.classList.remove('flex');

        tableBody.innerHTML = filtered.map(o => {
            const date = new Date(o.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
            
            let addrHtml = '<span class="text-xs text-text-muted">Endereço não informado</span>';
            if (o.address) {
                addrHtml = `<span class="text-xs text-text-muted truncate max-w-[200px] block" title="${o.address.street}, ${o.address.number} - ${o.address.city}">${o.address.street}, ${o.address.number} - ${o.address.city}</span>`;
            }

            const itemsStr = (o.items || []).map(i => `${i.qty}x ${i.name}`).join(', ');

            return `
            <tr class="hover:bg-[rgba(240,235,229,0.03)] transition-colors group">
                <td class="p-4">
                    <p class="font-display font-bold text-text-primary leading-tight">#${o.id.substring(0,8)}</p>
                    <p class="text-xs text-text-muted mt-1 font-mono">${date}</p>
                </td>
                <td class="p-4">
                    <p class="font-bold text-sm">Cliente ID: <span class="font-mono text-xs font-normal text-text-muted">${o.user_id.substring(0,8)}</span></p>
                    ${addrHtml}
                    ${o.cpf ? `<p class="text-xs text-text-muted">CPF: ${o.cpf}</p>` : ''}
                </td>
                <td class="p-4 max-w-[200px] truncate text-sm" title="${itemsStr}">
                    ${itemsStr || 'N/A'}
                </td>
                <td class="p-4 text-right font-mono font-medium whitespace-nowrap">
                    R$ ${Number(o.total_amount).toFixed(2).replace('.', ',')}
                    <div class="text-[10px] uppercase text-text-muted mt-1">${o.payment_status || 'PENDENTE'}</div>
                </td>
                <td class="p-4 text-center">
                    <select data-id="${o.id}" class="status-select bg-surface-dark border ${o.status === 'entregue' ? 'border-status-success text-status-success' : 'border-[rgba(240,235,229,0.1)] text-text-primary'} rounded-lg text-xs font-bold px-2 py-1.5 focus:outline-none focus:border-accent-primary uppercase" ${o.status === 'entregue' ? 'disabled' : ''}>
                        <option value="recebido" ${o.status === 'recebido' ? 'selected' : ''}>Recebido</option>
                        <option value="em_preparo" ${o.status === 'em_preparo' ? 'selected' : ''}>Em Preparo</option>
                        <option value="a_caminho" ${o.status === 'a_caminho' ? 'selected' : ''}>A Caminho</option>
                        <option value="entregue" ${o.status === 'entregue' ? 'selected' : ''}>Entregue</option>
                    </select>
                </td>
            </tr>
            `;
        }).join('');

        tableBody.querySelectorAll('.status-select').forEach(sel => {
            sel.addEventListener('change', async (e) => {
                const newStatus = e.target.value;
                const id = e.target.getAttribute('data-id');
                e.target.disabled = true;

                const { error } = await db()
                    .from('orders')
                    .update({ status: newStatus })
                    .eq('id', id);

                e.target.disabled = false;
                
                if (error) {
                    alert('Erro ao atualizar status: ' + error.message);
                } else {
                    const idx = orders.findIndex(o => o.id === id);
                    if(idx !== -1) orders[idx].status = newStatus;
                    renderTable();
                }
            });
        });
    }

    // BUG-009: usa guard:authorized em vez de setTimeout frágil
    document.addEventListener('guard:authorized', () => {
        loadOrders();
    }, { once: true });
});
