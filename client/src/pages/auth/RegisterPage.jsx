import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import { TrendingUp, User, Mail, Lock, Eye, EyeOff, ArrowRight, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { setCredentials } from '../../redux/slices/authSlice';
import authService from '../../services/authService';

const getPasswordStrength = (password) => {
  if (!password) return { score: 0, label: '', width: '0%', cls: '' };
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const map = [
    { label: '', width: '0%', cls: '' },
    { label: 'Weak', width: '20%', cls: 'strength-weak' },
    { label: 'Fair', width: '40%', cls: 'strength-fair' },
    { label: 'Good', width: '65%', cls: 'strength-good' },
    { label: 'Strong', width: '85%', cls: 'strength-good' },
    { label: 'Excellent', width: '100%', cls: 'strength-strong' },
  ];
  return map[Math.min(score, 5)];
};

const RegisterPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const strength = getPasswordStrength(formData.password);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!formData.name || formData.name.length < 2) errs.name = 'Name must be at least 2 characters';
    if (!formData.email || !/\S+@\S+\.\S+/.test(formData.email)) errs.email = 'Valid email is required';
    if (!formData.password || formData.password.length < 6) errs.password = 'Password must be at least 6 characters';
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password))
      errs.password = 'Must include uppercase, lowercase, and number';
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
      const response = await authService.register(formData);
      const { user, accessToken } = response.data.data;
      dispatch(setCredentials({ user, accessToken }));
      toast.success(`Welcome to StockPulse, ${user.name.split(' ')[0]}! 🎉`);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed. Please try again.';
      toast.error(message);
      if (error.response?.data?.errors) {
        const fieldErrors = {};
        error.response.data.errors.forEach((err) => {
          fieldErrors[err.field] = err.message;
        });
        setErrors(fieldErrors);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const requirements = [
    { label: 'At least 6 characters', met: formData.password.length >= 6 },
    { label: 'One uppercase letter', met: /[A-Z]/.test(formData.password) },
    { label: 'One lowercase letter', met: /[a-z]/.test(formData.password) },
    { label: 'One number', met: /[0-9]/.test(formData.password) },
  ];

  return (
    <div className="auth-page">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="auth-card"
        style={{ maxWidth: 460 }}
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

        <div className="auth-title">Create your account</div>
        <div className="auth-subtitle">
          Start with ₹1,00,000 virtual balance. Trade freely.
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {/* Name */}
          <div>
            <label className="input-label" htmlFor="name">Full name</label>
            <div className="input-wrapper">
              <User size={16} className="input-icon-left" />
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="John Doe"
                className={`input has-icon-left ${errors.name ? 'error' : ''}`}
              />
            </div>
            {errors.name && <div className="input-error"><span>{errors.name}</span></div>}
          </div>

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
            {errors.email && <div className="input-error"><span>{errors.email}</span></div>}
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
                autoComplete="new-password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Create a strong password"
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

            {/* Password Strength */}
            {formData.password && (
              <div className="password-strength" style={{ marginTop: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Strength</span>
                  <span style={{ fontSize: '11px', fontWeight: 600 }}>{strength.label}</span>
                </div>
                <div className="password-strength-bar">
                  <motion.div
                    className={`password-strength-fill ${strength.cls}`}
                    animate={{ width: strength.width }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 16px', marginTop: 8 }}>
                  {requirements.map((req) => (
                    <div
                      key={req.label}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: '11px',
                        color: req.met ? 'var(--success)' : 'var(--text-tertiary)',
                        transition: 'color 0.2s',
                      }}
                    >
                      <CheckCircle2 size={11} />
                      {req.label}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {errors.password && <div className="input-error"><span>{errors.password}</span></div>}
          </div>

          {/* Terms note */}
          <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', lineHeight: 1.5 }}>
            By creating an account, you agree to our{' '}
            <span style={{ color: 'var(--brand-primary)', cursor: 'pointer' }}>Terms of Service</span>{' '}
            and{' '}
            <span style={{ color: 'var(--brand-primary)', cursor: 'pointer' }}>Privacy Policy</span>.
          </p>

          {/* Submit */}
          <motion.button
            type="submit"
            disabled={isLoading}
            className="btn btn-primary btn-full"
            style={{ height: 44 }}
            whileTap={{ scale: 0.98 }}
          >
            {isLoading ? (
              <>
                <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                <span>Creating account...</span>
              </>
            ) : (
              <>
                <span>Create account</span>
                <ArrowRight size={16} />
              </>
            )}
          </motion.button>
        </form>

        <div className="auth-link">
          Already have an account?{' '}
          <Link to="/login">Sign in</Link>
        </div>
      </motion.div>
    </div>
  );
};

export default RegisterPage;
