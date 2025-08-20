const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function exportData() {
  try {
    // Connect to local MongoDB
    await mongoose.connect('mongodb://localhost:27017/chandtoman');
    console.log('Connected to local MongoDB');

    // Define Property Schema
    const propertySchema = new mongoose.Schema({}, { strict: false });
    const Property = mongoose.model('Property', propertySchema, 'divar');

    // Create write stream for the output file
    const outputPath = path.join(__dirname, '../../exported-data.json');
    const writeStream = fs.createWriteStream(outputPath);

    // Write the opening bracket for the JSON array
    writeStream.write('[\n');

    // Use pagination to fetch documents in chunks
    const batchSize = 1000;
    let skip = 0;
    let totalExported = 0;
    let isFirstDocument = true;

    while (true) {
      const properties = await Property.find({})
        .skip(skip)
        .limit(batchSize)
        .lean();  // Use lean() to get plain JavaScript objects

      if (properties.length === 0) break;

      // Write documents to file
      for (const property of properties) {
        if (!isFirstDocument) {
          writeStream.write(',\n');
        }
        writeStream.write(JSON.stringify(property));
        isFirstDocument = false;
      }

      totalExported += properties.length;
      console.log(`Exported ${totalExported} properties...`);
      
      if (properties.length < batchSize) break;
      skip += batchSize;
    }

    // Write the closing bracket
    writeStream.write('\n]');
    writeStream.end();

    console.log(`\nExport completed! Total ${totalExported} properties exported to ${outputPath}`);
    
  } catch (error) {
    console.error('Error exporting data:', error);
  } finally {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
      console.log('MongoDB connection closed');
    }
  }
}

exportData(); 