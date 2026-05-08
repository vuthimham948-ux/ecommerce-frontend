# Learn From Real Project - Full Course

## A Complete 12-Module Course Built From a Production E-Commerce App

This course teaches full-stack JavaScript development by studying, modifying, and extending a real production-quality iPhone Store application. Every concept is immediately applied to actual code.

## How This Course Works

Each module has:
- **Watch** - Read real code from the project with detailed explanations
- **Understand** - Key concepts explained through examples in the codebase
- **Do** - Hands-on exercises that modify or extend the actual project
- **Challenge** - Open-ended tasks to reinforce learning

## Prerequisites
- Basic HTML/CSS/JavaScript knowledge
- Node.js installed
- A code editor

## Modules

| # | Module | Files Studied | Concepts |
|---|--------|--------------|----------|
| 1 | [Project Setup & Overview](modules/01-project-setup.md) | `package.json`, `index.html`, server files | Dev environment, tech stack, architecture overview |
| 2 | [HTML SPA Shell & Accessibility](modules/02-html-spa.md) | `index.html` | Semantic HTML, ARIA, modals, meta tags, JSON-LD SEO |
| 3 | [CSS Design System & Theming](modules/03-css-design-system.md) | `css/style.css`, `css/products.css`, `css/cart.css` | CSS variables, dark/light theme, BEM naming, responsive design |
| 4 | [JavaScript Foundations - Utilities & State](modules/04-js-foundations.md) | `js/utils.js` | localStorage abstraction, auth helpers, price formatting, coupon logic |
| 5 | [Product Catalog - Rendering & Filtering](modules/05-product-catalog.md) | `js/products.js` | Data-driven rendering, search/filter/sort, skeleton loading, wishlist |
| 6 | [Shopping Cart - State & UX](modules/06-shopping-cart.md) | `js/cart.js` | Cart state management, quantity controls, discount calculations, slide-in drawer |
| 7 | [API Layer - Dual Mode Pattern](modules/07-api-layer.md) | `js/api.js` | Fetch wrapper, JWT tokens, dual-mode architecture, health check |
| 8 | [App Controller - Events & Integration](modules/08-app-controller.md) | `js/app.js` | Event delegation, Stripe payments, Google OAuth, checkout flow |
| 9 | [Admin Dashboard - CRUD Operations](modules/09-admin-dashboard.md) | `js/admin.js` | CRUD admin panel, event delegation, form validation, tab switching |
| 10 | [Express Backend & SQLite](modules/10-express-backend.md) | `server/index.js`, `server/db.js`, `server/seed.js` | Express setup, SQLite schema, seed data, rate limiting, middleware |
| 11 | [API Routes - REST Endpoints](modules/11-api-routes.md) | `server/routes/*.js`, `server/middleware/auth.js` | RESTful CRUD, server-side price validation, JWT auth, role-based access |
| 12 | [Testing with Vitest](modules/12-testing.md) | `tests/utils.test.js`, `vitest.config.js` | Unit testing, mocking, test-driven development patterns |
| Capstone | [Build Your Own Feature](modules/13-capstone.md) | All files | Apply everything - add a new feature to the app |

## Quick Start
```bash
# Frontend only (no server needed)
open index.html

# With backend
cd server && npm install && node seed.js && node index.js
# Then open http://localhost:3001

# Run tests
npm test
```

## Project Reference
- Total: ~4,000 lines across 20+ source files
- Frontend: Vanilla JS (ES5), HTML5, CSS3
- Backend: Express.js, SQLite (better-sqlite3)
- Testing: Vitest + jsdom
- Payments: Stripe
- Auth: JWT + Google OAuth
