import { doc, getDoc, updateDoc, collection, query, where, getDocs, orderBy, limit, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

// Get user by ID
export const getUserById = async (uid) => {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      return { id: userDoc.id, ...userDoc.data() };
    }
    return null;
  } catch (error) {
    console.error('Get user error:', error);
    throw error;
  }
};

// Get user by referral ID
export const getUserByReferralId = async (referralId) => {
  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('referralId', '==', referralId.toUpperCase()), limit(1));
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) {
      const userDoc = snapshot.docs[0];
      return { id: userDoc.id, ...userDoc.data() };
    }
    return null;
  } catch (error) {
    console.error('Get user by referral error:', error);
    throw error;
  }
};

// Get upline chain (all users above current user)
export const getUplineChain = async (uid) => {
  try {
    const chain = [];
    let currentUid = uid;
    
    while (currentUid) {
      const user = await getUserById(currentUid);
      if (!user || !user.uplineId) break;
      
      const upline = await getUserById(user.uplineId);
      if (upline) {
        chain.push(upline);
        currentUid = upline.uid;
      } else {
        break;
      }
    }
    
    return chain;
  } catch (error) {
    console.error('Get upline chain error:', error);
    return [];
  }
};

// Get downline (direct referrals)
export const getDirectDownline = async (uid) => {
  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('uplineId', '==', uid), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Get downline error:', error);
    return [];
  }
};

// Get total downline count (all levels)
export const getTotalDownlineCount = async (uid) => {
  try {
    let count = 0;
    const direct = await getDirectDownline(uid);
    count += direct.length;
    
    // Recursively count all downlines
    for (const member of direct) {
      count += await getTotalDownlineCount(member.uid);
    }
    
    return count;
  } catch (error) {
    console.error('Get total downline count error:', error);
    return 0;
  }
};

// Update user profile
export const updateUserProfile = async (uid, updates) => {
  try {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, {
      ...updates,
      updatedAt: serverTimestamp()
    });
    console.log('✅ Profile updated in Firestore');
    return { success: true };
  } catch (error) {
    console.error('Update profile error:', error);
    throw error;
  }
};

// Update user status (Admin only)
export const updateUserStatus = async (uid, status) => {
  try {
    const userRef = doc(db, 'users', uid);
    const updates = {
      status: status,
      // Keep isActive for backward compatibility
      isActive: status === 'active',
      updatedAt: serverTimestamp()
    };
    await updateDoc(userRef, updates);
    return { success: true };
  } catch (error) {
    console.error('Update user status error:', error);
    throw error;
  }
};

// Activate/Deactivate user (Admin only) - Deprecated: Use updateUserStatus instead
export const toggleUserStatus = async (uid, isActive) => {
  try {
    const status = isActive ? 'active' : 'inactive';
    return await updateUserStatus(uid, status);
  } catch (error) {
    console.error('Toggle user status error:', error);
    throw error;
  }
};

// Get all users (Admin)
export const getAllUsers = async (limitCount = 100) => {
  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, orderBy('createdAt', 'desc'), limit(limitCount));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Get all users error:', error);
    return [];
  }
};

