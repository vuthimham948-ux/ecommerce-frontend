var cart = [];
var appliedCoupon = null;

function initCart() {
    cart = getCartFromStorage();
    appliedCoupon = null;
    renderCart();
    updateCartCount();
}

function addToCart(productId) {
    var product = null;
    for (var i = 0; i < products.length; i++) {
        if (products[i].id === productId) { product = products[i]; break; }
    }
    if (!product) return;
    var maxStock = product.stock || 10;
    var existing = null;
    for (var j = 0; j < cart.length; j++) {
        if (cart[j].id === productId) { existing = cart[j]; break; }
    }
    var currentQty = existing ? existing.qty : 0;
    if (currentQty >= maxStock) {
        showToast('Sorry, only ' + maxStock + ' available', 'error');
        return;
    }
    if (existing) { existing.qty += 1; }
    else { cart.push({ id: product.id, name: product.name, price: product.price, image: product.image, qty: 1 }); }
    appliedCoupon = null;
    setCartToStorage(cart);
    renderCart();
    updateCartCount();
    showToast(product.name + ' added to cart', 'success');
}

function removeFromCart(productId) {
    var item = null;
    for (var i = 0; i < cart.length; i++) {
        if (cart[i].id === productId) { item = cart[i]; break; }
    }
    cart = cart.filter(function (i) { return i.id !== productId; });
    if (cart.length === 0) appliedCoupon = null;
    setCartToStorage(cart);
    renderCart();
    updateCartCount();
    if (item) showToast(item.name + ' removed from cart', 'error');
}

function updateQty(productId, delta) {
    var item = null;
    for (var i = 0; i < cart.length; i++) {
        if (cart[i].id === productId) { item = cart[i]; break; }
    }
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) { removeFromCart(productId); return; }
    appliedCoupon = null;
    setCartToStorage(cart);
    renderCart();
    updateCartCount();
}

function getSubtotal() {
    var sum = 0;
    for (var i = 0; i < cart.length; i++) sum += cart[i].price * cart[i].qty;
    return sum;
}

function getDiscount() {
    if (!appliedCoupon) return 0;
    return calculateDiscount(appliedCoupon.coupon, getSubtotal());
}

function getCartTotal() {
    return getSubtotal() - getDiscount();
}

function renderCart() {
    var container = document.getElementById('cartItems');
    if (cart.length === 0) {
        container.innerHTML = '<p class="cart-sidebar__empty">Your cart is empty.</p>';
        document.getElementById('cartTotal').textContent = formatPrice(0);
        return;
    }
    container.innerHTML = cart.map(function (item) {
        return '<div class="cart-item">' +
            '<img src="' + item.image + '" alt="' + item.name + '" class="cart-item__image">' +
            '<div class="cart-item__info">' +
            '<div class="cart-item__name">' + item.name + '</div>' +
            '<div class="cart-item__price">' + formatPrice(item.price) + '</div>' +
            '<div class="cart-item__controls">' +
            '<button class="cart-item__qty-btn dec-qty" data-id="' + item.id + '" aria-label="Decrease quantity">&minus;</button>' +
            '<span class="cart-item__qty" aria-label="Quantity">' + item.qty + '</span>' +
            '<button class="cart-item__qty-btn inc-qty" data-id="' + item.id + '" aria-label="Increase quantity">+</button>' +
            '<button class="cart-item__remove remove-item" data-id="' + item.id + '">Remove</button>' +
            '</div></div>' +
            '<div class="cart-item__subtotal">' + formatPrice(item.price * item.qty) + '</div></div>';
    }).join('');
    var discount = getDiscount();
    var subtotal = getSubtotal();
    var total = subtotal - discount;
    var totalHtml = '<div class="cart-sidebar__subtotal"><span>Subtotal</span><span>' + formatPrice(subtotal) + '</span></div>';
    if (discount > 0) {
        totalHtml += '<div class="cart-sidebar__discount"><span>Discount (' + appliedCoupon.code + ')</span><span>&minus;' + formatPrice(discount) + '</span></div>';
    }
    totalHtml += '<div class="cart-sidebar__total"><span>Total</span><span class="cart-sidebar__total-amount" id="cartTotal">' + formatPrice(total) + '</span></div>';
    document.querySelector('.cart-sidebar__footer .cart-sidebar__total').outerHTML = totalHtml;
    document.getElementById('cartTotal').textContent = formatPrice(total);
}

function updateCartCount() {
    var count = 0;
    for (var i = 0; i < cart.length; i++) count += cart[i].qty;
    document.getElementById('cartCount').textContent = count;
}

function openCart() {
    document.getElementById('cartSidebar').classList.add('active');
    document.getElementById('overlay').classList.add('active');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { document.getElementById('cartClose').focus(); }, 100);
}

function closeCart() {
    document.getElementById('cartSidebar').classList.remove('active');
    document.getElementById('overlay').classList.remove('active');
    document.body.style.overflow = '';
}
