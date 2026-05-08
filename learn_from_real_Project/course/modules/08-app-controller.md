# Module 8: App Controller - Events & Integration

## Learning Objectives
- Master event delegation for dynamic content
- Implement modal management system
- Build checkout flow with Stripe payments
- Integrate Google OAuth
- Wire the entire application together

## Watch: `js/app.js` (565 lines)

This is the **largest file** and the **main controller**. It wires everything together: events, UI updates, third-party integrations.

### Modal System (`app.js:1-17`)

```js
function openModal(id) {
    document.getElementById(id).classList.add('active');
    document.getElementById('overlay').classList.add('active');
    document.body.style.overflow = 'hidden';
    var modal = document.getElementById(id);
    var closeBtn = modal.querySelector('.modal__close');
    if (closeBtn) setTimeout(function () { closeBtn.focus(); }, 100);
}

function closeEverything() {
    var modals = document.querySelectorAll('.modal');
    for (var i = 0; i < modals.length; i++) modals[i].classList.remove('active');
    document.getElementById('cartSidebar').classList.remove('active');
    document.getElementById('mobileNav').classList.remove('active');
    document.getElementById('overlay').classList.remove('active');
    document.body.style.overflow = '';
}
```

**What `closeEverything` does**: Closes ALL modals, the cart sidebar, and the mobile nav in one call. This is bound to `Escape` key (`app.js:246-248`):

```js
document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeEverything();
});
```

### Auth UI Rendering (`app.js:28-44`)

```js
function renderAuthUI() {
    var user = getCurrentUser();
    var auth = document.getElementById('headerAuth');
    var userMenu = document.getElementById('headerUser');
    var userName = document.getElementById('userName');
    
    if (user) {
        auth.style.display = 'none';          // Hide login/signup buttons
        userMenu.style.display = 'flex';      // Show user name
        userName.textContent = user.name;
    } else {
        auth.style.display = 'flex';
        userMenu.style.display = 'none';
    }
    updateAdminNav();
    
    // Show/hide admin section
    var isAdmin = user && user.role === 'admin';
    document.getElementById('admin').style.display = isAdmin ? 'block' : 'none';
}
```

### Event Delegation Pattern (`app.js:250-265`)

This is the most important pattern in the app:

```js
document.getElementById('productsGrid').addEventListener('click', function (e) {
    // Single listener handles ALL clicks inside the grid
    var btn = e.target.closest('.add-to-cart');
    if (btn) { addToCart(parseInt(btn.dataset.id)); return; }
    
    var view = e.target.closest('.quick-view');
    if (view) { renderProductDetail(parseInt(view.dataset.id)); return; }
    
    var wish = e.target.closest('.wishlist-btn');
    if (wish) { /* toggle wishlist */ }
});
```

**Why event delegation instead of individual listeners?**
- Product cards are dynamically created/destroyed
- Adding listeners to each card would be slow
- One listener on a parent element catches clicks on ALL children, including dynamically added ones

**How `e.target.closest('.add-to-cart')` works**: It walks up the DOM tree from the clicked element to find a matching ancestor. This means clicking any part of the button (including the SVG icon inside it) triggers the handler.

### Cart Event Delegation (`app.js:267-274`)

```js
document.getElementById('cartItems').addEventListener('click', function (e) {
    var btn = e.target.closest('.inc-qty');
    if (btn) { updateQty(parseInt(btn.dataset.id), 1); return; }
    var decBtn = e.target.closest('.dec-qty');
    if (decBtn) { updateQty(parseInt(decBtn.dataset.id), -1); return; }
    var removeBtn = e.target.closest('.remove-item');
    if (removeBtn) { removeFromCart(parseInt(removeBtn.dataset.id)); }
});
```

### Login Flow - Dual Mode (`app.js:74-101`)

```js
function handleLogin(email, password) {
    showLoading();
    if (API_MODE) {
        apiLogin(email, password).then(function (data) {
            hideLoading();
            setApiToken(data.token);
            setToStorage('currentUser', { id: data.user.id, name: data.user.name, 
                                          email: data.user.email, role: data.user.role });
            closeEverything();
            renderAuthUI();
            renderOrders();
            showToast('Welcome back, ' + data.user.name + '!', 'success');
        }).catch(function (e) {
            hideLoading();
            document.getElementById('loginError').textContent = e.message;
        });
        return;
    }
    // Local mode - uses utils.js login()
    var result = login(email, password);
    if (!result.success) { hideLoading(); errorEl.textContent = result.error; return; }
    closeEverything();
    renderAuthUI();
    renderOrders();
}
```

