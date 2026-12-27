import mongoose from 'mongoose';

const { Schema } = mongoose;

const staffSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    staffId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: Schema.Types.ObjectId,
      ref: 'StaffRole',
      required: true,
    },
    joiningYear: {
      type: Schema.Types.ObjectId,
      ref: 'JoiningYear',
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      match: [/^[0-9]{10}$/, 'Mobile number must be exactly 10 digits'],
    },
    createdBy: { type: String, default: 'SYSTEM' },
    updatedBy: { type: String, default: 'SYSTEM' },
  },
  { timestamps: true }
);

export default mongoose.model('Staff', staffSchema);
