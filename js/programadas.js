// js/programadas.js
// Lógica da página de configuração do plano semanal (Programadas)
//
// Regras de negócio:
// - Apenas 'prato_principal' conta para o limite do tier (6 / 10 / 14)
// - Extras (sobremesa, bebida, acompanhamento) são opcionais — sem limite
// - Desconto progressivo: tier 6→10%, tier 10→15%, tier 14→20%
// - A semana salva orienta a geração do pedido programado no dia escolhido

const MAIN_CATEGORY  = 'prato_principal';
const EXTRA_CATS     = ['sobremesa', 'bebida', 'acompanhamento'];
const TIER_DISCOUNTS = { '6': 0.10, '10': 0.15, '14': 0.20 };

document.addEventListener('DOMContentLoaded', async () => {

    // ─── 1. Parâmetros da URL ────────────────────────────────────────────────
    const params    = new URLSearchParams(window.location.search);
    const subId     = params.get('sub_id');
    const tierParam = params.get('tier');
    const tier      = parseInt(tierParam || '6', 10);
    const discount  = TIER_DISCOUNTS[String(tier)] || 0.10;

    // Atualiza rótulos do tier na UI
    document.querySelectorAll('[id^="tier-label"]').forEach(el => el.textContent = `${tier} pratos principais`);
    const discountBadge = document.getElementById('tier-discount-badge');
    if (discountBadge) discountBadge.textContent = `${Math.round(discount * 100)}% OFF`;

    // ─── 2. Autenticação ─────────────────────────────────────────────────────
    const session = await window.SaborAuth?.getSession();
    if (!session) {
        window.location.href = './login.html?redirect=' + encodeURIComponent(window.location.href);
        return;
    }

    // ─── 3. Carrega assinatura ativa ─────────────────────────────────────────
    let activeSubId = subId;
    if (!activeSubId && window.SaborSubscriptions) {
        const { data: sub } = await window.SaborSubscriptions.getActiveSubscription('programada');
        if (!sub) {
            showError('Você não tem uma assinatura ativa de refeições programadas. <a href="./index.html#programadas" class="underline text-accent-primary">Assine aqui</a>.');
            return;
        }
        activeSubId = sub.id;
    }

    // ─── 4. Carrega produtos do cardápio ─────────────────────────────────────
    let allProducts = [];
    try {
        const { data } = await window.supabaseClient.from('products').select('*').eq('active', true).order('name');
        allProducts = data || [];
    } catch (e) {
        showError('Erro ao carregar o cardápio. Tente novamente.');
        return;
    }

    const mainDishes = allProducts.filter(p => p.category === MAIN_CATEGORY);
    const extras     = allProducts.filter(p => EXTRA_CATS.includes(p.category));

    // ─── 5. Verifica agendamento existente ───────────────────────────────────
    let existingOrder = null;
    try {
        const { data } = await window.supabaseClient
            .from('scheduled_orders')
            .select('*')
            .eq('subscription_id', activeSubId)
            .eq('status', 'agendado')
            .order('created_at', { ascending: false })
            .limit(1)
            .single();
        existingOrder = data;
    } catch (e) { /* sem agendamento */ }

    // ─── 6. Estado local ─────────────────────────────────────────────────────
    let selectedDay   = existingOrder?.delivery_day || '';
    // Separa itens existentes em pratos e extras
    const existingItems  = existingOrder?.items || [];
    let selectedMains  = existingItems.filter(i => {
        const prod = allProducts.find(p => p.id === i.id);
        return prod?.category === MAIN_CATEGORY;
    });
    let selectedExtras = existingItems.filter(i => {
        const prod = allProducts.find(p => p.id === i.id);
        return EXTRA_CATS.includes(prod?.category);
    });

    // ─── 7. Renderiza tudo ───────────────────────────────────────────────────
    renderDaySelector();
    renderGrids();

    // ─── Day Selector ────────────────────────────────────────────────────────
    function renderDaySelector() {
        const container = document.getElementById('day-selector');
        if (!container) return;
        const days = [
            { value: 'segunda', label: 'Segunda', abbr: 'seg' },
            { value: 'terca',   label: 'Terça',   abbr: 'ter' },
            { value: 'quarta',  label: 'Quarta',  abbr: 'qua' },
            { value: 'quinta',  label: 'Quinta',  abbr: 'qui' },
            { value: 'sexta',   label: 'Sexta',   abbr: 'sex' },
            { value: 'sabado',  label: 'Sábado',  abbr: 'sáb' },
        ];
        container.innerHTML = days.map(d => `
            <button type="button" data-day="${d.value}"
                class="day-btn flex flex-col items-center justify-center w-full py-4 rounded-2xl border transition-all duration-200 font-medium
                    ${selectedDay === d.value
                        ? 'bg-accent-primary text-white border-accent-primary shadow-lg scale-105'
                        : 'bg-surface-dark border-white/5 text-text-muted hover:border-accent-primary/40 hover:text-text-primary'}">
                <span class="text-xs uppercase tracking-widest mb-1 opacity-60">${d.abbr}</span>
                <span class="text-base font-bold">${d.label}</span>
            </button>`).join('');

        container.querySelectorAll('.day-btn').forEach(btn =>
            btn.addEventListener('click', () => {
                selectedDay = btn.getAttribute('data-day');
                renderDaySelector();
                updateSummary();
            })
        );
    }

    // ─── Product Grids ────────────────────────────────────────────────────────
    function renderGrids() {
        renderProductGrid('grid-main-dishes', mainDishes, selectedMains, true);
        renderProductGrid('grid-extras', extras, selectedExtras, false);
        updateSummary();
    }

    function bindGridQuantityControls(grid) {
        if (!grid || grid.dataset.quantityBound === 'true') return;

        grid.dataset.quantityBound = 'true';
        grid.addEventListener('click', e => {
            const plusBtn  = e.target.closest('.btn-qty-plus');
            const minusBtn = e.target.closest('.btn-qty-minus');
            if (!plusBtn && !minusBtn) return;

            const btn      = plusBtn || minusBtn;
            const id       = btn.getAttribute('data-id');
            const isMainG  = btn.getAttribute('data-main') === 'true';
            const product  = allProducts.find(p => p.id === id);
            const list     = isMainG ? selectedMains : selectedExtras;
            const products = isMainG ? mainDishes : extras;
            const mainCount = selectedMains.reduce((s, i) => s + i.qty, 0);

            if (!product) return;

            if (plusBtn) {
                if (isMainG && mainCount >= tier) {
                    showToast(`Seu plano comporta apenas ${tier} pratos principais. Remova um antes de adicionar outro.`, true);
                    return;
                }

                const existing = list.find(i => i.id === id);
                if (existing) {
                    existing.qty += 1;
                } else {
                    list.push({
                        id: product.id,
                        name: product.name,
                        price: Number(product.price),
                        image: product.image,
                        category: product.category,
                        qty: 1
                    });
                }
            }

            if (minusBtn) {
                const existing = list.find(i => i.id === id);
                if (!existing) return;

                existing.qty -= 1;
                if (existing.qty <= 0) {
                    const idx = list.indexOf(existing);
                    list.splice(idx, 1);
                }
            }

            renderProductGrid(grid.id, products, list, isMainG);
            updateSummary();
        });
    }

    function renderProductGrid(containerId, products, selectedList, isMain) {
        const grid = document.getElementById(containerId);
        if (!grid) return;

        if (!products.length) {
            grid.innerHTML = `<p class="col-span-full text-text-muted text-sm text-center py-8">Nenhum produto nesta categoria.</p>`;
            return;
        }

        grid.innerHTML = products.map(p => {
            const sel   = selectedList.find(s => s.id === p.id);
            const qty   = sel?.qty || 0;
            const price = Number(p.price).toFixed(2).replace('.', ',');

            return `
            <div class="product-card relative bg-surface-dark rounded-3xl border overflow-hidden transition-all duration-200
                ${qty > 0 ? 'border-accent-primary shadow-lg' : 'border-white/5 hover:border-white/10'}"
                data-id="${p.id}">

                ${qty > 0 ? `<div class="absolute top-3 right-3 z-10 bg-accent-primary text-white text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full">${qty}×</div>` : ''}

                <div class="aspect-video overflow-hidden bg-surface-page">
                    <img src="${p.image || ''}" alt="${p.name}" class="w-full h-full object-cover transition-transform duration-300 hover:scale-105" onerror="this.style.display='none'" />
                </div>
                <div class="p-4">
                    <p class="font-bold text-text-primary mb-0.5 line-clamp-1 text-sm">${p.name}</p>
                    <p class="text-xs text-text-muted mb-3 line-clamp-1">${p.category?.replace('_', ' ') || ''}</p>
                    <div class="flex items-center justify-between">
                        <span class="text-accent-primary font-display font-bold text-sm">R$ ${price}</span>
                        <div class="flex items-center gap-1">
                            ${qty > 0 ? `
                            <button class="btn-qty-minus w-8 h-8 flex items-center justify-center rounded-xl bg-surface-page border border-white/5 text-text-muted hover:text-status-error hover:border-status-error/30 transition-all" data-id="${p.id}" data-main="${isMain}">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"/></svg>
                            </button>` : ''}
                            <button class="btn-qty-plus w-8 h-8 flex items-center justify-center rounded-xl bg-accent-primary/10 text-accent-primary border border-accent-primary/20 hover:bg-accent-primary hover:text-white transition-all" data-id="${p.id}" data-main="${isMain}">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                            </button>
                        </div>
                    </div>
                </div>
            </div>`;
        }).join('');

        bindGridQuantityControls(grid);
    }

    // ─── Summary ──────────────────────────────────────────────────────────────
    function updateSummary() {
        const mainCount = selectedMains.reduce((s, i) => s + i.qty, 0);
        const remaining = tier - mainCount;

        const counter = document.getElementById('selection-counter');
        if (counter) {
            counter.textContent = `${mainCount} / ${tier} pratos principais`;
            counter.className = mainCount === tier ? 'text-status-success font-bold text-sm' : 'text-text-muted text-sm';
        }

        const bar = document.getElementById('selection-progress');
        if (bar) bar.style.width = `${Math.min((mainCount / tier) * 100, 100)}%`;

        const hint = document.getElementById('selection-hint');
        if (hint) {
            if (remaining > 0) hint.textContent = `Escolha mais ${remaining} prato${remaining > 1 ? 's' : ''} principal${remaining > 1 ? 'is' : ''}.`;
            else               hint.textContent  = 'Seleção concluída. Agora escolha o dia fixo do pedido automático.';
        }

        // Estimativa de desconto da semana
        const allSelected = [...selectedMains, ...selectedExtras];
        const weekTotal    = allSelected.reduce((s, i) => s + i.price * i.qty, 0);
        const weekDiscount = weekTotal * discount;
        const summaryEl    = document.getElementById('week-price-summary');
        if (summaryEl && weekTotal > 0) {
            summaryEl.innerHTML = `Estimativa da semana: <del class="text-text-muted/50">R$ ${weekTotal.toFixed(2).replace('.', ',')}</del> → <strong class="text-status-success">R$ ${(weekTotal - weekDiscount).toFixed(2).replace('.', ',')}</strong> (${Math.round(discount * 100)}% OFF)`;
        } else if (summaryEl) {
            summaryEl.textContent = '';
        }

        const btn = document.getElementById('btn-confirm-schedule');
        if (btn) {
            const ready = mainCount === tier && !!selectedDay;
            btn.disabled = !ready;
            btn.className = ready
                ? 'btn btn-primary w-full py-5 text-lg font-bold shadow-2xl'
                : 'btn w-full py-5 text-lg font-bold opacity-40 cursor-not-allowed bg-surface-dark text-text-muted border border-white/10 rounded-2xl';
        }
    }

    // ─── Confirmar ────────────────────────────────────────────────────────────
    const btnConfirm = document.getElementById('btn-confirm-schedule');
    if (btnConfirm) {
        btnConfirm.addEventListener('click', async () => {
            const mainCount = selectedMains.reduce((s, i) => s + i.qty, 0);
            if (mainCount !== tier || !selectedDay) return;

            btnConfirm.disabled = true;
            btnConfirm.textContent = 'Salvando...';

            try {
                if (existingOrder?.id) {
                    await window.supabaseClient
                        .from('scheduled_orders')
                        .update({ status: 'cancelado' })
                        .eq('id', existingOrder.id);
                }

                const allSelected = [...selectedMains, ...selectedExtras];
                const nextDate    = nextDateForDay(selectedDay);

                const { error } = await window.supabaseClient
                    .from('scheduled_orders')
                    .insert({
                        user_id:         session.user.id,
                        subscription_id: activeSubId,
                        items:           allSelected,
                        delivery_day:    selectedDay,
                        status:          'agendado',
                        scheduled_for:   nextDate,
                    });

                if (error) throw error;

                document.getElementById('config-content')?.classList.add('hidden');
                document.getElementById('success-state')?.classList.remove('hidden');

            } catch (err) {
                showToast('Erro ao salvar: ' + err.message, true);
                btnConfirm.disabled = false;
                btnConfirm.textContent = 'Confirmar semana';
            }
        });
    }

    // ─── Utilitários ──────────────────────────────────────────────────────────
    function nextDateForDay(dayName) {
        const dayMap = { domingo:0, segunda:1, terca:2, quarta:3, quinta:4, sexta:5, sabado:6 };
        const target  = dayMap[dayName];
        const today   = new Date();
        let diff = target - today.getDay();
        if (diff <= 0) diff += 7;
        const next = new Date(today);
        next.setDate(today.getDate() + diff);
        return next.toISOString().split('T')[0];
    }

    function showError(html) {
        const main = document.getElementById('main-content');
        if (main) main.innerHTML = `<div class="text-center py-20 text-text-muted text-sm" style="max-width:480px;margin:auto">${html}</div>`;
    }

    function showToast(msg, isError = false) {
        const existing = document.getElementById('prog-toast');
        if (existing) existing.remove();
        const t = document.createElement('div');
        t.id = 'prog-toast';
        t.style.cssText = `position:fixed;bottom:24px;right:24px;z-index:9999;background:#1a1a1e;border:1px solid ${isError ? 'rgba(233,75,53,0.3)' : 'rgba(91,189,138,0.3)'};color:#f0ebe5;padding:14px 20px;border-radius:14px;font-size:0.9rem;font-weight:500;max-width:360px;box-shadow:0 8px 24px rgba(0,0,0,0.4);`;
        t.textContent = msg;
        document.body.appendChild(t);
        setTimeout(() => t.remove(), 4000);
    }
});
