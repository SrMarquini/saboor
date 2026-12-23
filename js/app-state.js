// js/mock-data.js

const CATEGORIES = [
    { id: 'todos', label: 'Todos' },
    { id: 'prato-principal', label: 'Pratos Principais' },
    { id: 'acompanhamento', label: 'Acompanhamentos' },
    { id: 'sobremesa', label: 'Sobremesas' },
    { id: 'bebida', label: 'Bebidas' }
];

const PRODUCTS = [];

const ORDERS = [];

// Simple Global State Management for the App
window.AppData = {
    products: [...PRODUCTS],
    categories: [...CATEGORIES],
    orders: [...ORDERS],
    isLoading: true // FASE 4: Controle do Skeleton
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
        // Envia o vetor formatado mais recente
        const event = new CustomEvent('cart:updated', { detail: { items: this.getItems() } });
        document.dispatchEvent(event);
    },

    getHydratedItems() {
        return this.items.map(item => {
            const liveProduct = window.AppData?.products?.find(p => p.id === item.id);
            if (liveProduct) {
                return {
                    ...item,
                    name: liveProduct.name,
                    price: Number(liveProduct.price) || 0,
                    image: liveProduct.image || item.image,
                    category: liveProduct.category || item.category
                };
            }
            return item; 
        });
    },

    getItems() {
        // Retorna sempre hidratado para prevenir preços defasados e fantasmas
        return this.getHydratedItems();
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
        // Usa getHydratedItems para garantir cálculo com o preço atual do banco
        return this.getHydratedItems().reduce((total, item) => {
            return total + ((Number(item.price) || 0) * (Number(item.qty) || 0));
        }, 0);
    },

    getCount() {
        return this.items.reduce((count, item) => count + (Number(item.qty) || 0), 0);
    }
};

// Initialize Cart on Load
CartManager.init();

// FASE 3: Ensures Cart syncs after DB products finish loading
document.addEventListener('products:updated', () => {
    // BUG-007: Re-sanitiza os itens com dados reais do DB (nomes, preços, imagens corretas)
    CartManager.items = CartManager.sanitizeItems(CartManager.items);
    CartManager.save(); // persiste versão corrigida e dispara cart:updated
});