**Pattern**: Both paths (API and local) do the same thing at the end: close modals, re-render UI, show toast. The only difference is where the data comes from.

### Google OAuth (`app.js:171-208`)

```js
function googleCredentialCallback(response) {
    if (!response || !response.credential) return;
    var data = decodeJWT(response.credential);
    // ... dual-mode fork: API vs local
}

function initGoogleAuth() {
    if (typeof google === 'undefined' || !google.accounts) {
        setTimeout(initGoogleAuth, 300);  // Retry until loaded
        return;
    }
    google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: googleCredentialCallback
    });
    google.accounts.id.renderButton(el, { theme: 'outline', size: 'large' });
}
```

**Why `setTimeout(initGoogleAuth, 300)`?** The Google library loads asynchronously. This polls until the library is available, then initializes.

### Checkout & Stripe Integration (`app.js:132-169, 295-360`)

Checkout rendering:
```js
function renderCheckout() {
    // Build order summary + shipping form + payment
    // If Stripe key is set, mount Stripe card element
    if (STRIPE_PUBLISHABLE_KEY && typeof Stripe !== 'undefined') {
        setTimeout(function () {
            var stripe = Stripe(STRIPE_PUBLISHABLE_KEY);
            var elements = stripe.elements();
            var card = elements.create('card', { ... });
            card.mount('#cardElement');
        }, 100);
    }
}
```

Order submission with Stripe (`app.js:334-358`):
```js
if (STRIPE_PUBLISHABLE_KEY && window._stripeInstance) {
    apiCreatePaymentIntent(cart, getCartTotal()).then(function (pi) {
        window._stripeInstance.confirmCardPayment(pi.clientSecret, {
            payment_method: { card: window._stripeCard }
        }).then(function (result) {
            if (result.error) { /* show error */ } 
            else { completeOrder(); }
        });
    });
} else {
    completeOrder();  // No Stripe = direct order
}
```

### Startup Sequence (`app.js:210-242`)

```js
document.addEventListener('DOMContentLoaded', function () {
    // 1. Theme detection (localStorage > system preference)
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) setTheme('dark');
    
    // 2. Check API availability (async)
    checkAPI().then(function (available) {
        if (available) { /* Refresh user from server */ }
    });
    
    // 3. Show skeleton, then load products
    renderSkeletons();
    fetchProducts().then(function () { renderProducts(); });
    
    // 4. Initialize cart, Google auth, auth UI
    initCart();
    initGoogleAuth();
    renderAuthUI();
    renderOrders();
});
```

### Theme Toggle SVG Swap (`app.js:443-449`)

```js
document.getElementById('themeToggle').addEventListener('click', function () {
    toggleTheme();
    var isDark = getTheme() === 'dark';
    this.querySelector('svg').innerHTML = isDark
        ? '<circle .../><line .../>...'  // Sun icon for dark mode
        : '<path d="M21 12.79..."/>';   // Moon icon for light mode
});
```

**Pattern**: The SVG icon is dynamically swapped based on the current theme.

## Do: Exercises

1. **Trace a click**: Click "Add to Cart" on a product card. Trace the event through event delegation: `productsGrid.addEventListener('click')` → `e.target.closest('.add-to-cart')` → `addToCart()` in cart.js. What happens at each step?

2. **Modal lifecycle**: Open the login modal. What functions are called? What CSS classes change? What happens when you click the backdrop?

3. **Checkout flow**: Add items to cart, click Checkout, fill the form, submit. Trace the complete order flow. What happens in API mode vs local mode?

## Challenge

1. The `closeEverything()` function closes ALL modals. But what if you only want to close the current modal? Add a `closeModal(id)` function that closes a single modal by ID.

2. Currently, clicking the overlay closes everything. Modify the overlay click handler to only close the topmost modal/cart. Hint: track the last opened modal in a variable.

3. Add keyboard support: make `Enter` key submit the login form when the login modal is open (it already works for the coupon input - see `app.js:559-564`).

## Key Takeaway
Event delegation with `e.target.closest()` + `data-id` attributes is the vanilla JS equivalent of React's event system. One listener per container handles all child elements, including dynamically created ones.
