const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const JSONStream = require('JSONStream');
require('dotenv').config();

async function importData() {
  try {
    // Connect to MongoDB Atlas
    await mongoose.connect(process.env.MONGODB_URI, {
      retryWrites: true,
      w: 'majority'
    });
    console.log('Connected to MongoDB Atlas');

    // Define Property Schema
    const propertySchema = new mongoose.Schema({}, { strict: false });
    const Property = mongoose.model('Property', propertySchema, process.env.MONGODB_COLLECTION || 'divar');

    // Create read stream for the input file
    const inputPath = path.join(__dirname, '../../exported-data.json');
    const fileStream = fs.createReadStream(inputPath, { encoding: 'utf-8' });
    const jsonStream = JSONStream.parse('*'); // Parse all items in the array

    let batch = [];
    const batchSize = 1000;
    let imported = 0;

    // Process the file in chunks
    fileStream.pipe(jsonStream);

    console.log('Starting import process...');

    return new Promise((resolve, reject) => {
      jsonStream.on('data', async (property) => {
        try {
          batch.push(property);
          
          if (batch.length >= batchSize) {
            // Pause the stream while we process the batch
            jsonStream.pause();
            
            try {
              await Property.insertMany(batch, { ordered: false });
              imported += batch.length;
              console.log(`Imported ${imported} properties...`);
              
              // Clear the batch
              batch = [];
              
              // Resume the stream
              jsonStream.resume();
            } catch (error) {
              console.error('Error importing batch:', error);
              jsonStream.resume();
            }
          }
        } catch (error) {
          console.error('Error processing property:', error);
        }
      });

      jsonStream.on('end', async () => {
        try {
          // Import any remaining items in the last batch
          if (batch.length > 0) {
            await Property.insertMany(batch, { ordered: false });
            imported += batch.length;
            console.log(`Imported final ${batch.length} properties...`);
          }
          
          console.log(`\nImport completed! Total ${imported} properties imported to MongoDB Atlas`);
          
          if (mongoose.connection.readyState === 1) {
            await mongoose.connection.close();
            console.log('MongoDB Atlas connection closed');
          }
          
          resolve();
        } catch (error) {
          reject(error);
        }
      });

      jsonStream.on('error', (error) => {
        console.error('Error parsing JSON:', error);
        reject(error);
      });

      fileStream.on('error', (error) => {
        console.error('Error reading file:', error);
        reject(error);
      });
    });
    
  } catch (error) {
    console.error('Error in import process:', error);
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
      console.log('MongoDB Atlas connection closed');
    }
  }
}

importData(); 