// server.js
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 8000;
const DB_FILE = path.join(__dirname, 'zedchimudzi.db');

// Enable large data strings so seller image uploads never crash the network
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Initialize SQLite database tables safely
const db = new sqlite3.Database(DB_FILE, (err) => {
    if (err) return console.error('SQL Engine Error:', err.message);
    console.log('Connected smoothly to the local ZedChimudzi SQL database.');
    db.serialize(() => {
        db.run(`CREATE TABLE IF NOT EXISTS zed_dealers_items (product_id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, price REAL, condition TEXT, seller_id TEXT, asset_type TEXT, location TEXT, year INTEGER, mileage INTEGER, seller TEXT, image_data TEXT, description TEXT)`);
        db.run(`ALTER TABLE zed_dealers_items ADD COLUMN asset_type TEXT`, () => {});
        db.run(`ALTER TABLE zed_dealers_items ADD COLUMN location TEXT`, () => {});
        db.run(`ALTER TABLE zed_dealers_items ADD COLUMN year INTEGER`, () => {});
        db.run(`ALTER TABLE zed_dealers_items ADD COLUMN mileage INTEGER`, () => {});
        db.run(`ALTER TABLE zed_dealers_items ADD COLUMN seller TEXT`, () => {});
        db.run(`ALTER TABLE zed_dealers_items ADD COLUMN image_data TEXT`, () => {});
        db.run(`ALTER TABLE zed_dealers_items ADD COLUMN description TEXT`, () => {});
        db.run(`CREATE TABLE IF NOT EXISTS zed_masapo_items (product_id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, price REAL, condition TEXT, image_data TEXT)`);
        db.run(`ALTER TABLE zed_masapo_items ADD COLUMN image_data TEXT`, () => {});
        db.run(`CREATE TABLE IF NOT EXISTS items_purchased (order_id INTEGER PRIMARY KEY AUTOINCREMENT, item_name TEXT, source_platform TEXT, price REAL)`);
    });
});

// ==========================================
//    BULLETPROOF EXPLICIT PAGE LINKS
// ==========================================
app.get('/', (req, res) => { res.sendFile(path.resolve(__dirname, 'index.html')); });
app.get('/dealers', (req, res) => { res.sendFile(path.resolve(__dirname, 'dealers.html')); });
app.get('/masampo', (req, res) => { res.sendFile(path.resolve(__dirname, 'masampo.html')); });
app.get('/masampo.js', (req, res) => { res.sendFile(path.resolve(__dirname, 'masampo.js')); });
app.get('/dealers.js', (req, res) => { res.sendFile(path.resolve(__dirname, 'dealers.js')); });
app.get('/checkout', (req, res) => { res.sendFile(path.resolve(__dirname, 'checkout.html')); });
app.get('/receipts', (req, res) => { res.sendFile(path.resolve(__dirname, 'receipts.html')); });
app.get('/rides', (req, res) => { res.sendFile(path.resolve(__dirname, 'rides.html')); });
app.get('/library', (req, res) => { res.sendFile(path.resolve(__dirname, 'library.html')); });
app.get('/betting', (req, res) => { res.sendFile(path.resolve(__dirname, 'betting.html')); });
app.get('/facebook', (req, res) => { res.sendFile(path.resolve(__dirname, 'facebook.html')); });
app.get('/sms', (req, res) => { res.sendFile(path.resolve(__dirname, 'sms.html')); });
app.get('/tracker', (req, res) => { res.sendFile(path.resolve(__dirname, 'tracker.html')); });
app.get('/map', (req, res) => { res.sendFile(path.resolve(__dirname, 'map.html')); });
app.get('/converter', (req, res) => { res.sendFile(path.resolve(__dirname, 'converter.html')); });

// ==========================================
//          API ENDPOINTS STACK
// ==========================================
app.post('/api/masapo/list-item', (req, res) => {
    const { title, price, condition, image_data } = req.body;
    db.run(`INSERT INTO zed_masapo_items (title, price, condition, image_data) VALUES (?, ?, ?, ?)`, 
    [title, parseFloat(price), condition, image_data || ''], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.get('/api/masapo/catalog', (req, res) => {
    db.all(`SELECT title, price, condition, image_data FROM zed_masapo_items ORDER BY product_id DESC`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows || []);
    });
});

app.post('/api/dealers/list-item', (req, res) => {
    const { title, price, condition, asset_type, location, year, mileage, seller, image_data, description } = req.body;
    const sellerId = seller || 'GuestDealer';
    db.run(
        `INSERT INTO zed_dealers_items (title, price, condition, seller_id, asset_type, location, year, mileage, seller, image_data, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [title, parseFloat(price), condition, sellerId, asset_type || 'Vehicle', location || 'Lusaka', year ? parseInt(year) : null, mileage ? parseInt(mileage) : null, sellerId, image_data || '', description || ''],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true });
        }
    );
});

app.get('/api/dealers/catalog', (req, res) => {
    db.all(
        `SELECT product_id, title, price, condition, asset_type, location, year, mileage, seller, image_data, description FROM zed_dealers_items ORDER BY product_id DESC`,
        [],
        (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(rows || []);
        }
    );
});

app.delete('/api/dealers/item/:id', (req, res) => {
    db.run(`DELETE FROM zed_dealers_items WHERE product_id = ?`, [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.post('/api/pay/bulk-checkout', (req, res) => {
    const { cartItems } = req.body;
    if (!cartItems || cartItems.length === 0) return res.status(400).json({ error: "Cart empty" });
    let completed = 0;
    cartItems.forEach(item => {
        db.run(`INSERT INTO items_purchased (item_name, source_platform, price) VALUES (?, ?, ?)`, [item.title, item.source, item.price], () => {
            completed++;
            if (completed === cartItems.length) res.json({ success: true });
        });
    });
});

app.get('/api/tracking/:order_id', (req, res) => {
    res.json({ lat: -15.4167, lng: 28.2833, tracking_status: "Package processed." });
});

app.listen(PORT, () => console.log(`\n=============================================================\n   ZedChimudzi Super Engine Live: http://localhost:${PORT}\n=============================================================\n`));
