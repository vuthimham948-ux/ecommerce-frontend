# Module 11: API Routes - REST Endpoints

## Learning Objectives
- Build RESTful CRUD endpoints with Express Router
- Implement JWT authentication middleware (required + optional)
- Enforce role-based access control
- Validate data server-side to prevent tampering
- Handle JSON columns in SQLite

## Watch: `server/middleware/auth.js` (36 lines)

### Three Levels of Auth Middleware

```js
// REQUIRED auth - rejects if no valid token
function authMiddleware(req, res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Authentication required.' });
    }
    try {
        const token = header.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret');
        req.user = decoded;
        next();
    } catch {
        return res.status(401).json({ error: 'Invalid or expired token.' });
    }
}

// ADMIN check - requires auth + admin role
function adminMiddleware(req, res, next) {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required.' });
    }
    next();
}

// OPTIONAL auth - attaches user if token present, continues anyway
function optionalAuth(req, res, next) {
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
        try {
            req.user = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret');
        } catch { req.user = null; }
    }
    next();
}
```

**Usage patterns**:
- `authMiddleware` alone: logged-in users only (e.g., create order)
- `authMiddleware` + `adminMiddleware`: admin-only (e.g., CRUD products)
- `optionalAuth`: works for both guests and logged-in users (e.g., submit review)

## Watch: `server/routes/products.js` (73 lines)

### GET /api/products - List with Search/Filter/Sort

```js
router.get('/', (req, res) => {
    const db = getDB();
    const { search, category, sort } = req.query;
    
    let sql = 'SELECT * FROM products WHERE 1=1';
    const params = [];
    
    if (category && category !== 'all') {
        sql += ' AND category = ?';
        params.push(category);
    }
    if (search) {
        sql += ' AND (name LIKE ? OR description LIKE ?)';
        params.push('%' + search + '%', '%' + search + '%');
    }
    if (sort === 'price-asc') sql += ' ORDER BY price ASC';
    else if (sort === 'price-desc') sql += ' ORDER BY price DESC';
    else sql += ' ORDER BY id ASC';
    
    const products = db.prepare(sql).all(...params);
    res.json(products.map(p => ({ 
        ...p, 
        colors: JSON.parse(p.colors || '[]'), 
        specs: JSON.parse(p.specs || '{}') 
    })));
});
```

**Dynamic SQL building**: Start with `WHERE 1=1` (always true), conditionally add clauses. This avoids complex conditional logic.

**SQL Injection prevention**: Using `?` parameterized queries. `better-sqlite3` safely escapes these.

**JSON parsing**: `colors` and `specs` are stored as JSON strings in SQLite. The API parses them before sending to the client.

### POST /api/products - Create (Admin Only)

```js
router.post('/', authMiddleware, adminMiddleware, (req, res) => {
    const db = getDB();
    const { name, price } = req.body;
    if (!name || !price) return res.status(400).json({ error: 'Name and price required' });
    
    const result = db.prepare(
        'INSERT INTO products (name, description, price, image, category, colors, specs, stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(name, description, price, image, category, JSON.stringify(colors), JSON.stringify(specs), stock);
    
    // Return created product
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ ...product, colors: JSON.parse(product.colors), specs: JSON.parse(product.specs) });
});
```

**`result.lastInsertRowid`**: better-sqlite3 returns the inserted row's ID. Use it to fetch the complete created record.

**`res.status(201)`**: Created - proper HTTP status for resource creation.

### PUT /api/products/:id - Update (Admin Only)

```js
router.put('/:id', authMiddleware, adminMiddleware, (req, res) => {
    const db = getDB();
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Product not found' });
    
    // Only update provided fields; keep existing values for omitted fields
    db.prepare('UPDATE products SET name=?, description=?, price=?, ... WHERE id=?').run(
        name || existing.name,
        description !== undefined ? description : existing.description,
        price !== undefined ? parseFloat(price) : existing.price,
        // ...
        req.params.id
    );
    // Return updated product
});
```

**Partial update pattern**: Only update fields that were provided. Keep existing values for omitted fields.

### DELETE /api/products/:id (Admin Only)

```js
router.delete('/:id', authMiddleware, adminMiddleware, (req, res) => {
    const db = getDB();
    const result = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true });
});
```

**`result.changes`**: better-sqlite3 returns the number of affected rows. Zero means the ID didn't exist.

## Watch: `server/routes/users.js` (60 lines)

### POST /api/auth/register

```js
router.post('/register', (req, res) => {
    const db = getDB();
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'All fields required' });
    
    // Check for duplicate email
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) return res.status(400).json({ error: 'Email already registered' });
    
    // Hash password and insert
    const hash = bcrypt.hashSync(password, 10);
    const result = db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run(name, email, hash, 'user');
    
    // Generate JWT and return
    const user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(result.lastInsertRowid);
    const token = generateToken(user);
    res.status(201).json({ token, user });
});
```

### POST /api/auth/login

```js
router.post('/login', (req, res) => {
    const db = getDB();
    const { email, password } = req.body;
    // Find user
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) return res.status(400).json({ error: 'Invalid email or password' });
    // Compare password with bcrypt hash
    if (user.password && !bcrypt.compareSync(password, user.password)) {
        return res.status(400).json({ error: 'Invalid email or password' });
    }
    // Generate JWT
    const token = generateToken(user);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});
```

