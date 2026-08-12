import React from 'react';
import { Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Sidebar from '../components/layout/Sidebar';
import Navbar from '../components/layout/Navbar';
import MobileBottomNav from '../components/layout/MobileBottomNav';
import { selectSidebarCollapsed } from '../redux/slices/uiSlice';

const DashboardLayout = () => {
  const isCollapsed = useSelector(selectSidebarCollapsed);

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

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
};

export default DashboardLayout;
