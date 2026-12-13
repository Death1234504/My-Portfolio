const fs = require('node:fs');
const path = require('node:path');
const { after, before, beforeEach, test } = require('node:test');
const {
    assertFails,
    assertSucceeds,
    initializeTestEnvironment
} = require('@firebase/rules-unit-testing');
const { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } = require('firebase/firestore');

const projectId = 'demo-megaschool';
let testEnv;

async function seedData() {
    await testEnv.withSecurityRulesDisabled(async context => {
        const firestore = context.firestore();
        await setDoc(doc(firestore, 'schools/SCHOOL-A'), { schoolId: 'SCHOOL-A' });
        await setDoc(doc(firestore, 'schools/SCHOOL-B'), { schoolId: 'SCHOOL-B' });
        await setDoc(doc(firestore, 'users/manager-a'), {
            schoolId: 'SCHOOL-A', role: 'system_manager', active: true, classIds: [], studentIds: []
        });
        await setDoc(doc(firestore, 'users/manager-b'), {
            schoolId: 'SCHOOL-B', role: 'system_manager', active: true, classIds: [], studentIds: []
        });
        await setDoc(doc(firestore, 'users/teacher-a'), {
            schoolId: 'SCHOOL-A', role: 'teacher', active: true,
            classIds: ['CLASS-A'], studentIds: []
        });
        await setDoc(doc(firestore, 'users/parent-a'), {
            schoolId: 'SCHOOL-A', role: 'parent', active: true,
            classIds: ['CLASS-A'], studentIds: [101]
        });
        await setDoc(doc(firestore, 'users/central-admin'), {
            uid: 'central-admin', role: 'central_admin', active: true, adminId: 'ADM-001'
        });
        await setDoc(doc(firestore, 'adminNotifications/NOTICE-1'), {
            message: 'School setup complete', type: 'school_updated', schoolId: 'SCHOOL-A', read: false
        });
        await setDoc(doc(firestore, 'schools/SCHOOL-A/classes/CLASS-A'), {
            schoolId: 'SCHOOL-A', classId: 'CLASS-A'
        });
        await setDoc(doc(firestore, 'schools/SCHOOL-B/classes/CLASS-B'), {
            schoolId: 'SCHOOL-B', classId: 'CLASS-B'
        });
        await setDoc(doc(firestore, 'schools/SCHOOL-A/students/101'), {
            schoolId: 'SCHOOL-A', studentId: 101, classId: 'CLASS-A'
        });
        await setDoc(doc(firestore, 'schools/SCHOOL-A/students/102'), {
            schoolId: 'SCHOOL-A', studentId: 102, classId: 'CLASS-A'
        });
        await setDoc(doc(firestore, 'schools/SCHOOL-B/students/201'), {
            schoolId: 'SCHOOL-B', studentId: 201, classId: 'CLASS-B'
        });
        await setDoc(doc(firestore, 'schools/SCHOOL-A/attendance/ATT-A'), {
            schoolId: 'SCHOOL-A', studentId: 101, classId: 'CLASS-A'
        });
        await setDoc(doc(firestore, 'schools/SCHOOL-B/attendance/ATT-B'), {
            schoolId: 'SCHOOL-B', studentId: 201, classId: 'CLASS-B'
        });
    });
}

function schoolDocument(context, schoolId, collectionName, documentId) {
    return doc(context.firestore(), `schools/${schoolId}/${collectionName}/${documentId}`);
}

before(async () => {
    testEnv = await initializeTestEnvironment({
        projectId,
        firestore: {
            rules: fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8')
        }
    });
});

beforeEach(async () => {
    await testEnv.clearFirestore();
    await seedData();
});

after(async () => {
    await testEnv?.cleanup();
});

test('manager can read and write own school but not another school', async () => {
    const manager = testEnv.authenticatedContext('manager-a', {
        schoolId: 'SCHOOL-A',
        role: 'system_manager'
    });
    await assertSucceeds(getDoc(doc(manager.firestore(), 'schools/SCHOOL-A')));
    await assertSucceeds(updateDoc(doc(manager.firestore(), 'schools/SCHOOL-A'), { updated: true }));
    await assertFails(updateDoc(doc(manager.firestore(), 'schools/SCHOOL-A'), { schoolId: 'SCHOOL-B' }));
    await assertFails(getDoc(doc(manager.firestore(), 'schools/SCHOOL-B')));
    await assertFails(updateDoc(doc(manager.firestore(), 'schools/SCHOOL-B'), { updated: true }));
});

