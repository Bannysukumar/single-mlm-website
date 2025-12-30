import { useState, useEffect } from 'react';
import { getAllRewards, createReward } from '../../services/adminService';
import { Award, Plus } from 'lucide-react';

// Helper function to reload rewards
const loadRewards = async (setRewards, setLoading) => {
  try {
    const allRewards = await getAllRewards();
    setRewards(allRewards);
  } catch (error) {
    console.error('Error loading rewards:', error);
  } finally {
    setLoading(false);
  }
};

export default function AdminRewards() {
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    criteria: '',
    rewardType: 'cash',
    rewardValue: '',
    isActive: true
  });

  useEffect(() => {
    loadRewards(setRewards, setLoading);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await createReward(formData);
      // Reload rewards from server to get the actual ID and data
      await loadRewards(setRewards, () => {});
      setFormData({
        name: '',
        description: '',
        criteria: '',
        rewardType: 'cash',
        rewardValue: '',
        isActive: true
      });
      setShowForm(false);
    } catch (error) {
      console.error('Error creating reward:', error);
      alert('Failed to create reward');
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Reward Management</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Create and manage platform rewards
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>Create Reward</span>
        </button>
      </div>

      {showForm && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Create New Reward</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Reward Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="input-field"
                rows="3"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Criteria
              </label>
              <input
                type="text"
                value={formData.criteria}
                onChange={(e) => setFormData({ ...formData, criteria: e.target.value })}
                className="input-field"
                placeholder="e.g., Earn ₹50,000 total income"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Reward Type
                </label>
                <select
                  value={formData.rewardType}
                  onChange={(e) => setFormData({ ...formData, rewardType: e.target.value })}
                  className="input-field"
                >
                  <option value="cash">Cash</option>
                  <option value="mobile">Mobile</option>
                  <option value="bike">Bike</option>
                  <option value="car">Car</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Reward Value
                </label>
                <input
                  type="text"
                  value={formData.rewardValue}
                  onChange={(e) => setFormData({ ...formData, rewardValue: e.target.value })}
                  className="input-field"
                  placeholder="e.g., ₹10,000 or iPhone 15"
                  required
                />
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button type="submit" className="btn-primary">
                Create Reward
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setFormData({
                    name: '',
                    description: '',
                    criteria: '',
                    rewardType: 'cash',
                    rewardValue: '',
                    isActive: true
                  });
                }}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {rewards.map((reward) => (
          <div key={reward.id} className="card">
            <div className="flex items-start space-x-4">
              <div className="p-3 bg-primary-100 dark:bg-primary-900 rounded-lg">
                <Award className="w-6 h-6 text-primary-600 dark:text-primary-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                  {reward.name}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                  {reward.description}
                </p>
                <p className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                  Criteria: {reward.criteria}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Reward: {reward.rewardValue} ({reward.rewardType})
                </p>
                <span className={`mt-2 inline-block px-2 py-1 rounded text-xs font-medium ${
                  reward.isActive
                    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                    : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                }`}>
                  {reward.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {rewards.length === 0 && !showForm && (
        <div className="card text-center py-8">
          <Award className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">No rewards created yet</p>
        </div>
      )}
    </div>
  );
}

