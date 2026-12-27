import mongoose from 'mongoose';

const { Schema } = mongoose;

const feeStructureSchema = new Schema(
  {
    category: {
      type: Schema.Types.ObjectId,
      ref: 'FeeCategory',
      required: true,
    },
    department: {
      type: Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    year: {
      type: Schema.Types.ObjectId,
      ref: 'StudyYear',
      default: null,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    createdBy: { type: String, default: 'SYSTEM' },
    updatedBy: { type: String, default: 'SYSTEM' },
  },
  { timestamps: true, collection: 'fee_structures' }
);

feeStructureSchema.index({ category: 1, department: 1, year: 1 }, { unique: true });

export default mongoose.model('FeeStructure', feeStructureSchema);
