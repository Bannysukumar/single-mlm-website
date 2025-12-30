const functions = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();

const db = admin.firestore();

// Calculate income when a new user registers
exports.onUserCreated = functions.firestore
  .document('users/{userId}')
  .onCreate(async (snap, context) => {
    const newUser = snap.data();
    const userId = context.params.userId;

    try {
      // Get income settings
      const settingsDoc = await db.collection('settings').doc('incomeConfig').get();
      const settings = settingsDoc.exists ? settingsDoc.data() : getDefaultSettings();

      // Initialize wallet for new user
      await db.collection('wallets').doc(userId).set({
        uid: userId,
        totalEarned: 0,
        totalWithdrawn: 0,
        availableBalance: 0,
        pendingBalance: 0,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      // Only calculate incomes if new user is active at creation time
      // Note: New users are inactive by default, so incomes won't be calculated until admin activates them
      // When admin activates, onUserUpdated will handle the income calculation
      if (newUser.uplineId && isUserActive(newUser)) {
        await calculateIncomes(newUser.uplineId, userId, settings);
      }

      return null;
    } catch (error) {
      console.error('Error in onUserCreated:', error);
      return null;
    }
  });

// Calculate income when a user is activated (status changes to active)
exports.onUserUpdated = functions.firestore
  .document('users/{userId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    const userId = context.params.userId;

    try {
      // Check if user was just activated (was inactive, now active)
      const wasInactive = !isUserActive(before);
      const isNowActive = isUserActive(after);

      // If user was just activated and has an upline, calculate incomes
      if (wasInactive && isNowActive && after.uplineId) {
        console.log(`✅ User ${userId} was just activated. Calculating incomes for upline ${after.uplineId}`);
        
        // Check if income was already calculated for this user (to avoid duplicates)
        // We check if there's already a direct income entry for this specific referral
        const existingIncome = await db.collection('incomeLedger')
          .where('userId', '==', after.uplineId)
          .where('incomeType', '==', 'direct')
          .get();

        // Check if any existing income has a description matching this user's email or ID
        const descriptionMatch = existingIncome.docs.some(doc => {
          const desc = doc.data().description || '';
          return desc.includes(after.email || '') || desc.includes(userId);
        });

        if (descriptionMatch) {
          console.log(`⚠️ Income already calculated for user ${userId}. Skipping to avoid duplicates.`);
          return null;
        }
        
        // Get income settings
        const settingsDoc = await db.collection('settings').doc('incomeConfig').get();
        const settings = settingsDoc.exists ? settingsDoc.data() : getDefaultSettings();

        // Calculate incomes for the upline
        await calculateIncomes(after.uplineId, userId, settings);
        console.log(`✅ Income calculation completed for upline ${after.uplineId}`);
      }

      return null;
    } catch (error) {
      console.error('❌ Error in onUserUpdated:', error);
      return null;
    }
  });

// Check if user is active and package not expired
function isUserActive(userData) {
  if (!userData) {
    return false;
  }

  // Check status field first (new system)
  const status = userData.status || (userData.isActive ? 'active' : 'inactive');
  if (status !== 'active') {
    return false;
  }

  // Check package expiration
  if (userData.expiresAt) {
    const expiresAt = userData.expiresAt.toDate ? userData.expiresAt.toDate() : new Date(userData.expiresAt);
    if (expiresAt < new Date()) {
      return false; // Package expired
    }
  }

  return true;
}

// Calculate all income types
async function calculateIncomes(uplineId, newUserId, settings) {
  const batch = db.batch();
  const uplineRef = db.collection('users').doc(uplineId);
  const uplineDoc = await uplineRef.get();

  if (!uplineDoc.exists) {
    return;
  }

  const uplineData = uplineDoc.data();
  
  // Check if upline is active and package not expired
  if (!isUserActive(uplineData)) {
    console.log(`Upline ${uplineId} is not active or package expired. Skipping income calculation.`);
    return;
  }

  const newUserRef = db.collection('users').doc(newUserId);
  const newUserDoc = await newUserRef.get();
  const newUser = newUserDoc.data();

  // Check if new user is active (they must be active to generate income for upline)
  if (!isUserActive(newUser)) {
    console.log(`New user ${newUserId} is not active. Skipping income calculation.`);
    return;
  }

  // Get registration value from settings (default ₹1000)
  const registrationValue = settings.registrationValue || 1000;

  // 1. Direct Income
  if (settings.directIncome?.enabled) {
    const directAmount = ((settings.directIncome && settings.directIncome.percentage) || 0) / 100 * registrationValue;
    await addIncome(batch, uplineId, 'direct', directAmount, `Direct income from ${newUser.email || newUserId}`);
    await updateWallet(batch, uplineId, directAmount);
    // Increment directCount and totalDownline
    await updateUserStats(batch, uplineRef, { 
      directCount: admin.firestore.FieldValue.increment(1),
      totalDownline: admin.firestore.FieldValue.increment(1)
    });
  } else {
    // Still increment totalDownline even if direct income is disabled
    await updateUserStats(batch, uplineRef, { 
      totalDownline: admin.firestore.FieldValue.increment(1)
    });
  }

  // Commit direct income and stats first so level income can read updated directCount
  await batch.commit();

  // 2. Level Income - Calculate for all upline levels (after directCount is updated)
  if (settings.levelIncome?.enabled) {
    await calculateLevelIncome(uplineId, newUserId, settings.levelIncome.levels || [], 1, registrationValue);
  }

  // 3. New Member Income
  if (settings.newMemberIncome?.enabled) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Check daily limit
    const todayNewMembers = await db.collection('incomeLedger')
      .where('incomeType', '==', 'newMember')
      .where('createdAt', '>=', admin.firestore.Timestamp.fromDate(today))
      .get();

    if (todayNewMembers.size < (settings.newMemberIncome.dailyLimit || 10)) {
      const newMemberAmount = settings.newMemberIncome.amount || 100;
      const newMemberBatch = db.batch();
      await addIncome(newMemberBatch, uplineId, 'newMember', newMemberAmount, `New member bonus`);
      await updateWallet(newMemberBatch, uplineId, newMemberAmount);
      await newMemberBatch.commit();
    }
  }

  // Update totalDownline for all upline chain
  await updateTotalDownlineChain(uplineId);
}

