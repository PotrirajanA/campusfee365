import mongoose from 'mongoose';

const residenceTypeSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    value: { type: String, required: true, unique: true, trim: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'residence_types' }
);

export default mongoose.model('ResidenceType', residenceTypeSchema);
