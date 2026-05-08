# Module 3: CSS Design System & Theming

## Learning Objectives
- Build a design system with CSS custom properties
- Implement dark/light theme switching
- Use BEM naming for scalable CSS
- Create responsive layouts without a framework
- Build skeleton loading animations

## Watch: `css/style.css` (602 lines)

### CSS Custom Properties (Design Tokens) (`style.css:1-23`)

```css
:root {
    --bg-primary: #f5f5f7;
    --bg-secondary: #fff;
    --text-primary: #1d1d1f;
    --text-secondary: #515154;
    --accent: #0071e3;
    --danger: #ff3b30;
    --success: #30d158;
    --header-bg: rgba(255, 255, 255, 0.8);
    --shadow: rgba(0, 0, 0, 0.08);
}
```

**What to learn**: All colors (23 variables) are defined as CSS custom properties in `:root`. Component styles NEVER hardcode colors - they use `var(--variable)`. This makes theming trivial.

### Dark Theme Override (`style.css:25-43`)

```css
[data-theme="dark"] {
    --bg-primary: #1c1c1e;
    --bg-secondary: #2c2c2e;
    --text-primary: #f5f5f7;
    --accent: #0071e3;  /* Same accent color */
    --shadow: rgba(0, 0, 0, 0.2);
}
```

**How it works**: Set `data-theme="dark"` on `<html>`. All variables change. All components update automatically. Zero component-specific dark mode styles needed.

**Theme toggle in JS** (`utils.js:100-112`):
```js
function setTheme(theme) {
    localStorage.setItem('theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
}
```

### System Preference Detection (`app.js:212-213`):

```js
var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
    setTheme('dark');
}
```

### BEM Naming Convention

```css
.block__element--modifier
```

Examples from the codebase:
```css
.header__nav              /* block = header, element = nav */
.header__cart-btn         /* block = header, element = cart-btn */
.btn--primary             /* block = btn, modifier = primary */
.btn--block               /* block = btn, modifier = block */
.product-card__image      /* block = product-card, element = image */
.cart-sidebar__coupon-apply  /* block = cart-sidebar, element = coupon-apply */
```

### Button System (`style.css:72-98`)

```css
.btn {                     /* Base button */
    display: inline-flex; align-items: center;
    padding: 12px 24px; border-radius: 8px;
    font-weight: 600; cursor: pointer;
}
.btn--primary { background: var(--accent); color: #fff; }
.btn--secondary { background: #e8e8ed; color: var(--text-primary); }
.btn--sm { padding: 6px 12px; font-size: 13px; }
.btn--block { width: 100%; }
.btn--danger { background: var(--danger); }
```

**Pattern**: Base class + modifier classes. Compose them: `class="btn btn--primary btn--block btn--sm"`

### Sticky Header with Backdrop Blur (`style.css:109-117`)

```css
.header {
    background: var(--header-bg);         /* Semi-transparent */
    backdrop-filter: blur(20px);          /* Frosted glass effect */
    -webkit-backdrop-filter: blur(20px);  /* Safari support */
    position: sticky;
    top: 0;
    z-index: 100;
}
```

### Skeleton Loading Animation (`style.css:567-585`)

```css
@keyframes shimmer {
    0% { background-position: -200px 0; }
    100% { background-position: 200px 0; }
}
.skeleton {
    background: linear-gradient(90deg, 
        var(--bg-skeleton) 25%, 
        var(--bg-primary) 50%, 
        var(--bg-skeleton) 75%);
    background-size: 400px 100%;
    animation: shimmer 1.4s ease infinite;
}
```

**How it works**: A gradient wider than the element moves horizontally, creating a shimmering effect. The `background-size: 400px` ensures the gradient band is visible.

### Cart Badge (`style.css:167-182`)

```css
.header__cart-badge {
    position: absolute;
    top: -4px; right: -6px;
    background: var(--danger);
    min-width: 18px; height: 18px;  /* Equal for circle */
    border-radius: 9px;             /* Half of height = pill */
}
```

### Toast Notifications (`style.css:384-411`)

```css
.toast {
    transform: translateX(120%);     /* Hidden off-screen to the right */
    transition: transform 0.3s ease;
}
.toast--show { transform: translateX(0); }  /* Slide in */
```

### Modal System (`style.css:414-471`)

```css
.modal {
    opacity: 0; visibility: hidden;       /* Hidden by default */
    transition: all 0.3s ease;
}
.modal.active { opacity: 1; visibility: visible; }
.modal__content {
    transform: scale(0.95);               /* Slightly smaller */
    transition: transform 0.3s ease;
}
.modal.active .modal__content { transform: scale(1); }  /* Scale in */
```

### Responsive Breakpoints

**File: `style.css:587-602`**:
```css
@media (max-width: 768px) {  /* Tablet */
    .hamburger { display: flex; }     /* Show hamburger */
    .header__nav { display: none; }   /* Hide desktop nav */
    .checkout__layout { grid-template-columns: 1fr; }  /* Single column */
}
@media (max-width: 480px) {  /* Mobile */
    .header__auth { gap: 4px; }
}
```

**File: `products.css`** has breakpoints at 768px, 700px, 640px. The product grid uses `auto-fill`:
```css
.products__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
}
```

## Do: Exercises

1. **Find all 23 CSS variables** in `style.css`. Group them by purpose (colors, spacing, backgrounds, etc.)
2. **Toggle theme**: Open the app. Click the theme toggle (`app.js:443-449`). Watch the `data-theme` attribute change in DevTools.
3. **Trace a button**: Find every CSS rule that applies to `<button class="btn btn--primary btn--sm">` by reading the CSS cascade.

## Challenge

1. Add a new CSS variable `--font-size-body` and set it to `16px`. Replace all hardcoded `font-size: 14px` values with `var(--font-size-body)` in one component.
2. The skeleton animation currently runs on a shimmer. Change it to a pulse animation (opacity fading in and out) by modifying the `@keyframes` block.
3. Add a responsive breakpoint at 1024px that changes the product grid from 3 columns to 2 columns.

## Key Takeaway
CSS custom properties + a single `[data-theme]` attribute = a complete dark mode with zero duplicated styles. This is the most scalable way to theme a web app.
