// js/admin-orders.js

document.addEventListener('DOMContentLoaded', () => {
    const uiLayer = window.SaborUI;
    const SIDEBAR_LAYER = 'admin-orders-sidebar';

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
    const adminMain = document.querySelector('.admin-main');
    const logoutLink = document.getElementById('admin-logout-link');

    let orders = [];
    let currentFilter = { status: 'all' };
    let isSidebarOpen = false;
    let isGuardAuthorized = false;
    const db = () => window.supabaseClient;

    function syncAdminScrollLock() {
        if (!adminMain) return;
        adminMain.style.overflow = isSidebarOpen ? 'hidden' : '';
    }

    function escapeHTML(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function normalizeOrderAddress(address) {
        if (!address || typeof address !== 'object') return null;

        const normalized = {
            fullName: address.fullName || address.full_name || null,
            postalCode: address.postalCode || address.postal_code || address.zipCode || address.cep || null,
            addressLine1: address.addressLine1 || address.street || null,
            addressLine2: address.addressLine2 || [address.number, address.complement].filter(Boolean).join(' ').trim() || null,
            city: address.city || null,
            state: address.state || null
        };

        return Object.values(normalized).some(Boolean) ? normalized : null;
    }

    function formatAddressMeta(address) {
        if (!address) return null;

        const line = [address.addressLine1, address.addressLine2].filter(Boolean).join(', ');
        const locality = [address.city, address.state].filter(Boolean).join(' - ');
        const postalCode = address.postalCode ? `CEP ${address.postalCode}` : null;

        return [line, locality, postalCode].filter(Boolean).join(' / ') || null;
    }

    function formatDateTime(value) {
        if (!value) return 'Data não informada';

        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return 'Data inválida';

        return date.toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function updateAdminIdentity(profile = null) {
        if (!profile) return;

        const nameEl = document.getElementById('admin-name');
        const initialsEl = document.getElementById('admin-initials');
        const fullName = profile.full_name || 'Administrador';
        const parts = fullName.split(/\s+/).filter(Boolean);
        const initials = parts.length > 1
            ? `${parts[0][0]}${parts[parts.length - 1][0]}`
            : fullName.substring(0, 2);

        if (nameEl) nameEl.textContent = fullName;
        if (initialsEl) initialsEl.textContent = initials.toUpperCase();
    }

    function bindLogout() {
        if (!logoutLink || logoutLink.dataset.boundLogout) return;

        logoutLink.dataset.boundLogout = 'true';
        logoutLink.addEventListener('click', async (event) => {
            event.preventDefault();
            await window.SaborAuth?.signOut?.('./login.html');
        });
    }

    function renderOrdersMessage(title, description = '') {
        if (!tableBody || !emptyState || !tableBody.parentElement) return;

        tableBody.innerHTML = '';
        tableBody.parentElement.classList.add('hidden');
        emptyState.classList.remove('hidden');
        emptyState.classList.add('flex');
        emptyState.innerHTML = `
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" class="mb-4 opacity-50"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><path d="M3 9h18"></path></svg>
            <p class="font-medium text-lg text-text-primary">${escapeHTML(title)}</p>
            ${description ? `<p class="text-sm mt-2">${escapeHTML(description)}</p>` : ''}
        `;
    }

    document.addEventListener('guard:authorized', async (event) => {
        isGuardAuthorized = true;
        bindLogout();

        const detail = event.detail || {};
        let profile = detail.profile || null;

        if (!profile && window.SaborProfiles?.getProfile) {
            try {
                profile = await window.SaborProfiles.getProfile();
            } catch (error) {
                console.error('Erro ao carregar dados do admin:', error);
            }
        }

        updateAdminIdentity(profile);
        loadOrders();
    }, { once: true });

    function openSidebar() {
        if (!sidebar || !sidebarOverlay || isSidebarOpen) return;

        if (uiLayer) uiLayer.announceLayerWillOpen(SIDEBAR_LAYER);
        isSidebarOpen = true;
        sidebar.classList.add('open');
        sidebarOverlay.classList.remove('hidden');
        if (uiLayer) uiLayer.lockScroll(SIDEBAR_LAYER);
        syncAdminScrollLock();
    }

    function closeSidebar() {
        if (!sidebar || !sidebarOverlay || !isSidebarOpen) return;

        isSidebarOpen = false;
        sidebar.classList.remove('open');
        sidebarOverlay.classList.add('hidden');
        if (uiLayer) uiLayer.unlockScroll(SIDEBAR_LAYER);
        syncAdminScrollLock();
    }

    if (openSidebarBtn && sidebar && sidebarOverlay) {
        openSidebarBtn.addEventListener('click', openSidebar);
    }

    if (sidebar && sidebarOverlay && (closeSidebarBtn || sidebarOverlay)) {
        if (closeSidebarBtn) closeSidebarBtn.addEventListener('click', closeSidebar);
        sidebarOverlay.addEventListener('click', closeSidebar);
    }

    document.addEventListener('ui:layer-will-open', (event) => {
        if (event.detail?.layer !== SIDEBAR_LAYER && isSidebarOpen) {
            closeSidebar();
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && isSidebarOpen) {
            closeSidebar();
        }
    });

    async function loadOrders() {
        if (!db()) {
            renderOrdersMessage('Serviço indisponível', 'Não foi possível conectar aos pedidos agora.');
            return;
        }

        try {
            const { data, error } = await db()
                .from('orders')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) {
                console.error('Erro buscando pedidos:', error);
                renderOrdersMessage('Falha ao carregar pedidos', 'Tente novamente em instantes.');
                return;
            }

            orders = data || [];
            renderTable();
        } catch (error) {
            console.error('Falha geral', error);
            renderOrdersMessage('Falha ao carregar pedidos', 'Tente novamente em instantes.');
        }
    }

    if (filterStatus) {
        filterStatus.addEventListener('change', (e) => {
            currentFilter.status = e.target.value;
            renderTable();
        });
    }

    function calculateMetrics() {
        if (metricTotal) metricTotal.textContent = orders.length;
        if (metricRecebidos) metricRecebidos.textContent = orders.filter((order) => order.status === 'recebido').length;
        if (metricPreparo) metricPreparo.textContent = orders.filter((order) => order.status === 'em_preparo').length;

        const concluidos = orders.filter((order) => order.status === 'entregue' || order.status === 'a_caminho').length;
        if (metricEnviados) metricEnviados.textContent = concluidos;
    }

    function renderTable() {
        if (!tableBody || !emptyState || !tableBody.parentElement) return;

        calculateMetrics();

        const filtered = orders.filter((order) => {
            if (currentFilter.status === 'all') return true;
            return order.status === currentFilter.status;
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

        tableBody.innerHTML = filtered.map((order) => {
            const date = formatDateTime(order.created_at);
            const address = normalizeOrderAddress(order.address);
            const addressText = formatAddressMeta(address);
            const orderId = String(order.id || '---');
            const userId = String(order.user_id || '---');
            const customerName = address?.fullName || `ID do cliente: ${userId.substring(0, 8)}`;
            const itemsStr = (order.items || []).map((item) => `${item.qty}x ${item.name}`).join(', ');
            const total = Number(order.total ?? order.total_amount ?? 0);
            const paymentStatus = order.payment_status || 'PENDENTE';

            const safeOrderId = escapeHTML(orderId.substring(0, 8));
            const safeDate = escapeHTML(date);
            const safeCustomerName = escapeHTML(customerName);
            const safeItems = escapeHTML(itemsStr || 'N/A');
            const safePaymentStatus = escapeHTML(paymentStatus);

            let addrHtml = '<span class="text-xs text-text-muted">Endereço não informado</span>';
            if (addressText) {
                const safeAddress = escapeHTML(addressText);
                addrHtml = `<span class="text-xs text-text-muted truncate max-w-[200px] block" title="${safeAddress}">${safeAddress}</span>`;
            }

            return `
            <tr class="hover:bg-[rgba(240,235,229,0.03)] transition-colors group">
                <td class="p-4">
                    <p class="font-display font-bold text-text-primary leading-tight">#${safeOrderId}</p>
                    <p class="text-xs text-text-muted mt-1 font-mono">${safeDate}</p>
                </td>
                <td class="p-4">
                    <p class="font-bold text-sm">${safeCustomerName}</p>
                    ${addrHtml}
                    ${order.cpf ? `<p class="text-xs text-text-muted">CPF: ${escapeHTML(order.cpf)}</p>` : ''}
                </td>
                <td class="p-4 max-w-[200px] truncate text-sm" title="${safeItems}">
                    ${safeItems}
                </td>
                <td class="p-4 text-right font-mono font-medium whitespace-nowrap">
                    R$ ${total.toFixed(2).replace('.', ',')}
                    <div class="text-[10px] uppercase text-text-muted mt-1">${safePaymentStatus}</div>
                </td>
                <td class="p-4 text-center">
                    <select data-id="${escapeHTML(orderId)}" class="status-select bg-surface-dark border ${order.status === 'entregue' ? 'border-status-success text-status-success' : 'border-[rgba(240,235,229,0.1)] text-text-primary'} rounded-lg text-xs font-bold px-2 py-1.5 focus:outline-none focus:border-accent-primary uppercase" ${order.status === 'entregue' ? 'disabled' : ''}>
                        <option value="recebido" ${order.status === 'recebido' ? 'selected' : ''}>Recebido</option>
                        <option value="em_preparo" ${order.status === 'em_preparo' ? 'selected' : ''}>Em preparo</option>
                        <option value="a_caminho" ${order.status === 'a_caminho' ? 'selected' : ''}>A caminho</option>
                        <option value="entregue" ${order.status === 'entregue' ? 'selected' : ''}>Entregue</option>
                    </select>
                </td>
            </tr>
            `;
        }).join('');

        tableBody.querySelectorAll('.status-select').forEach((select) => {
            select.addEventListener('change', async (e) => {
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
                    const index = orders.findIndex((order) => String(order.id) === id);
                    if (index !== -1) orders[index].status = newStatus;
                    renderTable();
                }
            });
        });
    }

    if (!isGuardAuthorized) {
        renderOrdersMessage('Validando acesso', 'Carregando sessão administrativa...');
    }
});
