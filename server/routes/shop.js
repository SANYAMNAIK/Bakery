/**
 * Shop Routes (user-facing — cart/products/categories)
 * GET  /api/shop/catalog
 * GET  /api/shop/products/:id/image
 * POST /api/shop/products
 * POST /api/shop/categories
 * POST /api/shop/filter
 * POST /api/shop/cart/add       (auth)
 * POST /api/shop/cart/list      (auth)
 * POST /api/shop/cart/remove    (auth)
 */
const express = require('express');
const router = express.Router();
const { ObjectId } = require('mongodb');
const { getAdminDB, getCustomerDB } = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { findProducts, productImagePattern } = require('../productCatalog');
const customerOnly = [requireAuth, requireRole('user')];

// Keep embedded images out of the menu response while preserving external image URLs.
router.get('/catalog', async (req, res) => {
    try {
        res.json(await findProducts());
    } catch (err) {
        console.error('Shop catalog error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

router.get('/products/:id/image', async (req, res) => {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) return res.sendStatus(404);

    try {
        const db = getAdminDB();
        const product = await db.collection('product').findOne(
            { _id: new ObjectId(id) },
            { projection: { PImage: 1 } },
        );
        const image = product?.PImage;
        const prefix = typeof image === 'string' && productImagePattern.exec(image);
        if (!prefix) return res.sendStatus(404);

        const bytes = Buffer.from(image.slice(prefix[0].length), 'base64');
        if (bytes.length === 0) return res.sendStatus(404);
        res.set({
            'Cache-Control': 'public, max-age=300',
            'Content-Security-Policy': "sandbox; default-src 'none'",
            'X-Content-Type-Options': 'nosniff',
        });
        res.type(prefix[1]).send(bytes);
    } catch (err) {
        console.error('Shop product image error:', err);
        res.sendStatus(500);
    }
});

// POST /api/shop/products — public, list all products
router.post('/products', async (req, res) => {
    try {
        res.json(await findProducts({}, { includeDetails: true }));
    } catch (err) {
        console.error('Shop products error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// POST /api/shop/categories — public, list all categories
router.post('/categories', async (req, res) => {
    try {
        const db = getAdminDB();
        const data = await db.collection('productcategory').find({}).toArray();
        res.json(data);
    } catch (err) {
        console.error('Shop categories error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// POST /api/shop/filter — public, filter products by category
router.post('/filter', async (req, res) => {
    try {
        const { cid } = req.body;
        res.json(await findProducts({ Categoryid: cid }, { includeDetails: true }));
    } catch (err) {
        console.error('Shop filter error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// POST /api/shop/cart/add — requires auth
router.post('/cart/add', customerOnly, async (req, res) => {
    try {
        const { _id } = req.body;
        const cartUsername = req.user.username;
        if (typeof _id !== 'string' || !ObjectId.isValid(_id)) {
            return res.status(400).json({ msg: 'Product and user are required' });
        }
        const db = getCustomerDB();
        await db.collection('cart').updateOne(
            { ProductId: _id.toLowerCase(), Username: cartUsername },
            { $setOnInsert: { ProductId: _id.toLowerCase(), Username: cartUsername } },
            { upsert: true }
        );
        res.json({ msg: 'Updated Successfully' });
    } catch (err) {
        console.error('Cart add error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// POST /api/shop/cart/list — requires auth
router.post('/cart/list', customerOnly, async (req, res) => {
    try {
        const cartUsername = req.user.username;
        const db = getCustomerDB();
        const data = await db.collection('cart').find({ Username: cartUsername }).toArray();
        res.json(data);
    } catch (err) {
        console.error('Cart list error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// POST /api/shop/cart/remove — requires auth
router.post('/cart/remove', customerOnly, async (req, res) => {
    try {
        const { productid } = req.body;
        const cartUsername = req.user.username;
        if (typeof productid !== 'string' || !ObjectId.isValid(productid)) {
            return res.status(400).json({ msg: 'Invalid product ID' });
        }
        const db = getCustomerDB();
        await db.collection('cart').deleteOne({ ProductId: productid, Username: cartUsername });
        res.json({ msg: 'Deleted Successfully...' });
    } catch (err) {
        console.error('Cart remove error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

module.exports = router;
