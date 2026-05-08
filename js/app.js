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

function updateAdminNav() {
    var user = getCurrentUser();
    var show = user && user.role === 'admin';
    var link = document.getElementById('adminNavLink');
    var mLink = document.getElementById('mobileAdminNavLink');
    if (link) link.style.display = show ? 'inline' : 'none';
    if (mLink) mLink.style.display = show ? 'block' : 'none';
}

function renderAuthUI() {
    var user = getCurrentUser();
    var auth = document.getElementById('headerAuth');
    var userMenu = document.getElementById('headerUser');
    var userName = document.getElementById('userName');
    if (user) {
        auth.style.display = 'none';
        userMenu.style.display = 'flex';
        userName.textContent = user.name;
    } else {
        auth.style.display = 'flex';
        userMenu.style.display = 'none';
    }
    updateAdminNav();
    var isAdmin = user && user.role === 'admin';
    document.getElementById('admin').style.display = isAdmin ? 'block' : 'none';
}

function renderOrders() {
    var section = document.getElementById('orders');
    var list = document.getElementById('ordersList');
    if (API_MODE) {
        apiFetchOrders().then(function (data) {
            if (!data || !data.length) { section.style.display = 'none'; return; }
            section.style.display = 'block';
            list.innerHTML = data.map(function (order) {
                var items = order.items || [];
                var itemsHtml = items.map(function (item) {
                    return '<div class="orders__card-item"><span>' + item.name + ' x' + item.qty + '</span><span>' + formatPrice(item.price * item.qty) + '</span></div>';
                }).join('');
                return '<div class="orders__card"><div class="orders__card-header"><span class="orders__card-id">' + order.id + '</span><span class="orders__card-date">' + new Date(order.created_at).toLocaleDateString() + '</span></div><div class="orders__card-items">' + itemsHtml + '</div><div class="orders__card-total">Total: ' + formatPrice(order.total) + '</div></div>';
            }).join('');
        }).catch(function () { section.style.display = 'none'; });
        return;
    }
    var orders = getUserOrders();
    if (orders.length === 0) { section.style.display = 'none'; return; }
    section.style.display = 'block';
    list.innerHTML = orders.map(function (order) {
        var itemsHtml = order.items.map(function (item) {
            return '<div class="orders__card-item"><span>' + item.name + ' x' + item.qty + '</span><span>' + formatPrice(item.price * item.qty) + '</span></div>';
        }).join('');
        return '<div class="orders__card"><div class="orders__card-header"><span class="orders__card-id">' + order.id + '</span><span class="orders__card-date">' + new Date(order.date).toLocaleDateString() + '</span></div><div class="orders__card-items">' + itemsHtml + '</div><div class="orders__card-total">Total: ' + formatPrice(order.total) + '</div></div>';
    }).join('');
}

