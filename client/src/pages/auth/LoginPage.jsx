import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import { TrendingUp, Mail, Lock, Eye, EyeOff, ArrowRight, Loader } from 'lucide-react';
import toast from 'react-hot-toast';
import { setCredentials } from '../../redux/slices/authSlice';
import authService from '../../services/authService';

const LoginPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/dashboard';

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!formData.email) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errs.email = 'Invalid email address';
    if (!formData.password) errs.password = 'Password is required';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setIsLoading(true);
    try {
      const response = await authService.login(formData);
      const { user, accessToken } = response.data.data;
      dispatch(setCredentials({ user, accessToken }));
      toast.success(`Welcome back, ${user.name.split(' ')[0]}! 👋`);
      navigate(from, { replace: true });
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed. Please try again.';
      toast.error(message);
      if (error.response?.status === 401) {
        setErrors({ password: 'Invalid email or password' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const fillDemo = (role) => {
    if (role === 'admin') {
      setFormData({ email: 'admin@stockpulse.com', password: 'Admin@123' });
    } else {
      setFormData({ email: 'demo@stockpulse.com', password: 'Demo@123' });
    }
    setErrors({});
  };

  return (
    <div className="auth-page">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="auth-card"
      >
        {/* Logo */}
        <div className="auth-logo">
          <div className="auth-logo-icon">
            <TrendingUp size={20} strokeWidth={2.5} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              StockPulse
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontWeight: 500 }}>
              Trading Platform
            </div>
          </div>
        </div>

        {/* Heading */}
        <div className="auth-title">Sign in to your account</div>
        <div className="auth-subtitle">Enter your credentials to access your portfolio</div>

        {/* Demo Buttons */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          <button
            type="button"
            onClick={() => fillDemo('user')}
            className="btn btn-secondary btn-sm"
            style={{ flex: 1, fontSize: '12px' }}
          >
            Demo User
          </button>
          <button
            type="button"
            onClick={() => fillDemo('admin')}
            className="btn btn-secondary btn-sm"
            style={{ flex: 1, fontSize: '12px' }}
          >
            Demo Admin
          </button>
        </div>

        <div className="auth-divider"><span>or sign in with email</span></div>

        {/* Form */}
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {/* Email */}
          <div>
            <label className="input-label" htmlFor="email">Email address</label>
            <div className="input-wrapper">
              <Mail size={16} className="input-icon-left" />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className={`input has-icon-left ${errors.email ? 'error' : ''}`}
              />
            </div>
            {errors.email && (
              <div className="input-error">
                <span>{errors.email}</span>
              </div>
            )}
          </div>

          {/* Password */}
          <div>
            <label className="input-label" htmlFor="password">Password</label>
            <div className="input-wrapper">
              <Lock size={16} className="input-icon-left" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                className={`input has-icon-left has-icon-right ${errors.password ? 'error' : ''}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="input-icon-right"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && (
              <div className="input-error">
                <span>{errors.password}</span>
              </div>
            )}
          </div>

          {/* Submit */}
          <motion.button
            type="submit"
            disabled={isLoading}
            className="btn btn-primary btn-full"
            style={{ marginTop: 8, height: 44 }}
            whileTap={{ scale: 0.98 }}
          >
            {isLoading ? (
              <>
                <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign in</span>
                <ArrowRight size={16} />
              </>
            )}
          </motion.button>
        </form>

        {/* Footer Link */}
        <div className="auth-link">
          Don&apos;t have an account?{' '}
          <Link to="/register">Create account</Link>
        </div>
      </motion.div>
    </div>
  );
};

export default LoginPage;
