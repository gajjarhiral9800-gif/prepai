import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserPlus, User, Mail, Lock, AlertCircle, Sparkles, CheckCircle2, Eye, EyeOff } from 'lucide-react';

function Register({ onSwitchToLogin, onRegisterSuccess }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Field-level error state
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();

  // JavaScript Validation Functions
  const validateName = (val) => {
    if (!val || typeof val !== 'string' || !val.trim()) {
      return 'Full name is required.';
    }
    const clean = val.trim();
    if (clean.length < 2) {
      return 'Name must be at least 2 characters.';
    }
    if (clean.length > 60) {
      return 'Name cannot exceed 60 characters.';
    }
    if (!/^[a-zA-Z\s'.\-]+$/.test(clean)) {
      return 'Name can only contain letters, spaces, and hyphens.';
    }
    return '';
  };

  const validateEmail = (val) => {
    if (!val || typeof val !== 'string' || !val.trim()) {
      return 'Email address is required.';
    }
    const clean = val.trim().toLowerCase();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(clean)) {
      return 'Please enter a valid email address (e.g. name@example.com).';
    }
    if (clean.length > 100) {
      return 'Email address cannot exceed 100 characters.';
    }
    return '';
  };

  const validatePassword = (val) => {
    if (!val) {
      return 'Password is required.';
    }
    if (val.length < 6) {
      return 'Password must be at least 6 characters long.';
    }
    if (val.length > 64) {
      return 'Password cannot exceed 64 characters.';
    }
    return '';
  };

  const validateConfirmPassword = (confirmVal, passVal) => {
    if (!confirmVal) {
      return 'Please confirm your password.';
    }
    if (confirmVal !== passVal) {
      return 'Passwords do not match.';
    }
    return '';
  };

  // Clear specific field error on change
  const handleFieldChange = (field, value, setter) => {
    setter(value);
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (generalError) {
      setGeneralError('');
    }
  };

  // Validate on blur
  const handleBlur = (field) => {
    let err = '';
    if (field === 'name') err = validateName(name);
    else if (field === 'email') err = validateEmail(email);
    else if (field === 'password') err = validatePassword(password);
    else if (field === 'confirmPassword') err = validateConfirmPassword(confirmPassword, password);

    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setGeneralError('');

    // Run full JavaScript validation on all fields
    const nameErr = validateName(name);
    const emailErr = validateEmail(email);
    const passErr = validatePassword(password);
    const confirmErr = validateConfirmPassword(confirmPassword, password);

    const newErrors = {};
    if (nameErr) newErrors.name = nameErr;
    if (emailErr) newErrors.email = emailErr;
    if (passErr) newErrors.password = passErr;
    if (confirmErr) newErrors.confirmPassword = confirmErr;

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = name.trim();
      const data = await register(cleanName, cleanEmail, password);
      if (onRegisterSuccess) {
        onRegisterSuccess(
          cleanEmail,
          data?.message || 'Account created successfully! Please log in to verify your account.'
        );
      } else if (onSwitchToLogin) {
        onSwitchToLogin();
      }
    } catch (err) {
      setGeneralError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card">
      <div className="auth-header">
        <div className="auth-logo-badge">
          <Sparkles className="icon-glow" size={28} />
        </div>
        <h2>Create Account</h2>
        <p>Join PrepAI to start mastering technical interviews</p>
      </div>

      {generalError && (
        <div className="alert-error">
          <AlertCircle size={18} />
          <span>{generalError}</span>
        </div>
      )}

      <form onSubmit={handleRegister} noValidate className="auth-form">
        {/* Full Name */}
        <div className="input-group">
          <label>Full Name</label>
          <div className="input-wrapper">
            <User className="input-icon" size={18} />
            <input
              type="text"
              placeholder="John Doe"
              value={name}
              onChange={(e) => handleFieldChange('name', e.target.value, setName)}
              onBlur={() => handleBlur('name')}
              style={{
                borderColor: fieldErrors.name ? '#ef4444' : undefined,
                boxShadow: fieldErrors.name ? '0 0 0 1px #ef4444' : undefined
              }}
            />
          </div>
          {fieldErrors.name && (
            <div className="auth-field-error">
              <AlertCircle size={13} />
              <span>{fieldErrors.name}</span>
            </div>
          )}
        </div>

        {/* Email Address */}
        <div className="input-group">
          <label>Email Address</label>
          <div className="input-wrapper">
            <Mail className="input-icon" size={18} />
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => handleFieldChange('email', e.target.value, setEmail)}
              onBlur={() => handleBlur('email')}
              style={{
                borderColor: fieldErrors.email ? '#ef4444' : undefined,
                boxShadow: fieldErrors.email ? '0 0 0 1px #ef4444' : undefined
              }}
            />
          </div>
          {fieldErrors.email && (
            <div className="auth-field-error">
              <AlertCircle size={13} />
              <span>{fieldErrors.email}</span>
            </div>
          )}
        </div>

        {/* Password */}
        <div className="input-group">
          <label>Password</label>
          <div className="input-wrapper">
            <Lock className="input-icon" size={18} />
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => handleFieldChange('password', e.target.value, setPassword)}
              onBlur={() => handleBlur('password')}
              style={{
                borderColor: fieldErrors.password ? '#ef4444' : undefined,
                boxShadow: fieldErrors.password ? '0 0 0 1px #ef4444' : undefined,
                paddingRight: '2.8rem'
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{
                position: 'absolute',
                right: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
              title={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {fieldErrors.password && (
            <div className="auth-field-error">
              <AlertCircle size={13} />
              <span>{fieldErrors.password}</span>
            </div>
          )}
        </div>

        {/* Confirm Password */}
        <div className="input-group">
          <label>Confirm Password</label>
          <div className="input-wrapper">
            <Lock className="input-icon" size={18} />
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => handleFieldChange('confirmPassword', e.target.value, setConfirmPassword)}
              onBlur={() => handleBlur('confirmPassword')}
              style={{
                borderColor: fieldErrors.confirmPassword ? '#ef4444' : undefined,
                boxShadow: fieldErrors.confirmPassword ? '0 0 0 1px #ef4444' : undefined,
                paddingRight: '2.8rem'
              }}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              style={{
                position: 'absolute',
                right: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
              title={showConfirmPassword ? 'Hide password' : 'Show password'}
            >
              {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {fieldErrors.confirmPassword && (
            <div className="auth-field-error">
              <AlertCircle size={13} />
              <span>{fieldErrors.confirmPassword}</span>
            </div>
          )}
        </div>

        <button type="submit" className="btn-primary auth-submit" disabled={loading}>
          {loading ? (
            <span className="spinner"></span>
          ) : (
            <>
              <UserPlus size={18} /> Register Now
            </>
          )}
        </button>
      </form>

      <div className="auth-footer">
        <span>Already have an account? </span>
        <button type="button" className="btn-link" onClick={onSwitchToLogin}>
          Log in
        </button>
      </div>
    </div>
  );
}

export default Register;
