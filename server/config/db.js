import mongoose from 'mongoose';

const globalCache = globalThis;
globalCache.__mongooseConn ||= { promise: null, conn: null };

const connectDB = async ({ exitOnError = true } = {}) => {
  if (globalCache.__mongooseConn.conn && mongoose.connection.readyState === 1) {
    return globalCache.__mongooseConn.conn;
  }

  try {
    if (!globalCache.__mongooseConn.promise) {
      globalCache.__mongooseConn.promise = mongoose.connect(process.env.MONGO_URI);
    }
    const conn = await globalCache.__mongooseConn.promise;
    globalCache.__mongooseConn.conn = conn;
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    globalCache.__mongooseConn.promise = null;
    globalCache.__mongooseConn.conn = null;
    console.error(`MongoDB connection error: ${err.message}`);
    if (exitOnError) process.exit(1);
    throw err;
  }
};

export default connectDB;