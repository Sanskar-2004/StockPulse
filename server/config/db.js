const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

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
        serverSelectionTimeoutMS: 3000,
      });
      console.log(`✅ MongoDB Connected to user database: ${conn.connection.host}`);
    } catch (err) {
      console.log(`⚠️ Local MongoDB connection failed: ${err.message}`);
      console.log(`🚀 Starting in-memory MongoDB fallback server...`);
      
      mongod = await MongoMemoryServer.create();
      const memoryUri = mongod.getUri();
      console.log(`ℹ️ In-memory MongoDB running at: ${memoryUri}`);
      
      const conn = await mongoose.connect(memoryUri);
      console.log(`✅ Connected successfully to In-Memory MongoDB database!`);
    }

    // Seed demo users automatically
    await seedDemoUsers();

  } catch (error) {
    console.error(`❌ MongoDB Startup Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
