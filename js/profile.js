// js/profile.js — Fase 2: pedidos reais, salvar dados, pedir novamente

document.addEventListener('DOMContentLoaded', async () => {
    if (window.AppLog) window.AppLog.info('Initializing Profile Module');

    const tabs             = document.querySelectorAll('.profile-tab');
    const contents         = document.querySelectorAll('.profile-content');
    const indicator        = document.getElementById('tab-indicator');
    const ordersContainer  = document.getElementById('orders-container');

    // -----------------------------------------------
    // Preenche campos do perfil com dados do usuário
    // -----------------------------------------------
    if (window.SaborAuth && window.SaborProfiles) {
        const user = await window.SaborAuth.getUser();
        if (user) {
            const profile = await window.SaborProfiles.getProfile() || {};
            const meta = user.user_metadata || {};
            
            const name  = document.getElementById('profile-input-name');
            const email = document.getElementById('profile-input-email');
            const phone = document.getElementById('profile-input-phone');
            const cpf   = document.getElementById('profile-input-cpf');

            if (name)  name.value  = profile.full_name || meta.name || meta.full_name || '';
            if (email) email.value = user.email || '';
            if (phone) phone.value = profile.phone || meta.phone || '';
            if (cpf)   cpf.value   = profile.cpf || '';

            // Exibe nome no header do perfil
            const headerName = document.getElementById('profile-header-name');
            const displayName = profile.full_name || meta.name || user.email || 'Minha Conta';
            if (headerName) headerName.textContent = displayName;
            
            // Badge de papel — inicia com o role do DB e atualiza dinamicamente
            const headerRole = document.getElementById('profile-header-role');
            if (headerRole) {
                // Default: usa role do banco
                if (profile.role === 'admin') {
                    headerRole.textContent = 'Administrador';
                } else {
                    headerRole.textContent = 'Cliente';
                }

                // Override dinâmico: se tiver assinatura ativa do Clube, exibe "Clube SABÔOR"
                if (window.SaborSubscriptions && profile.role !== 'admin') {
                    window.SaborSubscriptions.isClubMember().then(isClub => {
                        if (isClub) headerRole.textContent = 'Clube SABÔOR';
                    }).catch(() => {});
                }
            }
            
            const initials = document.getElementById('profile-header-initials');
            if (initials) initials.textContent = displayName.substring(0, 2).toUpperCase();

            // Sair
            const logoutBtn = document.getElementById('logout-btn');
            if (logoutBtn) {
                logoutBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    window.SaborAuth.signOut();
                });
            }
        }
    }

    // -----------------------------------------------
    // Salvar Alterações (P12)
    // -----------------------------------------------
    const dataForm = document.getElementById('form-profile-dados') || document.querySelector('form[data-id="dados"]');
    if (dataForm && window.SaborAuth && window.SaborProfiles) {
        dataForm.addEventListener('submit', async e => {
            e.preventDefault();
            const btn = document.getElementById('btn-save-profile') || dataForm.querySelector('button[type="submit"]');

            const name  = document.getElementById('profile-input-name')?.value?.trim();
            const phone = document.getElementById('profile-input-phone')?.value?.trim();
            const cpf   = document.getElementById('profile-input-cpf')?.value?.trim();

            if (btn) { btn.disabled = true; btn.textContent = 'Salvando...'; }

            // Att Auth
            await window.SaborAuth.updateUserData({ name, full_name: name, phone });
            // Att Profile BD
            const { error } = await window.SaborProfiles.updateProfile({ full_name: name, phone, cpf });

            if (btn) { btn.disabled = false; btn.textContent = 'Salvar Alterações'; }

            const msg = error ? 'Erro ao salvar: ' + error.message : 'Dados salvos com sucesso!';
            _showProfileToast(msg, !!error);
            
            // update header
            if (!error) {
                const hn = document.getElementById('profile-header-name');
                if (hn) hn.textContent = name;
            }
        });
    }

    // -----------------------------------------------
    // Tab Switching
    // -----------------------------------------------
    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => {
            if (indicator) indicator.style.transform = `translateY(${index * 56}px)`;
            tabs.forEach(t => {
                t.classList.remove('text-accent-primary', 'bg-accent-subtle');
                t.classList.add('text-text-muted', 'hover:text-text-primary', 'hover:bg-[rgba(240,235,229,0.04)]');
            });
            tab.classList.add('text-accent-primary', 'bg-accent-subtle');
            tab.classList.remove('text-text-muted', 'hover:text-text-primary', 'hover:bg-[rgba(240,235,229,0.04)]');

            const targetId = `tab-${tab.getAttribute('data-target')}`;
            contents.forEach(c => {
                if (c.id === targetId) {
                    c.classList.remove('hidden');
                    setTimeout(() => c.classList.remove('opacity-0'), 10);
                } else {
                    c.classList.add('opacity-0', 'hidden');
                }
            });

            if (targetId === 'tab-enderecos') loadAndRenderAddresses();
            if (targetId === 'tab-assinaturas') loadAndRenderSubscriptions();
        });
    });

    // -----------------------------------------------
    // Render Orders
    // -----------------------------------------------
    async function loadAndRenderOrders() {
        if (!ordersContainer) return;

        ordersContainer.innerHTML = `<div class="text-center py-8 text-text-muted text-sm">Carregando pedidos...</div>`;

        let orders = [];

        if (window.SaborOrders) {
            const { data, error } = await window.SaborOrders.fetchUserOrders();
            if (!error) orders = data;
        } else {
            // Fallback para mock
            orders = (AppData.orders || []).map(o => ({
                id: o.id, created_at: o.date, status: o.status,
                total: o.total, items: o.items, subtotal: o.total - 15, shipping: 15, discount: 0
            }));
        }

        if (orders.length === 0) {
            ordersContainer.innerHTML = `
                <div class="text-center py-12 bg-surface-card rounded-[var(--radius-card)] border border-[rgba(240,235,229,0.06)]">
                    <p class="text-text-muted">Você ainda não possui pedidos.</p>
                </div>
            `;
            return;
        }

        const statusMap = {
            recebido:   { label: 'Recebido',   cls: 'bg-[rgba(192,123,58,0.12)] text-accent-primary' },
            em_preparo: { label: 'Em Preparo',  cls: 'bg-amber-900/20 text-amber-400' },
            a_caminho:  { label: 'A Caminho',   cls: 'bg-blue-900/20 text-blue-400' },
            entregue:   { label: 'Entregue',    cls: 'bg-status-success/10 text-status-success' },
            // legacy mock statuses
            preparo:    { label: 'Em Preparo',  cls: 'bg-amber-900/20 text-amber-400' },
            caminho:    { label: 'A Caminho',   cls: 'bg-blue-900/20 text-blue-400' }
        };

        ordersContainer.innerHTML = orders.map(order => {
            const dateStr = new Date(order.created_at || order.date).toLocaleDateString('pt-BR');
            const s = statusMap[order.status] || { label: order.status, cls: 'bg-surface-card text-text-muted' };
            const items = Array.isArray(order.items) ? order.items : [];
            const orderId = typeof order.id === 'string' ? order.id.slice(0, 8) : order.id;

            return `
                <div class="bg-surface-card rounded-[var(--radius-card)] border border-[rgba(240,235,229,0.06)] shadow-sm overflow-hidden hover:shadow-md transition-all">
                    <div class="p-6 border-b border-[rgba(240,235,229,0.06)] flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <p class="font-bold text-text-primary text-lg">#${orderId}</p>
                            <p class="text-sm text-text-muted">Realizado em ${dateStr}</p>
                            ${order.address && order.address.addressLine1 ? `<p class="text-xs text-text-muted mt-1 max-w-sm"><span class="font-bold">Entrega:</span> ${order.address.addressLine1}, ${order.address.addressLine2 || ''} - ${order.address.city || ''}</p>` : ''}
                        </div>
                        <div class="flex items-center gap-4">
                            <span class="inline-flex px-3 py-1 rounded-full text-xs font-bold ${s.cls}">${s.label}</span>
                            <span class="font-display font-bold text-xl text-text-primary">
                                R$ ${Number(order.total).toFixed(2).replace('.', ',')}
                            </span>
                        </div>
                    </div>
                    <div class="p-6 bg-[rgba(240,235,229,0.03)]">
                        <h4 class="text-sm font-bold text-text-primary mb-4">Itens do Pedido</h4>
                        <div class="space-y-3">
                            ${items.map(item => `
                                <div class="flex items-center gap-3">
                                    <div class="w-10 h-10 rounded-lg bg-surface-dark shrink-0" style="background: ${item.image || '#1a1a1e'}"></div>
                                    <div class="flex-grow flex justify-between items-center">
                                        <p class="text-sm font-medium text-text-secondary">
                                            <span class="text-text-muted mr-1">${item.qty}x</span>${item.name}
                                        </p>
                                        <p class="text-sm font-medium text-text-primary">
                                            R$ ${(item.price * item.qty).toFixed(2).replace('.', ',')}
                                        </p>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                        <div class="mt-6 pt-4 border-t border-[rgba(240,235,229,0.06)] flex justify-end">
                            <button type="button" class="btn btn-outline text-sm py-2 px-4 whitespace-nowrap btn-reorder"
                                data-items='${JSON.stringify(items)}'>
                                Pedir Novamente
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        // P13: Pedir Novamente — adiciona itens ao carrinho
        ordersContainer.querySelectorAll('.btn-reorder').forEach(btn => {
            btn.addEventListener('click', e => {
                try {
                    const items = JSON.parse(e.currentTarget.getAttribute('data-items') || '[]');
                    items.forEach(item => {
                        const product = AppData.products?.find(p => p.id === item.id) || item;
                        CartManager.addItem(product, item.qty || 1);
                    });
                    document.dispatchEvent(new CustomEvent('cart:open'));
                    _showProfileToast(`${items.length} item(s) adicionado(s) ao carrinho.`);
                } catch (err) {
                    _showProfileToast('Erro ao adicionar itens.', true);
                }
            });
        });
    }

    loadAndRenderOrders();

    // -----------------------------------------------
    // Render Addresses
    // -----------------------------------------------
    async function loadAndRenderAddresses() {
        const container = document.getElementById('addresses-container');
        if (!container) return;
        
        container.innerHTML = `<div class="text-center py-8 text-text-muted text-sm">Carregando endereços...</div>`;
        
        if (!window.SaborAddresses) {
            container.innerHTML = `<div class="bg-surface-card rounded-[var(--radius-card)] p-8 shadow-card border border-[rgba(240,235,229,0.06)] text-center text-text-muted">Serviço indisponível.</div>`;
            return;
        }

        const { data, error } = await window.SaborAddresses.getAddresses();
        if (error || !data || data.length === 0) {
            container.innerHTML = `
                <div class="text-center py-12 bg-surface-card rounded-[var(--radius-card)] border border-[rgba(240,235,229,0.06)]">
                    <p class="text-text-muted mb-4">Você ainda não possui endereços cadastrados.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = data.map(add => `
            <div class="bg-surface-card rounded-[var(--radius-card)] border border-[rgba(240,235,229,0.06)] p-6 flex flex-col md:flex-row justify-between md:items-center gap-4">
                <div>
                    <div class="flex items-center gap-2 mb-1">
                        <span class="font-bold text-text-primary text-lg">${add.label || 'Endereço'}</span>
                        ${add.is_default ? `<span class="bg-accent-subtle text-accent-primary text-xs font-bold px-2 py-0.5 rounded-full">Padrão</span>` : ''}
                    </div>
                    <p class="text-text-secondary text-sm">${add.street}, ${add.number} ${add.complement ? ` - ${add.complement}` : ''}</p>
                    <p class="text-text-muted text-sm">${add.neighborhood}, ${add.city} - ${add.state} | CEP: ${add.zip_code}</p>
                </div>
            </div>
        `).join('');
    }

    // -----------------------------------------------
    // Render Subscriptions (Fase 3: com schedule preview)
    // -----------------------------------------------
    async function loadAndRenderSubscriptions() {
        const container = document.getElementById('subscriptions-container');
        if (!container) return;
        
        container.innerHTML = `<div class="text-center py-8 text-text-muted text-sm">Carregando assinaturas...</div>`;
        
        if (!window.SaborSubscriptions) {
            container.innerHTML = `<div class="bg-surface-card rounded-[var(--radius-card)] p-8 shadow-card border border-[rgba(240,235,229,0.06)] text-center text-text-muted">Serviço indisponível.</div>`;
            return;
        }

        const { data, error } = await window.SaborSubscriptions.getSubscriptions();
        if (error || !data || data.length === 0) {
            container.innerHTML = `
                <div class="text-center py-12 bg-surface-card rounded-[var(--radius-card)] border border-[rgba(240,235,229,0.06)]">
                    <p class="text-text-muted">Você não possui assinaturas ativas.</p>
                    <div class="mt-6 flex justify-center gap-4">
                        <a href="./index.html#clube" class="btn btn-outline text-sm">Conhecer o Clube</a>
                        <a href="./index.html#programadas" class="btn btn-primary text-sm">Ver Programadas</a>
                    </div>
                </div>
            `;
            return;
        }

        // Para assinaturas Programadas ativas, busca o agendamento mais recente
        const scheduledMap = {};
        const activeProgramadas = data.filter(s => s.status === 'ativa' && s.type === 'programada');
        if (activeProgramadas.length > 0 && window.supabaseClient) {
            for (const sub of activeProgramadas) {
                try {
                    const { data: sched } = await window.supabaseClient
                        .from('scheduled_orders')
                        .select('*')
                        .eq('subscription_id', sub.id)
                        .eq('status', 'agendado')
                        .order('scheduled_for', { ascending: true })
                        .limit(1)
                        .single();
                    if (sched) scheduledMap[sub.id] = sched;
                } catch (e) { /* sem agendamento ainda */ }
            }
        }

        const dayNames = {
            segunda: 'Segunda-feira', terca: 'Terça-feira', quarta: 'Quarta-feira',
            quinta: 'Quinta-feira', sexta: 'Sexta-feira', sabado: 'Sábado', domingo: 'Domingo'
        };

        const statusColors = {
            ativa: 'bg-status-success/10 text-status-success',
            pausada: 'bg-amber-900/20 text-amber-400',
            cancelada: 'bg-status-error/10 text-status-error'
        };

        container.innerHTML = data.map(sub => {
            const sc     = statusColors[sub.status] || 'bg-surface-dark text-text-muted';
            const isAtiv = sub.status === 'ativa';
            const title  = sub.type === 'clube'
                ? 'Clube de Vantagens SABÔOR'
                : `Refeições Programadas — ${sub.tier || '?'} pratos/semana`;

            const cancelBtn = isAtiv
                ? `<button class="text-status-error text-xs font-bold hover:underline btn-cancel-sub" data-id="${sub.id}">Cancelar Assinatura</button>`
                : '';

            // ── Painel de benefícios (CLUBE) ─────────────────────────────
            let extraPanel = '';
            if (sub.type === 'clube' && isAtiv) {
                extraPanel = `
                <div class="p-6 bg-[rgba(192,123,58,0.05)] border-t border-[rgba(240,235,229,0.06)]">
                    <p class="text-xs font-bold uppercase tracking-widest text-accent-primary mb-3">Seus Benefícios Ativos</p>
                    <ul class="space-y-2 text-sm text-text-secondary">
                        <li class="flex items-center gap-2"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#5bbd8a" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> 10% de desconto em todos os pedidos</li>
                        <li class="flex items-center gap-2"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#5bbd8a" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> Frete fixo de R$ 9,90 (antes R$ 15,00)</li>
                        <li class="flex items-center gap-2"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#5bbd8a" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> Acumulável com desconto PIX (até 15% OFF)</li>
                    </ul>
                </div>`;
            }

            // ── Painel de entrega (PROGRAMADAS) ─────────────────────────
            if (sub.type === 'programada' && isAtiv) {
                const sched = scheduledMap[sub.id];
                if (sched) {
                    const items     = Array.isArray(sched.items) ? sched.items : [];
                    const dayLabel  = dayNames[sched.delivery_day] || sched.delivery_day;
                    const dateLabel = sched.scheduled_for
                        ? new Date(sched.scheduled_for + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })
                        : '';
                    const mealList  = items.slice(0, 4).map(i =>
                        `<span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 text-xs text-text-secondary">${i.name}${i.qty > 1 ? ` ×${i.qty}` : ''}</span>`
                    ).join('');
                    const more      = items.length > 4 ? `<span class="text-xs text-text-muted">+${items.length - 4} mais</span>` : '';

                    extraPanel = `
                    <div class="p-6 bg-surface-dark/50 border-t border-[rgba(240,235,229,0.06)]">
                        <div class="flex items-start justify-between gap-4 flex-wrap mb-4">
                            <div>
                                <p class="text-xs font-bold uppercase tracking-widest text-accent-primary mb-1">Próxima Entrega</p>
                                <p class="font-bold text-text-primary">${dayLabel}${dateLabel ? `, ${dateLabel}` : ''}</p>
                            </div>
                            <a href="./programadas-config.html?sub_id=${sub.id}&tier=${sub.tier}"
                               class="btn btn-outline text-xs py-2 px-4 shrink-0">Editar Semana</a>
                        </div>
                        <div class="flex flex-wrap gap-2">${mealList}${more}</div>
                    </div>`;
                } else {
                    // Sem agendamento: convida a configurar
                    extraPanel = `
                    <div class="p-6 bg-surface-dark/50 border-t border-[rgba(240,235,229,0.06)] flex items-center justify-between gap-4 flex-wrap">
                        <p class="text-sm text-text-muted">Você ainda não configurou sua semana.</p>
                        <a href="./programadas-config.html?sub_id=${sub.id}&tier=${sub.tier}" class="btn btn-primary text-sm py-2 px-5 shrink-0">Configurar Agora</a>
                    </div>`;
                }
            }

            return `
                <div class="bg-surface-card rounded-[var(--radius-card)] border border-[rgba(240,235,229,0.06)] overflow-hidden hover:shadow-md transition-all">
                    <div class="p-6 flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <p class="font-bold text-text-primary text-lg">${title}</p>
                            <p class="text-sm text-text-muted">Início: ${new Date(sub.started_at).toLocaleDateString('pt-BR')}</p>
                            ${cancelBtn ? `<div class="mt-2">${cancelBtn}</div>` : ''}
                        </div>
                        <div class="flex items-center gap-4">
                            <span class="inline-flex px-3 py-1 rounded-full text-xs font-bold ${sc} uppercase">${sub.status}</span>
                            <span class="font-display font-bold text-xl text-text-primary">
                                R$ ${Number(sub.price_monthly).toFixed(2).replace('.', ',')}/mês
                            </span>
                        </div>
                    </div>
                    ${extraPanel}
                </div>
            `;
        }).join('');

        container.querySelectorAll('.btn-cancel-sub').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                if (!confirm('Deseja realmente cancelar esta assinatura?')) return;
                const id = e.target.getAttribute('data-id');
                e.target.disabled = true;
                e.target.textContent = 'Cancelando...';
                
                const { error } = await window.SaborSubscriptions.cancelSubscription(id);
                if (error) {
                    alert('Erro ao cancelar: ' + error.message);
                    e.target.disabled = false;
                    e.target.textContent = 'Cancelar Assinatura';
                } else {
                    _showProfileToast('Assinatura cancelada com sucesso.');
                    loadAndRenderSubscriptions();
                }
            });
        });
    }

    // -----------------------------------------------
    // Toast helper
    // -----------------------------------------------
    function _showProfileToast(message, isError = false) {
        const existing = document.getElementById('profile-toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.id = 'profile-toast';
        toast.style.cssText = `position:fixed;bottom:24px;right:24px;z-index:9999;display:flex;align-items:center;gap:12px;background:#1a1a1e;border:1px solid ${isError ? 'rgba(233,75,53,0.3)' : 'rgba(91,189,138,0.3)'};color:#f0ebe5;padding:14px 20px;border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,0.4);font-size:0.9rem;font-weight:500;max-width:340px;animation:slideInUp 0.3s ease forwards;`;
        const iconColor = isError ? '#e94b35' : '#5bbd8a';
        toast.innerHTML = isError
            ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${iconColor}" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>${message}`
            : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${iconColor}" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>${message}`;
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.animation = 'slideOutDown 0.3s ease forwards';
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }
});
