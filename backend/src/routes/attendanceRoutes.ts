import { Router } from 'express';
import {
  punchAttendance,
  getMyAttendance,
  getAllAttendance,
  getLiveCameras,
} from '../controllers/attendanceController';
import { authenticateToken, authorizeManagerOrAdmin } from '../middlewares/authMiddleware';

const router = Router();

// Employee (Protected): Clock In / Clock Out
router.post('/punch', authenticateToken, punchAttendance);

// Employee (Protected): Get my attendance history & status
router.get('/my-attendance', authenticateToken, getMyAttendance);

// Manager / Admin (Protected): View all employee attendance records
router.get('/all', authenticateToken, authorizeManagerOrAdmin, getAllAttendance);

// Manager / Admin (Protected): View active employee live camera streams
router.get('/live-cameras', authenticateToken, authorizeManagerOrAdmin, getLiveCameras);

export default router;
