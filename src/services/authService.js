import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

// Register new user
export const registerUser = async (email, password, userData) => {
  try {
    // Create auth user
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Referral ID is now mandatory - validate it
    if (!userData.referralId || userData.referralId.trim() === '') {
      throw new Error('Referral code is required to register');
    }

    // Check if referral ID is valid
    const { getUserByReferralId } = await import('./userService');
    const referrer = await getUserByReferralId(userData.referralId.trim().toUpperCase());
    
    if (!referrer) {
      throw new Error('Invalid referral code. Please enter a valid referral code.');
    }

    if (!referrer.isActive) {
      throw new Error('This referral code belongs to an inactive account. Please use a different referral code.');
    }

    const uplineId = referrer.uid;
    
    // Generate referral ID
    const referralId = generateReferralId(user.uid);

    // Get position (count of existing users + 1)
    const { collection, getDocs } = await import('firebase/firestore');
    const usersSnapshot = await getDocs(collection(db, 'users'));
    const position = usersSnapshot.size + 1;

    // Create user document in Firestore
    const userDoc = {
      uid: user.uid,
      email: email,
      displayName: userData.displayName || '',
      phone: userData.phone || '',
      referralId: referralId,
      uplineId: uplineId,
      role: 'user',
      status: 'pending', // Status: 'pending', 'active', 'inactive', 'suspended', 'blocked'
      isActive: false, // User is inactive until admin activates with package (backward compatibility)
      packageType: null,
      packageDuration: null, // in days
      activatedAt: null,
      expiresAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      position: position,
      directCount: 0,
      totalDownline: 0,
      level: 1
    };

    const userRef = doc(db, 'users', user.uid);
    await setDoc(userRef, userDoc);
    
    console.log('✅ User document created in Firestore:', user.uid);

    // Create wallet for new user (Cloud Functions will also create it, but this ensures it exists)
    try {
      const { getUserWallet } = await import('./incomeService');
      await getUserWallet(user.uid);
      console.log('✅ Wallet initialized for user:', user.uid);
    } catch (walletError) {
      console.warn('⚠️ Wallet creation failed (will be created by Cloud Functions):', walletError);
      // Continue registration even if wallet creation fails - Cloud Functions will create it
    }

    // Update profile
    if (userData.displayName) {
      await updateProfile(user, { displayName: userData.displayName });
    }

    // Trigger income calculation via Cloud Function
    // This will be handled by Firebase Functions

    return { success: true, user: userDoc };
  } catch (error) {
    console.error('Registration error:', error);
    throw error;
  }
};

// Login user
export const loginUser = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return { success: true, user: userCredential.user };
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

// Logout user
export const logoutUser = async () => {
  try {
    await signOut(auth);
    return { success: true };
  } catch (error) {
    console.error('Logout error:', error);
    throw error;
  }
};

// Get current user
export const getCurrentUser = () => {
  return auth.currentUser;
};

// Auth state observer
export const onAuthStateChange = (callback) => {
  return onAuthStateChanged(auth, callback);
};

// Get user data from Firestore
export const getUserData = async (uid) => {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      return { id: userDoc.id, ...userDoc.data() };
    }
    return null;
  } catch (error) {
    console.error('Get user data error:', error);
    throw error;
  }
};

// Get last registered user (for single-leg chain)
const getLastRegisteredUser = async () => {
  try {
    const { collection, query, orderBy, limit, getDocs } = await import('firebase/firestore');
    const usersRef = collection(db, 'users');
    const q = query(usersRef, orderBy('position', 'desc'), limit(1));
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) {
      const lastUser = snapshot.docs[0];
      return { uid: lastUser.id, ...lastUser.data() };
    }
    return null;
  } catch (error) {
    console.error('Get last user error:', error);
    return null;
  }
};

// Generate unique referral ID
const generateReferralId = (uid) => {
  // Use first 8 characters of UID + random string
  const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
  return uid.substring(0, 8).toUpperCase() + randomStr;
};

