/**
 * CART.JS — Gerenciador do Carrinho de Compras
 */

const CART_KEY = 'nutri4kids-cart';
let cart = [];
let selectedNeighborhood = null;
let cartEventListenerAttached = false;

function initCart() {
    const saved = localStorage.getItem(CART_KEY);
    cart = saved ? JSON.parse(saved) : [];
    updateCartCount();
    loadNeighborhoodsSelect();

    const cartBtn = document.getElementById('cartBtn');
    if (cartBtn) cartBtn.addEventListener('click', toggleCart);
}

function syncCartWithFilters(activeCategoryFilters) {
    if (activeCategoryFilters.size === 0) return;
    
    const initialCount = cart.length;
    // Remove itens do carrinho que NÃO atendem aos filtros de categoria ativos
    cart = cart.filter(item => {
        const product = allProducts.find(p => p.id === item.id);
        if (!product) return true;
        // O produto deve pertencer a TODAS as categorias selecionadas
        return Array.from(activeCategoryFilters).every(cat => product.categorias.includes(cat));
    });

    if (cart.length !== initialCount) {
        saveCart();
        updateCartCount();
        if (document.getElementById('cartDrawer')?.classList.contains('active')) {
            renderCart();
        }
        showNotification("Alguns itens foram removidos do carrinho para respeitar os filtros selecionados.");
    }
}

function toggleCart() {
    const drawer  = document.getElementById('cartDrawer');
    const overlay = document.getElementById('cartOverlay');
    if (!drawer || !overlay) return;
    drawer.classList.toggle('active');
    overlay.classList.toggle('active');
    if (drawer.classList.contains('active')) renderCart();
}

function addToCart(product) {
    const existing = cart.find(i => i.id === product.id);
    const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);

    // Limite total de 60 produtos
    if (totalItems >= 60) {
        showNotification("Limite total de 60 produtos atingido!");
        return;
    }

    if (existing) {
        // Limite de 15 por produto
        if (existing.quantity >= 15) {
            showNotification(`Limite de 15 unidades para este item atingido!`);
            return;
        }
        existing.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    saveCart();
    updateCartCount();
    showNotification(`${product.nome} adicionado ao carrinho!`);
}

function removeFromCart(productId) {
    cart = cart.filter(i => i.id !== productId);
    saveCart();
    updateCartCount();
    renderCart();
}

function updateQuantity(productId, quantity) {
    const item = cart.find(i => i.id === productId);
    if (!item) return;
    if (quantity <= 0) {
        removeFromCart(productId);
    } else {
        item.quantity = quantity;
        saveCart();
        updateCartCount();
        renderCart();
    }
}

function saveCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function clearCart() {
    if (cart.length === 0) return;
    if (confirm("Tem certeza que deseja esvaziar todo o carrinho?")) {
        cart = [];
        saveCart();
        updateCartCount();
        renderCart();
        showNotification("Carrinho esvaziado com sucesso.");
    }
}

function updateCartCount() {
    const total = cart.reduce((s, i) => s + i.quantity, 0);
    const badge = document.getElementById('cartCount');
    if (badge) badge.textContent = total;
    const header = document.getElementById('cartCount2');
    if (header) header.textContent = `${total} ${total === 1 ? 'item' : 'itens'}`;
}

function renderCart() {
    const cartItems = document.getElementById('cartItems');
    if (!cartItems) return;

    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div style="padding:3rem 1.5rem;text-align:center;color:var(--text-light);">
                <div style="font-size:3rem;margin-bottom:1rem;">🛒</div>
                <p style="font-weight:600;color:var(--text-dark);margin-bottom:0.5rem;">Carrinho vazio</p>
                <p style="font-size:0.9rem;">Adicione produtos do cardápio</p>
            </div>`;
        cartEventListenerAttached = false;
        updateCartSummary();
        return;
    }

    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <img src="${item.foto}" alt="${item.nome}" class="cart-item-image">
            <div class="cart-item-details">
                <div class="cart-item-name">${escapeHTML(item.nome)}</div>
                <div class="cart-item-price">${formatPrice(item.preco)}</div>
                <div class="cart-item-quantity">
                    <button class="quantity-btn" data-action="decrease" data-product-id="${item.id}">−</button>
                    <span>${item.quantity}</span>
                    <button class="quantity-btn" data-action="increase" data-product-id="${item.id}">+</button>
                </div>
                <button class="remove-btn" data-action="remove" data-product-id="${item.id}">Remover</button>
            </div>
        </div>
    `).join('');

    if (!cartEventListenerAttached) {
        attachCartEventListeners();
        cartEventListenerAttached = true;
    }
    updateCartSummary();
}

