import mongoose from 'mongoose';

const { Schema } = mongoose;

const examFeeSchema = new Schema(
  {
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
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { timestamps: true, collection: 'exam_fees' }
);

examFeeSchema.index({ department: 1, year: 1 }, { unique: true });

export default mongoose.model('ExamFee', examFeeSchema);
