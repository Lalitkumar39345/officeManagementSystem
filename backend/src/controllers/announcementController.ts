import { Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import pool from '../config/db';
import { AuthenticatedRequest, IAnnouncementRow } from '../models/types';

// POST /api/announcements (Admin only: Broadcast message to all employees, managers, or everyone)
export const createAnnouncement = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const adminId = req.user?.id;
    const adminName = req.user?.name || 'Administrator';
    const { title, message, target_role = 'all', priority = 'normal' } = req.body;

    if (!title || !message) {
      res.status(400).json({
        success: false,
        message: 'Title and message are required for announcement.',
      });
      return;
    }

    if (!['all', 'employee', 'manager'].includes(target_role)) {
      res.status(400).json({
        success: false,
        message: 'target_role must be "all", "employee", or "manager".',
      });
      return;
    }

    // 1. Insert announcement record
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO announcements (sender_id, title, message, target_role, priority) VALUES (?, ?, ?, ?, ?)',
      [adminId, title.trim(), message.trim(), target_role, priority]
    );

    const announcementId = result.insertId;

    // 2. Query target recipients
    let query = '';
    let params: any[] = [];

    if (target_role === 'employee') {
      query = "SELECT id, name FROM users WHERE role = 'employee'";
    } else if (target_role === 'manager') {
      query = "SELECT id, name FROM users WHERE role = 'manager'";
    } else {
      // 'all' -> all users in the organization except the admin sender
      query = 'SELECT id, name FROM users WHERE id != ?';
      params = [adminId];
    }

    const [recipients] = await pool.query<RowDataPacket[]>(query, params);

    // 3. Bulk insert instant notifications for all recipients
    if (recipients.length > 0) {
      const notifTitle =
        priority === 'urgent'
          ? `🚨 [URGENT ANNOUNCEMENT] ${title.trim()}`
          : priority === 'important'
          ? `⭐ [IMPORTANT] ${title.trim()}`
          : `📢 [Admin Announcement] ${title.trim()}`;

      const notifMessage = message.trim();
      const notifType = 'system';
      const notifLink = '/dashboard';

      const notificationValues = recipients.map((user) => [
        user.id,
        notifTitle,
        notifMessage,
        notifType,
        notifLink,
      ]);

      await pool.query(
        'INSERT INTO notifications (user_id, title, message, type, link) VALUES ?',
        [notificationValues]
      );
    }

    const targetLabel =
      target_role === 'employee'
        ? 'All Employees'
        : target_role === 'manager'
        ? 'All Managers'
        : 'Whole Organization (Everyone)';

    res.status(201).json({
      success: true,
      message: `Broadcast sent to ${targetLabel} successfully (${recipients.length} recipients notified).`,
      data: {
        id: announcementId,
        sender_id: adminId,
        sender_name: adminName,
        title,
        message,
        target_role,
        priority,
        recipients_count: recipients.length,
      },
    });
  } catch (error: any) {
    console.error('Error creating announcement broadcast:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// GET /api/announcements (Fetch announcements visible to user role)
export const getAnnouncements = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userRole = req.user?.role;

    let targetFilter = "('all')";
    if (userRole === 'admin') {
      targetFilter = "('all', 'employee', 'manager')";
    } else if (userRole === 'manager') {
      targetFilter = "('all', 'manager')";
    } else if (userRole === 'employee') {
      targetFilter = "('all', 'employee')";
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT 
        a.id, 
        a.sender_id, 
        a.title, 
        a.message, 
        a.target_role, 
        a.priority, 
        a.created_at,
        u.name AS sender_name,
        u.email AS sender_email
       FROM announcements a
       JOIN users u ON a.sender_id = u.id
       WHERE a.target_role IN ${targetFilter}
       ORDER BY a.created_at DESC
       LIMIT 30`
    );

    res.status(200).json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error: any) {
    console.error('Error fetching announcements:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// DELETE /api/announcements/:id (Admin only)
export const deleteAnnouncement = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM announcements WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ success: false, message: 'Announcement not found.' });
      return;
    }

    res.status(200).json({ success: true, message: 'Announcement deleted successfully.' });
  } catch (error: any) {
    console.error('Error deleting announcement:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
