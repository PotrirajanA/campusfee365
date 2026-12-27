import { Router } from 'express';
import Student from './student.model.js';
import Department from '../departments/department.model.js';
import JoiningYear from '../dropdowns/joiningYear.model.js';
import StudyYear from '../dropdowns/studyYear.model.js';
import ResidenceType from '../dropdowns/residenceType.model.js';
import BusType from '../dropdowns/busType.model.js';
import StudentFee from '../fees/studentFee.model.js';
import { syncStudentFee } from '../fees/studentFee.service.js';
import { hashPassword } from '../utils/password.js';

const router = Router();

const POPULATE_FIELDS = [
  { path: 'department', select: 'code name' },
  { path: 'joiningYear', select: 'label value' },
  { path: 'year', select: 'label value' },
  { path: 'residenceType', select: 'label value' },
  { path: 'busType', select: 'label value' },
];

function formatStudent(doc) {
  return {
    _id: doc._id,
    rollNo: doc.rollNo,
    name: doc.name,
    email: doc.email,
    phone: doc.phone,
    department: doc.department?.code || '',
    departmentId: doc.department?._id || null,
    joiningYear: doc.joiningYear?.value || '',
    joiningYearId: doc.joiningYear?._id || null,
    year: doc.year?.value || '',
    yearId: doc.year?._id || null,
    residenceType: doc.residenceType?.value || '',
    residenceTypeId: doc.residenceType?._id || null,
    busType: doc.busType?.value || '',
    busTypeId: doc.busType?._id || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function generateRollAndEmail(deptDoc, joinYearDoc) {
  const yearPrefix = String(joinYearDoc.value).slice(-2);
  const count = await Student.countDocuments({
    department: deptDoc._id,
    joiningYear: joinYearDoc._id,
  });
  const sequence = String(count + 1).padStart(3, '0');
  const rollNo = `${yearPrefix}${deptDoc.code}${sequence}`;
  const email = `${rollNo.toLowerCase()}@smartcampus365.edu`;
  return { rollNo, email };
}

// GET /api/students
router.get('/', async (_req, res) => {
  try {
    const students = await Student.find()
      .populate(POPULATE_FIELDS)
      .sort({ createdAt: -1 });
    res.json(students.map(formatStudent));
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch students', error: error.message });
  }
});

// POST /api/students
router.post('/', async (req, res) => {
  try {
    const { name, joiningYear, department, year, phone, residenceType, busType } = req.body;
    if (!name || !joiningYear || !department || !year || !phone || !residenceType) {
      return res.status(400).json({ message: 'All required student fields must be provided' });
    }
    if (residenceType === 'Day Scholar' && !busType) {
      return res.status(400).json({ message: 'Transport type is required for Day Scholar' });
    }
    if (!/^[0-9]{10}$/.test(String(phone).trim())) {
      return res.status(400).json({ message: 'Phone number must be exactly 10 digits' });
    }

    const [deptDoc, joinYearDoc, studyYearDoc, residenceDoc, busDoc] = await Promise.all([
      Department.findOne({ code: String(department).trim().toUpperCase() }),
      JoiningYear.findOne({ value: String(joiningYear).trim() }),
      StudyYear.findOne({ value: String(year).trim() }),
      ResidenceType.findOne({ value: String(residenceType).trim() }),
      residenceType === 'Day Scholar'
        ? BusType.findOne({ value: String(busType).trim() })
        : Promise.resolve(null),
    ]);

    if (!deptDoc) return res.status(400).json({ message: 'Invalid department' });
    if (!joinYearDoc) return res.status(400).json({ message: 'Invalid joining year' });
    if (!studyYearDoc) return res.status(400).json({ message: 'Invalid study year' });
    if (!residenceDoc) return res.status(400).json({ message: 'Invalid residence type' });
    if (residenceType === 'Day Scholar' && !busDoc) {
      return res.status(400).json({ message: 'Invalid bus type' });
    }

    const { rollNo, email } = await generateRollAndEmail(deptDoc, joinYearDoc);
    const defaultPassword = `${rollNo}${rollNo}`;

    const created = await Student.create({
      name: name.trim().toUpperCase(),
      joiningYear: joinYearDoc._id,
      department: deptDoc._id,
      year: studyYearDoc._id,
      rollNo,
      username: rollNo,
      password: hashPassword(defaultPassword),
      email,
      phone: String(phone).trim(),
      residenceType: residenceDoc._id,
      busType: busDoc ? busDoc._id : null,
      createdBy: req.user?.userId || 'SYSTEM',
      updatedBy: req.user?.userId || 'SYSTEM',
    });

    await syncStudentFee(created._id);
    const populated = await Student.findById(created._id).populate(POPULATE_FIELDS);
    res.status(201).json(formatStudent(populated));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT /api/students/:id
router.put('/:id', async (req, res) => {
  try {
    const { name, year, phone, residenceType, busType } = req.body;
    if (!name || !year || !phone || !residenceType) {
      return res.status(400).json({ message: 'All required student fields must be provided' });
    }
    if (residenceType === 'Day Scholar' && !busType) {
      return res.status(400).json({ message: 'Transport type is required for Day Scholar' });
    }
    if (!/^[0-9]{10}$/.test(String(phone).trim())) {
      return res.status(400).json({ message: 'Phone number must be exactly 10 digits' });
    }

    const [studyYearDoc, residenceDoc, busDoc] = await Promise.all([
      StudyYear.findOne({ value: String(year).trim() }),
      ResidenceType.findOne({ value: String(residenceType).trim() }),
      residenceType === 'Day Scholar'
        ? BusType.findOne({ value: String(busType).trim() })
        : Promise.resolve(null),
    ]);

    if (!studyYearDoc) return res.status(400).json({ message: 'Invalid study year' });
    if (!residenceDoc) return res.status(400).json({ message: 'Invalid residence type' });
    if (residenceType === 'Day Scholar' && !busDoc) {
      return res.status(400).json({ message: 'Invalid bus type' });
    }

    const updated = await Student.findByIdAndUpdate(
      req.params.id,
      {
        name: name.trim().toUpperCase(),
        year: studyYearDoc._id,
        phone: String(phone).trim(),
        residenceType: residenceDoc._id,
        busType: busDoc ? busDoc._id : null,
        updatedBy: req.user?.userId || 'SYSTEM',
      },
      { new: true, runValidators: true }
    ).populate(POPULATE_FIELDS);

    if (!updated) {
      return res.status(404).json({ message: 'Student not found' });
    }

    await syncStudentFee(updated._id);
    res.json(formatStudent(updated));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE /api/students/:id
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Student.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Student not found' });
    }
    await StudentFee.findOneAndDelete({ student: req.params.id });
    res.json({ message: 'Student deleted', id: req.params.id });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

export default router;
