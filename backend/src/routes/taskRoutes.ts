import { Router } from 'express';
import {
  createTask,
  getAllTasks,
  getMyTasks,
  updateTaskStatus,
} from '../controllers/taskController';
import { authenticateToken, authorizeManagerOrAdmin } from '../middlewares/authMiddleware';

const router = Router();

// Employee (Protected): View assigned tasks & update status
router.get('/my-tasks', authenticateToken, getMyTasks);
router.put('/:id/status', authenticateToken, updateTaskStatus);

// Manager / Admin (Protected): Create task & list all tasks
router.post('/', authenticateToken, authorizeManagerOrAdmin, createTask);
router.get('/', authenticateToken, authorizeManagerOrAdmin, getAllTasks);

export default router;
