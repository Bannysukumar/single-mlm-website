import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  query, 
  where,
  orderBy
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { getUserWallet } from './incomeService';
import { getDirectDownline, getTotalDownlineCount } from './userService';

// Get all available rewards
export const getAvailableRewards = async () => {
  try {
    const rewardsRef = collection(db, 'rewards');
    const q = query(rewardsRef, where('isActive', '==', true), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || new Date()
    }));
  } catch (error) {
    // Handle index building error
    if (error.code === 'failed-precondition' && 
        (error.message?.includes('index') || error.message?.includes('building'))) {
      console.warn('⚠️ Firestore index for rewards is still building. Rewards will be available once the index is ready.');
      console.log('💡 The index typically takes 1-5 minutes to build.');
      // Return empty array - the index should be ready soon
      return [];
    }
    console.error('Get rewards error:', error);
    return [];
  }
};

// Get user rewards with progress
export const getUserRewards = async (uid) => {
  try {
    const [rewards, wallet, directCount, totalDownline] = await Promise.all([
      getAvailableRewards(),
      getUserWallet(uid),
      getDirectDownline(uid).then(d => d.length),
      getTotalDownlineCount(uid)
    ]);

    // Calculate progress for each reward
    const userRewards = rewards.map(reward => {
      let progress = 0;
      let status = 'locked';
      
      // Parse criteria and calculate progress
      const criteria = reward.criteria || '';
      const totalEarned = wallet?.totalEarned || 0;
      
      // Check for income-based rewards (e.g., "Earn ₹50,000 total income")
      if (criteria.includes('₹') || criteria.toLowerCase().includes('income') || criteria.toLowerCase().includes('earn')) {
        const amountMatch = criteria.match(/₹[\d,]+/);
        if (amountMatch) {
          const targetAmount = parseFloat(amountMatch[0].replace(/[₹,]/g, ''));
          if (targetAmount > 0) {
            progress = Math.min(100, (totalEarned / targetAmount) * 100);
            if (totalEarned >= targetAmount) {
              status = 'unlocked';
            }
          }
        }
      }
      
      // Check for team-based rewards (e.g., "Build team of 100 members")
      if (criteria.toLowerCase().includes('team') || criteria.toLowerCase().includes('members') || criteria.toLowerCase().includes('build')) {
        const memberMatch = criteria.match(/(\d+)\s*(members|team)/i);
        if (memberMatch) {
          const targetMembers = parseInt(memberMatch[1]);
          if (targetMembers > 0) {
            progress = Math.min(100, (totalDownline / targetMembers) * 100);
            if (totalDownline >= targetMembers) {
              status = 'unlocked';
            }
          }
        }
      }
      
      // Check for direct referrals (e.g., "Achieve 50 direct referrals")
      if (criteria.toLowerCase().includes('direct') || criteria.toLowerCase().includes('referrals') || criteria.toLowerCase().includes('achieve')) {
        const referralMatch = criteria.match(/(\d+)\s*(direct|referrals)/i);
        if (referralMatch) {
          const targetDirects = parseInt(referralMatch[1]);
          if (targetDirects > 0) {
            progress = Math.min(100, (directCount / targetDirects) * 100);
            if (directCount >= targetDirects) {
              status = 'unlocked';
            }
          }
        }
      }
      
      return {
        ...reward,
        progress: Math.round(progress),
        status: status
      };
    });

    return userRewards;
  } catch (error) {
    console.error('Get user rewards error:', error);
    return [];
  }
};

