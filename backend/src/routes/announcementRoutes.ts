import { Router } from 'express';
import {
  createAnnouncement,
  getAnnouncements,
  deleteAnnouncement,
} from '../controllers/announcementController';
import { authenticateToken, authorizeAdmin } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticateToken);

// All authenticated users can view announcements targeted to their role
router.get('/', getAnnouncements);

// Only Admin can broadcast messages to All Employees, All Managers, or Whole Organization
router.post('/', authorizeAdmin, createAnnouncement);

// Only Admin can delete announcements
router.delete('/:id', authorizeAdmin, deleteAnnouncement);

export default router;
