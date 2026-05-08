# Module 2: HTML SPA Shell & Accessibility

## Learning Objectives
- Build a single-page application without a router
- Implement semantic HTML for accessibility
- Use ARIA attributes correctly
- Add SEO with meta tags and structured data

## Watch: `index.html` (352 lines)

The entire app lives in one HTML file. Let's study it section by section.

### Meta Tags & SEO (`index.html:4-21`)

```html
<meta name="description" content="Shop the latest iPhone models at the best prices...">
<meta name="keywords" content="iPhone, Apple, iPhone 15...">
<meta property="og:title" content="iPhone Store - Premium iPhone Shopping Online">
<meta name="twitter:card" content="summary_large_image">
```

**What to learn**: Every page needs:
- `description` for search results
- `og:` tags for social sharing (Facebook, LinkedIn)
- `twitter:` tags for Twitter cards
- `theme-color` for browser chrome
- `apple-mobile-web-app-*` for iOS PWA

### JSON-LD Structured Data (`index.html:23-42`)

```html
<script type="application/ld+json">
{
    "@context": "https://schema.org",
    "@type": "Store",
    "name": "iPhone Store",
    "priceRange": "$429-$1199"
}
</script>
```

**What to learn**: JSON-LD helps search engines understand your content. It's a `script` tag (not visible to users) that Google uses for rich results.

### Semantic Header (`index.html:53-86`)

```html
<header class="header" role="banner">
    <button class="hamburger" id="hamburger" aria-label="Open menu" aria-expanded="false">
    <nav class="header__nav" aria-label="Main navigation">
        <a href="#products" class="active" aria-current="page">Products</a>
```

**ARIA attributes used**:
- `role="banner"` - identifies the header landmark
- `aria-label` - provides accessible names
- `aria-expanded"false"` - indicates collapsible state
- `aria-current="page"` - marks current nav item
- `aria-haspopup="true"` - indicates a popup (cart button)

### Section-Based Layout (No Router)

```html
<!-- All sections are always in the DOM -->
<section class="products" id="products">
<section class="orders" id="orders" style="display:none;">
<section class="about" id="about">
<section class="contact" id="contact">
<section class="admin" id="admin" style="display:none;">
```

**What to learn**: Instead of a client-side router (React Router, Vue Router), this app shows/hides sections with `display:none`/`display:block`. Navigation links use hash anchors (`href="#products"`) for smooth scrolling.

### Modal System (`index.html:268-324`)

```html
<div class="modal" id="productModal" role="dialog" aria-label="Product details" aria-hidden="true">
    <div class="modal__backdrop" id="productModalBackdrop" tabindex="-1"></div>
    <div class="modal__content" role="document">
        <button class="modal__close" aria-label="Close product details">&times;</button>
    </div>
</div>
```

**Modal pattern**:
1. Modal has `role="dialog"` and `aria-hidden="true"` when closed
2. Backdrop is separate (clicking it closes the modal) - `app.js:280-287`
3. Close button has `aria-label` for screen readers
4. Focus moves to close button when opened - `app.js:7`

### Cart Sidebar (`index.html:246-264`)

```html
<aside class="cart-sidebar" id="cartSidebar" role="dialog" aria-label="Shopping cart" aria-hidden="true">
```

The cart uses `<aside>` (sidebar content) with `role="dialog"` - it's a hybrid element.

### Screen Reader Utilities (`index.html:327`, `css/style.css:371-381`)

```html
<div class="loading-spinner" role="status">
    <span class="sr-only">Loading...</span>
</div>
```

The `.sr-only` class visually hides text while keeping it accessible to screen readers:
```css
.sr-only {
    position: absolute; width: 1px; height: 1px;
    overflow: hidden; clip: rect(0, 0, 0, 0);
}
```

### Service Worker Registration (`index.html:344-350`)

```html
<script>
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
        navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
}
</script>
```

## Do: Exercises

1. **Identify all ARIA attributes**: Open `index.html` and find every element with ARIA attributes. List them and explain what each does.

2. **Modal mechanics**: In `js/app.js:1-17`, find `openModal` and `closeEverything`. Trace how they toggle visibility. What elements get the `active` class?

3. **SEO audit**: Check if there are Open Graph tags for every page section. What would you add for the Products page?

## Challenge

1. Add a new section to the app called "FAQ" with proper semantic HTML, ARIA, and nav link. (Don't worry about the JavaScript - just the HTML structure.)
2. The app uses `&times;` for close buttons. What HTML entity is this? What `aria-label` should you add?
3. Explain why `role="document"` is used inside the modal dialog (`modal__content`). Research the "nested dialog" pattern.

## Key Takeaway
A well-structured HTML document with semantic elements and ARIA attributes creates an accessible, SEO-friendly SPA without any framework.
