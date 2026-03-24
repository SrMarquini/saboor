// js/admin.js

document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const tableBody = document.getElementById('admin-table-body');
    const emptyState = document.getElementById('admin-empty-state');
    const searchInput = document.getElementById('admin-search');
    const filterStatus = document.getElementById('admin-filter-status');
    const filterCategory = document.getElementById('admin-filter-category');

    // Metrics
    const metricTotal = document.getElementById('metric-total');
    const metricAtivos = document.getElementById('metric-ativos');
    const metricInativos = document.getElementById('metric-inativos');
    const metricPrincipais = document.getElementById('metric-principais');

    // Modal
    const modal = document.getElementById('product-modal');
    const form = document.getElementById('product-form');
    const modalTitle = document.getElementById('modal-title');
    const closeBtns = document.querySelectorAll('.close-modal-btn');
    const btnNew = document.getElementById('btn-new-product');
    const btnNewMobile = document.getElementById('btn-new-product-mobile');
    const toastContainer = document.getElementById('toast-container');

    // Sidebar
    const sidebar = document.getElementById('admin-sidebar');
    const sidebarOverlay = document.getElementById('sidebar-overlay');
    const openSidebarBtn = document.getElementById('open-sidebar');
    const closeSidebarBtn = document.getElementById('close-sidebar');

    // State
    let products = [...AppData.products];
    let currentFilter = { status: 'all', category: 'all', search: '' };
    let editingId = null;

    // Initialization
    initCategories();
    renderTable();

    // -----------------------------------------
    // RENDER LOGIC
    // -----------------------------------------

    function initCategories() {
        if (!filterCategory) return;
        const formCategory = document.getElementById('form-category');

        const options = AppData.categories
            .filter(c => c.id !== 'todos')
            .map(c => `<option value="${c.id}">${c.label}</option>`)
            .join('');

        filterCategory.innerHTML += options;
        if (formCategory) formCategory.innerHTML = options;
    }

    function calculateMetrics() {
        metricTotal.textContent = products.length;
        metricAtivos.textContent = products.filter(p => p.active).length;
        metricInativos.textContent = products.filter(p => !p.active).length;
        metricPrincipais.textContent = products.filter(p => p.category === 'prato-principal').length;
    }

    function renderTable() {
        calculateMetrics();

        let filtered = products.filter(p => {
            let matchStatus = true;
            if (currentFilter.status === 'active') matchStatus = p.active;
            if (currentFilter.status === 'inactive') matchStatus = !p.active;

            let matchCategory = true;
            if (currentFilter.category !== 'all') matchCategory = p.category === currentFilter.category;

            let matchSearch = true;
            if (currentFilter.search) {
                const q = currentFilter.search.toLowerCase();
                matchSearch = p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
            }

            return matchStatus && matchCategory && matchSearch;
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

        tableBody.innerHTML = filtered.map(p => `
            <tr class="hover:bg-[rgba(240,235,229,0.03)] transition-colors group">
                <td class="p-4">
                    <div class="w-12 h-12 rounded-lg bg-surface-dark overflow-hidden flex items-center justify-center shrink-0" style="background: ${p.image}">
                        ${!p.image || p.image.includes('gradient') ? '<span class="text-[8px] text-white/50">IMG</span>' : ''}
                    </div>
                </td>
                <td class="p-4">
                    <p class="font-display font-bold text-text-primary leading-tight">${p.name}</p>
                    <p class="text-xs text-text-muted mt-1 font-mono">${p.id}</p>
                </td>
                <td class="p-4">
                    <span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[rgba(240,235,229,0.06)] text-text-secondary capitalize">
                        ${p.category.replace('-', ' ')}
                    </span>
                </td>
                <td class="p-4 text-right font-mono font-medium whitespace-nowrap">
                    R$ ${p.price.toFixed(2).replace('.', ',')}
                </td>
                <td class="p-4 text-center">
                    ${p.active
                ? '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-status-success/10 text-status-success"><span class="w-1.5 h-1.5 rounded-full bg-status-success"></span>Ativo</span>'
                : '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[rgba(240,235,229,0.08)] text-text-muted"><span class="w-1.5 h-1.5 rounded-full bg-text-muted"></span>Inativo</span>'
            }
                </td>
                <td class="p-4 text-right">
                    <div class="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button class="btn-edit p-2 text-text-muted hover:text-accent-primary hover:bg-accent-subtle rounded-md transition-colors" data-id="${p.id}" aria-label="Editar">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                        </button>
                        <button class="btn-toggle p-2 text-text-muted hover:text-text-primary hover:bg-[rgba(240,235,229,0.06)] rounded-md transition-colors" data-id="${p.id}" aria-label="${p.active ? 'Desativar' : 'Ativar'}">
                            ${p.active
                ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>'
                : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>'
            }
                        </button>
                        <button class="btn-delete p-2 text-text-muted hover:text-status-error hover:bg-status-error/10 rounded-md transition-colors" data-id="${p.id}" aria-label="Excluir">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                    <!-- Mobile Actions Indicator -->
                    <button class="md:hidden p-2 text-text-muted">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="19" r="1"></circle></svg>
                    </button>
                </td>
            </tr>
        `).join('');

        attachTableEvents();
    }

    // -----------------------------------------
    // EVENTS & ACTIONS
    // -----------------------------------------

    // Filters
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentFilter.search = e.target.value;
            renderTable();
        });
    }
    if (filterStatus) {
        filterStatus.addEventListener('change', (e) => {
            currentFilter.status = e.target.value;
            renderTable();
        });
    }
    if (filterCategory) {
        filterCategory.addEventListener('change', (e) => {
            currentFilter.category = e.target.value;
            renderTable();
        });
    }

    // Modal Toggles
    function openModal(isEdit = false, product = null) {
        editingId = isEdit ? product.id : null;
        modalTitle.textContent = isEdit ? 'Editar Produto' : 'Novo Produto';

        if (isEdit && product) {
            document.getElementById('form-name').value = product.name;
            document.getElementById('form-category').value = product.category;
            document.getElementById('form-price').value = product.price;
            document.getElementById('form-short-desc').value = product.shortDescription || '';
            document.getElementById('form-desc').value = product.description || '';
            document.getElementById('form-kcal').value = product.macros.kcal;
            document.getElementById('form-protein').value = product.macros.protein;
            document.getElementById('form-carbs').value = product.macros.carbs;
            document.getElementById('form-fat').value = product.macros.fat;
            document.getElementById('form-image').value = product.image.includes('gradient') ? '' : product.image;
            document.getElementById('form-active').checked = product.active;
        } else {
            form.reset();
            document.getElementById('form-active').checked = true;
        }

        modal.classList.remove('opacity-0', 'pointer-events-none');
        modal.querySelector('div').classList.remove('scale-95');
    }

    function closeModal() {
        modal.classList.add('opacity-0', 'pointer-events-none');
        modal.querySelector('div').classList.add('scale-95');
        form.reset();
        editingId = null;
    }

    [btnNew, btnNewMobile].forEach(btn => {
        if (btn) btn.addEventListener('click', () => openModal(false));
    });

    closeBtns.forEach(btn => {
        btn.addEventListener('click', closeModal);
    });

    // Form Submit
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const imgVal = document.getElementById('form-image').value.trim();
        const fallbackImg = 'linear-gradient(135deg, #2E201B, #16100D)';

        const newProduct = {
            id: editingId || 'p' + Date.now(),
            name: document.getElementById('form-name').value,
            category: document.getElementById('form-category').value,
            price: parseFloat(document.getElementById('form-price').value),
            shortDescription: document.getElementById('form-short-desc').value,
            description: document.getElementById('form-desc').value,
            macros: {
                kcal: parseInt(document.getElementById('form-kcal').value) || 0,
                protein: parseInt(document.getElementById('form-protein').value) || 0,
                carbs: parseInt(document.getElementById('form-carbs').value) || 0,
                fat: parseInt(document.getElementById('form-fat').value) || 0
            },
            image: imgVal ? imgVal : fallbackImg,
            tags: [],
            active: document.getElementById('form-active').checked,
            createdAt: editingId ? products.find(p => p.id === editingId).createdAt : new Date().toISOString()
        };

        if (editingId) {
            const index = products.findIndex(p => p.id === editingId);
            if (index !== -1) products[index] = newProduct;
            showToast('Produto atualizado com sucesso.');
        } else {
            products.unshift(newProduct); // add at the beginning
            showToast('Novo produto cadastrado.');
        }

        // Update central AppData mock if needed (just for demo purposes)
        AppData.products = [...products];

        closeModal();
        renderTable();
    });

    // Table Actions
    function attachTableEvents() {
        document.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                const product = products.find(p => p.id === id);
                if (product) openModal(true, product);
            });
        });

        document.querySelectorAll('.btn-toggle').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                const index = products.findIndex(p => p.id === id);
                if (index !== -1) {
                    products[index].active = !products[index].active;
                    renderTable();
                    showToast(products[index].active ? 'Produto ativado.' : 'Produto inativado.');
                }
            });
        });

        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                if (confirm('Tem certeza que deseja excluir este produto? Esta ação não pode ser desfeita.')) {
                    products = products.filter(p => p.id !== id);
                    renderTable();
                    showToast('Produto excluído com sucesso.');
                }
            });
        });
    }

    // Sidebar Mobile
    if (openSidebarBtn && closeSidebarBtn && sidebar && sidebarOverlay) {
        openSidebarBtn.addEventListener('click', () => {
            sidebar.classList.add('open');
            sidebarOverlay.classList.remove('hidden');
        });

        const closeSide = () => {
            sidebar.classList.remove('open');
            sidebarOverlay.classList.add('hidden');
        };

        closeSidebarBtn.addEventListener('click', closeSide);
        sidebarOverlay.addEventListener('click', closeSide);
    }

    // Toast Notification System
    function showToast(message) {
        const toast = document.createElement('div');
        toast.className = 'toast-enter bg-surface-dark text-white px-5 py-3 rounded-[12px] shadow-float font-medium text-sm flex items-center gap-3 border border-white/10';
        toast.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-status-success)" stroke-width="2.5">
                <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            ${message}
        `;

        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.remove('toast-enter');
            toast.classList.add('toast-leave');
            setTimeout(() => {
                toast.remove();
            }, 300); // match animation duration
        }, 3000);
    }
});
