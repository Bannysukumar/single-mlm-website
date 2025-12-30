import { useState, useEffect } from 'react';
import { useAuthContext } from '../context/AuthContext';
import { getDirectDownline, getUplineChain } from '../services/userService';
import { Users, ChevronDown, ChevronUp } from 'lucide-react';

export default function Team() {
  const { userData } = useAuthContext();
  const [downline, setDownline] = useState([]);
  const [upline, setUpline] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!userData) return;

      try {
        const [direct, uplineChain] = await Promise.all([
          getDirectDownline(userData.uid),
          getUplineChain(userData.uid)
        ]);

        setDownline(direct);
        setUpline(uplineChain);
      } catch (error) {
        console.error('Error loading team data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [userData]);

  if (loading) {
    return <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Team</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Single-Leg Team Structure
        </p>
      </div>

      {/* Upline Chain */}
      {upline.length > 0 && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
            <ChevronUp className="w-5 h-5 mr-2" />
            Upline Chain
          </h2>
          <div className="space-y-3">
            {upline.map((member, index) => (
              <div
                key={member.uid}
                className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center">
                    <span className="text-primary-600 dark:text-primary-400 font-semibold">
                      {upline.length - index}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {member.displayName || member.email}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {member.referralId} • Level {upline.length - index}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {member.directCount || 0} Directs
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Current User */}
      <div className="card bg-primary-50 dark:bg-primary-900/20 border-2 border-primary-200 dark:border-primary-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-primary-600 rounded-full flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 dark:text-white">
                {userData?.displayName || userData?.email} (You)
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {userData?.referralId} • Position: {userData?.position || 0}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-gray-900 dark:text-white">
              {downline.length} Direct Referrals
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {userData?.totalDownline || 0} Total Team
            </p>
          </div>
        </div>
      </div>

      {/* Direct Downline */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
          <ChevronDown className="w-5 h-5 mr-2" />
          Direct Referrals ({downline.length})
        </h2>
        {downline.length === 0 ? (
          <div className="text-center py-8">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">
              No direct referrals yet. Start sharing your referral ID!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {downline.map((member, index) => (
              <div
                key={member.uid}
                className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                    <span className="text-green-600 dark:text-green-400 font-semibold">
                      {index + 1}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {member.displayName || member.email}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {member.referralId} • Joined {member.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {member.directCount || 0} Directs
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {member.isActive ? 'Active' : 'Inactive'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

