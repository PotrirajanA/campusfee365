import mongoose from 'mongoose';

const feeCategorySchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    scope: {
      type: String,
      enum: ['dept_year', 'common'],
      required: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    createdBy: { type: String, default: 'SYSTEM' },
    updatedBy: { type: String, default: 'SYSTEM' },
  },
  { timestamps: true, collection: 'fee_categories' }
);

export default mongoose.model('FeeCategory', feeCategorySchema);
