const fs = require('fs');
const readline = require('readline');
const path = require('path');

const jsonFilePath = path.join(__dirname, 'exported-data.json');

async function countRecords() {
  console.log(`Counting records in: ${jsonFilePath}`);
  console.log('This may take a minute for a large file...\n');
  
  let recordCount = 0;
  let inObject = false;
  let bracketCount = 0;
  
  // Create a read stream and readline interface
  const fileStream = fs.createReadStream(jsonFilePath, { encoding: 'utf8' });
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });
  
  // Read the file line by line
  for await (const line of rl) {
    // Count opening brackets in this line
    const openingBrackets = (line.match(/\{/g) || []).length;
    // Count closing brackets in this line
    const closingBrackets = (line.match(/\}/g) || []).length;
    
    // Update bracket count
    bracketCount += openingBrackets - closingBrackets;
    
    // If we've just entered an object (found the opening bracket)
    if (!inObject && line.includes('{')) {
      inObject = true;
    }
    
    // If we've just closed an object (bracket count is back to 0)
    if (inObject && bracketCount === 0) {
      recordCount++;
      inObject = false;
      
      // Print progress every 100,000 records
      if (recordCount % 100000 === 0) {
        console.log(`Counted ${recordCount.toLocaleString()} records so far...`);
      }
    }
  }
  
  console.log(`\nTotal records in the JSON file: ${recordCount.toLocaleString()}`);
  
  // Calculate percentage imported
  const importedRecords = 188016; // From the previous check
  const percentage = ((importedRecords / recordCount) * 100).toFixed(2);
  
  console.log(`\nImport status:`);
  console.log(`- Records in JSON file: ${recordCount.toLocaleString()}`);
  console.log(`- Records imported to MongoDB: ${importedRecords.toLocaleString()}`);
  console.log(`- Percentage imported: ${percentage}%`);
  
  if (importedRecords < recordCount) {
    console.log(`\n⚠️ Import is incomplete. ${recordCount - importedRecords} records still need to be imported.`);
  } else {
    console.log(`\n✅ All records appear to be imported.`);
  }
}

countRecords().catch(err => {
  console.error('Error counting records:', err);
}); 