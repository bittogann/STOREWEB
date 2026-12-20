const mongoose = require('mongoose')

module.exports = mongoose.model('Store', new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  name: { type: String, required: true },
  addr: { type: String, required: true },
  hours: { type: String, default: '' },
  mapUrl: { type: String, default: '' },
}, { timestamps: true }))
