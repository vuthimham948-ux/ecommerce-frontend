const { Router } = require('express');
const { getDB } = require('../db');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = Router();

router.get('/', (req, res) => {
    const db = getDB();
    const { search, category, sort } = req.query;
    let sql = 'SELECT * FROM products WHERE 1=1';
    const params = [];
    if (category && category !== 'all') {
        sql += ' AND category = ?';
        params.push(category);
    }
    if (search) {
        sql += ' AND (name LIKE ? OR description LIKE ?)';
        params.push('%' + search + '%', '%' + search + '%');
    }
    if (sort === 'price-asc') sql += ' ORDER BY price ASC';
    else if (sort === 'price-desc') sql += ' ORDER BY price DESC';
    else sql += ' ORDER BY id ASC';
    const products = db.prepare(sql).all(...params);
    res.json(products.map(p => ({ ...p, colors: JSON.parse(p.colors || '[]'), specs: JSON.parse(p.specs || '{}') })));
});

router.get('/:id', (req, res) => {
    const db = getDB();
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    product.colors = JSON.parse(product.colors || '[]');
    product.specs = JSON.parse(product.specs || '{}');
    res.json(product);
});

router.post('/', authMiddleware, adminMiddleware, (req, res) => {
    const db = getDB();
    const { name, description, price, image, category, colors, specs, stock } = req.body;
    if (!name || !price) return res.status(400).json({ error: 'Name and price required' });
    const result = db.prepare('INSERT INTO products (name, description, price, image, category, colors, specs, stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
        name, description || '', parseFloat(price), image || '', category || '', JSON.stringify(colors || []), JSON.stringify(specs || {}), stock || 10
    );
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ ...product, colors: JSON.parse(product.colors), specs: JSON.parse(product.specs) });
});

router.put('/:id', authMiddleware, adminMiddleware, (req, res) => {
    const db = getDB();
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Product not found' });
    const { name, description, price, image, category, colors, specs, stock } = req.body;
    db.prepare('UPDATE products SET name=?, description=?, price=?, image=?, category=?, colors=?, specs=?, stock=? WHERE id=?').run(
        name || existing.name, description !== undefined ? description : existing.description,
        price !== undefined ? parseFloat(price) : existing.price,
        image !== undefined ? image : existing.image,
        category !== undefined ? category : existing.category,
        colors ? JSON.stringify(colors) : existing.colors,
        specs ? JSON.stringify(specs) : existing.specs,
        stock !== undefined ? stock : existing.stock,
        req.params.id
    );
    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    res.json({ ...updated, colors: JSON.parse(updated.colors), specs: JSON.parse(updated.specs) });
});

router.delete('/:id', authMiddleware, adminMiddleware, (req, res) => {
    const db = getDB();
    const result = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true });
});

module.exports = router;
