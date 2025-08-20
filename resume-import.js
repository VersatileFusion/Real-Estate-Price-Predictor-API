require('dotenv').config();
const fs = require('fs');
const { Transform } = require('stream');
const mongoose = require('mongoose');
const JSONStream = require('JSONStream');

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

// Configuration
const BATCH_SIZE = 1000; // Number of documents to insert at once
const jsonFilePath = 'exported-data.json';

// Keep track of progress
let processedCount = 0;
let batchCount = 0;
let importedCount = 0;
let startTime = Date.now();
let lastLogTime = Date.now();

async function resumeImport() {
  try {
    console.log('Connecting to MongoDB Atlas...');
    await mongoose.connect(uri);
    console.log('Connected to MongoDB Atlas successfully!');

    // Get the collection
    const db = mongoose.connection.db;
    const collection = db.collection(collectionName);
    
    // Get current count in MongoDB
    const currentCount = await collection.countDocuments();
    console.log(`Current document count in MongoDB: ${currentCount.toLocaleString()}`);
    console.log('Starting import from where we left off...\n');
    
    // Create read stream and JSON parser
    const fileStream = fs.createReadStream(jsonFilePath);
    const jsonStream = JSONStream.parse('*'); // Assumes array of objects
    
    // Create a transform stream to process documents
    const processor = new Transform({
      objectMode: true,
      transform(doc, encoding, callback) {
        processedCount++;
        
        // Skip documents that are likely already in the database
        if (processedCount <= currentCount) {
          // Log progress for skipped documents
          if (processedCount % 10000 === 0 || Date.now() - lastLogTime > 5000) {
            const elapsedSeconds = (Date.now() - startTime) / 1000;
            const docsPerSecond = Math.round(processedCount / elapsedSeconds);
            console.log(`Skipping already imported: ${processedCount.toLocaleString()} (${docsPerSecond.toLocaleString()} docs/sec)`);
            lastLogTime = Date.now();
          }
          callback(null);
          return;
        }
        
        // We've reached new documents - add to batch for insertion
        this.push(doc);
        callback(null);
      }
    });
    
    // Pipe the streams
    fileStream.pipe(jsonStream).pipe(processor);

    // Process the documents in batches
    let batch = [];
    
    const processBatch = async () => {
      if (batch.length === 0) return;
      
      batchCount++;
      const thisBatchSize = batch.length;
      
      try {
        await collection.insertMany(batch, { ordered: false });
        importedCount += thisBatchSize;
        
        const elapsedSeconds = (Date.now() - startTime) / 1000;
        const docsPerSecond = Math.round(processedCount / elapsedSeconds);
        
        console.log(`Batch #${batchCount} complete: Imported ${importedCount.toLocaleString()} new documents (${docsPerSecond.toLocaleString()} docs/sec)`);
      } catch (err) {
        // Handle duplicate key errors (some documents might still be inserted)
        if (err.code === 11000) {
          console.log(`Batch #${batchCount} had some duplicate keys (some docs still inserted)`);
        } else {
          console.error(`Error in batch #${batchCount}:`, err.message);
        }
      }
      
      // Clear the batch
      batch = [];
    };
    
    // Handle data events from the processor stream
    processor.on('data', async (doc) => {
      batch.push(doc);
      
      if (batch.length >= BATCH_SIZE) {
        // Pause the streams while processing the batch
        processor.pause();
        await processBatch();
        processor.resume();
      }
    });
    
    // Handle the end of the stream
    processor.on('end', async () => {
      // Process any remaining documents
      await processBatch();
      
      // Get final count
      const finalCount = await collection.countDocuments();
      const newlyImported = finalCount - currentCount;
      
      console.log('\nImport summary:');
      console.log(`- Starting document count: ${currentCount.toLocaleString()}`);
      console.log(`- Final document count: ${finalCount.toLocaleString()}`);
      console.log(`- Newly imported documents: ${newlyImported.toLocaleString()}`);
      console.log(`- Total elapsed time: ${((Date.now() - startTime) / 1000 / 60).toFixed(2)} minutes`);
      
      mongoose.connection.close();
      console.log('\nDatabase connection closed');
    });
    
    // Handle errors
    processor.on('error', (err) => {
      console.error('Error processing data:', err);
      mongoose.connection.close();
    });
    
    jsonStream.on('error', (err) => {
      console.error('Error parsing JSON:', err);
      mongoose.connection.close();
    });
    
    fileStream.on('error', (err) => {
      console.error('Error reading file:', err);
      mongoose.connection.close();
    });
    
  } catch (error) {
    console.error('Error:', error);
    mongoose.connection.close();
  }
}

console.log('Starting resume import process...');
resumeImport(); 