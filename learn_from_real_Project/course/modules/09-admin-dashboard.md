# Module 9: Admin Dashboard - CRUD Operations

## Learning Objectives
- Build an admin CRUD interface with event delegation
- Implement table rendering for products and orders
- Create a form overlay for creating/editing products
- Handle order status management

## Watch: `js/admin.js` (154 lines)

This file handles the entire admin dashboard: product CRUD and order management.

### Global State (`admin.js:1-3`)

```js
var adminProducts = [];
var adminOrders = [];
var editingProductId = null;
```

Admin data is cached separately from the main product data. `editingProductId` tracks whether we're creating or editing.

### Admin Products Table (`admin.js:5-23`)

```js
function renderAdminProducts() {
    var tbody = document.getElementById('adminProductsBody');
    var empty = document.getElementById('adminProductsEmpty');
    
    if (!adminProducts.length) {
        tbody.innerHTML = '';
        empty.style.display = 'block';
        return;
    }
    empty.style.display = 'none';
    tbody.innerHTML = adminProducts.map(function (p) {
        return '<tr>' +
            '<td><img src="' + (p.image || '') + '" alt="" class="admin__product-img"></td>' +
            '<td class="admin__product-name">' + p.name + '</td>' +
            '<td>' + formatPrice(p.price) + '</td>' +
            '<td>' + (p.category || '') + '</td>' +
            '<td>' + (p.stock || 0) + '</td>' +
            '<td>' +
            '<button class="btn btn--secondary btn--sm edit-product" data-id="' + p.id + '">Edit</button> ' +
            '<button class="btn btn--danger btn--sm delete-product" data-id="' + p.id + '">Delete</button>' +
            '</td></tr>';
    }).join('');
}
```

**Pattern**: Same `.map().join('')` pattern as products and cart. Event delegation on the tbody handles Edit and Delete clicks.

### Admin Orders Table (`admin.js:25-51`)

```js
function renderAdminOrders() {
    tbody.innerHTML = adminOrders.map(function (o) {
        return '<tr>' +
            '<td><strong>' + o.id + '</strong></td>' +
            '<td>' + (o.email || '') + '</td>' +
            '<td>' + itemsStr + '</td>' +
            '<td>' + formatPrice(o.total) + '</td>' +
            '<td>' + (o.created_at ? new Date(o.created_at).toLocaleDateString() : '') + '</td>' +
            '<td><span class="admin__status admin__status--' + o.status + '">' + o.status + '</span></td>' +
            '<td><select class="admin__select order-status" data-id="' + o.id + '">' +
            '<option value="pending">Pending</option>' +
            '<option value="paid">Paid</option>' +
            // ... all statuses
            '</select></td></tr>';
    }).join('');
}
```

**Status badge CSS**: `admin__status--pending`, `admin__status--paid`, etc. Each status gets a different color via CSS.

### Loading Data from API (`admin.js:53-67`)

```js
function loadAdminProducts() {
    if (!API_MODE) { showToast('Backend required for admin features', 'error'); return; }
    apiFetchProducts().then(function (data) {
        adminProducts = data;
        renderAdminProducts();
    }).catch(function (e) { showToast(e.message, 'error'); });
}

function loadAdminOrders() {
    if (!API_MODE) return;
    apiFetchAllOrders().then(function (data) {
        adminOrders = data;
        renderAdminOrders();
    }).catch(function (e) { showToast(e.message, 'error'); });
}
```

**Note**: Admin features **require** the backend (`API_MODE` must be true). This makes sense - you can't manage server-side data without a server.

### Product Form Show/Hide (`admin.js:69-81`)

```js
function showProductForm(product) {
    // Populate form fields
    document.getElementById('editProductId').value = product ? product.id : '';
    document.getElementById('pfName').value = product ? product.name : '';
    document.getElementById('pfPrice').value = product ? product.price : '';
    document.getElementById('pfDesc').value = product ? (product.description || '') : '';
    document.getElementById('pfImage').value = product ? (product.image || '') : '';
    document.getElementById('pfCategory').value = product ? (product.category || 'iphone15') : 'iphone15';
    document.getElementById('pfStock').value = product ? (product.stock || 10) : 10;
    
    // Toggle title/button text based on create vs edit
    document.getElementById('productFormTitle').textContent = product ? 'Edit Product' : 'Add Product';
    document.getElementById('saveProductBtn').textContent = product ? 'Update' : 'Save';
    editingProductId = product ? product.id : null;
    
    document.getElementById('productFormOverlay').classList.add('active');
}
```

