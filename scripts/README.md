# Admin Setup Script

## Prerequisites

1. Install firebase-admin package:
   ```bash
   npm install firebase-admin
   ```

2. Make sure the service account JSON file is in the root directory:
   - `singl-plan-mlm-firebase-adminsdk-fbsvc-a8fd617b02.json`

## Usage

1. **First, register a user through the application:**
   - Run `npm run dev`
   - Register at `http://localhost:3000/register`

2. **Set the user as admin:**
   ```bash
   npm run set-admin your-email@example.com
   ```

   Or directly:
   ```bash
   node scripts/setAdmin.js your-email@example.com
   ```

## Example

```bash
npm run setAdmin.js admin@singl-plan-mlm.com
```

Output:
```
✅ Successfully set user "admin@singl-plan-mlm.com" (Admin User) as admin!
   User ID: abc123xyz
   Referral ID: ABC123XY
```

