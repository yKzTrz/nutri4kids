/**
 * APP.JS — Orquestrador principal do Nutri4Kids
 * Carrega dados dos JSONs e renderiza todas as seções
 */

/* ---- Carrossel de produtos ---- */
let carouselScrollPos = 0;

function moveCarousel(direction) {
    const container = document.getElementById('carousel');
    if (!container) return;
    const cardWidth = container.querySelector('.product-card')?.offsetWidth || 280;
    const gap = 24;
    carouselScrollPos += direction * (cardWidth + gap);
    const maxScroll = container.scrollWidth - container.clientWidth;
    carouselScrollPos = Math.max(0, Math.min(carouselScrollPos, maxScroll));
    container.scrollTo({ left: carouselScrollPos, behavior: 'smooth' });
}

/* ---- Menu hamburguer ---- */
function toggleMenu() {
    const menu = document.getElementById('navMenu');
    const btn  = document.getElementById('hamburger');
    if (!menu) return;
    menu.classList.toggle('open');
    btn?.classList.toggle('open');
}

/* ---- Inicialização ---- */
async function initApp() {
    try {
        await loadAndRenderFounder();
        await loadAndRenderHighlights();
        await initGlobalFilters();
        await loadAndRenderWeeklyMenu();
        await loadAndRenderFAQ();
        initScrollEffects();
        initNavHighlight();
        initWhatsAppButtons();
        initAOS();
        console.log('Nutri4Kids carregado com sucesso!');
    } catch (err) {
        console.error('Erro ao inicializar:', err);
    }
}

/* ---- Animações de entrada (data-aos) ---- */
function initAOS() {
    const elements = document.querySelectorAll('[data-aos]');
    if (!elements.length) return;

    // Garante que o conteúdo sempre apareça, mesmo sem suporte a IntersectionObserver
    if (!('IntersectionObserver' in window)) {
        elements.forEach(el => el.classList.add('aos-animate'));
        return;
    }

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('aos-animate');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    elements.forEach(el => observer.observe(el));
}

/* ---- Fundadora ---- */
async function loadAndRenderFounder() {
    const founder = await loadFounder();
    if (!founder) return;

    // Atualiza nome com o da fundadora real
    const titleEl = document.getElementById('founderTitle');
    if (titleEl) titleEl.textContent = 'Luciana Castro Costa';

    const cargoEl = document.getElementById('founderCargo');
    if (cargoEl) cargoEl.textContent = founder.cargo || 'Fundadora & Especialista em Nutrição Infantil';

    const descEl = document.getElementById('founderDescription');
    if (descEl) descEl.innerHTML = `Olá! Sou <strong>Luciana Castro Costa</strong>, moradora de Uberlândia e fundadora do <strong>Nutri4Kids</strong> — uma empresa alimentícia nascida da paixão pela nutrição infantil saudável. Acredito que cada criança merece crescer com energia, saúde e alegria à mesa, e que isso começa com escolhas alimentares conscientes e deliciosas.`;

    const missaoEl = document.getElementById('founderMissao');
    if (missaoEl) missaoEl.textContent = founder.missao || 'Transformar a forma como as crianças se alimentam, oferecendo refeições nutritivas, saudáveis e deliciosas que os pais possam confiar.';

    const valuesEl = document.getElementById('founderValues');
    if (valuesEl && founder.valores) {
        valuesEl.innerHTML = founder.valores.map(v => `<li>${escapeHTML(v)}</li>`).join('');
    }
}

/* ---- Produtos em Destaque ---- */
async function loadAndRenderHighlights() {
    const highlights = await loadHighlights();
    if (!highlights) return;
    const carousel = document.getElementById('carousel');
    if (!carousel) return;
    carousel.innerHTML = highlights.map(p => renderProductCard(p)).join('');
}

/* ---- Cardápio Semanal ---- */
async function loadAndRenderWeeklyMenu() {
    await renderDayMenu('segunda-feira');
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', async e => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            await renderDayMenu(e.currentTarget.dataset.day);
        });
    });
}

