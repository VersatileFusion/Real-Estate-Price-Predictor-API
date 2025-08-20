require('dotenv').config();
const mongoose = require('mongoose');

// Get connection details from environment variables
const uri = process.env.MONGODB_URI;
const collectionName = process.env.MONGODB_COLLECTION;

if (!uri) {
  console.error('Error: MONGODB_URI is not defined in .env file');
  process.exit(1);
}

if (!collectionName) {
  console.error('Error: MONGODB_COLLECTION is not defined in .env file');
  process.exit(1);
}

async function checkDatabase() {
  try {
    console.log('Connecting to MongoDB Atlas...');
    await mongoose.connect(uri);
    console.log('Connected to MongoDB Atlas successfully!');

    // Get the collection
    const db = mongoose.connection.db;
    const collection = db.collection(collectionName);
    
    // Count documents
    const count = await collection.countDocuments();
    console.log(`\nTotal documents in ${collectionName} collection: ${count.toLocaleString()}`);

    // Get the most recent 5 documents to verify content
    console.log('\nMost recent 5 documents:');
    const recentDocs = await collection.find().sort({ _id: -1 }).limit(5).toArray();
    recentDocs.forEach((doc, index) => {
      console.log(`\nDocument ${index + 1}:`);
      console.log('  _id:', doc._id);
      console.log('  Title:', doc.title || 'N/A');
      console.log('  Type:', doc.cat3_slug || doc.property_type || 'N/A');
      console.log('  City:', doc.city_slug || 'N/A');
      console.log('  Size:', doc.building_size || 'N/A');
    });

    // Check for any documents by category
    const categories = await collection.distinct('cat3_slug');
    console.log('\nProperty categories found:');
    console.log(categories);

    // Count documents by category
    console.log('\nCount by category:');
    for (const category of categories) {
      if (category) {
        const categoryCount = await collection.countDocuments({ cat3_slug: category });
        console.log(`  ${category}: ${categoryCount.toLocaleString()}`);
      }
    }

  } catch (error) {
    console.error('Error connecting to database:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\nDatabase connection closed');
  }
}

checkDatabase(); 