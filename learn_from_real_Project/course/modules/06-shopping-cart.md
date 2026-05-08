# Module 6: Shopping Cart - State & UX

## Learning Objectives
- Manage shopping cart state with localStorage persistence
- Implement quantity controls with stock limits
- Calculate subtotals, discounts, and totals
- Build a slide-in cart drawer with body scroll lock
- Handle coupon application and removal

## Watch: `js/cart.js` (128 lines)

### Cart State (`cart.js:1-2`)

```js
var cart = [];
var appliedCoupon = null;
```

Two global variables: the cart array (persisted) and the applied coupon (session-only).

### Initialization (`cart.js:4-9`)

```js
function initCart() {
    cart = getCartFromStorage();  // Load from localStorage
    appliedCoupon = null;         // Reset coupon
    renderCart();                 // Update UI
    updateCartCount();            // Update badge
}
```

### Add to Cart with Stock Limits (`cart.js:11-34`)

```js
function addToCart(productId) {
    // Find product in catalog
    var product = null;
    for (var i = 0; i < products.length; i++) {
        if (products[i].id === productId) { product = products[i]; break; }
    }
    if (!product) return;
    
    var maxStock = product.stock || 10;
    var existing = null;
    for (var j = 0; j < cart.length; j++) {
        if (cart[j].id === productId) { existing = cart[j]; break; }
    }
    
    var currentQty = existing ? existing.qty : 0;
    if (currentQty >= maxStock) {
        showToast('Sorry, only ' + maxStock + ' available', 'error');
        return;
    }
    
    // Increment or add
    if (existing) { existing.qty += 1; }
    else { cart.push({ id: product.id, name: product.name, price: product.price, image: product.image, qty: 1 }); }
    
    appliedCoupon = null;  // Reset coupon on cart change
    setCartToStorage(cart);
    renderCart();
    updateCartCount();
    showToast(product.name + ' added to cart', 'success');
}
```

**Key patterns**:
- **Stock limit check** prevents exceeding available inventory
- **Coupon reset** whenever cart changes (prevents stale discounts)
- **Persistence** via `setCartToStorage` after every mutation
- **User feedback** with toast notifications

### Remove from Cart (`cart.js:36-47`)

```js
function removeFromCart(productId) {
    var item = null;
    for (var i = 0; i < cart.length; i++) {
        if (cart[i].id === productId) { item = cart[i]; break; }
    }
    cart = cart.filter(function (i) { return i.id !== productId; });
    if (cart.length === 0) appliedCoupon = null;
    setCartToStorage(cart);
    renderCart();
    updateCartCount();
    if (item) showToast(item.name + ' removed from cart', 'error');
}
```

### Quantity Controls (`cart.js:49-61`)

```js
function updateQty(productId, delta) {
    var item = null;
    for (var i = 0; i < cart.length; i++) {
        if (cart[i].id === productId) { item = cart[i]; break; }
    }
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) { removeFromCart(productId); return; }
    appliedCoupon = null;
    setCartToStorage(cart);
    renderCart();
    updateCartCount();
}
```

**Why pass `delta` (+1 or -1)?** This single function handles both increment and decrement. The event listeners pass `1` or `-1`.

### Price Calculations (`cart.js:63-76`)

```js
function getSubtotal() {
    var sum = 0;
    for (var i = 0; i < cart.length; i++) sum += cart[i].price * cart[i].qty;
    return sum;
}

function getDiscount() {
    if (!appliedCoupon) return 0;
    return calculateDiscount(appliedCoupon.coupon, getSubtotal());
}

function getCartTotal() {
    return getSubtotal() - getDiscount();
}
```

**Pattern**: Separate calculation functions that are called from both `renderCart()` and the checkout flow.

### Cart Rendering (`cart.js:78-109`)

```js
function renderCart() {
    var container = document.getElementById('cartItems');
    if (cart.length === 0) {
        container.innerHTML = '<p>Your cart is empty.</p>';
        return;
    }
    
    container.innerHTML = cart.map(function (item) {
        return '<div class="cart-item">' +
            '<img src="' + item.image + '" alt="' + item.name + '">' +
            '<div>' +
            '<div>' + item.name + '</div>' +
            '<div>' + formatPrice(item.price) + '</div>' +
            '<div>' +
            '<button class="dec-qty" data-id="' + item.id + '">&minus;</button>' +
            '<span>' + item.qty + '</span>' +
            '<button class="inc-qty" data-id="' + item.id + '">+</button>' +
            '<button class="remove-item" data-id="' + item.id + '">Remove</button>' +
            '</div></div>' +
            '<div>' + formatPrice(item.price * item.qty) + '</div></div>';
    }).join('');
    
    // Update totals
    var discount = getDiscount();
    var subtotal = getSubtotal();
    var total = subtotal - discount;
    // ... render subtotal, discount line, total
}
```

**Note**: The cart footer is updated directly by replacing the `<div>` that contains totals.

### Cart Badge (`cart.js:111-115`)

```js
function updateCartCount() {
    var count = 0;
    for (var i = 0; i < cart.length; i++) count += cart[i].qty;
    document.getElementById('cartCount').textContent = count;
}
```

Counts **total items** (sum of quantities), not unique products.

### Cart Sidebar Open/Close (`cart.js:117-128`)

```js
function openCart() {
    document.getElementById('cartSidebar').classList.add('active');
    document.getElementById('overlay').classList.add('active');
    document.body.style.overflow = 'hidden';  // Prevent background scroll
    setTimeout(function () { document.getElementById('cartClose').focus(); }, 100);
}

function closeCart() {
    document.getElementById('cartSidebar').classList.remove('active');
    document.getElementById('overlay').classList.remove('active');
    document.body.style.overflow = '';  // Restore scroll
}
```

**Why `overflow: hidden`?** When the cart sidebar is open, scrolling the main page would be disorienting. This locks the body scroll.

**Why `setTimeout` for focus?** The element needs to be visible (transition completed) before focus can move to it.

## Do: Exercises

1. **Cart lifecycle**: Click "Add to Cart" on a product. Trace: `addToCart()` → `renderCart()` → `updateCartCount()`. Check localStorage to see the stored data.

2. **Stock limits**: Try to add more than 10 of the same product. What happens? Find the line that prevents this.

3. **Coupon application**: Apply "SAVE10". Watch the discount appear in the cart. Then change the quantity. Why does the coupon reset?

## Challenge

1. Currently, the cart doesn't check stock limits on quantity increment (only on initial add). Fix `updateQty()` to check `maxStock` before allowing increase.

2. Add a "Clear Cart" button that removes all items. You'll need to: add the UI in `index.html`, add a `clearCart()` function in `cart.js`, and wire the event in `app.js`.

3. The coupon resets on any cart change. But what if the user wants to change quantity without losing their coupon? Modify the code to re-validate the coupon after cart changes instead of clearing it.

## Key Takeaway
Cart state management in vanilla JS follows a simple pattern: **mutate → persist → re-render → update badge**. Every user action follows this cycle, keeping the UI in sync with localStorage.
