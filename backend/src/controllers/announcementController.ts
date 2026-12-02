import { Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import pool from '../config/db';
import { AuthenticatedRequest } from '../models/types';

let dismissalTableReady = false;

const ensureDismissalTable = async (): Promise<void> => {
  if (dismissalTableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS announcement_dismissals (
      id INT AUTO_INCREMENT PRIMARY KEY,
      announcement_id INT NOT NULL,
      user_id INT NOT NULL,
      dismissed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_announcement_user_dismissal (announcement_id, user_id),
      CONSTRAINT fk_dismiss_announcement FOREIGN KEY (announcement_id) REFERENCES announcements (id) ON DELETE CASCADE,
      CONSTRAINT fk_dismiss_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
      INDEX idx_dismiss_user (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  dismissalTableReady = true;
};

const getTargetFilterForRole = (role?: string): string => {
  if (role === 'admin') return "('all', 'employee', 'manager')";
  if (role === 'manager') return "('all', 'manager')";
  if (role === 'employee') return "('all', 'employee')";
  return "('all')";
};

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

// GET /api/announcements (Fetch announcements visible to user role, excluding dismissed ones)
export const getAnnouncements = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    await ensureDismissalTable();

    const userId = req.user?.id;
    const userRole = req.user?.role;
    const includeDismissed = userRole === 'admin' && req.query.includeDismissed === 'true';
    const targetFilter = getTargetFilterForRole(userRole);

    const query = includeDismissed
      ? `SELECT 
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
      : `SELECT 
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
         LEFT JOIN announcement_dismissals ad
           ON a.id = ad.announcement_id AND ad.user_id = ?
         WHERE a.target_role IN ${targetFilter}
           AND ad.id IS NULL
         ORDER BY a.created_at DESC
         LIMIT 30`;

    const params = includeDismissed ? [] : [userId];
    const [rows] = await pool.query<RowDataPacket[]>(query, params);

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

// POST /api/announcements/:id/dismiss (Employee / Manager / Admin: Mark seen & remove from own view)
export const dismissAnnouncement = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    await ensureDismissalTable();

    const userId = req.user?.id;
    const announcementId = Number(req.params.id);

    if (!userId || !announcementId || Number.isNaN(announcementId)) {
      res.status(400).json({ success: false, message: 'Invalid announcement ID.' });
      return;
    }

    const [exists] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM announcements WHERE id = ? LIMIT 1',
      [announcementId]
    );

    if (exists.length === 0) {
      res.status(404).json({ success: false, message: 'Announcement not found.' });
      return;
    }

    await pool.query(
      'INSERT IGNORE INTO announcement_dismissals (announcement_id, user_id) VALUES (?, ?)',
      [announcementId, userId]
    );

    res.status(200).json({
      success: true,
      message: 'Announcement removed from your notice board.',
    });
  } catch (error: any) {
    console.error('Error dismissing announcement:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// POST /api/announcements/dismiss-all (Remove all currently visible announcements from own view)
export const dismissAllAnnouncements = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    await ensureDismissalTable();

    const userId = req.user?.id;
    const targetFilter = getTargetFilterForRole(req.user?.role);

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    await pool.query(
      `INSERT IGNORE INTO announcement_dismissals (announcement_id, user_id)
       SELECT a.id, ?
       FROM announcements a
       WHERE a.target_role IN ${targetFilter}`,
      [userId]
    );

    res.status(200).json({
      success: true,
      message: 'All announcements removed from your notice board.',
    });
  } catch (error: any) {
    console.error('Error dismissing all announcements:', error);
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
