// js/index-featured-products.js
// Usa IDs reais do Supabase; cards são links para product.html?slug=X

function renderFeaturedProducts() {
    const featuredGrid = document.getElementById('featured-products-grid');
    if (!featuredGrid || !window.ProductCardRenderer || !window.AppData) return;

    if (window.AppData.isLoading) {
        // Opcional: inserir skeleton aqui se quiser
        return;
    }

    const featuredSlugs = ['lasanha-bolonhesa-fit', 'parmegiana-magica', 'strogonoff-classico'];
    
    const featuredCards = featuredSlugs
        .map(slug => {
            const product = window.AppData.products.find(p => p.slug === slug || p.id === slug);
            if (!product) return null;
            return { ...product, imageSrc: product.image || '', imageAlt: product.name };
        })
        .filter(Boolean);

    // Se ainda não carregou os produtos ou encontrou 0, saia
    if (featuredCards.length === 0) return;

    featuredGrid.innerHTML = featuredCards.map((product, index) => ProductCardRenderer.createCardMarkup(product, {
        variant: 'featured',
        href: `./product.html?slug=${encodeURIComponent(product.slug || product.id)}`,
        className: index === 0 ? 'reveal' : `reveal reveal-delay-${index}`,
        imageSrc: product.imageSrc,
        imageAlt: product.imageAlt,
        showAction: false,
        showOriginalPrice: false,
        showFooter: true,
        showMacros: true
    })).join('');

    // Re-init Spotlight effect on newly rendered featured cards
    if (window.RBEffects) window.RBEffects.initSpotlightCards();

    // FIX: As cards são injetadas DEPOIS do IntersectionObserver ter rodado,
    // elas nunca recebem a classe 'visible' automaticamente.
    // Força a visibilidade após um frame para que o browser registre o DOM.
    requestAnimationFrame(() => {
        featuredGrid.querySelectorAll('.reveal, .reveal-up, .reveal-scale').forEach(el => {
            el.classList.add('visible');
        });
        // Notifica o MotionEngine caso ele precise re-escanear
        if (window.MotionEngine && typeof window.MotionEngine.updateReveals === 'function') {
            window.MotionEngine.updateReveals();
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    // Renderiza inicialmente (pode estar vazio ou com mock)
    renderFeaturedProducts();
});

// Re-renderiza quando o Supabase terminar de carregar os dados reais
document.addEventListener('products:updated', () => {
    renderFeaturedProducts();
});