// js/index-featured-products.js

document.addEventListener('DOMContentLoaded', () => {
    const featuredGrid = document.getElementById('featured-products-grid');
    if (!featuredGrid || !window.ProductCardRenderer) return;

    const featuredCards = [
        {
            id: 'home-lasagna',
            name: 'Lasanha Bolonhesa Fit',
            price: 34,
            image: 'linear-gradient(135deg, #2E201B, #16100D)',
            shortDescription: 'Massa fresca caseira, molho de tomate rústico, carne magra (patinho) e queijo muçarela light.',
            macros: { kcal: 420, protein: 38, carbs: 45, fat: 10 },
            tags: ['mais-pedido'],
            imageSrc: 'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            imageAlt: 'Lasanha Bolonhesa Fit'
        },
        {
            id: 'home-parmegiana',
            name: 'Parmegiana Mágica',
            price: 32,
            image: 'linear-gradient(135deg, #2E201B, #16100D)',
            shortDescription: 'Assada no forno, casquinha crocante e muito queijo.',
            macros: { kcal: 380, protein: 42, carbs: 25, fat: 12 },
            tags: [],
            imageSrc: 'https://images.unsplash.com/photo-1594970719739-29c395f54394?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            imageAlt: 'Parmegiana Mágica'
        },
        {
            id: 'home-estrogonofe',
            name: 'Estrogonofe Frango',
            price: 38,
            image: 'linear-gradient(135deg, #2E201B, #16100D)',
            shortDescription: 'Creme de ricota fresco e cogumelos Paris inteiros.',
            macros: { kcal: 320, protein: 35, carbs: 15, fat: 14 },
            tags: [],
            imageSrc: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            imageAlt: 'Estrogonofe Frango'
        }
    ];

    featuredGrid.innerHTML = featuredCards.map((product, index) => ProductCardRenderer.createCardMarkup(product, {
        variant: 'featured',
        className: index === 0 ? 'reveal' : `reveal reveal-delay-${index}`,
        imageSrc: product.imageSrc,
        imageAlt: product.imageAlt,
        showAction: false,
        showOriginalPrice: false,
        showFooter: true,
        showMacros: true
    })).join('');
});