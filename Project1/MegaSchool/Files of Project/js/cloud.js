/* Cloud-first data access layer.
   Reads come directly from Firestore after login. Writes go to Firestore via
   setDoc / updateDoc so every device sees the change immediately.
   Local IndexedDB / localStorage is used ONLY as a short-lived session cache,
   never as the source of truth. */

import {
    doc, getDoc, setDoc, updateDoc, deleteDoc,
    collection, query, where, getDocs, writeBatch, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import { httpsCallable } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js';

const fb = window.megaSchoolFirebase;
if (!fb || !fb.firestore) {
    throw new Error('cloud.js requires js/firebase.js to be loaded first.');
}

const firestore = fb.firestore;

/* Session cache: in-memory only. Cleared on reload / logout. Not localStorage. */
const sessionCache = new Map();

function cacheKey(path) { return path; }
function sessionGet(path) { return sessionCache.get(cacheKey(path)); }
function sessionSet(path, value) { sessionCache.set(cacheKey(path), value); }
function sessionClear() { sessionCache.clear(); }
window.megaSchoolCloudSessionClear = sessionClear;

/* ---- Low-level primitives ------------------------------------------------- */

function dbPath(...parts) {
    return parts.filter(p => p != null && p !== '').join('/');
}

async function cloudGet(path) {
    const snap = await getDoc(doc(firestore, path));
    return snap.exists() ? { ...snap.data(), id: snap.id } : null;
}

async function cloudSet(path, data, { merge = false } = {}) {
    await setDoc(doc(firestore, path), {
        ...data,
        updatedAt: new Date().toISOString()
    }, { merge });
    sessionSet(path, { ...data, id: path.split('/').pop() });
    return { ...data, id: path.split('/').pop() };
}

async function cloudUpdate(path, data) {
    await updateDoc(doc(firestore, path), {
        ...data,
        updatedAt: new Date().toISOString()
    });
    const prev = sessionGet(path) || {};
    sessionSet(path, { ...prev, ...data });
    return { ...prev, ...data, id: path.split('/').pop() };
}

async function cloudDelete(path) {
    await deleteDoc(doc(firestore, path));
    sessionCache.delete(cacheKey(path));
}

async function cloudCollection(collectionPath, constraints = []) {
    let ref = collection(firestore, collectionPath);
    if (constraints.length) ref = query(ref, ...constraints);
    const snap = await getDocs(ref);
    return snap.docs.map(d => ({ ...d.data(), id: d.id }));
}

/* ---- School-scoped records ----------------------------------------------- */

const CLOUD_STORES = [
    'classes', 'students', 'attendance', 'archivedTerms', 'incidents',
    'auditLogs', 'rules', 'teachers', 'subjects', 'parents', 'grades',
    'timetable', 'activities', 'notifications', 'messages', 'achievements',
    'exams', 'examAttempts'
];
const CLOUD_KEY_PATHS = { classes: 'classId', students: 'studentId', attendance: 'recordId', archivedTerms: 'id', incidents: 'id', auditLogs: 'id', rules: 'id', teachers: 'teacherId', subjects: 'id', parents: 'id', grades: 'id', timetable: 'id', activities: 'id', notifications: 'id', messages: 'id', achievements: 'id', exams: 'id', examAttempts: 'id' };

function schoolStorePath(schoolId, storeName) {
    return `schools/${String(schoolId)}/${storeName}`;
}

async function cloudGetSchool(schoolId) {
    const cached = sessionGet(`schools/${schoolId}`);
    if (cached) return cached;
    const school = await cloudGet(`schools/${schoolId}`);
    if (school) sessionSet(`schools/${schoolId}`, school);
    return school;
}

async function cloudGetStore(schoolId, storeName) {
    if (!CLOUD_STORES.includes(storeName)) throw new Error(`Unsupported cloud store: ${storeName}`);
    const cacheKeyPath = `schools/${schoolId}/${storeName}:all`;
    const cached = sessionGet(cacheKeyPath);
    if (cached) return cached;
    const records = await cloudCollection(schoolStorePath(schoolId, storeName));
    sessionSet(cacheKeyPath, records);
    return records;
}

async function cloudGetRecord(schoolId, storeName, recordId) {
    if (!CLOUD_STORES.includes(storeName)) throw new Error(`Unsupported cloud store: ${storeName}`);
    const path = `${schoolStorePath(schoolId, storeName)}/${String(recordId)}`;
    const cached = sessionGet(path);
    if (cached) return cached;
    const record = await cloudGet(path);
    if (record) sessionSet(path, record);
    return record;
}

async function cloudSetRecord(schoolId, storeName, recordId, data) {
    if (!CLOUD_STORES.includes(storeName)) throw new Error(`Unsupported cloud store: ${storeName}`);
    const path = `${schoolStorePath(schoolId, storeName)}/${String(recordId)}`;
    const result = await cloudSet(path, { ...data, schoolId, cloudId: String(recordId) }, { merge: true });
    sessionCache.delete(`schools/${schoolId}/${storeName}:all`);
    return result;
}

async function cloudUpdateRecord(schoolId, storeName, recordId, data) {
    if (!CLOUD_STORES.includes(storeName)) throw new Error(`Unsupported cloud store: ${storeName}`);
    const path = `${schoolStorePath(schoolId, storeName)}/${String(recordId)}`;
    const result = await cloudUpdate(path, data);
    sessionCache.delete(`schools/${schoolId}/${storeName}:all`);
    return result;
}

async function cloudWriteSchool(schoolId, school) {
    if (!schoolId) throw new Error('A stable schoolId is required.');
    const path = `schools/${schoolId}`;
    const result = await cloudSet(path, { ...school, schoolId, cloudEnabled: true, cloudMigratedAt: serverTimestamp() }, { merge: true });
    sessionSet(`schools/${schoolId}`, result);
    return result;
}

async function createInitialSchoolRecord(schoolId, schoolData) {
    if (!schoolId || !schoolData || typeof schoolData !== 'object') {
        throw new Error('School ID and data are required for the initial cloud record.');
    }
    const callable = httpsCallable(fb.functions, 'createInitialSchoolRecord');
    return callable({ schoolId, schoolData });
}

/* Preload the session cache for a school from Firestore after login. Records are
   written to IndexedDB (short-lived session cache) AND kept in the in-memory
   session cache, so existing UI reads via dbOperation see the cloud data. */
async function cloudRefreshSchoolCache(schoolId) {
    try {
        await cloud.getSchool(schoolId);
    } catch {
        // Not signed into Firebase or no cloud school: local-only session, skip cloud preload.
        return;
    }
    const dbOp = window.dbOperation;
    await Promise.all(CLOUD_STORES.map(async storeName => {
        let records = [];
        try {
            records = await cloud.getStore(schoolId, storeName);
        } catch (error) {
            console.warn(`Cloud store ${storeName} preload skipped for ${schoolId}`, error);
            records = [];
        }
        const key = CLOUD_KEY_PATHS[storeName];
        if (dbOp && records.length) {
            for (const record of records) {
                const id = key && record[key] !== undefined ? record[key] : record.id;
                if (id !== undefined && id !== null) {
                    try {
                        const clean = { ...record };
                        delete clean.__cloudId;
                        await dbOp(storeName, 'readwrite', store => store.put(clean));
                    } catch {
                        // best-effort session cache write
                    }
                }
            }
        }
    }));
}

/* ---- Auth / profile ------------------------------------------------------- */

async function cloudGetProfile(uid) {
    if (!uid) return null;
    const cached = sessionGet(`users/${uid}`);
    if (cached) return cached;
    const profile = await cloudGet(`users/${uid}`);
    if (profile) sessionSet(`users/${uid}`, profile);
    return profile;
}

async function cloudSignIn(email, password) {
    return fb.auth.signInWithEmailAndPassword(email, password);
}

async function cloudSignOut() {
    sessionClear();
    return fb.auth.signOut();
}

function cloudCurrentUser() {
    return fb.auth.currentUser;
}

function cloudOnAuthStateChanged(listener) {
    return fb.auth.onAuthStateChanged(listener);
}

async function cloudCurrentClaims() {
    const user = fb.auth.currentUser;
    if (!user) return null;
    const result = await user.getIdTokenResult(true);
    return result.claims || {};
}

function cloudFirestore() {
    return firestore;
}

async function cloudBatchWrite(writes) {
    if (!writes.length) return;
    const batch = writeBatch(firestore);
    for (const { path, data } of writes) {
        batch.set(doc(firestore, path), { ...data, updatedAt: new Date().toISOString() }, { merge: true });
    }
    await batch.commit();
}

/* مزامنة البيانات المخزنة محلياً (IndexedDB / جلسة) إلى Firestore عند عودة الاتصال.
   تُستخدم منfirebase.js عبر النافذة (window.megaSchoolSyncPending) عند حدث online. */
async function cloudSyncPending() {
    const fb = window.megaSchoolFirebase;
    const dbOp = window.dbOperation;
    if (!fb?.auth?.currentUser || !dbOp) return;
    const user = fb.auth.currentUser;
    const claims = await cloud.currentClaims();
    const schoolId = claims?.schoolId || user.uid;
    if (!schoolId) return;

    let synced = 0;
    for (const storeName of CLOUD_STORES) {
        if (!fb.firestore) break;
        try {
            const records = await dbOp(storeName, 'readonly', store => store.getAll()) || [];
            const localRecords = records.filter(r =>
                r.schoolId === schoolId || r.schoolName === undefined);
            for (const record of localRecords) {
                const key = CLOUD_KEY_PATHS[storeName];
                const recordId = key && record[key] !== undefined ? record[key] : record.id;
                if (!recordId) continue;
                const path = `schools/${schoolId}/${storeName}/${String(recordId)}`;
                const clean = { ...record };
                delete clean.__cloudId;
                await setDoc(doc(firestore, path), {
                    ...clean, schoolId, cloudId: String(recordId), updatedAt: new Date().toISOString()
                }, { merge: true });
                synced += 1;
            }
        } catch (error) {
            console.warn(`Sync skipped for store ${storeName}`, error);
        }
    }

    /* مزامنة سجل المدرسة */
    try {
        const schools = await dbOp('schools', 'readonly', store => store.getAll()) || [];
        const school = schools.find(s => s.schoolId === schoolId || s.schoolName === schoolId);
        if (school) {
            const { password, passwordHash, passwordSalt, accounts, ...safeSchool } = school;
            await setDoc(doc(firestore, `schools/${school.schoolId || school.id || schoolId}`), {
                ...safeSchool, schoolId: school.schoolId || schoolId, cloudEnabled: true, updatedAt: new Date().toISOString()
            }, { merge: true });
            synced += 1;
        }
    } catch (error) {
        console.warn('Sync school skipped', error);
    }

    if (synced) {
        showToast?.(`تم مزامنة ${synced} سجلاً مع السحابة.`, 'success');
    }
    return synced;
}

window.megaSchoolSyncPending = cloudSyncPending;

/* ---- Exports -------------------------------------------------------------- */

const cloud = {
    CLOUD_STORES,
    get: cloudGet,
    set: cloudSet,
    update: cloudUpdate,
    delete: cloudDelete,
    collection: cloudCollection,
    getSchool: cloudGetSchool,
    getStore: cloudGetStore,
    getRecord: cloudGetRecord,
    setRecord: cloudSetRecord,
    updateRecord: cloudUpdateRecord,
    writeSchool: cloudWriteSchool,
    createInitialSchoolRecord,
    getProfile: cloudGetProfile,
    signIn: cloudSignIn,
    signOut: cloudSignOut,
    currentUser: cloudCurrentUser,
    onAuthStateChanged: cloudOnAuthStateChanged,
    currentClaims: cloudCurrentClaims,
    firestore: cloudFirestore,
    batchWrite: cloudBatchWrite,
    refreshSchoolCache: cloudRefreshSchoolCache,
    sessionClear,
    sessionGet,
    sessionSet
};

window.megaSchoolCloudData = cloud;
