
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from 'react';

const AuthContext = createContext();

export const API_URL =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? '' : 'https://prepai-2nwb.onrender.com');

export function resolveApiUrl(path) {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

const ADMIN_IDLE_TIMEOUT_MS = 15 * 60 * 1000;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const tokenFromLocalStorageRef = useRef(
    !sessionStorage.getItem('prepai_token') && Boolean(localStorage.getItem('prepai_token'))
  );
  const [token, setToken] = useState(
    () => sessionStorage.getItem('prepai_token') || localStorage.getItem('prepai_token') || ''
  );
  const [loading, setLoading] = useState(true);

  // All API requests go to Render backend
  const apiFetch = async (url, options = {}) => {
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

    const headers = {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers,
    };

    const currentToken =
      token ||
      sessionStorage.getItem('prepai_token') ||
      localStorage.getItem('prepai_token');

    if (currentToken) {
      headers.Authorization = `Bearer ${currentToken}`;
    }

    const fullUrl = resolveApiUrl(url);

    const res = await fetch(fullUrl, {
      ...options,
      headers,
    });

    const contentType = res.headers.get('content-type') || '';

    if (!contentType.includes('application/json')) {
      throw new Error(
        `Backend returned non-JSON response (HTTP ${res.status}). Check Render backend.`
      );
    }

    const data = await res.json();

    if (!res.ok) {
      if (res.status === 401 && !url.includes('/api/auth/login')) {
        sessionStorage.removeItem('prepai_token');
        localStorage.removeItem('prepai_token');
        setToken('');
        setUser(null);
      }
      throw new Error(data.error || 'An error occurred');
    }

    return data;
  };

  // Verify existing session
  useEffect(() => {
    let cancelled = false;

    const fetchMe = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const data = await apiFetch('/api/auth/me');

        if (!cancelled) {
          // Never auto-open Admin Panel from persistent localStorage across browser restarts/new tabs
          if (data.user?.role === 'admin' && tokenFromLocalStorageRef.current) {
            sessionStorage.removeItem('prepai_token');
            localStorage.removeItem('prepai_token');
            tokenFromLocalStorageRef.current = false;
            setToken('');
            setUser(null);
          } else {
            if (data.user?.role === 'admin') {
              localStorage.removeItem('prepai_token');
            }
            setUser(data.user);
          }
        }
      } catch (err) {
        console.warn('Token verification failed:', err.message);

        if (!cancelled) {
          sessionStorage.removeItem('prepai_token');
          localStorage.removeItem('prepai_token');
          setToken('');
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchMe();

    return () => {
      cancelled = true;
    };
  }, [token]);

  // Login
  const login = async (email, password) => {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
      }),
    });

    if (data.otpRequired) {
      return data;
    }

    if (data.token) {
      tokenFromLocalStorageRef.current = false;
      sessionStorage.setItem('prepai_token', data.token);
      if (data.user?.role === 'admin') {
        // Admin sessions stay tab-scoped only and never persist in localStorage
        localStorage.removeItem('prepai_token');
      } else {
        localStorage.setItem('prepai_token', data.token);
      }
      setToken(data.token);
      setUser(data.user);
    }

    return data;
  };

  // Registration
  const register = async (name, email, password) => {
    return apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      }),
    });
  };

  // Verify OTP
  const verifyOtp = async (email, otp) => {
    const data = await apiFetch('/api/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        otp: String(otp).trim(),
      }),
    });

    if (data.token) {
      tokenFromLocalStorageRef.current = false;
      sessionStorage.setItem('prepai_token', data.token);
      if (data.user?.role === 'admin') {
        // Admin sessions stay tab-scoped only and never persist in localStorage
        localStorage.removeItem('prepai_token');
      } else {
        localStorage.setItem('prepai_token', data.token);
      }
      setToken(data.token);
      setUser(data.user);
    }

    return data;
  };

  // Resend OTP
  const resendOtp = async (email) => {
    return apiFetch('/api/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
      }),
    });
  };

  // Forgot password
  const forgotPassword = async (email) => {
    return apiFetch('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
      }),
    });
  };

  // Reset password
  const resetPassword = async (email, otp, newPassword) => {
    return apiFetch('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        otp: String(otp).trim(),
        newPassword,
      }),
    });
  };

  // Logout
  const logout = () => {
    tokenFromLocalStorageRef.current = false;
    sessionStorage.removeItem('prepai_token');
    localStorage.removeItem('prepai_token');
    setToken('');
    setUser(null);
  };

  // Auto-logout Admin after 15 minutes of inactivity
  useEffect(() => {
    if (!user || user.role !== 'admin') return;

    let idleTimer;
    const resetTimer = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        logout();
      }, ADMIN_IDLE_TIMEOUT_MS);
    };

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      clearTimeout(idleTimer);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        verifyOtp,
        resendOtp,
        register,
        forgotPassword,
        resetPassword,
        logout,
        apiFetch,
        API_URL,
        resolveApiUrl,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
