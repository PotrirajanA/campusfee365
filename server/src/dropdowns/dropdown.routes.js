import { Router } from 'express';
import JoiningYear from './joiningYear.model.js';
import StudyYear from './studyYear.model.js';
import ResidenceType from './residenceType.model.js';
import BusType from './busType.model.js';
import StaffRole from './staffRole.model.js';

const router = Router();

const DEFAULT_JOINING_YEARS = [
  { label: '2022', value: '2022', sortOrder: 1 },
  { label: '2023', value: '2023', sortOrder: 2 },
  { label: '2024', value: '2024', sortOrder: 3 },
  { label: '2025', value: '2025', sortOrder: 4 },
  { label: '2026', value: '2026', sortOrder: 5 },
  { label: '2027', value: '2027', sortOrder: 6 },
];

const DEFAULT_STUDY_YEARS = [
  { label: '1st Year', value: '1st Year', sortOrder: 1 },
  { label: '2nd Year', value: '2nd Year', sortOrder: 2 },
  { label: '3rd Year', value: '3rd Year', sortOrder: 3 },
  { label: '4th Year', value: '4th Year', sortOrder: 4 },
];

const DEFAULT_RESIDENCE_TYPES = [
  { label: 'Hosteler', value: 'Hosteler', sortOrder: 1 },
  { label: 'Day Scholar', value: 'Day Scholar', sortOrder: 2 },
];

const DEFAULT_BUS_TYPES = [
  { label: 'College Bus', value: 'College Bus', sortOrder: 1 },
  { label: 'Out Bus', value: 'Out Bus', sortOrder: 2 },
];

const DEFAULT_STAFF_ROLES = [
  { label: 'College Admin', value: 'COLLEGE_ADMIN', prefix: 'ADM', sortOrder: 1 },
  { label: 'Accounts Staff', value: 'ACCOUNTS_STAFF', prefix: 'ACC', sortOrder: 2 },
  { label: 'System Admin', value: 'SYSTEM_ADMIN', prefix: 'SYS', sortOrder: 3 },
];

async function getOrSeed(Model, defaults) {
  let docs = await Model.find().sort({ sortOrder: 1 });
  if (docs.length === 0) {
    await Model.insertMany(defaults);
    docs = await Model.find().sort({ sortOrder: 1 });
  }
  return docs;
}

const MODEL_MAP = {
  joiningYear: JoiningYear,
  studyYear: StudyYear,
  residenceType: ResidenceType,
  busType: BusType,
  staffRole: StaffRole,
};

// GET /api/dropdowns - fetch each dropdown list from its own separate collection
router.get('/', async (_req, res) => {
  try {
    const [joiningYear, studyYear, residenceType, busType, staffRole] = await Promise.all([
      getOrSeed(JoiningYear, DEFAULT_JOINING_YEARS),
      getOrSeed(StudyYear, DEFAULT_STUDY_YEARS),
      getOrSeed(ResidenceType, DEFAULT_RESIDENCE_TYPES),
      getOrSeed(BusType, DEFAULT_BUS_TYPES),
      getOrSeed(StaffRole, DEFAULT_STAFF_ROLES),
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
