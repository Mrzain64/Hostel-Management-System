
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_URL = 'http://localhost:5000/api/auth';

function Login() {
  const navigate = useNavigate();

  const [loginType, setLoginType] = useState('admin');
  const [view, setView] = useState('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const resetMessages = () => {
    setError('');
    setMessage('');
  };

  const request = async (path, body, authenticated = false) => {
    const token = localStorage.getItem('token');

    const response = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authenticated && token
          ? { Authorization: `Bearer ${token}` }
          : {}),
      },
      body: JSON.stringify(body),
    });

    const text = await response.text();
    let data = {};

    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error('The server returned an invalid response.');
      }
    }

    if (!response.ok) {
      throw new Error(data.message || 'The request failed.');
    }

    return data;
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    resetMessages();
    setLoading(true);

    try {
      const data = await request('/login', {
        email: email.trim().toLowerCase(),
        password,
      });

      if (!data.token || !data.user) {
        throw new Error('Login response is missing account information.');
      }

      if (data.user.role !== loginType) {
        throw new Error(
          `This account is not registered for ${loginType === 'admin' ? 'Admin' : 'Student'} Login.`
        );
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      if (data.user.mustChangePassword) {
        setCurrentPassword(password);
        setPassword('');
        setView('change-password');
        setMessage('For security, change your temporary password to continue.');
        return;
      }

      navigate(data.user.role === 'admin' ? '/' : '/student', {
        replace: true,
      });
    } catch (err) {
      setError(err.message || 'Unable to log in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    resetMessages();

    if (newPassword.length < 12 || newPassword.length > 128) {
      setError('Your new password must be between 12 and 128 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }

    if (newPassword === currentPassword) {
      setError('Choose a password different from your temporary password.');
      return;
    }

    setLoading(true);

    try {
      await request(
        '/change-password',
        { currentPassword, newPassword },
        true
      );

      const savedUser = JSON.parse(localStorage.getItem('user') || '{}');
      savedUser.mustChangePassword = false;
      localStorage.setItem('user', JSON.stringify(savedUser));

      setMessage('Password changed successfully. Opening your portal...');

      navigate(savedUser.role === 'admin' ? '/' : '/student', {
        replace: true,
      });
    } catch (err) {
      setError(err.message || 'Unable to change your password.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (event) => {
    event.preventDefault();
    resetMessages();
    setLoading(true);

    try {
      const data = await request('/forgot-password', {
        email: email.trim().toLowerCase(),
      });

      setMessage(
        data.message ||
          'If an account exists for this email, password reset instructions have been sent.'
      );
      setView('reset-password');
    } catch (err) {
      setError(err.message || 'Unable to request a password reset.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    resetMessages();

    if (newPassword.length < 12 || newPassword.length > 128) {
      setError('Your new password must be between 12 and 128 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const data = await request('/reset-password', {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        newPassword,
      });

      setMessage(data.message || 'Password reset successfully. You can log in now.');
      setPassword('');
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setView('login');
    } catch (err) {
      setError(err.message || 'Unable to reset your password.');
    } finally {
      setLoading(false);
    }
  };

  const switchLoginType = (type) => {
    setLoginType(type);
    resetMessages();
    setPassword('');
  };

  const returnToLogin = () => {
    resetMessages();
    setView('login');
    setNewPassword('');
    setConfirmPassword('');
    setOtp('');
  };

  const cardStyle = (active) => ({
    flex: 1,
    minWidth: 0,
    padding: '16px',
    borderRadius: '12px',
    border: active ? '2px solid #2563eb' : '1px solid #d1d5db',
    background: active ? '#eff6ff' : '#ffffff',
    color: '#111827',
    cursor: 'pointer',
    textAlign: 'left',
  });

  const inputStyle = {
    display: 'block',
    boxSizing: 'border-box',
    width: '100%',
    padding: '11px 12px',
    marginTop: '6px',
    marginBottom: '16px',
    border: '1px solid #d1d5db',
    borderRadius: '7px',
    fontSize: '15px',
  };

  const buttonStyle = {
    width: '100%',
    padding: '12px',
    border: 'none',
    borderRadius: '7px',
    background: '#2563eb',
    color: '#ffffff',
    fontSize: '15px',
    fontWeight: 600,
    cursor: loading ? 'wait' : 'pointer',
    opacity: loading ? 0.7 : 1,
  };

  return (
    <main
      className="page"
      style={{
        minHeight: '100vh',
        boxSizing: 'border-box',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '24px',
        background: '#f3f4f6',
      }}
    >
      <section
        className="form-card"
        style={{
          width: '100%',
          maxWidth: '760px',
          boxSizing: 'border-box',
          padding: '28px',
          background: '#ffffff',
          borderRadius: '16px',
          boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
        }}
      >
        <h1 style={{ textAlign: 'center', marginTop: 0 }}>
          Hostel Management System
        </h1>

        <p style={{ textAlign: 'center', color: '#6b7280' }}>
          {view === 'change-password'
            ? 'Set a new password to continue'
            : view === 'forgot-password'
              ? 'Request a password reset'
              : view === 'reset-password'
                ? 'Verify your email OTP'
                : 'Choose your account type to sign in'}
        </p>

        {view === 'login' && (
          <>
            <div style={{ display: 'flex', gap: '12px', margin: '24px 0' }}>
              <button
                type="button"
                style={cardStyle(loginType === 'admin')}
                onClick={() => switchLoginType('admin')}
                aria-pressed={loginType === 'admin'}
              >
                <strong>Admin Login</strong>
                <p style={{ marginBottom: 0, color: '#6b7280' }}>
                  Manage hostel operations
                </p>
              </button>

              <button
                type="button"
                style={cardStyle(loginType === 'student')}
                onClick={() => switchLoginType('student')}
                aria-pressed={loginType === 'student'}
              >
                <strong>Student Login</strong>
                <p style={{ marginBottom: 0, color: '#6b7280' }}>
                  Access your student portal
                </p>
              </button>
            </div>

            <form onSubmit={handleLogin}>
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                style={inputStyle}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                required
              />

              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                style={inputStyle}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />

              <button type="submit" style={buttonStyle} disabled={loading}>
                {loading
                  ? 'Logging in...'
                  : `Login as ${loginType === 'admin' ? 'Admin' : 'Student'}`}
              </button>
            </form>

            <p style={{ textAlign: 'center', marginBottom: 0 }}>
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setView('forgot-password');
                }}
                style={{
                  border: 'none',
                  background: 'none',
                  color: '#2563eb',
                  cursor: 'pointer',
                  padding: '12px',
                }}
              >
                Forgot password?
              </button>
            </p>
          </>
        )}

        {view === 'change-password' && (
          <form onSubmit={handleChangePassword}>
            <label htmlFor="currentPassword">Temporary / Current Password</label>
            <input
              id="currentPassword"
              type="password"
              style={inputStyle}
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
              required
            />

            <label htmlFor="newPassword">New Password</label>
            <input
              id="newPassword"
              type="password"
              style={inputStyle}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
            />

            <label htmlFor="confirmPassword">Confirm New Password</label>
            <input
              id="confirmPassword"
              type="password"
              style={inputStyle}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
            />

            <button type="submit" style={buttonStyle} disabled={loading}>
              {loading ? 'Changing password...' : 'Change Password'}
            </button>
          </form>
        )}

        {view === 'forgot-password' && (
          <form onSubmit={handleForgotPassword}>
            <label htmlFor="resetEmail">Registered Email Address</label>
            <input
              id="resetEmail"
              type="email"
              style={inputStyle}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />

            <button type="submit" style={buttonStyle} disabled={loading}>
              {loading ? 'Sending request...' : 'Send Reset OTP'}
            </button>

            <button
              type="button"
              onClick={returnToLogin}
              style={{ ...buttonStyle, marginTop: '12px', background: '#6b7280' }}
            >
              Back to Login
            </button>
          </form>
        )}

        {view === 'reset-password' && (
          <form onSubmit={handleResetPassword}>
            <label htmlFor="otp">Six-Digit Email OTP</label>
            <input
              id="otp"
              type="text"
              style={inputStyle}
              value={otp}
              onChange={(event) =>
                setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))
              }
              inputMode="numeric"
              pattern="[0-9]{6}"
              autoComplete="one-time-code"
              maxLength={6}
              required
            />

            <label htmlFor="newPassword">New Password</label>
            <input
              id="newPassword"
              type="password"
              style={inputStyle}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
            />

            <label htmlFor="confirmPassword">Confirm New Password</label>
            <input
              id="confirmPassword"
              type="password"
              style={inputStyle}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
            />

            <button type="submit" style={buttonStyle} disabled={loading}>
              {loading ? 'Resetting password...' : 'Reset Password'}
            </button>

            <button
              type="button"
              onClick={returnToLogin}
              style={{ ...buttonStyle, marginTop: '12px', background: '#6b7280' }}
            >
              Back to Login
            </button>
          </form>
        )}

        {error && (
          <p
            role="alert"
            style={{
              color: '#b91c1c',
              background: '#fef2f2',
              padding: '12px',
              borderRadius: '7px',
              marginTop: '18px',
            }}
          >
            {error}
          </p>
        )}

        {message && (
          <p
            role="status"
            style={{
              color: '#166534',
              background: '#f0fdf4',
              padding: '12px',
              borderRadius: '7px',
              marginTop: '18px',
            }}
          >
            {message}
          </p>
        )}
      </section>
    </main>
  );
}

export default Login;
