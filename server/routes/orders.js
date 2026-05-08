const { Router } = require('express');
const { getDB } = require('../db');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = Router();

router.post('/', authMiddleware, (req, res) => {
    const db = getDB();
    const { items, total, shipping } = req.body;
    if (!items || !items.length) return res.status(400).json({ error: 'Cart is empty' });

    var serverTotal = 0;
    for (var i = 0; i < items.length; i++) {
        var item = items[i];
        var product = db.prepare('SELECT price FROM products WHERE id = ?').get(item.id);
        if (!product) return res.status(400).json({ error: 'Product ' + item.id + ' not found' });
        serverTotal += product.price * (item.qty || 1);
    }
    serverTotal = Math.round(serverTotal * 100) / 100;
    var clientTotal = Math.round(parseFloat(total) * 100) / 100;
    if (serverTotal !== clientTotal) return res.status(400).json({ error: 'Order total mismatch. Please refresh and try again.' });

    const id = 'ORD-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase();
    db.prepare('INSERT INTO orders (id, user_id, email, items, total, status, shipping_name, shipping_address, shipping_city, shipping_zip, shipping_country) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
        id, req.user.id, req.user.email, JSON.stringify(items), serverTotal, 'paid',
        shipping?.name || '', shipping?.address || '', shipping?.city || '', shipping?.zip || '', shipping?.country || ''
    );
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    order.items = JSON.parse(order.items);
    res.status(201).json(order);
});

router.get('/', authMiddleware, (req, res) => {
    const db = getDB();
    const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
    res.json(orders.map(o => ({ ...o, items: JSON.parse(o.items) })));
});

router.get('/all', authMiddleware, adminMiddleware, (req, res) => {
    const db = getDB();
    const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
    res.json(orders.map(o => ({ ...o, items: JSON.parse(o.items) })));
});

router.put('/:id/status', authMiddleware, adminMiddleware, (req, res) => {
    const db = getDB();
    const { status } = req.body;
    const valid = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
    if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });
    const result = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Order not found' });
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    order.items = JSON.parse(order.items);
    res.json(order);
});

module.exports = router;
