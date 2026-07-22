import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  TrendingUp,
  Briefcase,
  Star,
  Bell,
  User,
  Settings,
  Shield,
  ChevronLeft,
  ChevronRight,
  LogOut,
} from 'lucide-react';
import { selectSidebarCollapsed, toggleSidebar, selectMobileSidebarOpen, setMobileSidebar } from '../../redux/slices/uiSlice';
import { selectCurrentUser, selectIsAdmin } from '../../redux/slices/authSlice';
import { logout } from '../../redux/slices/authSlice';
import { selectUnreadCount } from '../../redux/slices/notificationsSlice';
import authService from '../../services/authService';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/stocks', icon: TrendingUp, label: 'Markets' },
  { to: '/portfolio', icon: Briefcase, label: 'Portfolio' },
  { to: '/watchlist', icon: Star, label: 'Watchlist' },
  { to: '/notifications', icon: Bell, label: 'Notifications', badge: true },
];

const bottomNavItems = [
  { to: '/profile', icon: User, label: 'Profile' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

const adminItems = [
  { to: '/admin', icon: Shield, label: 'Admin Panel' },
];

const Sidebar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isCollapsed = useSelector(selectSidebarCollapsed);
  const isMobileOpen = useSelector(selectMobileSidebarOpen);
  const user = useSelector(selectCurrentUser);
  const isAdmin = useSelector(selectIsAdmin);
  const unreadCount = useSelector(selectUnreadCount);

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore — we always log out locally
    }
    dispatch(logout());
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const closeMobileSidebar = () => dispatch(setMobileSidebar(false));

  const sidebarContent = (
    <motion.aside
      className={`sidebar ${isCollapsed ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}
      initial={false}
    >
      {/* Logo & Collapse Toggle */}
      <div className="sidebar-logo">
        <div
          style={{
            width: 32,
            height: 32,
            background: 'var(--brand-primary)',
            borderRadius: 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <TrendingUp size={16} color="white" strokeWidth={2.5} />
        </div>
        <AnimatePresence>
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.2 }}
              style={{ overflow: 'hidden', whiteSpace: 'nowrap' }}
            >
              <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                StockPulse
              </div>
              <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontWeight: 500 }}>
                Trading Platform
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <button
          onClick={() => dispatch(toggleSidebar())}
          className="btn btn-ghost btn-icon"
          style={{ marginLeft: 'auto', flexShrink: 0, display: 'none' }}
          id="sidebar-collapse-btn"
          aria-label="Toggle sidebar"
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {/* Main Nav */}
        <div className="sidebar-section-label">Main</div>
        {navItems.map(({ to, icon: Icon, label, badge }) => (
          <NavLink
            key={to}
            to={to}
            onClick={closeMobileSidebar}
            className={({ isActive }) =>
              `sidebar-nav-item ${isActive ? 'active' : ''}`
            }
            title={isCollapsed ? label : undefined}
          >
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <Icon size={18} className="nav-icon" />
              {badge && unreadCount > 0 && (
                <div className="notification-badge" style={{ top: -6, right: -6, fontSize: 9, minWidth: 14, height: 14 }}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </div>
              )}
            </div>
            <span className="sidebar-nav-label">{label}</span>
          </NavLink>
        ))}

        {/* Admin Nav */}
        {isAdmin && (
          <>
            <div className="sidebar-section-label" style={{ marginTop: 16 }}>Admin</div>
            {adminItems.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={closeMobileSidebar}
                className={({ isActive }) =>
                  `sidebar-nav-item ${isActive ? 'active' : ''}`
                }
                title={isCollapsed ? label : undefined}
              >
                <Icon size={18} className="nav-icon" style={{ flexShrink: 0 }} />
                <span className="sidebar-nav-label">{label}</span>
              </NavLink>
            ))}
          </>
        )}
      </nav>

      {/* Bottom Section */}
      <div style={{ borderTop: '1px solid var(--border)', padding: '8px 8px' }}>
        {bottomNavItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={closeMobileSidebar}
            className={({ isActive }) =>
              `sidebar-nav-item ${isActive ? 'active' : ''}`
            }
            title={isCollapsed ? label : undefined}
          >
            <Icon size={18} className="nav-icon" style={{ flexShrink: 0 }} />
            <span className="sidebar-nav-label">{label}</span>
          </NavLink>
        ))}

        {/* User & Logout */}
        <div style={{ margin: '4px 0 0', padding: '8px 10px', borderRadius: 'var(--radius-md)', background: 'var(--surface-2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: 'var(--brand-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                fontWeight: 700,
                color: 'white',
                flexShrink: 0,
              }}
            >
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <AnimatePresence>
              {!isCollapsed && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  style={{ flex: 1, minWidth: 0 }}
                >
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user?.name}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-tertiary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user?.email}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <button
              onClick={handleLogout}
              className="btn btn-ghost btn-icon"
              style={{ width: 28, height: 28, flexShrink: 0 }}
              title="Logout"
              aria-label="Logout"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </div>
    </motion.aside>
  );

  return (
    <>
      {sidebarContent}
      {/* Mobile overlay */}
      <div
        className={`sidebar-overlay ${isMobileOpen ? 'visible' : ''}`}
        onClick={closeMobileSidebar}
        aria-hidden="true"
      />
    </>
  );
};

export default Sidebar;
