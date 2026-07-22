import React from 'react';
import { Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Sidebar from '../components/layout/Sidebar';
import Navbar from '../components/layout/Navbar';
import { selectSidebarCollapsed, selectMobileSidebarOpen } from '../redux/slices/uiSlice';

const DashboardLayout = () => {
  const isCollapsed = useSelector(selectSidebarCollapsed);
  const isMobileOpen = useSelector(selectMobileSidebarOpen);

  return (
    <div className="layout-wrapper">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className={`main-content ${isCollapsed ? 'collapsed' : ''}`}>
        {/* Navbar */}
        <Navbar />

        {/* Dynamic Page Content */}
        <main className="page-container animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
