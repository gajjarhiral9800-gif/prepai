
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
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

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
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
          setUser(data.user);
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
      sessionStorage.setItem('prepai_token', data.token);
      localStorage.setItem('prepai_token', data.token);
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
      sessionStorage.setItem('prepai_token', data.token);
      localStorage.setItem('prepai_token', data.token);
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
    sessionStorage.removeItem('prepai_token');
    localStorage.removeItem('prepai_token');
    setToken('');
    setUser(null);
  };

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
