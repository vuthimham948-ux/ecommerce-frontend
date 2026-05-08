# Testing Patterns (Vitest + jsdom)

## Test Setup

Tests run in a jsdom environment (configured in `vitest.config.js`):

```js
// vitest.config.js
export default {
    test: {
        environment: 'jsdom',
        include: ['tests/**/*.test.js']
    }
};
```

## Key Testing Techniques

### 1. Mocking localStorage
```js
var storage = {};
global.localStorage = {
    getItem: function(key) { return storage[key] || null; },
    setItem: function(key, val) { storage[key] = String(val); },
    removeItem: function(key) { delete storage[key]; },
    clear: function() { storage = {}; }
};
```

### 2. Testing Price Formatting
```js
describe('formatPrice', function() {
    it('formats correctly', function() {
        expect(formatPrice(10)).toBe('$10.00');
        expect(formatPrice(10.5)).toBe('$10.50');
        expect(formatPrice(0)).toBe('$0.00');
    });
});
```

### 3. Testing Login/Logout Flow
```js
describe('login', function() {
    beforeEach(function() { localStorage.clear(); });

    it('register then login', function() {
        register('test@test.com', 'pass123');
        var result = login('test@test.com', 'pass123');
        expect(result.success).toBe(true);
        expect(getCurrentUser().email).toBe('test@test.com');
    });

    it('rejects wrong password', function() {
        register('a@b.com', 'correct');
        var result = login('a@b.com', 'wrong');
        expect(result.success).toBe(false);
    });
});
```

### 4. Testing Coupon Logic
```js
it('is case-insensitive', function() {
    var result = applyCoupon('save10', 100);
    expect(result.valid).toBe(true);
});
```

### 5. Mocking DOM for star rendering
```js
it('renders interactive stars', function() {
    document.body.innerHTML = '<div id="stars"></div>';
    renderStars('stars', 3, true);
    var stars = document.querySelectorAll('.star');
    expect(stars.length).toBe(5);
});
```

## Test Structure
- 10 `describe` blocks, 30+ tests
- Tests grouped by function (formatPrice, login, coupons, etc.)
- `beforeEach` resets state between tests
