var API_MODE = false;

function getApiToken() { try { return localStorage.getItem('api_token') || null; } catch { return null; } }
function setApiToken(t) { localStorage.setItem('api_token', t); }
function clearApiToken() { localStorage.removeItem('api_token'); }

function apiRequest(method, path, body) {
    var opts = { method: method, headers: { 'Content-Type': 'application/json' } };
    var token = getApiToken();
    if (token) opts.headers['Authorization'] = 'Bearer ' + token;
    if (body) opts.body = JSON.stringify(body);
    return fetch('/api' + path, opts).then(function (r) {
        if (!r.ok) return r.json().then(function (e) { throw new Error(e.error || 'Request failed'); });
        return r.json();
    });
}

function checkAPI() {
    return fetch('/api/health').then(function (r) { return r.ok; }).then(function (ok) {
        API_MODE = ok;
        return ok;
    }).catch(function () { API_MODE = false; return false; });
}

function apiLogin(email, password) {
    return apiRequest('POST', '/auth/login', { email: email, password: password });
}

function apiRegister(name, email, password) {
    return apiRequest('POST', '/auth/register', { name: name, email: email, password: password });
}

function apiGoogleLogin(email, name, googleId) {
    return apiRequest('POST', '/auth/google', { email: email, name: name, googleId: googleId });
}

function apiFetchMe() {
    return apiRequest('GET', '/auth/me');
}

function apiFetchProducts(search, category, sort) {
    var qs = '?' + new URLSearchParams({ search: search || '', category: category || 'all', sort: sort || 'default' }).toString();
    return apiRequest('GET', '/products' + qs);
}

function apiCreateProduct(data) {
    return apiRequest('POST', '/products', data);
}

function apiUpdateProduct(id, data) {
    return apiRequest('PUT', '/products/' + id, data);
}

function apiDeleteProduct(id) {
    return apiRequest('DELETE', '/products/' + id);
}

function apiFetchOrders() {
    return apiRequest('GET', '/orders');
}

function apiFetchAllOrders() {
    return apiRequest('GET', '/orders/all');
}

function apiCreateOrder(items, total, shipping) {
    return apiRequest('POST', '/orders', { items: items, total: total, shipping: shipping });
}

function apiUpdateOrderStatus(id, status) {
    return apiRequest('PUT', '/orders/' + id + '/status', { status: status });
}

function apiFetchReviews(productId) {
    return apiRequest('GET', '/reviews/' + productId);
}

function apiCreateReview(productId, rating, comment) {
    return apiRequest('POST', '/reviews', { productId: productId, rating: rating, comment: comment });
}

function apiCreatePaymentIntent(items, total) {
    return apiRequest('POST', '/stripe/create-payment-intent', { items: items, total: total });
}
