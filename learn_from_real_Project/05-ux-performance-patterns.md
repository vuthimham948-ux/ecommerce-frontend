# UX & Performance Patterns

## 1. Skeleton Loading
Show shimmer placeholders while data loads:

```html
<div class="skeleton-card">
    <div class="skeleton skeleton-image"></div>
    <div class="skeleton skeleton-text"></div>
    <div class="skeleton skeleton-text-short"></div>
</div>
```
Filled with CSS shimmer animation, replaced with real content after fetch.

## 2. Toast Notifications
Non-blocking feedback, auto-dismiss after 3 seconds:
```js
function showToast(message, type) {
    var toast = document.createElement('div');
    toast.className = 'toast toast--' + type;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(function() { toast.remove(); }, 3000);
}
```

## 3. PWA with Service Worker
Cache-first strategy for assets:
```js
self.addEventListener('fetch', function(event) {
    event.respondWith(
        caches.match(event.request).then(function(cached) {
            return cached || fetch(event.request);
        })
    );
});
```

## 4. Dark/Light Theme
- CSS custom properties controlled via `[data-theme="dark"]`
- Persisted in localStorage
- Respects `prefers-color-scheme` system preference
- Smooth CSS transitions (`transition: background-color 0.3s`)

## 5. Mobile-First Responsive Design
Breakpoints:
- 768px - Tablet
- 480px - Mobile
- Hamburger menu, full-width grids, stacked layouts

## 6. Accessibility
- Semantic HTML: `<header>`, `<nav>`, `<section>`, `<main>`
- ARIA: `role="dialog"`, `aria-expanded`, `aria-label`, `aria-live`
- `.sr-only` class for screen reader text
- `Escape` key closes modals
- Focus management on modal open/close

## 7. Performance
- `<img loading="lazy">` on product images
- Skeleton loading reduces perceived wait time
- Lightweight - no framework overhead
- Single HTML file reduces HTTP roundtrips
