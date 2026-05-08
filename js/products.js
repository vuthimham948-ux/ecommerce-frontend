var products = [
    { id: 1, name: 'iPhone 15 Pro Max', desc: '6.7" Super Retina XDR display, A17 Pro chip, Titanium design, 48MP camera system.', price: 1199, image: '/assets/images/iphone01.jpg', category: 'iphone15', colors: ['#f5f0e8', '#e8edf5', '#1d1d1f'], specs: { display: '6.7" Super Retina XDR', chip: 'A17 Pro', camera: '48MP Main / 12MP Ultra Wide / 12MP Telephoto', battery: 'Up to 29 hours' } },
    { id: 2, name: 'iPhone 15 Pro', desc: '6.1" Super Retina XDR display, A17 Pro chip, Titanium design, Pro camera system.', price: 999, image: '/assets/images/iphone02.jpg', category: 'iphone15', colors: ['#f5f0e8', '#e8edf5', '#1d1d1f'], specs: { display: '6.1" Super Retina XDR', chip: 'A17 Pro', camera: '48MP Main / 12MP Ultra Wide / 12MP Telephoto', battery: 'Up to 23 hours' } },
    { id: 3, name: 'iPhone 15', desc: '6.1" Super Retina XDR display, A16 Bionic chip, Dynamic Island, 48MP camera.', price: 799, image: '/assets/images/iphone03.jpg', category: 'iphone15', colors: ['#feebf0', '#e3f0ff', '#d2f0e0'], specs: { display: '6.1" Super Retina XDR', chip: 'A16 Bionic', camera: '48MP Main / 12MP Ultra Wide', battery: 'Up to 20 hours' } },
    { id: 4, name: 'iPhone 14 Pro Max', desc: '6.7" Super Retina XDR with ProMotion, A16 Bionic chip, 48MP camera.', price: 1099, image: '/assets/images/iphone04.jpg', category: 'iphone14', colors: ['#f0ebe3', '#e8edf5', '#2d2d2f'], specs: { display: '6.7" Super Retina XDR', chip: 'A16 Bionic', camera: '48MP Main / 12MP Ultra Wide / 12MP Telephoto', battery: 'Up to 26 hours' } },
    { id: 5, name: 'iPhone 14 Pro', desc: '6.1" Super Retina XDR with ProMotion, A16 Bionic chip, 48MP camera.', price: 899, image: '/assets/images/iphone05.jpg', category: 'iphone14', colors: ['#f0ebe3', '#e8edf5', '#2d2d2f'], specs: { display: '6.1" Super Retina XDR', chip: 'A16 Bionic', camera: '48MP Main / 12MP Ultra Wide / 12MP Telephoto', battery: 'Up to 23 hours' } },
    { id: 6, name: 'iPhone 14', desc: '6.1" Super Retina XDR display, A15 Bionic chip, Advanced dual-camera system.', price: 699, image: '/assets/images/iphone06.jpg', category: 'iphone14', colors: ['#fef0e5', '#e5f0fe', '#f0e5fe'], specs: { display: '6.1" Super Retina XDR', chip: 'A15 Bionic', camera: '12MP Main / 12MP Ultra Wide', battery: 'Up to 20 hours' } },
    { id: 7, name: 'iPhone SE', desc: '4.7" Retina HD display, A15 Bionic chip, Touch ID, 12MP camera. Great value.', price: 429, image: '/assets/images/iphone07.jpg', category: 'iphonese', colors: ['#f5f5f7', '#1d1d1f', '#ffd700'], specs: { display: '4.7" Retina HD', chip: 'A15 Bionic', camera: '12MP Main', battery: 'Up to 15 hours' } }
];

var currentFilter = 'all';
var currentSort = 'default';
var searchTerm = '';
var isLoading = true;
var cachedProducts = null;

function mapAPIToFrontend(p) {
    return { id: p.id, name: p.name, desc: p.description, price: p.price, image: p.image, category: p.category, colors: p.colors || ['#f5f5f7'], specs: p.specs || {}, stock: p.stock || 0 };
}

function fetchProducts() {
    if (API_MODE) {
        return apiFetchProducts(searchTerm, currentFilter === 'all' ? '' : currentFilter, currentSort).then(function (data) {
            cachedProducts = data.map(mapAPIToFrontend);
            return cachedProducts;
        }).catch(function () {
            cachedProducts = products.slice();
            return cachedProducts;
        });
    }
    return new Promise(function (resolve) {
        setTimeout(function () {
            cachedProducts = products.slice();
            resolve(cachedProducts);
        }, 600);
    });
}

function getFilteredProducts() {
    var source = cachedProducts || products;
    var result = source.slice();
    if (currentFilter === 'wishlist') {
        var wishlist = getWishlistFromStorage();
        result = result.filter(function (p) { return wishlist.indexOf(p.id) !== -1; });
    } else if (currentFilter !== 'all') {
        result = result.filter(function (p) { return p.category === currentFilter; });
    }
    if (searchTerm) {
        var term = searchTerm.toLowerCase();
        result = result.filter(function (p) { return p.name.toLowerCase().indexOf(term) !== -1 || p.desc.toLowerCase().indexOf(term) !== -1; });
    }
    if (currentSort === 'price-asc') result.sort(function (a, b) { return a.price - b.price; });
    else if (currentSort === 'price-desc') result.sort(function (a, b) { return b.price - a.price; });
    return result;
}

