const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const propertyRoutes = require('./routes/propertyRoutes');
const { router: authRoutes } = require('./routes/authRoutes');
require('dotenv').config();

// Initialize Express app
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, '../public')));

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      retryWrites: true,
      w: 'majority'
    });
    console.log('Connected to MongoDB Atlas');
  } catch (error) {
    console.error('Error connecting to MongoDB:', error);
    process.exit(1);
  }
};

connectDB();

// Import models
const { Property } = require('./models/property');

// Use routes
app.use('/api/properties', propertyRoutes);
app.use('/api/auth', authRoutes);

// Root route
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'خطا در سرور' });
});

module.exports = app; 