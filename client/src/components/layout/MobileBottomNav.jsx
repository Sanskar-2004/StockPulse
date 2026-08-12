import React from 'react';
import { NavLink } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { LayoutDashboard, TrendingUp, Star, Briefcase, User } from 'lucide-react';
import { selectUnreadCount } from '../../redux/slices/notificationsSlice';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Home' },
  { to: '/stocks', icon: TrendingUp, label: 'Markets' },
  { to: '/watchlist', icon: Star, label: 'Watchlist' },
  { to: '/portfolio', icon: Briefcase, label: 'Portfolio' },
  { to: '/profile', icon: User, label: 'Profile' },
];

const MobileBottomNav = () => {
  const unreadCount = useSelector(selectUnreadCount);

  return (
    <nav className="mobile-bottom-nav">
      {navItems.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `mobile-bottom-nav-item ${isActive ? 'active' : ''}`
          }
        >
          <div className="mobile-nav-icon-wrapper">
            <Icon size={20} />
            {to === '/notifications' && unreadCount > 0 && (
              <span className="mobile-nav-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </div>
          <span className="mobile-nav-label">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
};

export default MobileBottomNav;
