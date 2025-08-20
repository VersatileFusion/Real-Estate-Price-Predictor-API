const mongoose = require('mongoose');

// Define the property schema
const propertySchema = new mongoose.Schema({
  cat2_slug: String,
  cat3_slug: String,
  city_slug: String,
  neighborhood_slug: String,
  created_at_month: Date,
  user_type: String,
  description: String,
  title: String,
  rent_mode: String,
  rent_value: Number,
  rent_type: String,
  price_mode: String,
  price_value: Number,
  credit_mode: String,
  credit_value: Number,
  transformable_rent: Number,
  transformable_credit: Number,
  rent_credit_transform: Boolean,
  transformable_price: Boolean,
  land_size: Number,
  building_size: Number,
  deed_type: String,
  floor: String,
  rooms_count: String,
  total_floors_count: String,
  has_elevator: Boolean,
  has_parking: Boolean,
  construction_year: String,
  property_type: String,
  location_latitude: Number,
  location_longitude: Number
}, { collection: process.env.MONGODB_COLLECTION || 'divar' });

// Create the model
const Property = mongoose.model('Property', propertySchema);

module.exports = { Property }; 