# Module 12: Testing with Vitest

## Learning Objectives
- Set up Vitest with jsdom for DOM testing
- Mock browser APIs (localStorage, document, requestAnimationFrame)
- Write unit tests for utility functions
- Test edge cases and error handling
- Structure tests with describe/it blocks

## Watch: `tests/utils.test.js` (423 lines)

### Test Configuration (`vitest.config.js`)

```js
// vitest.config.js
export default {
    test: {
        environment: 'jsdom',       // Browser-like DOM environment
        include: ['tests/**/*.test.js']
    }
};
```

**jsdom**: Simulates a browser environment (window, document, etc.) in Node.js.

### Mocking Browser APIs (`utils.test.js:3-14`)

```js
// Mock localStorage
Object.defineProperty(global, 'localStorage', {
    value: (function () {
        var store = {};
        return {
            getItem: function (key) { return store[key] || null; },
            setItem: function (key, value) { store[key] = String(value); },
            removeItem: function (key) { delete store[key]; },
            clear: function () { store = {}; }
        };
    })(),
    writable: true
});
```

**Why mock localStorage?** Node.js doesn't have localStorage. Tests need to simulate it. This simple mock stores data in a plain JavaScript object.

### Mocking document (`utils.test.js:16-28`)

```js
global.document = {
    getElementById: function () { return null; },
    createElement: function () {
        var el = { 
            className: '', 
            appendChild: function () {},
            classList: { add: function () {}, remove: function () {} },
            setAttribute: function () {}, 
            removeAttribute: function () {},
            style: {}, 
            textContent: '' 
        };
        return el;
    },
    querySelector: function () { return null; },
    querySelectorAll: function () { return []; }
};

global.requestAnimationFrame = function (cb) { return setTimeout(cb, 0); };
```

**Why stub `document`?** Functions like `showToast()` and `renderStars()` interact with the DOM. For unit tests of the **logic**, we just need the DOM calls to not throw errors. The actual rendering is tested separately (or via integration tests).

### Test Structure (`utils.test.js:180-193`)

```js
describe('formatPrice', function () {
    it('formats whole dollars', function () {
        expect(formatPrice(10)).toBe('$10.00');
    });
    it('formats cents', function () {
        expect(formatPrice(10.5)).toBe('$10.50');
    });
    it('formats large numbers', function () {
        expect(formatPrice(1199)).toBe('$1199.00');
    });
    it('formats zero', function () {
        expect(formatPrice(0)).toBe('$0.00');
    });
});
```

**Pattern**: One `describe` per function/feature. Multiple `it` blocks for different cases. Descriptive test names explain expected behavior.

### Testing localStorage (`utils.test.js:195-209`)

```js
describe('getFromStorage / setToStorage', function () {
    beforeEach(function () { localStorage.clear(); });  // Clean slate
    
    it('returns empty array for missing key', function () {
        expect(getFromStorage('missing')).toEqual([]);
    });
    it('stores and retrieves arrays', function () {
        var data = [{ id: 1, name: 'test' }];
        setToStorage('test', data);
        expect(getFromStorage('test')).toEqual(data);
    });
    it('handles invalid JSON gracefully', function () {
        localStorage.setItem('bad', 'not json');
        expect(getFromStorage('bad')).toEqual([]);  // No crash
    });
});
```

**`beforeEach`**: Resets state between tests so they don't interfere with each other.

### Testing Auth Flow (`utils.test.js:211-250`)

```js
describe('login / register / logout', function () {
    beforeEach(function () { localStorage.clear(); });

    it('registers a new user', function () {
        var result = register('John', 'john@test.com', 'pass123');
        expect(result.success).toBe(true);
        expect(result.user.name).toBe('John');
    });

    it('prevents duplicate email registration', function () {
        register('John', 'john@test.com', 'pass123');
        var result = register('John Dup', 'john@test.com', 'other');
        expect(result.success).toBe(false);
        expect(result.error).toBe('Email already registered.');
    });

    it('fails login with wrong password', function () {
        register('John', 'john@test.com', 'pass123');
        var result = login('john@test.com', 'wrong');
        expect(result.success).toBe(false);
    });

    it('logout clears current user', function () {
        register('John', 'john@test.com', 'pass123');
        logout();
        expect(getCurrentUser()).toBeNull();
    });
});
```

