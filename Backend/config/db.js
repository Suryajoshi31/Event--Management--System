const mongoose = require('mongoose')

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/event_management'
    if (!process.env.MONGO_URI) {
      console.warn('Warning: MONGO_URI environment variable is not set; falling back to local MongoDB.')
    }
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000, // Allow 10s for Atlas / cold start handshake
    })
    console.log(`MongoDB Connected: ${conn.connection.host}`)
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`)
    console.log('Please ensure MongoDB service is running locally (net start MongoDB) or specify a valid MONGO_URI in .env')
  }
}

module.exports = connectDB

