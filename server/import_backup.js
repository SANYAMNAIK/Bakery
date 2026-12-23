const { readFileSync } = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');
const { BSON, MongoClient } = require('mongodb');

const backupDir = path.resolve(__dirname, '../../Mongo-DB Backup');
const collections = [
    ['admin1/admin1.productcategory.json', 'Bakery_Admin', 'productcategory'],
    ['admin1/admin1.product.json', 'Bakery_Admin', 'product'],
    ['admin1/admin1.User.json', 'Bakery_Admin', 'User'],
    ['admin1/admin1.orders.json', 'Bakery_Admin', 'orders'],
    ['admin1/admin1.bill.json', 'Bakery_Admin', 'bill'],
    ['customer/customer.user.json', 'Bakery_User', 'customer'],
    ['customer/customer.cart.json', 'Bakery_User', 'cart'],
];

let stage = 'reading backups';

async function main() {
    const backups = collections.map(([file, database, collection]) => {
        stage = 'validating ' + file;
        const json = readFileSync(path.join(backupDir, file), 'utf8').replace(/^\uFEFF/, '');
        const documents = BSON.EJSON.parse(json, { relaxed: false });
        if (!Array.isArray(documents)) throw new Error('Expected an array');

        const ids = new Set();
        for (const doc of documents) {
            if (!doc?._id || BSON.calculateObjectSize(doc) > 16 * 1024 * 1024) {
                throw new Error('Missing ID or BSON document exceeds 16 MiB');
            }
            const id = BSON.EJSON.stringify(doc._id, { relaxed: false });
            if (ids.has(id)) throw new Error('Duplicate ID in backup');
            ids.add(id);
        }
        console.log(database + '.' + collection + ' has ' + documents.length + ' backup records');
        return { database, collection, documents };
    });

    if (process.argv[2] === '--check') return;

    stage = 'reading Atlas connection settings';
    const { MONGO_URL } = dotenv.parse(readFileSync(path.join(__dirname, '.env')));
    const hosts = MONGO_URL?.match(/^mongodb(?:\+srv)?:\/\/(?:[^/@]*@)?([^/?]+)/)?.[1];
    if (!hosts?.split(',').every(host => /\.mongodb\.net(?::\d+)?$/i.test(host))) {
        throw new Error('Set MONGO_URL to your Atlas connection string in Bakery/server/.env');
    }

    stage = 'connecting to Atlas';
    const client = new MongoClient(MONGO_URL, { serverSelectionTimeoutMS: 10000 });
    try {
        await client.connect();
        await client.db('admin').command({ ping: 1 });

        for (const { database, collection, documents } of backups) {
            stage = 'importing ' + database + '.' + collection;
            const db = client.db(database);
            const target = db.collection(collection);
            let inserted = 0;
            let verified = 0;

            if (documents.length) {
                const result = await target.bulkWrite(documents.map(({ _id, ...fields }) => ({
                    updateOne: {
                        filter: { _id },
                        update: { $setOnInsert: fields },
                        upsert: true,
                    },
                })), { ordered: false });
                inserted = result.upsertedCount;
                verified = await target.countDocuments({ _id: { $in: documents.map(doc => doc._id) } });
            } else {
                const exists = await db.listCollections({ name: collection }, { nameOnly: true }).hasNext();
                if (!exists) {
                    try {
                        await db.createCollection(collection);
                    } catch (error) {
                        if (error.code !== 48) throw error;
                    }
                }
            }

            if (verified !== documents.length) throw new Error('Backup ID verification failed');
            console.log(database + '.' + collection + ' verified ' + verified + ', inserted ' + inserted);
        }
    } finally {
        await client.close();
    }
}

main().catch(error => {
    const code = error.code ?? error.cause?.code
        ?? [...(error.reason?.servers?.values() ?? [])][0]?.error?.cause?.code;
    console.error(stage + ' failed (' + error.name + (code ? ', ' + code : '') + ')');
    process.exitCode = 1;
});