function renderSkeletons() {
    var grid = document.getElementById('productsGrid');
    var html = '';
    for (var i = 0; i < 6; i++) {
        html += '<div class="product-card product-card--skeleton"><div class="skeleton skeleton--image"></div><div class="skeleton skeleton--text"></div><div class="skeleton skeleton--text skeleton--short"></div><div class="skeleton skeleton--price"></div><div class="skeleton skeleton--btn"></div></div>';
    }
    grid.innerHTML = html;
    document.getElementById('productsEmpty').style.display = 'none';
}

function renderProducts() {
    var grid = document.getElementById('productsGrid');
    var empty = document.getElementById('productsEmpty');
    var wishlist = getWishlistFromStorage();
    var filtered = getFilteredProducts();
    if (filtered.length === 0) {
        grid.innerHTML = '';
        empty.style.display = 'block';
        return;
    }
    empty.style.display = 'none';
    grid.innerHTML = filtered.map(function (product) {
        var isWishlisted = wishlist.indexOf(product.id) !== -1;
        var avgRating = getAverageRating(product.id);
        return '<div class="product-card" data-id="' + product.id + '">' +
            '<button class="wishlist-btn ' + (isWishlisted ? 'active' : '') + '" data-id="' + product.id + '" aria-label="' + (isWishlisted ? 'Remove from' : 'Add to') + ' wishlist">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="' + (isWishlisted ? '#ff3b30' : 'none') + '" stroke="' + (isWishlisted ? '#ff3b30' : '#a1a1a6') + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>' +
            '</button>' +
            '<img src="' + product.image + '" alt="' + product.name + '" class="product-card__image" loading="lazy">' +
            '<h3 class="product-card__name">' + product.name + '</h3>' +
            '<div class="product-card__rating">' + renderStars(avgRating, false) + '<span class="product-card__rating-count">(' + getReviews(product.id).length + ')</span></div>' +
            '<p class="product-card__desc">' + product.desc + '</p>' +
            '<div class="product-card__price">' + formatPrice(product.price) + '</div>' +
            '<div class="product-card__actions">' +
            '<button class="btn btn--primary btn--sm add-to-cart" data-id="' + product.id + '">Add to Cart</button>' +
            '<button class="btn btn--secondary btn--sm quick-view" data-id="' + product.id + '">Details</button>' +
            '</div></div>';
    }).join('');
}

function renderProductDetail(productId) {
    var product = null;
    for (var i = 0; i < products.length; i++) {
        if (products[i].id === productId) { product = products[i]; break; }
    }
    if (!product) return;
    var body = document.getElementById('productModalBody');
    var specRows = '';
    for (var key in product.specs) {
        var label = key.charAt(0).toUpperCase() + key.slice(1);
        specRows += '<div class="product-detail__spec"><span>' + label + '</span><span>' + product.specs[key] + '</span></div>';
    }
    var galleryHtml = '<div class="gallery">' +
        '<div class="gallery__main" style="background:' + product.colors[0] + '"><img src="' + product.image + '" alt="' + product.name + '" id="galleryMain"></div>' +
        '<div class="gallery__thumbs" id="galleryThumbs">';
    for (var j = 0; j < product.colors.length; j++) {
        galleryHtml += '<button class="gallery__thumb ' + (j === 0 ? 'active' : '') + '" data-index="' + j + '" style="background:' + product.colors[j] + '" aria-label="Color option ' + (j + 1) + '"><img src="' + product.image + '" alt=""></button>';
    }
    galleryHtml += '</div></div>';
    var reviews = getReviews(productId);
    var reviewsHtml = '<div class="reviews"><h4>Reviews (' + reviews.length + ')</h4>';
    if (reviews.length === 0) {
        reviewsHtml += '<p class="reviews__empty">No reviews yet. Be the first!</p>';
    } else {
        for (var r = 0; r < reviews.length; r++) {
            reviewsHtml += '<div class="reviews__item"><div class="reviews__header"><strong>' + reviews[r].user + '</strong><span>' + renderStars(reviews[r].rating, false) + '</span></div><p>' + reviews[r].comment + '</p><small>' + new Date(reviews[r].date).toLocaleDateString() + '</small></div>';
        }
    }
    reviewsHtml += '<button class="btn btn--secondary btn--sm" id="showReviewForm">Write a Review</button>' +
        '<div class="reviews__form" id="reviewForm" style="display:none;"><h4>Write a Review</h4>' +
        renderStars(0, true) +
        '<textarea class="reviews__textarea" id="reviewComment" placeholder="Share your experience..." rows="3"></textarea>' +
        '<button class="btn btn--primary btn--sm" id="submitReview" data-id="' + product.id + '">Submit Review</button></div></div>';
    body.innerHTML = '<div class="product-detail">' +
        '<div class="product-detail__gallery">' + galleryHtml + '</div>' +
        '<div class="product-detail__info">' +
        '<h2 class="product-detail__name">' + product.name + '</h2>' +
        '<div class="product-detail__price">' + formatPrice(product.price) + '</div>' +
        '<div class="product-detail__rating">' + renderStars(getAverageRating(productId), false) + '<span>(' + reviews.length + ' reviews)</span></div>' +
        '<p class="product-detail__desc">' + product.desc + '</p>' +
        '<div class="product-detail__specs">' + specRows + '</div>' +
        '<button class="btn btn--primary btn--block add-to-cart" data-id="' + product.id + '">Add to Cart</button>' +
        '</div>' +
        '<div class="product-detail__reviews">' + reviewsHtml + '</div></div>';
    openModal('productModal');
    setTimeout(function () {
        document.getElementById('productModalClose').focus();
    }, 100);
}
