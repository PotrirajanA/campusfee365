import mongoose from 'mongoose';

const busTypeSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    value: { type: String, required: true, unique: true, trim: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'bus_types' }
);

export default mongoose.model('BusType', busTypeSchema);
