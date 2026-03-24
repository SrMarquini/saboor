// js/mock-data.js

const CATEGORIES = [
    { id: 'todos', label: 'Todos' },
    { id: 'prato-principal', label: 'Pratos Principais' },
    { id: 'acompanhamento', label: 'Acompanhamentos' },
    { id: 'sobremesa', label: 'Sobremesas' },
    { id: 'bebida', label: 'Bebidas' }
];

const PRODUCTS = [
    {
        id: 'p1',
        name: 'Lasanha Bolonhesa Fit',
        slug: 'lasanha-bolonhesa-fit',
        description: 'Massa fresca caseira, molho de tomate rústico, carne magra (patinho) e queijo muçarela light.',
        shortDescription: 'Massa fresca, molho rústico e carne magra.',
        category: 'prato-principal',
        price: 38.90,
        originalPrice: 42.00,
        image: 'linear-gradient(135deg, #2E201B, #16100D)',
        macros: { kcal: 420, protein: 38, carbs: 45, fat: 12 },
        tags: ['mais-pedido'],
        active: true,
        createdAt: '2026-01-01T10:00:00Z'
    },
    {
        id: 'p2',
        name: 'Strogonoff Clássico',
        slug: 'strogonoff-classico',
        description: 'Frango em cubos, creme de ricota fresco e cogumelos Paris inteiros. Acompanha arroz integral soltinho.',
        shortDescription: 'Creme de ricota fresco e cogumelos Paris inteiros.',
        category: 'prato-principal',
        price: 34.50,
        image: 'linear-gradient(135deg, #2E201B, #16100D)',
        macros: { kcal: 380, protein: 32, carbs: 30, fat: 14 },
        tags: ['favorito'],
        active: true,
        createdAt: '2026-01-02T10:00:00Z'
    },
    {
        id: 'p3',
        name: 'Parmegiana Mágica',
        slug: 'parmegiana-magica',
        description: 'Assada no forno, casquinha crocante e muito queijo. Feita com filé de frango suculento e molho de tomate pelati.',
        shortDescription: 'Assada no forno, casquinha crocante e muito queijo.',
        category: 'prato-principal',
        price: 36.90,
        image: 'linear-gradient(135deg, #2E201B, #16100D)',
        macros: { kcal: 380, protein: 42, carbs: 25, fat: 11 },
        tags: [],
        active: true,
        createdAt: '2026-01-03T10:00:00Z'
    },
    {
        id: 'p4',
        name: 'Escondidinho de Costela',
        slug: 'escondidinho-costela',
        description: 'Purê de abóbora cabotiá sedoso com costela bovina desfiada, temperada com ervas finas.',
        shortDescription: 'Purê de abóbora cabotiá sedoso com costela desfiada.',
        category: 'prato-principal',
        price: 39.90,
        image: 'linear-gradient(135deg, #2E201B, #16100D)',
        macros: { kcal: 340, protein: 30, carbs: 20, fat: 15 },
        tags: ['novo'],
        active: true,
        createdAt: '2026-01-04T10:00:00Z'
    },
    {
        id: 'p5',
        name: 'Frango ao Curry',
        slug: 'frango-curry',
        description: 'Cubos de frango ao molho de curry suave com leite de coco. Acompanha arroz de couve-flor.',
        shortDescription: 'Molho de curry suave com leite de coco e frango.',
        category: 'prato-principal',
        price: 32.90,
        image: 'linear-gradient(135deg, #2E201B, #16100D)',
        macros: { kcal: 350, protein: 35, carbs: 15, fat: 16 },
        tags: ['low-carb'],
        active: true,
        createdAt: '2026-01-05T10:00:00Z'
    },
    {
        id: 'p6',
        name: 'Purê de Batata Doce Rosa',
        slug: 'pure-batata-doce',
        description: 'Purê cremoso de batata doce rosada, finalizado com um toque de azeite e noz-moscada.',
        shortDescription: 'Purê cremoso com um toque de azeite extra virgem.',
        category: 'acompanhamento',
        price: 12.90,
        image: 'linear-gradient(135deg, #2E201B, #16100D)',
        macros: { kcal: 180, protein: 3, carbs: 40, fat: 2 },
        tags: ['vegan'],
        active: true,
        createdAt: '2026-01-06T10:00:00Z'
    },
    {
        id: 'p7',
        name: 'Mix de Legumes Assados',
        slug: 'mix-legumes',
        description: 'Brócolis, cenoura, abobrinha e cebola roxa assados com ervas de provence.',
        shortDescription: 'Legumes frescos assados com ervas.',
        category: 'acompanhamento',
        price: 14.50,
        image: 'linear-gradient(135deg, #2E201B, #16100D)',
        macros: { kcal: 90, protein: 4, carbs: 15, fat: 3 },
        tags: ['vegan', 'low-carb'],
        active: true,
        createdAt: '2026-01-07T10:00:00Z'
    },
    {
        id: 'p8',
        name: 'Brownie Dark 70%',
        slug: 'brownie-dark',
        description: 'Brownie denso e úmido feito com chocolate 70% cacau, farinha de amêndoas e adoçado com eritritol.',
        shortDescription: 'Chocolate 70% cacau e zero açúcar.',
        category: 'sobremesa',
        price: 16.90,
        image: 'linear-gradient(135deg, #2E201B, #16100D)',
        macros: { kcal: 220, protein: 6, carbs: 12, fat: 18 },
        tags: ['zero-açúcar'],
        active: true,
        createdAt: '2026-01-08T10:00:00Z'
    },
    {
        id: 'p9',
        name: 'Cheesecake Desconstruída',
        slug: 'cheesecake-frutas-vermelhas',
        description: 'Creme de queijo leve com geleia artesanal de frutas vermelhas sem açúcar.',
        shortDescription: 'Creme leve com geleia artesanal de frutas.',
        category: 'sobremesa',
        price: 18.50,
        image: 'linear-gradient(135deg, #2E201B, #16100D)',
        macros: { kcal: 190, protein: 8, carbs: 15, fat: 11 },
        tags: [],
        active: true,
        createdAt: '2026-01-09T10:00:00Z'
    },
    {
        id: 'p10',
        name: 'Kombucha de Morango & Hibisco',
        slug: 'kombucha-morango',
        description: 'Bebida probiótica gaseificada naturalmente, sabor morango e hibisco.',
        shortDescription: 'Bebida probiótica levemente gaseificada.',
        category: 'bebida',
        price: 14.90,
        image: 'linear-gradient(135deg, #2E201B, #16100D)',
        macros: { kcal: 45, protein: 0, carbs: 11, fat: 0 },
        tags: ['vegan'],
        active: true,
        createdAt: '2026-01-10T10:00:00Z'
    },
    {
        id: 'p11',
        name: 'Suco Verde Prensado a Frio',
        slug: 'suco-verde',
        description: 'Maçã verde, pepino, couve, limão e gengibre. Sem adição de água ou açúcar.',
        shortDescription: 'Maçã, pepino, couve, limão e gengibre.',
        category: 'bebida',
        price: 15.90,
        image: 'linear-gradient(135deg, #2E201B, #16100D)',
        macros: { kcal: 95, protein: 2, carbs: 22, fat: 0 },
        tags: ['detox'],
        active: true,
        createdAt: '2026-01-11T10:00:00Z'
    }
];

