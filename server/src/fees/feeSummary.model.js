import mongoose from 'mongoose';

const { Schema } = mongoose;

const feeSummarySchema = new Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    scope: {
      type: String,
      enum: ['overall', 'department', 'dept_year'],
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
    departmentCode: { type: String, default: '' },
    yearValue: { type: String, default: '' },
    totalStudents: { type: Number, default: 0 },
    totalFee: { type: Number, default: 0 },
    totalPaid: { type: Number, default: 0 },
    totalPending: { type: Number, default: 0 },
    paidCount: { type: Number, default: 0 },
    partialCount: { type: Number, default: 0 },
    pendingCount: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'fee_summaries' }
);

export default mongoose.model('FeeSummary', feeSummarySchema);
