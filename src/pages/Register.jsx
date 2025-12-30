import { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { registerUser } from '../services/authService';
import { UserPlus } from 'lucide-react';

export default function Register() {
  const [searchParams] = useSearchParams();
  const referralId = searchParams.get('ref');
  
  const [formData, setFormData] = useState({
    displayName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    referralId: referralId || ''
  });
  const [error, setError] = useState('');
  const [referralError, setReferralError] = useState('');
  const [referralValid, setReferralValid] = useState(false);
  const [validatingReferral, setValidatingReferral] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (referralId) {
      setFormData(prev => ({ ...prev, referralId: referralId }));
      // Validate the referral ID from URL
      if (referralId) {
        validateReferralId(referralId);
      }
    }
  }, [referralId]);

  // Debounced validation for referral ID
  useEffect(() => {
    if (!formData.referralId || formData.referralId.trim() === '') {
      setReferralValid(false);
      setReferralError('');
      return;
    }

    // Reset validation state when user types
    setReferralValid(false);
    setReferralError('');

    // Debounce validation - wait 500ms after user stops typing
    const timeoutId = setTimeout(() => {
      if (formData.referralId && formData.referralId.trim() !== '') {
        validateReferralId(formData.referralId);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [formData.referralId]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const validateReferralId = async (referralId) => {
    if (!referralId || referralId.trim() === '') {
      setReferralError('Referral code is required');
      setReferralValid(false);
      return false;
    }

    setValidatingReferral(true);
    setReferralError('');
    setReferralValid(false);

    try {
      const { getUserByReferralId } = await import('../services/userService');
      const referrer = await getUserByReferralId(referralId.trim().toUpperCase());
      
      if (!referrer) {
        setReferralError('Invalid referral code. Please enter a valid referral code.');
        setValidatingReferral(false);
        setReferralValid(false);
        return false;
      }

      if (!referrer.isActive) {
        setReferralError('This referral code belongs to an inactive account.');
        setValidatingReferral(false);
        setReferralValid(false);
        return false;
      }

      setReferralError('');
      setReferralValid(true);
      setValidatingReferral(false);
      return true;
    } catch (error) {
      console.error('Error validating referral:', error);
      setReferralError('Error validating referral code. Please try again.');
      setValidatingReferral(false);
      setReferralValid(false);
      return false;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setReferralError('');

    // Validate Full Name is provided
    if (!formData.displayName || formData.displayName.trim() === '') {
      setError('Full Name is required');
      return;
    }

    // Validate Email is provided
    if (!formData.email || formData.email.trim() === '') {
      setError('Email address is required');
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      setError('Please enter a valid email address');
      return;
    }

    // Validate referral code is provided
    if (!formData.referralId || formData.referralId.trim() === '') {
      setReferralError('Referral code is required to register');
      return;
    }

    // Validate referral code is valid
    const isValidReferral = await validateReferralId(formData.referralId);
    if (!isValidReferral) {
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      console.log('🔄 Starting registration...');
      const result = await registerUser(formData.email, formData.password, {
        displayName: formData.displayName,
        phone: formData.phone,
        referralId: formData.referralId
      });

      if (result.success) {
        console.log('✅ Registration successful!');
        // Wait a moment for Firestore to sync
        setTimeout(() => {
          navigate('/dashboard');
        }, 1000);
      }
    } catch (error) {
      console.error('❌ Registration error:', error);
      setError(error.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-primary-100 dark:from-gray-900 dark:to-gray-800 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 dark:text-white">
            Create your account
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
            Join the Single-Leg MLM Platform
          </p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <div>
              <label htmlFor="displayName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                id="displayName"
                name="displayName"
                type="text"
                required
                value={formData.displayName}
                onChange={handleChange}
                className="input-field mt-1"
                placeholder="Enter your full name"
              />
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Email address <span className="text-red-500">*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="input-field mt-1"
                placeholder="Enter your email"
              />
            </div>
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Phone Number
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                className="input-field mt-1"
                placeholder="Enter your phone number"
              />
            </div>
            <div>
              <label htmlFor="referralId" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Referral Code <span className="text-red-500">*</span>
              </label>
              <input
                id="referralId"
                name="referralId"
                type="text"
                required
                value={formData.referralId}
                onChange={handleChange}
                className={`input-field mt-1 ${referralId ? 'bg-gray-100 dark:bg-gray-700' : ''} ${referralId ? 'cursor-not-allowed' : ''}`}
                placeholder="Enter referral code"
                disabled={!!referralId}
                style={{ textTransform: 'uppercase' }}
              />
              {referralId && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">You were referred by: {referralId}</p>
              )}
              {validatingReferral && (
                <p className="mt-1 text-xs text-blue-600 dark:text-blue-400">Validating referral code...</p>
              )}
              {referralError && !validatingReferral && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{referralError}</p>
              )}
              {referralValid && !validatingReferral && !referralError && (
                <p className="mt-1 text-xs text-green-600 dark:text-green-400">✓ Valid referral code</p>
              )}
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                value={formData.password}
                onChange={handleChange}
                className="input-field mt-1"
                placeholder="Enter your password"
              />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                value={formData.confirmPassword}
                onChange={handleChange}
                className="input-field mt-1"
                placeholder="Confirm your password"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary flex items-center justify-center space-x-2"
            >
              <UserPlus className="w-5 h-5" />
              <span>{loading ? 'Creating account...' : 'Create account'}</span>
            </button>
          </div>

          <div className="text-center">
            <Link
              to="/login"
              className="text-sm text-primary-600 hover:text-primary-500 dark:text-primary-400"
            >
              Already have an account? Sign in
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