async function renderDayMenu(day) {
    const menu = await loadDayMenu(day);
    const el   = document.getElementById('weeklyMenuItems');
    if (!el) return;
    if (!menu || menu.length === 0) {
        el.innerHTML = '<p style="text-align:center;color:var(--text-light);padding:3rem;">Cardápio não disponível para este dia.</p>';
        return;
    }
    el.innerHTML = menu.map(p => renderProductCard(p)).join('');
}

/* ---- Lógica Global de Categorias e Filtros ---- */
let allProducts = [];
let activeCategoryFilters = new Set();

async function initGlobalFilters() {
    try {
        const response = await fetch('data/all_products.json');
        if (!response.ok) throw new Error("Falha ao carregar produtos");
        allProducts = await response.json();
        initCategoryListeners();
        updateGlobalDisplay();
    } catch (err) {
        console.error("Erro ao carregar base de produtos:", err);
    }
}

function initCategoryListeners() {
    // Escuta tanto a seção de filtros unificada
    const items = document.querySelectorAll('.categoria-item');
    items.forEach(item => {
        item.addEventListener('click', () => {
            const cat = item.dataset.category;
            if (activeCategoryFilters.has(cat)) {
                activeCategoryFilters.delete(cat);
                item.classList.remove('active');
            } else {
                activeCategoryFilters.add(cat);
                item.classList.add('active');
            }
            updateGlobalDisplay();
        });
    });
}

function updateGlobalDisplay() {
    if (!allProducts || allProducts.length === 0) return;

    // Se nenhum filtro ativo, todos os produtos estão disponíveis
    const availableProducts = allProducts.filter(p => {
        if (activeCategoryFilters.size === 0) return true;
        // Normaliza o ID da categoria (troca _ por - para bater com o data-category do HTML)
        return Array.from(activeCategoryFilters).every(cat => 
            p.categorias.includes(cat) || p.categorias.includes(cat.replace(/-/g, '_'))
        );
    });

    // 1. Atualiza Destaques (Sempre mostra os destaques disponíveis)
    const highlightsContainer = document.getElementById('carousel');
    if (highlightsContainer) {
        const highlights = availableProducts.filter(p => [19, 23, 25, 27, 28, 30].includes(p.id));
        if (highlights.length > 0) {
            highlightsContainer.innerHTML = highlights.map(p => renderProductCard(p)).join('');
        } else {
            highlightsContainer.innerHTML = '<p style="grid-column:1/-1; text-align:center; padding:2rem; color:var(--text-light);">Nenhum destaque disponível para estes filtros.</p>';
        }
    }

    // 2. Atualiza Resultados das Categorias
    const resultsContainer = document.getElementById('categoryProducts');
    if (resultsContainer) {
        if (activeCategoryFilters.size === 0) {
            // Se não houver filtro, mostra TODOS os produtos para não ficar vazio
            resultsContainer.innerHTML = allProducts.map(p => renderProductCard(p)).join('');
        } else if (availableProducts.length === 0) {
            resultsContainer.innerHTML = `
                <div style="grid-column:1/-1; text-align:center; padding:4rem 2rem; background:var(--bg-light); border-radius:16px; border:2px dashed var(--border-light);">
                    <div style="font-size:3rem; margin-bottom:1rem;">🤷‍♂️</div>
                    <h3 style="color:var(--text-dark); margin-bottom:0.5rem;">Nenhum item disponível</h3>
                    <p style="color:var(--text-light);">Não encontramos produtos que atendam a todos os filtros selecionados.</p>
                </div>`;
        } else {
            resultsContainer.innerHTML = availableProducts.map(p => renderProductCard(p)).join('');
        }
    }

    // 3. Sincroniza Carrinho
    if (typeof syncCartWithFilters === 'function') {
        syncCartWithFilters(activeCategoryFilters);
    }
}

