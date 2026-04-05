// js/app-state.js

// Bootstrap global de dados usados pelo front.

const INITIAL_CATEGORIES = [
    { id: 'todos', label: 'Todos' },
    { id: 'prato-principal', label: 'Pratos Principais' },
    { id: 'acompanhamento', label: 'Acompanhamentos' },
    { id: 'sobremesa', label: 'Sobremesas' },
    { id: 'bebida', label: 'Bebidas' }
];

const INITIAL_PRODUCTS = [];

const INITIAL_ORDERS = [];

window.AppData = {
    products: [...INITIAL_PRODUCTS],
    categories: [...INITIAL_CATEGORIES],
    orders: [...INITIAL_ORDERS],
    isLoading: true
};

// Estado do carrinho compartilhado entre as paginas.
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

    serializeItems(list) {
        if (!Array.isArray(list)) return '[]';

        return JSON.stringify(list.map(item => ({
            id: item?.id || null,
            name: item?.name || '',
            price: Number(item?.price) || 0,
            image: item?.image || '',
            qty: Number(item?.qty) || 0,
            category: item?.category || ''
        })));
    },

    init() {
        if (window.AppLog) window.AppLog.info('Initializing CartManager');
        try {
            const stored = localStorage.getItem(this.STORAGE_KEY);
            this.items = stored ? this.sanitizeItems(JSON.parse(stored)) : [];
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.items));
        } catch (e) {
            if (window.AppLog) window.AppLog.error('CartManager: Falha ao ler localStorage. Carrinho reiniciado nesta sessão.', e);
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
        return this.getHydratedItems().reduce((total, item) => {
            return total + ((Number(item.price) || 0) * (Number(item.qty) || 0));
        }, 0);
    },

    getCount() {
        return this.items.reduce((count, item) => count + (Number(item.qty) || 0), 0);
    }
};

CartManager.init();

// Rehidrata itens salvos quando a lista real de produtos fica disponivel.
document.addEventListener('products:updated', () => {
    const hydratedItems = CartManager.sanitizeItems(CartManager.items);
    const currentSignature = CartManager.serializeItems(CartManager.items);
    const nextSignature = CartManager.serializeItems(hydratedItems);

    if (currentSignature === nextSignature) return;

    CartManager.items = hydratedItems;
    CartManager.save(); // persiste versão corrigida e dispara cart:updated
});
