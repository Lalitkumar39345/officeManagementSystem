import { Response } from 'express';
import { ResultSetHeader } from 'mysql2/promise';
import pool from '../config/db';
import { AuthenticatedRequest, ITaskRow } from '../models/types';
import { createNotification, notifyManagersAndAdmins } from '../services/notificationService';

// POST /api/tasks (Admin / Manager: Assign a new task)
export const createTask = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { assigned_to, title, description, due_date } = req.body;

    if (!assigned_to || !title || !due_date) {
      res.status(400).json({
        success: false,
        message: 'assigned_to (user_id), title, and due_date are required.',
      });
      return;
    }

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO tasks (assigned_to, title, description, status, due_date) VALUES (?, ?, ?, ?, ?)',
      [assigned_to, title.trim(), description ? description.trim() : null, 'pending', due_date]
    );

    // Send notification to employee
    await createNotification(
      Number(assigned_to),
      'New Task Assigned',
      `You have been assigned: "${title.trim()}". Due date: ${due_date}.`,
      'task',
      '/tasks'
    );

    res.status(201).json({
      success: true,
      message: 'Task assigned successfully.',
      data: {
        id: result.insertId,
        assigned_to,
        title,
        description,
        status: 'pending',
        due_date,
      },
    });
  } catch (error: any) {
    console.error('Error creating task:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};

// GET /api/tasks (Admin: View all tasks across the company)
export const getAllTasks = async (
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const [rows] = await pool.query<ITaskRow[]>(
      `SELECT t.id, t.assigned_to, t.title, t.description, t.status, t.due_date, t.created_at,
              u.name AS assignee_name, u.email AS assignee_email, u.department
       FROM tasks t
       JOIN users u ON t.assigned_to = u.id
       ORDER BY t.created_at DESC`
    );

    res.status(200).json({ success: true, count: rows.length, data: rows });
  } catch (error: any) {
    console.error('Error fetching all tasks:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};

// GET /api/tasks/my-tasks (Employee: View tasks assigned to self)
export const getMyTasks = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;

    const [rows] = await pool.query<ITaskRow[]>(
      'SELECT id, assigned_to, title, description, status, due_date, created_at FROM tasks WHERE assigned_to = ? ORDER BY due_date ASC',
      [userId]
    );

    res.status(200).json({ success: true, count: rows.length, data: rows });
  } catch (error: any) {
    console.error('Error fetching my tasks:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};

// PUT /api/tasks/:id/status (Employee/Admin: Update task progress status)
export const updateTaskStatus = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user?.id;
    const role = req.user?.role;

    if (!status || !['pending', 'in-progress', 'completed'].includes(status)) {
      res.status(400).json({
        success: false,
        message: "Invalid status. Allowed values: 'pending', 'in-progress', 'completed'.",
      });
      return;
    }

    // If employee, verify the task is assigned to them
    if (role !== 'admin') {
      const [check] = await pool.query<ITaskRow[]>(
        'SELECT id FROM tasks WHERE id = ? AND assigned_to = ?',
        [id, userId]
      );
      if (check.length === 0) {
        res.status(403).json({
          success: false,
          message: 'Forbidden. You can only update tasks assigned to you.',
        });
        return;
      }
    }

    const [result] = await pool.query<ResultSetHeader>(
      'UPDATE tasks SET status = ? WHERE id = ?',
      [status, id]
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ success: false, message: 'Task not found.' });
      return;
    }

    const updaterName = req.user?.name || 'A team member';
    if (role === 'employee') {
      await notifyManagersAndAdmins(
        'Task Status Updated',
        `${updaterName} marked task #${id} as "${status}".`,
        'task',
        '/admin/tasks',
        '/manager/tasks'
      );
    }

    res.status(200).json({
      success: true,
      message: `Task status updated to ${status}.`,
    });
  } catch (error: any) {
    console.error('Error updating task status:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};
