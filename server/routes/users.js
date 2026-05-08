const { Router } = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDB } = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

function generateToken(user) {
    return jwt.sign({ id: user.id, email: user.email, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
}

router.post('/register', (req, res) => {
    const db = getDB();
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'All fields required' });
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) return res.status(400).json({ error: 'Email already registered' });
    const hash = bcrypt.hashSync(password, 10);
    const result = db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run(name, email, hash, 'user');
    const user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(result.lastInsertRowid);
    const token = generateToken(user);
    res.status(201).json({ token, user });
});

router.post('/login', (req, res) => {
    const db = getDB();
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) return res.status(400).json({ error: 'Invalid email or password' });
    if (user.password && !bcrypt.compareSync(password, user.password)) {
        return res.status(400).json({ error: 'Invalid email or password' });
    }
    const token = generateToken(user);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

router.post('/google', (req, res) => {
    const db = getDB();
    const { email, name, googleId } = req.body;
    if (!email) return res.status(400).json({ error: 'Email required' });
    let user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) {
        const result = db.prepare('INSERT INTO users (name, email, role, google_id) VALUES (?, ?, ?, ?)').run(name || email.split('@')[0], email, 'user', googleId || '');
        user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    }
    const token = generateToken(user);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

router.get('/me', authMiddleware, (req, res) => {
    const db = getDB();
    const user = db.prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?').get(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
});

module.exports = router;
