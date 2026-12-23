import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    durationYears: {
      type: Number,
      required: true,
      default: 3,
      min: 1,
      max: 6,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Department', departmentSchema);
