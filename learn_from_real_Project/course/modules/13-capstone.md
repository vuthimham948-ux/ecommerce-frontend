# Capstone: Build Your Own Feature

## Apply Everything You've Learned

You've studied the entire project. Now it's time to **build your own feature** from scratch, following the same patterns and conventions.

## Choose a Feature

Pick ONE of the following features to implement:

### Option A: Product Comparison Tool
Users select 2-4 products to compare their specs side-by-side.

**Requirements**:
- "Add to Compare" button on each product card
- Compare bar at bottom of screen showing selected products
- Click "Compare" to open a modal with side-by-side specs table
- Remove products from comparison
- Persist comparison list in localStorage (key: `compare`)

**Files to modify**:
- `index.html` - Add compare bar HTML + compare modal
- `css/products.css` - Add compare bar styles
- `js/utils.js` - Add `getCompareFromStorage()` / `setCompareToStorage()`
- `js/products.js` - Add compare button to card, render compare modal
- `js/app.js` - Wire event listeners

### Option B: Recently Viewed Products
Show the last 5 products the user viewed in the detail modal.

**Requirements**:
- When a product detail modal is opened, add that product to "recently viewed"
- Display recently viewed products in a horizontal scroll bar below the product grid
- Max 5 products, oldest removed when new ones added
- Persist in localStorage (key: `recentlyViewed`)

**Files to modify**:
- `index.html` - Add recently viewed section
- `css/products.css` - Horizontal scroll styles
- `js/utils.js` - Storage helpers
- `js/products.js` - Render recently viewed
- `js/app.js` - Track when detail modal opens

### Option C: Quantity Selector on Product Detail
When adding to cart from the product detail modal, let users choose the quantity.

**Requirements**:
- Replace the "Add to Cart" button with a quantity selector (+/- buttons + number input)
- The "Add to Cart" button adds the specified quantity
- Respect stock limits
- Show the total price as quantity changes

**Files to modify**:
- `js/products.js` - Modify `renderProductDetail()` to include quantity selector
- `css/products.css` - Styles for quantity selector
- `js/cart.js` - Modify `addToCart()` to accept optional quantity parameter
- `js/app.js` - Wire quantity events in product modal

### Option D: Shipping Cost Calculator
Show estimated shipping costs in the cart based on subtotal.

**Requirements**:
- Free shipping for orders over $100
- $10 standard shipping for orders under $100
- $25 express shipping option
- Show shipping cost in cart footer
- Include shipping in order total

**Files to modify**:
- `js/cart.js` - Add shipping calculation, display in cart
- `css/cart.css` - Shipping option styles
- `js/app.js` - Handle shipping option change events

## Implementation Guide

Follow these steps for ANY feature:

### Step 1: Data Layer (`utils.js`)
Add storage helpers:
```js
function getCompareFromStorage() {
    return getFromStorage('compare');
}
function setCompareToStorage(data) {
    setToStorage('compare', data);
}
```

### Step 2: State Variables
Add global state at the top of the relevant JS file:
```js
var compareList = [];
```

### Step 3: Rendering
Add a render function using the `.map().join('')` pattern:
```js
function renderCompareBar() {
    var bar = document.getElementById('compareBar');
    if (compareList.length === 0) {
        bar.style.display = 'none';
        return;
    }
    bar.style.display = 'block';
    bar.innerHTML = compareList.map(function (p) {
        return '<div class="compare-item">' +
            '<img src="' + p.image + '" alt="">' +
            '<span>' + p.name + '</span>' +
            '<button class="compare-remove" data-id="' + p.id + '">&times;</button>' +
            '</div>';
    }).join('');
}
```

### Step 4: Event Delegation
Wire events in `app.js:DOMContentLoaded`:
```js
document.getElementById('compareBar').addEventListener('click', function (e) {
    var btn = e.target.closest('.compare-remove');
    if (btn) {
        var id = parseInt(btn.dataset.id);
        compareList = compareList.filter(function (p) { return p.id !== id; });
        setCompareToStorage(compareList);
        renderCompareBar();
    }
});
```

### Step 5: CSS
Add styles following BEM naming:
```css
.compare-bar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background: var(--bg-card);
    border-top: 1px solid var(--border);
    padding: 12px 24px;
    display: flex;
    align-items: center;
    gap: 16px;
    z-index: 500;
}
```

### Step 6: Tests
Add tests in `tests/utils.test.js`:
```js
describe('compare storage', function () {
    beforeEach(function () { localStorage.clear(); });
    it('returns empty array initially', function () {
        expect(getCompareFromStorage()).toEqual([]);
    });
    it('stores and retrieves compare list', function () {
        setCompareToStorage([1, 2, 3]);
        expect(getCompareFromStorage()).toEqual([1, 2, 3]);
    });
});
```

## Verification Checklist

Before submitting your feature, verify:

- [ ] Feature works in **offline mode** (open `index.html` directly)
- [ ] Feature works in **API mode** (start the server)
- [ ] Data persists across page refresh (localStorage)
- [ ] No errors in browser console
- [ ] CSS follows BEM naming (`.block__element--modifier`)
- [ ] Uses ES5 syntax (`var`, `function`, no arrow functions)
- [ ] Uses event delegation (not individual event listeners)
- [ ] Toast notifications for user feedback
- [ ] All existing tests still pass (`npm test`)
- [ ] Dark mode works correctly
- [ ] Mobile responsive

## Stretch Goals

If you finish early, add one of these:

1. **Animations**: Add CSS transitions for your feature (slide-in, fade-in)
2. **Accessibility**: Add ARIA attributes, keyboard support, focus management
3. **Unit tests**: Write 3+ additional tests for your new functions
4. **API support**: Add server-side endpoints for your feature (requires modifying `server/`)

## Learning Reflection

After completing your feature, answer:
1. What patterns from the existing codebase did you reuse?
2. What was the hardest part? Why?
3. How would you design this differently if you used a modern framework (React/Vue)?

---

**Congratulations!** You've completed the full course. You now understand how a production vanilla JavaScript application is built from the ground up - including architecture, state management, theming, REST APIs, authentication, testing, and deployment.
