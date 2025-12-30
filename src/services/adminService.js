import { 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  addDoc,
  getDocs, 
  query, 
  where,
  orderBy,
  limit,
  updateDoc
} from 'firebase/firestore';
import { db } from '../config/firebase';

// Get admin settings
export const getAdminSettings = async () => {
  try {
    const settingsDoc = await getDoc(doc(db, 'settings', 'incomeConfig'));
    if (settingsDoc.exists()) {
      return settingsDoc.data();
    }
    // Return default settings
    return {
      registrationValue: 1000, // Default registration package value
      directIncome: { enabled: true, percentage: 10 },
      levelIncome: {
        enabled: true,
        levels: [
          { level: 1, percentage: 10, minDirects: 1 },
          { level: 2, percentage: 5, minDirects: 2 },
          { level: 3, percentage: 3, minDirects: 3 },
          { level: 4, percentage: 2, minDirects: 5 },
          { level: 5, percentage: 1, minDirects: 10 }
        ]
      },
      repurchaseIncome: { enabled: true, percentage: 5 },
      newMemberIncome: { enabled: true, amount: 100, dailyLimit: 10 },
      minimumWithdrawal: 500
    };
  } catch (error) {
    console.error('Get admin settings error:', error);
    throw error;
  }
};

// Update admin settings
export const updateAdminSettings = async (settings) => {
  try {
    await setDoc(doc(db, 'settings', 'incomeConfig'), {
      ...settings,
      updatedAt: new Date()
    }, { merge: true });
    return { success: true };
  } catch (error) {
    console.error('Update admin settings error:', error);
    throw error;
  }
};

// Get platform analytics
export const getPlatformAnalytics = async () => {
  try {
    const usersRef = collection(db, 'users');
    const usersSnapshot = await getDocs(usersRef);
    
    const walletsRef = collection(db, 'wallets');
    const walletsSnapshot = await getDocs(walletsRef);
    
    const withdrawalsRef = collection(db, 'withdrawals');
    const withdrawalsSnapshot = await getDocs(withdrawalsRef);
    
    const incomeRef = collection(db, 'incomeLedger');
    const incomeSnapshot = await getDocs(incomeRef);
    
    const totalUsers = usersSnapshot.size;
    const activeUsers = usersSnapshot.docs.filter(doc => doc.data().isActive).length;
    
    let totalIncome = 0;
    let totalWithdrawn = 0;
    
    walletsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      totalIncome += data.totalEarned || 0;
      totalWithdrawn += data.totalWithdrawn || 0;
    });
    
    const pendingWithdrawals = withdrawalsSnapshot.docs.filter(
      doc => doc.data().status === 'pending'
    ).length;
    
    // Get today's registrations
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayRegistrations = usersSnapshot.docs.filter(doc => {
      const createdAt = doc.data().createdAt?.toDate?.() || new Date();
      return createdAt >= today;
    }).length;
    
    return {
      totalUsers,
      activeUsers,
      totalIncome,
      totalWithdrawn,
      pendingWithdrawals,
      todayRegistrations
    };
  } catch (error) {
    console.error('Get platform analytics error:', error);
    throw error;
  }
};

// Create announcement
export const createAnnouncement = async (announcement) => {
  try {
    const announcementsRef = collection(db, 'announcements');
    await addDoc(announcementsRef, {
      ...announcement,
      createdAt: new Date(),
      isActive: true
    });
    return { success: true };
  } catch (error) {
    console.error('Create announcement error:', error);
    throw error;
  }
};

// Get announcements
export const getAnnouncements = async () => {
  try {
    const announcementsRef = collection(db, 'announcements');
    const q = query(announcementsRef, orderBy('createdAt', 'desc'), limit(10));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || new Date()
    }));
  } catch (error) {
    console.error('Get announcements error:', error);
    return [];
  }
};

