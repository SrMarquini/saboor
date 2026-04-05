// js/product.js

document.addEventListener('DOMContentLoaded', () => {
    const qtyMinusBtn = document.getElementById('qty-minus');
    const qtyPlusBtn = document.getElementById('qty-plus');
    const qtyInput = document.getElementById('qty-input');
    const qtyValue = document.getElementById('qty-value');
    const breadcrumbCurrent = document.getElementById('breadcrumb-current');
    const categoryBadgeEl = document.getElementById('product-badge-category');
    const nameEl = document.getElementById('product-name');
    const shortDescEl = document.getElementById('product-short-desc');
    const descEl = document.getElementById('product-description');
    const priceEl = document.getElementById('product-price');
    const weightEl = document.getElementById('product-weight');
    const mainImageEl = document.getElementById('product-main-image');
    const relatedGrid = document.getElementById('related-products-grid');
    const relatedSection = document.getElementById('related-products-section');
    const urlParams = new URLSearchParams(window.location.search);
    const productSlug = urlParams.get('slug');
    const productId = urlParams.get('id');

    const humanizeCategory = (value = '') => String(value)
        .replace(/[_-]+/g, ' ')
        .trim();

    const getQty = () => {
        const parsed = parseInt(qtyInput?.value, 10);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    };

    const syncQtyUI = (nextQty) => {
        const qty = Number.isFinite(nextQty) && nextQty > 0 ? nextQty : 1;
        if (qtyInput) qtyInput.value = String(qty);
        if (qtyValue) qtyValue.textContent = String(qty);
        return qty;
    };

    const setMainImage = (product) => {
        if (!mainImageEl) return;

        const imageValue = typeof product.image === 'string' ? product.image.trim() : '';
        const imageHost = mainImageEl.parentElement;
        const isImageUrl = /^(https?:|\.\/|\/|data:image\/)/i.test(imageValue);

        if (imageHost) {
            imageHost.style.background = '';
            imageHost.style.backgroundImage = '';
        }

        if (isImageUrl) {
            mainImageEl.src = imageValue;
            mainImageEl.alt = product.name || 'Produto SABÔOR';
            mainImageEl.style.display = '';
            mainImageEl.onerror = () => {
                mainImageEl.onerror = null;
                mainImageEl.src = './assets/menu-card-fallback.svg';
            };
            return;
        }

        mainImageEl.removeAttribute('src');
        mainImageEl.alt = product.name || 'Produto SABÔOR';
        mainImageEl.style.display = 'none';
        if (imageHost) {
            imageHost.style.background = imageValue || 'linear-gradient(135deg, #2E201B, #16100D)';
        }
    };

    syncQtyUI(getQty());

    if (qtyMinusBtn && qtyPlusBtn && qtyInput) {
        qtyMinusBtn.addEventListener('click', () => {
            syncQtyUI(getQty() - 1);
        });

        qtyPlusBtn.addEventListener('click', () => {
            syncQtyUI(getQty() + 1);
        });

        qtyInput.addEventListener('change', (e) => {
            syncQtyUI(parseInt(e.target.value, 10));
        });
    }

    function renderProduct(product) {
        document.title = `${product.name} | SABÔOR`;

        const categoryLabel = humanizeCategory(product.category || 'prato');
        const bodyDescription = product.description || product.shortDescription || '';
        const shortDescription = product.shortDescription || bodyDescription;
        const macros = product.macros || {};

        if (breadcrumbCurrent) breadcrumbCurrent.textContent = product.name;
        if (categoryBadgeEl) categoryBadgeEl.textContent = categoryLabel;
        if (nameEl) nameEl.textContent = product.name;

        if (shortDescEl) {
            shortDescEl.textContent = shortDescription;
            shortDescEl.style.display = shortDescription ? '' : 'none';
        }

        if (descEl) descEl.textContent = bodyDescription;
        if (priceEl) priceEl.textContent = `R$ ${Number(product.price).toFixed(2).replace('.', ',')}`;

        if (weightEl) {
            const rawWeight = product.weight ?? product.weight_g ?? product.grams;
            const parsedWeight = Number(rawWeight);
            weightEl.textContent = Number.isFinite(parsedWeight) && parsedWeight > 0
                ? `${parsedWeight}g`
            : 'Peso não informado';
        }

        setMainImage(product);

        const kcalEl = document.getElementById('macro-kcal');
        if (kcalEl) kcalEl.textContent = macros.kcal ?? '-';

        const proteinEl = document.getElementById('macro-prot');
        if (proteinEl) proteinEl.textContent = `${macros.protein ?? 0}g`;

        const carbsEl = document.getElementById('macro-carbs');
        if (carbsEl) carbsEl.textContent = `${macros.carbs ?? 0}g`;

        const fatEl = document.getElementById('macro-fat');
        if (fatEl) fatEl.textContent = `${macros.fat ?? 0}g`;

        const currentAddToCartBtn = document.getElementById('btn-add-to-cart');
        if (currentAddToCartBtn) {
            const newBtn = currentAddToCartBtn.cloneNode(true);
            currentAddToCartBtn.parentNode.replaceChild(newBtn, currentAddToCartBtn);

            const originalText = newBtn.innerHTML;

            newBtn.addEventListener('click', () => {
                if (newBtn.disabled) return;
                newBtn.disabled = true;

                CartManager.addItem(product, getQty());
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

    let productRendered = false;

    if (product) {
        renderProduct(product);
        productRendered = true;
    } else if (window.AppData && window.AppData.isLoading) {
        // wait for hydration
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
            window.location.href = './catalog.html';
        }
    });
});
