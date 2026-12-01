import { Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import pool from '../config/db';
import { AuthenticatedRequest, IClientRow } from '../models/types';

// GET /api/clients (Super Admin Only: Confidential CRM records)
export const getAllClients = async (
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const [clients] = await pool.query<RowDataPacket[]>(
      `SELECT 
        c.id, 
        c.name, 
        c.company, 
        c.email, 
        c.phone, 
        c.address, 
        c.contract_value, 
        c.status, 
        c.notes, 
        c.created_at,
        (SELECT COUNT(*) FROM projects p WHERE p.client_id = c.id) AS projects_count
       FROM clients c 
       ORDER BY c.id DESC`
    );

    res.status(200).json({
      success: true,
      count: clients.length,
      data: clients,
    });
  } catch (error: any) {
    console.error('Error fetching clients:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// GET /api/clients/:id (Super Admin Only: Single client details)
export const getClientById = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query<IClientRow[]>(
      'SELECT * FROM clients WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      res.status(404).json({ success: false, message: 'Client record not found.' });
      return;
    }

    res.status(200).json({ success: true, data: rows[0] });
  } catch (error: any) {
    console.error('Error fetching client details:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// POST /api/clients (Super Admin Only: Add new confidential client)
export const createClient = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { name, company, email, phone, address, contract_value, status = 'active', notes } = req.body;

    if (!name || !company || !email) {
      res.status(400).json({
        success: false,
        message: 'Client name, company, and email are required.',
      });
      return;
    }

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO clients (name, company, email, phone, address, contract_value, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        name.trim(),
        company.trim(),
        email.trim().toLowerCase(),
        phone ? phone.trim() : null,
        address ? address.trim() : null,
        contract_value ? parseFloat(contract_value) : 0.0,
        status,
        notes ? notes.trim() : null,
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Client profile saved successfully.',
      data: {
        id: result.insertId,
        name,
        company,
        email,
        phone,
        address,
        contract_value,
        status,
        notes,
      },
    });
  } catch (error: any) {
    console.error('Error creating client:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// PUT /api/clients/:id (Super Admin Only: Update client profile)
export const updateClient = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, company, email, phone, address, contract_value, status, notes } = req.body;

    const [existing] = await pool.query<IClientRow[]>(
      'SELECT id FROM clients WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      res.status(404).json({ success: false, message: 'Client record not found.' });
      return;
    }

    await pool.query(
      `UPDATE clients 
       SET name = COALESCE(?, name),
           company = COALESCE(?, company),
           email = COALESCE(?, email),
           phone = COALESCE(?, phone),
           address = COALESCE(?, address),
           contract_value = COALESCE(?, contract_value),
           status = COALESCE(?, status),
           notes = COALESCE(?, notes)
       WHERE id = ?`,
      [
        name ? name.trim() : null,
        company ? company.trim() : null,
        email ? email.trim().toLowerCase() : null,
        phone !== undefined ? phone : null,
        address !== undefined ? address : null,
        contract_value !== undefined ? parseFloat(contract_value) : null,
        status || null,
        notes !== undefined ? notes : null,
        id,
      ]
    );

    res.status(200).json({
      success: true,
      message: 'Client profile updated successfully.',
    });
  } catch (error: any) {
    console.error('Error updating client:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// DELETE /api/clients/:id (Super Admin Only: Delete client)
export const deleteClient = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM clients WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ success: false, message: 'Client record not found.' });
      return;
    }

    res.status(200).json({ success: true, message: 'Client record deleted.' });
  } catch (error: any) {
    console.error('Error deleting client:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
