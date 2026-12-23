import StudentFee from './studentFee.model.js';
import FeeSummary from './feeSummary.model.js';

function emptyBucket(key, scope, department = null, year = null, departmentCode = '', yearValue = '') {
  return {
    key,
    scope,
    department,
    year,
    departmentCode,
    yearValue,
    totalStudents: 0,
    totalFee: 0,
    totalPaid: 0,
    totalPending: 0,
    paidCount: 0,
    partialCount: 0,
    pendingCount: 0,
  };
}

function addFeeToBucket(bucket, fee) {
  const total = Number(fee.totalFee || 0);
  const paid = Number(fee.paidAmount || 0);
  const pending = Math.max(total - paid, 0);

  bucket.totalStudents += 1;
  bucket.totalFee += total;
  bucket.totalPaid += paid;
  bucket.totalPending += pending;

  if (fee.paymentStatus === 'Paid') bucket.paidCount += 1;
  else if (fee.paymentStatus === 'Partial') bucket.partialCount += 1;
  else bucket.pendingCount += 1;
}

export async function refreshFeeSummaries() {
  const allFees = await StudentFee.find()
    .populate('department', 'code')
    .populate('year', 'value');

  const buckets = new Map();
  const overall = emptyBucket('overall', 'overall');
  buckets.set('overall', overall);

  for (const fee of allFees) {
    addFeeToBucket(overall, fee);

    const deptId = fee.department?._id || null;
    const deptCode = fee.department?.code || '';
    const yearId = fee.year?._id || null;
    const yearValue = fee.year?.value || '';

    if (deptId) {
      const deptKey = `dept:${deptId}`;
      if (!buckets.has(deptKey)) {
        buckets.set(deptKey, emptyBucket(deptKey, 'department', deptId, null, deptCode, ''));
      }
      addFeeToBucket(buckets.get(deptKey), fee);
    }

    if (deptId && yearId) {
      const dyKey = `dy:${deptId}:${yearId}`;
      if (!buckets.has(dyKey)) {
        buckets.set(dyKey, emptyBucket(dyKey, 'dept_year', deptId, yearId, deptCode, yearValue));
      }
      addFeeToBucket(buckets.get(dyKey), fee);
    }
  }

  const activeKeys = Array.from(buckets.keys());
  await Promise.all([
    ...Array.from(buckets.values()).map((bucket) =>
      FeeSummary.findOneAndUpdate({ key: bucket.key }, bucket, {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      })
    ),
    FeeSummary.deleteMany({ key: { $nin: activeKeys } }),
  ]);

  return overall;
}
