import mongoose from 'mongoose';

const { Schema } = mongoose;

const studentFeeSchema = new Schema(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      unique: true,
    },
    department: {
      type: Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },
    year: {
      type: Schema.Types.ObjectId,
      ref: 'StudyYear',
      required: true,
    },
    tuitionFee: { type: Number, default: 0 },
    examFee: { type: Number, default: 0 },
    hostelFee: { type: Number, default: 0 },
    busFee: { type: Number, default: 0 },
    totalFee: { type: Number, default: 0 },
    paidAmount: { type: Number, default: 0 },
    paidItems: {
      tuitionFee: { type: Boolean, default: false },
      examFee: { type: Boolean, default: false },
      hostelFee: { type: Boolean, default: false },
      busFee: { type: Boolean, default: false },
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Partial', 'Paid'],
      default: 'Pending',
    },
  },
  { timestamps: true, collection: 'student_fees' }
);

export default mongoose.model('StudentFee', studentFeeSchema);
