import express from 'express';
import cors from 'cors';
import departmentRoutes from './departments/department.routes.js';
import dropdownRoutes from './dropdowns/dropdown.routes.js';
import studentRoutes from './students/student.routes.js';
import staffRoutes from './staff/staff.routes.js';
import authRoutes from './auth/auth.routes.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000' }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/departments', departmentRoutes);
app.use('/api/dropdowns', dropdownRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/auth', authRoutes);

export default app;
