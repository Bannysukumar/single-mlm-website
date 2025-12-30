import { useState, useEffect } from 'react';
import { getAllUsers, updateUserStatus } from '../../services/userService';
import { activateUserWithPackage, deactivateUser, getAvailablePackages } from '../../services/adminService';
import { Users, Check, X, Search, Package, Calendar, Edit } from 'lucide-react';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showPackageModal, setShowPackageModal] = useState(false);
  const [packages, setPackages] = useState([]);
  const [selectedPackage, setSelectedPackage] = useState('');
  const [customDuration, setCustomDuration] = useState(30);
  const [activating, setActivating] = useState(false);
  const [changingStatus, setChangingStatus] = useState(null);

  // Available user statuses
  const userStatuses = [
    { value: 'pending', label: 'Pending', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300' },
    { value: 'active', label: 'Active', color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' },
    { value: 'inactive', label: 'Inactive', color: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300' },
    { value: 'suspended', label: 'Suspended', color: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300' },
    { value: 'blocked', label: 'Blocked', color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300' }
  ];

  useEffect(() => {
    const loadData = async () => {
      try {
        const [allUsers, availablePackages] = await Promise.all([
          getAllUsers(1000),
          getAvailablePackages()
        ]);
        setUsers(allUsers);
        setFilteredUsers(allUsers);
        setPackages(availablePackages);
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = users.filter(user =>
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.referralId?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredUsers(filtered);
    } else {
      setFilteredUsers(users);
    }
  }, [searchTerm, users]);

  const handleActivateWithPackage = async () => {
    if (!selectedUser || !selectedPackage) {
      alert('Please select a package');
      return;
    }

    if (!customDuration || customDuration < 1) {
      alert('Please enter a valid duration (at least 1 day)');
      return;
    }

    setActivating(true);
    try {
      const duration = customDuration;

      await activateUserWithPackage(selectedUser.uid, selectedPackage, duration);
      
      // Reload users to get fresh data from Firestore
      const [allUsers] = await Promise.all([
        getAllUsers(1000)
      ]);
      setUsers(allUsers);
      setFilteredUsers(allUsers);
      
      setShowPackageModal(false);
      setSelectedUser(null);
      setSelectedPackage('');
      setCustomDuration(30);
      alert(selectedUser.isActive ? 'Package updated successfully!' : 'User activated successfully with package!');
    } catch (error) {
      console.error('Error activating user:', error);
      alert('Failed to activate user: ' + error.message);
    } finally {
      setActivating(false);
    }
  };

  const handleDeactivate = async (uid) => {
    if (!confirm('Are you sure you want to deactivate this user? They will stop earning incomes.')) {
      return;
    }

    try {
      await deactivateUser(uid);
      const updatedUsers = users.map(user =>
        user.uid === uid ? { ...user, isActive: false, status: 'inactive' } : user
      );
      setUsers(updatedUsers);
      setFilteredUsers(updatedUsers);
      alert('User deactivated successfully');
    } catch (error) {
      console.error('Error deactivating user:', error);
      alert('Failed to deactivate user');
    }
  };

  const handleStatusChange = async (uid, newStatus) => {
    setChangingStatus(uid);
    try {
      await updateUserStatus(uid, newStatus);
      const updatedUsers = users.map(user =>
        user.uid === uid 
          ? { 
              ...user, 
              status: newStatus, 
              isActive: newStatus === 'active' // Update isActive for backward compatibility
            } 
          : user
      );
      setUsers(updatedUsers);
      setFilteredUsers(updatedUsers);
    } catch (error) {
      console.error('Error updating user status:', error);
      alert('Failed to update user status');
    } finally {
      setChangingStatus(null);
    }
  };

  const getStatusInfo = (status) => {
    return userStatuses.find(s => s.value === status) || userStatuses[2]; // Default to inactive
  };

  const openPackageModal = (user) => {
    setSelectedUser(user);
    setShowPackageModal(true);
    setSelectedPackage(user.packageType || '');
    // Set custom duration to user's current duration or package default
    if (user.packageDuration) {
      setCustomDuration(user.packageDuration);
    } else if (user.packageType) {
      const pkg = packages.find(p => p.id === user.packageType);
      setCustomDuration(pkg?.duration || 30);
    } else {
      setCustomDuration(30);
    }
  };

  const getPackageName = (packageType) => {
    const pkg = packages.find(p => p.id === packageType);
    return pkg ? pkg.name : packageType || 'No Package';
  };

  const isPackageExpired = (user) => {
    if (!user.expiresAt) return false;
    const expiresAt = user.expiresAt?.toDate ? user.expiresAt.toDate() : new Date(user.expiresAt);
    return expiresAt < new Date();
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">User Management</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Manage all platform users and activate with packages
        </p>
      </div>

      {/* Search */}
      <div className="card">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, email, or referral ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-10"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Referral ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Package
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Expires
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredUsers.map((user) => {
                const expired = isPackageExpired(user);
                return (
                  <tr key={user.uid}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {user.displayName || 'N/A'}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {user.email}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-mono text-gray-900 dark:text-white">
                        {user.referralId}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {getPackageName(user.packageType)}
                      </div>
                      {user.packageDuration && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {user.packageDuration} days
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        <select
                          value={user.status || 'pending'}
                          onChange={(e) => handleStatusChange(user.uid, e.target.value)}
                          disabled={changingStatus === user.uid}
                          className={`text-xs font-medium px-2 py-1 rounded-full border-0 cursor-pointer ${
                            getStatusInfo(user.status || 'pending').color
                          } ${changingStatus === user.uid ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          {userStatuses.map((status) => (
                            <option key={status.value} value={status.value}>
                              {status.label}
                            </option>
                          ))}
                        </select>
                        {expired && (user.status === 'active' || !user.status) && (
                          <span className="text-xs text-red-600 dark:text-red-400" title="Package Expired">
                            (Expired)
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      {user.expiresAt ? (
                        user.expiresAt.toDate ? (
                          user.expiresAt.toDate().toLocaleDateString()
                        ) : (
                          new Date(user.expiresAt).toLocaleDateString()
                        )
                      ) : (
                        'N/A'
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => openPackageModal(user)}
                          className="flex items-center space-x-1 px-3 py-1 rounded text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                          title={user.isActive ? "Change Package" : "Activate with Package"}
                        >
                          <Edit className="w-4 h-4" />
                          <span>{user.isActive ? 'Change Package' : 'Activate'}</span>
                        </button>
                        {user.isActive && !expired && (
                          <button
                            onClick={() => handleDeactivate(user.uid)}
                            className="flex items-center space-x-1 px-3 py-1 rounded text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                          >
                            <X className="w-4 h-4" />
                            <span>Deactivate</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredUsers.length === 0 && (
          <div className="text-center py-8">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">No users found</p>
          </div>
        )}
      </div>

      {/* Package Selection Modal */}
      {showPackageModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              {selectedUser.isActive ? 'Change Package' : 'Activate User'}: {selectedUser.displayName || selectedUser.email}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Select Package <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedPackage}
                  onChange={(e) => {
                    setSelectedPackage(e.target.value);
                    // Reset custom duration when package changes
                    if (e.target.value) {
                      const pkg = packages.find(p => p.id === e.target.value);
                      if (pkg) {
                        setCustomDuration(pkg.duration);
                      }
                    }
                  }}
                  className="input-field w-full"
                >
                  <option value="">-- Select a package --</option>
                  {packages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.name} - {pkg.duration} days (₹{pkg.price})
                    </option>
                  ))}
                </select>
              </div>

              {selectedPackage && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Package Duration (days) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={customDuration}
                      onChange={(e) => setCustomDuration(parseInt(e.target.value) || 1)}
                      className="input-field w-full"
                      placeholder="Enter duration in days"
                    />
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Default: {packages.find(p => p.id === selectedPackage)?.duration || 30} days
                    </p>
                  </div>

                  {/* Expiration Date Preview */}
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      <span className="text-sm font-medium text-blue-900 dark:text-blue-300">
                        Package Expiration Date
                      </span>
                    </div>
                    <p className="text-lg font-bold text-blue-700 dark:text-blue-400">
                      {(() => {
                        const duration = customDuration || packages.find(p => p.id === selectedPackage)?.duration || 30;
                        const expirationDate = new Date();
                        expirationDate.setDate(expirationDate.getDate() + duration);
                        return expirationDate.toLocaleDateString('en-US', { 
                          weekday: 'long', 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        });
                      })()}
                    </p>
                    <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                      ({customDuration || packages.find(p => p.id === selectedPackage)?.duration || 30} days from today)
                    </p>
                  </div>
                </>
              )}

              <div className="flex items-center space-x-3 pt-4">
                <button
                  onClick={handleActivateWithPackage}
                  disabled={activating || !selectedPackage || !customDuration}
                  className="btn-primary flex items-center space-x-2"
                >
                  <Check className="w-4 h-4" />
                  <span>{activating ? 'Processing...' : (selectedUser.isActive ? 'Update Package' : 'Activate User')}</span>
                </button>
                <button
                  onClick={() => {
                    setShowPackageModal(false);
                    setSelectedUser(null);
                    setSelectedPackage('');
                    setCustomDuration(30);
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
