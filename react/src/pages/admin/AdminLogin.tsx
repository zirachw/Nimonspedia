import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Toast from '@/components/ui/Toast';
import Card from '@/components/ui/Card';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validateForm = (): boolean => {
    let isValid = true;

    setEmailError('');
    setPasswordError('');

    if (!email.trim()) {
      setEmailError('Email is required');
      isValid = false;
    }

    if (!password.trim()) {
      setPasswordError('Password is required');
      isValid = false;
    }

    return isValid;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch('/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        if (response.status === 502 || response.status === 503) {
          setToastMessage('Server is unavailable. Please try again later.');
          return;
        }

        const contentType = response.headers.get('content-type');
        if (contentType?.includes('application/json')) {
          const data = await response.json();
          setToastMessage(data.error || 'Invalid email or password');
        } else {
          setToastMessage(`Server error: ${response.status} ${response.statusText}`);
        }
        return;
      }

      const data = await response.json();

      if (data.success) {
        localStorage.setItem('admin_token', data.data.token);
        navigate('/admin/dashboard');
      } else {
        setToastMessage(data.error || 'Invalid email or password');
      }
    } catch (err) {
      if (err instanceof TypeError && err.message.includes('Failed to fetch')) {
        setToastMessage('Cannot connect to server. Please check if the server is running.');
      } else if (err instanceof Error) {
        setToastMessage(err.message || 'Network error');
      } else {
        setToastMessage('Network error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {toastMessage && (
        <Toast
          message={toastMessage}
          type="error"
          onClose={() => setToastMessage(null)}
        />
      )}

      <div className="min-h-screen w-full flex items-center justify-center px-5 py-5 bg-bg">
        <Card className="w-full max-w-[450px] shadow-[0_10px_40px_rgba(0,0,0,0.1)]" padding="lg">
          <div className="text-center mb-8">
            <h3 className="font-bold text-text mb-2">Welcome Back</h3>
            <p className="text-text-light">Login to Nimonspedia</p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-5">
              <Input
                type="email"
                id="email"
                label="Email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError('');
                }}
                autoComplete="email"
                placeholder="Enter your email"
                required
                disabled={submitting}
                error={emailError}
              />
            </div>

            <div className="mb-5">
              <label htmlFor="password" className="block mb-2 text-sm font-medium text-gray-900">
                Password
                <span className="text-red-500 ml-1">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError('');
                  }}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  required
                  disabled={submitting}
                  className={`w-full px-4 py-2.5 pr-12 border rounded-lg text-sm focus:outline-none transition-colors ${
                    passwordError ? 'border-red-500 focus:border-red-500' : 'border-gray-300 focus:border-primary'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 text-lg p-1"
                  tabIndex={-1}
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
              {passwordError && <p className="mt-1 text-xs text-red-600">{passwordError}</p>}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={submitting}
              disabled={submitting}
            >
              {submitting ? 'Logging in...' : 'Login'}
            </Button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-text">
              Not an admin?{' '}
              <a href="/" className="text-primary underline font-semibold hover:text-primary-dark">
                Go to homepage
              </a>
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}
