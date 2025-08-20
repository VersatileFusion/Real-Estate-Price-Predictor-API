require('dotenv').config();
const { MongoClient } = require('mongodb');

async function checkCollectionCount() {
    const uri = process.env.MONGODB_URI;
    const collectionName = process.env.MONGODB_COLLECTION;

    if (!uri || !collectionName) {
        console.error('Error: MONGODB_URI or MONGODB_COLLECTION environment variables are not set');
        process.exit(1);
    }

    const client = new MongoClient(uri);

    try {
        await client.connect();
        console.log('Successfully connected to MongoDB');

        const db = client.db();
        const collection = db.collection(collectionName);
        
        const count = await collection.countDocuments();
        console.log(`Number of documents in ${collectionName} collection: ${count}`);
    } catch (error) {
        console.error('Error:', error.message);
    } finally {
        await client.close();
    }
}

checkCollectionCount(); 