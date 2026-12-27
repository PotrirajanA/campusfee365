import { Router } from 'express';
import Department from './department.model.js';

const router = Router();

// GET /api/departments - fetch all courses/departments directly from DB
router.get('/', async (_req, res) => {
  try {
    const departments = await Department.find().sort({ code: 1 });
    res.json(departments);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch courses', error: error.message });
  }
});

// POST /api/departments - add a new course/department
router.post('/', async (req, res) => {
  try {
    const { name, code, durationYears } = req.body;
    if (!name || !code || !durationYears) {
      return res
        .status(400)
        .json({ message: 'Course name, code, and duration (years) are required' });
    }
    const numericDuration = Number(durationYears);
    if (Number.isNaN(numericDuration) || numericDuration < 1 || numericDuration > 6) {
      return res.status(400).json({ message: 'Duration must be between 1 and 6 years' });
    }
    const department = await Department.create({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      durationYears: numericDuration,
      createdBy: req.user?.userId || 'SYSTEM',
      updatedBy: req.user?.userId || 'SYSTEM',
    });
    res.status(201).json(department);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT /api/departments/:id - update course name & duration
router.put('/:id', async (req, res) => {
  try {
    const { name, durationYears } = req.body;
    if (!name || !durationYears) {
      return res
        .status(400)
        .json({ message: 'Course name and duration (years) are required' });
    }
    const numericDuration = Number(durationYears);
    if (Number.isNaN(numericDuration) || numericDuration < 1 || numericDuration > 6) {
      return res.status(400).json({ message: 'Duration must be between 1 and 6 years' });
    }
    const updated = await Department.findByIdAndUpdate(
      req.params.id,
      {
        name: name.trim(),
        durationYears: numericDuration,
        updatedBy: req.user?.userId || 'SYSTEM',
      },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Course not found' });
    }
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE /api/departments/:id - delete a course/department
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Department.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Course not found' });
    }
    res.json({ message: 'Course deleted', id: req.params.id });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

export default router;
