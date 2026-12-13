const { applicationDefault, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { FieldValue, getFirestore } = require('firebase-admin/firestore');

const projectId = process.env.GCLOUD_PROJECT || 'magaschool';
initializeApp({ credential: applicationDefault(), projectId });

const auth = getAuth();
const firestore = getFirestore();

function readArgument(name) {
    const prefix = `--${name}=`;
    const value = process.argv.find(argument => argument.startsWith(prefix));
    return value ? value.slice(prefix.length).trim() : '';
}

async function main() {
    const email = readArgument('email').toLowerCase();
    const displayName = readArgument('display-name');
    const adminId = readArgument('admin-id');
    if (!email || !displayName || !adminId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Usage: npm run provision-central-admin -- --email=... --display-name="Central Admin" --admin-id=ADM-001');
    }

    const user = await auth.getUserByEmail(email);
    if (user.disabled) throw new Error('The Firebase Authentication account is disabled');
    if (user.customClaims?.role && user.customClaims.role !== 'central_admin') {
        throw new Error('This Authentication account already has a different assigned role');
    }
    const userRef = firestore.collection('users').doc(user.uid);
    const userSnapshot = await userRef.get();
    if (userSnapshot.exists) throw new Error('A cloud profile already exists for this account');

    const previousClaims = user.customClaims || {};
    await auth.setCustomUserClaims(user.uid, { ...previousClaims, role: 'central_admin', adminId });
    try {
        await userRef.create({
            uid: user.uid,
            email,
            displayName,
            adminId,
            role: 'central_admin',
            active: true,
            permissions: { view: true, edit: true, reports: true, sensitive: true },
            createdAt: FieldValue.serverTimestamp(),
            provisionedBy: 'trusted-central-admin-script'
        });
    } catch (error) {
        await auth.setCustomUserClaims(user.uid, previousClaims);
        throw error;
    }

    const passwordSetupLink = await auth.generatePasswordResetLink(email, {
        url: 'https://magaschool.firebaseapp.com'
    });
    console.log(JSON.stringify({ uid: user.uid, email, adminId, passwordSetupLink }, null, 2));
}

main().catch(error => {
    console.error('Central admin provisioning failed:', error.message);
    process.exitCode = 1;
});
