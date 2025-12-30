import { useState, useEffect } from 'react';
import { getPlatformAnalytics } from '../../services/adminService';
import { Users, DollarSign, TrendingUp, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        const data = await getPlatformAnalytics();
        setAnalytics(data);
      } catch (error) {
        console.error('Error loading analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, []);

  if (loading) {
    return <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>;
  }

  const stats = [
    {
      name: 'Total Users',
      value: analytics?.totalUsers || 0,
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100 dark:bg-blue-900/20',
      link: '/admin/users'
    },
    {
      name: 'Active Users',
      value: analytics?.activeUsers || 0,
      icon: Users,
      color: 'text-green-600',
      bgColor: 'bg-green-100 dark:bg-green-900/20',
      link: '/admin/users'
    },
    {
      name: 'Total Income',
      value: `₹${(analytics?.totalIncome || 0).toFixed(2)}`,
      icon: DollarSign,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100 dark:bg-purple-900/20',
      link: '/admin/income'
    },
    {
      name: 'Total Withdrawn',
      value: `₹${(analytics?.totalWithdrawn || 0).toFixed(2)}`,
      icon: TrendingUp,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100 dark:bg-orange-900/20',
      link: '/admin/withdrawals'
    },
    {
      name: 'Today Registrations',
      value: analytics?.todayRegistrations || 0,
      icon: TrendingUp,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-100 dark:bg-indigo-900/20',
      link: '/admin/users'
    },
    {
      name: 'Pending Withdrawals',
      value: analytics?.pendingWithdrawals || 0,
      icon: Clock,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100 dark:bg-yellow-900/20',
      link: '/admin/withdrawals'
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Platform overview and analytics
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const StatCard = (
            <div className="card hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{stat.name}</p>
                  <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                  <Icon className={`w-6 h-6 ${stat.color}`} />
                </div>
              </div>
            </div>
          );

          return stat.link ? (
            <Link key={stat.name} to={stat.link}>
              {StatCard}
            </Link>
          ) : (
            <div key={stat.name}>{StatCard}</div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link
          to="/admin/users"
          className="card hover:shadow-lg transition-shadow cursor-pointer"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">User Management</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            View, activate, and manage all users
          </p>
        </Link>

        <Link
          to="/admin/withdrawals"
          className="card hover:shadow-lg transition-shadow cursor-pointer"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Withdrawal Requests</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Approve or reject withdrawal requests
          </p>
        </Link>

        <Link
          to="/admin/income"
          className="card hover:shadow-lg transition-shadow cursor-pointer"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Income Configuration</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Configure income percentages and rules
          </p>
        </Link>
      </div>
    </div>
  );
}

