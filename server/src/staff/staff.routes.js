import { Router } from 'express';
import Staff from './staff.model.js';
import StaffRole from '../dropdowns/staffRole.model.js';
import JoiningYear from '../dropdowns/joiningYear.model.js';
import { hashPassword } from '../utils/password.js';

const router = Router();

const POPULATE_FIELDS = [
  { path: 'role', select: 'label value prefix' },
  { path: 'joiningYear', select: 'label value' },
];

function formatStaff(doc) {
  return {
    _id: doc._id,
    staffId: doc.staffId,
    name: doc.name,
    email: doc.email,
    phone: doc.phone,
    role: doc.role?.value || '',
    roleId: doc.role?._id || null,
    joiningYear: doc.joiningYear?.value || '',
    joiningYearId: doc.joiningYear?._id || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

const ROLE_PREFIX_MAP = {
  COLLEGE_ADMIN: 'ADM',
  ACCOUNTS_STAFF: 'ACC',
  SYSTEM_ADMIN: 'SYS',
  ADMIN: 'ADM',
  ACCOUNTANT: 'ACC',
};

function resolveRolePrefix(roleDoc) {
  const rawValue = String(roleDoc?.value || '').trim().toUpperCase().replace(/\s+/g, '_');
  if (roleDoc?.prefix) return String(roleDoc.prefix).trim().toUpperCase();
  return ROLE_PREFIX_MAP[rawValue] || rawValue.slice(0, 3);
}

async function generateStaffIdAndEmail(roleDoc) {
  const prefix = resolveRolePrefix(roleDoc);
  const count = await Staff.countDocuments({ role: roleDoc._id });
  const sequence = String(count + 1).padStart(3, '0');
  const staffId = `${prefix}${sequence}`;
  const email = `${staffId.toLowerCase()}@smartcampus365.edu`;
  return { staffId, email };
}

// GET /api/staff
router.get('/', async (_req, res) => {
  try {
    const staff = await Staff.find()
      .populate(POPULATE_FIELDS)
      .sort({ createdAt: -1 });
    res.json(staff.map(formatStaff));
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch staff', error: error.message });
  }
});

// POST /api/staff
router.post('/', async (req, res) => {
  try {
    const { name, role, joiningYear, phone } = req.body;
    if (!name || !role || !joiningYear || !phone) {
      return res.status(400).json({ message: 'All staff fields are required' });
    }
    if (!/^[0-9]{10}$/.test(String(phone).trim())) {
      return res.status(400).json({ message: 'Mobile number must be exactly 10 digits' });
    }

    const [roleDoc, joinYearDoc] = await Promise.all([
      StaffRole.findOne({ value: String(role).trim() }),
      JoiningYear.findOne({ value: String(joiningYear).trim() }),
    ]);

    if (!roleDoc) return res.status(400).json({ message: 'Invalid staff role' });
    if (!joinYearDoc) return res.status(400).json({ message: 'Invalid joining year' });

    const { staffId, email } = await generateStaffIdAndEmail(roleDoc);
    const defaultPassword = `${staffId}${staffId}`;

    const created = await Staff.create({
      name: name.trim().toUpperCase(),
      staffId,
      username: staffId,
      password: hashPassword(defaultPassword),
      role: roleDoc._id,
      joiningYear: joinYearDoc._id,
      email,
      phone: String(phone).trim(),
      createdBy: req.user?.userId || 'SYSTEM',
      updatedBy: req.user?.userId || 'SYSTEM',
    });

    const populated = await Staff.findById(created._id).populate(POPULATE_FIELDS);
    res.status(201).json(formatStaff(populated));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT /api/staff/:id
router.put('/:id', async (req, res) => {
  try {
    const { name, joiningYear, phone } = req.body;
    if (!name || !joiningYear || !phone) {
      return res.status(400).json({ message: 'All staff fields are required' });
    }
    if (!/^[0-9]{10}$/.test(String(phone).trim())) {
      return res.status(400).json({ message: 'Mobile number must be exactly 10 digits' });
    }

    const joinYearDoc = await JoiningYear.findOne({ value: String(joiningYear).trim() });
    if (!joinYearDoc) return res.status(400).json({ message: 'Invalid joining year' });

    const updated = await Staff.findByIdAndUpdate(
      req.params.id,
      {
        name: name.trim().toUpperCase(),
        joiningYear: joinYearDoc._id,
        phone: String(phone).trim(),
        updatedBy: req.user?.userId || 'SYSTEM',
      },
      { new: true, runValidators: true }
    ).populate(POPULATE_FIELDS);

    if (!updated) {
      return res.status(404).json({ message: 'Staff not found' });
    }

    res.json(formatStaff(updated));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE /api/staff/:id
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Staff.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Staff not found' });
    }
    res.json({ message: 'Staff deleted', id: req.params.id });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

export default router;