**Why the same error message?** "Invalid email or password" doesn't reveal whether the email exists. This prevents email enumeration attacks.

### JWT Generation (`users.js:10-12`)

```js
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

function generateToken(user) {
    return jwt.sign(
        { id: user.id, email: user.email, name: user.name, role: user.role },
        JWT_SECRET,
        { expiresIn: '7d' }
    );
}
```

**Token payload**: Contains id, email, name, role. These are available in `req.user` after auth middleware.

## Watch: `server/routes/orders.js` (57 lines)

### Server-Side Price Validation (`orders.js:12-21`)

This is the **most important security pattern** in the project:

```js
router.post('/', authMiddleware, (req, res) => {
    const { items, total } = req.body;
    if (!items || !items.length) return res.status(400).json({ error: 'Cart is empty' });

    // CRITICAL: Recalculate total from database, don't trust client!
    var serverTotal = 0;
    for (var i = 0; i < items.length; i++) {
        var product = db.prepare('SELECT price FROM products WHERE id = ?').get(items[i].id);
        if (!product) return res.status(400).json({ error: 'Product ' + items[i].id + ' not found' });
        serverTotal += product.price * (items[i].qty || 1);
    }
    serverTotal = Math.round(serverTotal * 100) / 100;
    var clientTotal = Math.round(parseFloat(total) * 100) / 100;
    
    // If totals don't match, reject the order
    if (serverTotal !== clientTotal) {
        return res.status(400).json({ error: 'Order total mismatch. Please refresh and try again.' });
    }
    // ... proceed with order creation
});
```

**Why this matters**: A malicious user could modify the JavaScript to send a lower price. The server **always** re-calculates prices from the database.

### Order Status Validation (`orders.js:45-55`)

```js
router.put('/:id/status', authMiddleware, adminMiddleware, (req, res) => {
    const { status } = req.body;
    const valid = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
    if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });
    // ... update order
});
```

**Whitelist validation**: Only allow specific status values. Reject anything else.

## Watch: `server/routes/reviews.js` (26 lines)

### POST with Optional Auth

```js
router.post('/', optionalAuth, (req, res) => {
    const db = getDB();
    const { productId, rating, comment } = req.body;
    if (!productId || !rating || rating < 1 || rating > 5) 
        return res.status(400).json({ error: 'Product ID and rating (1-5) required' });
    
    // Verify product exists
    const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    
    const userName = req.user ? req.user.name : 'Anonymous';
    const userId = req.user ? req.user.id : null;
    
    const result = db.prepare('INSERT INTO reviews (product_id, user_id, user_name, rating, comment) VALUES (?, ?, ?, ?, ?)').run(
        productId, userId, userName, rating, comment || ''
    );
    const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(review);
});
```

**Pattern**: `optionalAuth` allows anonymous reviews. The server checks if the user is authenticated and uses their name if so; otherwise "Anonymous".

## Watch: `server/routes/coupons.js` (31 lines)

### Coupon Validation

```js
var COUPONS = {
    SAVE10: { type: 'percent', value: 10, label: '10% Off' },
    SAVE20: { type: 'fixed', value: 20, label: '$20 Off' },
    FREESHIP: { type: 'freeshipping', value: 0, label: 'Free Shipping' }
};

router.post('/validate', (req, res) => {
    var { code, subtotal } = req.body;
    var coupon = COUPONS[code.toUpperCase().trim()];
    if (!coupon) return res.status(404).json({ success: false, error: 'Invalid coupon code.' });
    // Calculate and return discount
});
```

## Watch: `server/routes/stripe.js` (29 lines)

### Payment Intent Creation with Mock Mode

```js
router.post('/create-payment-intent', authMiddleware, async (req, res) => {
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    
    if (!stripeKey || stripeKey.startsWith('sk_test_')) {
        // Real Stripe integration
        const stripe = require('stripe')(stripeKey);
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(parseFloat(total) * 100),
            currency: 'usd',
            metadata: { userId: String(req.user.id) }
        });
        return res.json({ clientSecret: paymentIntent.client_secret });
    }
    
    // Mock mode when no Stripe key
    res.json({ clientSecret: null, testMode: true, 
              message: 'Set STRIPE_SECRET_KEY for real payments. Using mock mode.' });
});
```

## Do: Exercises

1. **Trace an order**: Create an order in API mode. Open DevTools Network tab. What data is sent in the POST to `/api/orders`? What does the server return?

2. **Test price validation**: Try submitting an order with a modified price. What error do you get? Why can't you do this from the normal UI?

3. **Test auth middleware**: Try accessing `/api/orders` without a token. What status code do you get?

## Challenge

1. The products API returns all products including the `colors` JSON. Create a new endpoint `GET /api/products/:id/colors` that returns just the color array.

2. Add pagination to the products list: add `page` and `limit` query parameters. Use SQL `LIMIT ? OFFSET ?`.

3. The orders API accepts `shipping` data but doesn't validate it. Add validation that `shipping.name` and `shipping.address` are required.

## Key Takeaway
Server-side validation is NOT optional - **never trust the client**. The server must re-validate everything: prices (from database), authentication (via JWT), authorization (role checks), and input format (whitelist validation). Parameterized queries prevent SQL injection. Proper HTTP status codes (201 Created, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found) make the API predictable.
