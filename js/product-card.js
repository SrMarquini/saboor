// js/product-card.js

(() => {
    const TAG_CONFIG = {
        'Mais Pedido': { label: 'Mais pedido', tone: 'accent' },
        'Novo': { label: 'Novo', tone: 'success' },
        'Favorito': { label: 'Favorito', tone: 'neutral' },
        'Low Carb': { label: 'Low Carb', tone: 'neutral' },
        'Vegan': { label: 'Vegan', tone: 'neutral' },
        'Zero Açúcar': { label: 'Zero Açúcar', tone: 'neutral' },
        'Detox': { label: 'Detox', tone: 'neutral' }
    };

    const escapeHTML = (value = '') => String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const formatPrice = (value) => `R$ ${Number(value || 0).toFixed(2).replace('.', ',')}`;

    const getBadge = (product, explicitTag) => {
        const fallbackTag = Array.isArray(product.tags)
            ? product.tags.find(tag => TAG_CONFIG[tag])
            : null;
        const key = explicitTag || fallbackTag;
        return key ? TAG_CONFIG[key] : null;
    };

    const getMacroItems = (product, variant) => {
        const macros = product.macros || {};
        const items = [
            { label: 'Kcal', value: `${macros.kcal ?? '-'}` },
            { label: 'Prot', value: `${macros.protein ?? '-'}g`, accent: true },
            { label: 'Carb', value: `${macros.carbs ?? '-'}g` }
        ];

        if (variant !== 'compact') {
            items.push({ label: 'Gord', value: `${macros.fat ?? '-'}g` });
        }

        return items;
    };

    const renderMacros = (product, variant) => `
        <div class="product-teaser-card__macros">
            ${getMacroItems(product, variant).map(item => `
                <div class="product-teaser-card__macro">
                    <span class="product-teaser-card__macro-value${item.accent ? ' product-teaser-card__macro-value--accent' : ''}">${escapeHTML(item.value)}</span>
                    <span class="product-teaser-card__macro-label">${escapeHTML(item.label)}</span>
                </div>
            `).join('')}
        </div>
    `;

    const renderFooter = (product, options) => {
        const {
            href,
            linkLabel = 'Ver prato',
            showAction = false,
            showOriginalPrice = true,
            showFooter = true
        } = options;

        if (!showFooter) {
            return '';
        }

        return `
            <div class="product-teaser-card__footer">
                <div class="product-teaser-card__price-stack">
                    ${showOriginalPrice && product.originalPrice ? `<span class="product-teaser-card__price-original">${formatPrice(product.originalPrice)}</span>` : ''}
                    <span class="product-teaser-card__price">${formatPrice(product.price)}</span>
                </div>
                ${showAction ? `
                    <button type="button" class="product-teaser-card__action add-to-cart-btn" data-id="${escapeHTML(product.id)}" aria-label="Adicionar ${escapeHTML(product.name)}">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="12" y1="5" x2="12" y2="19"></line>
                            <line x1="5" y1="12" x2="19" y2="12"></line>
                        </svg>
                    </button>
                ` : href ? `
                    <span class="product-teaser-card__link">
                        ${escapeHTML(linkLabel)}
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M5 12h14"></path>
                            <path d="M12 5l7 7-7 7"></path>
                        </svg>
                    </span>
                ` : ''}
            </div>
        `;
    };

    const createCardMarkup = (product, options = {}) => {
        const {
            variant = 'default',
            className = '',
            href = '',
            imageSrc = '',
            imageAlt = '',
            description = product.shortDescription || product.description || '',
            showMacros = true,
            showAction = false,
            showOriginalPrice = true,
            showFooter = true,
            linkLabel,
            badgeTag
        } = options;

        const badge = getBadge(product, badgeTag);
        const tagName = href ? 'a' : 'article';
        const attrs = [
            `data-id="${escapeHTML(product.id)}"`,
            `data-category="${escapeHTML(product.category || 'todos')}"`,
            `data-name="${escapeHTML((product.name || '').toLowerCase())}"`,
            `data-tags="${escapeHTML((product.tags || []).join(' ')).toLowerCase()}"`,
            href ? `href="${escapeHTML(href)}"` : '',
            href ? `aria-label="Ver detalhes de ${escapeHTML(product.name)}"` : '',
            `class="product-teaser-card spotlight-card product-teaser-card--${escapeHTML(variant)}${className ? ` ${escapeHTML(className)}` : ''}"`
        ].filter(Boolean).join(' ');

        // Se imageSrc for definido nas opções, usa ele. Se não, verifica se product.image é uma URL.
        const finalImageSrc = imageSrc || (product.image && (product.image.startsWith('http') || product.image.startsWith('./')) ? product.image : '');
        
        // Se finalImageSrc for usado, removemos o background-style para não sobrepor.
        const mediaStyle = (!finalImageSrc && product.image) ? ` style="background: ${escapeHTML(product.image)}"` : '';
        
        const picture = finalImageSrc
            ? `<img src="${escapeHTML(finalImageSrc)}" alt="${escapeHTML(imageAlt || product.name)}" class="product-teaser-card__image" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='./assets/menu-card-fallback.svg';" />`
            : '';

        return `
            <${tagName} ${attrs}>
                <div class="product-teaser-card__media"${mediaStyle}>
                    ${badge ? `<span class="product-teaser-card__badge product-teaser-card__badge--${escapeHTML(badge.tone)}">${escapeHTML(badge.label)}</span>` : ''}
                    ${picture}
                    <div class="product-teaser-card__shade"></div>
                </div>
                <div class="product-teaser-card__body">
                    <div class="product-teaser-card__header">
                        <h3 class="product-teaser-card__title line-clamp-2" title="${escapeHTML(product.name)}">${escapeHTML(product.name)}</h3>
                    </div>
                    <p class="product-teaser-card__description line-clamp-2" title="${escapeHTML(description)}">${escapeHTML(description)}</p>
                    ${showMacros ? renderMacros(product, variant) : ''}
                    ${renderFooter(product, { href, linkLabel, showAction, showOriginalPrice, showFooter })}
                </div>
            </${tagName}>
        `;
    };

    window.ProductCardRenderer = {
        createCardMarkup,
        formatPrice
    };
})();
