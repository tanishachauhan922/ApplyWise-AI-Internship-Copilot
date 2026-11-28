const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const connUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/applywise';
    const conn = await mongoose.connect(connUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[MongoDB] Connected successfully to: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`[MongoDB] Connection error: ${error.message}`);
    console.log('[MongoDB] If you are running MongoDB locally, make sure mongod is running.');
    console.log('[MongoDB] Or set MONGODB_URI to your MongoDB Atlas cluster in server/.env');
    // We do not crash the process immediately so other diagnostics can be reported
  }
};

module.exports = connectDB;
