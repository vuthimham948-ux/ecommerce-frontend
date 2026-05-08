# Architecture Overview

## High-Level Structure

```
ecommerce-frontend/
├── index.html          # SPA shell - single HTML with all sections
├── css/                # 5 feature-based CSS files
├── js/                 # 6 layered JavaScript files
├── assets/             # Images & fonts
├── tests/              # Vitest unit tests
├── server/             # Express.js backend
│   ├── index.js        # Entry point
│   ├── db.js           # SQLite schema
│   ├── seed.js         # Seed data
│   ├── middleware/     # Auth middleware
│   └── routes/         # API routes
├── sw.js               # Service Worker (PWA)
├── netlify.toml        # Netlify deployment
└── vercel.json         # Vercel deployment
```

## Key Architectural Decisions

### 1. Dual-Mode (Offline-First + API)
The app works **100% standalone** using `localStorage` and a hardcoded products array. When the backend is detected (via `/api/health`), it seamlessly switches to server-backed mode. This enables:
- Demo without backend
- Graceful degradation if API goes down
- Full-featured mode when server is available

### 2. Section-Based SPA (No Router)
Rather than a client-side router, all sections exist in `index.html` and visibility is toggled with `display: none/block`. Navigation uses hash links for smooth scrolling.

### 3. Layered Script Loading
JS files are loaded in dependency order (no bundler):
```
utils.js → products.js → cart.js → api.js → admin.js → app.js
```
Each file adds to the global scope, simulating a module system.

### 4. Feature-Based CSS
5 focused CSS files instead of one monolith:
- `style.css` - Design system, layout, theme variables
- `products.css` - Product grid, cards, detail modal
- `cart.css` - Cart drawer, quantity controls
- `pages.css` - About/Contact sections
- `admin.css` - Admin dashboard tables/forms