const ORDERS = [
    {
        id: '#SBR-9843',
        date: '2026-03-02T14:30:00Z',
        status: 'entregue', // 'preparo', 'caminho', 'entregue'
        total: 58.40,
        items: [
            { name: 'Lasanha Bolonhesa Fit', qty: 1, price: 38.90, image: 'linear-gradient(135deg, #2E201B, #16100D)' },
            { name: 'Kombucha de Morango & Hibisco', qty: 1, price: 14.90, image: 'linear-gradient(135deg, #2E201B, #16100D)' }
        ]
    },
    {
        id: '#SBR-9901',
        date: new Date().toISOString(), // Today
        status: 'preparo',
        total: 34.50,
        items: [
            { name: 'Strogonoff Clássico', qty: 1, price: 34.50, image: 'linear-gradient(135deg, #2E201B, #16100D)' }
        ]
    }
];

// Simple Global State Management for the App
window.AppData = {
    products: [...PRODUCTS],
    categories: [...CATEGORIES],
    orders: [...ORDERS]
};

// Cart Manager Singleton
window.CartManager = {
    STORAGE_KEY: 'sabor_cart',
    items: [],

    normalizeItem(raw = {}) {
        const product = window.AppData?.products?.find(p => p.id === raw.id);
        const parsedQty = parseInt(raw.qty, 10);
        const parsedPrice = Number(raw.price);

        const id = raw.id || product?.id || null;
        if (!id) return null;

        return {
            id,
            name: raw.name || product?.name || 'Produto',
            price: Number.isFinite(parsedPrice) ? parsedPrice : Number(product?.price) || 0,
            image: raw.image || product?.image || 'linear-gradient(135deg, #2E201B, #16100D)',
            qty: Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 1,
            category: raw.category || product?.category || 'outros'
        };
    },

    sanitizeItems(list) {
        if (!Array.isArray(list)) return [];
        return list
            .map(item => this.normalizeItem(item))
            .filter(Boolean);
    },

    init() {
        if (window.AppLog) window.AppLog.info('Initializing CartManager');
        try {
            const stored = localStorage.getItem(this.STORAGE_KEY);
            this.items = stored ? this.sanitizeItems(JSON.parse(stored)) : [];
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.items));
        } catch (e) {
            if (window.AppLog) window.AppLog.error('CartManager: Falha ao ler localStorage. Usando memoria volatile.', e);
            this.items = [];
        }
    },

    save() {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.items));
        } catch (e) {
            if (window.AppLog) window.AppLog.warn('CartManager: Não foi possível salvar no localStorage (quota/private mode).', e);
        }
        this.emitUpdate();
    },

    emitUpdate() {
        const event = new CustomEvent('cart:updated', { detail: { items: this.items } });
        document.dispatchEvent(event);
    },

    getItems() {
        return this.items;
    },

    addItem(product, qty = 1) {
        if (!product || !product.id) return;

        const parsedQty = parseInt(qty, 10);
        const qtyToAdd = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 1;

        const existing = this.items.find(item => item.id === product.id);
        if (existing) {
            existing.qty += qtyToAdd;
        } else {
            const normalized = this.normalizeItem({ ...product, qty: qtyToAdd });
            if (normalized) this.items.push(normalized);
        }
        this.save();
    },

    updateQty(productId, qty) {
        const index = this.items.findIndex(item => item.id === productId);
        if (index !== -1) {
            const parsedQty = parseInt(qty, 10);
            if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
                this.items.splice(index, 1);
            } else {
                this.items[index].qty = parsedQty;
            }
            this.save();
        }
    },

    removeItem(productId) {
        this.items = this.items.filter(item => item.id !== productId);
        this.save();
    },

    clear() {
        this.items = [];
        this.save();
    },

    getTotal() {
        return this.items.reduce((total, item) => {
            return total + ((Number(item.price) || 0) * (Number(item.qty) || 0));
        }, 0);
    },

    getCount() {
        return this.items.reduce((count, item) => count + (Number(item.qty) || 0), 0);
    }
};

// Initialize Cart on Load
CartManager.init();
