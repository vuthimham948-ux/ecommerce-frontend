# Module 10: Express Backend & SQLite

## Learning Objectives
- Set up an Express.js server with middleware
- Create a SQLite database with better-sqlite3
- Design database schema with foreign keys and constraints
- Implement rate limiting
- Seed a database with initial data

## Watch: `server/index.js` (53 lines)

### Server Entry Point (`index.js:1-53`)

```js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3001;
```

### Rate Limiting (`index.js:10-22`)

```js
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,  // 15 minutes
    max: 200,                    // 200 requests per window
    message: { error: 'Too many requests, please try again later.' }
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,                     // Stricter limit for auth
    message: { error: 'Too many login attempts, please try again later.' }
});
```

**Why two limiters?** Auth endpoints need stricter limits to prevent brute-force attacks.

### Middleware Stack (`index.js:24-28`)

```js
app.use(cors());                  // Allow cross-origin requests
app.use(express.json());          // Parse JSON request bodies
app.use('/api/', limiter);        // Rate limit all API routes
app.use('/api/auth/login', authLimiter);   // Extra strict for login
app.use('/api/auth/register', authLimiter); // Extra strict for register
```

**Order matters**: CORS must come before route handlers. Rate limiters apply before the actual route logic.

### Static Files & Routes (`index.js:30-41`)

```js
app.use(express.static(path.join(__dirname, '..')));  // Serve frontend files

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/products', require('./routes/products'));
app.use('/api/auth', require('./routes/users'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/stripe', require('./routes/stripe'));
app.use('/api/coupons', require('./routes/coupons'));
```

### SPA Fallback (`index.js:43-49`)

```js
app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
        res.sendFile(path.join(__dirname, '..', 'index.html'));
    } else {
        res.status(404).json({ error: 'Not found' });
    }
});
```

**Why this matters**: In an SPA, the client handles routing. Any URL (like `/products`) should serve `index.html`, not return 404. But `/api/*` URLs should return proper API errors.

## Watch: `server/db.js` (73 lines)

### Database Singleton Pattern (`db.js:7-15`)

```js
function getDB() {
    if (!db) {
        db = new Database(DB_PATH);
        db.pragma('journal_mode = WAL');
        db.pragma('foreign_keys = ON');
        initSchema();
    }
    return db;
}
```

**Why singleton?** SQLite should only be initialized once. The `getDB()` function lazily creates the connection on first use.

**WAL mode**: `PRAGMA journal_mode = WAL` enables Write-Ahead Logging for better concurrent read/write performance.

**Foreign keys**: SQLite has foreign key support OFF by default. `PRAGMA foreign_keys = ON` enables it.

### Database Schema (`db.js:18-70`)

```sql
CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    image TEXT,
    category TEXT,
    colors TEXT DEFAULT '[]',       -- JSON string
    specs TEXT DEFAULT '{}',        -- JSON string
    stock INTEGER DEFAULT 10,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,     -- UNIQUE constraint
    password TEXT,
    role TEXT DEFAULT 'user',       -- 'user' or 'admin'
    google_id TEXT,                 -- For Google OAuth
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,            -- Custom ID format: ORD-XXX
    user_id INTEGER,
    email TEXT,
    items TEXT NOT NULL,            -- JSON string
    total REAL NOT NULL,
    status TEXT DEFAULT 'pending',
    shipping_name TEXT,
    shipping_address TEXT,
    shipping_city TEXT,
    shipping_zip TEXT,
    shipping_country TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    user_id INTEGER,
    user_name TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
    comment TEXT,
    date TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

**Schema design patterns**:
- **JSON columns**: `colors`, `specs`, `items` are stored as JSON strings and parsed in application code
- **`AUTOINCREMENT`**: Auto-incrementing integer IDs for products, users, reviews
- **Custom ID format**: Orders use `ORD-{timestamp}{random}` text IDs
- **`UNIQUE`**: Email addresses are unique
- **`CHECK`**: Rating must be 1-5
- **`FOREIGN KEY ... ON DELETE CASCADE`**: When a product is deleted, its reviews are deleted too
- **`DEFAULT (datetime('now'))`**: SQLite function for automatic timestamps

## Watch: `server/seed.js` (37 lines)

### Transaction-Based Seeding (`seed.js:18-25`)

```js
const existingProducts = db.prepare('SELECT COUNT(*) as count FROM products').get();
if (existingProducts.count === 0) {
    const insert = db.prepare('INSERT INTO products (...) VALUES (...)');
    const tx = db.transaction(() => {
        for (const p of products) insert.run(p);
    });
    tx();
    console.log('Seeded ' + products.length + ' products');
}
```

**Why transactions?** Wrapping multiple inserts in a transaction is much faster (SQLite commits all at once) and atomic (all succeed or all fail).

### Seed Data

**7 iPhone products** spanning 3 categories (iPhone 15, iPhone 14, iPhone SE), with prices from $429 to $1,199.

**2 user accounts**:
- Admin: `admin@iphonestore.com` / `admin123` (role: admin)
- User: `john@example.com` / `user123` (role: user)

Passwords are bcrypt-hashed:
```js
const adminPass = bcrypt.hashSync('admin123', 10);
```

## Do: Exercises

1. **Start the server**: Run `node server/index.js` and visit `http://localhost:3001/api/health`. What JSON do you see?

2. **Examine the schema**: After starting the server, look at the SQLite database: `sqlite3 server/store.db` → `.tables` → `.schema products`

3. **Rate limiting**: Try hitting `/api/auth/login` more than 20 times rapidly. What happens? (Check the response status code.)

## Challenge

1. Add a new table `addresses` with fields: `id`, `user_id`, `street`, `city`, `zip`, `country`, `is_default`. Add a foreign key to `users`.

2. Currently the server sets `Access-Control-Allow-Origin: *`. Change it to only allow `http://localhost:3001`. What would break?

3. Add a `logger` middleware that logs every API request with method, path, and timestamp. Place it before the route handlers.

## Key Takeaway
Express + SQLite (better-sqlite3) is a powerful, zero-dependency backend stack. The schema design with JSON columns gives flexibility (like a NoSQL document store) while maintaining relational integrity with foreign keys and constraints. Synchronous queries simplify error handling vs. async ORMs.
