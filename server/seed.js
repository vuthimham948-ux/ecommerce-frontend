require('dotenv').config();
const bcrypt = require('bcryptjs');
const { getDB } = require('./db');

const db = getDB();

const products = [
    { name: 'iPhone 15 Pro Max', description: '6.7" Super Retina XDR display, A17 Pro chip, Titanium design, 48MP camera system.', price: 1199, image: '/assets/images/iphone01.jpg', category: 'iphone15', colors: JSON.stringify(['#f5f0e8', '#e8edf5', '#1d1d1f']), specs: JSON.stringify({ display: '6.7" Super Retina XDR', chip: 'A17 Pro', camera: '48MP Main / 12MP Ultra Wide / 12MP Telephoto', battery: 'Up to 29 hours' }) },
    { name: 'iPhone 15 Pro', description: '6.1" Super Retina XDR display, A17 Pro chip, Titanium design, Pro camera system.', price: 999, image: '/assets/images/iphone02.jpg', category: 'iphone15', colors: JSON.stringify(['#f5f0e8', '#e8edf5', '#1d1d1f']), specs: JSON.stringify({ display: '6.1" Super Retina XDR', chip: 'A17 Pro', camera: '48MP Main / 12MP Ultra Wide / 12MP Telephoto', battery: 'Up to 23 hours' }) },
    { name: 'iPhone 15', description: '6.1" Super Retina XDR display, A16 Bionic chip, Dynamic Island, 48MP camera.', price: 799, image: '/assets/images/iphone03.jpg', category: 'iphone15', colors: JSON.stringify(['#feebf0', '#e3f0ff', '#d2f0e0']), specs: JSON.stringify({ display: '6.1" Super Retina XDR', chip: 'A16 Bionic', camera: '48MP Main / 12MP Ultra Wide', battery: 'Up to 20 hours' }) },
    { name: 'iPhone 14 Pro Max', description: '6.7" Super Retina XDR with ProMotion, A16 Bionic chip, 48MP camera.', price: 1099, image: '/assets/images/iphone04.jpg', category: 'iphone14', colors: JSON.stringify(['#f0ebe3', '#e8edf5', '#2d2d2f']), specs: JSON.stringify({ display: '6.7" Super Retina XDR', chip: 'A16 Bionic', camera: '48MP Main / 12MP Ultra Wide / 12MP Telephoto', battery: 'Up to 26 hours' }) },
    { name: 'iPhone 14 Pro', description: '6.1" Super Retina XDR with ProMotion, A16 Bionic chip, 48MP camera.', price: 899, image: '/assets/images/iphone05.jpg', category: 'iphone14', colors: JSON.stringify(['#f0ebe3', '#e8edf5', '#2d2d2f']), specs: JSON.stringify({ display: '6.1" Super Retina XDR', chip: 'A16 Bionic', camera: '48MP Main / 12MP Ultra Wide / 12MP Telephoto', battery: 'Up to 23 hours' }) },
    { name: 'iPhone 14', description: '6.1" Super Retina XDR display, A15 Bionic chip, Advanced dual-camera system.', price: 699, image: '/assets/images/iphone06.jpg', category: 'iphone14', colors: JSON.stringify(['#fef0e5', '#e5f0fe', '#f0e5fe']), specs: JSON.stringify({ display: '6.1" Super Retina XDR', chip: 'A15 Bionic', camera: '12MP Main / 12MP Ultra Wide', battery: 'Up to 20 hours' }) },
    { name: 'iPhone SE', description: '4.7" Retina HD display, A15 Bionic chip, Touch ID, 12MP camera. Great value.', price: 429, image: '/assets/images/iphone07.jpg', category: 'iphonese', colors: JSON.stringify(['#f5f5f7', '#1d1d1f', '#ffd700']), specs: JSON.stringify({ display: '4.7" Retina HD', chip: 'A15 Bionic', camera: '12MP Main', battery: 'Up to 15 hours' }) }
];

const existingProducts = db.prepare('SELECT COUNT(*) as count FROM products').get();
if (existingProducts.count === 0) {
    const insert = db.prepare('INSERT INTO products (name, description, price, image, category, colors, specs) VALUES (@name, @description, @price, @image, @category, @colors, @specs)');
    const tx = db.transaction(() => {
        for (const p of products) insert.run(p);
    });
    tx();
    console.log('Seeded ' + products.length + ' products');
}

const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get();
if (existingUsers.count === 0) {
    const adminPass = bcrypt.hashSync('admin123', 10);
    const userPass = bcrypt.hashSync('user123', 10);
    db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run('Admin', 'admin@iphonestore.com', adminPass, 'admin');
    db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run('John Doe', 'john@example.com', userPass, 'user');
    console.log('Seeded users (admin@iphonestore.com / admin123, john@example.com / user123)');
}

console.log('Seed complete.');
process.exit(0);
