import { Response } from 'express';
import pool from '../config/db';
import { AuthenticatedRequest, IAttendanceRow } from '../models/types';
import {
  getActiveCameraStreams,
  stopUserCameraStream,
} from '../services/cameraStreamService';

// POST /api/attendance/punch (Employee: Handles both Punch-in and Punch-out)
export const punchAttendance = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    // Check if an attendance record already exists for today
    const [existing] = await pool.query<IAttendanceRow[]>(
      'SELECT id, punch_in, punch_out, status FROM attendance WHERE user_id = ? AND date = CURRENT_DATE()',
      [userId]
    );

    if (existing.length === 0) {
      // 1. PUNCH-IN: No record yet today -> insert punch_in
      await pool.query(
        'INSERT INTO attendance (user_id, date, punch_in, status) VALUES (?, CURRENT_DATE(), CURRENT_TIME(), ?)',
        [userId, 'present']
      );

      const [newRecord] = await pool.query<IAttendanceRow[]>(
        'SELECT id, date, punch_in, punch_out, status FROM attendance WHERE user_id = ? AND date = CURRENT_DATE()',
        [userId]
      );

      res.status(201).json({
        success: true,
        action: 'punch-in',
        message: 'Punch-in registered successfully.',
        data: newRecord[0],
      });
      return;
    }

    const todayRecord = existing[0];

    if (todayRecord.punch_out === null) {
      // 2. PUNCH-OUT: Record exists and punch_out is null -> update punch_out
      await pool.query(
        'UPDATE attendance SET punch_out = CURRENT_TIME() WHERE id = ?',
        [todayRecord.id]
      );

      const [updatedRecord] = await pool.query<IAttendanceRow[]>(
        'SELECT id, date, punch_in, punch_out, status FROM attendance WHERE id = ?',
        [todayRecord.id]
      );

      stopUserCameraStream(userId);

      res.status(200).json({
        success: true,
        action: 'punch-out',
        message: 'Punch-out registered successfully.',
        data: updatedRecord[0],
      });
      return;
    }

    // 3. Already Punched In & Out for today
    res.status(400).json({
      success: false,
      message: 'You have already punched in and punched out for today.',
      data: todayRecord,
    });
  } catch (error: any) {
    console.error('Error processing attendance punch:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process attendance punch.',
      error: error.message,
    });
  }
};

// GET /api/attendance/my-attendance (Employee: View personal attendance history)
export const getMyAttendance = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;

    const [rows] = await pool.query<IAttendanceRow[]>(
      'SELECT id, date, punch_in, punch_out, status FROM attendance WHERE user_id = ? ORDER BY date DESC LIMIT 30',
      [userId]
    );

    // Also get today's status specifically for UI buttons
    const [today] = await pool.query<IAttendanceRow[]>(
      'SELECT id, date, punch_in, punch_out, status FROM attendance WHERE user_id = ? AND date = CURRENT_DATE()',
      [userId]
    );

    res.status(200).json({
      success: true,
      today: today.length > 0 ? today[0] : null,
      history: rows,
    });
  } catch (error: any) {
    console.error('Error fetching my attendance:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};

// GET /api/attendance/all (Admin: View all attendance records with user join)
export const getAllAttendance = async (
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const [rows] = await pool.query<IAttendanceRow[]>(
      `SELECT a.id, a.user_id, a.date, a.punch_in, a.punch_out, a.status,
              u.name AS user_name, u.email AS user_email, u.department
       FROM attendance a
       JOIN users u ON a.user_id = u.id
       ORDER BY a.date DESC, a.punch_in DESC
       LIMIT 100`
    );

    res.status(200).json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error: any) {
    console.error('Error fetching all attendance:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};

// GET /api/attendance/live-cameras (Manager / Admin ONLY: View active live camera sessions)
export const getLiveCameras = async (
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const streams = getActiveCameraStreams(true);
    res.status(200).json({
      success: true,
      count: streams.length,
      data: streams,
    });
  } catch (error: any) {
    console.error('Error fetching live cameras:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};
