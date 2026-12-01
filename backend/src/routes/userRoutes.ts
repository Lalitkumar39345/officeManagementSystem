import { Router } from 'express';
import {
  getProfile,
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} from '../controllers/userController';
import { authenticateToken, authorizeAdmin, authorizeManagerOrAdmin } from '../middlewares/authMiddleware';

const router = Router();

// Employee, Manager & Admin: Get current user profile
router.get('/profile', authenticateToken, getProfile);

// Manager & Admin: View users list (for team oversight and task assignment)
router.get('/', authenticateToken, authorizeManagerOrAdmin, getAllUsers);
router.get('/:id', authenticateToken, authorizeManagerOrAdmin, getUserById);

// Admin Only: Full User Management CRUD (Create, Update, Delete)
router.post('/', authenticateToken, authorizeAdmin, createUser);
router.put('/:id', authenticateToken, authorizeAdmin, updateUser);
router.delete('/:id', authenticateToken, authorizeAdmin, deleteUser);

export default router;
