import mongoose from 'mongoose';

const { Schema } = mongoose;

const tuitionFeeSchema = new Schema(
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
  { timestamps: true, collection: 'tuition_fees' }
);

tuitionFeeSchema.index({ department: 1, year: 1 }, { unique: true });

export default mongoose.model('TuitionFee', tuitionFeeSchema);
