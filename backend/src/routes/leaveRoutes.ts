import { Router } from 'express';
import {
  applyLeave,
  getMyLeaves,
  getAllLeaves,
  updateLeaveStatus,
} from '../controllers/leaveController';
import { authenticateToken, authorizeManagerOrAdmin } from '../middlewares/authMiddleware';

const router = Router();

// Employee (Protected): Apply for leave & view own requests
router.post('/', authenticateToken, applyLeave);
router.get('/my-leaves', authenticateToken, getMyLeaves);

// Manager / Admin (Protected): View all leaves & approve/reject status
router.get('/', authenticateToken,  authorizeManagerOrAdmin, getAllLeaves);
router.put('/:id/status', authenticateToken, authorizeManagerOrAdmin, updateLeaveStatus);

export default router;
