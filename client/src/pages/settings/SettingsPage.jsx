import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Sun, Moon, Bell, ShieldAlert, RefreshCw, Smartphone, Mail, ToggleLeft, ToggleRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import { selectTheme, toggleTheme } from '../../redux/slices/uiSlice';
import { setWalletBalance } from '../../redux/slices/authSlice';
import { setPortfolio, setOrders } from '../../redux/slices/portfolioSlice';
import tradeService from '../../services/tradeService';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const cardVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0 },
};

const SettingsPage = () => {
  const dispatch = useDispatch();
  const theme = useSelector(selectTheme);

  // Settings State Hooks
  const [notifyTrades, setNotifyTrades] = useState(true);
  const [notifySystem, setNotifySystem] = useState(true);
  const [isResetSaving, setIsResetSaving] = useState(false);

  const handleResetSandbox = async () => {
    if (!window.confirm('🚨 WARNING: This will permanently delete all your portfolio holdings, order history records, and reset your simulated wallet back to ₹1,00,000.00. This cannot be undone. Are you sure?')) {
      return;
    }

    setIsResetSaving(true);
    try {
      const res = await tradeService.reset();
      // Reset local Redux state
      dispatch(setWalletBalance(res.data?.data?.walletBalance));
      dispatch(setPortfolio({ holdings: [], totalInvested: 0, realizedPnL: 0 }));
      dispatch(setOrders([]));
      toast.success(res.data?.message || 'Sandbox account wiped clean! ⚡');
    } catch {
      toast.error('Failed to reset sandbox account');
    } finally {
      setIsResetSaving(false);
    }
  };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      {/* Header */}
      <motion.div variants={cardVariants} style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 4 }}>Settings</h1>
        <p style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>
          Configure UI display configurations, alert logs, and system testing utilities
        </p>
      </motion.div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 640 }}>
        
        {/* Theme Preferences */}
        <motion.div className="card" variants={cardVariants} style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                {theme === 'dark' ? <Moon size={15} color="var(--brand-primary)" /> : <Sun size={15} color="var(--brand-primary)" />}
                Display Theme
              </h3>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Switch between high-contrast dark mode and premium light mode.
              </p>
            </div>
            <button
              onClick={() => dispatch(toggleTheme())}
              className="btn btn-secondary"
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', textTransform: 'capitalize' }}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </button>
          </div>
        </motion.div>

        {/* Notifications Preferences */}
        <motion.div className="card" variants={cardVariants} style={{ padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Bell size={15} color="var(--brand-primary)" /> Push Notifications Preferences
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              {
                title: 'Order Executions',
                desc: 'Get notified in real-time when your buy and sell trade orders execute.',
                state: notifyTrades,
                setter: setNotifyTrades
              },
              {
                title: 'System Activity Logs',
                desc: 'Receive alerts regarding wallet topups, sandbox resets, and admin actions.',
                state: notifySystem,
                setter: setNotifySystem
              }
            ].map(({ title, desc, state, setter }) => (
              <div key={title} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 12, borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ paddingRight: 16 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', lineHeight: 1.4 }}>{desc}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setter(!state)}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0, color: state ? 'var(--brand-primary)' : 'var(--text-tertiary)' }}
                >
                  {state ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
                </button>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Danger Zone */}
        <motion.div className="card" variants={cardVariants} style={{ padding: 20, borderColor: 'rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.02)' }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--danger)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldAlert size={15} /> Danger Zone
          </h3>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 16 }}>
            Resetting clears out all portfolios holdings, order history records, and resets mock funds back to ₹1,00,000.00.
          </p>

          <button
            onClick={handleResetSandbox}
            disabled={isResetSaving}
            className="btn btn-danger"
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, padding: '10px 18px' }}
          >
            <RefreshCw size={14} style={{ animation: isResetSaving ? 'spin 1s linear infinite' : 'none' }} />
            Wipe Portfolio & Reset Wallet
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default SettingsPage;
