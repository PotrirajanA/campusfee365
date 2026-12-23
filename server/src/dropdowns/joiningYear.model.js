import mongoose from 'mongoose';

const joiningYearSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    value: { type: String, required: true, unique: true, trim: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'joining_years' }
);

export default mongoose.model('JoiningYear', joiningYearSchema);
