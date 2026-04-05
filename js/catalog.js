// js/catalog.js

document.addEventListener('DOMContentLoaded', () => {
    const productsGrid = document.getElementById('products-grid');
    const categoryFilters = document.getElementById('category-filters');
    const searchInput = document.getElementById('search-input');
    const emptyState = document.getElementById('empty-state');

    let currentCategory = 'todos';
    let searchQuery = '';
    let lastCategoriesFingerprint = '';
    let lastProductsFingerprint = '';

    const getCategories = () => window.AppData?.categories || [];
    const getProducts = () => window.AppData?.products || [];

    const buildCategoryFingerprint = (categories) => categories
        .map((category) => `${category.id}:${category.label}`)
        .join('|');

    const buildProductFingerprint = (products) => products
        .map((product) => [
            product.id,
            product.active ? '1' : '0',
            product.name,
            product.category,
            product.slug || '',
            Number(product.price) || 0,
            product.shortDescription || product.description || ''
        ].join('::'))
        .join('|');

    function ensureCurrentCategory(categories) {
        if (categories.some((category) => category.id === currentCategory)) return;
        currentCategory = 'todos';
    }

    function updateCategoryButtons() {
        if (!categoryFilters) return;

        categoryFilters.querySelectorAll('.category-btn').forEach((button) => {
            const categoryId = button.getAttribute('data-id');
            if (categoryId === currentCategory) {
                button.className = 'category-btn whitespace-nowrap px-5 py-2 rounded-full text-sm font-medium transition-colors border bg-accent-primary text-text-on-accent border-transparent';
                return;
            }

            button.className = 'category-btn whitespace-nowrap px-5 py-2 rounded-full text-sm font-medium transition-colors border bg-surface-card text-text-muted border-[rgba(240,235,229,0.08)] hover:bg-[rgba(240,235,229,0.04)] hover:text-text-primary';
        });
    }

    function renderCategories(force = false) {
        if (!categoryFilters) return;

        const categories = getCategories();
        const fingerprint = buildCategoryFingerprint(categories);

        ensureCurrentCategory(categories);

        if (!force && fingerprint === lastCategoriesFingerprint) {
            updateCategoryButtons();
            return;
        }

        categoryFilters.innerHTML = categories.map((category) => `
            <button
                class="category-btn whitespace-nowrap px-5 py-2 rounded-full text-sm font-medium transition-colors border"
                data-id="${category.id}"
            >
                ${category.label}
            </button>
        `).join('');

        lastCategoriesFingerprint = fingerprint;
        updateCategoryButtons();
    }

    function filterProducts() {
        if (!productsGrid || !emptyState || window.AppData.isLoading) return;

        let visibleCount = 0;
        const query = searchQuery.toLowerCase();

        Array.from(productsGrid.children).forEach((card) => {
            const category = card.getAttribute('data-category') || '';
            const name = card.getAttribute('data-name') || '';
            const tags = card.getAttribute('data-tags') || '';

            const matchesCategory = currentCategory === 'todos' || category === currentCategory;
            const matchesQuery = !query || name.includes(query) || tags.includes(query);

            if (matchesCategory && matchesQuery) {
                card.classList.remove('hidden');
                visibleCount += 1;
                return;
            }

            card.classList.add('hidden');
        });

        if (visibleCount === 0) {
            productsGrid.classList.add('hidden');
            emptyState.classList.remove('hidden');
            emptyState.classList.add('flex');
            return;
        }

        productsGrid.classList.remove('hidden');
        emptyState.classList.add('hidden');
        emptyState.classList.remove('flex');
    }

    function renderLoadingState() {
        if (!productsGrid) return;

        productsGrid.innerHTML = `
            <div class="col-span-full py-16 flex flex-col items-center justify-center">
                <div class="inline-block animate-spin w-10 h-10 rounded-full border-4 border-accent-primary border-t-transparent mb-4"></div>
            <p class="text-text-muted font-display text-xl">Preparando o cardápio...</p>
            </div>
        `;
    }

    function renderEmptyProductsState() {
        if (!productsGrid || !emptyState) return;

        productsGrid.innerHTML = '';
        productsGrid.classList.add('hidden');
        emptyState.classList.remove('hidden');
        emptyState.classList.add('flex');
    }

    function initProductsGrid(force = false) {
        if (!productsGrid || !emptyState || !window.ProductCardRenderer) return;

        if (window.AppData.isLoading) {
            if (force || lastProductsFingerprint !== '__loading__') {
                renderLoadingState();
                lastProductsFingerprint = '__loading__';
            }
            return;
        }

        const products = getProducts();
        const fingerprint = buildProductFingerprint(products);
        const activeProducts = products.filter((product) => product.active);

        if (!force && fingerprint === lastProductsFingerprint) {
            filterProducts();
            return;
        }

        lastProductsFingerprint = fingerprint;

        if (activeProducts.length === 0) {
            renderEmptyProductsState();
            return;
        }

        productsGrid.innerHTML = activeProducts.map((product) => ProductCardRenderer.createCardMarkup(product, {
            variant: 'default',
            href: `./product.html?slug=${encodeURIComponent(product.slug || product.id)}`,
            linkLabel: 'Ver prato',
            className: 'reveal',
            showAction: true,
            showOriginalPrice: true,
            showFooter: true,
            showMacros: true
        })).join('');

        if (window.RBEffects) window.RBEffects.initSpotlightCards();

        requestAnimationFrame(() => {
            productsGrid.querySelectorAll('.reveal, .reveal-up, .reveal-scale').forEach((element) => {
                element.classList.add('visible');
            });

            if (window.MotionEngine && typeof window.MotionEngine.updateReveals === 'function') {
                window.MotionEngine.updateReveals();
            }
        });

        filterProducts();
    }

    function handleCategoryClick(event) {
        const button = event.target.closest('.category-btn');
        if (!button || !categoryFilters || !categoryFilters.contains(button)) return;

        currentCategory = button.getAttribute('data-id') || 'todos';
        updateCategoryButtons();
        filterProducts();
    }

    function handleProductsGridClick(event) {
        const button = event.target.closest('.add-to-cart-btn');
        if (!button || !productsGrid || !productsGrid.contains(button)) return;

        event.preventDefault();
        event.stopPropagation();

        const id = button.getAttribute('data-id');
        const product = getProducts().find((item) => String(item.id) === String(id));
        if (!product) return;

        CartManager.addItem(product, 1);
        document.dispatchEvent(new CustomEvent('cart:open'));
    }

    renderCategories(true);
    initProductsGrid(true);

    setTimeout(async () => {
        if (!window.SaborSubscriptions) return;

        const isClubMember = await window.SaborSubscriptions.isClubMember();
        if (!isClubMember) return;

        const badge = document.getElementById('club-member-badge');
        if (badge) badge.classList.remove('hidden');
    }, 100);

    document.addEventListener('products:updated', () => {
        renderCategories();
        initProductsGrid();
    });

    if (categoryFilters) {
        categoryFilters.addEventListener('click', handleCategoryClick);
    }

    if (productsGrid) {
        productsGrid.addEventListener('click', handleProductsGridClick);
    }

    if (searchInput) {
        let debounceTimer;
        searchInput.addEventListener('input', (event) => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                searchQuery = event.target.value.trim();
                filterProducts();
            }, 300);
        });
    }
});
