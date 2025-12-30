# Admin User Setup Guide

## Option 1: Using the Script (Recommended)

1. **First, register a user through the application:**
   - Start the development server: `npm run dev`
   - Go to `http://localhost:3000/register`
   - Create an account with your email

2. **Set the user as admin using the script:**
   ```bash
   node scripts/setAdmin.js your-email@example.com
   ```

   Replace `your-email@example.com` with the email you used to register.

## Option 2: Using Firebase Console (Manual)

1. **Register a user through the application:**
   - Start the development server: `npm run dev`
   - Go to `http://localhost:3000/register`
   - Create an account with your email

2. **Open Firebase Console:**
   - Go to: https://console.firebase.google.com/project/singl-plan-mlm/firestore
   - Navigate to the `users` collection

3. **Find your user document:**
   - Look for the document where `email` field matches your registered email
   - Click on the document to open it

4. **Update the role field:**
   - Find the `role` field (or add it if it doesn't exist)
   - Change the value from `"user"` to `"admin"`
   - Click "Update" to save

5. **Verify:**
   - Logout and login again in the application
   - You should now see the Admin Dashboard option in the sidebar

## Option 3: Using Firebase CLI

1. **Register a user first** (same as above)

2. **Use Firebase CLI to update the document:**
   ```bash
   firebase firestore:set users/USER_ID role admin
   ```
   
   Replace `USER_ID` with the actual user ID from Firestore.

## Verification

After setting the admin role:

1. **Logout** from the application
2. **Login** again with your admin account
3. You should see:
   - "Admin" badge next to your name
   - Admin menu items in the sidebar
   - Access to `/admin/*` routes

## Troubleshooting

- **Can't find the user in Firestore:**
  - Make sure you've registered through the application first
  - Check that Authentication is enabled in Firebase Console
  - Verify the email matches exactly (case-sensitive)

- **Still seeing user dashboard after setting admin:**
  - Logout and login again
  - Clear browser cache
  - Check that the `role` field is exactly `"admin"` (lowercase, with quotes)

- **Script not working:**
  - Make sure you have the service account JSON file in the root directory
  - Install dependencies: `npm install firebase-admin` (if not already installed)
  - Check that the email matches exactly

## Security Note

The admin user has full access to:
- User management
- Income configuration
- Withdrawal approval
- Platform settings
- All user data

Keep your admin credentials secure!

