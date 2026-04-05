// js/supabase-products.js
// Busca produtos do Supabase e hidrata window.AppData
// Dispatcha 'products:updated' após carregamento para que as páginas re-renderizem.

const CATEGORY_LABELS = {
    'prato_principal': 'Pratos Principais',
    'acompanhamento':  'Acompanhamentos',
    'sobremesa':       'Sobremesas',
    'bebida':          'Bebidas'
};

function _mapProductRow(row) {
    return {
        id:               row.id,
        slug:             row.slug,
        name:             row.name,
        category:         row.category,
        description:      row.description || '',
        shortDescription: row.short_description || '',
        price:            parseFloat(row.price),
        originalPrice:    row.original_price ? parseFloat(row.original_price) : null,
        macros:           {
            kcal: row.macros?.kcal,
            protein: row.macros?.protein_g || row.macros?.protein,
            carbs: row.macros?.carbs_g || row.macros?.carbs,
            fat: row.macros?.fat_g || row.macros?.fat
        },
        tags:             row.tags || [],
        image:            row.image || 'linear-gradient(135deg, #2E201B, #16100D)',
        active:           row.active !== false
    };
}

window.fetchProductsFromDB = async function () {
    if (!window.supabaseClient) {
        if (window.AppData) window.AppData.isLoading = false;
        document.dispatchEvent(new CustomEvent('products:updated'));
        return; // fallback silencioso para mock
    }

    try {
        const { data, error } = await window.supabaseClient
            .from('products')
            .select('*')
            .order('created_at', { ascending: true });

        if (error) {
            console.warn('[Sabôor] Erro ao buscar produtos do Supabase. Usando mock.', error.message);
            if (window.AppData) window.AppData.isLoading = false;
            document.dispatchEvent(new CustomEvent('products:updated'));
            return;
        }

        if (!data || data.length === 0) {
            console.warn('[Sabôor] Nenhum produto no DB. Mantendo mock.');
            if (window.AppData) window.AppData.isLoading = false;
            document.dispatchEvent(new CustomEvent('products:updated'));
            return;
        }

        // Hidrata AppData com dados reais
        if (!window.AppData) window.AppData = {};
        window.AppData.isLoading = false;
        window.AppData.products = data.map(_mapProductRow);

        // Recria categorias a partir dos dados reais
        const usedCats = [...new Set(data.map(p => p.category))].filter(Boolean);
        window.AppData.categories = [
            { id: 'todos', label: 'Todos' },
            ...usedCats.map(id => ({ id, label: CATEGORY_LABELS[id] || id }))
        ];

        // Notifica todas as páginas que podem re-renderizar
        document.dispatchEvent(new CustomEvent('products:updated'));

        if (window.AppLog) window.AppLog.info('[Supabase] Produtos carregados do DB:', data.length);
    } catch (err) {
        console.error('[Sabôor] Falha crítica ao buscar produtos:', err);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.fetchProductsFromDB();
});
