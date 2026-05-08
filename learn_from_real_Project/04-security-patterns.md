# Security Patterns Learned

## 1. Server-Side Price Validation
**Never trust the client.** When creating an order, the server re-calculates prices from the database instead of using client-submitted prices:

```js
// server/routes/orders.js
var product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.productId);
var dbPrice = parseFloat(product.price);
// Use dbPrice, NOT item.price from client
```

## 2. Rate Limiting
```js
// server/index.js
var generalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });
var authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
```

## 3. JWT Auth Middleware Stack
Three middleware levels for flexible auth:

| Middleware | Behavior |
|---|---|
| `authMiddleware` | Rejects if no valid JWT |
| `adminMiddleware` | Rejects if user role !== 'admin' |
| `optionalAuth` | Attaches user if token present, continues anyway |

```js
// server/middleware/auth.js
function authMiddleware(req, res, next) {
    var token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'No token' });
    try {
        req.user = jwt.verify(token, secret);
        next();
    } catch(e) {
        res.status(401).json({ error: 'Invalid token' });
    }
}
```

## 4. SQL Injection Prevention
Parameterized queries via better-sqlite3 prepared statements:
```js
db.prepare('SELECT * FROM users WHERE email = ?').get(email);
```

## 5. Password Hashing
bcrypt with 10 salt rounds:
```js
var hashed = bcrypt.hashSync(password, 10);
```

## 6. Input Validation
- Product creation: requires name + price
- Reviews: rating must be 1-5
- Orders: items must be non-empty array
- Status updates: whitelist of allowed values
