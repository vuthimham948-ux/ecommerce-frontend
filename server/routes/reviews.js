const { Router } = require('express');
const { getDB } = require('../db');
const { optionalAuth } = require('../middleware/auth');

const router = Router();

router.get('/:productId', (req, res) => {
    const db = getDB();
    const reviews = db.prepare('SELECT * FROM reviews WHERE product_id = ? ORDER BY date DESC').all(req.params.productId);
    res.json(reviews);
});

router.post('/', optionalAuth, (req, res) => {
    const db = getDB();
    const { productId, rating, comment } = req.body;
    if (!productId || !rating || rating < 1 || rating > 5) return res.status(400).json({ error: 'Product ID and rating (1-5) required' });
    const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    const userName = req.user ? req.user.name : 'Anonymous';
    const userId = req.user ? req.user.id : null;
    const result = db.prepare('INSERT INTO reviews (product_id, user_id, user_name, rating, comment) VALUES (?, ?, ?, ?, ?)').run(productId, userId, userName, rating, comment || '');
    const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(review);
});

module.exports = router;
