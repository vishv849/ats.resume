const mongoose = require('mongoose');

const connectDB = async () => {
  const maxRetries = 5;
  const retryDelay = 3000; // 3 seconds
  let retries = 0;

  const connectWithRetry = async () => {
    try {
      const conn = await mongoose.connect(
        process.env.MONGODB_URI || 'mongodb://localhost:27017/ats-resume-analyzer', 
        {
          useNewUrlParser: true,
          useUnifiedTopology: true,
          serverSelectionTimeoutMS: 5000,
          connectTimeoutMS: 10000,
          socketTimeoutMS: 45000,
          maxPoolSize: 10,
          minPoolSize: 5,
          retryWrites: true,
          w: 'majority'
        }
      );

      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
      
      // Handle connection events
      mongoose.connection.on('error', (err) => {
        console.error('❌ MongoDB connection error:', err.message);
      });

      mongoose.connection.on('disconnected', () => {
        console.log('⚠️ MongoDB disconnected. Attempting to reconnect...');
        setTimeout(connectWithRetry, retryDelay);
      });

      mongoose.connection.on('reconnected', () => {
        console.log('✅ MongoDB reconnected successfully');
        retries = 0; // Reset retry counter on successful reconnection
      });

      mongoose.connection.on('reconnectFailed', () => {
        console.error('❌ MongoDB reconnection failed after multiple attempts');
        process.exit(1);
      });

      // Close connection on app termination
      process.on('SIGINT', async () => {
        await mongoose.connection.close();
        console.log('MongoDB connection closed through app termination');
        process.exit(0);
      });

    } catch (error) {
      retries++;
      console.error(`❌ Error connecting to MongoDB (Attempt ${retries}/${maxRetries}):`, error.message);
      
      if (retries < maxRetries) {
        console.log(`⏳ Retrying connection in ${retryDelay/1000} seconds...`);
        setTimeout(connectWithRetry, retryDelay);
      } else {
        console.error('❌ Failed to connect to MongoDB after maximum retries');
        process.exit(1);
      }
    }
  };

  await connectWithRetry();
};

module.exports = connectDB;
