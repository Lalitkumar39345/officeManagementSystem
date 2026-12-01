import pool from '../config/db';
import { NotificationType } from '../models/types';

export const createNotification = async (
  userId: number,
  title: string,
  message: string,
  type: NotificationType = 'system',
  link: string | null = null
): Promise<void> => {
  try {
    await pool.query(
      'INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)',
      [userId, title, message, type, link]
    );
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
};

export const notifyRole = async (
  role: 'admin' | 'manager',
  title: string,
  message: string,
  type: NotificationType = 'system',
  link: string | null = null
): Promise<void> => {
  try {
    const [users] = await pool.query<any[]>(
      'SELECT id FROM users WHERE role = ?',
      [role]
    );
    for (const u of users) {
      await createNotification(u.id, title, message, type, link);
    }
  } catch (error) {
    console.error(`Failed to notify role ${role}:`, error);
  }
};

export const notifyManagersAndAdmins = async (
  title: string,
  message: string,
  type: NotificationType = 'system',
  linkForAdmin: string | null = null,
  linkForManager: string | null = null
): Promise<void> => {
  try {
    const [users] = await pool.query<any[]>(
      "SELECT id, role FROM users WHERE role IN ('admin', 'manager')"
    );
    for (const u of users) {
      const link = u.role === 'admin' ? linkForAdmin : linkForManager;
      await createNotification(u.id, title, message, type, link);
    }
  } catch (error) {
    console.error('Failed to notify managers and admins:', error);
  }
};
