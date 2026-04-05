// js/admin.js - gestao de produtos via Supabase

document.addEventListener('DOMContentLoaded', () => {
    const uiLayer = window.SaborUI;
    const MODAL_LAYER = 'admin-product-modal';
    const SIDEBAR_LAYER = 'admin-sidebar';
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
    const adminMain = document.querySelector('.admin-main');
    const logoutLink = document.getElementById('admin-logout-link');

    // State — produtos vêm do AppData (hidratado pelo supabase-products.js)
    let products = [...(AppData.products || [])];
    let currentFilter = { status: 'all', category: 'all', search: '' };
    let editingId = null;
    let isModalOpen = false;
    let isSidebarOpen = false;
    let isGuardAuthorized = false;
    let hasBootstrapped = false;
    const db = () => window.supabaseClient; // shorthand

    function syncAdminScrollLock() {
        if (!adminMain) return;
        adminMain.style.overflow = (isModalOpen || isSidebarOpen) ? 'hidden' : '';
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

    function bootstrapAdminPage() {
        if (hasBootstrapped) return;
        hasBootstrapped = true;
        initCategories();
        renderTable();
    }

    // Se o supabase-products atualizar dados, recarrega a tabela
    document.addEventListener('products:updated', () => {
        products = [...(AppData.products || [])];
        if (!isGuardAuthorized) return;
        initCategories();
        renderTable();
    });

    // -----------------------------------------
    // RENDER LOGIC
    // -----------------------------------------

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
        products = [...(AppData.products || [])];
        bootstrapAdminPage();
    }, { once: true });

    function initCategories() {
        if (!filterCategory) return;
        const formCategory = document.getElementById('form-category');

        const options = (AppData.categories || [])
            .filter(c => c.id !== 'todos')
            .map(c => `<option value="${c.id}">${c.label}</option>`)
            .join('');

        filterCategory.innerHTML = '<option value="all">Todas as categorias</option>' + options;
        if (formCategory) formCategory.innerHTML = options;
    }

    function calculateMetrics() {
        if (metricTotal) metricTotal.textContent = products.length;
        if (metricAtivos) metricAtivos.textContent = products.filter(p => p.active).length;
        if (metricInativos) metricInativos.textContent = products.filter(p => !p.active).length;
        if (metricPrincipais) metricPrincipais.textContent = products.filter(p => p.category === 'prato_principal').length;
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
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                        </button>
                        <button class="btn-toggle p-2 text-text-muted hover:text-text-primary hover:bg-[rgba(240,235,229,0.06)] rounded-md transition-colors" data-id="${p.id}" aria-label="${p.active ? 'Desativar' : 'Ativar'}">
                            ${p.active
                ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>'
                : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>'
            }
                        </button>
                        <button class="btn-delete p-2 text-text-muted hover:text-status-error hover:bg-status-error/10 rounded-md transition-colors" data-id="${p.id}" aria-label="Excluir">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        </button>
                    </div>
                    <button class="md:hidden p-2 text-text-muted">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="19" r="1"></circle></svg>
                    </button>
                </td>
            </tr>
        `).join('');

        attachTableEvents();
    }

    // -----------------------------------------
    // MODAL
    // -----------------------------------------

    function openModal(isEdit = false, product = null) {
        closeSidebar();
        editingId = isEdit ? product.id : null;
        modalTitle.textContent = isEdit ? 'Editar produto' : 'Novo produto';

        if (isEdit && product) {
            document.getElementById('form-name').value = product.name;
            document.getElementById('form-category').value = product.category;
            document.getElementById('form-price').value = product.price;
            document.getElementById('form-short-desc').value = product.shortDescription || '';
            document.getElementById('form-desc').value = product.description || '';
            document.getElementById('form-kcal').value = product.macros.kcal || '';
            document.getElementById('form-protein').value = product.macros.protein || '';
            document.getElementById('form-carbs').value = product.macros.carbs || '';
            document.getElementById('form-fat').value = product.macros.fat || '';
            document.getElementById('form-image-file').value = '';
            document.getElementById('form-image').value = product.image?.includes('gradient') ? '' : (product.image || '');
            document.getElementById('form-active').checked = product.active;
        } else {
            form.reset();
            document.getElementById('form-image-file').value = '';
            document.getElementById('form-active').checked = true;
        }

        if (uiLayer) uiLayer.announceLayerWillOpen(MODAL_LAYER);
        isModalOpen = true;
        modal.classList.remove('opacity-0', 'pointer-events-none');
        modal.querySelector('div').classList.remove('scale-95');
        if (uiLayer) uiLayer.lockScroll(MODAL_LAYER);
        syncAdminScrollLock();
    }

    function closeModal() {
        if (!modal || !isModalOpen) return;
        isModalOpen = false;
        modal.classList.add('opacity-0', 'pointer-events-none');
        modal.querySelector('div').classList.add('scale-95');
        form.reset();
        editingId = null;
        if (uiLayer) uiLayer.unlockScroll(MODAL_LAYER);
        syncAdminScrollLock();
    }

    [btnNew, btnNewMobile].forEach(btn => {
        if (btn) btn.addEventListener('click', () => openModal(false));
    });

    closeBtns.forEach(btn => btn.addEventListener('click', closeModal));
    if (modal) {
        modal.addEventListener('click', (event) => {
            if (event.target === modal) closeModal();
        });
    }

    // -----------------------------------------
    // IMAGE COMPRESSION (Canvas API → WebP)
    // Comprime qualquer imagem para WebP 85% antes do upload.
    // Zero dependências externas.
    // -----------------------------------------
    function compressImageToWebp(file, maxWidth = 1200, quality = 0.85) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let { width, height } = img;

                    // Redimensiona proporcionalmente se necessário
                    if (width > maxWidth) {
                        height = Math.round((height * maxWidth) / width);
                        width = maxWidth;
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    canvas.toBlob(
                        (blob) => {
                            if (blob) resolve(blob);
                            else reject(new Error('Falha na compressão da imagem.'));
                        },
                        'image/webp',
                        quality
                    );
                };
                img.onerror = () => reject(new Error('Imagem inválida ou corrompida.'));
                img.src = e.target.result;
            };
            reader.onerror = () => reject(new Error('Erro ao ler o arquivo.'));
            reader.readAsDataURL(file);
        });
    }

    // -----------------------------------------
    // FORM SUBMIT → Supabase INSERT / UPDATE
    // -----------------------------------------
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const fileInput = document.getElementById('form-image-file');
        let imgVal = document.getElementById('form-image').value.trim();
        const fallbackImg = 'linear-gradient(135deg, #2E201B, #16100D)';
        const submitBtn = form.querySelector('[type="submit"]');
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Salvando...'; }

        // Upload com compressao automatica para WebP.
        if (db() && fileInput && fileInput.files.length > 0) {
            const originalFile = fileInput.files[0];
            if (submitBtn) submitBtn.textContent = 'Comprimindo...';

            let uploadBlob;
            let fileName;
            try {
                // Comprime para WebP via Canvas API
                uploadBlob = await compressImageToWebp(originalFile, 1200, 0.85);
                const baseName = originalFile.name.split('.').slice(0, -1).join('') || 'image';
                const safeBase = baseName.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
                fileName = `${Date.now()}-${safeBase}.webp`;
            } catch (compressErr) {
                // Fallback: usa o arquivo original sem compressão
                console.warn('[Admin] Compressão falhou, usando original:', compressErr.message);
                uploadBlob = originalFile;
                const fileExt = originalFile.name.split('.').pop();
                fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
            }

            if (submitBtn) submitBtn.textContent = 'Salvando...';
            const { data: uploadData, error: uploadErr } = await db().storage.from('products').upload(fileName, uploadBlob, { contentType: 'image/webp' });

            if (uploadErr) {
            showToast('Erro no upload da imagem: ' + uploadErr.message, true);
                if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Salvar produto'; }
                return;
            }

            const { data: { publicUrl } } = db().storage.from('products').getPublicUrl(fileName);
            imgVal = publicUrl;
        }

        const payload = {
            name:              document.getElementById('form-name').value,
            category:          document.getElementById('form-category').value,
            price:             parseFloat(document.getElementById('form-price').value),
            short_description: document.getElementById('form-short-desc').value,
            description:       document.getElementById('form-desc').value,
            macros: {
                kcal:    parseInt(document.getElementById('form-kcal').value) || 0,
                protein: parseInt(document.getElementById('form-protein').value) || 0,
                carbs:   parseInt(document.getElementById('form-carbs').value) || 0,
                fat:     parseInt(document.getElementById('form-fat').value) || 0
            },
            image:  imgVal || fallbackImg,
            active: document.getElementById('form-active').checked
        };

        let error = null;

        if (db() && editingId) {
            // UPDATE
            ({ error } = await db().from('products').update(payload).eq('id', editingId));
            if (!error) {
                const idx = products.findIndex(p => p.id === editingId);
                if (idx !== -1) products[idx] = { ...products[idx], ...payload, shortDescription: payload.short_description };
                AppData.products = [...products];
                showToast('Produto atualizado!');
            }
        } else if (db()) {
            // INSERT — gera ID e slug automaticamente
            const newId = 'p' + Date.now();
            const newSlug = payload.name
                .toLowerCase()
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
            const fullPayload = { ...payload, id: newId, slug: newSlug };
            ({ error } = await db().from('products').insert(fullPayload));
            if (!error) {
                const mapped = { ...fullPayload, shortDescription: fullPayload.short_description };
                products.unshift(mapped);
                AppData.products = [...products];
                showToast('Produto cadastrado!');
            }
        } else {
            // Sem backend disponível, a alteração vale apenas nesta sessão.
            if (editingId) {
                const idx = products.findIndex(p => p.id === editingId);
                if (idx !== -1) products[idx] = { ...products[idx], ...payload, shortDescription: payload.short_description };
            } else {
                const sessionProduct = { ...payload, id: 'p' + Date.now(), slug: '', shortDescription: payload.short_description, tags: [] };
                products.unshift(sessionProduct);
            }
            AppData.products = [...products];
            showToast(editingId ? 'Produto atualizado apenas nesta sessão.' : 'Produto cadastrado apenas nesta sessão.');
        }

        if (error) {
            showToast('Erro ao salvar: ' + error.message, true);
        }

        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Salvar produto'; }
        closeModal();
        renderTable();
    });

    // -----------------------------------------
    // TABLE ACTION EVENTS (Edit, Toggle, Delete)
    // -----------------------------------------
    function attachTableEvents() {
        document.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                const product = products.find(p => p.id === id);
                if (product) openModal(true, product);
            });
        });

        document.querySelectorAll('.btn-toggle').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                const idx = products.findIndex(p => p.id === id);
                if (idx === -1) return;

                const newActive = !products[idx].active;
                products[idx].active = newActive;
                AppData.products = [...products];
                renderTable();
                showToast(newActive ? 'Produto ativado.' : 'Produto inativado.');

                // Persiste no Supabase
                if (db()) {
                    const { error } = await db().from('products').update({ active: newActive }).eq('id', id);
                    if (error) showToast('Erro ao atualizar: ' + error.message, true);
                }
            });
        });

        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                if (!confirm('Excluir este produto? Esta ação não pode ser desfeita.')) return;

                if (db()) {
                    const { error } = await db().from('products').delete().eq('id', id);
                    if (error) { showToast('Erro ao excluir: ' + error.message, true); return; }
                }

                products = products.filter(p => p.id !== id);
                AppData.products = [...products];
                renderTable();
                showToast('Produto excluído.');
            });
        });
    }

    // -----------------------------------------
    // FILTER EVENTS
    // -----------------------------------------
    if (searchInput) {
        let searchDebounce;
        searchInput.addEventListener('input', e => {
            clearTimeout(searchDebounce);
            searchDebounce = setTimeout(() => {
                currentFilter.search = e.target.value;
                renderTable();
            }, 200);
        });
    }
    if (filterStatus) filterStatus.addEventListener('change', e => { currentFilter.status = e.target.value; renderTable(); });
    if (filterCategory) filterCategory.addEventListener('change', e => { currentFilter.category = e.target.value; renderTable(); });

    // -----------------------------------------
    // SIDEBAR MOBILE
    // -----------------------------------------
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

    if (openSidebarBtn && closeSidebarBtn && sidebar && sidebarOverlay) {
        openSidebarBtn.addEventListener('click', openSidebar);
        closeSidebarBtn.addEventListener('click', closeSidebar);
        sidebarOverlay.addEventListener('click', closeSidebar);
    }

    document.addEventListener('ui:layer-will-open', (event) => {
        const layer = event.detail?.layer;
        if (layer !== MODAL_LAYER && isModalOpen) closeModal();
        if (layer !== SIDEBAR_LAYER && isSidebarOpen) closeSidebar();
    });

    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        if (isModalOpen) {
            closeModal();
            return;
        }
        if (isSidebarOpen) closeSidebar();
    });

    // -----------------------------------------
    // TOAST
    // -----------------------------------------
    function showToast(message, isError = false) {
        const toast = document.createElement('div');
        toast.className = 'toast-enter bg-surface-dark text-white px-5 py-3 rounded-[12px] shadow-float font-medium text-sm flex items-center gap-3 border border-white/10';
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        const color = isError ? 'var(--color-status-error)' : 'var(--color-status-success)';
        const icon = isError
            ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`
            : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`;
        toast.innerHTML = `${icon}${message}`;
        toastContainer.appendChild(toast);
        setTimeout(() => {
            toast.classList.replace('toast-enter', 'toast-leave');
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }
});
