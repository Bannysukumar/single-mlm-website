# Quick Test Guide - Verify Data is Saving

## Step 1: Test Firebase Connection

Open browser console (F12) and run:
```javascript
testFirebase()
```

This will:
- Test if you can read from Firestore
- Show count of users and wallets
- Check if your current user's data exists

## Step 2: Register a New User

1. Go to `/register`
2. Fill in the form
3. Open browser console (F12) before clicking "Create account"
4. Look for these logs:
   - `🔄 Starting registration...`
   - `✅ User document created in Firestore: [uid]`
   - `✅ Wallet created in Firestore for user: [uid]`
   - `✅ Registration successful!`

## Step 3: Verify in Firebase Console

1. Go to: https://console.firebase.google.com/project/singl-plan-mlm/firestore
2. Check `users` collection - should see your user
3. Check `wallets` collection - should see wallet with same UID

## Step 4: Check Dashboard

After registration/login, check console for:
- `🔐 User authenticated: [uid]`
- `✅ User data loaded from Firestore: {...}`
- `📊 Loading dashboard data for user: [uid]`
- `✅ Dashboard data loaded: {...}`

## Step 5: Verify Data Display

Dashboard should show:
- Your actual referral ID (not demo)
- Real wallet balance (₹0.00 if new)
- Actual team count (0 if no referrals)

## Troubleshooting

### If you see "User data not found in Firestore"
- Registration might have failed
- Check Firebase Console for errors
- Try registering again

### If data shows as 0 or empty
- This is normal for new users
- Data will populate as you:
  - Get referrals (direct count increases)
  - Earn income (wallet balance increases)
  - Build team (total downline increases)

### If testFirebase() fails
- Check Firebase configuration in `src/config/firebase.js`
- Verify Firestore is enabled in Firebase Console
- Check Firestore security rules are deployed

