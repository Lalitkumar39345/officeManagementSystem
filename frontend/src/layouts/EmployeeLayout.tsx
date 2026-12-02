import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import FloatingChatButton from '../components/FloatingChatButton';
import { CameraStreamProvider } from '../context/CameraStreamContext';

export const EmployeeLayout: React.FC = () => {
  return (
    <CameraStreamProvider>
      <div className="flex h-screen overflow-hidden bg-slate-50">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
          <Navbar title="Employee Workplace" />
          <main className="flex-1 overflow-y-auto p-6 md:p-8">
            <div className="max-w-7xl w-full mx-auto">
              <Outlet />
            </div>
          </main>
          <FloatingChatButton />
        </div>
      </div>
    </CameraStreamProvider>
  );
};

export default EmployeeLayout;
