import { describe, it, expect, beforeEach, vi } from 'vitest';

Object.defineProperty(global, 'localStorage', {
    value: (function () {
        var store = {};
        return {
            getItem: function (key) { return store[key] || null; },
            setItem: function (key, value) { store[key] = String(value); },
            removeItem: function (key) { delete store[key]; },
            clear: function () { store = {}; }
        };
    })(),
    writable: true
});

global.document = {
    getElementById: function () { return null; },
    createElement: function () {
        var el = { className: '', appendChild: function () {},
            classList: { add: function () {}, remove: function () {} },
            setAttribute: function () {}, removeAttribute: function () {},
            style: {}, textContent: ''
        };
        return el;
    },
    querySelector: function () { return null; },
    querySelectorAll: function () { return []; }
};

global.requestAnimationFrame = function (cb) { return setTimeout(cb, 0); };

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
}

function getTheme() {
    try { return localStorage.getItem('theme') || 'light'; }
    catch { return 'light'; }
}

function setTheme(theme) {
    localStorage.setItem('theme', theme);
}

function decodeJWT(token) {
    try {
        var payload = token.split('.')[1];
        var raw = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
        return JSON.parse(raw);
    } catch (e) {
        return null;
    }
}

var COUPONS = {
    SAVE10: { type: 'percent', value: 10, label: '10% Off' },
    SAVE20: { type: 'fixed', value: 20, label: '$20 Off' },
    FREESHIP: { type: 'freeshipping', value: 0, label: 'Free Shipping' }
};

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

function addReview(productId, rating, comment) {
    var all = getFromStorage('reviews');
    all.push({
        productId: productId,
        user: 'Test User',
        rating: rating,
        comment: comment,
        date: new Date().toISOString()
    });
    setToStorage('reviews', all);
}

var renderStars = function (rating, interactive) {
    var html = '<div class="stars" ' + (interactive ? 'id="starInput"' : '') + '>';
    for (var i = 1; i <= 5; i++) {
        var filled = i <= Math.round(rating);
        html += '<span class="star ' + (filled ? 'star--filled' : '') + '" data-value="' + i + '">' + (filled ? '&#9733;' : '&#9734;') + '</span>';
    }
    html += '</div>';
    return html;
};

// --- Tests ---

describe('formatPrice', function () {
    it('formats whole dollars', function () {
        expect(formatPrice(10)).toBe('$10.00');
    });
    it('formats cents', function () {
        expect(formatPrice(10.5)).toBe('$10.50');
    });
    it('formats large numbers', function () {
        expect(formatPrice(1199)).toBe('$1199.00');
    });
    it('formats zero', function () {
        expect(formatPrice(0)).toBe('$0.00');
    });
});

describe('getFromStorage / setToStorage', function () {
    beforeEach(function () { localStorage.clear(); });
    it('returns empty array for missing key', function () {
        expect(getFromStorage('missing')).toEqual([]);
    });
    it('stores and retrieves arrays', function () {
        var data = [{ id: 1, name: 'test' }];
        setToStorage('test', data);
        expect(getFromStorage('test')).toEqual(data);
    });
    it('handles invalid JSON gracefully', function () {
        localStorage.setItem('bad', 'not json');
        expect(getFromStorage('bad')).toEqual([]);
    });
});

describe('login / register / logout', function () {
    beforeEach(function () { localStorage.clear(); });

    it('registers a new user', function () {
        var result = register('John', 'john@test.com', 'pass123');
        expect(result.success).toBe(true);
        expect(result.user.name).toBe('John');
    });

    it('prevents duplicate email registration', function () {
        register('John', 'john@test.com', 'pass123');
        var result = register('John Dup', 'john@test.com', 'other');
        expect(result.success).toBe(false);
        expect(result.error).toBe('Email already registered.');
    });

    it('logs in with correct credentials', function () {
        register('John', 'john@test.com', 'pass123');
        var result = login('john@test.com', 'pass123');
        expect(result.success).toBe(true);
        expect(result.user.name).toBe('John');
    });

    it('fails login with wrong password', function () {
        register('John', 'john@test.com', 'pass123');
        var result = login('john@test.com', 'wrong');
        expect(result.success).toBe(false);
    });

    it('fails login for non-existent user', function () {
        var result = login('nobody@test.com', 'pass');
        expect(result.success).toBe(false);
    });

    it('logout clears current user', function () {
        register('John', 'john@test.com', 'pass123');
        logout();
        expect(getCurrentUser()).toBeNull();
    });
});

describe('applyCoupon', function () {
    it('applies valid SAVE10 coupon', function () {
        var result = applyCoupon('SAVE10');
        expect(result.success).toBe(true);
        expect(result.coupon.value).toBe(10);
    });

    it('applies coupon case-insensitively', function () {
        var result = applyCoupon('save20');
        expect(result.success).toBe(true);
        expect(result.code).toBe('SAVE20');
    });

    it('rejects invalid coupon code', function () {
        var result = applyCoupon('INVALID');
        expect(result.success).toBe(false);
    });

    it('trims whitespace from code', function () {
        var result = applyCoupon('  SAVE10  ');
        expect(result.success).toBe(true);
    });
});

