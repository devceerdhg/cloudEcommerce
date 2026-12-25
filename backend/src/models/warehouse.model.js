import mongoose from 'mongoose';

const warehouseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Warehouse name is required'],
      trim: true,
      maxlength: 120,
    },
    code: {
      type: String,
      required: [true, 'Warehouse code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 24,
      index: true,
    },
    type: {
      type: String,
      enum: ['MAIN', 'REGIONAL', 'STORE', 'THIRD_PARTY', 'VIRTUAL_DROPSHIP'],
      default: 'REGIONAL',
    },
    address: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    division: { type: String, trim: true, default: '' },
    contactPerson: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, default: '' },
    maxCapacityUnits: { type: Number, min: 0, default: 5000 },
    priority: { type: Number, min: 1, default: 1 },
    serviceableZones: {
      type: [String],
      default: ['ALL'],
    },
    isDefault: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    allowStorefrontFulfillment: { type: Boolean, default: true },
    notes: { type: String, trim: true, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export const Warehouse = mongoose.model('Warehouse', warehouseSchema);
