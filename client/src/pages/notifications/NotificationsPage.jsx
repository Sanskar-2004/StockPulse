import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Bell, CheckCheck, Trash2, TrendingUp, TrendingDown, Info, Star, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  selectNotifications,
  selectUnreadCount,
  setNotifications,
  markRead,
  markAllRead as markAllReadLocal,
} from '../../redux/slices/notificationsSlice';
import { notificationService } from '../../services/watchlistService';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const itemVariants = {
  hidden: { opacity: 0, x: -12 },
  visible: { opacity: 1, x: 0 },
};

const typeConfig = {
  TRADE: { icon: TrendingUp, color: '#22C55E', bg: 'rgba(34,197,94,0.1)', label: 'Trade' },
  PRICE_ALERT: { icon: AlertCircle, color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', label: 'Alert' },
  WATCHLIST: { icon: Star, color: '#8B5CF6', bg: 'rgba(139,92,246,0.1)', label: 'Watchlist' },
  SYSTEM: { icon: Info, color: '#3B82F6', bg: 'rgba(59,130,246,0.1)', label: 'System' },
};

const timeAgo = (dateStr) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

const NotificationsPage = () => {
  const dispatch = useDispatch();
  const notifications = useSelector(selectNotifications);
  const unreadCount = useSelector(selectUnreadCount);

  useEffect(() => {
    notificationService.getAll({ limit: 50 })
      .then((res) => {
        const { notifications: notifs = [] } = res.data?.data || {};
        dispatch(setNotifications(notifs));
      })
      .catch(console.error);
  }, [dispatch]);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id);
      dispatch(markRead(id));
    } catch {
      toast.error('Failed to mark as read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      dispatch(markAllReadLocal());
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to mark all as read');
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationService.delete(id);
      dispatch(setNotifications(notifications.filter((n) => n._id !== id)));
    } catch {
      toast.error('Failed to delete');
    }
  };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      {/* Header */}
      <motion.div variants={itemVariants} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em' }}>Notifications</h1>
            {unreadCount > 0 && (
              <span style={{
                background: 'var(--danger)', color: '#fff', fontSize: 11, fontWeight: 700,
                padding: '2px 8px', borderRadius: 99, minWidth: 22, textAlign: 'center',
              }}>
                {unreadCount}
              </span>
            )}
          </div>
          <p style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>
            {notifications.length} total · {unreadCount} unread
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="btn btn-secondary btn-sm"
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <CheckCheck size={13} />
            Mark all read
          </button>
        )}
      </motion.div>

      {/* Notifications List */}
      {notifications.length === 0 ? (
        <motion.div variants={itemVariants} className="card" style={{ textAlign: 'center', padding: 48 }}>
          <Bell size={40} style={{ color: 'var(--text-tertiary)', opacity: 0.4, marginBottom: 12 }} />
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>No notifications yet</div>
          <div style={{ fontSize: 13, color: 'var(--text-tertiary)' }}>
            Trade a stock to see your activity appear here
          </div>
        </motion.div>
      ) : (
        <motion.div className="card" style={{ padding: 0 }} variants={itemVariants}>
          {notifications.map((notif, idx) => {
            const config = typeConfig[notif.type] || typeConfig.SYSTEM;
            const Icon = config.icon;
            const isLast = idx === notifications.length - 1;

            return (
              <motion.div
                key={notif._id}
                variants={itemVariants}
                onClick={() => !notif.read && handleMarkRead(notif._id)}
                style={{
                  display: 'flex', alignItems: 'flex-start', gap: 14, padding: '14px 20px',
                  borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)',
                  background: notif.read ? 'transparent' : 'rgba(37,99,235,0.04)',
                  cursor: notif.read ? 'default' : 'pointer',
                  transition: 'background 0.15s',
                  position: 'relative',
                }}
                onMouseEnter={(e) => !notif.read && (e.currentTarget.style.background = 'rgba(37,99,235,0.07)')}
                onMouseLeave={(e) => !notif.read && (e.currentTarget.style.background = 'rgba(37,99,235,0.04)')}
              >
                {/* Unread dot */}
                {!notif.read && (
                  <div style={{
                    position: 'absolute', left: 6, top: '50%', transform: 'translateY(-50%)',
                    width: 6, height: 6, borderRadius: '50%', background: 'var(--brand-primary)',
                  }} />
                )}

                {/* Icon */}
                <div style={{
                  width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                  background: config.bg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon size={17} color={config.color} />
                </div>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                    <span style={{ fontSize: 13, fontWeight: notif.read ? 500 : 700, color: 'var(--text-primary)' }}>
                      {notif.title}
                    </span>
                    <span style={{
                      fontSize: 10, fontWeight: 600, color: config.color,
                      background: config.bg, padding: '1px 6px', borderRadius: 99,
                    }}>
                      {config.label}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {notif.message}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 4 }}>
                    {timeAgo(notif.createdAt)}
                  </div>
                </div>

                {/* Delete button */}
                <button
                  onClick={(e) => { e.stopPropagation(); handleDelete(notif._id); }}
                  style={{
                    border: 'none', background: 'transparent', cursor: 'pointer',
                    color: 'var(--text-tertiary)', padding: 4, borderRadius: 6, flexShrink: 0,
                    transition: 'color 0.15s',
                  }}
                  onMouseEnter={(e) => (e.target.style.color = 'var(--danger)')}
                  onMouseLeave={(e) => (e.target.style.color = 'var(--text-tertiary)')}
                >
                  <Trash2 size={13} />
                </button>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </motion.div>
  );
};

export default NotificationsPage;
