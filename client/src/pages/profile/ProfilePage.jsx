import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { User, Mail, Shield, Calendar, Wallet, Landmark, Key, Save, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { selectCurrentUser, updateUser, setWalletBalance } from '../../redux/slices/authSlice';
import authService from '../../services/authService';
import tradeService from '../../services/tradeService';

const fmt = (n, d = 2) =>
  n == null ? '—' : Number(n).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const cardVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0 },
};

const ProfilePage = () => {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);

  // Profile Form States
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  const [isProfileSaving, setIsProfileSaving] = useState(false);

  // Password Form States
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [isPasswordSaving, setIsPasswordSaving] = useState(false);

  // Wallet Top-up States
  const [topupAmount, setTopupAmount] = useState('');
  const [isTopupSaving, setIsTopupSaving] = useState(false);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!profileName || !profileEmail) return toast.error('Name and email are required');
    setIsProfileSaving(true);
    try {
      const res = await authService.updateProfile({ name: profileName, email: profileEmail });
      dispatch(updateUser(res.data?.data?.user));
      toast.success('Profile details updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setIsProfileSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    const { currentPassword, newPassword, confirmPassword } = passwordData;
    if (!currentPassword || !newPassword) return toast.error('All password fields are required');
    if (newPassword !== confirmPassword) return toast.error('New passwords do not match');
    if (newPassword.length < 6) return toast.error('Password must be at least 6 characters');

    setIsPasswordSaving(true);
    try {
      const res = await authService.changePassword({ currentPassword, newPassword });
      toast.success(res.data?.message || 'Password changed successfully');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setIsPasswordSaving(false);
    }
  };

  const handleTopup = async (e) => {
    e.preventDefault();
    const amount = parseFloat(topupAmount);
    if (isNaN(amount) || amount <= 0) return toast.error('Please enter a valid amount > ₹0');

    setIsTopupSaving(true);
    try {
      const res = await tradeService.topup(amount);
      dispatch(setWalletBalance(res.data?.data?.walletBalance));
      toast.success(`Successfully deposited ₹${fmt(amount)} into sandbox wallet!`);
      setTopupAmount('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to deposit funds');
    } finally {
      setIsTopupSaving(false);
    }
  };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      {/* Header */}
      <motion.div variants={cardVariants} style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 4 }}>User Profile</h1>
        <p style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>
          Manage your personal metadata, password settings, and simulated sandbox funds
        </p>
      </motion.div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 16, alignItems: 'start' }}>
        
        {/* Left Column: Account Details & Wallet Top-up */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          
          {/* Summary Card */}
          <motion.div className="card" variants={cardVariants} style={{ padding: 24, textAlign: 'center' }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%', background: 'var(--brand-primary)',
              color: '#fff', fontSize: 24, fontWeight: 700, display: 'flex', alignItems: 'center',
              justifyContent: 'center', margin: '0 auto 12px'
            }}>
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{user?.name}</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center', color: 'var(--text-tertiary)', fontSize: 12, marginBottom: 16 }}>
              <Shield size={13} /> Role: <span className="badge" style={{ fontSize: 10, padding: '1px 6px' }}>{user?.role}</span>
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'left' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <Mail size={14} style={{ color: 'var(--text-tertiary)' }} />
                <span style={{ color: 'var(--text-secondary)' }}>{user?.email}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <Calendar size={14} style={{ color: 'var(--text-tertiary)' }} />
                <span style={{ color: 'var(--text-secondary)' }}>
                  Joined: {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short' }) : '—'}
                </span>
              </div>
            </div>
          </motion.div>

          {/* Sandbox Top-up Card */}
          <motion.div className="card" variants={cardVariants} style={{ padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Wallet size={15} color="var(--brand-primary)" /> Simulated Sandbox Deposit
            </h3>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 14 }}>
              Instantly deposit simulated currency to purchase additional mock shares.
            </p>

            <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--success)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Landmark size={18} /> ₹{fmt(user?.wallet)}
            </div>

            <form onSubmit={handleTopup} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="number"
                  placeholder="Deposit amount (₹)..."
                  value={topupAmount}
                  onChange={(e) => setTopupAmount(e.target.value)}
                  className="input"
                  min="1"
                  required
                />
                <button type="submit" disabled={isTopupSaving} className="btn btn-primary" style={{ padding: '0 18px' }}>
                  {isTopupSaving ? '...' : 'Deposit'}
                </button>
              </div>

              {/* Shortcuts */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {[10000, 50000, 100000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setTopupAmount(amt.toString())}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: 11, padding: 6 }}
                  >
                    +{amt >= 100000 ? '1L' : amt >= 50000 ? '50k' : '10k'}
                  </button>
                ))}
              </div>
            </form>
          </motion.div>
        </div>

        {/* Right Column: Forms to edit Metadata & Passwords */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          
          {/* Edit Profile Form */}
          <motion.div className="card" variants={cardVariants} style={{ padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
              <User size={15} color="var(--brand-primary)" /> Profile Details
            </h3>
            <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  Full Name
                </label>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="input"
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  Email Address
                </label>
                <input
                  type="email"
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className="input"
                  required
                />
              </div>

              <button type="submit" disabled={isProfileSaving} className="btn btn-primary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 6, width: 'fit-content', marginTop: 4 }}>
                <Save size={14} /> {isProfileSaving ? 'Saving...' : 'Save Profile Details'}
              </button>
            </form>
          </motion.div>

          {/* Change Password Form */}
          <motion.div className="card" variants={cardVariants} style={{ padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Key size={15} color="var(--brand-primary)" /> Authentication Security
            </h3>
            <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  Current Password
                </label>
                <input
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData((p) => ({ ...p, currentPassword: e.target.value }))}
                  className="input"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                    New Password
                  </label>
                  <input
                    type="password"
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData((p) => ({ ...p, newPassword: e.target.value }))}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData((p) => ({ ...p, confirmPassword: e.target.value }))}
                    className="input"
                    required
                  />
                </div>
              </div>

              <button type="submit" disabled={isPasswordSaving} className="btn btn-primary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 6, width: 'fit-content', marginTop: 4 }}>
                <Key size={14} /> {isPasswordSaving ? 'Saving...' : 'Update Password'}
              </button>
            </form>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};

export default ProfilePage;
