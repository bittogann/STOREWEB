const mongoose = require('mongoose')

module.exports = async function connectDB() {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('Thiếu biến môi trường MONGODB_URI')
  mongoose.set('strictQuery', true)
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 })
  console.log('✓ MongoDB connected')
}