function attachCartEventListeners() {
    const cartItems = document.getElementById('cartItems');
    if (!cartItems) return;
    const clone = cartItems.cloneNode(true);
    cartItems.parentNode.replaceChild(clone, cartItems);
    const updated = document.getElementById('cartItems');
    updated.addEventListener('click', function(e) {
        e.stopPropagation();
        const btn = e.target.closest('button');
        if (!btn) return;
        const action    = btn.dataset.action;
        const productId = parseInt(btn.dataset.productId);
        if (action === 'increase') {
            const item = cart.find(i => i.id === productId);
            if (item) {
                const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
                if (totalItems >= 60) {
                    showNotification("Limite total de 60 produtos atingido!");
                    return;
                }
                if (item.quantity >= 15) {
                    showNotification(`Limite de 15 unidades para este item atingido!`);
                    return;
                }
                item.quantity += 1; 
                saveCart(); 
                updateCartCount(); 
                renderCart(); 
            }
        } else if (action === 'decrease') {
            const item = cart.find(i => i.id === productId);
            if (item) updateQuantity(productId, item.quantity - 1);
        } else if (action === 'remove') {
            removeFromCart(productId);
        }
    });
}

function updateCartSummary() {
    const subtotal    = cart.reduce((s, i) => s + (i.preco * i.quantity), 0);
    const deliveryFee = selectedNeighborhood ? selectedNeighborhood.taxaEntrega : 0;
    const total       = subtotal + deliveryFee;
    const el = id => document.getElementById(id);
    if (el('subtotal'))    el('subtotal').textContent    = formatPrice(subtotal);
    if (el('deliveryFee')) el('deliveryFee').textContent = formatPrice(deliveryFee);
    if (el('total'))       el('total').textContent       = formatPrice(total);
}

async function loadNeighborhoodsSelect() {
    const neighborhoods = await loadNeighborhoods();
    if (!neighborhoods) return;
    const select = document.getElementById('neighborhoodSelect');
    if (!select) return;
    select.innerHTML = '<option value="">Selecione um bairro</option>';
    neighborhoods.forEach(n => {
        const opt = document.createElement('option');
        opt.value = JSON.stringify(n);
        opt.textContent = `${n.nome} (${formatPrice(n.taxaEntrega)})`;
        select.appendChild(opt);
    });
}

function updateDeliveryFee() {
    const select = document.getElementById('neighborhoodSelect');
    selectedNeighborhood = (select && select.value) ? JSON.parse(select.value) : null;
    updateCartSummary();
}

function finalizeOrder() {
    if (cart.length === 0) { alert('Seu carrinho está vazio!'); return; }
    if (!selectedNeighborhood) { alert('Por favor, selecione um bairro para entrega!'); return; }

    const subtotal    = cart.reduce((s, i) => s + (i.preco * i.quantity), 0);
    const deliveryFee = selectedNeighborhood.taxaEntrega;
    const total       = subtotal + deliveryFee;
    const items       = cart.map(i => `• ${i.nome} (x${i.quantity}) — ${formatPrice(i.preco * i.quantity)}`).join('\n');
    const msg = `Olá, Luciana! Gostaria de fazer um pedido pelo Nutri4Kids:\n\n${items}\n\nBairro: ${selectedNeighborhood.nome}\nSubtotal: ${formatPrice(subtotal)}\nTaxa de Entrega: ${formatPrice(deliveryFee)}\nTotal: ${formatPrice(total)}`;
    window.open(`https://wa.me/5534993340676?text=${encodeURIComponent(msg)}`, '_blank');
}

let activeNotification = null;

function showNotification(message) {
    if (activeNotification) {
        activeNotification.remove();
    }
    const el = document.createElement('div');
    el.style.cssText = `
        position:fixed;top:80px;right:20px;
        background:var(--primary);color:#fff;
        padding:0.875rem 1.5rem;border-radius:12px;
        box-shadow:0 8px 24px rgba(0,0,0,0.2);
        z-index:9999;font-weight:600;font-size:0.9rem;
        animation:slideInRight 0.3s ease-out;
        max-width:300px;
    `;
    el.textContent = message;
    document.body.appendChild(el);
    activeNotification = el;
    setTimeout(() => {
        if (activeNotification === el) {
            el.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => {
                if (activeNotification === el) {
                    el.remove();
                    activeNotification = null;
                }
            }, 300);
        }
    }, 3000);
}

function sendContactMessage(e) {
    e.preventDefault();
    const nameInput = document.getElementById('contactName');
    const messageInput = document.getElementById('contactMessage');

    const name = nameInput?.value?.trim() || '';
    const message = messageInput?.value?.trim() || '';

    // Validação: nome deve conter apenas letras (sem números ou símbolos)
    const nameRegex = /^[a-zA-ZÀ-ÿ\s]+$/;
    if (!nameRegex.test(name)) {
        alert('Por favor, insira um nome válido (apenas letras e espaços)');
        nameInput?.focus();
        return;
    }

    const msg = `Olá, Luciana! Sou ${name}.\n\n${message}`;
    window.open(`https://wa.me/5534993340676?text=${encodeURIComponent(msg)}`, '_blank');
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCart);
} else {
    initCart();
}
