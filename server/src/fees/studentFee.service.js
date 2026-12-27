import Student from '../students/student.model.js';
import FeeCategory from './feeCategory.model.js';
import FeeStructure from './feeStructure.model.js';
import StudentFee from './studentFee.model.js';
import Payment from './payment.model.js';
import { refreshFeeSummaries } from './feeSummary.service.js';

export async function syncStudentFee(studentId) {
  const student = await Student.findById(studentId)
    .populate('department', 'code name')
    .populate('joiningYear', 'label value')
    .populate('year', 'label value')
    .populate('residenceType', 'value')
    .populate('busType', 'value');

  if (!student) return null;

  const categories = await FeeCategory.find();
  const catByCode = Object.fromEntries(categories.map((c) => [c.code, c._id]));

  const [tuitionDoc, examDoc, hostelDoc, busDoc] = await Promise.all([
    catByCode.TUITION
      ? FeeStructure.findOne({
          category: catByCode.TUITION,
          department: student.department?._id,
          year: student.year?._id,
        })
      : null,
    catByCode.EXAM
      ? FeeStructure.findOne({
          category: catByCode.EXAM,
          department: student.department?._id,
          year: student.year?._id,
        })
      : null,
    catByCode.HOSTEL
      ? FeeStructure.findOne({ category: catByCode.HOSTEL, department: null, year: null })
      : null,
    catByCode.BUS
      ? FeeStructure.findOne({ category: catByCode.BUS, department: null, year: null })
      : null,
  ]);

  const residenceValue = student.residenceType?.value || '';
  const busValue = student.busType?.value || '';

  const tuitionFee = tuitionDoc?.amount || 0;
  const examFee = examDoc?.amount || 0;
  const hostelFee = residenceValue === 'Hosteler' ? hostelDoc?.amount || 0 : 0;
  const busFee =
    residenceValue === 'Day Scholar' && busValue === 'College Bus'
      ? busDoc?.amount || 0
      : 0;
  const totalFee = tuitionFee + examFee + hostelFee + busFee;

  const paymentDocs = await Payment.find({ student: student._id }, { amount: 1 });
  let paidAmount = 0;
  for (const pay of paymentDocs) {
    paidAmount += Number(pay.amount || 0);
  }

  // Auto-allocate paidAmount across applicable fees in priority order
  const feeAmounts = { examFee, tuitionFee, hostelFee, busFee };
  const paidItems = {
    tuitionFee: false,
    examFee: false,
    hostelFee: false,
    busFee: false,
  };
  let remaining = paidAmount;
  for (const key of ['examFee', 'tuitionFee', 'hostelFee', 'busFee']) {
    const due = feeAmounts[key];
    if (due > 0 && remaining >= due) {
      paidItems[key] = true;
      remaining -= due;
    } else if (due > 0 && remaining > 0) {
      remaining = 0;
    }
  }

  let paymentStatus = 'Pending';
  if (totalFee > 0 && paidAmount >= totalFee) {
    paymentStatus = 'Paid';
  } else if (paidAmount > 0) {
    paymentStatus = 'Partial';
  }

  const feeRecord = await StudentFee.findOneAndUpdate(
    { student: student._id },
    {
      student: student._id,
      department: student.department?._id,
      year: student.year?._id,
      tuitionFee,
      examFee,
      hostelFee,
      busFee,
      totalFee,
      paidAmount,
      paidItems,
      paymentStatus,
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  await refreshFeeSummaries();

  return feeRecord;
}