// Calculate level income recursively
async function calculateLevelIncome(uplineId, newUserId, levels, currentLevel, registrationValue) {
  if (currentLevel > levels.length) return;

  const levelConfig = levels.find(l => l.level === currentLevel);
  if (!levelConfig) return;

  const uplineRef = db.collection('users').doc(uplineId);
  const uplineDoc = await uplineRef.get();

  if (!uplineDoc.exists) return;

  const upline = uplineDoc.data();

  // Check if upline is active and package not expired
  if (!isUserActive(upline)) {
    console.log(`Level ${currentLevel} upline ${uplineId} is not active. Skipping level income.`);
    // Continue to next level even if current is inactive
    if (upline.uplineId) {
      await calculateLevelIncome(upline.uplineId, newUserId, levels, currentLevel + 1, registrationValue);
    }
    return;
  }

  // Check minimum directs requirement (now reads updated directCount after batch commit)
  if ((upline.directCount || 0) >= (levelConfig.minDirects || 0)) {
    const levelAmount = (levelConfig.percentage || 0) / 100 * registrationValue;
    const batch = db.batch();
    
    await addIncome(batch, uplineId, 'level', levelAmount, `Level ${currentLevel} income`, currentLevel);
    await updateWallet(batch, uplineId, levelAmount);

    await batch.commit();

    // Continue to next level
    if (upline.uplineId) {
      await calculateLevelIncome(upline.uplineId, newUserId, levels, currentLevel + 1, registrationValue);
    }
  }
}

// Add income to ledger
async function addIncome(batch, userId, incomeType, amount, description, level = null) {
  const incomeRef = db.collection('incomeLedger').doc();
  const incomeData = {
    userId: userId,
    incomeType: incomeType,
    amount: amount,
    description: description,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    level: level
  };
  batch.set(incomeRef, incomeData);
}

