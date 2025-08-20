const mongoose = require('mongoose');
require('dotenv').config();

async function checkDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB successfully');
    
    // Get all collections
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('Collections in database:');
    collections.forEach(collection => {
      console.log(`- ${collection.name}`);
    });
    
    // Check if the divar collection exists
    const divarCollection = collections.find(c => c.name === process.env.MONGODB_COLLECTION);
    if (divarCollection) {
      // Count documents in the divar collection
      const count = await mongoose.connection.db.collection(process.env.MONGODB_COLLECTION).countDocuments();
      console.log(`Number of documents in ${process.env.MONGODB_COLLECTION} collection: ${count}`);
      
      // Get a sample document
      if (count > 0) {
        const sample = await mongoose.connection.db.collection(process.env.MONGODB_COLLECTION).findOne();
        console.log('Sample document:');
        console.log(JSON.stringify(sample, null, 2));
      }
    } else {
      console.log(`Collection ${process.env.MONGODB_COLLECTION} not found`);
    }
    
    // Close the connection
    await mongoose.connection.close();
    console.log('MongoDB connection closed');
  } catch (error) {
    console.error('Error checking database:', error);
  }
}

checkDatabase(); 