test('teacher is limited to assigned class and cannot manage student records', async () => {
    const teacher = testEnv.authenticatedContext('teacher-a', {
        schoolId: 'SCHOOL-A',
        role: 'teacher'
    });
    await assertSucceeds(getDoc(schoolDocument(teacher, 'SCHOOL-A', 'students', '101')));
    await assertSucceeds(setDoc(schoolDocument(teacher, 'SCHOOL-A', 'attendance', 'NEW'), {
        schoolId: 'SCHOOL-A', studentId: 101, classId: 'CLASS-A'
    }));
    await assertFails(getDoc(schoolDocument(teacher, 'SCHOOL-A', 'students', '102')));
    await assertFails(updateDoc(schoolDocument(teacher, 'SCHOOL-A', 'students', '101'), { name: 'changed' }));
    await assertFails(getDoc(schoolDocument(teacher, 'SCHOOL-B', 'students', '201')));
    await assertFails(setDoc(schoolDocument(teacher, 'SCHOOL-A', 'attendance', 'WRONG-CLASS'), {
        schoolId: 'SCHOOL-A', studentId: 101, classId: 'CLASS-B'
    }));
    await assertFails(setDoc(schoolDocument(teacher, 'SCHOOL-A', 'attendance', 'WRONG-STUDENT'), {
        schoolId: 'SCHOOL-A', studentId: 201, classId: 'CLASS-A'
    }));
});

test('parent can read linked child records only and cannot write', async () => {
    const parent = testEnv.authenticatedContext('parent-a', {
        schoolId: 'SCHOOL-A',
        role: 'parent'
    });
    await assertSucceeds(getDoc(doc(parent.firestore(), 'users/parent-a')));
    await assertFails(getDoc(doc(parent.firestore(), 'users/teacher-a')));
    await assertSucceeds(getDoc(schoolDocument(parent, 'SCHOOL-A', 'students', '101')));
    await assertSucceeds(getDoc(schoolDocument(parent, 'SCHOOL-A', 'attendance', 'ATT-A')));
    await assertSucceeds(getDocs(query(
        collection(parent.firestore(), 'schools/SCHOOL-A/attendance'),
        where('studentId', 'in', [101])
    )));
    await assertFails(getDocs(collection(parent.firestore(), 'schools/SCHOOL-A/attendance')));
    await assertFails(getDoc(schoolDocument(parent, 'SCHOOL-A', 'parentProfiles', 'PAR-2026-00001')));
    await assertFails(getDoc(schoolDocument(parent, 'SCHOOL-A', 'parentPhoneIndex', 'private-index')));
    await assertFails(getDoc(schoolDocument(parent, 'SCHOOL-A', 'students', '102')));
    await assertFails(getDoc(schoolDocument(parent, 'SCHOOL-B', 'students', '201')));
    await assertFails(setDoc(schoolDocument(parent, 'SCHOOL-A', 'attendance', 'PARENT-WRITE'), {
        schoolId: 'SCHOOL-A', studentId: 101, classId: 'CLASS-A'
    }));
});

test('school identity in the Auth token must match the user profile', async () => {
    const mismatchedManager = testEnv.authenticatedContext('manager-a', {
        schoolId: 'SCHOOL-B',
        role: 'system_manager'
    });
    await assertFails(getDoc(doc(mismatchedManager.firestore(), 'schools/SCHOOL-A')));
    await assertFails(getDoc(doc(mismatchedManager.firestore(), 'schools/SCHOOL-B')));
});

test('central admin can inspect schools and acknowledge notifications without creating them', async () => {
    const admin = testEnv.authenticatedContext('central-admin', { role: 'central_admin' });
    await assertSucceeds(getDoc(doc(admin.firestore(), 'schools/SCHOOL-A')));
    await assertSucceeds(getDoc(doc(admin.firestore(), 'schools/SCHOOL-B')));
    await assertSucceeds(getDoc(schoolDocument(admin, 'SCHOOL-B', 'students', '201')));
    await assertSucceeds(updateDoc(doc(admin.firestore(), 'schools/SCHOOL-A'), {
        permissions: { view: true, edit: true, reports: true, sensitive: false }
    }));
    await assertFails(updateDoc(doc(admin.firestore(), 'schools/SCHOOL-A'), { schoolId: 'SCHOOL-B' }));
    await assertSucceeds(getDoc(doc(admin.firestore(), 'adminNotifications/NOTICE-1')));
    await assertSucceeds(updateDoc(doc(admin.firestore(), 'adminNotifications/NOTICE-1'), { read: true }));
    await assertFails(updateDoc(doc(admin.firestore(), 'adminNotifications/NOTICE-1'), { message: 'tampered' }));
    await assertFails(setDoc(doc(admin.firestore(), 'adminNotifications/CLIENT-NOTICE'), {
        message: 'not trusted', read: false
    }));
});

test('school manager cannot read central administration notifications', async () => {
    const manager = testEnv.authenticatedContext('manager-a', {
        schoolId: 'SCHOOL-A',
        role: 'system_manager'
    });
    await assertFails(getDoc(doc(manager.firestore(), 'adminNotifications/NOTICE-1')));
});

test('central admin profile alone is insufficient without the matching Auth claim', async () => {
    const adminWithoutClaim = testEnv.authenticatedContext('central-admin');
    await assertFails(getDoc(doc(adminWithoutClaim.firestore(), 'schools/SCHOOL-A')));
});