// Update wallet balance
async function updateWallet(batch, userId, amount) {
  const walletRef = db.collection('wallets').doc(userId);
  const walletDoc = await walletRef.get();

  if (walletDoc.exists) {
    batch.update(walletRef, {
      totalEarned: admin.firestore.FieldValue.increment(amount),
      availableBalance: admin.firestore.FieldValue.increment(amount),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  } else {
    batch.set(walletRef, {
      uid: userId,
      totalEarned: amount,
      totalWithdrawn: 0,
      availableBalance: amount,
      pendingBalance: 0,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  }
}

// Update user statistics
async function updateUserStats(batch, userRef, updates) {
  batch.update(userRef, {
    ...updates,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });
}

// Calculate repurchase income
exports.onRepurchase = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { userId, purchaseAmount } = data;

  if (!userId || !purchaseAmount) {
    throw new functions.https.HttpsError('invalid-argument', 'userId and purchaseAmount are required');
  }

  try {
    const settingsDoc = await db.collection('settings').doc('incomeConfig').get();
    const settings = settingsDoc.exists ? settingsDoc.data() : getDefaultSettings();

    if (!settings.repurchaseIncome?.enabled) {
      return { success: false, message: 'Repurchase income is disabled' };
    }

    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'User not found');
    }

    const user = userDoc.data();
    const repurchasePercentage = (settings.repurchaseIncome && settings.repurchaseIncome.percentage) || 5;

    // Distribute to upline chain (pass purchaseAmount and percentage)
    await distributeRepurchaseIncome(user.uplineId, purchaseAmount, repurchasePercentage);

    // Record repurchase
    await db.collection('repurchases').add({
      userId: userId,
      amount: purchaseAmount,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return { success: true, message: 'Repurchase income calculated' };
  } catch (error) {
    console.error('Error in onRepurchase:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

// Distribute repurchase income upward
async function distributeRepurchaseIncome(uplineId, purchaseAmount, percentage) {
  if (!uplineId) return;

  const uplineRef = db.collection('users').doc(uplineId);
  const uplineDoc = await uplineRef.get();

  if (!uplineDoc.exists) {
    return;
  }

  const uplineData = uplineDoc.data();

  // Check if upline is active and package not expired
  if (!isUserActive(uplineData)) {
    // Continue to next upline even if current is inactive
    if (uplineData.uplineId) {
      await distributeRepurchaseIncome(uplineData.uplineId, purchaseAmount, percentage);
    }
    return;
  }

  // Calculate income based on purchase amount and percentage
  const amount = (percentage / 100) * purchaseAmount;
  const batch = db.batch();

  await addIncome(batch, uplineId, 'repurchase', amount, `Repurchase income (${percentage}%)`);
  await updateWallet(batch, uplineId, amount);

  await batch.commit();

  // Continue to next upline with same percentage (or you can configure different percentage per level)
  if (uplineDoc.data().uplineId) {
    await distributeRepurchaseIncome(uplineDoc.data().uplineId, purchaseAmount, percentage);
  }
}

// Update totalDownline for entire upline chain
async function updateTotalDownlineChain(uplineId) {
  if (!uplineId) return;

  const uplineRef = db.collection('users').doc(uplineId);
  const uplineDoc = await uplineRef.get();

  if (!uplineDoc.exists) return;

  const batch = db.batch();
  batch.update(uplineRef, {
    totalDownline: admin.firestore.FieldValue.increment(1),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });
  await batch.commit();

  // Continue to next upline
  const upline = uplineDoc.data();
  if (upline.uplineId) {
    await updateTotalDownlineChain(upline.uplineId);
  }
}

// Get default settings
function getDefaultSettings() {
  return {
    registrationValue: 1000, // Default registration package value
    directIncome: { enabled: true, percentage: 10 },
    levelIncome: {
      enabled: true,
      levels: [
        { level: 1, percentage: 10, minDirects: 1 },
        { level: 2, percentage: 5, minDirects: 2 },
        { level: 3, percentage: 3, minDirects: 3 },
        { level: 4, percentage: 2, minDirects: 5 },
        { level: 5, percentage: 1, minDirects: 10 }
      ]
    },
    repurchaseIncome: { enabled: true, percentage: 5 },
    newMemberIncome: { enabled: true, amount: 100, dailyLimit: 10 },
    minimumWithdrawal: 500
  };
}

