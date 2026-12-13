import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {
    getFirestore, doc, collection, getDoc, getDocs, setDoc, writeBatch,
    updateDoc, serverTimestamp, enableIndexedDbPersistence, onSnapshot, query, where
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import { getStorage } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-storage.js';
import { getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js';
import { initializeAppCheck, ReCaptchaV3Provider } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app-check.js';

/*--- Cloud-first configuration (single source of truth) -----------------------
   Every device MUST use this exact Firebase project (magaschool). A different
   project (e.g. demo-megaschool used only in rules.test.js) would read empty
   data and break cross-device sync. Do not edit these values per device. */
const firebaseConfig = {
    apiKey: 'AIzaSyBh8PZFDvLRt4Ge6Pudd1QZwVbvFqgiS0U',
    authDomain: 'magaschool.firebaseapp.com',
    projectId: 'magaschool',
    storageBucket: 'magaschool.firebasestorage.app',
    messagingSenderId: '665019411823',
    appId: '1:665019411823:web:b0b28fc6e8b80fec0dcc9a',
    measurementId: 'G-RSR9SH75LT'
};

const EXPECTED_PROJECT_ID = 'magaschool';

function validateFirebaseConfig(config) {
    if (!config || config.projectId !== EXPECTED_PROJECT_ID) {
        const message = `Firebase project mismatch: expected "${EXPECTED_PROJECT_ID}", got "${config && config.projectId}". Devices using a different project will not see real cloud data.`;
        console.error(message);
        return false;
    }
    return true;
}

if (!validateFirebaseConfig(firebaseConfig)) {
    throw new Error('Firebase configuration is invalid. All devices must use the magaschool project.');
}

const app = initializeApp(firebaseConfig);
const firestore = getFirestore(app);

/* تفعيل الحفظ الهجين: Firestore يدير IndexedDB تلقائياً.
   - عند وجود إنترنت: القراءة والكتابة مباشرة للسحابة مع نسخة مؤقتة في IndexedDB.
   - عند انقطاع الإنترنت: تُوجه العمليات إلى IndexedDB محلياً وتُرفع تلقائياً عند العودة. */
let persistenceEnabled = false;
try {
    await enableIndexedDbPersistence(firestore);
    persistenceEnabled = true;
    console.log('Firestore IndexedDB persistence enabled (hybrid cache).');
} catch (error) {
    if (error.code === 'failed-precondition') {
        console.warn('Firestore persistence failed: multiple tabs open. Using online-only mode.');
    } else if (error.code === 'unimplemented') {
        console.warn('Firestore persistence unimplemented: browser does not support IndexedDB.');
    } else {
        console.warn('Firestore persistence could not be enabled:', error);
    }
}

const appCheckSiteKey = document.querySelector('meta[name="firebase-app-check-site-key"]')?.content.trim();
const firebase = {
    app,
    auth: getAuth(app),
    firestore,
    storage: getStorage(app),
    functions: getFunctions(app),
    appCheck: null,
    persistenceEnabled
};

/* حالة الاتصال الحالية (مصدر الحقيقة للواجهة والمزامنة). */
let isOnline = navigator.onLine;
window.megaSchoolIsOnline = () => isOnline;

function setOnlineStatus(online) {
    isOnline = online;
    document.body.classList.toggle('online', online);
    document.body.classList.toggle('offline', !online);
    const badge = document.getElementById('connectionStatusBadge');
    if (badge) {
        badge.textContent = online ? 'متصل بالإنترنت' : 'غير متصل — الحفظ محلياً';
        badge.className = online ? 'connection-status online' : 'connection-status offline';
    }
    if (online) {
        window.showToast?.('تم استعادة الاتصال بالإنترنت، جاري مزامنة البيانات مع السحابة...', 'success');
        void window.megaSchoolSyncPending?.();
    } else {
        window.showToast?.('انقطع الاتصال بالإنترنت، يتم الحفظ محلياً في ذاكرة الجلسة...', 'warning');
    }
}

window.addEventListener('online', () => setOnlineStatus(true));
window.addEventListener('offline', () => setOnlineStatus(false));
setOnlineStatus(navigator.onLine);

if (appCheckSiteKey) {
    try {
        firebase.appCheck = initializeAppCheck(app, {
            provider: new ReCaptchaV3Provider(appCheckSiteKey),
            isTokenAutoRefreshEnabled: true
        });
    } catch (error) {
        console.error('Firebase App Check initialization failed', error);
    }
} else {
    console.warn('Firebase App Check is not configured. Callable cloud functions will reject this client.');
}

window.megaSchoolFirebase = firebase;
window.megaSchoolFirestoreApi = { collection, onSnapshot, query, where, doc, getDoc, getDocs, setDoc, updateDoc, writeBatch, serverTimestamp };
/* The legacy application consumes this small adapter from its non-module
   scripts.  Documents are deliberately scoped below the immutable schoolId;
   school names are display data only and are never used as a cloud key. */
const CLOUD_STORES = [
    'classes', 'students', 'attendance', 'archivedTerms', 'incidents',
    'auditLogs', 'rules', 'teachers', 'subjects', 'parents', 'grades',
    'timetable', 'activities', 'notifications', 'messages', 'achievements',
    'exams', 'examAttempts'
];

window.megaSchoolCloud = {
    stores: CLOUD_STORES,
    async signIn(email, password) {
        return signInWithEmailAndPassword(firebase.auth, email, password);
    },
    async signOut() {
        return signOut(firebase.auth);
    },
    async signInCentral(email, password) {
        const credential = await signInWithEmailAndPassword(firebase.auth, email, password);
        try {
            const [token, profileSnapshot] = await Promise.all([
                credential.user.getIdTokenResult(true),
                getDoc(doc(firebase.firestore, 'users', credential.user.uid))
            ]);
            const profile = profileSnapshot.data();
            if (token.claims.role !== 'central_admin' || profile?.role !== 'central_admin'
                || profile?.active !== true || profile?.uid !== credential.user.uid) {
                throw new Error('هذا الحساب غير مصرح له بدخول الإدارة المركزية');
            }
            return { user: credential.user, profile };
        } catch (error) {
            await signOut(firebase.auth);
            throw error;
        }
    },
    async readAllSchools() {
        const snapshot = await getDocs(collection(firebase.firestore, 'schools'));
        return snapshot.docs.map(item => ({ ...item.data(), schoolId: item.id }));
    },
    async readCentralStore(schoolId, storeName) {
        if (!CLOUD_STORES.includes(storeName)) throw new Error(`Unsupported cloud store: ${storeName}`);
        const snapshot = await getDocs(collection(firebase.firestore, 'schools', schoolId, storeName));
        return snapshot.docs.map(item => ({ ...item.data(), __cloudId: item.id }));
    },
    async updateCentralSchool(schoolId, school) {
        if (!schoolId || school.schoolId !== schoolId) throw new Error('School identity cannot be changed.');
        await updateDoc(doc(firebase.firestore, 'schools', schoolId), {
            permissions: school.permissions,
            updatedAt: new Date().toISOString()
        });
    },
    async readCentralNotifications() {
        const snapshot = await getDocs(collection(firebase.firestore, 'adminNotifications'));
        return snapshot.docs.map(item => ({ ...item.data(), id: item.id }));
    },
    async markCentralNotificationRead(notificationId) {
        await updateDoc(doc(firebase.firestore, 'adminNotifications', String(notificationId)), { read: true });
    },
    async notifyCentralAdmins(type, schoolId) {
        const notify = httpsCallable(firebase.functions, 'createCentralNotification');
        return notify({ type, schoolId });
    },
    async schoolExists(schoolId) {
        const snapshot = await getDoc(doc(firebase.firestore, 'schools', schoolId));
        return snapshot.exists() && snapshot.data()?.schoolId === schoolId;
    },
    async readSchool(schoolId) {
        const snapshot = await getDoc(doc(firebase.firestore, 'schools', schoolId));
        return snapshot.exists() ? { ...snapshot.data(), schoolId } : null;
    },
    async readStore(schoolId, storeName) {
        if (!CLOUD_STORES.includes(storeName)) throw new Error(`Unsupported cloud store: ${storeName}`);
        const snapshot = await getDocs(collection(firebase.firestore, 'schools', schoolId, storeName));
        return snapshot.docs.map(item => ({ ...item.data(), __cloudId: item.id }));
    },
    async createInitialSchoolRecord(schoolId, schoolData) {
        if (!schoolId || !schoolData || typeof schoolData !== 'object') {
            throw new Error('School ID and data are required for the initial cloud record.');
        }
        const createInitial = httpsCallable(firebase.functions, 'createInitialSchoolRecord');
        return createInitial({ schoolId, schoolData });
    },
    async provisionParentLogin(parentData) {
        const provision = httpsCallable(firebase.functions, 'provisionParentLogin');
        return provision(parentData);
    },
    async writeSchool(school, recordsByStore) {
        if (!school?.schoolId) throw new Error('A stable schoolId is required for cloud migration.');
        const schoolId = school.schoolId;
        // Password hashes and legacy accounts must never be copied to Firestore.
        const { password, passwordHash, passwordSalt, accounts, ...safeSchool } = school;
        const writes = [{ ref: doc(firebase.firestore, 'schools', schoolId), data: {
            ...safeSchool, schoolId, cloudEnabled: true, cloudMigratedAt: serverTimestamp(), updatedAt: new Date().toISOString()
        } }];
        for (const storeName of CLOUD_STORES) {
            for (const record of recordsByStore[storeName] || []) {
                const recordId = String(record.__cloudId || record.classId || record.studentId || record.parentCode || record.id || record.recordId || record.teacherId || '');
                if (!recordId) throw new Error(`${storeName} contains a record without a stable ID.`);
                const { __cloudId, passwordHash: ignoredHash, passwordSalt: ignoredSalt, password: ignoredPassword, ...safeRecord } = record;
                writes.push({ ref: doc(firebase.firestore, 'schools', schoolId, storeName, recordId), data: {
                    ...safeRecord, schoolId, cloudId: recordId, updatedAt: new Date().toISOString()
                } });
            }
        }
        for (let start = 0; start < writes.length; start += 500) {
            const batch = writeBatch(firebase.firestore);
            writes.slice(start, start + 500).forEach(write => batch.set(write.ref, write.data, { merge: true }));
            await batch.commit();
        }
    },
    async writeRecord(schoolId, storeName, recordId, record) {
        if (!CLOUD_STORES.includes(storeName)) return;
        await setDoc(doc(firebase.firestore, 'schools', schoolId, storeName, String(recordId)), {
            ...record, schoolId, cloudId: String(recordId), updatedAt: new Date().toISOString()
        }, { merge: true });
    }
};
window.megaSchoolFirebaseReady = Promise.resolve(firebase);
window.dispatchEvent(new CustomEvent('megaschool:firebase-ready', { detail: firebase }));

/* Exported so every device can verify it is connected to the same project. */
window.megaSchoolFirebaseConfig = firebaseConfig;
window.megaSchoolFirebaseConfig.expectedProjectId = EXPECTED_PROJECT_ID;

/* Return the caller's verified custom claims (schoolId, role, ...) from the
   Firebase ID token. This is the cloud source of truth for permissions. */
async function getCurrentAuthClaims() {
    await window.megaSchoolFirebaseReady;
    const user = firebase.auth.currentUser;
    if (!user) return null;
    const result = await user.getIdTokenResult(true);
    return result.claims || {};
}
window.megaSchoolGetAuthClaims = getCurrentAuthClaims;
