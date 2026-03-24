// js/product.js

document.addEventListener('DOMContentLoaded', () => {
    const qtyMinusBtn = document.getElementById('qty-minus');
    const qtyPlusBtn = document.getElementById('qty-plus');
    const qtyInput = document.getElementById('qty-input');
    const addToCartBtn = document.getElementById('btn-add-to-cart');
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id') || 'p1';
    const product = AppData.products.find(item => item.id === productId);

    if (!product) {
        window.location.href = './catalog.html';
        return;
    }

    document.title = `${product.name} | SABÔR`;

    const categoryEl = document.getElementById('product-category');
    if (categoryEl) categoryEl.textContent = product.category.replace('-', ' ');

    const nameEl = document.getElementById('product-name');
    if (nameEl) nameEl.textContent = product.name;

    const shortDescEl = document.getElementById('product-short-desc');
    if (shortDescEl) shortDescEl.textContent = product.shortDescription;

    const descEl = document.getElementById('product-desc');
    if (descEl) descEl.textContent = product.description || product.shortDescription;

    const priceEl = document.getElementById('product-price');
    if (priceEl) priceEl.textContent = `R$ ${product.price.toFixed(2).replace('.', ',')}`;

    const imgContainer = document.getElementById('product-image-container');
    if (imgContainer) {
        imgContainer.style.background = product.image;
        imgContainer.innerHTML = '';

        if (product.tags.includes('mais-pedido')) {
            imgContainer.innerHTML += '<div class="absolute top-6 left-6 bg-accent-primary text-text-on-accent text-xs font-bold uppercase tracking-wide px-3 py-1.5 rounded-sm shadow-md z-10">Mais Pedido</div>';
        }

        if (product.tags.includes('novo')) {
            imgContainer.innerHTML += '<div class="absolute top-6 left-6 bg-status-success text-white text-xs font-bold uppercase tracking-wide px-3 py-1.5 rounded-sm shadow-md z-10">Novo</div>';
        }
    }

    const kcalEl = document.getElementById('macro-kcal');
    if (kcalEl) kcalEl.textContent = product.macros.kcal;

    const proteinEl = document.getElementById('macro-protein');
    if (proteinEl) proteinEl.textContent = `${product.macros.protein}g`;

    const carbsEl = document.getElementById('macro-carbs');
    if (carbsEl) carbsEl.textContent = `${product.macros.carbs}g`;

    const fatEl = document.getElementById('macro-fat');
    if (fatEl) fatEl.textContent = `${product.macros.fat || 0}g`;

    if (qtyMinusBtn && qtyPlusBtn && qtyInput) {
        qtyMinusBtn.addEventListener('click', () => {
            const current = parseInt(qtyInput.value, 10) || 1;
            if (current > 1) qtyInput.value = current - 1;
        });

        qtyPlusBtn.addEventListener('click', () => {
            const current = parseInt(qtyInput.value, 10) || 1;
            qtyInput.value = current + 1;
        });

        qtyInput.addEventListener('change', (e) => {
            const value = parseInt(e.target.value, 10);
            if (!Number.isFinite(value) || value < 1) {
                e.target.value = 1;
            }
        });
    }

    if (addToCartBtn) {
        addToCartBtn.addEventListener('click', () => {
            const qty = parseInt(qtyInput ? qtyInput.value : 1, 10) || 1;
            CartManager.addItem(product, qty);
            document.dispatchEvent(new CustomEvent('cart:open'));

            const originalText = addToCartBtn.innerHTML;
            addToCartBtn.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="animate-bounce">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                Adicionado!
            `;
            addToCartBtn.classList.add('bg-status-success', 'border-status-success');
            addToCartBtn.classList.remove('btn-primary');

            setTimeout(() => {
                if (!addToCartBtn.classList.contains('bg-status-success')) return;
                addToCartBtn.innerHTML = originalText;
                addToCartBtn.classList.remove('bg-status-success', 'border-status-success');
                addToCartBtn.classList.add('btn-primary');
            }, 2000);
        });
    }

    const relatedGrid = document.getElementById('related-products-grid');
    const relatedSection = document.getElementById('related-products-section');

    if (relatedGrid && relatedSection && window.ProductCardRenderer) {
        const related = AppData.products
            .filter(item => item.category === product.category && item.id !== product.id && item.active)
            .slice(0, 4);

        if (related.length === 0) {
            relatedSection.style.display = 'none';
            return;
        }

        relatedGrid.innerHTML = related.map(item => ProductCardRenderer.createCardMarkup(item, {
            variant: 'compact',
            href: `./product.html?id=${item.id}`,
            linkLabel: 'Ver prato',
            showAction: false,
            showOriginalPrice: false,
            showFooter: true,
            showMacros: true
        })).join('');
    }
});