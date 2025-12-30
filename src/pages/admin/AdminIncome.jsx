import { useState, useEffect } from 'react';
import { getAdminSettings, updateAdminSettings } from '../../services/adminService';
import { Settings, Save } from 'lucide-react';

export default function AdminIncome() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const data = await getAdminSettings();
        setSettings(data);
      } catch (error) {
        console.error('Error loading settings:', error);
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, []);

  const handleChange = (path, value) => {
    const keys = path.split('.');
    setSettings(prev => {
      const newSettings = { ...prev };
      let current = newSettings;
      for (let i = 0; i < keys.length - 1; i++) {
        current[keys[i]] = { ...current[keys[i]] };
        current = current[keys[i]];
      }
      current[keys[keys.length - 1]] = value;
      return newSettings;
    });
  };

  const handleLevelChange = (index, field, value) => {
    setSettings(prev => ({
      ...prev,
      levelIncome: {
        ...prev.levelIncome,
        levels: prev.levelIncome.levels.map((level, i) =>
          i === index ? { ...level, [field]: value } : level
        )
      }
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess('');

    try {
      await updateAdminSettings(settings);
      setSuccess('Settings updated successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error updating settings:', error);
      alert('Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Income Configuration</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Configure income percentages and rules
        </p>
      </div>

      {success && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Direct Income */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center">
              <Settings className="w-5 h-5 mr-2" />
              Direct Income
            </h2>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.directIncome?.enabled || false}
                onChange={(e) => handleChange('directIncome.enabled', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Percentage (%)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              value={settings.directIncome?.percentage || 0}
              onChange={(e) => handleChange('directIncome.percentage', parseFloat(e.target.value))}
              className="input-field"
              disabled={!settings.directIncome?.enabled}
            />
          </div>
        </div>

        {/* Level Income */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Level Income</h2>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.levelIncome?.enabled || false}
                onChange={(e) => handleChange('levelIncome.enabled', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
            </label>
          </div>
          <div className="space-y-4">
            {settings.levelIncome?.levels?.map((level, index) => (
              <div key={index} className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <h3 className="font-medium text-gray-900 dark:text-white mb-3">Level {level.level}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Percentage (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={level.percentage}
                      onChange={(e) => handleLevelChange(index, 'percentage', parseFloat(e.target.value))}
                      className="input-field"
                      disabled={!settings.levelIncome?.enabled}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Minimum Directs Required
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={level.minDirects}
                      onChange={(e) => handleLevelChange(index, 'minDirects', parseInt(e.target.value))}
                      className="input-field"
                      disabled={!settings.levelIncome?.enabled}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Repurchase Income */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Repurchase Income</h2>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.repurchaseIncome?.enabled || false}
                onChange={(e) => handleChange('repurchaseIncome.enabled', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Percentage (%)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              value={settings.repurchaseIncome?.percentage || 0}
              onChange={(e) => handleChange('repurchaseIncome.percentage', parseFloat(e.target.value))}
              className="input-field"
              disabled={!settings.repurchaseIncome?.enabled}
            />
          </div>
        </div>

        {/* New Member Income */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">New Member Income</h2>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.newMemberIncome?.enabled || false}
                onChange={(e) => handleChange('newMemberIncome.enabled', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Amount (₹)
              </label>
              <input
                type="number"
                min="0"
                value={settings.newMemberIncome?.amount || 0}
                onChange={(e) => handleChange('newMemberIncome.amount', parseFloat(e.target.value))}
                className="input-field"
                disabled={!settings.newMemberIncome?.enabled}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Daily Limit
              </label>
              <input
                type="number"
                min="0"
                value={settings.newMemberIncome?.dailyLimit || 0}
                onChange={(e) => handleChange('newMemberIncome.dailyLimit', parseInt(e.target.value))}
                className="input-field"
                disabled={!settings.newMemberIncome?.enabled}
              />
            </div>
          </div>
        </div>

        {/* Registration Value */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Registration Settings</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Registration Package Value (₹)
            </label>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
              This is the base amount used to calculate Direct and Level income percentages
            </p>
            <input
              type="number"
              min="0"
              value={settings.registrationValue || 1000}
              onChange={(e) => handleChange('registrationValue', parseFloat(e.target.value))}
              className="input-field"
            />
          </div>
        </div>

        {/* Minimum Withdrawal */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Withdrawal Settings</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Minimum Withdrawal Amount (₹)
            </label>
            <input
              type="number"
              min="0"
              value={settings.minimumWithdrawal || 500}
              onChange={(e) => handleChange('minimumWithdrawal', parseFloat(e.target.value))}
              className="input-field"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="btn-primary flex items-center space-x-2"
          >
            <Save className="w-5 h-5" />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

