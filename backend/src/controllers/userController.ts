import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { ResultSetHeader } from 'mysql2/promise';
import pool from '../config/db';
import { AuthenticatedRequest, IUserRow } from '../models/types';
import { createNotification } from '../services/notificationService';

// GET /api/users/profile (Employee & Admin)
export const getProfile = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;

    const [rows] = await pool.query<IUserRow[]>(
      'SELECT id, name, email, role, department, created_at FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    res.status(200).json({ success: true, data: rows[0] });
  } catch (error: any) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};

// GET /api/users (Admin CRUD: Read All)
export const getAllUsers = async (
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const [rows] = await pool.query<IUserRow[]>(
      'SELECT id, name, email, role, department, created_at FROM users ORDER BY id DESC'
    );
    res.status(200).json({ success: true, count: rows.length, data: rows });
  } catch (error: any) {
    console.error('Error fetching users:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};

// GET /api/users/:id (Admin CRUD: Read Single)
export const getUserById = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query<IUserRow[]>(
      'SELECT id, name, email, role, department, created_at FROM users WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    res.status(200).json({ success: true, data: rows[0] });
  } catch (error: any) {
    console.error('Error fetching user:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};

// POST /api/users (Admin CRUD: Create User)
export const createUser = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { name, email, password, role = 'employee', department } = req.body;

    if (!name || !email || !password || !department) {
      res.status(400).json({
        success: false,
        message: 'Name, email, password, and department are required.',
      });
      return;
    }

    // Check if email already exists
    const [existing] = await pool.query<IUserRow[]>(
      'SELECT id FROM users WHERE email = ?',
      [email.trim().toLowerCase()]
    );

    if (existing.length > 0) {
      res.status(409).json({
        success: false,
        message: 'Email is already registered.',
      });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO users (name, email, password, role, department) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), email.trim().toLowerCase(), hashedPassword, role, department.trim()]
    );

    res.status(201).json({
      success: true,
      message: 'User created successfully.',
      data: {
        id: result.insertId,
        name,
        email: email.trim().toLowerCase(),
        role,
        department,
      },
    });
  } catch (error: any) {
    console.error('Error creating user:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};

// PUT /api/users/:id (Admin CRUD: Update User)
export const updateUser = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, email, department, role, password } = req.body;

    // Check user exists
    const [existing] = await pool.query<IUserRow[]>(
      'SELECT id, password FROM users WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    // Check if new email conflicts with another user
    if (email) {
      const [emailCheck] = await pool.query<IUserRow[]>(
        'SELECT id FROM users WHERE email = ? AND id != ?',
        [email.trim().toLowerCase(), id]
      );
      if (emailCheck.length > 0) {
        res.status(409).json({ success: false, message: 'Email already in use by another user.' });
        return;
      }
    }

    let query = 'UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email), department = COALESCE(?, department), role = COALESCE(?, role)';
    const params: any[] = [
      name ? name.trim() : null,
      email ? email.trim().toLowerCase() : null,
      department ? department.trim() : null,
      role || null,
    ];

    if (password && password.trim() !== '') {
      const hashedPassword = await bcrypt.hash(password, 10);
      query += ', password = ?';
      params.push(hashedPassword);
    }

    query += ' WHERE id = ?';
    params.push(id);

    await pool.query(query, params);

    // Notify the user about their profile update
    await createNotification(
      Number(id),
      'Account Profile Updated',
      'Your account profile or credentials have been updated by Administrator.',
      'system',
      '/dashboard'
    );

    res.status(200).json({
      success: true,
      message: 'User updated successfully.',
    });
  } catch (error: any) {
    console.error('Error updating user:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};

// DELETE /api/users/:id (Admin CRUD: Delete User)
export const deleteUser = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    // Prevent admin from deleting themselves
    if (Number(id) === req.user?.id) {
      res.status(400).json({
        success: false,
        message: 'Cannot delete your own admin account.',
      });
      return;
    }

    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM users WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'User deleted successfully.',
    });
  } catch (error: any) {
    console.error('Error deleting user:', error);
    res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};
