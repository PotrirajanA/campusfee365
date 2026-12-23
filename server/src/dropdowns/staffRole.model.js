import mongoose from 'mongoose';

const staffRoleSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    value: { type: String, required: true, unique: true, trim: true },
    prefix: { type: String, required: true, uppercase: true, trim: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'staff_roles' }
);

export default mongoose.model('StaffRole', staffRoleSchema);
