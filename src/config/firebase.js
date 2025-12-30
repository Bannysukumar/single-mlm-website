import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCnkZbWiczZ7Iu2lQ7LvD8Skp_4RFqPxS0",
  authDomain: "singl-plan-mlm.firebaseapp.com",
  projectId: "singl-plan-mlm",
  storageBucket: "singl-plan-mlm.firebasestorage.app",
  messagingSenderId: "618907267548",
  appId: "1:618907267548:web:dfc4549465a49280aadf19",
  measurementId: "G-MFWYF97RMC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(app);

export default app;