**What's tested**:
- Happy path: register → login → success
- Duplicate: same email rejected
- Wrong password: rejected
- Logout: user cleared

### Testing Coupons (`utils.test.js:252-274`)

```js
describe('applyCoupon', function () {
    it('applies valid SAVE10 coupon', function () {
        var result = applyCoupon('SAVE10');
        expect(result.success).toBe(true);
        expect(result.coupon.value).toBe(10);
    });

    it('applies coupon case-insensitively', function () {
        var result = applyCoupon('save20');  // lowercase
        expect(result.success).toBe(true);
        expect(result.code).toBe('SAVE20');   // normalized to uppercase
    });

    it('rejects invalid coupon code', function () {
        var result = applyCoupon('INVALID');
        expect(result.success).toBe(false);
    });

    it('trims whitespace from code', function () {
        var result = applyCoupon('  SAVE10  ');  // with spaces
        expect(result.success).toBe(true);
    });
});
```

**Edge cases covered**: case-insensitivity, whitespace trimming, invalid codes.

### Testing Discount Calculation (`utils.test.js:276-296`)

```js
describe('calculateDiscount', function () {
    it('calculates percentage discount', function () {
        expect(calculateDiscount({ type: 'percent', value: 10 }, 100)).toBe(10);
    });
    it('calculates fixed discount', function () {
        expect(calculateDiscount({ type: 'fixed', value: 20 }, 100)).toBe(20);
    });
    it('caps fixed discount at subtotal', function () {
        expect(calculateDiscount({ type: 'fixed', value: 50 }, 30)).toBe(30);  // capped
    });
    it('returns 0 for unrecognized type', function () {
        expect(calculateDiscount({ type: 'unknown', value: 10 }, 100)).toBe(0);
    });
});
```

### Testing Star Rendering (`utils.test.js:316-337`)

```js
describe('renderStars', function () {
    it('renders 5 stars for rating 5', function () {
        var html = renderStars(5, false);
        expect(html.match(/star--filled/g).length).toBe(5);
    });
    it('renders 0 stars for rating 0', function () {
        var html = renderStars(0, false);
        expect(html.match(/star--filled/g)).toBeNull();
    });
    it('rounds rating to nearest integer', function () {
        var html = renderStars(3.6, false);  // rounds to 4
        expect(html.match(/star--filled/g).length).toBe(4);
    });
});
```

### Testing Edge Cases (`utils.test.js:406-410`)

```js
describe('decodeJWT', function () {
    it('returns null for invalid token', function () {
        expect(decodeJWT('not-a-token')).toBeNull();
    });
});

describe('getCurrentUser', function () {
    it('returns null when no user is logged in', function () { ... });
    it('handles corrupted data', function () {
        localStorage.setItem('currentUser', 'not-json');
        expect(getCurrentUser()).toBeNull();  // No crash
    });
});
```

## Running Tests

```bash
# Run all tests
npm test

# Watch mode (reruns on file changes)
npx vitest --watch

# Run with UI
npx vitest --ui
```

## Do: Exercises

1. **Run the tests**: `npm test` from the project root. How many tests pass? How many test suites are there?

2. **Read a failing test**: Temporarily change `formatPrice(0)` to return `'$0'` instead of `'$0.00'`. Run the tests. What failure message do you see?

3. **Add a test**: Add a test for `getUserOrders` that verifies it only returns orders for the currently logged-in user, not other users' orders.

## Challenge

1. Add a test for `getAverageRating()` that:
   - Returns 0 when there are no reviews
   - Returns the correct average for multiple reviews
   - Handles decimal rounding correctly

2. The test file duplicates many functions from `utils.js` (it re-defines `formatPrice`, `login`, `register`, etc.). Research how to import the actual `utils.js` functions instead of copying them. What would the `import` statement look like?

3. Test the `placeOrder` function: verify the order has the correct structure (id, date, items, total, userEmail), that items don't include the `image` field (because `map` only selects specific fields), and that the order is stored in localStorage.

## Key Takeaway
Unit tests verify **logic in isolation** by mocking browser APIs (localStorage, document). The key patterns are: `beforeEach` to reset state, descriptive test names, testing both happy paths AND edge cases (invalid input, missing keys, corrupted data). Every utility function in this project returns predictable objects (`{success, data/error}`) that are easy to test.
