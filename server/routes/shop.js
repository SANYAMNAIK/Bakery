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
const { requireAuth } = require('../middleware/auth');

const productImagePattern = /^data:(image\/[a-z0-9.+-]+);base64,/i;

// Keep embedded images out of the menu response while preserving external image URLs.
router.get('/catalog', async (req, res) => {
    try {
        const db = getAdminDB();
        const products = await db.collection('product').aggregate([{
            $project: {
                Pname: 1,
                Price: 1,
                Categoryid: 1,
                PImage: {
                    $let: {
                        vars: {
                            image: {
                                $cond: [{ $eq: [{ $type: '$PImage' }, 'string'] }, '$PImage', ''],
                            },
                        },
                        in: {
                            $cond: [
                                { $regexMatch: { input: '$$image', regex: productImagePattern } },
                                null,
                                '$$image',
                            ],
                        },
                    },
                },
            },
        }]).toArray();
        for (const product of products) {
            if (product.PImage === null) product.PImage = `/api/user/shop/products/${product._id}/image`;
        }
        res.json(products);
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
        const db = getAdminDB();
        const data = await db.collection('product').find({}).toArray();
        res.json(data);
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
        const db = getAdminDB();
        const data = await db.collection('product').find({ Categoryid: cid }).toArray();
        res.json(data);
    } catch (err) {
        console.error('Shop filter error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// POST /api/shop/cart/add — requires auth
router.post('/cart/add', requireAuth, async (req, res) => {
    try {
        const { _id, username } = req.body;
        const cartUsername = username || req.user.username;
        if (!_id || !cartUsername) {
            return res.status(400).json({ msg: 'Product and user are required' });
        }
        const db = getCustomerDB();
        await db.collection('cart').updateOne(
            { ProductId: _id, Username: cartUsername },
            { $setOnInsert: { ProductId: _id, Username: cartUsername } },
            { upsert: true }
        );
        res.json({ msg: 'Updated Successfully' });
    } catch (err) {
        console.error('Cart add error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// POST /api/shop/cart/list — requires auth
router.post('/cart/list', requireAuth, async (req, res) => {
    try {
        const { username } = req.body;
        const cartUsername = username || req.user.username;
        const db = getCustomerDB();
        const data = await db.collection('cart').find({ Username: cartUsername }).toArray();
        res.json(data);
    } catch (err) {
        console.error('Cart list error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// POST /api/shop/cart/remove — requires auth
router.post('/cart/remove', requireAuth, async (req, res) => {
    try {
        const { productid, username } = req.body;
        const cartUsername = username || req.user.username;
        const db = getCustomerDB();
        await db.collection('cart').deleteOne({ ProductId: productid, Username: cartUsername });
        res.json({ msg: 'Deleted Successfully...' });
    } catch (err) {
        console.error('Cart remove error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

module.exports = router;
