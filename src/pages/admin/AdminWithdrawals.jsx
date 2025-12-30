import { useState, useEffect } from 'react';
import { getPendingWithdrawals, processWithdrawal } from '../../services/adminService';
import { getUserById } from '../../services/userService';
import { Clock, Check, X } from 'lucide-react';

export default function AdminWithdrawals() {
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);
  const [selectedWithdrawal, setSelectedWithdrawal] = useState(null);
  const [adminNotes, setAdminNotes] = useState('');

  useEffect(() => {
    const loadWithdrawals = async () => {
      try {
        const pending = await getPendingWithdrawals();
        // Enrich with user data
        const enriched = await Promise.all(
          pending.map(async (withdrawal) => {
            const user = await getUserById(withdrawal.userId);
            return { ...withdrawal, user };
          })
        );
        setWithdrawals(enriched);
      } catch (error) {
        console.error('Error loading withdrawals:', error);
      } finally {
        setLoading(false);
      }
    };

    loadWithdrawals();
  }, []);

  const handleProcess = async (withdrawalId, status) => {
    if (!adminNotes && status === 'rejected') {
      alert('Please provide a reason for rejection');
      return;
    }

    setProcessing(withdrawalId);
    try {
      await processWithdrawal(withdrawalId, status, adminNotes);
      setWithdrawals(withdrawals.filter(w => w.id !== withdrawalId));
      setSelectedWithdrawal(null);
      setAdminNotes('');
    } catch (error) {
      console.error('Error processing withdrawal:', error);
      alert('Failed to process withdrawal');
    } finally {
      setProcessing(null);
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Withdrawal Management</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Approve or reject withdrawal requests
        </p>
      </div>

      {withdrawals.length === 0 ? (
        <div className="card text-center py-8">
          <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">No pending withdrawals</p>
        </div>
      ) : (
        <div className="space-y-4">
          {withdrawals.map((withdrawal) => (
            <div key={withdrawal.id} className="card">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-4 mb-4">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">User</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {withdrawal.user?.displayName || withdrawal.user?.email || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Amount</p>
                      <p className="font-semibold text-lg text-gray-900 dark:text-white">
                        ₹{withdrawal.amount?.toFixed(2) || '0.00'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Requested</p>
                      <p className="text-sm text-gray-900 dark:text-white">
                        {withdrawal.requestedAt?.toLocaleDateString() || 'N/A'}
                      </p>
                    </div>
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-4">
                    <h4 className="font-medium text-gray-900 dark:text-white mb-2">Bank Details</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-gray-600 dark:text-gray-400">Bank:</span>{' '}
                        <span className="text-gray-900 dark:text-white">
                          {withdrawal.bankDetails?.bankName || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-600 dark:text-gray-400">Account:</span>{' '}
                        <span className="text-gray-900 dark:text-white">
                          {withdrawal.bankDetails?.accountNumber || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-600 dark:text-gray-400">IFSC:</span>{' '}
                        <span className="text-gray-900 dark:text-white">
                          {withdrawal.bankDetails?.ifscCode || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-600 dark:text-gray-400">Holder:</span>{' '}
                        <span className="text-gray-900 dark:text-white">
                          {withdrawal.bankDetails?.accountHolderName || 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {selectedWithdrawal === withdrawal.id && (
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Admin Notes (Required for rejection)
                      </label>
                      <textarea
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        className="input-field"
                        rows="3"
                        placeholder="Add notes or reason for rejection..."
                      />
                    </div>
                  )}

                  <div className="flex items-center space-x-3">
                    {selectedWithdrawal !== withdrawal.id ? (
                      <>
                        <button
                          onClick={() => {
                            setSelectedWithdrawal(withdrawal.id);
                            setAdminNotes('');
                          }}
                          className="btn-secondary"
                        >
                          Review
                        </button>
                        <button
                          onClick={() => handleProcess(withdrawal.id, 'approved')}
                          disabled={processing === withdrawal.id}
                          className="btn-primary flex items-center space-x-2 bg-green-600 hover:bg-green-700"
                        >
                          <Check className="w-4 h-4" />
                          <span>Approve</span>
                        </button>
                        <button
                          onClick={() => {
                            setSelectedWithdrawal(withdrawal.id);
                          }}
                          className="btn-secondary flex items-center space-x-2 bg-red-600 hover:bg-red-700 text-white"
                        >
                          <X className="w-4 h-4" />
                          <span>Reject</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setSelectedWithdrawal(null);
                            setAdminNotes('');
                          }}
                          className="btn-secondary"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleProcess(withdrawal.id, 'approved')}
                          disabled={processing === withdrawal.id}
                          className="btn-primary flex items-center space-x-2 bg-green-600 hover:bg-green-700"
                        >
                          <Check className="w-4 h-4" />
                          <span>{processing === withdrawal.id ? 'Processing...' : 'Approve'}</span>
                        </button>
                        <button
                          onClick={() => handleProcess(withdrawal.id, 'rejected')}
                          disabled={processing === withdrawal.id || !adminNotes}
                          className="btn-secondary flex items-center space-x-2 bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
                        >
                          <X className="w-4 h-4" />
                          <span>{processing === withdrawal.id ? 'Processing...' : 'Reject'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

