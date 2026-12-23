import mongoose from 'mongoose';

const busFeeSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    description: {
      type: String,
      default: 'Common College Bus Fee',
      trim: true,
    },
  },
  { timestamps: true, collection: 'bus_fees' }
);

export default mongoose.model('BusFee', busFeeSchema);
