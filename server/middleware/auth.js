/**
 * JWT Authentication Middleware
 */
const jwt = require('jsonwebtoken');
if ((process.env.VERCEL || process.env.NODE_ENV === 'production') && !process.env.JWT_SECRET?.trim()) {
    throw new Error('JWT_SECRET must be set in production');
}
const SECRET_KEY = process.env.JWT_SECRET || 'bakery_secret_fallback';

/**
 * Middleware that verifies JWT token from Authorization header.
 * Attaches decoded user info to req.user.
 */
function requireAuth(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = /^Bearer ([^\s]+)$/i.exec(authHeader || '')?.[1];

    if (!token) {
        return res.status(401).json({ msg: 'Unauthorized — no token provided' });
    }

    try {
        const decoded = jwt.verify(token, SECRET_KEY, { algorithms: ['HS256'] });
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(403).json({ msg: 'Forbidden — invalid or expired token' });
    }
}

function requireRole(role) {
    return (req, res, next) => {
        if (req.user?.role !== role) return res.status(403).json({ msg: 'Forbidden' });
        next();
    };
}

/**
 * Generate a JWT token for a user.
 */
function generateToken(payload, expiresIn = '24h') {
    return jwt.sign(payload, SECRET_KEY, { expiresIn });
}

module.exports = { requireAuth, requireRole, generateToken, SECRET_KEY };
