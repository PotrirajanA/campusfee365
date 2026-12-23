import express from 'express';
import cors from 'cors';
import departmentRoutes from './departments/department.routes.js';
import dropdownRoutes from './dropdowns/dropdown.routes.js';
import studentRoutes from './students/student.routes.js';
import staffRoutes from './staff/staff.routes.js';
import authRoutes from './auth/auth.routes.js';
import feeRoutes from './fees/fee.routes.js';
import { requireAuth } from './middleware/auth.middleware.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000' }));
app.use(express.json());

// Public routes
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});
app.use('/api/auth', authRoutes);

// Protected API routes (JWT required)
app.use('/api/departments', requireAuth, departmentRoutes);
app.use('/api/dropdowns', requireAuth, dropdownRoutes);
app.use('/api/students', requireAuth, studentRoutes);
app.use('/api/staff', requireAuth, staffRoutes);
app.use('/api/fees', requireAuth, feeRoutes);

// Global 404 handler
app.use((_req, res) => {
  res.status(404).json({ message: 'API endpoint not found' });
});

// Global error handler middleware
app.use((err, _req, res, _next) => {
  console.error('Server error:', err.message);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
});

export default app;
