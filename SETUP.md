# Setup Guide - Single-Leg MLM Platform

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- Firebase account
- Firebase CLI installed (`npm install -g firebase-tools`)

## Step 1: Firebase Project Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or select an existing one
3. Enable the following services:
   - **Authentication**: Enable Email/Password provider
   - **Firestore Database**: Create database in production mode
   - **Storage**: Enable Firebase Storage
   - **Functions**: Enable Cloud Functions

## Step 2: Get Firebase Configuration

1. In Firebase Console, go to Project Settings > General
2. Scroll down to "Your apps" section
3. Click on the Web icon (`</>`) to add a web app
4. Copy the Firebase configuration object
5. Open `src/config/firebase.js` and replace the placeholder config with your actual config

```javascript
const firebaseConfig = {
  apiKey: "your-actual-api-key",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "your-actual-app-id"
};
```

## Step 3: Install Dependencies

```bash
# Install frontend dependencies
npm install

# Install Firebase Functions dependencies
cd functions
npm install
cd ..
```

## Step 4: Initialize Firebase in Your Project

```bash
# Login to Firebase
firebase login

# Initialize Firebase (select your project)
firebase init

# Select the following:
# - Firestore: Configure security rules and indexes files
# - Functions: Configure a Cloud Functions directory
# - Hosting: Configure files for Firebase Hosting
```

## Step 5: Create First Admin User

1. Start the development server:
```bash
npm run dev
```

2. Register a user through the UI
3. In Firebase Console, go to Firestore Database
4. Find the user document in the `users` collection
5. Manually set the `role` field to `"admin"`

Alternatively, you can use Firebase Console to create the admin user directly.

## Step 6: Deploy Firebase Functions

```bash
# Deploy Cloud Functions
cd functions
npm run deploy
# Or use: firebase deploy --only functions
```

## Step 7: Deploy Firestore Rules and Indexes

```bash
# Deploy security rules
firebase deploy --only firestore:rules

# Deploy indexes
firebase deploy --only firestore:indexes
```

## Step 8: Run Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Step 9: Build for Production

```bash
npm run build
```

## Step 10: Deploy to Firebase Hosting

```bash
firebase deploy --only hosting
```

## Important Notes

### Admin Access
- The first user you create needs to have their `role` field manually set to `"admin"` in Firestore
- Only admins can access `/admin/*` routes
- Admins can manage users, configure income settings, and approve withdrawals

### Income Calculation
- Income is automatically calculated via Cloud Functions when:
  - A new user registers (Direct, Level, New Member income)
  - A repurchase is made (Repurchase income)
- Make sure Cloud Functions are deployed for income calculation to work

### Security Rules
- Security rules are configured in `firestore.rules`
- Users can only read their own data
- Admins have full access
- Wallet and income ledger can only be written by Cloud Functions

### Environment Variables
- For production, consider using environment variables for Firebase config
- Create a `.env` file (not committed to git) with your Firebase config

## Troubleshooting

### Functions not deploying
- Make sure you're in the `functions` directory
- Check that `functions/package.json` has correct dependencies
- Verify Node.js version matches (18+)

### Authentication errors
- Verify Firebase Authentication is enabled
- Check that Email/Password provider is enabled
- Verify Firebase config in `src/config/firebase.js`

### Firestore permission errors
- Check that security rules are deployed
- Verify user has correct role in Firestore
- Check browser console for specific error messages

### Income not calculating
- Verify Cloud Functions are deployed
- Check Functions logs in Firebase Console
- Ensure user has an upline (except the first user)

## Production Checklist

- [ ] Firebase config updated with production credentials
- [ ] Cloud Functions deployed
- [ ] Firestore security rules deployed
- [ ] Firestore indexes deployed
- [ ] Admin user created
- [ ] Environment variables configured (if using)
- [ ] Domain configured in Firebase Hosting
- [ ] SSL certificate active
- [ ] Error tracking configured (optional)
- [ ] Analytics configured (optional)