**Pattern**: Same form for create and edit. The `editingProductId` flag determines which API call to make (POST vs PUT).

### Form Submission - Create or Update (`admin.js:87-108`)

```js
document.getElementById('productForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var data = {
        name: document.getElementById('pfName').value,
        price: parseFloat(document.getElementById('pfPrice').value),
        description: document.getElementById('pfDesc').value,
        image: document.getElementById('pfImage').value,
        category: document.getElementById('pfCategory').value,
        stock: parseInt(document.getElementById('pfStock').value) || 10,
        colors: ['#f5f5f7'],
        specs: {}
    };
    
    var promise = editingProductId 
        ? apiUpdateProduct(editingProductId, data)   // Update existing
        : apiCreateProduct(data);                     // Create new
    
    promise.then(function () {
        showToast(editingProductId ? 'Product updated' : 'Product created', 'success');
        document.getElementById('productFormOverlay').classList.remove('active');
        loadAdminProducts();
        // Also refresh the frontend product grid
        apiFetchProducts().then(function (d) { 
            cachedProducts = d.map(mapAPIToFrontend); 
            renderProducts(); 
        });
    }).catch(function (e) { showToast(e.message, 'error'); });
});
```

### Event Delegation for Admin Table Actions (`admin.js:110-132`)

```js
document.getElementById('adminProductsBody').addEventListener('click', function (e) {
    // Edit button
    var editBtn = e.target.closest('.edit-product');
    if (editBtn) {
        var id = parseInt(editBtn.dataset.id);
        // Find product in adminProducts array
        var product = null;
        for (var i = 0; i < adminProducts.length; i++) {
            if (adminProducts[i].id === id) { product = adminProducts[i]; break; }
        }
        if (product) showProductForm(product);
        return;
    }
    
    // Delete button
    var delBtn = e.target.closest('.delete-product');
    if (delBtn) {
        if (!confirm('Delete this product?')) return;  // Confirmation dialog
        apiDeleteProduct(parseInt(delBtn.dataset.id)).then(function () {
            showToast('Product deleted', 'error');
            loadAdminProducts();
            // Refresh frontend
        });
    }
});
```

### Order Status Change (`admin.js:134-141`)

```js
document.getElementById('adminOrdersBody').addEventListener('change', function (e) {
    var sel = e.target.closest('.order-status');
    if (!sel) return;
    apiUpdateOrderStatus(sel.dataset.id, sel.value).then(function () {
        showToast('Order status updated', 'success');
        loadAdminOrders();
    }).catch(function (e) { showToast(e.message, 'error'); });
});
```

**Note**: Uses `change` event (not `click`), which fires when the select value changes.

### Tab Switching (`admin.js:143-153`)

```js
document.querySelectorAll('.admin__tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
        // Deactivate all tabs and panels
        document.querySelectorAll('.admin__tab').forEach(function (t) { 
            t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); 
        });
        document.querySelectorAll('.admin__panel').forEach(function (p) { 
            p.classList.remove('active'); 
        });
        // Activate clicked tab and its panel
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        document.getElementById(tab.dataset.tab).classList.add('active');
        
        // Lazy load data when switching tabs
        if (tab.dataset.tab === 'adminProducts') loadAdminProducts();
        if (tab.dataset.tab === 'adminOrders') loadAdminOrders();
    });
});
```

## Do: Exercises

1. **Create a product**: Go to Admin → Add Product → fill form → Save. Trace the API call. What data is sent to the server? What does the server return?

2. **Edit a product**: Click Edit on an existing product. How does the form know which product to edit? What happens to `editingProductId`?

3. **Update order status**: Change an order from "pending" to "shipped". What API call is made? How does the UI update?

## Challenge

1. The product form doesn't validate that all required fields are filled before submitting. Add client-side validation that checks `name` and `price` are not empty, and shows a toast if they are.

2. The form overlay currently doesn't close when clicking the backdrop. Add a backdrop click handler that closes the form overlay (similar to how modals work in `app.js`).

3. Add a "Confirm" dialog before updating order status (use `confirm()` like the delete product does).

## Key Takeaway
The admin dashboard follows the exact same patterns as the main app: event delegation, `.map().join('')` rendering, and API calls with promise-based error handling. The form overlay pattern (create/edit with the same form) is a standard CRUD UI pattern used in virtually all admin panels.
