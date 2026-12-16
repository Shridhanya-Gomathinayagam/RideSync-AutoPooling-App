const mongoose = require('mongoose');

const isPlaceholderUri = (uri) =>
  !uri || uri.includes('<username>') || uri.includes('<password>') || uri.includes('<cluster>');

/**
 * Connect to MongoDB Atlas using Mongoose.
 * Returns true when connected, false if URI is missing/placeholder or connection fails.
 */
const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (isPlaceholderUri(uri)) {
    console.warn('MongoDB connection skipped: MONGO_URI is missing or still a placeholder.');
    return false;
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    return false;
  }
};

module.exports = connectDB;
