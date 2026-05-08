# Module 7: API Layer - Dual Mode Pattern

## Learning Objectives
- Build a fetch-based API client
- Implement JWT token management
- Understand the dual-mode (offline + API) architecture
- Create type-specific API wrapper functions

## Watch: `js/api.js` (84 lines)

This is a compact but powerful module. It handles ALL communication with the backend.

### Token Management (`api.js:3-5`)

```js
function getApiToken() { 
    try { return localStorage.getItem('api_token') || null; } 
    catch { return null; } 
}
function setApiToken(t) { localStorage.setItem('api_token', t); }
function clearApiToken() { localStorage.removeItem('api_token'); }
```

**Storage**: JWT token stored in `localStorage` with key `api_token`. It persists across page refreshes.

**Reference in utils.js**: `logout()` calls `clearApiToken()` (`utils.js:95-98`):
```js
function logout() {
    localStorage.removeItem('currentUser');
    clearApiToken();
}
```

### Generic API Request (`api.js:7-16`)

```js
function apiRequest(method, path, body) {
    var opts = { 
        method: method, 
        headers: { 'Content-Type': 'application/json' } 
    };
    
    // Attach auth token if available
    var token = getApiToken();
    if (token) opts.headers['Authorization'] = 'Bearer ' + token;
    
    // Attach body for POST/PUT
    if (body) opts.body = JSON.stringify(body);
    
    return fetch('/api' + path, opts).then(function (r) {
        if (!r.ok) return r.json().then(function (e) { 
            throw new Error(e.error || 'Request failed'); 
        });
        return r.json();
    });
}
```

**Key patterns**:
- **Single function** handles all HTTP methods
- **Auto-attaches JWT** if token exists
- **Prefixes `/api`** to all paths (so callers just write `/products`)
- **Error normalization**: Non-OK responses throw `Error` objects with messages from the server
- **Returns parsed JSON** on success

### Health Check (`api.js:18-23`)

```js
function checkAPI() {
    return fetch('/api/health')
        .then(function (r) { return r.ok; })
        .then(function (ok) {
            API_MODE = ok;
            return ok;
        })
        .catch(function () { 
            API_MODE = false; 
            return false; 
        });
}
```

Sets the global `API_MODE` flag. If the server responds, we're in API mode. If the server is down or unreachable, we fall back to local mode.

### Typed API Functions (`api.js:25-84`)

```js
// Auth
function apiLogin(email, password) {
    return apiRequest('POST', '/auth/login', { email: email, password: password });
}
function apiRegister(name, email, password) {
    return apiRequest('POST', '/auth/register', { name, email, password });
}

// Products
function apiFetchProducts(search, category, sort) {
    var qs = '?' + new URLSearchParams({ search, category, sort }).toString();
    return apiRequest('GET', '/products' + qs);
}

// Orders
function apiCreateOrder(items, total, shipping) {
    return apiRequest('POST', '/orders', { items, total, shipping });
}

// Reviews
function apiCreateReview(productId, rating, comment) {
    return apiRequest('POST', '/reviews', { productId, rating, comment });
}

// Stripe
function apiCreatePaymentIntent(items, total) {
    return apiRequest('POST', '/stripe/create-payment-intent', { items, total });
}
```

**Full list of API functions**:

| Function | Method | Path | Purpose |
|---|---|---|---|
| `apiLogin` | POST | `/auth/login` | Email/password login |
| `apiRegister` | POST | `/auth/register` | Create account |
| `apiGoogleLogin` | POST | `/auth/google` | Google OAuth |
| `apiFetchMe` | GET | `/auth/me` | Get current user |
| `apiFetchProducts` | GET | `/products?search=&category=&sort=` | List products |
| `apiCreateProduct` | POST | `/products` | Admin: add product |
| `apiUpdateProduct` | PUT | `/products/:id` | Admin: update product |
| `apiDeleteProduct` | DELETE | `/products/:id` | Admin: delete product |
| `apiFetchOrders` | GET | `/orders` | User's orders |
| `apiFetchAllOrders` | GET | `/orders/all` | Admin: all orders |
| `apiCreateOrder` | POST | `/orders` | Place order |
| `apiUpdateOrderStatus` | PUT | `/orders/:id/status` | Admin: update status |
| `apiFetchReviews` | GET | `/reviews/:productId` | Product reviews |
| `apiCreateReview` | POST | `/reviews` | Submit review |
| `apiCreatePaymentIntent` | POST | `/stripe/create-payment-intent` | Stripe payment |

### How Dual-Mode Works in Practice

**Example: Product fetch** (`products.js:21-37`):
```js
function fetchProducts() {
    if (API_MODE) {
        return apiFetchProducts(...)
            .then(function (data) { cachedProducts = data.map(mapAPIToFrontend); })
            .catch(function () { cachedProducts = products.slice(); });  // Fallback!
    }
    return new Promise(function (resolve) {
        setTimeout(function () {
            cachedProducts = products.slice();
            resolve(cachedProducts);
        }, 600);
    });
}
```

**Example: Login** (`app.js:74-101`):
```js
function handleLogin(email, password) {
    showLoading();
    if (API_MODE) {
        apiLogin(email, password).then(function (data) {
            setApiToken(data.token);
            setToStorage('currentUser', { ...data.user });
            // ... render UI
        }).catch(function (e) {
            // Show error
        });
        return;
    }
    // Local mode
    var result = login(email, password);
    // ...
}
```

**Example: Order creation** (`app.js:310-331`):
```js
function completeOrder() {
    if (API_MODE) {
        apiCreateOrder(cart, total, shipping).then(function (order) {
            // Success
        }).catch(function (err) {
            // Error
        });
    } else {
        var order = placeOrder(cart, total, email);
        // Success
    }
}
```

## Do: Exercises

1. **Trace an API call**: Open DevTools Network tab. Click "Details" on a product, then "Submit Review". Watch the network request to `/api/reviews`. What data is sent? What comes back?

2. **Test the fallback**: Start the app in API mode. Then stop the server. Try to add a product to the cart. Does it work? Why?

3. **Read the auth header**: In `apiRequest()`, find where the JWT token is attached to the request. Open DevTools and look at the Authorization header of any authenticated request.

## Challenge

1. Add an `apiUpdateProfile` function that sends a PUT to `/auth/profile` with user data. Write the function signature and body.

2. Currently, `apiRequest` always sends `Content-Type: application/json`. What if you need to send `FormData` (for file uploads)? Modify the function to accept optional custom headers.

3. The health check runs once on page load. But what if the server starts AFTER the page loaded? Add a `setInterval` that re-checks every 30 seconds. Hint: look at `app.js:221-232` for where `checkAPI()` is called.

## Key Takeaway
A single `apiRequest` function with consistent error handling, auto-attached auth, and typed wrapper functions creates a clean, maintainable API layer. The dual-mode pattern (check `API_MODE` → call API or use local data) is the backbone of this app's resilience.
