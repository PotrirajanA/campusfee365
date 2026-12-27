import { Router } from 'express';
import FeeCategory from './feeCategory.model.js';
import FeeStructure from './feeStructure.model.js';
import StudentFee from './studentFee.model.js';
import FeeSummary from './feeSummary.model.js';
import Payment from './payment.model.js';
import { syncStudentFee } from './studentFee.service.js';
import { refreshFeeSummaries } from './feeSummary.service.js';
import Department from '../departments/department.model.js';
import StudyYear from '../dropdowns/studyYear.model.js';

const router = Router();

const DEPT_YEAR_POPULATE = [
  { path: 'category', select: 'code name scope' },
  { path: 'department', select: 'code name' },
  { path: 'year', select: 'label value' },
];

function formatDeptYearFee(doc) {
  return {
    _id: doc._id,
    category: doc.category?.code || '',
    categoryName: doc.category?.name || '',
    department: doc.department?.code || '',
    departmentName: doc.department?.name || '',
    departmentId: doc.department?._id || null,
    year: doc.year?.value || '',
    yearId: doc.year?._id || null,
    amount: doc.amount,
    description: doc.description || '',
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function findCategory(code) {
  const normalized = String(code).trim().toUpperCase();
  return FeeCategory.findOne({ code: normalized });
}

// GET /api/fees/categories - dynamic master list of fee categories from DB
router.get('/categories', async (_req, res) => {
  try {
    const categories = await FeeCategory.find().sort({ sortOrder: 1, name: 1 });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch fee categories', error: error.message });
  }
});

function toTitleCase(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

// POST /api/fees/categories - add a new fee category in DB
router.post('/categories', async (req, res) => {
  try {
    const { code, name, scope, sortOrder } = req.body;
    if (!code || !name || !scope) {
      return res.status(400).json({ message: 'code, name, and scope are required' });
    }
    const created = await FeeCategory.create({
      code: String(code).trim().toUpperCase(),
      name: toTitleCase(name),
      scope,
      sortOrder: Number(sortOrder) || 0,
      createdBy: req.user?.userId || 'SYSTEM',
      updatedBy: req.user?.userId || 'SYSTEM',
    });
    res.status(201).json(created);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT /api/fees/categories/:id - update a fee category
router.put('/categories/:id', async (req, res) => {
  try {
    const { name, scope, sortOrder } = req.body;
    if (!name || !scope) {
      return res.status(400).json({ message: 'name and scope are required' });
    }
    const updated = await FeeCategory.findByIdAndUpdate(
      req.params.id,
      {
        name: toTitleCase(name),
        scope,
        sortOrder: Number(sortOrder) || 0,
        updatedBy: req.user?.userId || 'SYSTEM',
      },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Fee category not found' });
    }
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE /api/fees/categories/:id - delete a fee category
router.delete('/categories/:id', async (req, res) => {
  try {
    const deleted = await FeeCategory.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Fee category not found' });
    }
    await FeeStructure.deleteMany({ category: deleted._id });
    res.json({ message: 'Fee category deleted', id: req.params.id });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

function registerDeptYearRoutes(pathPrefix, categoryCode, label) {
  // GET /api/fees/tuition | /api/fees/exam
  router.get(`/${pathPrefix}`, async (_req, res) => {
    try {
      const cat = await findCategory(categoryCode);
      if (!cat) return res.json([]);
      const docs = await FeeStructure.find({ category: cat._id })
        .populate(DEPT_YEAR_POPULATE)
        .sort({ createdAt: -1 });
      res.json(docs.map(formatDeptYearFee));
    } catch (error) {
      res.status(500).json({ message: `Failed to fetch ${label}`, error: error.message });
    }
  });

  // POST /api/fees/tuition/bulk | /api/fees/exam/bulk
  router.post(`/${pathPrefix}/bulk`, async (req, res) => {
    try {
      const { departments, years, amount } = req.body;
      if (!Array.isArray(departments) || departments.length === 0) {
        return res.status(400).json({ message: 'Select at least one department' });
      }
      if (!Array.isArray(years) || years.length === 0) {
        return res.status(400).json({ message: 'Select at least one year' });
      }
      const numericAmount = Number(amount);
      if (amount === undefined || amount === '' || Number.isNaN(numericAmount) || numericAmount < 0) {
        return res.status(400).json({ message: 'Amount must be a valid positive number' });
      }

      const cat = await findCategory(categoryCode);
      if (!cat) return res.status(404).json({ message: `${label} category not found in DB` });

      const [deptDocs, yearDocs] = await Promise.all([
        Department.find({ code: { $in: departments.map((c) => String(c).trim().toUpperCase()) } }),
        StudyYear.find({ value: { $in: years.map((y) => String(y).trim()) } }),
      ]);

      const createdDocs = [];
      let skipped = 0;

      for (const deptDoc of deptDocs) {
        for (const yearDoc of yearDocs) {
          const exists = await FeeStructure.exists({
            category: cat._id,
            department: deptDoc._id,
            year: yearDoc._id,
          });
          if (exists) {
            skipped += 1;
            continue;
          }
          const created = await FeeStructure.create({
            category: cat._id,
            department: deptDoc._id,
            year: yearDoc._id,
            amount: numericAmount,
            description: label,
          });
          const populated = await FeeStructure.findById(created._id).populate(DEPT_YEAR_POPULATE);
          createdDocs.push(formatDeptYearFee(populated));
        }
      }

      if (createdDocs.length === 0) {
        return res
          .status(409)
          .json({ message: `Selected department/year combinations already have ${label} assigned` });
      }

      res.status(201).json({ created: createdDocs, skipped });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  });

  // PUT /api/fees/tuition/:id | /api/fees/exam/:id
  router.put(`/${pathPrefix}/:id`, async (req, res) => {
    try {
      const { amount } = req.body;
      const numericAmount = Number(amount);
      if (amount === undefined || amount === '' || Number.isNaN(numericAmount) || numericAmount < 0) {
        return res.status(400).json({ message: 'Amount must be a valid positive number' });
      }

      const updated = await FeeStructure.findByIdAndUpdate(
        req.params.id,
        { amount: numericAmount },
        { new: true, runValidators: true }
      ).populate(DEPT_YEAR_POPULATE);

      if (!updated) {
        return res.status(404).json({ message: `${label} record not found` });
      }

      res.json(formatDeptYearFee(updated));
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  });

  // DELETE /api/fees/tuition/:id | /api/fees/exam/:id
  router.delete(`/${pathPrefix}/:id`, async (req, res) => {
    try {
      const deleted = await FeeStructure.findByIdAndDelete(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: `${label} record not found` });
      }
      res.json({ message: `${label} deleted`, id: req.params.id });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  });
}

function registerCommonFeeRoutes(pathPrefix, categoryCode, label, defaultDescription) {
  // GET /api/fees/hostel | /api/fees/bus
  router.get(`/${pathPrefix}`, async (_req, res) => {
    try {
      const cat = await findCategory(categoryCode);
      if (!cat) return res.json([]);
      const docs = await FeeStructure.find({ category: cat._id, department: null, year: null }).sort({
        createdAt: -1,
      });
      res.json(docs);
    } catch (error) {
      res.status(500).json({ message: `Failed to fetch ${label}`, error: error.message });
    }
  });

  // POST /api/fees/hostel | /api/fees/bus
  router.post(`/${pathPrefix}`, async (req, res) => {
    try {
      const { amount, description } = req.body;
      const numericAmount = Number(amount);
      if (amount === undefined || amount === '' || Number.isNaN(numericAmount) || numericAmount < 0) {
        return res.status(400).json({ message: 'Amount must be a valid positive number' });
      }

      const cat = await findCategory(categoryCode);
      if (!cat) return res.status(404).json({ message: `${label} category not found in DB` });

      const existingCount = await FeeStructure.countDocuments({
        category: cat._id,
        department: null,
        year: null,
      });
      if (existingCount > 0) {
        return res
          .status(409)
          .json({ message: `${label} is already set. Please edit the existing record.` });
      }

      const created = await FeeStructure.create({
        category: cat._id,
        department: null,
        year: null,
        amount: numericAmount,
        description: (description || defaultDescription).trim(),
      });

      res.status(201).json(created);
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  });

  // PUT /api/fees/hostel/:id | /api/fees/bus/:id
  router.put(`/${pathPrefix}/:id`, async (req, res) => {
    try {
      const { amount, description } = req.body;
      const numericAmount = Number(amount);
      if (amount === undefined || amount === '' || Number.isNaN(numericAmount) || numericAmount < 0) {
        return res.status(400).json({ message: 'Amount must be a valid positive number' });
      }

      const updated = await FeeStructure.findByIdAndUpdate(
        req.params.id,
        {
          amount: numericAmount,
          description: (description || defaultDescription).trim(),
        },
        { new: true, runValidators: true }
      );

      if (!updated) {
        return res.status(404).json({ message: `${label} record not found` });
      }

      res.json(updated);
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  });

  // DELETE /api/fees/hostel/:id | /api/fees/bus/:id
  router.delete(`/${pathPrefix}/:id`, async (req, res) => {
    try {
      const deleted = await FeeStructure.findByIdAndDelete(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: `${label} record not found` });
      }
      res.json({ message: `${label} deleted`, id: req.params.id });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  });
}

registerDeptYearRoutes('tuition', 'TUITION', 'Tuition Fee');
registerDeptYearRoutes('exam', 'EXAM', 'Exam Fee');
registerCommonFeeRoutes('hostel', 'HOSTEL', 'Hostel Fee', 'Common Hostel Fee');
registerCommonFeeRoutes('bus', 'BUS', 'Bus Fee', 'Common College Bus Fee');

// Generic dynamic routes for ANY fee category in fee_categories (e.g. BOOK, LAB, LIBRARY)
router.get('/structures/:code', async (req, res) => {
  try {
    const cat = await findCategory(req.params.code);
    if (!cat) return res.json([]);
    const docs = await FeeStructure.find({ category: cat._id })
      .populate(DEPT_YEAR_POPULATE)
      .sort({ createdAt: -1 });
    res.json(cat.scope === 'dept_year' ? docs.map(formatDeptYearFee) : docs);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch fee structures', error: error.message });
  }
});

router.post('/structures/:code/bulk', async (req, res) => {
  try {
    const { departments, years, amount } = req.body;
    if (!Array.isArray(departments) || departments.length === 0) {
      return res.status(400).json({ message: 'Select at least one department' });
    }
    if (!Array.isArray(years) || years.length === 0) {
      return res.status(400).json({ message: 'Select at least one year' });
    }
    const numericAmount = Number(amount);
    if (amount === undefined || amount === '' || Number.isNaN(numericAmount) || numericAmount < 0) {
      return res.status(400).json({ message: 'Amount must be a valid positive number' });
    }

    const cat = await findCategory(req.params.code);
    if (!cat) return res.status(404).json({ message: 'Fee category not found in DB' });

    const [deptDocs, yearDocs] = await Promise.all([
      Department.find({ code: { $in: departments.map((c) => String(c).trim().toUpperCase()) } }),
      StudyYear.find({ value: { $in: years.map((y) => String(y).trim()) } }),
    ]);

    const createdDocs = [];
    let skipped = 0;

    for (const deptDoc of deptDocs) {
      for (const yearDoc of yearDocs) {
        const exists = await FeeStructure.exists({
          category: cat._id,
          department: deptDoc._id,
          year: yearDoc._id,
        });
        if (exists) {
          skipped += 1;
          continue;
        }
        const created = await FeeStructure.create({
          category: cat._id,
          department: deptDoc._id,
          year: yearDoc._id,
          amount: numericAmount,
          description: cat.name,
        });
        const populated = await FeeStructure.findById(created._id).populate(DEPT_YEAR_POPULATE);
        createdDocs.push(formatDeptYearFee(populated));
      }
    }

    if (createdDocs.length === 0) {
      return res.status(409).json({
        message: `Selected department/year combinations already have ${cat.name} assigned`,
      });
    }

    res.status(201).json({ created: createdDocs, skipped });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.post('/structures/:code', async (req, res) => {
  try {
    const { amount, description } = req.body;
    const numericAmount = Number(amount);
    if (amount === undefined || amount === '' || Number.isNaN(numericAmount) || numericAmount < 0) {
      return res.status(400).json({ message: 'Amount must be a valid positive number' });
    }
    const cat = await findCategory(req.params.code);
    if (!cat) return res.status(404).json({ message: 'Fee category not found in DB' });

    const existingCount = await FeeStructure.countDocuments({
      category: cat._id,
      department: null,
      year: null,
    });
    if (existingCount > 0) {
      return res
        .status(409)
        .json({ message: `${cat.name} is already set. Please edit the existing record.` });
    }

    const created = await FeeStructure.create({
      category: cat._id,
      department: null,
      year: null,
      amount: numericAmount,
      description: (description || `Common ${cat.name}`).trim(),
    });
    res.status(201).json(created);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.put('/structures/:id', async (req, res) => {
  try {
    const { amount, description } = req.body;
    const numericAmount = Number(amount);
    if (amount === undefined || amount === '' || Number.isNaN(numericAmount) || numericAmount < 0) {
      return res.status(400).json({ message: 'Amount must be a valid positive number' });
    }
    const update = {
      amount: numericAmount,
      updatedBy: req.user?.userId || 'SYSTEM',
    };
    if (description !== undefined) update.description = String(description).trim();

    const updated = await FeeStructure.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    }).populate(DEPT_YEAR_POPULATE);

    if (!updated) return res.status(404).json({ message: 'Fee record not found' });
    res.json(updated.department ? formatDeptYearFee(updated) : updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/structures/:id', async (req, res) => {
  try {
    const deleted = await FeeStructure.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Fee record not found' });
    res.json({ message: 'Fee record deleted', id: req.params.id });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// GET /api/fees/summary?department=MCA&year=1st%20Year - read from fee_summaries collection
router.get('/summary', async (req, res) => {
  try {
    const { department, year } = req.query;
    const emptyResponse = {
      totalStudents: 0,
      totalFee: 0,
      totalPaid: 0,
      totalPending: 0,
      paidCount: 0,
      partialCount: 0,
      pendingCount: 0,
    };

    await refreshFeeSummaries();

    let key = 'overall';
    if (department && year) {
      const [deptDoc, yearDoc] = await Promise.all([
        Department.findOne({ code: String(department).trim().toUpperCase() }),
        StudyYear.findOne({ value: String(year).trim() }),
      ]);
      if (!deptDoc || !yearDoc) return res.json(emptyResponse);
      key = `dy:${deptDoc._id}:${yearDoc._id}`;
    } else if (department) {
      const deptDoc = await Department.findOne({ code: String(department).trim().toUpperCase() });
      if (!deptDoc) return res.json(emptyResponse);
      key = `dept:${deptDoc._id}`;
    } else if (year) {
      const yearDoc = await StudyYear.findOne({ value: String(year).trim() });
      if (!yearDoc) return res.json(emptyResponse);
      const docs = await FeeSummary.find({ scope: 'dept_year', year: yearDoc._id });
      const totals = docs.reduce(
        (acc, d) => ({
          totalStudents: acc.totalStudents + d.totalStudents,
          totalFee: acc.totalFee + d.totalFee,
          totalPaid: acc.totalPaid + d.totalPaid,
          totalPending: acc.totalPending + d.totalPending,
          paidCount: acc.paidCount + d.paidCount,
          partialCount: acc.partialCount + d.partialCount,
          pendingCount: acc.pendingCount + d.pendingCount,
        }),
        { ...emptyResponse }
      );
      return res.json(totals);
    }

    const summary = await FeeSummary.findOne({ key });
    if (!summary) return res.json(emptyResponse);

    res.json({
      totalStudents: summary.totalStudents,
      totalFee: summary.totalFee,
      totalPaid: summary.totalPaid,
      totalPending: summary.totalPending,
      paidCount: summary.paidCount,
      partialCount: summary.partialCount,
      pendingCount: summary.pendingCount,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to compute fee summary', error: error.message });
  }
});

// GET /api/fees/category-summary?department=MCA&year=1st%20Year - separated category totals & student strength
router.get('/category-summary', async (req, res) => {
  try {
    const { department, year } = req.query;
    const match = {};

    if (department) {
      const deptDoc = await Department.findOne({ code: String(department).trim().toUpperCase() });
      if (!deptDoc) {
        return res.json({
          tuition: { studentCount: 0, totalFee: 0, totalPaid: 0, totalPending: 0 },
          exam: { studentCount: 0, totalFee: 0, totalPaid: 0, totalPending: 0 },
          hostel: { studentCount: 0, totalFee: 0, totalPaid: 0, totalPending: 0 },
          bus: { studentCount: 0, totalFee: 0, totalPaid: 0, totalPending: 0 },
        });
      }
      match.department = deptDoc._id;
    }

    if (year) {
      const yearDoc = await StudyYear.findOne({ value: String(year).trim() });
      if (!yearDoc) {
        return res.json({
          tuition: { studentCount: 0, totalFee: 0, totalPaid: 0, totalPending: 0 },
          exam: { studentCount: 0, totalFee: 0, totalPaid: 0, totalPending: 0 },
          hostel: { studentCount: 0, totalFee: 0, totalPaid: 0, totalPending: 0 },
          bus: { studentCount: 0, totalFee: 0, totalPaid: 0, totalPending: 0 },
        });
      }
      match.year = yearDoc._id;
    }

    const fees = await StudentFee.find(match);
    const categories = {
      tuition: { studentCount: 0, totalFee: 0, totalPaid: 0, totalPending: 0 },
      exam: { studentCount: 0, totalFee: 0, totalPaid: 0, totalPending: 0 },
      hostel: { studentCount: 0, totalFee: 0, totalPaid: 0, totalPending: 0 },
      bus: { studentCount: 0, totalFee: 0, totalPaid: 0, totalPending: 0 },
    };

    const keyMap = [
      { feeKey: 'examFee', catKey: 'exam' },
      { feeKey: 'tuitionFee', catKey: 'tuition' },
      { feeKey: 'hostelFee', catKey: 'hostel' },
      { feeKey: 'busFee', catKey: 'bus' },
    ];

    for (const fee of fees) {
      let remaining = Number(fee.paidAmount || 0);
      for (const { feeKey, catKey } of keyMap) {
        const due = Number(fee[feeKey] || 0);
        if (due <= 0) continue;
        const paid = Math.min(remaining, due);
        remaining -= paid;
        categories[catKey].studentCount += 1;
        categories[catKey].totalFee += due;
        categories[catKey].totalPaid += paid;
        categories[catKey].totalPending += Math.max(due - paid, 0);
      }
    }

    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: 'Failed to compute category summary', error: error.message });
  }
});

// GET /api/fees/student/:studentId - sync & return applicable fees (including dynamic categories)
router.get('/student/:studentId', async (req, res) => {
  try {
    const synced = await syncStudentFee(req.params.studentId);
    if (!synced) {
      return res.status(404).json({ message: 'Student not found' });
    }
    const populated = await StudentFee.findById(synced._id)
      .populate('department', 'code name')
      .populate('year', 'label value');

    // Also load any extra dynamic categories (e.g. BOOK, LAB, LIBRARY) from fee_categories
    const extraCats = await FeeCategory.find({
      code: { $nin: ['TUITION', 'EXAM', 'HOSTEL', 'BUS'] },
    }).sort({ sortOrder: 1, name: 1 });

    const extraFees = [];
    let extraTotal = 0;
    for (const cat of extraCats) {
      const query =
        cat.scope === 'dept_year'
          ? { category: cat._id, department: populated.department?._id, year: populated.year?._id }
          : { category: cat._id, department: null, year: null };
      const fsDoc = await FeeStructure.findOne(query);
      if (fsDoc && Number(fsDoc.amount) > 0) {
        extraFees.push({
          key: `cat_${cat.code.toLowerCase()}`,
          code: cat.code,
          label: cat.name,
          amount: Number(fsDoc.amount),
        });
        extraTotal += Number(fsDoc.amount);
      }
    }

    res.json({
      _id: populated._id,
      student: populated.student,
      department: populated.department?.code || '',
      year: populated.year?.value || '',
      tuitionFee: populated.tuitionFee,
      examFee: populated.examFee,
      hostelFee: populated.hostelFee,
      busFee: populated.busFee,
      extraFees,
      totalFee: Number(populated.totalFee || 0) + extraTotal,
      paidAmount: populated.paidAmount || 0,
      paidItems: populated.paidItems || {},
      paymentStatus: populated.paymentStatus || 'Pending',
      updatedAt: populated.updatedAt,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch student fees', error: error.message });
  }
});

// POST /api/fees/student/:studentId/pay - record online payment (category or custom amount)
router.post('/student/:studentId/pay', async (req, res) => {
  try {
    const { mode = 'category', items = [], amount } = req.body;
    const validOrder = ['examFee', 'tuitionFee', 'hostelFee', 'busFee'];

    const current = await syncStudentFee(req.params.studentId);
    if (!current) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const totalFee = Number(current.totalFee || 0);
    const alreadyPaid = Number(current.paidAmount || 0);
    const pendingAmount = Math.max(totalFee - alreadyPaid, 0);

    if (pendingAmount <= 0) {
      return res.status(400).json({ message: 'All fees are already paid' });
    }

    const itemPending = {};
    let rem = alreadyPaid;
    for (const key of validOrder) {
      const due = Number(current[key] || 0);
      if (due <= 0) {
        itemPending[key] = 0;
        continue;
      }
      const covered = Math.min(rem, due);
      itemPending[key] = due - covered;
      rem -= covered;
    }

    let payAmount = Number(amount);

    if (mode === 'category') {
      const selectedKeys = Array.isArray(items)
        ? items.filter((key) => validOrder.includes(key) && itemPending[key] > 0)
        : [];
      if (selectedKeys.length === 0) {
        return res.status(400).json({ message: 'Select at least one unpaid fee category' });
      }
      if (!Number.isFinite(payAmount) || payAmount <= 0) {
        payAmount = selectedKeys.reduce((sum, key) => sum + itemPending[key], 0);
      }
    } else if (!Number.isFinite(payAmount) || payAmount <= 0) {
      return res.status(400).json({ message: 'Enter a valid payment amount greater than ₹0' });
    }

    if (payAmount > pendingAmount) {
      return res.status(400).json({
        message: `Payment amount (₹${payAmount.toLocaleString(
          'en-IN'
        )}) exceeds pending total fee (₹${pendingAmount.toLocaleString('en-IN')})`,
      });
    }

    const allocationOrder =
      mode === 'category' && Array.isArray(items)
        ? [
            ...items.filter((k) => validOrder.includes(k)),
            ...validOrder.filter((k) => !items.includes(k)),
          ]
        : validOrder;

    const coveredItems = [];
    let toAllocate = payAmount;
    for (const key of allocationOrder) {
      const due = itemPending[key] || 0;
      if (due <= 0 || toAllocate <= 0) continue;
      const applied = Math.min(toAllocate, due);
      if (applied > 0) {
        coveredItems.push(key);
        toAllocate -= applied;
      }
    }

    const now = new Date();
    const dateStr = now.toLocaleDateString('en-IN');
    const timeStr = now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const transactionId = `TXN${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const payment = await Payment.create({
      student: current.student,
      userId: req.body.userId || String(current.student),
      date: dateStr,
      time: timeStr,
      items: coveredItems,
      amount: payAmount,
      method: req.body.method || 'Online',
      transactionId,
    });

    const updated = await syncStudentFee(req.params.studentId);
    res.status(201).json({
      message: 'Payment successful',
      payment,
      fees: {
        tuitionFee: updated.tuitionFee,
        examFee: updated.examFee,
        hostelFee: updated.hostelFee,
        busFee: updated.busFee,
        totalFee: updated.totalFee,
        paidAmount: updated.paidAmount,
        paidItems: updated.paidItems,
        paymentStatus: updated.paymentStatus,
      },
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// GET /api/fees/student/:studentId/payments - payment history for a student
router.get('/student/:studentId/payments', async (req, res) => {
  try {
    const payments = await Payment.find({ student: req.params.studentId })
      .sort({ createdAt: -1 })
      .select('date time amount method transactionId createdAt');
    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch payment history', error: error.message });
  }
});

export default router;