function handleLogin(email, password) {
    showLoading();
    if (API_MODE) {
        apiLogin(email, password).then(function (data) {
            hideLoading();
            setApiToken(data.token);
            setToStorage('currentUser', { id: data.user.id, name: data.user.name, email: data.user.email, role: data.user.role });
            document.getElementById('loginError').textContent = '';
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
    var result = login(email, password);
    var errorEl = document.getElementById('loginError');
    if (!result.success) { hideLoading(); errorEl.textContent = result.error; return; }
    errorEl.textContent = '';
    hideLoading();
    closeEverything();
    renderAuthUI();
    renderOrders();
    showToast('Welcome back, ' + result.user.name + '!', 'success');
}

function handleRegister(name, email, password) {
    showLoading();
    if (API_MODE) {
        apiRegister(name, email, password).then(function (data) {
            hideLoading();
            setApiToken(data.token);
            setToStorage('currentUser', { id: data.user.id, name: data.user.name, email: data.user.email, role: data.user.role });
            document.getElementById('registerError').textContent = '';
            closeEverything();
            renderAuthUI();
            renderOrders();
            showToast('Account created! Welcome, ' + data.user.name + '!', 'success');
        }).catch(function (e) {
            hideLoading();
            document.getElementById('registerError').textContent = e.message;
        });
        return;
    }
    var result = register(name, email, password);
    var errorEl = document.getElementById('registerError');
    if (!result.success) { hideLoading(); errorEl.textContent = result.error; return; }
    errorEl.textContent = '';
    hideLoading();
    closeEverything();
    renderAuthUI();
    renderOrders();
    showToast('Account created! Welcome, ' + result.user.name + '!', 'success');
}

function renderCheckout() {
    var body = document.getElementById('checkoutBody');
    if (cart.length === 0) {
        body.innerHTML = '<p class="checkout__empty">Your cart is empty. Add some products first.</p>';
        return;
    }
    var itemsHtml = cart.map(function (item) {
        return '<div class="checkout__item"><img src="' + item.image + '" alt="" class="checkout__item-image"><div class="checkout__item-info"><div class="checkout__item-name">' + item.name + '</div><div class="checkout__item-meta">' + item.qty + ' x ' + formatPrice(item.price) + '</div></div><div class="checkout__item-total">' + formatPrice(item.price * item.qty) + '</div></div>';
    }).join('');
    var cardHtml = STRIPE_PUBLISHABLE_KEY
        ? '<div id="cardElement" class="checkout__card-element"></div><div id="cardErrors" style="color:var(--danger);font-size:13px;min-height:20px;margin-top:4px;"></div>'
        : '<div class="checkout__form-row"><input type="text" class="checkout__input" placeholder="Card Number" required><input type="text" class="checkout__input" placeholder="MM/YY" required></div><input type="text" class="checkout__input" placeholder="CVV" required>';
    body.innerHTML = '<div class="checkout__layout">' +
        '<div class="checkout__summary"><h3>Order Summary</h3>' + itemsHtml +
        '<div class="checkout__summary-total"><span>Total</span><span>' + formatPrice(getCartTotal()) + '</span></div></div>' +
        '<form class="checkout__form" id="checkoutForm">' +
        '<h3>Shipping Information</h3>' +
        '<div class="checkout__form-row"><input type="text" class="checkout__input" placeholder="Full Name" required><input type="email" class="checkout__input" placeholder="Email" required></div>' +
        '<input type="text" class="checkout__input" placeholder="Address" required>' +
        '<div class="checkout__form-row"><input type="text" class="checkout__input" placeholder="City" required><input type="text" class="checkout__input" placeholder="ZIP Code" required></div>' +
        '<input type="text" class="checkout__input" placeholder="Country" required>' +
        '<h3>Payment</h3>' + cardHtml +
        '<button type="submit" class="btn btn--primary btn--block" id="submitPaymentBtn">Place Order</button></form></div>';
    if (STRIPE_PUBLISHABLE_KEY && typeof Stripe !== 'undefined') {
        setTimeout(function () {
            var stripe = Stripe(STRIPE_PUBLISHABLE_KEY);
            var elements = stripe.elements();
            var card = elements.create('card', { style: { base: { fontSize: '16px', color: '#1d1d1f' } } });
            card.mount('#cardElement');
            card.on('change', function (event) {
                var errEl = document.getElementById('cardErrors');
                if (errEl) errEl.textContent = event.error ? event.error.message : '';
            });
            window._stripeCard = card;
            window._stripeInstance = stripe;
        }, 100);
    }
}

function googleCredentialCallback(response) {
    if (!response || !response.credential) return;
    var data = decodeJWT(response.credential);
    if (!data || !data.email) { showToast('Google authentication failed.', 'error'); return; }
    if (API_MODE) {
        apiGoogleLogin(data.email, data.name, data.sub).then(function (res) {
            setApiToken(res.token);
            setToStorage('currentUser', { id: res.user.id, name: res.user.name, email: res.user.email, role: res.user.role });
            closeEverything();
            renderAuthUI();
            renderOrders();
            showToast('Welcome, ' + res.user.name + '!', 'success');
        }).catch(function (e) { showToast(e.message, 'error'); });
        return;
    }
    var result = loginWithGoogle(response.credential);
    if (!result.success) { showToast(result.error, 'error'); return; }
    closeEverything();
    renderAuthUI();
    renderOrders();
    showToast('Welcome, ' + result.user.name + '!', 'success');
}

function initGoogleAuth() {
    if (typeof google === 'undefined' || !google.accounts) {
        setTimeout(initGoogleAuth, 300);
        return;
    }
    google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: googleCredentialCallback
    });
    var containers = document.querySelectorAll('.g_id_signin');
    containers.forEach(function (el) {
        google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', width: 300, text: 'continue_with' });
    });
    google.accounts.id.prompt();
}

document.addEventListener('DOMContentLoaded', function () {
    var savedTheme = getTheme();
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
        setTheme('dark');
    }
    var themeBtnSvg = document.querySelector('#themeToggle svg');
    if (getTheme() === 'dark') {
        themeBtnSvg.innerHTML = '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
    }

    checkAPI().then(function (available) {
        if (available) {
            var user = getCurrentUser();
            if (user && user.email) {
                apiFetchMe().then(function (u) {
                    setToStorage('currentUser', { id: u.id, name: u.name, email: u.email, role: u.role });
                    renderAuthUI();
                    renderOrders();
                }).catch(function () {});
            }
        }
    });

    renderSkeletons();
    fetchProducts().then(function () {
        renderProducts();
    });

    initCart();
    initGoogleAuth();
    renderAuthUI();
    renderOrders();

    var starRating = 0;

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeEverything();
    });

    document.getElementById('productsGrid').addEventListener('click', function (e) {
        var btn = e.target.closest('.add-to-cart');
        if (btn) { addToCart(parseInt(btn.dataset.id)); return; }
        var view = e.target.closest('.quick-view');
        if (view) { renderProductDetail(parseInt(view.dataset.id)); return; }
        var wish = e.target.closest('.wishlist-btn');
        if (wish) {
            var id = parseInt(wish.dataset.id);
            var list = getWishlistFromStorage();
            var idx = list.indexOf(id);
            if (idx === -1) { list.push(id); showToast('Added to wishlist', 'success'); }
            else { list.splice(idx, 1); showToast('Removed from wishlist', 'error'); }
            setWishlistToStorage(list);
            renderProducts();
        }
    });

    document.getElementById('cartItems').addEventListener('click', function (e) {
        var btn = e.target.closest('.inc-qty');
        if (btn) { updateQty(parseInt(btn.dataset.id), 1); return; }
        var decBtn = e.target.closest('.dec-qty');
        if (decBtn) { updateQty(parseInt(decBtn.dataset.id), -1); return; }
        var removeBtn = e.target.closest('.remove-item');
        if (removeBtn) { removeFromCart(parseInt(removeBtn.dataset.id)); }
    });

    document.getElementById('cartToggle').addEventListener('click', openCart);
    document.getElementById('cartClose').addEventListener('click', closeEverything);
    document.getElementById('overlay').addEventListener('click', closeEverything);

    document.getElementById('productModalClose').addEventListener('click', closeEverything);
    document.getElementById('productModalBackdrop').addEventListener('click', closeEverything);
    document.getElementById('checkoutModalClose').addEventListener('click', closeEverything);
    document.getElementById('checkoutModalBackdrop').addEventListener('click', closeEverything);
    document.getElementById('loginModalClose').addEventListener('click', closeEverything);
    document.getElementById('loginModalBackdrop').addEventListener('click', closeEverything);
    document.getElementById('registerModalClose').addEventListener('click', closeEverything);
    document.getElementById('registerModalBackdrop').addEventListener('click', closeEverything);

    document.getElementById('checkoutBtn').addEventListener('click', function () {
        if (cart.length === 0) { showToast('Your cart is empty', 'error'); return; }
        renderCheckout();
        openModal('checkoutModal');
    });

    document.addEventListener('submit', function (e) {
        if (e.target.id === 'checkoutForm') {
            e.preventDefault();
            var btn = document.getElementById('submitPaymentBtn');
            if (btn) { btn.disabled = true; btn.textContent = 'Processing...'; }
            var form = e.target;
            var shipping = {
                name: form.querySelector('input[placeholder="Full Name"]').value,
                address: form.querySelector('input[placeholder="Address"]').value,
                city: form.querySelector('input[placeholder="City"]').value,
                zip: form.querySelector('input[placeholder="ZIP Code"]').value,
                country: form.querySelector('input[placeholder="Country"]').value
            };

            showLoading();
            function completeOrder() {
                var user = getCurrentUser();
                var email = user ? user.email : 'guest';
                var total = getCartTotal();
                if (API_MODE) {
                    apiCreateOrder(cart, total, shipping).then(function (order) {
                        hideLoading();
                        showToast('Order ' + order.id + ' placed! Thank you for your purchase.', 'success');
                        cart = []; appliedCoupon = null; setCartToStorage(cart);
                        renderCart(); updateCartCount(); closeEverything(); renderOrders();
                    }).catch(function (err) {
                        hideLoading();
                        showToast(err.message, 'error');
                        if (btn) { btn.disabled = false; btn.textContent = 'Place Order'; }
                    });
                } else {
                    var order = placeOrder(cart, total, email);
                    hideLoading();
                    showToast('Order ' + order.id + ' placed! Thank you for your purchase.', 'success');
                    cart = []; appliedCoupon = null; setCartToStorage(cart);
                    renderCart(); updateCartCount(); closeEverything(); renderOrders();
                }
            }

            if (STRIPE_PUBLISHABLE_KEY && window._stripeInstance) {
                apiCreatePaymentIntent(cart, getCartTotal()).then(function (pi) {
                    if (pi.clientSecret) {
                        window._stripeInstance.confirmCardPayment(pi.clientSecret, {
                            payment_method: { card: window._stripeCard }
                        }).then(function (result) {
                            if (result.error) {
                                hideLoading();
                                showToast(result.error.message, 'error');
                                if (btn) { btn.disabled = false; btn.textContent = 'Place Order'; }
                            } else {
                                completeOrder();
                            }
                        });
                    } else {
                        completeOrder();
                    }
                }).catch(function (err) {
                    hideLoading();
                    showToast(err.message, 'error');
                    if (btn) { btn.disabled = false; btn.textContent = 'Place Order'; }
                });
            } else {
                completeOrder();
            }
        }
    });

    document.getElementById('productModalBody').addEventListener('click', function (e) {
        var btn = e.target.closest('.add-to-cart');
        if (btn) { addToCart(parseInt(btn.dataset.id)); }
    });

    document.getElementById('productModalBody').addEventListener('click', function (e) {
        var thumb = e.target.closest('.gallery__thumb');
        if (thumb) {
            document.querySelectorAll('.gallery__thumb').forEach(function (t) { t.classList.remove('active'); });
            thumb.classList.add('active');
            var main = document.getElementById('galleryMain');
            if (main) main.style.background = thumb.style.backgroundColor;
        }
    });

    document.getElementById('productModalBody').addEventListener('click', function (e) {
        if (e.target.id === 'showReviewForm') {
            document.getElementById('reviewForm').style.display = 'block';
            e.target.style.display = 'none';
            starRating = 0;
        }
    });

    document.getElementById('productModalBody').addEventListener('click', function (e) {
        if (e.target.id === 'submitReview') {
            var id = parseInt(e.target.dataset.id);
            var comment = document.getElementById('reviewComment').value;
            if (starRating === 0) { showToast('Please select a rating', 'error'); return; }
            if (!comment.trim()) { showToast('Please write a review', 'error'); return; }
            if (API_MODE) {
                apiCreateReview(id, starRating, comment).then(function () {
                    renderProductDetail(id);
                    renderProducts();
                    showToast('Review submitted!', 'success');
                }).catch(function (e) { showToast(e.message, 'error'); });
            } else {
                addReview(id, starRating, comment);
                renderProductDetail(id);
                renderProducts();
                showToast('Review submitted!', 'success');
            }
        }
    });

    document.getElementById('productModalBody').addEventListener('click', function (e) {
        var star = e.target.closest('#starInput .star');
        if (star) {
            starRating = parseInt(star.dataset.value);
            var allStars = document.querySelectorAll('#starInput .star');
            allStars.forEach(function (s, i) {
                s.classList.toggle('star--filled', i < starRating);
                s.innerHTML = i < starRating ? '&#9733;' : '&#9734;';
            });
        }
    });

    document.getElementById('productModalBody').addEventListener('click', function (e) {
        var btn = e.target.closest('.add-to-cart');
        if (btn) { addToCart(parseInt(btn.dataset.id)); }
    });

    document.getElementById('searchInput').addEventListener('input', function (e) {
        searchTerm = e.target.value;
        renderProducts();
    });

    document.getElementById('filterButtons').addEventListener('click', function (e) {
        var btn = e.target.closest('.products__filter-btn');
        if (!btn) return;
        document.querySelectorAll('.products__filter-btn').forEach(function (b) { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        currentFilter = btn.dataset.filter;
        renderProducts();
    });

    document.getElementById('sortSelect').addEventListener('change', function (e) {
        currentSort = e.target.value;
        renderProducts();
    });

    document.getElementById('themeToggle').addEventListener('click', function () {
        toggleTheme();
        var isDark = getTheme() === 'dark';
        this.querySelector('svg').innerHTML = isDark
            ? '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>'
            : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    });

    var hamburger = document.getElementById('hamburger');
    if (hamburger) {
        hamburger.addEventListener('click', function () {
            document.getElementById('mobileNav').classList.add('active');
            document.getElementById('overlay').classList.add('active');
            this.setAttribute('aria-expanded', 'true');
        });
    }
    document.getElementById('mobileNavClose').addEventListener('click', function () {
        document.getElementById('mobileNav').classList.remove('active');
        document.getElementById('overlay').classList.remove('active');
        document.getElementById('hamburger').setAttribute('aria-expanded', 'false');
    });

    document.querySelectorAll('.mobile-nav__list a').forEach(function (link) {
        link.addEventListener('click', function () {
            document.getElementById('mobileNav').classList.remove('active');
            document.getElementById('overlay').classList.remove('active');
            document.getElementById('hamburger').setAttribute('aria-expanded', 'false');
        });
    });

    var navLinks = document.querySelectorAll('.header__nav a');
    navLinks.forEach(function (link) {
        link.addEventListener('click', function () {
            navLinks.forEach(function (l) { l.classList.remove('active'); l.removeAttribute('aria-current'); });
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
            if (link.getAttribute('href') === '#admin') {
                if (API_MODE) { loadAdminProducts(); loadAdminOrders(); }
                else { showToast('Start the backend server for admin features', 'info'); }
            }
        });
    });

    document.getElementById('contactForm').addEventListener('submit', function (e) {
        e.preventDefault();
        showToast('Thank you for your message! We will get back to you shortly.', 'success');
        e.target.reset();
    });

    document.getElementById('loginBtn').addEventListener('click', function () { openModal('loginModal'); });
    document.getElementById('registerBtn').addEventListener('click', function () { openModal('registerModal'); });
    document.getElementById('switchToRegister').addEventListener('click', function () {
        closeEverything();
        openModal('registerModal');
    });
    document.getElementById('switchToLogin').addEventListener('click', function () {
        closeEverything();
        openModal('loginModal');
    });

    document.getElementById('loginForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var email = this.querySelector('input[type="email"]').value;
        var password = this.querySelector('input[type="password"]').value;
        handleLogin(email, password);
    });

    document.getElementById('registerForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var name = this.querySelector('input[type="text"]').value;
        var email = this.querySelector('input[type="email"]').value;
        var password = this.querySelector('input[type="password"]').value;
        handleRegister(name, email, password);
    });

    document.getElementById('logoutBtn').addEventListener('click', function () {
        logout();
        renderAuthUI();
        renderOrders();
        showToast('Logged out successfully.', 'info');
    });

    document.getElementById('couponApply').addEventListener('click', function () {
        var input = document.getElementById('couponInput');
        var msg = document.getElementById('couponMsg');
        if (!input.value.trim()) { msg.textContent = 'Please enter a coupon code.'; msg.className = 'cart-sidebar__coupon-msg cart-sidebar__coupon-msg--error'; return; }
        var code = input.value;
        function applyLocal(code) {
            var result = applyCoupon(code);
            if (!result.success) {
                msg.textContent = result.error;
                msg.className = 'cart-sidebar__coupon-msg cart-sidebar__coupon-msg--error';
                return;
            }
            appliedCoupon = result;
            msg.textContent = 'Coupon "' + result.code + '" applied! ' + result.coupon.label;
            msg.className = 'cart-sidebar__coupon-msg cart-sidebar__coupon-msg--success';
            renderCart();
        }
        if (API_MODE) {
            apiRequest('POST', '/coupons/validate', { code: code, subtotal: getSubtotal() }).then(function (data) {
                if (data.success) {
                    appliedCoupon = { success: true, code: data.code, coupon: data.coupon };
                    msg.textContent = 'Coupon "' + data.code + '" applied! ' + data.coupon.label;
                    msg.className = 'cart-sidebar__coupon-msg cart-sidebar__coupon-msg--success';
                    renderCart();
                } else {
                    msg.textContent = data.error;
                    msg.className = 'cart-sidebar__coupon-msg cart-sidebar__coupon-msg--error';
                }
            }).catch(function () { applyLocal(code); });
        } else {
            applyLocal(code);
        }
    });

    document.getElementById('couponInput').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            document.getElementById('couponApply').click();
        }
    });
});
