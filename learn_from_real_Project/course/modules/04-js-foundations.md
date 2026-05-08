# Module 4: JavaScript Foundations - Utilities & State

## Learning Objectives
- Build reusable utility functions
- Implement localStorage abstraction with error handling
- Create authentication flow (register/login/logout)
- Build coupon validation and discount calculation
- Generate star rating HTML

## Watch: `js/utils.js` (215 lines)

This is the **foundation layer** - every other JS file depends on it. It's loaded first.

### localStorage Wrappers (`utils.js:41-48`)

```js
function getFromStorage(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; }
    catch { return []; }
}

function setToStorage(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}
```

**Why the try/catch?** Private browsing mode in some browsers throws errors on localStorage. The try/catch handles this gracefully.

**Why `|| []`?** When the key doesn't exist, `getItem` returns `null`. `JSON.parse(null)` throws. The `|| []` ensures we always get an array back.

**Why `|| []` and not `|| null`?** Many callers iterate over the result. An empty array is safer than null.

### Specific Storage Wrappers (`utils.js:50-64`)

```js
function getCartFromStorage() { return getFromStorage('cart'); }
function setCartToStorage(cart) { setToStorage('cart', cart); }
function getWishlistFromStorage() { return getFromStorage('wishlist'); }
function setWishlistToStorage(list) { setToStorage('wishlist', list); }
```

**Pattern**: Thin wrappers that provide semantic names. If you change the storage key later, you change it in one place.

### Price Formatting (`utils.js:37-39`)

```js
function formatPrice(price) {
    return '$' + price.toFixed(2);
}
```

Simple, but used everywhere. `toFixed(2)` ensures consistent decimal places.

### Authentication (`utils.js:71-98`)

```js
function login(email, password) {
    var users = getFromStorage('users');
    var user = null;
    for (var i = 0; i < users.length; i++) {
        if (users[i].email === email && users[i].password === password) {
            user = users[i]; break;
        }
    }
    if (!user) return { success: false, error: 'Invalid email or password.' };
    setToStorage('currentUser', { name: user.name, email: user.email });
    return { success: true, user: { name: user.name, email: user.email } };
}
```

**Pattern**: Return `{ success: true/false, user/data, error }` objects. This consistent return format is used by ALL utility functions, making error handling predictable.

```js
function register(name, email, password) {
    var users = getFromStorage('users');
    for (var i = 0; i < users.length; i++) {
        if (users[i].email === email) 
            return { success: false, error: 'Email already registered.' };
    }
    users.push({ name: name, email: email, password: password });
    setToStorage('users', users);
    setToStorage('currentUser', { name: name, email: email });
    return { success: true, user: { name: name, email: email } };
}
```

### Coupon System (`utils.js:31-35, 169-179`)

```js
var COUPONS = {
    SAVE10: { type: 'percent', value: 10, label: '10% Off' },
    SAVE20: { type: 'fixed', value: 20, label: '$20 Off' },
    FREESHIP: { type: 'freeshipping', value: 0, label: 'Free Shipping' }
};

function applyCoupon(code) {
    var coupon = COUPONS[code.toUpperCase().trim()];
    if (!coupon) return { success: false, error: 'Invalid coupon code.' };
    return { success: true, code: code.toUpperCase().trim(), coupon: coupon };
}

function calculateDiscount(coupon, subtotal) {
    if (coupon.type === 'percent') return subtotal * (coupon.value / 100);
    if (coupon.type === 'fixed') return Math.min(coupon.value, subtotal);
    return 0;
}
```

**Why `toUpperCase().trim()`?** Users type codes in various formats. Normalize the input.

**Why `Math.min(coupon.value, subtotal)`?** A fixed discount should never exceed the subtotal (no negative prices).

### JWT Decoding (`utils.js:4-12`)

```js
function decodeJWT(token) {
    try {
        var payload = token.split('.')[1];
        var raw = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
        return JSON.parse(raw);
    } catch (e) { return null; }
}
```

JWT tokens have 3 parts: `header.payload.signature`. This extracts the payload (second part) and decodes the base64url format. Used for Google OAuth credential decoding.

### Google OAuth Login (`utils.js:14-29`)

```js
function loginWithGoogle(credential) {
    var data = decodeJWT(credential);
    if (!data || !data.email) return { success: false, error: 'Google authentication failed.' };
    var users = getFromStorage('users');
    var existing = null;
    for (var i = 0; i < users.length; i++) {
        if (users[i].email === data.email) { existing = users[i]; break; }
    }
    if (!existing) {
        var name = data.name || data.email.split('@')[0];
        users.push({ name: name, email: data.email, password: 'google_oauth', googleId: data.sub });
        setToStorage('users', users);
    }
    setToStorage('currentUser', { name: data.name || data.email.split('@')[0], email: data.email, picture: data.picture || '' });
    return { success: true, user: ... };
}
```

### Order Management (`utils.js:114-137`)

```js
function placeOrder(cart, total, userEmail) {
    var order = {
        id: Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase(),
        date: new Date().toISOString(),
        items: cart.map(function (i) { return { id: i.id, name: i.name, price: i.price, qty: i.qty, image: i.image }; }),
        total: total,
        userEmail: userEmail || 'guest'
    };
    orders.push(order);
    setToStorage('orders', orders);
    return order;
}
```

**Order ID pattern**: `Date.now().toString(36)` converts timestamp to base36 (compact alphanumeric), `Math.random().toString(36).substring(2,6)` adds 4 random chars. Result: short, unique, sortable order IDs.

### Toast Notifications (`utils.js:199-211`)

```js
function showToast(message, type) {
    var container = document.getElementById('toastContainer');
    var toast = document.createElement('div');
    toast.className = 'toast toast--' + type;
    toast.textContent = message;
    toast.setAttribute('role', 'alert');
    container.appendChild(toast);
    requestAnimationFrame(function () { toast.classList.add('toast--show'); });
    setTimeout(function () {
        toast.classList.remove('toast--show');
        setTimeout(function () { toast.remove(); }, 300);
    }, 3000);
}
```

**Why `requestAnimationFrame`?** The browser needs a frame to render the element before transitioning. Without this, the slide-in animation doesn't work (both initial and final states would be set in the same frame).

## Do: Exercises

1. **Trace the data flow**: In `login()`, what happens step by step? Where does `getFromStorage('users')` look for data? What format is the data stored in?
2. **Test coupon logic**: What does `calculateDiscount({type:'percent',value:10}, 100)` return? What about `{type:'fixed',value:50}, 30`?
3. **Modify formatPrice**: Change it to format as `$1,199.00` (with comma separators). Hint: `toLocaleString('en-US')`.

## Challenge

1. Add a new coupon type `buy1get1` that calculates a 50% discount on the cheapest item in the cart. Modify `calculateDiscount` to accept the cart array as a third parameter.
2. The `getFromStorage` function returns `[]` for missing keys. But `getCurrentUser` needs to return `null` when no user is logged in. Why are these different? Where does this distinction matter?
3. Add a `validateEmail` function that checks if an email has `@` and a domain. Use it in the `register()` function to reject invalid emails.

## Key Takeaway
Utility functions with **consistent return formats** (`{success, data/error}`) and **defensive coding** (try/catch, input normalization, edge case handling) make the rest of the app simple and predictable.