// Approve/Reject withdrawal
export const processWithdrawal = async (withdrawalId, status, adminNotes) => {
  try {
    const withdrawalRef = doc(db, 'withdrawals', withdrawalId);
    const withdrawalDoc = await getDoc(withdrawalRef);
    
    if (!withdrawalDoc.exists()) {
      throw new Error('Withdrawal not found');
    }
    
    const withdrawal = withdrawalDoc.data();
    
    await updateDoc(withdrawalRef, {
      status: status,
      processedAt: new Date(),
      adminNotes: adminNotes || '',
      updatedAt: new Date()
    });
    
    // Update wallet
    const walletRef = doc(db, 'wallets', withdrawal.userId);
    const walletDoc = await getDoc(walletRef);
    
    if (walletDoc.exists()) {
      const wallet = walletDoc.data();
      if (status === 'approved') {
        await updateDoc(walletRef, {
          pendingBalance: (wallet.pendingBalance || 0) - withdrawal.amount,
          totalWithdrawn: (wallet.totalWithdrawn || 0) + withdrawal.amount,
          updatedAt: new Date()
        });
      } else if (status === 'rejected') {
        await updateDoc(walletRef, {
          pendingBalance: (wallet.pendingBalance || 0) - withdrawal.amount,
          availableBalance: (wallet.availableBalance || 0) + withdrawal.amount,
          updatedAt: new Date()
        });
      }
    }
    
    return { success: true };
  } catch (error) {
    console.error('Process withdrawal error:', error);
    throw error;
  }
};

// Create reward
export const createReward = async (reward) => {
  try {
    const rewardsRef = collection(db, 'rewards');
    await addDoc(rewardsRef, {
      ...reward,
      createdAt: new Date(),
      isActive: true
    });
    return { success: true };
  } catch (error) {
    console.error('Create reward error:', error);
    throw error;
  }
};

// Get all rewards
export const getAllRewards = async () => {
  try {
    const rewardsRef = collection(db, 'rewards');
    const q = query(rewardsRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || new Date()
    }));
  } catch (error) {
    console.error('Get rewards error:', error);
    return [];
  }
};

// Get all pending withdrawals (Admin)
export const getPendingWithdrawals = async () => {
  try {
    const withdrawalsRef = collection(db, 'withdrawals');
    const q = query(
      withdrawalsRef,
      where('status', '==', 'pending'),
      orderBy('requestedAt', 'asc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      requestedAt: doc.data().requestedAt?.toDate?.() || new Date()
    }));
  } catch (error) {
    console.error('Get pending withdrawals error:', error);
    return [];
  }
};

// Get system settings
export const getSystemSettings = async () => {
  try {
    const settingsDoc = await getDoc(doc(db, 'settings', 'system'));
    if (settingsDoc.exists()) {
      return settingsDoc.data();
    }
    // Return default settings
    return {
      maintenanceMode: false,
      emailNotifications: true
    };
  } catch (error) {
    console.error('Get system settings error:', error);
    throw error;
  }
};

// Update system settings
export const updateSystemSettings = async (settings) => {
  try {
    await setDoc(doc(db, 'settings', 'system'), {
      ...settings,
      updatedAt: new Date()
    }, { merge: true });
    return { success: true };
  } catch (error) {
    console.error('Update system settings error:', error);
    throw error;
  }
};

// Activate user with package
export const activateUserWithPackage = async (uid, packageType, packageDuration) => {
  try {
    const userRef = doc(db, 'users', uid);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) {
      throw new Error('User not found');
    }

    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setDate(expiresAt.getDate() + packageDuration);

    await updateDoc(userRef, {
      status: 'active',
      isActive: true, // Backward compatibility
      packageType: packageType,
      packageDuration: packageDuration,
      activatedAt: now,
      expiresAt: expiresAt,
      updatedAt: now
    });

    return { success: true };
  } catch (error) {
    console.error('Activate user with package error:', error);
    throw error;
  }
};

// Deactivate user (expires package)
export const deactivateUser = async (uid) => {
  try {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, {
      status: 'inactive',
      isActive: false, // Backward compatibility
      updatedAt: new Date()
    });
    return { success: true };
  } catch (error) {
    console.error('Deactivate user error:', error);
    throw error;
  }
};

// Get available packages
export const getAvailablePackages = async () => {
  try {
    const packagesDoc = await getDoc(doc(db, 'settings', 'packages'));
    if (packagesDoc.exists()) {
      return packagesDoc.data().packages || [];
    }
    // Return default packages
    return [
      { id: 'basic', name: 'Basic Package', duration: 30, price: 1000 },
      { id: 'standard', name: 'Standard Package', duration: 90, price: 2500 },
      { id: 'premium', name: 'Premium Package', duration: 180, price: 4500 },
      { id: 'vip', name: 'VIP Package', duration: 365, price: 8000 }
    ];
  } catch (error) {
    console.error('Get packages error:', error);
    return [];
  }
};

