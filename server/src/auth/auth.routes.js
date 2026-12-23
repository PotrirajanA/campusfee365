import { Router } from 'express';
import Staff from '../staff/staff.model.js';
import Student from '../students/student.model.js';
import { verifyPassword } from '../utils/password.js';
import { signToken } from '../utils/jwt.js';

const router = Router();

// Default bootstrap admin credentials
const DEFAULT_ADMIN = {
  userId: 'admin',
  email: 'admin@smartcampus365.com',
  password: 'admin123',
};

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const rawUserId = String(req.body.userId || '').trim();
    const password = String(req.body.password || '');

    if (!rawUserId || !password) {
      return res.status(400).json({ message: 'User ID / Email and password are required' });
    }

    const lowerInput = rawUserId.toLowerCase();
    const upperInput = rawUserId.toUpperCase();

    // 1. Default admin login
    if (
      (lowerInput === DEFAULT_ADMIN.userId || lowerInput === DEFAULT_ADMIN.email) &&
      password === DEFAULT_ADMIN.password
    ) {
      const userPayload = {
        userId: 'admin',
        name: 'SYSTEM ADMIN',
        email: DEFAULT_ADMIN.email,
        role: 'ADMIN',
        userType: 'admin',
      };
      return res.json({
        ...userPayload,
        token: signToken({ sub: 'admin', userId: 'admin', role: 'ADMIN', userType: 'admin' }),
      });
    }

    // 2. Staff login (by username, staffId, or email)
    const staff = await Staff.findOne({
      $or: [{ username: upperInput }, { staffId: upperInput }, { email: lowerInput }],
    })
      .select('+password')
      .populate('role', 'value label');

    if (staff) {
      const valid = verifyPassword(password, staff.password);
      if (!valid) {
        return res.status(401).json({ message: 'Invalid User ID / Email or Password' });
      }
      const roleValue = staff.role?.value || 'STAFF';
      return res.json({
        _id: staff._id,
        userId: staff.staffId,
        username: staff.username,
        name: staff.name,
        email: staff.email,
        role: roleValue,
        roleLabel: staff.role?.label || roleValue,
        userType: 'staff',
        token: signToken({
          sub: String(staff._id),
          userId: staff.staffId,
          role: roleValue,
          userType: 'staff',
        }),
      });
    }

    // 3. Student login (by username, rollNo, or email)
    const student = await Student.findOne({
      $or: [{ username: upperInput }, { rollNo: upperInput }, { email: lowerInput }],
    })
      .select('+password')
      .populate('department', 'code name')
      .populate('joiningYear', 'label value')
      .populate('year', 'label value')
      .populate('residenceType', 'label value')
      .populate('busType', 'label value');

    if (student) {
      const valid = verifyPassword(password, student.password);
      if (!valid) {
        return res.status(401).json({ message: 'Invalid User ID / Email or Password' });
      }
      return res.json({
        _id: student._id,
        userId: student.rollNo,
        username: student.username,
        name: student.name,
        email: student.email,
        phone: student.phone,
        department: student.department?.code || '',
        departmentName: student.department?.name || '',
        joiningYear: student.joiningYear?.value || '',
        year: student.year?.value || '',
        residenceType: student.residenceType?.value || '',
        busType: student.busType?.value || '',
        role: 'STUDENT',
        userType: 'student',
        token: signToken({
          sub: String(student._id),
          userId: student.rollNo,
          role: 'STUDENT',
          userType: 'student',
        }),
      });
    }

    return res.status(401).json({ message: 'Invalid User ID / Email or Password' });
  } catch (error) {
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

export default router;
