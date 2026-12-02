import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

// Layouts
import AdminLayout from './layouts/AdminLayout';
import ManagerLayout from './layouts/ManagerLayout';
import EmployeeLayout from './layouts/EmployeeLayout';

// Shared Pages
import Login from './pages/Login';
import ChatPage from './pages/chat/ChatPage';
import LiveCamerasPage from './pages/staff/LiveCamerasPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import EmployeesPage from './pages/admin/EmployeesPage';
import AttendancePage from './pages/admin/AttendancePage';
import LeaveRequestsPage from './pages/admin/LeaveRequestsPage';
import TaskAssignPage from './pages/admin/TaskAssignPage';
import ClientsPage from './pages/admin/ClientsPage';
import AdminProjectsPage from './pages/admin/AdminProjectsPage';
import BroadcastsPage from './pages/admin/BroadcastsPage';

// Manager Pages (Team & Operations)
import ManagerDashboard from './pages/manager/ManagerDashboard';
import ManagerEmployeesPage from './pages/manager/ManagerEmployeesPage';
import ManagerAttendancePage from './pages/manager/ManagerAttendancePage';
import ManagerLeavesPage from './pages/manager/ManagerLeavesPage';
import ManagerTasksPage from './pages/manager/ManagerTasksPage';
import ManagerProjectsPage from './pages/manager/ManagerProjectsPage';

// Employee Pages
import EmployeeDashboard from './pages/employee/EmployeeDashboard';
import EmployeeProjectsPage from './pages/employee/EmployeeProjectsPage';
import MyTasksPage from './pages/employee/MyTasksPage';
import LeaveApplicationPage from './pages/employee/LeaveApplicationPage';
import MyAttendancePage from './pages/employee/MyAttendancePage';

const RootRedirect: React.FC = () => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) return null;
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;

  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'manager') return <Navigate to="/manager" replace />;
  return <Navigate to="/dashboard" replace />;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Root & Login */}
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<Login />} />

          {/* Protected Admin Routes */}
          <Route element={<ProtectedRoute requiredRole="admin" />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/broadcasts" element={<BroadcastsPage />} />
              <Route path="/admin/clients" element={<ClientsPage />} />
              <Route path="/admin/projects" element={<AdminProjectsPage />} />
              <Route path="/admin/employees" element={<EmployeesPage />} />
              <Route path="/admin/attendance" element={<AttendancePage />} />
              <Route path="/admin/live-cameras" element={<LiveCamerasPage />} />
              <Route path="/admin/leaves" element={<LeaveRequestsPage />} />
              <Route path="/admin/tasks" element={<TaskAssignPage />} />
              <Route path="/admin/chat" element={<ChatPage />} />
            </Route>
          </Route>

          {/* Protected Manager Routes */}
          <Route element={<ProtectedRoute allowedRoles={['manager', 'admin']} />}>
            <Route element={<ManagerLayout />}>
              <Route path="/manager" element={<ManagerDashboard />} />
              <Route path="/manager/projects" element={<ManagerProjectsPage />} />
              <Route path="/manager/employees" element={<ManagerEmployeesPage />} />
              <Route path="/manager/attendance" element={<ManagerAttendancePage />} />
              <Route path="/manager/live-cameras" element={<LiveCamerasPage />} />
              <Route path="/manager/leaves" element={<ManagerLeavesPage />} />
              <Route path="/manager/tasks" element={<ManagerTasksPage />} />
              <Route path="/manager/chat" element={<ChatPage />} />
            </Route>
          </Route>

          {/* Protected Employee Routes */}
          <Route element={<ProtectedRoute requiredRole="employee" />}>
            <Route element={<EmployeeLayout />}>
              <Route path="/dashboard" element={<EmployeeDashboard />} />
              <Route path="/projects" element={<EmployeeProjectsPage />} />
              <Route path="/tasks" element={<MyTasksPage />} />
              <Route path="/leaves" element={<LeaveApplicationPage />} />
              <Route path="/attendance" element={<MyAttendancePage />} />
              <Route path="/chat" element={<ChatPage />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
