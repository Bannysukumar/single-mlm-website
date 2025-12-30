import { useState, useEffect } from 'react';
import { useAuthContext } from '../context/AuthContext';
import { updateUserProfile } from '../services/userService';
import { getAvailablePackages } from '../services/adminService';
import { User, QrCode, Copy, Check, Package, Calendar, Shield } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export default function Profile() {
  const { userData } = useAuthContext();
  const [formData, setFormData] = useState({
    displayName: '',
    phone: '',
    email: ''
  });
  const [copied, setCopied] = useState(false);
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [packages, setPackages] = useState([]);

  useEffect(() => {
    if (userData) {
      setFormData({
        displayName: userData.displayName || '',
        phone: userData.phone || '',
        email: userData.email || ''
      });
    }
  }, [userData]);

  useEffect(() => {
    const loadPackages = async () => {
      try {
        const availablePackages = await getAvailablePackages();
        setPackages(availablePackages);
      } catch (error) {
        console.error('Error loading packages:', error);
      }
    };
    loadPackages();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccess('');
    setLoading(true);

    try {
      await updateUserProfile(userData.uid, {
        displayName: formData.displayName,
        phone: formData.phone
      });
      setSuccess('Profile updated successfully');
    } catch (error) {
      console.error('Update profile error:', error);
    } finally {
      setLoading(false);
    }
  };

  const copyReferralLink = () => {
    const referralLink = `${window.location.origin}/register?ref=${userData?.referralId}`;
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const referralLink = `${window.location.origin}/register?ref=${userData?.referralId}`;

  const getStatusBadge = (status) => {
    const statusConfig = {
      active: { label: 'Active', color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' },
      pending: { label: 'Pending', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300' },
      inactive: { label: 'Inactive', color: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300' },
      suspended: { label: 'Suspended', color: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300' },
      blocked: { label: 'Blocked', color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300' }
    };
    const config = statusConfig[status] || statusConfig.inactive;
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
        {config.label}
      </span>
    );
  };

  const getPackageName = (packageType) => {
    if (!packageType) return 'No Package';
    const pkg = packages.find(p => p.id === packageType);
    return pkg ? pkg.name : packageType;
  };

  const isPackageExpired = () => {
    if (!userData?.expiresAt) return false;
    const expiresAt = userData.expiresAt?.toDate ? userData.expiresAt.toDate() : new Date(userData.expiresAt);
    return expiresAt < new Date();
  };

  const getExpirationDate = () => {
    if (!userData?.expiresAt) return null;
    const expiresAt = userData.expiresAt?.toDate ? userData.expiresAt.toDate() : new Date(userData.expiresAt);
    return expiresAt;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Profile</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Manage your profile and referral information
        </p>
      </div>

      {/* Account Status Card */}
      <div className="card bg-gradient-to-r from-primary-50 to-primary-100 dark:from-primary-900/20 dark:to-primary-800/20">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
          <Shield className="w-5 h-5 mr-2" />
          Account Status & Package
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Account Status
            </label>
            <div>
              {getStatusBadge(userData?.status || 'pending')}
              {isPackageExpired() && userData?.status === 'active' && (
                <span className="ml-2 text-xs text-red-600 dark:text-red-400">(Expired)</span>
              )}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Package
            </label>
            <div className="flex items-center space-x-2">
              <Package className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              <span className="text-gray-900 dark:text-white font-medium">
                {getPackageName(userData?.packageType)}
              </span>
            </div>
            {userData?.packageDuration && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Duration: {userData.packageDuration} days
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Expires On
            </label>
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              <span className={`font-medium ${
                isPackageExpired() 
                  ? 'text-red-600 dark:text-red-400' 
                  : 'text-gray-900 dark:text-white'
              }`}>
                {getExpirationDate() 
                  ? getExpirationDate().toLocaleDateString('en-US', { 
                      weekday: 'short', 
                      year: 'numeric', 
                      month: 'short', 
                      day: 'numeric' 
                    })
                  : 'N/A'}
              </span>
            </div>
            {getExpirationDate() && !isPackageExpired() && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {Math.ceil((getExpirationDate().getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} days remaining
              </p>
            )}
            {isPackageExpired() && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                Package has expired. Please contact admin to renew.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Form */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
            <User className="w-5 h-5 mr-2" />
            Personal Information
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            {success && (
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg">
                {success}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Full Name
              </label>
              <input
                type="text"
                name="displayName"
                value={formData.displayName}
                onChange={handleChange}
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                disabled
                className="input-field bg-gray-100 dark:bg-gray-700 cursor-not-allowed"
              />
              <p className="mt-1 text-xs text-gray-500">Email cannot be changed</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Referral ID
              </label>
              <input
                type="text"
                value={userData?.referralId || ''}
                disabled
                className="input-field bg-gray-100 dark:bg-gray-700 cursor-not-allowed font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? 'Updating...' : 'Update Profile'}
            </button>
          </form>
        </div>

        {/* Referral Section */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Referral Information
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Referral Link
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={referralLink}
                  readOnly
                  className="input-field flex-1 font-mono text-sm"
                />
                <button
                  onClick={copyReferralLink}
                  className="btn-secondary flex items-center space-x-2"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Referral QR Code
              </label>
              <div className="flex justify-center p-4 bg-white dark:bg-gray-700 rounded-lg">
                {userData?.referralId && (
                  <QRCodeSVG
                    value={referralLink}
                    size={200}
                    level="H"
                    includeMargin={true}
                  />
                )}
              </div>
              <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
                Share this QR code for easy registration
              </p>
            </div>

            <div className="bg-primary-50 dark:bg-primary-900/20 rounded-lg p-4">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                How to Refer
              </h3>
              <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                <li>• Share your referral link or QR code</li>
                <li>• When someone registers using your link, they join your team</li>
                <li>• You earn direct income and level income from your downline</li>
                <li>• Build your team to unlock rewards and bonuses</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

