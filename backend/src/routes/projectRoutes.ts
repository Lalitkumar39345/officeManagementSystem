import { Router } from 'express';
import {
  getProjects,
  getMyAssignedProjects,
  createProject,
  updateProject,
  deleteProject,
  assignEmployeeToProject,
  unassignEmployeeFromProject,
  getProjectAssignments,
} from '../controllers/projectController';
import {
  authenticateToken,
  authorizeAdmin,
  authorizeManagerOrAdmin,
} from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticateToken);

// Employee route to get their assigned domain projects
router.get('/my-projects', getMyAssignedProjects);

// View projects: Admin sees full client details; Manager sees Project Name, Domain & Assignments; Employee sees their assigned
router.get('/', getProjects);

// Project creation: Only Admin can create projects and attach clients
router.post('/', authorizeAdmin, createProject);

// Update project: Admin can update all fields; Manager can update status/progress
router.put('/:id', authorizeManagerOrAdmin, updateProject);

// Delete project: Admin only
router.delete('/:id', authorizeAdmin, deleteProject);

// Assign Employee to project domain: Manager or Admin
router.post('/:id/assign', authorizeManagerOrAdmin, assignEmployeeToProject);

// Unassign Employee from project domain: Manager or Admin
router.delete('/:id/assign/:userId', authorizeManagerOrAdmin, unassignEmployeeFromProject);

// View assignments for a specific project
router.get('/:id/assignments', getProjectAssignments);

export default router;
