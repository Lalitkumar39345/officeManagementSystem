import { Router } from 'express';
import {
  getConversations,
  getMessages,
  sendMessage,
  markMessagesAsRead,
} from '../controllers/chatController';
import { authenticateToken } from '../middlewares/authMiddleware';

const router = Router();

// All chat routes require authentication (Employee, Manager, or Admin)
router.use(authenticateToken);

// Get contact list with last message snippet & unread count
router.get('/conversations', getConversations);

// Get message history with a specific user
router.get('/messages/:otherUserId', getMessages);

// Send message to another user
router.post('/messages', sendMessage);

// Mark conversation from specific user as read
router.put('/messages/read/:senderId', markMessagesAsRead);

export default router;
