/**
 * MongoDB Connection Pool
 * Single shared MongoClient instance reused across all requests.
 */
const { MongoClient } = require('mongodb');
if ((process.env.VERCEL || process.env.NODE_ENV === 'production') && !process.env.MONGO_URL?.trim()) {
    throw new Error('MONGO_URL must be set in production');
}

const MONGO_URL = process.env.MONGO_URL || 'mongodb://localhost:27017';

let client;
let connection;

async function connectDB() {
    if (!connection) {
        const pendingClient = new MongoClient(MONGO_URL, { serverSelectionTimeoutMS: 10000 });
        connection = pendingClient.connect().then(() => {
            client = pendingClient;
            console.log('✅ Connected to MongoDB');
            return client;
        }).catch(async error => {
            try {
                await pendingClient.close();
            } finally {
                connection = undefined;
            }
            throw error;
        });
    }
    return connection;
}

function getDB(dbName) {
    if (!client) {
        throw new Error('Database not connected. Call connectDB() first.');
    }
    return client.db(dbName);
}

function getAdminDB() {
    return getDB('Bakery_Admin');
}

function getCustomerDB() {
    return getDB('Bakery_User');
}

async function closeDB() {
    if (client) {
        await client.close();
        client = null;
        connection = undefined;
    }
}

module.exports = { connectDB, getDB, getAdminDB, getCustomerDB, closeDB };
