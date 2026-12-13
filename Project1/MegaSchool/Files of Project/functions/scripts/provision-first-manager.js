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
    const schoolId = readArgument('school-id');
    if (!email || !displayName || !schoolId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Usage: npm run provision-first-manager -- --email=... --display-name=... --school-id=...');
    }

    const schoolRef = firestore.collection('schools').doc(schoolId);
    const schoolSnapshot = await schoolRef.get();
    if (schoolSnapshot.exists && schoolSnapshot.data()?.schoolId !== schoolId) {
        throw new Error('Existing cloud school document has a mismatched schoolId');
    }

    const user = await auth.getUserByEmail(email);
    const userRef = firestore.collection('users').doc(user.uid);
    const userSnapshot = await userRef.get();
    if (userSnapshot.exists) {
        throw new Error('A cloud profile already exists for this account; refusing to overwrite it');
    }
    if (schoolSnapshot.data()?.managerUid && schoolSnapshot.data().managerUid !== user.uid) {
        throw new Error('This school already has a different cloud manager');
    }

    const existingClaims = user.customClaims || {};
    await auth.setCustomUserClaims(user.uid, {
        ...existingClaims,
        schoolId,
        role: 'system_manager'
    });

    const batch = firestore.batch();
    batch.set(schoolRef, {
        ...(schoolSnapshot.data() || {}),
        schoolId,
        managerUid: user.uid,
        updatedAt: FieldValue.serverTimestamp()
    }, { merge: true });
    batch.create(userRef, {
        uid: user.uid,
        email,
        displayName,
        schoolId,
        role: 'system_manager',
        active: true,
        classIds: [],
        studentIds: [],
        createdAt: FieldValue.serverTimestamp(),
        provisionedBy: 'trusted-first-manager-script'
    });
    await batch.commit();

    await firestore.collection('adminNotifications').add({
        message: `${schoolSnapshot.exists ? 'تم ربط' : 'مدرسة جديدة'} مدرسة ${schoolSnapshot.data()?.schoolName || schoolId} بالإدارة السحابية`,
        type: schoolSnapshot.exists ? 'school_updated' : 'new_school',
        schoolId,
        schoolName: schoolSnapshot.data()?.schoolName || '',
        read: false,
        timestamp: FieldValue.serverTimestamp(),
        createdBy: user.uid
    });

    const passwordSetupLink = await auth.generatePasswordResetLink(email, {
        url: 'https://magaschool.firebaseapp.com'
    });
    console.log(JSON.stringify({ uid: user.uid, email, schoolId, passwordSetupLink }, null, 2));
}

main().catch(error => {
    console.error('First manager provisioning failed:', error.message);
    process.exitCode = 1;
});
