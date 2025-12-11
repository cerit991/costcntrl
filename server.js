const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const ROOT_DIR = __dirname;
const PRODUCTS_FILE = path.join(ROOT_DIR, 'urunler.txt');
const MENUS_FILE = path.join(ROOT_DIR, 'menu.txt');

let products = [];
let menus = [];

app.use(express.json());
app.use(express.static(ROOT_DIR));

function generateId() {
    return Date.now() + Math.floor(Math.random() * 1000);
}

function calculateCost(item) {
    if (!item || typeof item.price !== 'number' || typeof item.quantity !== 'number') {
        return 0;
    }

    if (item.unit === 'kg' || item.unit === 'lt') {
        return (item.price / 1000) * item.quantity;
    }

    return item.price * item.quantity;
}

async function readArray(filePath) {
    try {
        const raw = await fs.readFile(filePath, 'utf8');
        if (!raw.trim()) {
            return [];
        }
        return JSON.parse(raw);
    } catch (error) {
        if (error.code === 'ENOENT') {
            return [];
        }
        console.error(`File read failed for ${filePath}:`, error);
        return [];
    }
}

async function writeArray(filePath, data) {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
}

app.get('/api/products', (req, res) => {
    res.json(products);
});

app.post('/api/products', async (req, res) => {
    const { name, price, unit } = req.body || {};
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const numericPrice = typeof price === 'number' ? price : Number(price);
    const trimmedUnit = typeof unit === 'string' ? unit.trim() : '';

    if (!trimmedName || !trimmedUnit || Number.isNaN(numericPrice) || numericPrice <= 0) {
        return res.status(400).send('Product data is invalid.');
    }

    const newProduct = {
        id: generateId(),
        name: trimmedName,
        price: Number(numericPrice.toFixed(2)),
        unit: trimmedUnit
    };

    const nextProducts = [...products, newProduct];

    try {
        await writeArray(PRODUCTS_FILE, nextProducts);
        products = nextProducts;
        return res.status(201).json(newProduct);
    } catch (error) {
        console.error('Product write failed:', error);
        return res.status(500).send('Product could not be saved.');
    }
});

app.delete('/api/products/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
        return res.status(400).send('Product id is invalid.');
    }

    if (!products.some(product => product.id === id)) {
        return res.status(404).send('Product not found.');
    }

    const nextProducts = products.filter(product => product.id !== id);

    try {
        await writeArray(PRODUCTS_FILE, nextProducts);
        products = nextProducts;
        return res.status(204).send();
    } catch (error) {
        console.error('Product delete failed:', error);
        return res.status(500).send('Product could not be deleted.');
    }
});

app.get('/api/menus', (req, res) => {
    res.json(menus);
});

app.post('/api/menus', async (req, res) => {
    const { name, items } = req.body || {};
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const rawItems = Array.isArray(items) ? items : [];

    const sanitizedItems = rawItems
        .map(item => {
            const numericPrice = typeof item.price === 'number' ? item.price : Number(item.price);
            const numericQuantity = typeof item.quantity === 'number' ? item.quantity : Number(item.quantity);
            const trimmedUnit = typeof item.unit === 'string' ? item.unit.trim() : '';
            const trimmedItemName = typeof item.name === 'string' ? item.name.trim() : '';

            return {
                productId: item.productId,
                name: trimmedItemName,
                price: Number.isNaN(numericPrice) ? undefined : numericPrice,
                unit: trimmedUnit,
                quantity: Number.isNaN(numericQuantity) ? undefined : numericQuantity
            };
        })
        .filter(item => item.name && item.unit && typeof item.price === 'number' && item.price > 0 && typeof item.quantity === 'number' && item.quantity > 0);

    if (!trimmedName || sanitizedItems.length === 0) {
        return res.status(400).send('Menu data is invalid.');
    }

    const totalCost = sanitizedItems.reduce((acc, item) => acc + calculateCost(item), 0);

    const newMenu = {
        id: generateId(),
        name: trimmedName,
        items: sanitizedItems,
        totalCost: Number(totalCost.toFixed(2)),
        createdAt: new Date().toLocaleString('tr-TR'),
        timestamp: Date.now()
    };

    const nextMenus = [...menus, newMenu];

    try {
        await writeArray(MENUS_FILE, nextMenus);
        menus = nextMenus;
        return res.status(201).json(newMenu);
    } catch (error) {
        console.error('Menu write failed:', error);
        return res.status(500).send('Menu could not be saved.');
    }
});

app.delete('/api/menus/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
        return res.status(400).send('Menu id is invalid.');
    }

    if (!menus.some(menu => menu.id === id)) {
        return res.status(404).send('Menu not found.');
    }

    const nextMenus = menus.filter(menu => menu.id !== id);

    try {
        await writeArray(MENUS_FILE, nextMenus);
        menus = nextMenus;
        return res.status(204).send();
    } catch (error) {
        console.error('Menu delete failed:', error);
        return res.status(500).send('Menu could not be deleted.');
    }
});

app.get('/', (req, res) => {
    res.sendFile(path.join(ROOT_DIR, 'cost.html'));
});

async function start() {
    products = await readArray(PRODUCTS_FILE);
    menus = await readArray(MENUS_FILE);

    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}

start().catch(error => {
    console.error('Server startup failed:', error);
    process.exit(1);
});
