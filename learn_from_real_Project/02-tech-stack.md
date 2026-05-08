# Tech Stack & Conventions

## Frontend

| Technology | Purpose |
|---|---|
| **Vanilla JS (ES5)** | No framework - `var`, function expressions, no arrow functions |
| **HTML5** | SPA shell with semantic elements, ARIA, Open Graph, JSON-LD |
| **CSS3** | Custom properties, dark/light theme, grid/flexbox, responsive |
| **Vitest + jsdom** | Unit testing (30+ tests) |

## Backend

| Technology | Purpose |
|---|---|
| **Node.js + Express** | HTTP server with middleware stack |
| **better-sqlite3** | Synchronous SQLite3 (no async/await needed) |
| **bcryptjs** | Password hashing (10 salt rounds) |
| **jsonwebtoken** | JWT auth (7-day expiry) |
| **Stripe SDK** | Payment processing |
| **express-rate-limit** | Rate limiting (200 general, 20 auth per 15min) |

## External Integrations
- **Google Identity Services** - OAuth 2.0 login
- **Stripe.js v3** - Client-side card element

## Coding Conventions

### ES5 throughout
```js
// No arrow functions, no template literals, no const/let
var products = [];
function formatPrice(price) {
    return '$' + price.toFixed(2);
}
```

### Hungarian-ish prefixes
- `pfName`, `pfPrice`, `pfImage` - "product form" field names

### BEM-like CSS naming
```css
.product-card__image
.cart-sidebar__coupon-apply
.btn--primary
```

### CSS Custom Properties for theming
```css
:root {
    --primary: #0071e3;
    --bg: #ffffff;
    --text: #1d1d1f;
}
[data-theme="dark"] {
    --bg: #1d1d1f;
    --text: #f5f5f7;
}
```
Zero hardcoded colors in component styles.
