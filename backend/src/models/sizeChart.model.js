import mongoose from 'mongoose';

const sizeChartSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 400, default: '' },
    unit: { type: String, enum: ['in', 'cm', 'mm', 'standard'], default: 'in' },
    columns: { type: [String], default: ['Size', 'Chest', 'Length'] },
    rows: { type: [[String]], default: [] },
    note: { type: String, trim: true, maxlength: 400, default: '' },
    imageUrl: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true },
    applyToAll: { type: Boolean, default: false },
    categories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
    products: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  },
  { timestamps: true }
);

sizeChartSchema.index({ isActive: 1, applyToAll: 1 });

export const SizeChart = mongoose.model('SizeChart', sizeChartSchema);
