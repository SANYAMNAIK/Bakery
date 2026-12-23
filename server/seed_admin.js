require('dotenv').config();
const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');

const MONGO_URL = process.env.MONGO_URL || "mongodb://localhost:27017";

async function run() {
    const username = process.env.ADMIN_SEED_USERNAME?.trim() || 'admin';
    const password = process.env.ADMIN_SEED_PASSWORD;
    if (!password || password.length < 12 || Buffer.byteLength(password) > 72) {
        console.error('Set ADMIN_SEED_PASSWORD to a password between 12 characters and 72 bytes.');
        process.exitCode = 1;
        return;
    }
    const client = new MongoClient(MONGO_URL);
    try {
        await client.connect();
        const db = client.db("Bakery_Admin");

        // Check if exists
        const exists = await db.collection("User").findOne({ Username: username }, { projection: { _id: 1 } });
        if (exists) {
            console.log("Admin user already exists.");
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const adminUser = {
            Username: username,
            Password: hashedPassword,
            Email: "admin@example.com",
            Fullname: "System Admin",
            Role: "Admin"
        };

        await db.collection("User").insertOne(adminUser);
        console.log('Admin user created.');
    } catch (e) {
        console.error('Admin seed failed:', e.name);
        process.exitCode = 1;
    } finally {
        await client.close();
    }
}
run();
