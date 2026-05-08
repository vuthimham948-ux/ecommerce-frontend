# Module 1: Project Setup & Architecture Overview

## Learning Objectives
- Set up the project on your machine
- Understand the dual-mode architecture (offline + API)
- Navigate the codebase structure

## Watch: The Project Tree

```
ecommerce-frontend/
├── index.html         # SPA shell (352 lines)
├── css/               # 5 CSS files (1,463 lines total)
│   ├── style.css      #   Design system, layout, theme
│   ├── products.css   #   Product grid & cards
│   ├── cart.css       #   Cart sidebar
│   ├── pages.css      #   About & Contact
│   └── admin.css      #   Admin dashboard
├── js/                # 6 JS files (1,291 lines total)
│   ├── utils.js       #   Utilities & state
│   ├── products.js    #   Product catalog
│   ├── cart.js        #   Shopping cart
│   ├── api.js         #   API client
│   ├── admin.js       #   Admin dashboard
│   └── app.js         #   Main controller
├── tests/             # Vitest tests
│   └── utils.test.js  #   30+ unit tests (423 lines)
├── assets/            # Images & fonts
├── sw.js              # Service Worker (PWA)
└── server/            # Express.js backend
    ├── index.js       #   Entry point
    ├── db.js          #   SQLite schema
    ├── seed.js        #   Seed data
    ├── middleware/    #   Auth middleware
    └── routes/        #   API routes
```

## Understand: The Dual-Mode Architecture

This is the **key architectural pattern** of the project. Look at `js/api.js:1`:

```js
var API_MODE = false;
```

Every operation checks this flag. When the backend is available (detected via `/api/health`), it uses the API. Otherwise, it falls back to `localStorage`.

**File: `js/api.js:18-23`** - Health check:
```js
function checkAPI() {
    return fetch('/api/health').then(function (r) { return r.ok; }).then(function (ok) {
        API_MODE = ok;
        return ok;
    }).catch(function () { API_MODE = false; return false; });
}
```

**Why this matters**: You can open `index.html` directly in a browser and everything works. No server needed for the demo. This is a production pattern for building resilient apps.

## Understand: Layered Script Loading

**File: `index.html:338-343`** - Scripts load in dependency order:
```html
<script src="/js/utils.js"></script>    <!-- 1. Foundation -->
<script src="/js/products.js"></script>  <!-- 2. Product data -->
<script src="/js/cart.js"></script>      <!-- 3. Cart state -->
<script src="/js/api.js"></script>       <!-- 4. API client -->
<script src="/js/admin.js"></script>     <!-- 5. Admin panel -->
<script src="/js/app.js"></script>       <!-- 6. Main controller -->
```

Each file adds to the global scope. This simulates a module system without a bundler.

## Understand: ES5 Convention

The entire project uses ES5 syntax (no arrow functions, no `const`/`let`, no template literals):

```js
// File: js/products.js:67-95
function renderProducts() {
    var grid = document.getElementById('productsGrid');
    var empty = document.getElementById('productsEmpty');
    // ...
}
```

## Do: Setup

```bash
# 1. Navigate to the project
cd /home/zoneclone/Collection_Web_Full_stack_dev/ecommerce-frontend

# 2. Open index.html in a browser to see the offline mode
# (Just double-click index.html or use a local server)

# 3. Set up the backend
cd server
npm install
node seed.js        # Seeds 7 iPhones + 2 users
node index.js       # Starts server on port 3001

# 4. Open http://localhost:3001 - now API mode is active!

# 5. Run tests
cd ..
npm test
```

## Do: Explore Exercises

1. **Find the dual-mode branches**: Search for `if (API_MODE)` in the JavaScript files. Count how many times the app checks this flag.
2. **Identify the file roles**: Open each JS file and read its first 10 lines. Notice the global variables each file declares.
3. **Test the offline mode**: Close the server, refresh the browser. Notice everything still works.

## Challenge

1. The project has 6 JS files loaded via `<script>` tags. Create a dependency diagram showing which functions in which file depend on functions from other files.
2. Look at `js/app.js:210-242`. This is the `DOMContentLoaded` handler. Identify the exact startup sequence (what happens first, second, third...).
3. Try opening `index.html` directly from the filesystem (file:// protocol). Identify what doesn't work in this mode vs. serving from localhost.

## Key Takeaway
The dual-mode (offline-first + API) architecture means **the frontend is a complete, working application** that optionally upgrades when the backend is available. This pattern is valuable for demos, development, and resilience.
