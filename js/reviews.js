/**
 * REVIEWS.JS — Carrossel Premium 3D de Avaliações
 * Efeito de profundidade: card central maior, laterais com blur/opacidade
 */

const reviewsData = [
    {
        nome: 'Letícia Silva',
        estrelas: 5,
        texto: 'Meu filho adorou as refeições! Ele que pede para levar a lancheira da Nutri 4 Kids todos os dias. Qualidade incrível!',
        imagem: 'img/depoimento-leticia-silva.png'
    },
    {
        nome: 'João Santos',
        estrelas: 5,
        texto: 'Excelente qualidade e variedade. Minha filha come muito melhor agora. Recomendo para todas as famílias!',
        imagem: 'https://d2xsxph8kpxj0f.cloudfront.net/310419663028842172/mWEmFQdviMoBiXyuhhjhAL/testimonial-2-man-oQxMuoAThb8Gnm39ZMDBHv.webp'
    },
    {
        nome: 'Carla Oliveira',
        estrelas: 5,
        texto: 'Prático, saudável e delicioso! Resolveu meu problema de acordar cedo para preparar a lancheira do meu filho.',
        imagem: 'https://d2xsxph8kpxj0f.cloudfront.net/310419663028842172/mWEmFQdviMoBiXyuhhjhAL/testimonial-3-woman2-Ht6dqFaUDKpaKJjcJdpNf9.webp'
    },
    {
        nome: 'Pedro Costa',
        estrelas: 5,
        texto: 'Confiança total! Sei que meu filho está comendo algo nutritivo e feito com amor. Parabéns à Luciana e toda a equipe!',
        imagem: 'https://d2xsxph8kpxj0f.cloudfront.net/310419663028842172/mWEmFQdviMoBiXyuhhjhAL/testimonial-4-man2-RM6MYKMYQh4xzBeL7EyRCg.webp'
    },
    {
        nome: 'Danielle Akemi',
        estrelas: 5,
        texto: 'Ingredientes frescos, sem conservantes. Exatamente o que eu procurava para a alimentação da minha família.',
        imagem: 'img/depoimento-danielle-akemi.png'
    }
];

let currentReviewIndex = 0;
let reviewAutoPlay = null;
let isTransitioning = false;

function buildStars(n) {
    const filled = Math.round(Math.max(0, Math.min(5, n)));
    return '★'.repeat(filled) + '☆'.repeat(5 - filled);
}

function getPosition(index, current, total) {
    const diff = ((index - current) % total + total) % total;
    if (diff === 0) return 'pos-center';
    if (diff === total - 1) return 'pos-left';
    if (diff === 1) return 'pos-right';
    if (diff <= Math.floor(total / 2)) return 'pos-hidden-right';
    return 'pos-hidden-left';
}

function renderReviews() {
    const container = document.getElementById('reviewsCarousel');
    if (!container) return;

    const total = reviewsData.length;

    // Cria ou atualiza os cards
    if (container.children.length === 0) {
        reviewsData.forEach((r, i) => {
            const card = document.createElement('div');
            card.className = `review-card ${getPosition(i, currentReviewIndex, total)}`;
            card.dataset.index = i;
            card.innerHTML = `
                <div class="review-avatar-wrap">
                    <img src="${r.imagem}" alt="${r.nome}" loading="lazy">
                </div>
                <div class="review-name">${r.nome}</div>
                <div class="review-stars">${buildStars(r.estrelas)}</div>
                <div class="review-text">"${r.texto}"</div>
            `;
            card.addEventListener('click', () => {
                const pos = getPosition(i, currentReviewIndex, total);
                if (pos === 'pos-left')  moveReview(-1);
                if (pos === 'pos-right') moveReview(1);
            });
            container.appendChild(card);
        });
    } else {
        Array.from(container.children).forEach((card, i) => {
            card.className = `review-card ${getPosition(i, currentReviewIndex, total)}`;
        });
    }

    renderDots();
}

function renderDots() {
    const dotsEl = document.getElementById('reviewsDots');
    if (!dotsEl) return;
    dotsEl.innerHTML = '';
    reviewsData.forEach((_, i) => {
        const dot = document.createElement('button');
        dot.className = `review-dot${i === currentReviewIndex ? ' active' : ''}`;
        dot.setAttribute('aria-label', `Avaliação ${i + 1}`);
        dot.addEventListener('click', () => goToReview(i));
        dotsEl.appendChild(dot);
    });
}

function goToReview(index) {
    if (isTransitioning) return;
    
    isTransitioning = true;
    currentReviewIndex = ((index % reviewsData.length) + reviewsData.length) % reviewsData.length;
    renderReviews();
    resetAutoPlay();

    // Bloqueia cliques por 0.8 segundos conforme solicitado
    setTimeout(() => {
        isTransitioning = false;
    }, 800);
}

function moveReview(direction) {
    if (isTransitioning) return;
    goToReview(currentReviewIndex + direction);
}

function resetAutoPlay() {
    if (reviewAutoPlay) clearInterval(reviewAutoPlay);
    // Autoplay mais lento para respeitar o tempo de leitura
    reviewAutoPlay = setInterval(() => moveReview(1), 8000);
}

function initReviews() {
    renderReviews();
    resetAutoPlay();

    // Suporte a teclado
    document.addEventListener('keydown', e => {
        const section = document.getElementById('avaliacoes');
        if (!section) return;
        const rect = section.getBoundingClientRect();
        const inView = rect.top < window.innerHeight && rect.bottom > 0;
        if (!inView) return;
        if (e.key === 'ArrowLeft')  moveReview(-1);
        if (e.key === 'ArrowRight') moveReview(1);
    });

    // Swipe touch
    let touchStartX = 0;
    const container = document.getElementById('reviewsCarousel');
    if (container) {
        container.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
        container.addEventListener('touchend', e => {
            const diff = touchStartX - e.changedTouches[0].clientX;
            if (Math.abs(diff) > 50) moveReview(diff > 0 ? 1 : -1);
        });
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initReviews);
} else {
    initReviews();
}