/* ---- FAQ ---- */
async function loadAndRenderFAQ() {
    const faqData = await loadFAQ();
    const el = document.getElementById('faqItems');
    if (!el || !faqData) return;

    el.innerHTML = faqData.map((item, i) => `
        <div class="faq-item" data-index="${i}">
            <div class="faq-question">
                <span>${escapeHTML(item.pergunta)}</span>
                <span class="faq-icon">+</span>
            </div>
            <div class="faq-answer">
                <p>${escapeHTML(item.resposta)}</p>
            </div>
        </div>
    `).join('');

    document.querySelectorAll('.faq-item').forEach(item => {
        item.querySelector('.faq-question').addEventListener('click', () => {
            const isActive = item.classList.contains('active');
            document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('active'));
            if (!isActive) item.classList.add('active');
        });
    });
}

/* ---- WhatsApp ---- */
function initWhatsAppButtons() {
    const WA = 'https://wa.me/5534993340676';
    const founderMsg = encodeURIComponent('Olá, Luciana! Gostaria de saber mais sobre o Nutri4Kids.');
    const floatMsg   = encodeURIComponent('Olá! Gostaria de fazer um pedido no Nutri4Kids.');

    const btn = document.getElementById('whatsappBtn');
    if (btn) { btn.href = `${WA}?text=${founderMsg}`; btn.target = '_blank'; btn.rel = 'noopener'; }

    const floatBtn = document.getElementById('whatsappFloatBtn');
    if (floatBtn) { floatBtn.href = `${WA}?text=${floatMsg}`; floatBtn.target = '_blank'; floatBtn.rel = 'noopener'; }

    const social = document.getElementById('whatsappSocial');
    if (social) { social.href = `${WA}?text=${founderMsg}`; social.target = '_blank'; social.rel = 'noopener'; }

    const footerWa = document.getElementById('whatsappFloat');
    if (footerWa) { footerWa.href = `${WA}?text=${floatMsg}`; footerWa.target = '_blank'; footerWa.rel = 'noopener'; }
}

/* ---- Efeitos de scroll ---- */
function initScrollEffects() {
    const header = document.getElementById('mainHeader');

    // Header scroll
    window.addEventListener('scroll', () => {
        if (header) header.classList.toggle('scrolled', window.scrollY > 60);
    }, { passive: true });

    // Smooth scroll para links internos
    document.querySelectorAll('a[href^="#"]').forEach(a => {
        a.addEventListener('click', e => {
            const href = a.getAttribute('href');
            if (href === '#') return;
            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                // Fecha menu mobile se aberto
                document.getElementById('navMenu')?.classList.remove('open');
            }
        });
    });

    // Fecha carrinho ao clicar fora
    document.addEventListener('click', e => {
        const drawer = document.getElementById('cartDrawer');
        const cartBtn = document.getElementById('cartBtn');
        if (drawer?.classList.contains('active') &&
            !drawer.contains(e.target) &&
            !cartBtn?.contains(e.target)) {
            toggleCart();
        }
    });
}

/* ---- Highlight nav link ativo ---- */
function initNavHighlight() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                navLinks.forEach(l => l.classList.remove('active'));
                const active = document.querySelector(`.nav-link[href="#${entry.target.id}"]`);
                if (active) active.classList.add('active');
            }
        });
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach(s => observer.observe(s));
}

/* ---- Helper: renderiza card de produto ---- */
function renderProductCard(p) {
    const productJson = JSON.stringify(p).replace(/'/g, '&apos;');
    const aviso = p.aviso ? `<div class="product-aviso">⚠️ ${escapeHTML(p.aviso)}</div>` : '';
    return `
        <div class="product-card">
            <div class="product-image">
                <img src="${p.foto}" alt="${escapeHTML(p.nome)}" loading="lazy">
            </div>
            <div class="product-info">
                <div class="product-name">${escapeHTML(p.nome)}</div>
                <div class="product-desc">${escapeHTML(p.descricao)}</div>
                ${aviso}
                <div class="product-price">${formatPrice(p.preco)}</div>
                <button class="btn btn-primary" onclick='addToCart(${productJson})'>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                    Adicionar
                </button>
            </div>
        </div>
    `;
}

/* ---- Bootstrap ---- */
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
