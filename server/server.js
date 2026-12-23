require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./db');

// Import routes
const adminAuthRoutes = require('./routes/adminAuth');
const adminProfileRoutes = require('./routes/adminProfile');
const productRoutes = require('./routes/products');
const categoryRoutes = require('./routes/categories');
const customerRoutes = require('./routes/customers');
const orderRoutes = require('./routes/orders');
const dashboardRoutes = require('./routes/dashboard');

const userAuthRoutes = require('./routes/userAuth');
const userProfileRoutes = require('./routes/userProfile');
const shopRoutes = require('./routes/shop');
const userOrdersRoutes = require('./routes/userOrders');

const { requireAuth, requireRole } = require('./middleware/auth');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 5000;
const adminOnly = [requireAuth, requireRole('admin')];
const customerOnly = [requireAuth, requireRole('user')];
const origins = (process.env.CORS_ORIGINS || '').split(',').map(origin => origin.trim()).filter(Boolean);
if (!process.env.VERCEL && process.env.NODE_ENV !== 'production') {
    origins.push('http://localhost:2000', 'http://localhost:3000');
}

// Middleware
app.use(morgan('dev'));
app.use(cors({
    origin: origins,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/api', async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        const errors = [...(error.reason?.servers?.values() ?? [])].map(server => server.error);
        const codes = new Set([error, ...errors].flatMap(item => [item?.code, item?.cause?.code])
            .filter(code => typeof code === 'number' || (typeof code === 'string' && /^[A-Z_]+$/.test(code))));
        console.error('Database connection failed:', error.name, 'codes:', [...codes].join(',') || 'none');
        res.status(503).json({ msg: 'Database temporarily unavailable' });
    }
});

// --- Admin API Routes ---
app.use('/api/admin', adminAuthRoutes);
app.use('/api/admin/profile', adminOnly, adminProfileRoutes);
app.use('/api/admin/products', adminOnly, productRoutes);
app.use('/api/admin/categories', adminOnly, categoryRoutes);
app.use('/api/admin/customers', adminOnly, customerRoutes);
app.use('/api/admin/orders', adminOnly, orderRoutes);
app.use('/api/admin/dashboard', adminOnly, dashboardRoutes);

// --- User API Routes ---
app.use('/api/user', userAuthRoutes);
app.use('/api/user/profile', customerOnly, userProfileRoutes);
app.use('/api/user/shop', shopRoutes); // Shop has its own internal auth for cart
app.use('/api/user/orders', customerOnly, userOrdersRoutes);

module.exports = app;

if (require.main === module && !process.env.VERCEL) {
    connectDB().then(() => {
        app.listen(PORT, () => {
            console.log(`Bakery API running on port ${PORT}`);
        });
    }).catch(error => {
        console.error('Failed to start server:', error.name);
        process.exitCode = 1;
    });
}
