/**
 * User Order Routes (require auth)
 * POST /api/user/orders/place
 * POST /api/user/orders/list
 * POST /api/user/orders/detail
 */
const express = require('express');
const router = express.Router();
const { ObjectId } = require('mongodb');
const { connectDB, getAdminDB, getCustomerDB } = require('../db');

// POST /api/user/orders/place
router.post('/place', async (req, res) => {
    const username = req.user.username;
    const items = req.body.ProductsOrdered;
    if (!Array.isArray(items) || items.length === 0 || items.length > 100 || items.some(item =>
        typeof item?.ProductId !== 'string' || !ObjectId.isValid(item.ProductId)
        || !Number.isSafeInteger(Number(item.Quantity)) || Number(item.Quantity) <= 0
    )) {
        return res.status(400).json({ msg: 'Provide valid products and quantities.' });
    }
    const productIds = items.map(item => item.ProductId.toLowerCase());
    if (new Set(productIds).size !== items.length) {
        return res.status(400).json({ msg: 'Each product can only appear once.' });
    }

    try {
        const currentDate = new Date();
        const formattedDate = `${currentDate.getDate()}-${currentDate.getMonth() + 1}-${currentDate.getFullYear()}-${currentDate.getHours()}-${currentDate.getMinutes()}`;
        const formattedDate1 = `${currentDate.getDate()}-${currentDate.getMonth() + 1}-${currentDate.getFullYear()}`;
        const customerDB = getCustomerDB();
        const adminDB = getAdminDB();
        const client = await connectDB();
        await client.withSession(session => session.withTransaction(async () => {
            const userData = await customerDB.collection('customer').findOne(
                { Username: username }, { session, projection: { Password: 0 } }
            );
            if (!userData) throw Object.assign(new Error('Customer not found.'), { status: 404 });

            const cart = customerDB.collection('cart');
            const cartItems = await cart.distinct('ProductId',
                { Username: username, ProductId: { $in: productIds } }, { session }
            );
            if (cartItems.length !== productIds.length) {
                throw Object.assign(new Error('Your cart changed. Refresh it and try again.'), { status: 409 });
            }

            const ProductsOrdered = [];
            for (const item of items) {
                const Quantity = Number(item.Quantity);
                const product = await adminDB.collection('product').findOneAndUpdate(
                    { _id: new ObjectId(item.ProductId), Quantity: { $gte: Quantity } },
                    { $inc: { Quantity: -Quantity } },
                    { session, projection: { Pname: 1, Price: 1 } }
                );
                const UnitPrice = Number(product?.Price);
                if (!product || !Number.isFinite(UnitPrice) || UnitPrice < 0) {
                    throw Object.assign(new Error('An item is unavailable in the requested quantity.'), { status: 409 });
                }
                ProductsOrdered.push({
                    ProductId: product._id.toHexString(), Name: product.Pname, UnitPrice,
                    Quantity, Index: ProductsOrdered.length,
                });
            }
            const Overalltotal = ProductsOrdered.reduce((sum, item) => sum + Math.round(item.UnitPrice * 100) * item.Quantity, 0) / 100;
            const orderResult = await adminDB.collection('orders').insertOne({
                Username: username, Email: userData.Email, Contact: userData.Phone,
                Address: userData.Address, Name: userData.Fullname, Date: formattedDate,
                DeliveryStatus: 'Order-Placed', Overalltotal, ProductsOrdered,
            }, { session });
            await adminDB.collection('bill').insertOne({
                OrderId: orderResult.insertedId, Address: userData.Address, Name: userData.Fullname,
                Date: formattedDate1, Overalltotal, ProductsOrdered,
            }, { session });
            await cart.deleteMany({ Username: username, ProductId: { $in: productIds } }, { session });
        }));

        res.json({ msg: 'Updated Successfully' });
    } catch (err) {
        if (err.status === 404 || err.status === 409) return res.status(err.status).json({ msg: err.message });
        console.error('Place order error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// POST /api/user/orders/list
router.post('/list', async (req, res) => {
    try {
        const db = getAdminDB();
        const data = await db.collection('orders').find({ Username: req.user.username }).toArray();
        res.json(data);
    } catch (err) {
        console.error('User orders list error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// POST /api/user/orders/detail
router.post('/detail', async (req, res) => {
    try {
        const { orderId } = req.body;
        if (typeof orderId !== 'string' || !ObjectId.isValid(orderId)) {
            return res.status(400).json({ msg: 'Invalid order ID' });
        }
        const db = getAdminDB();
        const data = await db.collection('orders').findOne({ _id: new ObjectId(orderId), Username: req.user.username });
        if (!data) return res.status(404).json({ msg: 'Order not found' });
        res.json(data);
    } catch (err) {
        console.error('User order detail error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

module.exports = router;
