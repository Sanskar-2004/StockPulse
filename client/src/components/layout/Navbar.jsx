import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Menu, Bell, Search, Sun, Moon, TrendingUp, TrendingDown } from 'lucide-react';
import { toggleMobileSidebar, toggleTheme, selectTheme, selectSidebarCollapsed } from '../../redux/slices/uiSlice';
import { selectUnreadCount } from '../../redux/slices/notificationsSlice';
import { selectCurrentUser } from '../../redux/slices/authSlice';

const Navbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const theme = useSelector(selectTheme);
  const isCollapsed = useSelector(selectSidebarCollapsed);
  const unreadCount = useSelector(selectUnreadCount);
  const user = useSelector(selectCurrentUser);
  const [searchQuery, setSearchQuery] = useState('');

  // Determine market status based on IST time
  const now = new Date();
  const hours = now.getUTCHours() + 5.5; // IST offset
  const minutes = now.getUTCMinutes();
  const totalMinutes = (hours % 24) * 60 + minutes;
  const marketOpen = totalMinutes >= 9 * 60 + 15 && totalMinutes <= 15 * 60 + 30;

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/stocks?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  return (
    <header className={`navbar ${isCollapsed ? 'collapsed' : ''}`}>
      {/* Left */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        {/* Mobile hamburger */}
        <button
          onClick={() => dispatch(toggleMobileSidebar())}
          className="btn btn-ghost btn-icon"
          aria-label="Open menu"
          style={{ display: 'none' }}
          id="mobile-menu-btn"
        >
          <Menu size={18} />
        </button>

        {/* Search bar */}
        <form onSubmit={handleSearch} style={{ position: 'relative' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-tertiary)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search stocks..."
            aria-label="Search stocks"
            style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: '7px 14px 7px 36px',
              fontSize: 13,
              color: 'var(--text-primary)',
              outline: 'none',
              width: 220,
              transition: 'all 0.15s',
              fontFamily: 'inherit',
            }}
            onFocus={(e) => {
              e.target.style.borderColor = 'var(--brand-primary)';
              e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.12)';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = 'var(--border)';
              e.target.style.boxShadow = 'none';
            }}
          />
        </form>
      </div>

      {/* Right */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {/* Market Status */}
        <div className={`market-status ${marketOpen ? 'open' : 'closed'}`}>
          <div className="market-status-dot" />
          <span>{marketOpen ? 'Market Open' : 'Market Closed'}</span>
        </div>

        {/* Theme Toggle */}
        <button
          onClick={() => dispatch(toggleTheme())}
          className="btn btn-ghost btn-icon"
          aria-label="Toggle theme"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        {/* Notifications */}
        <button
          onClick={() => navigate('/notifications')}
          className="btn btn-ghost btn-icon"
          style={{ position: 'relative' }}
          aria-label={`Notifications (${unreadCount} unread)`}
        >
          <Bell size={17} />
          {unreadCount > 0 && (
            <div className="notification-badge">
              {unreadCount > 9 ? '9+' : unreadCount}
            </div>
          )}
        </button>

        {/* Avatar */}
        <button
          onClick={() => navigate('/profile')}
          aria-label="Profile"
          style={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: 'var(--brand-primary)',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 13,
            fontWeight: 700,
            color: 'white',
            transition: 'opacity 0.15s',
          }}
          onMouseOver={(e) => (e.currentTarget.style.opacity = '0.8')}
          onMouseOut={(e) => (e.currentTarget.style.opacity = '1')}
        >
          {user?.name?.charAt(0)?.toUpperCase() || 'U'}
        </button>
      </div>
    </header>
  );
};

export default Navbar;
