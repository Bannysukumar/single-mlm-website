import { useState, useEffect } from 'react';
import { onAuthStateChange, getUserData } from '../services/authService';

export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChange(async (authUser) => {
      if (authUser) {
        console.log('🔐 User authenticated:', authUser.uid);
        setUser(authUser);
        setLoading(true); // Keep loading true while fetching
        
        // Retry logic for fetching user data (handles Firestore eventual consistency)
        const maxRetries = 5;
        const retryDelay = 500; // 500ms between retries
        
        const fetchUserData = async (retryCount = 0) => {
          try {
            const data = await getUserData(authUser.uid);
            if (data) {
              console.log('✅ User data loaded from Firestore:', data);
              setUserData(data);
              setLoading(false);
              return;
            } else {
              if (retryCount < maxRetries) {
                console.log(`⏳ User data not found, retrying... (${retryCount + 1}/${maxRetries})`);
                setTimeout(() => fetchUserData(retryCount + 1), retryDelay);
                return;
              } else {
                console.warn('⚠️ User data not found in Firestore after retries:', authUser.uid);
                setUserData(null);
                setLoading(false);
                return;
              }
            }
          } catch (error) {
            if (retryCount < maxRetries) {
              console.log(`⏳ Error fetching user data, retrying... (${retryCount + 1}/${maxRetries}):`, error.message);
              setTimeout(() => fetchUserData(retryCount + 1), retryDelay);
              return;
            } else {
              console.error('❌ Error fetching user data after retries:', error);
              setUserData(null);
              setLoading(false);
              return;
            }
          }
        };
        
        fetchUserData();
      } else {
        console.log('👋 User logged out');
        setUser(null);
        setUserData(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  return { user, userData, loading, isAdmin: userData?.role === 'admin' };
};

