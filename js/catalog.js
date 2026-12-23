// js/catalog.js

document.addEventListener('DOMContentLoaded', () => {
    const productsGrid = document.getElementById('products-grid');
    const categoryFilters = document.getElementById('category-filters');
    const searchInput = document.getElementById('search-input');
    const emptyState = document.getElementById('empty-state');

    let currentCategory = 'todos';
    let searchQuery = '';
    let categoriesRendered = false;

    renderCategories();
    // Substitui chamadas antigas para a nova função de init que não demole o DOM
    initProductsGrid();

    // Verify club membership to show badge
    setTimeout(async () => {
        if (window.SaborSubscriptions) {
            const isClub = await window.SaborSubscriptions.isClubMember();
            if (isClub) {
                const badge = document.getElementById('club-member-badge');
                if (badge) badge.classList.remove('hidden');
            }
        }
    }, 100);

    // Fase 2: re-renderiza quando supabase-products.js hidrata AppData
    // BUG-004: fingerprint para evitar re-render completo se lista não mudou
    let lastProductFingerprint = '';
    document.addEventListener('products:updated', () => {
        const fp = (window.AppData.products || []).map(p => p.id).join(',');
        if (fp === lastProductFingerprint && !window.AppData.isLoading) {
            return; // dados idênticos, sem necessidade de re-render
        }
        lastProductFingerprint = fp;
        renderCategories();
        initProductsGrid();
    });

    function renderCategories() {
        if (!categoryFilters) return;

        if (!categoriesRendered) {
            categoryFilters.innerHTML = AppData.categories.map(cat => `
                <button
                    class="category-btn whitespace-nowrap px-5 py-2 rounded-full text-sm font-medium transition-colors border"
                    data-id="${cat.id}"
                >
                    ${cat.label}
                </button>
            `).join('');

            document.querySelectorAll('.category-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    currentCategory = e.currentTarget.getAttribute('data-id');
                    updateCategoryButtons();
                    filterProducts();
                });
            });
            categoriesRendered = true;
        }
        updateCategoryButtons();
    }

    function updateCategoryButtons() {
        document.querySelectorAll('.category-btn').forEach(btn => {
            const catId = btn.getAttribute('data-id');
            if (catId === currentCategory) {
                btn.className = 'category-btn whitespace-nowrap px-5 py-2 rounded-full text-sm font-medium transition-colors border bg-accent-primary text-text-on-accent border-transparent';
            } else {
                btn.className = 'category-btn whitespace-nowrap px-5 py-2 rounded-full text-sm font-medium transition-colors border bg-surface-card text-text-muted border-[rgba(240,235,229,0.08)] hover:bg-[rgba(240,235,229,0.04)] hover:text-text-primary';
            }
        });
    }

    function initProductsGrid() {
        if (!productsGrid || !emptyState || !window.ProductCardRenderer) return;

        // FASE 4: Previne FOUC do catálogo e exibe Skeleton Loader real
        if (window.AppData.isLoading) {
            productsGrid.innerHTML = `
                <div class="col-span-full py-16 flex flex-col items-center justify-center">
                    <div class="inline-block animate-spin w-10 h-10 rounded-full border-4 border-accent-primary border-t-transparent mb-4"></div>
                    <p class="text-text-muted font-display text-xl">Preparando o cardápio fresco...</p>
                </div>
            `;
            return;
        }

        const activeProducts = window.AppData.products.filter(product => product.active);

        if (activeProducts.length === 0) {
            productsGrid.innerHTML = '';
            productsGrid.classList.add('hidden');
            emptyState.classList.remove('hidden');
            emptyState.classList.add('flex');
            return;
        }

        // Criar o HTML uma única vez
        productsGrid.innerHTML = activeProducts.map(product => ProductCardRenderer.createCardMarkup(product, {
            variant: 'default',
            href: `./product.html?slug=${encodeURIComponent(product.slug || product.id)}`,
            linkLabel: 'Ver prato',
            className: 'reveal', // usa o motion-system sem opacidade fixa ou hack fade-in
            showAction: true,
            showOriginalPrice: true,
            showFooter: true,
            showMacros: true
        })).join('');

        // Attachar listeners apenas 1x
        productsGrid.querySelectorAll('.add-to-cart-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault(); 
                e.stopPropagation();
                const id = e.currentTarget.getAttribute('data-id');
                const product = AppData.products.find(item => String(item.id) === String(id));
                if (!product) return;

                CartManager.addItem(product, 1);
                document.dispatchEvent(new CustomEvent('cart:open'));
            });
        });

        if (window.RBEffects) window.RBEffects.initSpotlightCards();
        
        requestAnimationFrame(() => {
            productsGrid.querySelectorAll('.reveal, .reveal-up, .reveal-scale').forEach(el => {
                el.classList.add('visible');
            });
            if (window.MotionEngine && typeof window.MotionEngine.updateReveals === 'function') {
                window.MotionEngine.updateReveals();
            }
        });

        // Executa o primeiro filtro baseado no estado inicial
        filterProducts();
    }

    function filterProducts() {
        if (!productsGrid || window.AppData.isLoading) return;
        
        let visibleCount = 0;
        const query = searchQuery.toLowerCase();

        Array.from(productsGrid.children).forEach(card => {
            const cat = card.getAttribute('data-category') || '';
            const name = card.getAttribute('data-name') || '';
            const tags = card.getAttribute('data-tags') || '';

            const matchCat = currentCategory === 'todos' || cat === currentCategory;
            const matchQuery = !query || name.includes(query) || tags.includes(query);

            if (matchCat && matchQuery) {
                card.classList.remove('hidden');
                visibleCount++;
            } else {
                card.classList.add('hidden');
            }
        });

        if (visibleCount === 0) {
            productsGrid.classList.add('hidden');
            emptyState.classList.remove('hidden');
            emptyState.classList.add('flex');
        } else {
            productsGrid.classList.remove('hidden');
            emptyState.classList.add('hidden');
            emptyState.classList.remove('flex');
        }
    }

    if (searchInput) {
        let debounceTimer;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                searchQuery = e.target.value.trim();
                filterProducts();
            }, 300);
        });
    }
});