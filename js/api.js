/**
 * API.JS — Camada de dados: carrega JSONs com cache em memória
 */

const _cache = {};

async function loadJSON(path) {
    if (_cache[path]) return _cache[path];
    try {
        const res = await fetch(path);
        if (!res.ok) throw new Error(`HTTP ${res.status} ao carregar ${path}`);
        const data = await res.json();
        _cache[path] = data;
        return data;
    } catch (e) {
        console.warn('Erro ao carregar JSON:', path, e);
        return null;
    }
}

async function loadFounder()       { return loadJSON('data/fundadora.json'); }
async function loadHighlights()    { return loadJSON('data/destaques.json'); }
async function loadTestimonials()  { return loadJSON('data/depoimentos.json'); }
async function loadFAQ()           { return loadJSON('data/faq.json'); }
async function loadNeighborhoods() {
    const data = await loadJSON('data/bairros.json');
    if (!data) return null;
    // Normaliza o campo: usa 'bairro' como 'nome' para compatibilidade com cart.js
    return data.map(b => ({ ...b, nome: b.bairro || b.nome }));
}
async function loadDayMenu(day)    { return loadJSON(`data/${day}.json`); }

const CATEGORY_MAP = {
    sem_gluten:    'data/produtos-sem-gluten.json',
    sem_acucar:    'data/produtos-sem-acucar.json',
    sem_lactose:   'data/produtos-sem-lactose.json',
    vegetarianos:  'data/produtos-vegetarianos.json',
    veganos:       'data/produtos-veganos.json',
    tracos_gluten: 'data/produtos-tracos-gluten.json',
    tradicionais:  'data/produtos-tradicionais.json',
};
async function loadCategoryProducts(categoryId) {
    const path = CATEGORY_MAP[categoryId];
    if (!path) return null;
    return loadJSON(path);
}

/* ---- Utilitários ---- */
function formatPrice(value) {
    return 'R$ ' + Number(value).toFixed(2).replace('.', ',');
}

function generateStars(rating) {
    const r = Math.round(Math.max(0, Math.min(5, rating)));
    return '★'.repeat(r) + '☆'.repeat(5 - r);
}

function escapeHTML(str) {
    if (typeof str !== 'string') return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
