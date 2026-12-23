import { Router } from 'express';
import Department from './department.model.js';

const router = Router();

const DEFAULT_DEPARTMENTS = [
  { name: 'Master of Computer Applications', code: 'MCA' },
  { name: 'Master of Business Administration', code: 'MBA' },
  { name: 'Bachelor of Computer Applications', code: 'BCA' },
  { name: 'B.Sc Computer Science', code: 'CS' },
  { name: 'B.E Computer Science & Engineering', code: 'CSE' },
  { name: 'B.E Electronics & Communication', code: 'ECE' },
];

// GET /api/departments - fetch all departments (seeds defaults if empty)
router.get('/', async (_req, res) => {
  try {
    let departments = await Department.find().sort({ code: 1 });
    if (departments.length === 0) {
      await Department.insertMany(DEFAULT_DEPARTMENTS);
      departments = await Department.find().sort({ code: 1 });
    }
    res.json(departments);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch departments', error: error.message });
  }
});

// POST /api/departments - add a new department
router.post('/', async (req, res) => {
  try {
    const { name, code } = req.body;
    if (!name || !code) {
      return res.status(400).json({ message: 'Name and code are required' });
    }
    const department = await Department.create({
      name: name.trim(),
      code: code.trim().toUpperCase(),
    });
    res.status(201).json(department);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

export default router;
