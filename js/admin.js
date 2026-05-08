var adminProducts = [];
var adminOrders = [];
var editingProductId = null;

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
        return '<tr><td><img src="' + (p.image || '') + '" alt="" class="admin__product-img"></td>' +
            '<td class="admin__product-name">' + p.name + '</td>' +
            '<td>' + formatPrice(p.price) + '</td>' +
            '<td>' + (p.category || '') + '</td>' +
            '<td>' + (p.stock || 0) + '</td>' +
            '<td><button class="btn btn--secondary btn--sm edit-product" data-id="' + p.id + '">Edit</button> ' +
            '<button class="btn btn--danger btn--sm delete-product" data-id="' + p.id + '">Delete</button></td></tr>';
    }).join('');
}

function renderAdminOrders() {
    var tbody = document.getElementById('adminOrdersBody');
    var empty = document.getElementById('adminOrdersEmpty');
    if (!adminOrders.length) {
        tbody.innerHTML = '';
        empty.style.display = 'block';
        return;
    }
    empty.style.display = 'none';
    tbody.innerHTML = adminOrders.map(function (o) {
        var items = o.items || [];
        var itemsStr = items.map(function (i) { return i.name + ' x' + i.qty; }).join(', ');
        return '<tr><td><strong>' + o.id + '</strong></td>' +
            '<td>' + (o.email || '') + '</td>' +
            '<td>' + itemsStr + '</td>' +
            '<td>' + formatPrice(o.total) + '</td>' +
            '<td>' + (o.created_at ? new Date(o.created_at).toLocaleDateString() : '') + '</td>' +
            '<td><span class="admin__status admin__status--' + o.status + '">' + o.status + '</span></td>' +
            '<td><select class="admin__select order-status" data-id="' + o.id + '">' +
            '<option value="pending"' + (o.status === 'pending' ? ' selected' : '') + '>Pending</option>' +
            '<option value="paid"' + (o.status === 'paid' ? ' selected' : '') + '>Paid</option>' +
            '<option value="shipped"' + (o.status === 'shipped' ? ' selected' : '') + '>Shipped</option>' +
            '<option value="delivered"' + (o.status === 'delivered' ? ' selected' : '') + '>Delivered</option>' +
            '<option value="cancelled"' + (o.status === 'cancelled' ? ' selected' : '') + '>Cancelled</option>' +
            '</select></td></tr>';
    }).join('');
}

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

function showProductForm(product) {
    document.getElementById('editProductId').value = product ? product.id : '';
    document.getElementById('pfName').value = product ? product.name : '';
    document.getElementById('pfPrice').value = product ? product.price : '';
    document.getElementById('pfDesc').value = product ? (product.description || '') : '';
    document.getElementById('pfImage').value = product ? (product.image || '') : '';
    document.getElementById('pfCategory').value = product ? (product.category || 'iphone15') : 'iphone15';
    document.getElementById('pfStock').value = product ? (product.stock || 10) : 10;
    document.getElementById('productFormTitle').textContent = product ? 'Edit Product' : 'Add Product';
    document.getElementById('saveProductBtn').textContent = product ? 'Update' : 'Save';
    editingProductId = product ? product.id : null;
    document.getElementById('productFormOverlay').classList.add('active');
}

document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('addProductBtn').addEventListener('click', function () { showProductForm(null); });
    document.getElementById('cancelProductForm').addEventListener('click', function () { document.getElementById('productFormOverlay').classList.remove('active'); });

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
        var promise = editingProductId ? apiUpdateProduct(editingProductId, data) : apiCreateProduct(data);
        promise.then(function () {
            showToast(editingProductId ? 'Product updated' : 'Product created', 'success');
            document.getElementById('productFormOverlay').classList.remove('active');
            loadAdminProducts();
            if (API_MODE) {
                apiFetchProducts().then(function (d) { cachedProducts = d.map(mapAPIToFrontend); renderProducts(); });
            }
        }).catch(function (e) { showToast(e.message, 'error'); });
    });

    document.getElementById('adminProductsBody').addEventListener('click', function (e) {
        var editBtn = e.target.closest('.edit-product');
        if (editBtn) {
            var id = parseInt(editBtn.dataset.id);
            var product = null;
            for (var i = 0; i < adminProducts.length; i++) {
                if (adminProducts[i].id === id) { product = adminProducts[i]; break; }
            }
            if (product) showProductForm(product);
            return;
        }
        var delBtn = e.target.closest('.delete-product');
        if (delBtn) {
            if (!confirm('Delete this product?')) return;
            apiDeleteProduct(parseInt(delBtn.dataset.id)).then(function () {
                showToast('Product deleted', 'error');
                loadAdminProducts();
                if (API_MODE) {
                    apiFetchProducts().then(function (d) { cachedProducts = d.map(mapAPIToFrontend); renderProducts(); });
                }
            }).catch(function (e) { showToast(e.message, 'error'); });
        }
    });

    document.getElementById('adminOrdersBody').addEventListener('change', function (e) {
        var sel = e.target.closest('.order-status');
        if (!sel) return;
        apiUpdateOrderStatus(sel.dataset.id, sel.value).then(function () {
            showToast('Order status updated', 'success');
            loadAdminOrders();
        }).catch(function (e) { showToast(e.message, 'error'); });
    });

    document.querySelectorAll('.admin__tab').forEach(function (tab) {
        tab.addEventListener('click', function () {
            document.querySelectorAll('.admin__tab').forEach(function (t) { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
            document.querySelectorAll('.admin__panel').forEach(function (p) { p.classList.remove('active'); });
            tab.classList.add('active');
            tab.setAttribute('aria-selected', 'true');
            document.getElementById(tab.dataset.tab).classList.add('active');
            if (tab.dataset.tab === 'adminProducts') loadAdminProducts();
            if (tab.dataset.tab === 'adminOrders') loadAdminOrders();
        });
    });
});
