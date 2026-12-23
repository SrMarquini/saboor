// js/product.js

document.addEventListener('DOMContentLoaded', () => {
    const qtyMinusBtn = document.getElementById('qty-minus');
    const qtyPlusBtn = document.getElementById('qty-plus');
    const qtyInput = document.getElementById('qty-input');
    const addToCartBtn = document.getElementById('btn-add-to-cart');
    const urlParams = new URLSearchParams(window.location.search);
    const productSlug = urlParams.get('slug');
    const productId = urlParams.get('id');

    function renderProduct(product) {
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
        if (priceEl) priceEl.textContent = `R$ ${Number(product.price).toFixed(2).replace('.', ',')}`;

        const imgContainer = document.getElementById('product-image-container');
        if (imgContainer) {
            if (product.image && (product.image.startsWith('http') || product.image.startsWith('./'))) {
                imgContainer.style.backgroundImage = `url('${product.image}')`;
            } else {
                imgContainer.style.background = product.image || '';
            }
            imgContainer.innerHTML = '';

            if (product.tags && product.tags.includes('mais-pedido')) {
                imgContainer.innerHTML += '<div class="absolute top-6 left-6 bg-accent-primary text-text-on-accent text-xs font-bold uppercase tracking-wide px-3 py-1.5 rounded-sm shadow-md z-10">Mais Pedido</div>';
            }

            if (product.tags && product.tags.includes('novo')) {
                imgContainer.innerHTML += '<div class="absolute top-6 left-6 bg-status-success text-white text-xs font-bold uppercase tracking-wide px-3 py-1.5 rounded-sm shadow-md z-10">Novo</div>';
            }
        }

        const kcalEl = document.getElementById('macro-kcal');
        if (kcalEl && product.macros) kcalEl.textContent = product.macros.kcal;

        const proteinEl = document.getElementById('macro-protein');
        if (proteinEl && product.macros) proteinEl.textContent = `${product.macros.protein}g`;

        const carbsEl = document.getElementById('macro-carbs');
        if (carbsEl && product.macros) carbsEl.textContent = `${product.macros.carbs}g`;

        const fatEl = document.getElementById('macro-fat');
        if (fatEl && product.macros) fatEl.textContent = `${product.macros.fat || 0}g`;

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

        const currentAddToCartBtn = document.getElementById('btn-add-to-cart');
        if (currentAddToCartBtn) {
            const newBtn = currentAddToCartBtn.cloneNode(true);
            currentAddToCartBtn.parentNode.replaceChild(newBtn, currentAddToCartBtn);
            
            const originalText = newBtn.innerHTML;
            
            newBtn.addEventListener('click', () => {
                if (newBtn.disabled) return;
                newBtn.disabled = true;

                const qtyStr = document.getElementById('qty-input')?.value;
                const qty = parseInt(qtyStr, 10) || 1;
                CartManager.addItem(product, qty);
                document.dispatchEvent(new CustomEvent('cart:open'));

                newBtn.innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="animate-bounce inline-block align-middle mr-2">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                    <span class="align-middle">Adicionado!</span>
                `;
                newBtn.classList.add('bg-status-success', 'border-status-success');
                newBtn.classList.remove('btn-primary');

                setTimeout(() => {
                    newBtn.innerHTML = originalText;
                    newBtn.classList.remove('bg-status-success', 'border-status-success');
                    newBtn.classList.add('btn-primary');
                    newBtn.disabled = false;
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

            relatedSection.style.display = 'block';
            relatedGrid.innerHTML = related.map(item => ProductCardRenderer.createCardMarkup(item, {
                variant: 'compact',
                href: `./product.html?slug=${item.slug || item.id}`,
                linkLabel: 'Ver prato',
                showAction: false,
                showOriginalPrice: false,
                showFooter: true,
                showMacros: true
            })).join('');
            
            if (window.MotionEngine && typeof window.MotionEngine.updateReveals === 'function') {
                window.MotionEngine.updateReveals();
            }
        }
    }

    let product = productSlug
        ? AppData.products.find(item => item.slug === productSlug)
        : AppData.products.find(item => item.id === (productId || 'p1'));

    // BUG-008: flag para evitar redirecionamento prematuro
    let productRendered = false;

    if (product) {
        renderProduct(product);
        productRendered = true;
    } else if (window.AppData && window.AppData.isLoading) {
        // Wait for Supabase
    } else {
        window.location.href = './catalog.html';
    }

    document.addEventListener('products:updated', () => {
        const updated = productSlug
            ? AppData.products.find(item => item.slug === productSlug)
            : AppData.products.find(item => item.id === (productId || 'p1'));
            
        if (updated) {
            renderProduct(updated);
            productRendered = true;
        } else if (!window.AppData.isLoading && !productRendered) {
            // Só redireciona se nunca renderizou com sucesso
            window.location.href = './catalog.html';
        }
    });
});