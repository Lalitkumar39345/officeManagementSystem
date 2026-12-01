import { Response } from 'express';
import { ResultSetHeader } from 'mysql2/promise';
import pool from '../config/db';
import { AuthenticatedRequest, ILeaveRow } from '../models/types';
import { createNotification, notifyManagersAndAdmins } from '../services/notificationService';

// POST /api/leaves (Employee: Submit leave application)
export const applyLeave = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { reason, start_date, end_date } = req.body;

    if (!reason || !start_date || !end_date) {
      res.status(400).json({
        success: false,
        message: 'Reason, start_date, and end_date are required.',
      });
      return;
    }

    if (new Date(start_date) > new Date(end_date)) {
      res.status(400).json({
        success: false,
        message: 'start_date cannot be later than end_date.',
      });
      return;
    }

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO leaves (user_id, reason, start_date, end_date, status) VALUES (?, ?, ?, ?, ?)',
      [userId, reason.trim(), start_date, end_date, 'pending']
    );

    // Notify Managers and Admins
    const applicantName = req.user?.name || 'An employee';
    await notifyManagersAndAdmins(
      'New Leave Request',
      `${applicantName} requested leave from ${start_date} to ${end_date}. Reason: "${reason.trim()}".`,
      'leave',
      '/admin/leaves',
      '/manager/leaves'
    );

    res.status(201).json({
      success: true,
      message: 'Leave application submitted successfully.',
      data: {
        id: result.insertId,
        user_id: userId,
        reason,
        start_date,
        end_date,
        status: 'pending',
      },
    });
  } catch (error: any) {
    console.error('Error applying for leave:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};

// GET /api/leaves/my-leaves (Employee: View own leaves)
export const getMyLeaves = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;

    const [rows] = await pool.query<ILeaveRow[]>(
      'SELECT id, reason, start_date, end_date, status, created_at FROM leaves WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );

    res.status(200).json({ success: true, count: rows.length, data: rows });
  } catch (error: any) {
    console.error('Error fetching my leaves:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};

// GET /api/leaves (Admin: View all leave applications)
export const getAllLeaves = async (
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const [rows] = await pool.query<ILeaveRow[]>(
      `SELECT l.id, l.user_id, l.reason, l.start_date, l.end_date, l.status, l.created_at,
              u.name AS user_name, u.email AS user_email, u.department
       FROM leaves l
       JOIN users u ON l.user_id = u.id
       ORDER BY l.created_at DESC`
    );

    res.status(200).json({ success: true, count: rows.length, data: rows });
  } catch (error: any) {
    console.error('Error fetching all leaves:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};

// PUT /api/leaves/:id/status (Admin: Update status to 'approved' or 'rejected')
export const updateLeaveStatus = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['approved', 'rejected', 'pending'].includes(status)) {
      res.status(400).json({
        success: false,
        message: "Invalid status. Allowed values: 'approved', 'rejected', 'pending'.",
      });
      return;
    }

    // Fetch leave record before updating to get employee id and dates
    const [leaveRows] = await pool.query<any[]>(
      'SELECT user_id, start_date, end_date FROM leaves WHERE id = ?',
      [id]
    );

    const [result] = await pool.query<ResultSetHeader>(
      'UPDATE leaves SET status = ? WHERE id = ?',
      [status, id]
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ success: false, message: 'Leave record not found.' });
      return;
    }

    // Send notification to employee
    if (leaveRows.length > 0) {
      const decider = req.user?.role === 'admin' ? 'Administrator' : 'Manager';
      await createNotification(
        leaveRows[0].user_id,
        `Leave Request ${status.charAt(0).toUpperCase() + status.slice(1)}`,
        `Your leave application for ${leaveRows[0].start_date} to ${leaveRows[0].end_date} has been marked as "${status}" by ${decider}.`,
        'leave',
        '/leaves'
      );
    }

    res.status(200).json({
      success: true,
      message: `Leave request has been marked as ${status}.`,
    });
  } catch (error: any) {
    console.error('Error updating leave status:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};
