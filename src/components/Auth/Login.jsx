import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  LogIn,
  Mail,
  Lock,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  KeyRound,
  Eye,
  EyeOff
} from 'lucide-react';

function Login({ onSwitchToRegister, prefilledEmail = '', initialSuccessMsg = '' }) {
  // mode: 'login' | 'forgot-request' | 'forgot-verify'
  const [mode, setMode] = useState('login');
  
  // Login fields
  const [email, setEmail] = useState(prefilledEmail || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password fields
  const [forgotEmail, setForgotEmail] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const otpInputsRef = useRef([]);

  // Field-level error states (JavaScript Validations)
  const [loginErrors, setLoginErrors] = useState({});
  const [forgotEmailError, setForgotEmailError] = useState('');
  const [resetErrors, setResetErrors] = useState({});

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState(initialSuccessMsg || '');
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const { login, forgotPassword, resetPassword } = useAuth();

  const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  const validateLoginEmail = (val) => {
    if (!val || typeof val !== 'string' || !val.trim()) {
      return 'Email address is required.';
    }
    if (!EMAIL_REGEX.test(val.trim())) {
      return 'Please enter a valid email address (e.g. name@example.com).';
    }
    return '';
  };

  const validateLoginPassword = (val) => {
    if (!val) {
      return 'Password is required.';
    }
    if (val.length < 6) {
      return 'Password must be at least 6 characters long.';
    }
    return '';
  };

  useEffect(() => {
    if (prefilledEmail) {
      setEmail(prefilledEmail);
    }
    if (initialSuccessMsg) {
      setSuccessMsg(initialSuccessMsg);
    }
  }, [prefilledEmail, initialSuccessMsg]);

  // Handle Resend cooldown countdown
  useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Focus the first OTP box when entering forgot-verify step
  useEffect(() => {
    if (mode === 'forgot-verify') {
      setTimeout(() => {
        otpInputsRef.current[0]?.focus();
      }, 100);
    }
  }, [mode]);

  // ==========================================
  // 1. Direct Login (Instant Home Page Access)
  // ==========================================
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    // JavaScript Validation for Login
    const emailErr = validateLoginEmail(email);
    const passErr = validateLoginPassword(password);

    const errs = {};
    if (emailErr) errs.email = emailErr;
    if (passErr) errs.password = passErr;

    if (Object.keys(errs).length > 0) {
      setLoginErrors(errs);
      return;
    }

    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (err) {
      setError(err.message || 'Login failed. Please check your email and password.');
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // 2. Forgot Password - Step 1: Request OTP
  // ==========================================
  const handleForgotRequestSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setForgotEmailError('');

    const emailErr = validateLoginEmail(forgotEmail);
    if (emailErr) {
      setForgotEmailError(emailErr);
      return;
    }

    setLoading(true);
    try {
      const res = await forgotPassword(forgotEmail.trim().toLowerCase());
      setSuccessMsg(res.message || `A 6-digit verification code was sent to ${forgotEmail}`);
      setResendCooldown(60);
      setMode('forgot-verify');
      setOtpDigits(['', '', '', '', '', '']);
    } catch (err) {
      setError(err.message || 'Could not send reset code. Please check your email.');
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // 3. Forgot Password - Step 2: Reset & Save
  // ==========================================
  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setResetErrors({});

    const otpCode = otpDigits.join('').trim();
    const errs = {};

    if (!otpCode || otpCode.length !== 6 || !/^\d{6}$/.test(otpCode)) {
      errs.otp = 'Please enter all 6 numeric digits of your verification code.';
    }

    if (!newPassword) {
      errs.newPassword = 'New password is required.';
    } else if (newPassword.length < 6) {
      errs.newPassword = 'New password must be at least 6 characters long.';
    }

    if (!confirmPassword) {
      errs.confirmPassword = 'Please confirm your new password.';
    } else if (newPassword !== confirmPassword) {
      errs.confirmPassword = 'New password and confirm password do not match.';
    }

    if (Object.keys(errs).length > 0) {
      setResetErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const res = await resetPassword(forgotEmail.trim().toLowerCase(), otpCode, newPassword);
      setEmail(forgotEmail);
      setPassword('');
      setOtpDigits(['', '', '', '', '', '']);
      setNewPassword('');
      setConfirmPassword('');
      setMode('login');
      setSuccessMsg(res.message || 'Password updated successfully! You can now sign in with your new password.');
    } catch (err) {
      setError(err.message || 'Failed to reset password. Please check the verification code.');
    } finally {
      setLoading(false);
    }
  };

  // OTP digit input handlers
  const handleDigitChange = (index, value) => {
    const cleanVal = value.replace(/[^0-9]/g, '');
    const newDigits = [...otpDigits];

    if (cleanVal.length > 1) {
      handlePasteDigits(cleanVal);
      return;
    }

    newDigits[index] = cleanVal;
    setOtpDigits(newDigits);

    // Auto-advance to next box
    if (cleanVal && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  const handlePasteDigits = (pastedText) => {
    const cleanPasted = pastedText.replace(/[^0-9]/g, '').slice(0, 6);
    if (!cleanPasted) return;

    const newDigits = ['', '', '', '', '', ''];
    for (let i = 0; i < cleanPasted.length; i++) {
      newDigits[i] = cleanPasted[i];
    }
    setOtpDigits(newDigits);

    const nextIndex = Math.min(cleanPasted.length, 5);
    otpInputsRef.current[nextIndex]?.focus();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text');
    handlePasteDigits(pasted);
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || loading) return;
    setError('');
    setLoading(true);
    try {
      const res = await forgotPassword(forgotEmail.trim().toLowerCase());
      setSuccessMsg(res.message || `A new verification code was sent to ${forgotEmail}`);
      setResendCooldown(60);
      setOtpDigits(['', '', '', '', '', '']);
    } catch (err) {
      setError(err.message || 'Failed to resend code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card">
      {/* ========================================================
          MODE 1: STANDARD DIRECT LOGIN (INSTANT ACCESS)
          ======================================================== */}
      {mode === 'login' && (
        <>
          <div className="auth-header">
            <div className="auth-logo-badge">
              <Sparkles className="icon-glow" size={28} />
            </div>
            <h2>Welcome Back</h2>
            <p>Sign in with your email and password to access your dashboard.</p>
          </div>

          {error && (
            <div className="alert-error">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {successMsg && !error && (
            <div className="alert-success">
              <CheckCircle2 size={18} />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} noValidate className="auth-form">
            <div className="input-group">
              <label>Email Address</label>
              <div className="input-wrapper">
                <Mail className="input-icon" size={18} />
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (loginErrors.email) setLoginErrors((prev) => ({ ...prev, email: '' }));
                    if (error) setError('');
                  }}
                  onBlur={() => {
                    const err = validateLoginEmail(email);
                    setLoginErrors((prev) => ({ ...prev, email: err }));
                  }}
                  autoComplete="email"
                  style={{
                    borderColor: loginErrors.email ? '#ef4444' : undefined,
                    boxShadow: loginErrors.email ? '0 0 0 1px #ef4444' : undefined
                  }}
                />
              </div>
              {loginErrors.email && (
                <div className="auth-field-error">
                  <AlertCircle size={13} />
                  <span>{loginErrors.email}</span>
                </div>
              )}
            </div>

            <div className="input-group">
              <div className="input-label-row">
                <label>Password</label>
                <button
                  type="button"
                  className="btn-link-forgot"
                  onClick={() => {
                    setForgotEmail(email);
                    setError('');
                    setSuccessMsg('');
                    setLoginErrors({});
                    setForgotEmailError('');
                    setMode('forgot-request');
                  }}
                >
                  Forgot password?
                </button>
              </div>
              <div className="input-wrapper">
                <Lock className="input-icon" size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (loginErrors.password) setLoginErrors((prev) => ({ ...prev, password: '' }));
                    if (error) setError('');
                  }}
                  onBlur={() => {
                    const err = validateLoginPassword(password);
                    setLoginErrors((prev) => ({ ...prev, password: err }));
                  }}
                  autoComplete="current-password"
                  style={{
                    borderColor: loginErrors.password ? '#ef4444' : undefined,
                    boxShadow: loginErrors.password ? '0 0 0 1px #ef4444' : undefined,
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
              {loginErrors.password && (
                <div className="auth-field-error">
                  <AlertCircle size={13} />
                  <span>{loginErrors.password}</span>
                </div>
              )}
            </div>

            <button type="submit" className="btn-primary auth-submit" disabled={loading}>
              {loading ? (
                <span className="spinner"></span>
              ) : (
                <>
                  <LogIn size={18} /> Sign In to PrepAI
                </>
              )}
            </button>
          </form>

          <div className="auth-footer">
            <span>Don't have an account? </span>
            <button type="button" className="btn-link" onClick={onSwitchToRegister}>
              Register now
            </button>
          </div>
        </>
      )}

      {/* ========================================================
          MODE 2: FORGOT PASSWORD - STEP 1 (REQUEST OTP)
          ======================================================== */}
      {mode === 'forgot-request' && (
        <>
          <div className="auth-header">
            <div className="auth-logo-badge" style={{ background: 'linear-gradient(135deg, #f59e0b, #ef4444)' }}>
              <KeyRound className="icon-glow" size={28} />
            </div>
            <h2>Reset Password</h2>
            <p>Enter your registered email address and we'll send a 6-digit verification code to reset your password.</p>
          </div>

          {error && (
            <div className="alert-error">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {successMsg && !error && (
            <div className="alert-success">
              <CheckCircle2 size={18} />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleForgotRequestSubmit} noValidate className="auth-form">
            <div className="input-group">
              <label>Registered Email Address</label>
              <div className="input-wrapper">
                <Mail className="input-icon" size={18} />
                <input
                  type="email"
                  placeholder="Enter your registered email..."
                  value={forgotEmail}
                  onChange={(e) => {
                    setForgotEmail(e.target.value);
                    if (forgotEmailError) setForgotEmailError('');
                    if (error) setError('');
                  }}
                  onBlur={() => {
                    const err = validateLoginEmail(forgotEmail);
                    setForgotEmailError(err);
                  }}
                  autoComplete="email"
                  autoFocus
                  style={{
                    borderColor: forgotEmailError ? '#ef4444' : undefined,
                    boxShadow: forgotEmailError ? '0 0 0 1px #ef4444' : undefined
                  }}
                />
              </div>
              {forgotEmailError && (
                <div className="auth-field-error">
                  <AlertCircle size={13} />
                  <span>{forgotEmailError}</span>
                </div>
              )}
            </div>

            <button type="submit" className="btn-primary auth-submit" disabled={loading}>
              {loading ? (
                <span className="spinner"></span>
              ) : (
                <>
                  <Mail size={18} /> Send Verification Code
                </>
              )}
            </button>

            <button
              type="button"
              className="btn-secondary"
              style={{ width: '100%', justifyContent: 'center', marginTop: '0.4rem' }}
              onClick={() => {
                setError('');
                setSuccessMsg('');
                setForgotEmailError('');
                setMode('login');
              }}
              disabled={loading}
            >
              <ArrowLeft size={16} /> Back to Sign In
            </button>
          </form>

          <div className="auth-footer">
            <span>Remember your password? </span>
            <button 
              type="button" 
              className="btn-link" 
              onClick={() => { setError(''); setSuccessMsg(''); setMode('login'); }}
            >
              Sign In
            </button>
          </div>
        </>
      )}

      {/* ========================================================
          MODE 3: FORGOT PASSWORD - STEP 2 (ENTER OTP & NEW PASSWORD)
          ======================================================== */}
      {mode === 'forgot-verify' && (
        <>
          <div className="auth-header">
            <div className="auth-logo-badge" style={{ background: 'linear-gradient(135deg, #10b981, #06b6d4)' }}>
              <ShieldCheck className="icon-glow" size={28} />
            </div>
            <h2>Choose New Password</h2>
            <p>Enter the 6-digit recovery code sent to:</p>
            <div className="otp-email-badge">
              <Mail size={14} />
              <span>{forgotEmail}</span>
            </div>
          </div>

          {error && (
            <div className="alert-error">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {successMsg && !error && (
            <div className="alert-success">
              <CheckCircle2 size={18} />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleResetPasswordSubmit} noValidate className="auth-form">
            {/* 6 Digit OTP Input Boxes */}
            <div className="input-group">
              <label>6-Digit Verification Code</label>
              <div className="otp-boxes-wrapper" onPaste={handlePaste}>
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => (otpInputsRef.current[index] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => {
                      handleDigitChange(index, e.target.value);
                      if (resetErrors.otp) setResetErrors((prev) => ({ ...prev, otp: '' }));
                      if (error) setError('');
                    }}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className="otp-box"
                    style={{
                      borderColor: resetErrors.otp ? '#ef4444' : undefined,
                      boxShadow: resetErrors.otp ? '0 0 0 1px #ef4444' : undefined
                    }}
                  />
                ))}
              </div>

              {resetErrors.otp && (
                <div className="auth-field-error" style={{ justifyContent: 'center', marginTop: '0.5rem' }}>
                  <AlertCircle size={13} />
                  <span>{resetErrors.otp}</span>
                </div>
              )}

              <div className="otp-meta">
                <span>Didn't receive the code?</span>
                <button
                  type="button"
                  className="otp-resend-btn"
                  onClick={handleResend}
                  disabled={resendCooldown > 0 || loading}
                >
                  <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div className="input-group">
              <label>New Password (min 6 characters)</label>
              <div className="input-wrapper">
                <Lock className="input-icon" size={18} />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  placeholder="Enter your new password..."
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (resetErrors.newPassword) setResetErrors((prev) => ({ ...prev, newPassword: '' }));
                    if (error) setError('');
                  }}
                  onBlur={() => {
                    if (!newPassword || newPassword.length < 6) {
                      setResetErrors((prev) => ({ ...prev, newPassword: 'New password must be at least 6 characters long.' }));
                    }
                  }}
                  style={{
                    borderColor: resetErrors.newPassword ? '#ef4444' : undefined,
                    boxShadow: resetErrors.newPassword ? '0 0 0 1px #ef4444' : undefined,
                    paddingRight: '2.8rem'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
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
                  title={showNewPassword ? 'Hide password' : 'Show password'}
                >
                  {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {resetErrors.newPassword && (
                <div className="auth-field-error">
                  <AlertCircle size={13} />
                  <span>{resetErrors.newPassword}</span>
                </div>
              )}
            </div>

            {/* Confirm New Password */}
            <div className="input-group">
              <label>Confirm New Password</label>
              <div className="input-wrapper">
                <Lock className="input-icon" size={18} />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Re-enter your new password..."
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (resetErrors.confirmPassword) setResetErrors((prev) => ({ ...prev, confirmPassword: '' }));
                    if (error) setError('');
                  }}
                  onBlur={() => {
                    if (!confirmPassword) {
                      setResetErrors((prev) => ({ ...prev, confirmPassword: 'Confirm password is required.' }));
                    } else if (confirmPassword !== newPassword) {
                      setResetErrors((prev) => ({ ...prev, confirmPassword: 'Passwords do not match.' }));
                    }
                  }}
                  style={{
                    borderColor: resetErrors.confirmPassword ? '#ef4444' : undefined,
                    boxShadow: resetErrors.confirmPassword ? '0 0 0 1px #ef4444' : undefined,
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
              {resetErrors.confirmPassword && (
                <div className="auth-field-error">
                  <AlertCircle size={13} />
                  <span>{resetErrors.confirmPassword}</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="btn-primary auth-submit"
              disabled={loading}
            >
              {loading ? (
                <span className="spinner"></span>
              ) : (
                <>
                  <KeyRound size={18} /> Update Password & Save
                </>
              )}
            </button>

            <button
              type="button"
              className="btn-secondary"
              style={{ width: '100%', justifyContent: 'center', marginTop: '0.4rem' }}
              onClick={() => {
                setError('');
                setSuccessMsg('');
                setMode('login');
              }}
              disabled={loading}
            >
              <ArrowLeft size={16} /> Back to Sign In
            </button>
          </form>
        </>
      )}
    </div>
  );
}

export default Login;
