// Script to create user document in Firestore and set as admin
// Usage: node scripts/createUserAndSetAdmin.js <uid> [email] [displayName]

import admin from 'firebase-admin';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const serviceAccount = JSON.parse(
  readFileSync(join(__dirname, '..', 'singl-plan-mlm-firebase-adminsdk-fbsvc-a8fd617b02.json'), 'utf8')
);

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
const auth = admin.auth();

async function createUserAndSetAdmin(uid, email, displayName) {
  try {
    // Check if user exists in Auth
    let authUser;
    try {
      authUser = await auth.getUser(uid);
      console.log('✅ User found in Firebase Authentication');
      console.log(`   Email: ${authUser.email}`);
    } catch (error) {
      console.log('⚠️ User not found in Firebase Authentication');
      console.log('   Creating user document anyway...');
    }

    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();

    if (userDoc.exists) {
      console.log('ℹ️ User document already exists. Updating to admin...');
      await userRef.update({
        role: 'admin',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      console.log('✅ User role updated to admin!');
    } else {
      console.log('📝 Creating new user document...');
      
      // Get existing users count for position
      const usersSnapshot = await db.collection('users').get();
      const position = usersSnapshot.size + 1;
      
      // Generate referral ID
      const referralId = uid.substring(0, 8).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase();
      
      // Create user document
      const userData = {
        uid: uid,
        email: email || authUser?.email || '',
        displayName: displayName || authUser?.displayName || '',
        phone: '',
        referralId: referralId,
        uplineId: null,
        role: 'admin',
        isActive: true,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        position: position,
        directCount: 0,
        totalDownline: 0,
        level: 1
      };

      await userRef.set(userData);
      console.log('✅ User document created!');

      // Create wallet
      const walletRef = db.collection('wallets').doc(uid);
      const walletData = {
        uid: uid,
        totalEarned: 0,
        totalWithdrawn: 0,
        availableBalance: 0,
        pendingBalance: 0,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };
      await walletRef.set(walletData);
      console.log('✅ Wallet created!');
    }

    const finalUser = await userRef.get();
    const finalData = finalUser.data();
    
    console.log('\n✅ Success! User is now an admin:');
    console.log(`   UID: ${uid}`);
    console.log(`   Email: ${finalData.email || 'N/A'}`);
    console.log(`   Name: ${finalData.displayName || 'N/A'}`);
    console.log(`   Referral ID: ${finalData.referralId || 'N/A'}`);
    console.log(`   Role: ${finalData.role}`);
    console.log(`\n💡 User needs to logout and login again to see admin access.`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

// Get arguments
const uid = process.argv[2];
const email = process.argv[3];
const displayName = process.argv[4];

if (!uid) {
  console.log('Usage: node scripts/createUserAndSetAdmin.js <uid> [email] [displayName]');
  console.log('Example: node scripts/createUserAndSetAdmin.js wHX8SJU92iZK4efG5JXR3AhxRU92 admin@example.com "Admin User"');
  process.exit(1);
}

createUserAndSetAdmin(uid, email, displayName);

