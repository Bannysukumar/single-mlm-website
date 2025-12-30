import { useState, useEffect } from 'react';
import { useAuthContext } from '../context/AuthContext';
import { getIncomeHistory, getLevelIncomeBreakdown } from '../services/incomeService';
import { DollarSign, TrendingUp } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function Income() {
  const { userData } = useAuthContext();
  const [incomeHistory, setIncomeHistory] = useState([]);
  const [levelBreakdown, setLevelBreakdown] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState('all');
  const [indexBuilding, setIndexBuilding] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      if (!userData) return;

      try {
        const [history, breakdown] = await Promise.all([
          getIncomeHistory(userData.uid),
          getLevelIncomeBreakdown(userData.uid).catch(err => {
            // If index is building, set flag and return empty array
            if (err.code === 'index-building' || err.message === 'INDEX_BUILDING') {
              setIndexBuilding(true);
              return [];
            }
            throw err;
          })
        ]);

        setIncomeHistory(history);
        setLevelBreakdown(breakdown);
      } catch (error) {
        console.error('Error loading income data:', error);
        // Check if it's an index building error
        if (error.code === 'index-building' || error.message === 'INDEX_BUILDING') {
          setIndexBuilding(true);
        }
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [userData]);

  const filteredHistory = selectedType === 'all' 
    ? incomeHistory 
    : incomeHistory.filter(item => item.incomeType === selectedType);

  const incomeByType = incomeHistory.reduce((acc, item) => {
    const type = item.incomeType || 'other';
    acc[type] = (acc[type] || 0) + (item.amount || 0);
    return acc;
  }, {});

  const chartData = Object.entries(incomeByType).map(([type, amount]) => ({
    type: type.charAt(0).toUpperCase() + type.slice(1),
    amount: amount
  }));

  if (loading) {
    return <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Income Details</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          View your income breakdown and history
        </p>
      </div>

      {/* Index Building Notice */}
      {indexBuilding && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-300 px-4 py-3 rounded-lg">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium">
                Firestore index is currently building
              </p>
              <p className="mt-1 text-sm">
                The income breakdown data will be available once the index is ready (typically 1-5 minutes). 
                Please refresh the page in a few minutes.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Income Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Object.entries(incomeByType).map(([type, amount]) => (
          <div key={type} className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 capitalize">
                  {type.replace(/([A-Z])/g, ' $1').trim()} Income
                </p>
                <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                  ₹{amount.toFixed(2)}
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-primary-600" />
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Income by Type
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="type" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="amount" fill="#0ea5e9" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {levelBreakdown.length > 0 && (
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Level Income Breakdown
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={levelBreakdown}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="level" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="totalAmount" stroke="#0ea5e9" name="Amount" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Level Breakdown */}
      {levelBreakdown.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Level-wise Income Summary
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Level
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Total Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Transactions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {levelBreakdown.map((item) => (
                  <tr key={item.level}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-3 py-1 bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 rounded-full text-sm font-medium">
                        Level {item.level}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      ₹{item.totalAmount.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      {item.count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Income History */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Income History
          </h3>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="input-field w-auto"
          >
            <option value="all">All Types</option>
            <option value="direct">Direct Income</option>
            <option value="level">Level Income</option>
            <option value="repurchase">Repurchase Income</option>
            <option value="newMember">New Member Income</option>
            <option value="reward">Reward Income</option>
          </select>
        </div>
        {filteredHistory.length === 0 ? (
          <div className="text-center py-8">
            <TrendingUp className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">No income records found</p>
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
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Description
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredHistory.map((item) => (
                  <tr key={item.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      {item.createdAt?.toLocaleDateString?.() || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 rounded text-xs font-medium capitalize">
                        {item.incomeType?.replace(/([A-Z])/g, ' $1').trim() || 'Other'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600 dark:text-green-400">
                      +₹{item.amount?.toFixed(2) || '0.00'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                      {item.description || `Level ${item.level || 'N/A'} income`}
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

