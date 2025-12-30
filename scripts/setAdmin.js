// Script to set a user as admin
// Usage: node scripts/setAdmin.js <user-email>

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

async function setAdminRole(userEmail) {
  try {
    // Find user by email
    const usersRef = db.collection('users');
    const snapshot = await usersRef.where('email', '==', userEmail).limit(1).get();

    if (snapshot.empty) {
      console.log(`❌ User with email "${userEmail}" not found.`);
      console.log('Please register the user first through the application.');
      return;
    }

    const userDoc = snapshot.docs[0];
    const userId = userDoc.id;
    const userData = userDoc.data();

    // Update user role to admin
    await usersRef.doc(userId).update({
      role: 'admin',
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log(`✅ Successfully set user "${userEmail}" (${userData.displayName || userId}) as admin!`);
    console.log(`   User ID: ${userId}`);
    console.log(`   Referral ID: ${userData.referralId || 'N/A'}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error setting admin role:', error);
    process.exit(1);
  }
}

// Get email from command line arguments
const userEmail = process.argv[2];

if (!userEmail) {
  console.log('Usage: node scripts/setAdmin.js <user-email>');
  console.log('Example: node scripts/setAdmin.js user@example.com');
  process.exit(1);
}

setAdminRole(userEmail);

