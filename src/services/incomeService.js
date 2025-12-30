import { 
  collection, 
  doc, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit,
  getDoc,
  setDoc,
  updateDoc,
  increment,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

// Get user wallet
export const getUserWallet = async (uid) => {
  try {
    const walletDoc = await getDoc(doc(db, 'wallets', uid));
    if (walletDoc.exists()) {
      return { id: walletDoc.id, ...walletDoc.data() };
    }
    // Create wallet if doesn't exist
    const defaultWallet = {
      uid: uid,
      totalEarned: 0,
      totalWithdrawn: 0,
      availableBalance: 0,
      pendingBalance: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    const walletRef = doc(db, 'wallets', uid);
    
    try {
      await setDoc(walletRef, defaultWallet);
      console.log('✅ Wallet created in Firestore for user:', uid);
      return { id: uid, ...defaultWallet, createdAt: new Date(), updatedAt: new Date() };
    } catch (createError) {
      // If creation fails (e.g., wallet was created by another process/Cloud Function), try reading again
      // This handles race conditions in React StrictMode or concurrent requests
      if (createError.code === 'permission-denied' || 
          createError.code === 'already-exists' ||
          createError.message?.includes('permission') ||
          createError.message?.includes('already exists')) {
        // Wait a moment and try reading again (handles race condition)
        await new Promise(resolve => setTimeout(resolve, 200));
        const retryDoc = await getDoc(walletRef);
        if (retryDoc.exists()) {
          console.log('✅ Wallet found after retry (was created by another process)');
          return { id: retryDoc.id, ...retryDoc.data() };
        }
      }
      
      // If still not found, return default structure (wallet will be created by Cloud Functions)
      // Don't log as error since this is expected in some cases (e.g., Cloud Functions will create it)
      console.log('ℹ️ Wallet creation skipped, returning default structure');
      return {
        id: uid,
        uid: uid,
        totalEarned: 0,
        totalWithdrawn: 0,
        availableBalance: 0,
        pendingBalance: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };
    }
  } catch (error) {
    console.error('Get wallet error:', error);
    // Return default structure on error so UI doesn't break
    // This handles cases where user doesn't have read permission yet
    return {
      id: uid,
      uid: uid,
      totalEarned: 0,
      totalWithdrawn: 0,
      availableBalance: 0,
      pendingBalance: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }
};

// Get income history
export const getIncomeHistory = async (uid, limitCount = 50) => {
  try {
    const incomeRef = collection(db, 'incomeLedger');
    const q = query(
      incomeRef, 
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || new Date()
    }));
  } catch (error) {
    console.error('Get income history error:', error);
    return [];
  }
};

// Get income by type
export const getIncomeByType = async (uid, incomeType) => {
  try {
    const incomeRef = collection(db, 'incomeLedger');
    const q = query(
      incomeRef,
      where('userId', '==', uid),
      where('incomeType', '==', incomeType),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || new Date()
    }));
  } catch (error) {
    // Handle index building error - throw a custom error so UI can detect it
    if (error.code === 'failed-precondition' && 
        (error.message?.includes('index') || error.message?.includes('building'))) {
      console.warn('⚠️ Firestore index is still building. Income data will be available once the index is ready.');
      console.log('💡 The index typically takes 1-5 minutes to build. Please refresh the page in a few minutes.');
      // Create a custom error that can be detected by the UI
      const indexError = new Error('INDEX_BUILDING');
      indexError.code = 'index-building';
      indexError.originalError = error;
      throw indexError;
    }
    console.error('Get income by type error:', error);
    return [];
  }
};

// Get level-wise income breakdown
export const getLevelIncomeBreakdown = async (uid) => {
  try {
    const levelIncome = await getIncomeByType(uid, 'level');
    
    const breakdown = {};
    
    levelIncome.forEach(income => {
      const level = income.level || 1;
      if (!breakdown[level]) {
        breakdown[level] = {
          level: level,
          totalAmount: 0,
          count: 0
        };
      }
      breakdown[level].totalAmount += income.amount || 0;
      breakdown[level].count += 1;
    });
    
    return Object.values(breakdown).sort((a, b) => a.level - b.level);
  } catch (error) {
    console.error('Get level income breakdown error:', error);
    // Re-throw if it's an index building error so the UI can show a message
    if (error.code === 'index-building' || error.message === 'INDEX_BUILDING') {
      throw error;
    }
    return [];
  }
};

// Request withdrawal
export const requestWithdrawal = async (uid, amount, bankDetails) => {
  try {
    const wallet = await getUserWallet(uid);
    
    if (wallet.availableBalance < amount) {
      throw new Error('Insufficient balance');
    }
    
    const withdrawalRef = collection(db, 'withdrawals');
    const withdrawal = {
      userId: uid,
      amount: amount,
      status: 'pending',
      bankDetails: bankDetails,
      requestedAt: new Date(),
      createdAt: new Date()
    };
    
    const docRef = await addDoc(withdrawalRef, withdrawal);
    
    // Update wallet - move to pending
    await updateDoc(doc(db, 'wallets', uid), {
      availableBalance: increment(-amount),
      pendingBalance: increment(amount),
      updatedAt: new Date()
    });
    
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Request withdrawal error:', error);
    throw error;
  }
};

// Get withdrawal history
export const getWithdrawalHistory = async (uid) => {
  try {
    const withdrawalsRef = collection(db, 'withdrawals');
    const q = query(
      withdrawalsRef,
      where('userId', '==', uid),
      orderBy('requestedAt', 'desc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      requestedAt: doc.data().requestedAt?.toDate?.() || new Date(),
      processedAt: doc.data().processedAt?.toDate?.() || null
    }));
  } catch (error) {
    console.error('Get withdrawal history error:', error);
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

