const mongoose = require('mongoose')

const AddressSchema = new mongoose.Schema({
  label: String, fullName: String, phone: String,
  address: String, city: String, isDefault: { type: Boolean, default: false },
}, { _id: true })

const UserSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  firstName: { type: String, default: '' },
  lastName: { type: String, default: '' },
  phone: { type: String, default: '' },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  addresses: { type: [AddressSchema], default: [] },
}, { timestamps: true })

UserSchema.methods.toPublic = function () {
  return {
    id: this.id, email: this.email, firstName: this.firstName, lastName: this.lastName,
    phone: this.phone, role: this.role, addresses: this.addresses, createdAt: this.createdAt,
  }
}

module.exports = mongoose.model('User', UserSchema)
