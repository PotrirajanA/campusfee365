import { Router } from 'express';
import JoiningYear from './joiningYear.model.js';
import StudyYear from './studyYear.model.js';
import ResidenceType from './residenceType.model.js';
import BusType from './busType.model.js';
import StaffRole from './staffRole.model.js';

const router = Router();

const MODEL_MAP = {
  joiningYear: JoiningYear,
  studyYear: StudyYear,
  residenceType: ResidenceType,
  busType: BusType,
  staffRole: StaffRole,
};

// GET /api/dropdowns - fetch each dropdown list directly from its own DB collection
router.get('/', async (_req, res) => {
  try {
    const [joiningYear, studyYear, residenceType, busType, staffRole] = await Promise.all([
      JoiningYear.find().sort({ sortOrder: 1 }),
      StudyYear.find().sort({ sortOrder: 1 }),
      ResidenceType.find().sort({ sortOrder: 1 }),
      BusType.find().sort({ sortOrder: 1 }),
      StaffRole.find().sort({ sortOrder: 1 }),
    ]);

    res.json({ joiningYear, studyYear, residenceType, busType, staffRole });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch dropdown options', error: error.message });
  }
});

// POST /api/dropdowns - add a new option to the matching collection
router.post('/', async (req, res) => {
  try {
    const { category, label, value, sortOrder } = req.body;
    const Model = MODEL_MAP[category];
    if (!Model) {
      return res.status(400).json({ message: 'Invalid category' });
    }
    if (!label || !value) {
      return res.status(400).json({ message: 'label and value are required' });
    }
    const option = await Model.create({
      label: String(label).trim(),
      value: String(value).trim(),
      sortOrder: Number(sortOrder) || 0,
    });
    res.status(201).json(option);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

export default router;