describe('calculateDiscount', function () {
    it('calculates percentage discount', function () {
        var coupon = { type: 'percent', value: 10 };
        expect(calculateDiscount(coupon, 100)).toBe(10);
    });

    it('calculates fixed discount', function () {
        var coupon = { type: 'fixed', value: 20 };
        expect(calculateDiscount(coupon, 100)).toBe(20);
    });

    it('caps fixed discount at subtotal', function () {
        var coupon = { type: 'fixed', value: 50 };
        expect(calculateDiscount(coupon, 30)).toBe(30);
    });

    it('returns 0 for unrecognized type', function () {
        var coupon = { type: 'unknown', value: 10 };
        expect(calculateDiscount(coupon, 100)).toBe(0);
    });
});

describe('getCurrentUser', function () {
    beforeEach(function () { localStorage.clear(); });

    it('returns null when no user is logged in', function () {
        expect(getCurrentUser()).toBeNull();
    });

    it('returns the logged in user', function () {
        setToStorage('currentUser', { name: 'John', email: 'john@test.com' });
        expect(getCurrentUser().name).toBe('John');
    });

    it('handles corrupted data', function () {
        localStorage.setItem('currentUser', 'not-json');
        expect(getCurrentUser()).toBeNull();
    });
});

describe('renderStars', function () {
    it('renders 5 stars for rating 5', function () {
        var html = renderStars(5, false);
        expect(html).toContain('&#9733;');
        expect(html.match(/star--filled/g).length).toBe(5);
    });

    it('renders 0 stars for rating 0', function () {
        var html = renderStars(0, false);
        expect(html.match(/star--filled/g)).toBeNull();
    });

    it('rounds rating to nearest integer', function () {
        var html = renderStars(3.6, false);
        expect(html.match(/star--filled/g).length).toBe(4);
    });

    it('includes id for interactive mode', function () {
        var html = renderStars(0, true);
        expect(html).toContain('id="starInput"');
    });
});

describe('getCartFromStorage / setCartToStorage', function () {
    beforeEach(function () { localStorage.clear(); });

    it('returns empty array for empty cart', function () {
        expect(getCartFromStorage()).toEqual([]);
    });

    it('stores and retrieves cart', function () {
        var cart = [{ id: 1, name: 'iPhone', price: 999, qty: 1 }];
        setCartToStorage(cart);
        expect(getCartFromStorage()).toEqual(cart);
    });
});

describe('getWishlistFromStorage / setWishlistToStorage', function () {
    beforeEach(function () { localStorage.clear(); });

    it('stores and retrieves wishlist', function () {
        setWishlistToStorage([1, 2, 3]);
        expect(getWishlistFromStorage()).toEqual([1, 2, 3]);
    });
});

describe('placeOrder / getUserOrders', function () {
    beforeEach(function () { localStorage.clear(); });

    it('places an order', function () {
        var cart = [{ id: 1, name: 'iPhone', price: 999, qty: 1, image: '/img.jpg' }];
        var order = placeOrder(cart, 999, 'john@test.com');
        expect(order.total).toBe(999);
        expect(order.userEmail).toBe('john@test.com');
        expect(order.items.length).toBe(1);
    });

    it('retrieves orders for logged in user', function () {
        setToStorage('currentUser', { name: 'John', email: 'john@test.com' });
        var cart = [{ id: 1, name: 'iPhone', price: 999, qty: 1, image: '/img.jpg' }];
        placeOrder(cart, 999, 'john@test.com');
        var orders = getUserOrders();
        expect(orders.length).toBe(1);
    });

    it('returns empty for guest user', function () {
        var orders = getUserOrders();
        expect(orders).toEqual([]);
    });
});

describe('addReview', function () {
    beforeEach(function () { localStorage.clear(); });

    it('adds a review to storage', function () {
        addReview(1, 5, 'Great phone!');
        var reviews = getFromStorage('reviews');
        expect(reviews.length).toBe(1);
        expect(reviews[0].rating).toBe(5);
        expect(reviews[0].comment).toBe('Great phone!');
    });

    it('adds multiple reviews for same product', function () {
        addReview(1, 5, 'Great!');
        addReview(1, 4, 'Good!');
        var reviews = getFromStorage('reviews');
        expect(reviews.length).toBe(2);
    });
});

describe('decodeJWT', function () {
    it('returns null for invalid token', function () {
        expect(decodeJWT('not-a-token')).toBeNull();
    });
});

describe('getTheme / setTheme', function () {
    beforeEach(function () { localStorage.clear(); });

    it('defaults to light', function () {
        expect(getTheme()).toBe('light');
    });

    it('stores and retrieves theme', function () {
        setTheme('dark');
        expect(getTheme()).toBe('dark');
    });
});
