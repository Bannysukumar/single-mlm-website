// Utility to test Firebase connection
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

export const testFirebaseConnection = async () => {
  try {
    console.log('🧪 Testing Firebase connection...');
    
    // Test 1: Try to read from users collection
    const usersRef = collection(db, 'users');
    const usersSnapshot = await getDocs(usersRef);
    console.log('✅ Users collection accessible. Count:', usersSnapshot.size);
    
    // Test 2: Try to read from wallets collection
    const walletsRef = collection(db, 'wallets');
    const walletsSnapshot = await getDocs(walletsRef);
    console.log('✅ Wallets collection accessible. Count:', walletsSnapshot.size);
    
    // Test 3: Check if current user's data exists
    const { auth } = await import('../config/firebase');
    const currentUser = auth.currentUser;
    
    if (currentUser) {
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      if (userDoc.exists()) {
        console.log('✅ Current user document exists:', userDoc.data());
      } else {
        console.log('⚠️ Current user document does not exist in Firestore');
      }
      
      const walletDoc = await getDoc(doc(db, 'wallets', currentUser.uid));
      if (walletDoc.exists()) {
        console.log('✅ Current user wallet exists:', walletDoc.data());
      } else {
        console.log('⚠️ Current user wallet does not exist in Firestore');
      }
    } else {
      console.log('ℹ️ No user currently logged in');
    }
    
    return { success: true, usersCount: usersSnapshot.size, walletsCount: walletsSnapshot.size };
  } catch (error) {
    console.error('❌ Firebase connection test failed:', error);
    return { success: false, error: error.message };
  }
};

// Make it available globally for debugging
if (typeof window !== 'undefined') {
  window.testFirebase = testFirebaseConnection;
  console.log('💡 Run testFirebase() in console to test Firebase connection');
}

