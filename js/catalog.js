// js/catalog.js

document.addEventListener('DOMContentLoaded', () => {
    const productsGrid = document.getElementById('products-grid');
    const categoryFilters = document.getElementById('category-filters');
    const searchInput = document.getElementById('search-input');
    const emptyState = document.getElementById('empty-state');

    let currentCategory = 'todos';
    let searchQuery = '';

    renderCategories();
    renderProducts();

    function renderCategories() {
        if (!categoryFilters) return;

        categoryFilters.innerHTML = AppData.categories.map(cat => `
            <button
                class="category-btn whitespace-nowrap px-5 py-2 rounded-full text-sm font-medium transition-colors border ${cat.id === currentCategory ? 'bg-accent-primary text-text-on-accent border-transparent' : 'bg-surface-card text-text-muted border-[rgba(240,235,229,0.08)] hover:bg-[rgba(240,235,229,0.04)] hover:text-text-primary'}"
                data-id="${cat.id}"
            >
                ${cat.label}
            </button>
        `).join('');

        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                currentCategory = e.currentTarget.getAttribute('data-id');
                renderCategories();
                renderProducts();
            });
        });
    }

    function renderProducts() {
        if (!productsGrid || !emptyState || !window.ProductCardRenderer) return;

        let filtered = AppData.products.filter(product => product.active);

        if (currentCategory !== 'todos') {
            filtered = filtered.filter(product => product.category === currentCategory);
        }

        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(product =>
                product.name.toLowerCase().includes(query) ||
                product.description.toLowerCase().includes(query) ||
                product.tags.some(tag => tag.toLowerCase().includes(query))
            );
        }

        if (filtered.length === 0) {
            productsGrid.innerHTML = '';
            productsGrid.classList.add('hidden');
            emptyState.classList.remove('hidden');
            emptyState.classList.add('flex');
            return;
        }

        productsGrid.classList.remove('hidden');
        emptyState.classList.add('hidden');
        emptyState.classList.remove('flex');

        productsGrid.innerHTML = filtered.map(product => ProductCardRenderer.createCardMarkup(product, {
            variant: 'default',
            className: 'reveal reveal-delay-2',
            showAction: true,
            showOriginalPrice: true,
            showFooter: true,
            showMacros: true
        })).join('');

        productsGrid.querySelectorAll('.add-to-cart-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                const product = AppData.products.find(item => item.id === id);
                if (!product) return;

                CartManager.addItem(product, 1);
                document.dispatchEvent(new CustomEvent('cart:open'));
            });
        });
    }

    if (searchInput) {
        let debounceTimer;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                searchQuery = e.target.value.trim();
                renderProducts();
            }, 300);
        });
    }
});