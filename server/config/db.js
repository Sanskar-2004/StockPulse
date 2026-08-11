const mongoose = require('mongoose');

const User = require('../models/User');
let mongod = null;

const seedDemoUsers = async () => {
  try {
    const count = await User.countDocuments();
    if (count === 0) {
      console.log('👥 Database is empty. Seeding demo users...');
      await User.create([
        {
          name: 'Demo User',
          email: 'demo@stockpulse.com',
          password: 'Demo@123',
          role: 'user',
          wallet: 100000,
        },
        {
          name: 'Demo Admin',
          email: 'admin@stockpulse.com',
          password: 'Admin@123',
          role: 'admin',
          wallet: 100000,
        },
      ]);
      console.log('✅ Demo users seeded successfully!');
    }
  } catch (err) {
    console.error('❌ Error seeding demo users:', err);
  }
};

const connectDB = async () => {
  try {
    const defaultUri = process.env.MONGO_URI || 'mongodb://localhost:27017/stock_trading_db';

    try {
      console.log(`📡 Attempting to connect to MongoDB: ${defaultUri}...`);
      const conn = await mongoose.connect(defaultUri, {
        serverSelectionTimeoutMS: 5000,
      });
      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    } catch (err) {
      // In production, never fall back to in-memory — fail fast so the error is visible
      if (process.env.NODE_ENV === 'production') {
        console.error(`❌ MongoDB connection failed in production: ${err.message}`);
        process.exit(1);
      }

      // Dev/test fallback: use an in-memory MongoDB instance
      console.log(`⚠️ Primary MongoDB failed: ${err.message}`);
      console.log(`🚀 Starting in-memory MongoDB fallback (dev only)...`);

      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongod = await MongoMemoryServer.create();
      const memoryUri = mongod.getUri();
      console.log(`ℹ️ In-memory MongoDB running at: ${memoryUri}`);

      const conn = await mongoose.connect(memoryUri);
      console.log(`✅ Connected to In-Memory MongoDB!`);
    }

    // Seed demo users automatically
    await seedDemoUsers();

  } catch (error) {
    console.error(`❌ MongoDB Startup Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
