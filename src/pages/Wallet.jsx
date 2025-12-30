import { useState, useEffect } from 'react';
import { useAuthContext } from '../context/AuthContext';
import { getUserWallet, requestWithdrawal, getWithdrawalHistory } from '../services/incomeService';
import { Wallet as WalletIcon, ArrowUpRight, History } from 'lucide-react';

export default function Wallet() {
  const { userData } = useAuthContext();
  const [wallet, setWallet] = useState(null);
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showWithdrawalForm, setShowWithdrawalForm] = useState(false);
  const [withdrawalData, setWithdrawalData] = useState({
    amount: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    accountHolderName: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const loadData = async () => {
      if (!userData) return;

      try {
        const [walletData, withdrawalHistory] = await Promise.all([
          getUserWallet(userData.uid),
          getWithdrawalHistory(userData.uid)
        ]);

        setWallet(walletData);
        setWithdrawals(withdrawalHistory);
      } catch (error) {
        console.error('Error loading wallet data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [userData]);

  const handleWithdrawalSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const amount = parseFloat(withdrawalData.amount);
    if (!amount || amount <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    if (amount < 500) {
      setError('Minimum withdrawal amount is ₹500');
      return;
    }

    if (amount > (wallet?.availableBalance || 0)) {
      setError('Insufficient balance');
      return;
    }

    try {
      const result = await requestWithdrawal(userData.uid, amount, {
        bankName: withdrawalData.bankName,
        accountNumber: withdrawalData.accountNumber,
        ifscCode: withdrawalData.ifscCode,
        accountHolderName: withdrawalData.accountHolderName
      });

      if (result.success) {
        setSuccess('Withdrawal request submitted successfully');
        setShowWithdrawalForm(false);
        setWithdrawalData({
          amount: '',
          bankName: '',
          accountNumber: '',
          ifscCode: '',
          accountHolderName: ''
        });
        // Reload wallet data
        const walletData = await getUserWallet(userData.uid);
        setWallet(walletData);
        const withdrawalHistory = await getWithdrawalHistory(userData.uid);
        setWithdrawals(withdrawalHistory);
      }
    } catch (error) {
      setError(error.message || 'Failed to submit withdrawal request');
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>;
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'rejected':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Wallet</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Manage your earnings and withdrawals
        </p>
      </div>

      {/* Wallet Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card bg-gradient-to-br from-primary-500 to-primary-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-primary-100 text-sm font-medium">Available Balance</p>
              <p className="mt-2 text-3xl font-bold">₹{(wallet?.availableBalance || 0).toFixed(2)}</p>
            </div>
            <WalletIcon className="w-12 h-12 text-primary-200" />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Earned</p>
              <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                ₹{(wallet?.totalEarned || 0).toFixed(2)}
              </p>
            </div>
            <ArrowUpRight className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Withdrawn</p>
              <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                ₹{(wallet?.totalWithdrawn || 0).toFixed(2)}
              </p>
            </div>
            <ArrowUpRight className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Pending</p>
              <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                ₹{(wallet?.pendingBalance || 0).toFixed(2)}
              </p>
            </div>
            <History className="w-8 h-8 text-yellow-600" />
          </div>
        </div>
      </div>

      {/* Withdrawal Request */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Request Withdrawal
          </h3>
          <button
            onClick={() => setShowWithdrawalForm(!showWithdrawalForm)}
            className="btn-primary"
          >
            {showWithdrawalForm ? 'Cancel' : 'Request Withdrawal'}
          </button>
        </div>

        {showWithdrawalForm && (
          <form onSubmit={handleWithdrawalSubmit} className="space-y-4 mt-4">
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
                {error}
              </div>
            )}
            {success && (
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg">
                {success}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Amount (Minimum ₹500)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="500"
                  max={wallet?.availableBalance || 0}
                  value={withdrawalData.amount}
                  onChange={(e) => setWithdrawalData({ ...withdrawalData, amount: e.target.value })}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Bank Name
                </label>
                <input
                  type="text"
                  value={withdrawalData.bankName}
                  onChange={(e) => setWithdrawalData({ ...withdrawalData, bankName: e.target.value })}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Account Number
                </label>
                <input
                  type="text"
                  value={withdrawalData.accountNumber}
                  onChange={(e) => setWithdrawalData({ ...withdrawalData, accountNumber: e.target.value })}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  IFSC Code
                </label>
                <input
                  type="text"
                  value={withdrawalData.ifscCode}
                  onChange={(e) => setWithdrawalData({ ...withdrawalData, ifscCode: e.target.value.toUpperCase() })}
                  className="input-field"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Account Holder Name
                </label>
                <input
                  type="text"
                  value={withdrawalData.accountHolderName}
                  onChange={(e) => setWithdrawalData({ ...withdrawalData, accountHolderName: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn-primary w-full">
              Submit Withdrawal Request
            </button>
          </form>
        )}
      </div>

      {/* Withdrawal History */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Withdrawal History
        </h3>
        {withdrawals.length === 0 ? (
          <div className="text-center py-8">
            <History className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">No withdrawal requests yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Bank Details
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {withdrawals.map((withdrawal) => (
                  <tr key={withdrawal.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      {withdrawal.requestedAt?.toLocaleDateString?.() || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      ₹{withdrawal.amount?.toFixed(2) || '0.00'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(withdrawal.status)}`}>
                        {withdrawal.status?.toUpperCase() || 'PENDING'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                      {withdrawal.bankDetails?.bankName || 'N/A'} - {withdrawal.bankDetails?.accountNumber?.slice(-4) || '****'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

