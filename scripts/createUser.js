// Script to create a new user with email and password
// Usage: node scripts/createUser.js <email> <password> [displayName] [role]
// Example: node scripts/createUser.js user@example.com password123 "John Doe" user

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

async function createUser(email, password, displayName, role = 'user') {
  try {
    console.log('🔄 Creating new user...');
    console.log(`   Email: ${email}`);
    console.log(`   Display Name: ${displayName || 'N/A'}`);
    console.log(`   Role: ${role}`);
    
    // Create user in Firebase Auth
    const userRecord = await auth.createUser({
      email: email,
      password: password,
      displayName: displayName || '',
      emailVerified: false
    });

    console.log('✅ User created in Firebase Authentication');
    console.log(`   UID: ${userRecord.uid}`);

    // Get existing users count for position
    const usersSnapshot = await db.collection('users').get();
    const position = usersSnapshot.size + 1;
    
    // Generate referral ID
    const referralId = userRecord.uid.substring(0, 8).toUpperCase() + 
                      Math.random().toString(36).substring(2, 6).toUpperCase();
    
    // Get last registered user as upline (if any)
    let uplineId = null;
    if (usersSnapshot.size > 0) {
      const lastUser = usersSnapshot.docs[usersSnapshot.docs.length - 1];
      uplineId = lastUser.id;
    }
    
    // Create user document in Firestore
    const userData = {
      uid: userRecord.uid,
      email: email,
      displayName: displayName || '',
      phone: '',
      referralId: referralId,
      uplineId: uplineId,
      role: role,
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      position: position,
      directCount: 0,
      totalDownline: 0,
      level: 1
    };

    await db.collection('users').doc(userRecord.uid).set(userData);
    console.log('✅ User document created in Firestore');

    // Create wallet
    const walletData = {
      uid: userRecord.uid,
      totalEarned: 0,
      totalWithdrawn: 0,
      availableBalance: 0,
      pendingBalance: 0,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    };
    await db.collection('wallets').doc(userRecord.uid).set(walletData);
    console.log('✅ Wallet created');

    console.log('\n' + '='.repeat(60));
    console.log('✅ USER CREATED SUCCESSFULLY!');
    console.log('='.repeat(60));
    console.log('\n📧 LOGIN DETAILS:');
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${password}`);
    console.log(`\n👤 USER INFORMATION:`);
    console.log(`   UID: ${userRecord.uid}`);
    console.log(`   Display Name: ${displayName || 'N/A'}`);
    console.log(`   Referral ID: ${referralId}`);
    console.log(`   Role: ${role}`);
    console.log(`   Position: ${position}`);
    console.log(`   Upline ID: ${uplineId || 'None (First user)'}`);
    console.log('\n💡 You can now login at: http://localhost:5173/login');
    console.log('='.repeat(60) + '\n');
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error creating user:', error.message);
    if (error.code === 'auth/email-already-exists') {
      console.error('   This email is already registered. Please use a different email.');
    } else if (error.code === 'auth/invalid-email') {
      console.error('   Invalid email format.');
    } else if (error.code === 'auth/weak-password') {
      console.error('   Password is too weak. Please use at least 6 characters.');
    }
    process.exit(1);
  }
}

// Get arguments
const email = process.argv[2];
const password = process.argv[3];
const displayName = process.argv[4] || '';
const role = process.argv[5] || 'user';

if (!email || !password) {
  console.log('Usage: node scripts/createUser.js <email> <password> [displayName] [role]');
  console.log('Example: node scripts/createUser.js user@example.com password123 "John Doe" user');
  console.log('Example: node scripts/createUser.js admin@example.com admin123 "Admin User" admin');
  process.exit(1);
}

createUser(email, password, displayName, role);

