import mongoose from 'mongoose';

const { Schema } = mongoose;

const studentSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    joiningYear: {
      type: Schema.Types.ObjectId,
      ref: 'JoiningYear',
      required: true,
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
    rollNo: {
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
      match: [/^[0-9]{10}$/, 'Phone number must be exactly 10 digits'],
    },
    residenceType: {
      type: Schema.Types.ObjectId,
      ref: 'ResidenceType',
      required: true,
    },
    busType: {
      type: Schema.Types.ObjectId,
      ref: 'BusType',
      default: null,
    },
    createdBy: { type: String, default: 'SYSTEM' },
    updatedBy: { type: String, default: 'SYSTEM' },
  },
  { timestamps: true }
);

// Compound index for fast department & year wise queries via FK
studentSchema.index({ department: 1, year: 1 });

export default mongoose.model('Student', studentSchema);
