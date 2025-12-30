// Script to list all users in Firestore
// Usage: node scripts/listUsers.js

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

async function listUsers() {
  try {
    const usersRef = db.collection('users');
    const snapshot = await usersRef.get();

    if (snapshot.empty) {
      console.log('❌ No users found in Firestore.');
      console.log('Users need to register first through the application.');
      process.exit(0);
    }

    console.log(`\n📋 Found ${snapshot.size} user(s) in Firestore:\n`);
    console.log('─'.repeat(80));
    
    snapshot.docs.forEach((doc, index) => {
      const user = doc.data();
      console.log(`\n${index + 1}. UID: ${doc.id}`);
      console.log(`   Email: ${user.email || 'N/A'}`);
      console.log(`   Name: ${user.displayName || 'N/A'}`);
      console.log(`   Referral ID: ${user.referralId || 'N/A'}`);
      console.log(`   Role: ${user.role || 'user'} ${user.role === 'admin' ? '👑' : ''}`);
      console.log(`   Active: ${user.isActive ? 'Yes' : 'No'}`);
      console.log(`   Position: ${user.position || 'N/A'}`);
    });

    console.log('\n' + '─'.repeat(80));
    console.log('\n💡 To set a user as admin, use:');
    console.log('   node scripts/setAdminByUid.js <uid>');
    console.log('   OR');
    console.log('   node scripts/setAdmin.js <email>\n');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error listing users:', error);
    process.exit(1);
  }
}

listUsers();

