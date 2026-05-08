# State Management Patterns

## No Framework, No Problem

State is managed via global variables + localStorage. Simple and effective for a Vanilla JS app.

## Global Variables

```js
// Products
var products = [];           // Product catalog
var cachedProducts = [];     // Filtered/sorted view
var currentFilter = 'all';
var currentSort = 'featured';
var searchTerm = '';

// Cart
var cart = [];

// Admin
var adminProducts = [];
var adminOrders = [];
var editingProductId = null;

// UI State
var API_MODE = false;
var appliedCoupon = null;
var starRating = 0;
```

## localStorage Keys

| Key | Type | Purpose |
|---|---|---|
| `cart` | JSON array | Cart items |
| `wishlist` | JSON array | Wishlist product IDs |
| `currentUser` | JSON object | Logged in user data |
| `users` | JSON array | Registered users (local mode) |
| `orders` | JSON array | Order history (local mode) |
| `reviews` | JSON object | Product reviews by productId (local mode) |
| `theme` | string | 'light' or 'dark' |
| `api_token` | string | JWT token for API auth |

## Storage Abstraction

All localStorage access goes through try/catch wrappers:

```js
function getFromStorage(key) {
    try {
        return JSON.parse(localStorage.getItem(key));
    } catch(e) {
        return null;
    }
}

function setToStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch(e) {
        showToast('Storage error', 'error');
    }
}
```

This handles private browsing mode and quota exceeded errors gracefully.
