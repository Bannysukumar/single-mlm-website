# Debugging Guide - Data Not Saving to Firebase

## Common Issues and Solutions

### 1. Check Firebase Console
1. Go to [Firebase Console](https://console.firebase.google.com/project/singl-plan-mlm/firestore)
2. Check if data is actually being saved in Firestore
3. Look for:
   - `users` collection - should have user documents
   - `wallets` collection - should have wallet documents

### 2. Check Browser Console
Open browser DevTools (F12) and check:
- Any Firebase errors
- Network tab for Firestore requests
- Console logs for registration success/failure

### 3. Verify Firebase Configuration
Check `src/config/firebase.js` has correct:
- apiKey
- authDomain
- projectId
- etc.

### 4. Check Firestore Rules
Make sure rules allow:
- Users to create their own document
- Users to read users collection
- Authenticated access

### 5. Check Authentication
- Make sure Email/Password authentication is enabled in Firebase Console
- Check if user is actually authenticated after registration

### 6. Test Registration Flow
1. Open browser console (F12)
2. Try to register a new user
3. Check console for:
   - "🔄 Starting registration..."
   - "✅ User document created in Firestore: [uid]"
   - "✅ Wallet created in Firestore for user: [uid]"
   - "✅ Registration successful!"

### 7. Manual Check in Firestore
After registration:
1. Go to Firebase Console > Firestore
2. Check `users` collection
3. You should see a document with the user's UID
4. Check `wallets` collection
5. You should see a wallet document with the same UID

### 8. If Data Still Not Appearing
- Clear browser cache
- Logout and login again
- Check Firestore rules are deployed
- Verify Firebase project is correct
- Check network connectivity

## Expected Behavior

After successful registration:
1. User document created in `users/{uid}`
2. Wallet document created in `wallets/{uid}`
3. User redirected to dashboard
4. Dashboard shows real data from Firestore (not demo data)

## Troubleshooting Commands

```bash
# Check Firebase project
firebase projects:list

# Check current project
firebase use

# View Firestore rules
firebase firestore:rules:get

# Test Firestore connection
# Open browser console and run:
import { getFirestore, collection, getDocs } from 'firebase/firestore';
const db = getFirestore();
const users = await getDocs(collection(db, 'users'));
console.log('Users:', users.docs.map(doc => doc.data()));
```

