import mongoose from 'mongoose';

const hostelFeeSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    description: {
      type: String,
      default: 'Common Hostel Fee',
      trim: true,
    },
  },
  { timestamps: true, collection: 'hostel_fees' }
);

export default mongoose.model('HostelFee', hostelFeeSchema);
