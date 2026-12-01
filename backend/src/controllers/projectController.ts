import { Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import pool from '../config/db';
import { AuthenticatedRequest, IProjectRow } from '../models/types';
import { createNotification } from '../services/notificationService';

// Helper to attach assigned employees to a list of projects
async function attachAssignmentsToProjects(projects: any[]): Promise<any[]> {
  if (projects.length === 0) return [];
  const projectIds = projects.map((p) => p.id);
  const [assignments] = await pool.query<RowDataPacket[]>(
    `SELECT 
      pa.id AS assignment_id,
      pa.project_id,
      pa.user_id,
      pa.role_in_project,
      pa.notes,
      pa.assigned_at,
      u.name AS employee_name,
      u.email AS employee_email,
      u.department AS employee_department
     FROM project_assignments pa
     JOIN users u ON pa.user_id = u.id
     WHERE pa.project_id IN (?)
     ORDER BY pa.assigned_at ASC`,
    [projectIds]
  );

  const assignmentsMap: Record<number, any[]> = {};
  for (const a of assignments) {
    if (!assignmentsMap[a.project_id]) {
      assignmentsMap[a.project_id] = [];
    }
    assignmentsMap[a.project_id].push(a);
  }

  return projects.map((p) => ({
    ...p,
    assigned_employees: assignmentsMap[p.id] || [],
  }));
}

// GET /api/projects
// Admin: Gets full project view including associated client & financials + assigned employees
// Manager: Gets sanitized view showing Project Name, Domain, Description, Status, Deadlines & Assigned employees (ZERO CLIENT DETAILS)
// Employee: Gets their assigned projects only
export const getProjects = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userRole = req.user?.role;
    const userId = req.user?.id;

    if (userRole === 'admin') {
      // Admin sees complete picture including client details
      const [projects] = await pool.query<RowDataPacket[]>(
        `SELECT 
          p.id, 
          p.client_id,
          p.manager_id,
          p.name, 
          p.domain, 
          p.description, 
          p.status, 
          p.start_date, 
          p.deadline, 
          p.created_at,
          c.name AS client_name,
          c.company AS client_company,
          c.contract_value AS client_contract_value,
          u.name AS manager_name,
          u.email AS manager_email
         FROM projects p
         JOIN clients c ON p.client_id = c.id
         LEFT JOIN users u ON p.manager_id = u.id
         ORDER BY p.id DESC`
      );

      const projectsWithAssignments = await attachAssignmentsToProjects(projects);

      res.status(200).json({
        success: true,
        role: 'admin',
        count: projectsWithAssignments.length,
        data: projectsWithAssignments,
      });
      return;
    }

    if (userRole === 'manager') {
      // MANAGER: Only Project Name, Domain, Status, Description, & Deadlines.
      // ALL CLIENT IDENTITY AND FINANCIAL DATA ARE STRICTLY OMITTED.
      const [projects] = await pool.query<RowDataPacket[]>(
        `SELECT 
          p.id, 
          p.name, 
          p.domain, 
          p.description, 
          p.status, 
          p.start_date, 
          p.deadline, 
          p.created_at,
          u.name AS manager_name
         FROM projects p
         LEFT JOIN users u ON p.manager_id = u.id
         ORDER BY p.id DESC`
      );

      const projectsWithAssignments = await attachAssignmentsToProjects(projects);

      res.status(200).json({
        success: true,
        role: 'manager',
        count: projectsWithAssignments.length,
        data: projectsWithAssignments,
      });
      return;
    }

    if (userRole === 'employee') {
      // Employee sees only their assigned projects
      const [projects] = await pool.query<RowDataPacket[]>(
        `SELECT 
          p.id, 
          p.name, 
          p.domain, 
          p.description, 
          p.status, 
          p.start_date, 
          p.deadline, 
          p.created_at,
          pa.role_in_project,
          pa.notes AS assignment_notes,
          pa.assigned_at,
          mgr.name AS manager_name,
          mgr.email AS manager_email
         FROM project_assignments pa
         JOIN projects p ON pa.project_id = p.id
         LEFT JOIN users mgr ON p.manager_id = mgr.id
         WHERE pa.user_id = ?
         ORDER BY pa.assigned_at DESC`,
        [userId]
      );

      const projectsWithAssignments = await attachAssignmentsToProjects(projects);

      res.status(200).json({
        success: true,
        role: 'employee',
        count: projectsWithAssignments.length,
        data: projectsWithAssignments,
      });
      return;
    }

    res.status(403).json({ success: false, message: 'Forbidden. Access restricted.' });
  } catch (error: any) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// GET /api/projects/my-projects (Employee: View assigned domain projects)
