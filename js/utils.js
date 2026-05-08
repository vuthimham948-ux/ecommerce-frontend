var GOOGLE_CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com';
var STRIPE_PUBLISHABLE_KEY = ''; // Set your pk_test_xxx from Stripe dashboard

function decodeJWT(token) {
    try {
        var payload = token.split('.')[1];
        var raw = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
        return JSON.parse(raw);
    } catch (e) {
        return null;
    }
}

function loginWithGoogle(credential) {
    var data = decodeJWT(credential);
    if (!data || !data.email) return { success: false, error: 'Google authentication failed.' };
    var users = getFromStorage('users');
    var existing = null;
    for (var i = 0; i < users.length; i++) {
        if (users[i].email === data.email) { existing = users[i]; break; }
    }
    if (!existing) {
        var name = data.name || data.email.split('@')[0];
        users.push({ name: name, email: data.email, password: 'google_oauth', googleId: data.sub });
        setToStorage('users', users);
    }
    setToStorage('currentUser', { name: data.name || data.email.split('@')[0], email: data.email, picture: data.picture || '' });
    return { success: true, user: { name: data.name || data.email.split('@')[0], email: data.email } };
}

var COUPONS = {
    SAVE10: { type: 'percent', value: 10, label: '10% Off' },
    SAVE20: { type: 'fixed', value: 20, label: '$20 Off' },
    FREESHIP: { type: 'freeshipping', value: 0, label: 'Free Shipping' }
};

function formatPrice(price) {
    return '$' + price.toFixed(2);
}

function getFromStorage(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; }
    catch { return []; }
}

function setToStorage(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function getCartFromStorage() {
    return getFromStorage('cart');
}

function setCartToStorage(cart) {
    setToStorage('cart', cart);
}

function getWishlistFromStorage() {
    return getFromStorage('wishlist');
}

function setWishlistToStorage(list) {
    setToStorage('wishlist', list);
}

function getCurrentUser() {
    try { return JSON.parse(localStorage.getItem('currentUser')) || null; }
    catch { return null; }
}

function login(email, password) {
    var users = getFromStorage('users');
    var user = null;
    for (var i = 0; i < users.length; i++) {
        if (users[i].email === email && users[i].password === password) {
            user = users[i]; break;
        }
    }
    if (!user) return { success: false, error: 'Invalid email or password.' };
    setToStorage('currentUser', { name: user.name, email: user.email });
    return { success: true, user: { name: user.name, email: user.email } };
}

function register(name, email, password) {
    var users = getFromStorage('users');
    for (var i = 0; i < users.length; i++) {
        if (users[i].email === email) return { success: false, error: 'Email already registered.' };
    }
    users.push({ name: name, email: email, password: password });
    setToStorage('users', users);
    setToStorage('currentUser', { name: name, email: email });
    return { success: true, user: { name: name, email: email } };
}

function logout() {
    localStorage.removeItem('currentUser');
    clearApiToken();
}

function getTheme() {
    try { return localStorage.getItem('theme') || 'light'; }
    catch { return 'light'; }
}

function setTheme(theme) {
    localStorage.setItem('theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
}

function toggleTheme() {
    setTheme(getTheme() === 'light' ? 'dark' : 'light');
}

function placeOrder(cart, total, userEmail) {
    var orders = getFromStorage('orders');
    var order = {
        id: Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase(),
        date: new Date().toISOString(),
        items: cart.map(function (i) { return { id: i.id, name: i.name, price: i.price, qty: i.qty, image: i.image }; }),
        total: total,
        userEmail: userEmail || 'guest'
    };
    orders.push(order);
    setToStorage('orders', orders);
    return order;
}

function getUserOrders() {
    var user = getCurrentUser();
    var orders = getFromStorage('orders');
    if (!user) return [];
    var result = [];
    for (var i = orders.length - 1; i >= 0; i--) {
        if (orders[i].userEmail === user.email) result.push(orders[i]);
    }
    return result;
}

function getReviews(productId) {
    var all = getFromStorage('reviews');
    var result = [];
    for (var i = 0; i < all.length; i++) {
        if (all[i].productId === productId) result.push(all[i]);
    }
    return result;
}

function addReview(productId, rating, comment) {
    var user = getCurrentUser();
    var all = getFromStorage('reviews');
    all.push({
        productId: productId,
        user: user ? user.name : 'Anonymous',
        rating: rating,
        comment: comment,
        date: new Date().toISOString()
    });
    setToStorage('reviews', all);
}

function getAverageRating(productId) {
    var reviews = getReviews(productId);
    if (reviews.length === 0) return 0;
    var sum = 0;
    for (var i = 0; i < reviews.length; i++) sum += reviews[i].rating;
    return sum / reviews.length;
}

function applyCoupon(code) {
    var coupon = COUPONS[code.toUpperCase().trim()];
    if (!coupon) return { success: false, error: 'Invalid coupon code.' };
    return { success: true, code: code.toUpperCase().trim(), coupon: coupon };
}

function calculateDiscount(coupon, subtotal) {
    if (coupon.type === 'percent') return subtotal * (coupon.value / 100);
    if (coupon.type === 'fixed') return Math.min(coupon.value, subtotal);
    return 0;
}

function renderStars(rating, interactive) {
    var html = '<div class="stars" ' + (interactive ? 'id="starInput"' : '') + '>';
    for (var i = 1; i <= 5; i++) {
        var filled = i <= Math.round(rating);
        html += '<span class="star ' + (filled ? 'star--filled' : '') + '" data-value="' + i + '">' + (filled ? '&#9733;' : '&#9734;') + '</span>';
    }
    html += '</div>';
    return html;
}

function showLoading() {
    document.getElementById('loadingOverlay').classList.add('active');
}

function hideLoading() {
    document.getElementById('loadingOverlay').classList.remove('active');
}

function showToast(message, type) {
    var container = document.getElementById('toastContainer');
    var toast = document.createElement('div');
    toast.className = 'toast toast--' + type;
    toast.textContent = message;
    toast.setAttribute('role', 'alert');
    container.appendChild(toast);
    requestAnimationFrame(function () { toast.classList.add('toast--show'); });
    setTimeout(function () {
        toast.classList.remove('toast--show');
        setTimeout(function () { toast.remove(); }, 300);
    }, 3000);
}

function generateOrderId() {
    return 'ORD-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 5).toUpperCase();
}
