// Script to set a user as admin by UID
// Usage: node scripts/setAdminByUid.js <uid>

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

async function setAdminByUid(uid) {
  try {
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      console.log(`❌ User with UID "${uid}" not found in Firestore.`);
      console.log('Please make sure the user has registered first.');
      process.exit(1);
    }

    const userData = userDoc.data();

    // Update user role to admin
    await userRef.update({
      role: 'admin',
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log(`✅ Successfully set user as admin!`);
    console.log(`   UID: ${uid}`);
    console.log(`   Email: ${userData.email || 'N/A'}`);
    console.log(`   Name: ${userData.displayName || 'N/A'}`);
    console.log(`   Referral ID: ${userData.referralId || 'N/A'}`);
    console.log(`\n💡 User needs to logout and login again to see admin access.`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error setting admin role:', error);
    process.exit(1);
  }
}

// Get UID from command line arguments
const uid = process.argv[2];

if (!uid) {
  console.log('Usage: node scripts/setAdminByUid.js <uid>');
  console.log('Example: node scripts/setAdminByUid.js wHX8SJU92iZK4efG5JXR3AhxRU92');
  process.exit(1);
}

setAdminByUid(uid);

