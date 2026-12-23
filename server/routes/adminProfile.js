/**
 * Admin Profile Routes (all require auth)
 * POST /api/admin/profile/dp-change
 * POST /api/admin/profile/data-change
 * POST /api/admin/profile/social-change
 */
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { ObjectId } = require('mongodb');
const { getAdminDB } = require('../db');
const publicProfile = { projection: { Password: 0 } };

// POST /api/admin/profile/dp-change
router.post('/dp-change', async (req, res) => {
    try {
        const { image } = req.body;
        if (!image) {
            return res.status(400).json({ msg: 'Image is required' });
        }

        const db = getAdminDB();
        const target = { _id: new ObjectId(req.user.id) };
        const result = await db.collection('User').updateOne(
            target,
            { $set: { Image: image } }
        );

        if (!result.matchedCount) {
            return res.status(404).json({ msg: 'Admin profile not found' });
        }

        const updated = await db.collection('User').findOne(target, publicProfile);
        res.json({ msg: 'Updated Successfully', data: updated });
    } catch (err) {
        console.error('Admin DP change error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// POST /api/admin/profile/data-change
router.post('/data-change', async (req, res) => {
    try {
        const { username, phone, name, email, address } = req.body;
        if (typeof username !== 'string' || !username.trim() || !email) {
            return res.status(400).json({ msg: 'Username and email are required' });
        }

        const db = getAdminDB();
        const target = { _id: new ObjectId(req.user.id) };
        const existing = await db.collection('User').findOne(target, publicProfile);
        if (!existing) {
            return res.status(404).json({ msg: 'Admin profile not found' });
        }

        const displayName = String(name || existing.Name || existing.Fullname || username).trim();
        await db.collection('User').updateOne(
            target,
            {
                $set: {
                    Username: username,
                    Phoneno: phone || '',
                    Email: email,
                    Address: address || '',
                    Name: displayName,
                    Fullname: displayName
                }
            }
        );
        const updated = await db.collection('User').findOne(target, publicProfile);
        res.json({ msg: 'Updated Successfully', data: updated });
    } catch (err) {
        console.error('Admin data change error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// POST /api/admin/profile/social-change
router.post('/social-change', async (req, res) => {
    try {
        const { insta, git } = req.body;

        const db = getAdminDB();
        const target = { _id: new ObjectId(req.user.id) };
        await db.collection('User').updateOne(
            target,
            { $set: { Instalink: insta || '', Githublink: git || '' } }
        );
        const updated = await db.collection('User').findOne(target, publicProfile);
        res.json({ msg: 'Updated Successfully', data: updated });
    } catch (err) {
        console.error('Admin social change error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// POST /api/admin/profile/pass-reset
router.post('/pass-reset', async (req, res) => {
    try {
        const { newrp, old } = req.body;
        if (typeof old !== 'string' || !old || typeof newrp !== 'string' || newrp.length < 6 || Buffer.byteLength(newrp) > 72) {
            return res.status(400).json({ msg: 'All password fields are required' });
        }

        const db = getAdminDB();
        const target = { _id: new ObjectId(req.user.id) };
        const user = await db.collection('User').findOne(target);
        if (!user) {
            return res.json({ msg: 'User not found...' });
        }

        const isMatch = await bcrypt.compare(old, user.Password);
        if (!isMatch) {
            return res.json({ msg: 'Unmatch Old Password...' });
        }

        const hashedPassword = await bcrypt.hash(newrp, 10);
        await db.collection('User').updateOne({ ...target, Password: user.Password }, { $set: { Password: hashedPassword } });
        res.json({ msg: 'Updated Successfully' });
    } catch (err) {
        console.error('Admin pass reset error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

module.exports = router;