export const getMyAssignedProjects = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const [projects] = await pool.query<RowDataPacket[]>(
      `SELECT 
        p.id, 
        p.name, 
        p.domain, 
        p.description, 
        p.status, 
        p.start_date, 
        p.deadline, 
        p.created_at,
        pa.role_in_project,
        pa.notes AS assignment_notes,
        pa.assigned_at,
        mgr.name AS manager_name,
        mgr.email AS manager_email
       FROM project_assignments pa
       JOIN projects p ON pa.project_id = p.id
       LEFT JOIN users mgr ON p.manager_id = mgr.id
       WHERE pa.user_id = ?
       ORDER BY pa.assigned_at DESC`,
      [userId]
    );

    const projectsWithAssignments = await attachAssignmentsToProjects(projects);

    res.status(200).json({
      success: true,
      count: projectsWithAssignments.length,
      data: projectsWithAssignments,
    });
  } catch (error: any) {
    console.error('Error fetching employee projects:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// POST /api/projects (Super Admin: Create project and assign Domain & Manager)
export const createProject = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { client_id, manager_id, name, domain, description, status = 'planning', start_date, deadline } = req.body;

    if (!client_id || !name || !domain) {
      res.status(400).json({
        success: false,
        message: 'client_id, project name, and domain are required.',
      });
      return;
    }

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO projects (client_id, manager_id, name, domain, description, status, start_date, deadline) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        client_id,
        manager_id || null,
        name.trim(),
        domain.trim(),
        description ? description.trim() : null,
        status,
        start_date || null,
        deadline || null,
      ]
    );

    // If a manager is assigned, notify the manager about the new project & domain
    if (manager_id) {
      await createNotification(
        Number(manager_id),
        'New Project Assigned',
        `You have been assigned to project "${name.trim()}" in domain: ${domain.trim()}.`,
        'system',
        '/manager/projects'
      );
    }

    res.status(201).json({
      success: true,
      message: 'Project created successfully with domain details.',
      data: {
        id: result.insertId,
        client_id,
        manager_id,
        name,
        domain,
        description,
        status,
        start_date,
        deadline,
        assigned_employees: [],
      },
    });
  } catch (error: any) {
    console.error('Error creating project:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// PUT /api/projects/:id (Admin: Full update, Manager: Status & Description update)
export const updateProject = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const userRole = req.user?.role;
    const { client_id, manager_id, name, domain, description, status, start_date, deadline } = req.body;

    const [existing] = await pool.query<IProjectRow[]>(
      'SELECT id, manager_id, name, domain FROM projects WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      res.status(404).json({ success: false, message: 'Project not found.' });
      return;
    }

    if (userRole === 'manager') {
      // Manager can update status and description
      if (!status) {
        res.status(400).json({ success: false, message: 'Status is required for update.' });
        return;
      }

      await pool.query(
        'UPDATE projects SET status = ?, description = COALESCE(?, description) WHERE id = ?',
        [status, description !== undefined ? description : null, id]
      );

      res.status(200).json({
        success: true,
        message: `Project status updated to ${status}.`,
      });
      return;
    }

    // Admin full update
    await pool.query(
      `UPDATE projects 
       SET client_id = COALESCE(?, client_id),
           manager_id = COALESCE(?, manager_id),
           name = COALESCE(?, name),
           domain = COALESCE(?, domain),
           description = COALESCE(?, description),
           status = COALESCE(?, status),
           start_date = COALESCE(?, start_date),
           deadline = COALESCE(?, deadline)
       WHERE id = ?`,
      [
        client_id || null,
        manager_id !== undefined ? manager_id : null,
        name ? name.trim() : null,
        domain ? domain.trim() : null,
        description !== undefined ? description : null,
        status || null,
        start_date || null,
        deadline || null,
        id,
      ]
    );

    res.status(200).json({
      success: true,
      message: 'Project updated successfully.',
    });
  } catch (error: any) {
    console.error('Error updating project:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// DELETE /api/projects/:id (Admin only)
export const deleteProject = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM projects WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ success: false, message: 'Project not found.' });
      return;
    }

    res.status(200).json({ success: true, message: 'Project deleted successfully.' });
  } catch (error: any) {
    console.error('Error deleting project:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// POST /api/projects/:id/assign (Manager or Admin assigns Employee to project domain)
export const assignEmployeeToProject = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { user_id, role_in_project = 'Developer / Contributor', notes = '' } = req.body;
    const assignedBy = req.user?.id;

    if (!user_id) {
      res.status(400).json({ success: false, message: 'user_id is required.' });
      return;
    }

    // Verify project exists
    const [projRows] = await pool.query<IProjectRow[]>(
      'SELECT id, name, domain FROM projects WHERE id = ?',
      [id]
    );
    if (projRows.length === 0) {
      res.status(404).json({ success: false, message: 'Project not found.' });
      return;
    }
    const project = projRows[0];

    // Verify employee exists
    const [userRows] = await pool.query<RowDataPacket[]>(
      'SELECT id, name, email FROM users WHERE id = ?',
      [user_id]
    );
    if (userRows.length === 0) {
      res.status(404).json({ success: false, message: 'Employee not found.' });
      return;
    }
    const assignedEmployee = userRows[0];

    // Insert or update project assignment
    await pool.query(
      `INSERT INTO project_assignments (project_id, user_id, assigned_by, role_in_project, notes)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE 
         role_in_project = VALUES(role_in_project),
         notes = VALUES(notes),
         assigned_by = VALUES(assigned_by),
         assigned_at = CURRENT_TIMESTAMP`,
      [id, user_id, assignedBy, role_in_project.trim(), notes ? notes.trim() : null]
    );

    // Notify the employee instantly
    await createNotification(
      Number(user_id),
      `New Project Assigned: ${project.name}`,
      `You have been assigned to project "${project.name}" (Domain: ${project.domain}) by ${req.user?.name || 'Manager'}. Role: ${role_in_project.trim()}.`,
      'task',
      '/projects'
    );

    // Fetch updated assignment list for this project
    const [assignments] = await pool.query<RowDataPacket[]>(
      `SELECT 
        pa.id AS assignment_id,
        pa.project_id,
        pa.user_id,
        pa.role_in_project,
        pa.notes,
        pa.assigned_at,
        u.name AS employee_name,
        u.email AS employee_email,
        u.department AS employee_department
       FROM project_assignments pa
       JOIN users u ON pa.user_id = u.id
       WHERE pa.project_id = ?
       ORDER BY pa.assigned_at ASC`,
      [id]
    );

    res.status(200).json({
      success: true,
      message: `Employee ${assignedEmployee.name} assigned to project domain successfully.`,
      data: assignments,
    });
  } catch (error: any) {
    console.error('Error assigning employee to project:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// DELETE /api/projects/:id/assign/:userId (Manager or Admin unassigns Employee)
export const unassignEmployeeFromProject = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id, userId } = req.params;

    const [projRows] = await pool.query<IProjectRow[]>(
      'SELECT id, name, domain FROM projects WHERE id = ?',
      [id]
    );
    const project = projRows[0];

    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM project_assignments WHERE project_id = ? AND user_id = ?',
      [id, userId]
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ success: false, message: 'Assignment not found.' });
      return;
    }

    if (project) {
      await createNotification(
        Number(userId),
        `Project Assignment Updated: ${project.name}`,
        `You have been unassigned from project "${project.name}" (${project.domain}).`,
        'system',
        '/projects'
      );
    }

    res.status(200).json({
      success: true,
      message: 'Employee unassigned from project.',
    });
  } catch (error: any) {
    console.error('Error unassigning employee:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// GET /api/projects/:id/assignments (View assigned team members for a project)
export const getProjectAssignments = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const [assignments] = await pool.query<RowDataPacket[]>(
      `SELECT 
        pa.id AS assignment_id,
        pa.project_id,
        pa.user_id,
        pa.role_in_project,
        pa.notes,
        pa.assigned_at,
        u.name AS employee_name,
        u.email AS employee_email,
        u.department AS employee_department,
        assigner.name AS assigned_by_name
       FROM project_assignments pa
       JOIN users u ON pa.user_id = u.id
       JOIN users assigner ON pa.assigned_by = assigner.id
       WHERE pa.project_id = ?
       ORDER BY pa.assigned_at ASC`,
      [id]
    );

    res.status(200).json({
      success: true,
      data: assignments,
    });
  } catch (error: any) {
    console.error('Error fetching project assignments:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
