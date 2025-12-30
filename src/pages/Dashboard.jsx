import { useState, useEffect } from 'react';
import { useAuthContext } from '../context/AuthContext';
import { getUserWallet } from '../services/incomeService';
import { getDirectDownline, getTotalDownlineCount } from '../services/userService';
import { DollarSign, Users, TrendingUp, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { userData, loading: authLoading } = useAuthContext();
  const [wallet, setWallet] = useState(null);
  const [directCount, setDirectCount] = useState(0);
  const [totalDownline, setTotalDownline] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!userData) {
        console.log('⏳ Waiting for user data...');
        setLoading(true);
        return;
      }

      setLoading(true);
      console.log('📊 Loading dashboard data for user:', userData.uid);
      
      try {
        const [walletData, direct, total] = await Promise.all([
          getUserWallet(userData.uid),
          getDirectDownline(userData.uid),
          getTotalDownlineCount(userData.uid)
        ]);

        console.log('✅ Dashboard data loaded:', {
          wallet: walletData,
          directCount: direct.length,
          totalDownline: total
        });

        setWallet(walletData);
        setDirectCount(direct.length);
        setTotalDownline(total);
      } catch (error) {
        console.error('❌ Error loading dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [userData]);

  if (authLoading || loading || !userData) {
    return <div className="flex flex-col justify-center items-center h-64 space-y-4">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      <p className="text-gray-600 dark:text-gray-400">
        {authLoading ? 'Loading user data...' : !userData ? 'Waiting for user data...' : 'Loading dashboard...'}
      </p>
    </div>;
  }

  const stats = [
    {
      name: 'Available Balance',
      value: `₹${(wallet?.availableBalance || 0).toFixed(2)}`,
      icon: Wallet,
      color: 'text-green-600',
      bgColor: 'bg-green-100 dark:bg-green-900/20'
    },
    {
      name: 'Total Earned',
      value: `₹${(wallet?.totalEarned || 0).toFixed(2)}`,
      icon: DollarSign,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100 dark:bg-blue-900/20'
    },
    {
      name: 'Direct Referrals',
      value: directCount,
      icon: Users,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100 dark:bg-purple-900/20'
    },
    {
      name: 'Total Team',
      value: totalDownline,
      icon: TrendingUp,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100 dark:bg-orange-900/20'
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Welcome back, {userData?.displayName || 'User'}!
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.name} className="card">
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
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link
          to="/team"
          className="card hover:shadow-lg transition-shadow cursor-pointer"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">My Team</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            View your single-leg team structure and downline members
          </p>
        </Link>

        <Link
          to="/income"
          className="card hover:shadow-lg transition-shadow cursor-pointer"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Income Details</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Check your income breakdown by type and level
          </p>
        </Link>

        <Link
          to="/wallet"
          className="card hover:shadow-lg transition-shadow cursor-pointer"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Wallet</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Manage your wallet and request withdrawals
          </p>
        </Link>
      </div>

      {/* Referral Info */}
      {userData?.referralId && (
        <div className="card bg-gradient-to-r from-primary-50 to-primary-100 dark:from-primary-900/20 dark:to-primary-800/20">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Your Referral ID</h3>
          <p className="text-2xl font-bold text-primary-600 dark:text-primary-400 mb-2">
            {userData.referralId}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Share this ID with others to refer them to the platform
          </p>
        </div>
      )}
    </div>
  );
}

