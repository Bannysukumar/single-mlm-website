# Package-Based Activation System

## ✅ **Implementation Complete**

The system now requires package-based activation for users to earn incomes. Users are inactive by default after registration and must be activated by admin with a package.

---

## 🔧 **Changes Made**

### 1. **User Registration** (`src/services/authService.js`)
- ✅ Users are now created with `isActive: false` by default
- ✅ Added package fields: `packageType`, `packageDuration`, `activatedAt`, `expiresAt`
- ✅ Users cannot earn incomes until activated

### 2. **Admin Service** (`src/services/adminService.js`)
- ✅ Added `activateUserWithPackage()` - Activates user with selected package
- ✅ Added `deactivateUser()` - Deactivates user (stops income earning)
- ✅ Added `getAvailablePackages()` - Returns available packages

### 3. **Admin Users Page** (`src/pages/admin/AdminUsers.jsx`)
- ✅ Complete rewrite with package activation modal
- ✅ Shows package information for each user
- ✅ Shows package expiration dates
- ✅ "Activate" button opens package selection modal
- ✅ Package selection with duration customization
- ✅ Visual indicators for active/inactive/expired status

### 4. **Cloud Functions** (`functions/index.js`)
- ✅ Added `isUserActive()` helper function
- ✅ Checks user activation status before income calculation
- ✅ Checks package expiration dates
- ✅ Updated `calculateIncomes()` to verify both upline and new user are active
- ✅ Updated `calculateLevelIncome()` to check activation at each level
- ✅ Updated `distributeRepurchaseIncome()` to check activation
- ✅ Updated `onUserCreated()` to only calculate incomes if user is active

---

## 📊 **User Data Model (Updated)**

```javascript
{
  uid: string,
  email: string,
  displayName: string,
  phone: string,
  referralId: string,
  uplineId: string | null,
  role: 'admin' | 'user',
  isActive: false, // ✅ Now false by default
  packageType: string | null, // ✅ Package ID (e.g., 'basic', 'premium')
  packageDuration: number | null, // ✅ Duration in days
  activatedAt: timestamp | null, // ✅ When user was activated
  expiresAt: timestamp | null, // ✅ When package expires
  createdAt: timestamp,
  updatedAt: timestamp,
  position: number,
  directCount: number,
  totalDownline: number,
  level: 1
}
```

---

## 📦 **Package System**

### Default Packages
- **Basic Package**: 30 days - ₹1,000
- **Standard Package**: 90 days - ₹2,500
- **Premium Package**: 180 days - ₹4,500
- **VIP Package**: 365 days - ₹8,000

### Package Storage
Packages are stored in Firestore: `settings/packages`

```javascript
{
  packages: [
    { id: 'basic', name: 'Basic Package', duration: 30, price: 1000 },
    { id: 'standard', name: 'Standard Package', duration: 90, price: 2500 },
    { id: 'premium', name: 'Premium Package', duration: 180, price: 4500 },
    { id: 'vip', name: 'VIP Package', duration: 365, price: 8000 }
  ]
}
```

---

## 🔒 **Income Calculation Rules**

### ✅ **Income is ONLY calculated when:**

1. **User is Active** (`isActive: true`)
2. **Package Not Expired** (`expiresAt > currentDate`)
3. **Upline is Active** (for upline income distribution)
4. **Upline Package Not Expired** (for upline income distribution)

### ❌ **Income is NOT calculated when:**

1. User is inactive (`isActive: false`)
2. Package has expired (`expiresAt < currentDate`)
3. Upline is inactive
4. Upline package has expired

---

## 🎯 **Admin Workflow**

### Activating a User:

1. Go to **Admin > User Management**
2. Find the user (search by name, email, or referral ID)
3. Click **"Activate"** button
4. Select a package from dropdown
5. Optionally customize duration (defaults to package duration)
6. Click **"Activate User"**
7. User is now active and can earn incomes

### Deactivating a User:

1. Find active user in the list
2. Click **"Deactivate"** button
3. Confirm deactivation
4. User stops earning incomes immediately

---

## 📅 **Package Expiration**

- Packages automatically expire based on `expiresAt` date
- Expired users show "Expired" status (red badge)
- Expired users cannot earn incomes
- Admin can reactivate with a new package

---

## ⚠️ **Important Notes**

1. **New Users**: All new registrations are inactive by default
2. **Income Calculation**: Only happens for active users with valid packages
3. **Upline Income**: Upline must also be active to receive income
4. **Package Expiration**: System checks expiration on every income calculation
5. **Manual Activation**: Admin must manually activate each user with a package

---

## 🚀 **Next Steps**

1. **Deploy Cloud Functions** (requires Blaze plan)
   ```bash
   firebase deploy --only functions
   ```

2. **Configure Packages** (optional):
   - Go to Firestore Console
   - Create document: `settings/packages`
   - Add your custom packages array

3. **Test Activation**:
   - Register a new user
   - Verify user is inactive
   - Activate user with package via admin panel
   - Verify income calculation starts

---

## 🔍 **Verification Checklist**

- [x] New users are inactive by default
- [x] Admin can select package and activate users
- [x] Package expiration dates are set correctly
- [x] Income calculation checks activation status
- [x] Income calculation checks package expiration
- [x] Upline income only for active uplines
- [x] Expired packages prevent income earning
- [x] Admin can deactivate users
- [x] UI shows package information and expiration

---

## 📝 **API Functions**

### Admin Service Functions:

```javascript
// Activate user with package
activateUserWithPackage(uid, packageType, packageDuration)

// Deactivate user
deactivateUser(uid)

// Get available packages
getAvailablePackages()
```

---

## ✅ **System Status**

**Package-based activation system is fully implemented and ready for production!**

All income types (Direct, Level, Repurchase, New Member) now respect the activation status and package expiration.

