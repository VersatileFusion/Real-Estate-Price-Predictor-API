require('dotenv').config();
const mongoose = require('mongoose');

// Get connection details from environment variables
const uri = process.env.MONGODB_URI;
const collectionName = process.env.MONGODB_COLLECTION;

async function checkDatabaseStatus() {
  try {
    console.log('Connecting to MongoDB Atlas...');
    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB Atlas successfully!\n');

    // Get the collection
    const db = mongoose.connection.db;
    const collection = db.collection(collectionName);
    
    // Count documents
    const count = await collection.countDocuments();
    console.log(`📊 Total documents in '${collectionName}' collection: ${count.toLocaleString()}\n`);

    // Count by property type
    console.log('📋 Document counts by property type:');
    const categoryStats = await collection.aggregate([
      { $group: { _id: "$cat3_slug", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]).toArray();
    
    categoryStats.forEach(stat => {
      if (stat._id) {
        console.log(`   • ${stat._id}: ${stat.count.toLocaleString()}`);
      }
    });

    // Count by city
    console.log('\n🏙️ Top 5 cities by document count:');
    const cityStats = await collection.aggregate([
      { $group: { _id: "$city_slug", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]).toArray();
    
    cityStats.forEach(stat => {
      if (stat._id) {
        console.log(`   • ${stat._id}: ${stat.count.toLocaleString()}`);
      }
    });

    // Check if import is complete or ongoing
    console.log('\n🔍 Import status assessment:');
    if (count < 10000) {
      console.log('   ⚠️ The document count is low. Import may not be complete.');
    } else if (count > 180000) {
      console.log('   ✅ The collection has a substantial number of documents.');
      console.log('   ✅ Import appears to be complete based on document count.');
    } else {
      console.log('   ⚠️ The import may be partially complete.');
    }

  } catch (error) {
    console.error('❌ Error connecting to database:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('\nDatabase connection closed');
  }
}

checkDatabaseStatus(); 