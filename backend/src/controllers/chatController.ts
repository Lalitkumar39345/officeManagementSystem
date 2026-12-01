import { Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import pool from '../config/db';
import { AuthenticatedRequest, IMessageRow, IUserRow } from '../models/types';
import { createNotification } from '../services/notificationService';

// GET /api/chat/conversations
// Returns contacts list with last message snippet, timestamp, and unread count
export const getConversations = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const currentUserId = req.user?.id;
    if (!currentUserId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    // Query all other users with their most recent message with current user and unread count
    const [users] = await pool.query<RowDataPacket[]>(
      `SELECT 
        u.id, 
        u.name, 
        u.email, 
        u.role, 
        u.department,
        (
          SELECT m.message 
          FROM messages m 
          WHERE (m.sender_id = u.id AND m.receiver_id = ?) 
             OR (m.sender_id = ? AND m.receiver_id = u.id)
          ORDER BY m.created_at DESC 
          LIMIT 1
        ) AS last_message,
        (
          SELECT m.created_at 
          FROM messages m 
          WHERE (m.sender_id = u.id AND m.receiver_id = ?) 
             OR (m.sender_id = ? AND m.receiver_id = u.id)
          ORDER BY m.created_at DESC 
          LIMIT 1
        ) AS last_message_time,
        (
          SELECT COUNT(*) 
          FROM messages m 
          WHERE m.sender_id = u.id 
            AND m.receiver_id = ? 
            AND m.is_read = 0
        ) AS unread_count
      FROM users u
      WHERE u.id != ?
      ORDER BY 
        CASE 
          WHEN last_message_time IS NOT NULL THEN 0 
          ELSE 1 
        END,
        last_message_time DESC,
        CASE 
          WHEN u.role = 'admin' THEN 1 
          WHEN u.role = 'manager' THEN 2 
          ELSE 3 
        END,
        u.name ASC`,
      [currentUserId, currentUserId, currentUserId, currentUserId, currentUserId, currentUserId]
    );

    res.status(200).json({ success: true, data: users });
  } catch (error: any) {
    console.error('Error fetching chat conversations:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// GET /api/chat/messages/:otherUserId
// Returns conversation history between current user and specified user
export const getMessages = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const currentUserId = req.user?.id;
    const { otherUserId } = req.params;

    if (!currentUserId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    // Fetch messages thread
    const [messages] = await pool.query<IMessageRow[]>(
      `SELECT 
        m.id, 
        m.sender_id, 
        m.receiver_id, 
        m.message, 
        m.is_read, 
        m.created_at,
        s.name AS sender_name,
        s.role AS sender_role,
        r.name AS receiver_name,
        r.role AS receiver_role
      FROM messages m
      JOIN users s ON m.sender_id = s.id
      JOIN users r ON m.receiver_id = r.id
      WHERE (m.sender_id = ? AND m.receiver_id = ?)
         OR (m.sender_id = ? AND m.receiver_id = ?)
      ORDER BY m.created_at ASC`,
      [currentUserId, otherUserId, otherUserId, currentUserId]
    );

    // Automatically mark unread messages from other user as read
    await pool.query(
      'UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0',
      [otherUserId, currentUserId]
    );

    res.status(200).json({ success: true, count: messages.length, data: messages });
  } catch (error: any) {
    console.error('Error fetching chat messages:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// POST /api/chat/messages
// Sends a new message from current user to receiver
export const sendMessage = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const currentUserId = req.user?.id;
    const { receiver_id, message } = req.body;

    if (!currentUserId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    if (!receiver_id || !message || message.trim() === '') {
      res.status(400).json({
        success: false,
        message: 'receiver_id and message are required.',
      });
      return;
    }

    // Verify receiver exists
    const [receiverCheck] = await pool.query<IUserRow[]>(
      'SELECT id, name, role FROM users WHERE id = ?',
      [receiver_id]
    );

    if (receiverCheck.length === 0) {
      res.status(404).json({ success: false, message: 'Receiver user not found.' });
      return;
    }

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO messages (sender_id, receiver_id, message, is_read) VALUES (?, ?, ?, 0)',
      [currentUserId, receiver_id, message.trim()]
    );

    // Send notification to receiver
    const senderName = req.user?.name || 'Someone';
    const receiverRole = receiverCheck[0].role;
    const chatLink =
      receiverRole === 'admin'
        ? '/admin/chat'
        : receiverRole === 'manager'
        ? '/manager/chat'
        : '/chat';

    await createNotification(
      Number(receiver_id),
      `New Message from ${senderName}`,
      message.trim().length > 60 ? `${message.trim().substring(0, 57)}...` : message.trim(),
      'message',
      chatLink
    );

    const [createdMsgRows] = await pool.query<IMessageRow[]>(
      `SELECT 
        m.id, 
        m.sender_id, 
        m.receiver_id, 
        m.message, 
        m.is_read, 
        m.created_at,
        s.name AS sender_name,
        s.role AS sender_role
      FROM messages m
      JOIN users s ON m.sender_id = s.id
      WHERE m.id = ?`,
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Message sent successfully.',
      data: createdMsgRows[0],
    });
  } catch (error: any) {
    console.error('Error sending message:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// PUT /api/chat/messages/read/:senderId
// Explicitly mark all messages from a sender as read
export const markMessagesAsRead = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const currentUserId = req.user?.id;
    const { senderId } = req.params;

    if (!currentUserId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    await pool.query(
      'UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0',
      [senderId, currentUserId]
    );

    res.status(200).json({ success: true, message: 'Messages marked as read.' });
  } catch (error: any) {
    console.error('Error marking messages as read:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
