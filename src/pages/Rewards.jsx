import { useState, useEffect } from 'react';
import { useAuthContext } from '../context/AuthContext';
import { getUserRewards } from '../services/rewardsService';
import { Award, Gift, Trophy } from 'lucide-react';

export default function Rewards() {
  const { userData } = useAuthContext();
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadRewards = async () => {
      if (!userData) return;

      try {
        const userRewards = await getUserRewards(userData.uid);
        setRewards(userRewards);
      } catch (error) {
        console.error('Error loading rewards:', error);
      } finally {
        setLoading(false);
      }
    };

    loadRewards();
  }, [userData]);

  if (loading) {
    return <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Rewards & Achievements</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Track your progress towards exciting rewards
        </p>
      </div>

      {rewards.length === 0 && !loading && (
        <div className="card text-center py-8">
          <Award className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">
            No rewards available yet. Check back later!
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {rewards.map((reward) => (
          <div
            key={reward.id}
            className={`card ${
              reward.status === 'unlocked' 
                ? 'border-2 border-green-500 bg-green-50 dark:bg-green-900/20' 
                : ''
            }`}
          >
            <div className="flex items-start space-x-4">
              <div className={`p-3 rounded-lg ${
                reward.status === 'unlocked' 
                  ? 'bg-green-100 dark:bg-green-900' 
                  : 'bg-gray-100 dark:bg-gray-700'
              }`}>
                {reward.status === 'unlocked' ? (
                  <Trophy className="w-6 h-6 text-green-600 dark:text-green-400" />
                ) : (
                  <Award className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                )}
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                  {reward.name}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  {reward.description || reward.criteria}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-500 mb-3">
                  Reward: {reward.rewardValue} ({reward.rewardType})
                </p>
                {reward.status === 'locked' && (
                  <div>
                    <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
                      <span>Progress</span>
                      <span>{reward.progress || 0}%</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-primary-600 h-2 rounded-full transition-all"
                        style={{ width: `${reward.progress || 0}%` }}
                      ></div>
                    </div>
                  </div>
                )}
                {reward.status === 'unlocked' && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                    <Gift className="w-4 h-4 mr-1" />
                    Unlocked
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

