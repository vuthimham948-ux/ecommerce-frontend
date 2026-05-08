# Module 5: Product Catalog - Rendering & Filtering

## Learning Objectives
- Render data-driven HTML from JavaScript arrays
- Implement client-side search, filter, and sort
- Build skeleton loading for perceived performance
- Create a wishlist system
- Build a product detail modal with image gallery

## Watch: `js/products.js` (145 lines)

### Hardcoded Product Data (`products.js:1-9`)

```js
var products = [
    { id: 1, name: 'iPhone 15 Pro Max', desc: '6.7" Super Retina XDR...', 
      price: 1199, image: '/assets/images/iphone01.jpg', category: 'iphone15',
      colors: ['#f5f0e8', '#e8edf5', '#1d1d1f'], 
      specs: { display: '6.7" Super Retina XDR', chip: 'A17 Pro', camera: '48MP...', battery: 'Up to 29 hours' } },
    // ... 6 more products
];
```

**What to learn**: This is the **fallback data** for offline mode. When the API is available, this is replaced with database data. The structure (id, name, desc, price, etc.) is the data contract.

### API-to-Frontend Mapping (`products.js:17-19`)

```js
function mapAPIToFrontend(p) {
    return { id: p.id, name: p.name, desc: p.description, price: p.price, 
             image: p.image, category: p.category, 
             colors: p.colors || ['#f5f5f7'], specs: p.specs || {} };
}
```

**Why?** The API uses `description` (snake_case from SQL), but the frontend uses `desc` (short form). This mapping function transforms API data to match the frontend's expected format.

### Data Fetching with Dual-Mode (`products.js:21-37`)

```js
function fetchProducts() {
    if (API_MODE) {
        return apiFetchProducts(searchTerm, currentFilter === 'all' ? '' : currentFilter, currentSort)
            .then(function (data) {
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
        }, 600);  // Simulate network delay
    });
}
```

**What to learn**: 
- `API_MODE` check forks between API and local
- `.catch` falls back to local data if API fails
- The local path uses `setTimeout` to simulate realistic loading (so skeleton is visible)
- Returns a Promise for consistent API

### Search + Filter + Sort (`products.js:39-55`)

```js
function getFilteredProducts() {
    var source = cachedProducts || products;
    var result = source.slice();  // Clone to avoid mutation
    
    // Filter by wishlist or category
    if (currentFilter === 'wishlist') {
        var wishlist = getWishlistFromStorage();
        result = result.filter(function (p) { return wishlist.indexOf(p.id) !== -1; });
    } else if (currentFilter !== 'all') {
        result = result.filter(function (p) { return p.category === currentFilter; });
    }
    
    // Search in name AND description
    if (searchTerm) {
        var term = searchTerm.toLowerCase();
        result = result.filter(function (p) { 
            return p.name.toLowerCase().indexOf(term) !== -1 
                || p.desc.toLowerCase().indexOf(term) !== -1; 
        });
    }
    
    // Sort by price (ascending/descending)
    if (currentSort === 'price-asc') result.sort(function (a, b) { return a.price - b.price; });
    else if (currentSort === 'price-desc') result.sort(function (a, b) { return b.price - a.price; });
    
    return result;
}
```

**Why `.slice()` first?** `filter()` and `sort()` mutate the array. We clone to avoid modifying the cached source.

**Why `indexOf(term) !== -1` instead of `includes()`?** This is ES5. `includes()` is ES2016. The project intentionally uses ES5 for maximum browser compatibility.

### Skeleton Loading (`products.js:57-65`)

```js
function renderSkeletons() {
    var grid = document.getElementById('productsGrid');
    var html = '';
    for (var i = 0; i < 6; i++) {
        html += '<div class="product-card product-card--skeleton">' +
            '<div class="skeleton skeleton--image"></div>' +
            '<div class="skeleton skeleton--text"></div>' +
            '<div class="skeleton skeleton--text skeleton--short"></div>' +
            '<div class="skeleton skeleton--price"></div>' +
            '<div class="skeleton skeleton--btn"></div>' +
            '</div>';
    }
    grid.innerHTML = html;
}
```

**Pattern**: 6 placeholder cards with skeleton CSS classes. Called BEFORE data starts loading, replaced AFTER data arrives.

### Product Card Rendering (`products.js:67-95`)

```js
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
        return '<div class="product-card" data-id="' + product.id + '">' +
            '<button class="wishlist-btn ' + (isWishlisted ? 'active' : '') + '">' +
            // ... SVG heart icon ...
            '</button>' +
            '<img src="' + product.image + '" alt="' + product.name + '" loading="lazy">' +
            '<h3>' + product.name + '</h3>' +
            '<div>' + renderStars(avgRating, false) + '</div>' +
            '<p>' + product.desc + '</p>' +
            '<div>' + formatPrice(product.price) + '</div>' +
            '<button class="add-to-cart" data-id="' + product.id + '">Add to Cart</button>' +
            '<button class="quick-view" data-id="' + product.id + '">Details</button>' +
            '</div>';
    }).join('');
}
```

**Key patterns**:
- `data-id` attributes store product IDs for event delegation
- `loading="lazy"` defers off-screen image loading
- Template strings built by concatenation (ES5 compatible)
- `.map().join('')` builds the entire HTML string at once (single DOM write)
- Empty state is shown/hidden based on results

### Product Detail Modal (`products.js:97-145`)

The `renderProductDetail` function builds:
1. **Color gallery** - Main image + color thumbnails (click to change background)
2. **Product info** - Name, price, rating, description
3. **Specs table** - Dynamic key-value rendering
4. **Reviews section** - Existing reviews + write review form
5. **Add to Cart button** - Uses same pattern as product cards

```js
// Dynamic specs rendering
for (var key in product.specs) {
    var label = key.charAt(0).toUpperCase() + key.slice(1);
    specRows += '<div><span>' + label + '</span><span>' + product.specs[key] + '</span></div>';
}
```

## Do: Exercises

1. **Trace the lifecycle**: Open the app. What happens when you type "Pro" in the search box? Trace from `searchInput` event listener (`app.js:423-426`) through `getFilteredProducts()` to `renderProducts()`.

2. **Read the CSS**: Open `css/products.css`. Find `.product-card` and `.products__grid`. How does the auto-fill grid work? What's the minimum card width?

3. **Test the wishlist**: Add a product to wishlist. Click the "Wishlist" filter. What changes in the UI? What data changes in localStorage?

## Challenge

1. Add a "Sort: Newest First" option (by product ID descending) to the sort dropdown. You'll need to modify `index.html:125-130` (add an `<option>`), and `products.js:52-53` (add the sort case).

2. Currently, searching matches name OR description. Change it to only search the name. What line do you modify?

3. The product detail modal opens when clicking "Details". But the Add to Cart button in the modal also works via event delegation. Explain how `app.js:362-365` handles the click. Why does it work even though the button was dynamically added?

## Key Takeaway
Data-driven rendering with `.map().join('')`, state management via `data-id` attributes, and event delegation (listeners on parent elements) are the core patterns for building interactive UIs with vanilla JS.
