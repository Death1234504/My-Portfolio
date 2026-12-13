const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { HttpsError, onCall } = require('firebase-functions/v2/https');
const { randomUUID } = require('node:crypto');

initializeApp();

const auth = getAuth();
const firestore = getFirestore();

function cleanString(value, maxLength) {
    return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function parentLoginEmail(schoolId, parentCode) {
    return `parent.${schoolId.toLowerCase()}.${parentCode.toLowerCase()}@magaschool.firebaseapp.com`;
}

function normalizePhone(value) {
    return cleanString(value, 40).replace(/\D/g, '');
}

function requireAllowedKeys(value, allowed, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new HttpsError('invalid-argument', `${label} غير صالحة`);
    }
    if (Object.keys(value).some(key => !allowed.includes(key))) {
        throw new HttpsError('invalid-argument', `${label} تحتوي على حقول غير مسموحة`);
    }
}

function boundedInteger(value, label, min, max) {
    if (!Number.isInteger(value) || value < min || value > max) {
        throw new HttpsError('invalid-argument', `${label} غير صالح`);
    }
    return value;
}

function boundedText(value, label, maxLength) {
    if (typeof value !== 'string' || value.length > maxLength) {
        throw new HttpsError('invalid-argument', `${label} غير صالح`);
    }
    return value.trim();
}

function buildInitialSchoolRecord(schoolId, schoolData) {
    requireAllowedKeys(schoolData, [
        'schoolName', 'schoolId', 'managerInfo', 'roleControl', 'logo', 'image',
        'schoolType', 'phone', 'email', 'location', 'building', 'stages',
        'setupComplete', 'setupStep', 'status', 'permissions', 'registeredAt', 'updatedAt'
    ], 'بيانات المدرسة');
    if (schoolData.schoolId && String(schoolData.schoolId).toUpperCase() !== schoolId) {
        throw new HttpsError('invalid-argument', 'معرّف المدرسة لا يطابق البيانات');
    }

    const schoolName = boundedText(schoolData.schoolName, 'اسم المدرسة', 120);
    if (!schoolName) throw new HttpsError('invalid-argument', 'اسم المدرسة مطلوب');

    const managerInfo = schoolData.managerInfo || {};
    requireAllowedKeys(managerInfo, ['name', 'createdAt'], 'بيانات المدير');
    const managerName = boundedText(managerInfo.name, 'اسم المدير', 120);
    if (!managerName) throw new HttpsError('invalid-argument', 'اسم المدير مطلوب');

    const location = schoolData.location || {};
    requireAllowedKeys(location, ['governorate', 'city', 'address', 'lat', 'lng'], 'الموقع');
    const coordinate = (value, min, max, label) => {
        if (value === null) return null;
        if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
            throw new HttpsError('invalid-argument', `${label} غير صالح`);
        }
        return value;
    };

    const building = schoolData.building || {};
    requireAllowedKeys(building, [
        'floors', 'classrooms', 'labs', 'playgrounds', 'library', 'computerLab',
        'medicalRoom', 'theater', 'otherFacilities'
    ], 'بيانات المبنى');
    const facilities = {};
    for (const field of ['library', 'computerLab', 'medicalRoom', 'theater']) {
        if (typeof building[field] !== 'boolean') {
            throw new HttpsError('invalid-argument', `قيمة ${field} غير صالحة`);
        }
        facilities[field] = building[field];
    }

    const stages = schoolData.stages;
    if (!Array.isArray(stages) || stages.length > 20
        || stages.some(stage => typeof stage !== 'string' || !stage.trim() || stage.length > 50)) {
        throw new HttpsError('invalid-argument', 'مراحل المدرسة غير صالحة');
    }

    const permissions = schoolData.permissions || {};
    requireAllowedKeys(permissions, ['view', 'edit', 'reports', 'sensitive'], 'الصلاحيات');
    if (['view', 'edit', 'reports', 'sensitive'].some(key => typeof permissions[key] !== 'boolean')) {
        throw new HttpsError('invalid-argument', 'الصلاحيات غير صالحة');
    }

    const logo = schoolData.logo ?? null;
    if (logo !== null && (typeof logo !== 'string' || logo.length > 500000
        || !/^(https?:\/\/|data:image\/(?:png|jpeg|webp);base64,)/i.test(logo))) {
        throw new HttpsError('invalid-argument', 'شعار المدرسة غير صالح');
    }
    const schoolType = boundedText(schoolData.schoolType, 'نوع المدرسة', 30);
    if (!['government', 'private', 'official', 'other'].includes(schoolType)) {
        throw new HttpsError('invalid-argument', 'نوع المدرسة غير صالح');
    }
    const email = boundedText(schoolData.email, 'البريد الإلكتروني', 254).toLowerCase();
    const phone = boundedText(schoolData.phone, 'رقم الهاتف', 40);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new HttpsError('invalid-argument', 'البريد الإلكتروني غير صالح');
    }
    if (schoolData.image !== null && schoolData.image !== undefined) {
        throw new HttpsError('invalid-argument', 'صورة المدرسة الأولية غير صالحة');
    }
    if (schoolData.roleControl !== 'full' || schoolData.setupComplete !== false
        || schoolData.setupStep !== 1 || schoolData.status !== 'incomplete') {
        throw new HttpsError('invalid-argument', 'حالة التهيئة الأولية غير صالحة');
    }

    const now = new Date().toISOString();
    return {
        schoolId,
        schoolName,
        managerInfo: { name: managerName, createdAt: now },
        roleControl: 'full',
        logo,
        image: null,
        schoolType,
        phone,
        email,
        location: {
            governorate: boundedText(location.governorate, 'المحافظة', 100),
            city: boundedText(location.city, 'المدينة', 100),
            address: boundedText(location.address, 'العنوان', 300),
            lat: coordinate(location.lat, -90, 90, 'خط العرض'),
            lng: coordinate(location.lng, -180, 180, 'خط الطول')
        },
        building: {
            floors: boundedInteger(building.floors, 'عدد الطوابق', 0, 1000),
            classrooms: boundedInteger(building.classrooms, 'عدد الفصول', 0, 10000),
            labs: boundedInteger(building.labs, 'عدد المختبرات', 0, 1000),
            playgrounds: boundedInteger(building.playgrounds, 'عدد الملاعب', 0, 1000),
            ...facilities,
            otherFacilities: boundedText(building.otherFacilities, 'المرافق الإضافية', 500)
        },
        stages: [...new Set(stages.map(stage => stage.trim()))],
        setupComplete: false,
        setupStep: 1,
        status: 'incomplete',
        permissions: {
            view: permissions.view,
            edit: permissions.edit,
            reports: permissions.reports,
            sensitive: permissions.sensitive
        },
        registeredAt: now,
        createdAt: now,
        updatedAt: now,
        cloudEnabled: true
    };
}

function parentPhoneIndexId(phone) {
    const crypto = require('node:crypto');
    return crypto.createHash('sha256').update(phone).digest('hex');
}

async function requireSchoolManager(request) {
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'سجّل الدخول أولاً');
    }
    const userSnapshot = await firestore.collection('users').doc(request.auth.uid).get();
    const user = userSnapshot.data();
    if (!userSnapshot.exists || user?.active !== true
        || !['system_manager', 'administrator'].includes(user.role)
        || !user.schoolId
        || request.auth.token.schoolId !== user.schoolId
        || request.auth.token.role !== user.role) {
        throw new HttpsError('permission-denied', 'لا تملك صلاحية إدارة حسابات المدرسة');
    }
    const schoolSnapshot = await firestore.collection('schools').doc(user.schoolId).get();
    if (!schoolSnapshot.exists || schoolSnapshot.data()?.schoolId !== user.schoolId) {
        throw new HttpsError('failed-precondition', 'سجل المدرسة غير موجود أو غير متوافق مع معرفها');
    }
    return user;
}

exports.createInitialSchoolRecord = onCall({
    region: 'us-central1',
    maxInstances: 5,
    enforceAppCheck: true
}, async request => {
    const schoolId = cleanString(request.data?.schoolId, 80).toUpperCase();
    const schoolData = request.data?.schoolData || {};
    if (!schoolId || !/^SCH-\d{4}-\d{5}$/i.test(schoolId)) {
        throw new HttpsError('invalid-argument', 'معرّف المدرسة غير صالح');
    }
    const schoolRecord = buildInitialSchoolRecord(schoolId, schoolData);
    const schoolRef = firestore.collection('schools').doc(schoolId);
    await firestore.runTransaction(async transaction => {
        const existing = await transaction.get(schoolRef);
        if (existing.exists) {
            throw new HttpsError('already-exists', 'معرّف المدرسة مستخدم بالفعل');
        }
        transaction.create(schoolRef, schoolRecord);
    });

    return { schoolId, ok: true };
});

exports.provisionSchoolUser = onCall({
    region: 'us-central1',
    maxInstances: 5,
    enforceAppCheck: true
}, async request => {
    const manager = await requireSchoolManager(request);
    const email = cleanString(request.data?.email, 254).toLowerCase();
    const displayName = cleanString(request.data?.displayName, 120);
    const role = request.data?.role;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new HttpsError('invalid-argument', 'أدخل بريدًا إلكترونيًا صالحًا');
    }
    if (!displayName) {
        throw new HttpsError('invalid-argument', 'أدخل اسم المستخدم');
    }
    if (!['teacher', 'parent'].includes(role)) {
        throw new HttpsError('invalid-argument', 'يمكن إنشاء حساب معلم أو ولي أمر فقط');
    }

    const requestedClassIds = request.data?.classIds === undefined ? [] : request.data.classIds;
    const requestedStudentIds = request.data?.studentIds === undefined ? [] : request.data.studentIds;
    if (!Array.isArray(requestedClassIds) || !Array.isArray(requestedStudentIds)
        || requestedClassIds.length > 200 || requestedStudentIds.length > 200
        || requestedClassIds.some(value => typeof value !== 'string' || !value.trim())
        || requestedStudentIds.some(value => !Number.isSafeInteger(value) || value <= 0)) {
        throw new HttpsError('invalid-argument', 'قائمة الفصول أو الطلاب غير صالحة');
    }
    let classIds = [...new Set(requestedClassIds.map(value => value.trim()))];
    const studentIds = [...new Set(requestedStudentIds)];
    if (role === 'teacher' && !classIds.length) {
        throw new HttpsError('invalid-argument', 'عيّن فصلًا واحدًا على الأقل للمعلم');
    }
    if (role === 'parent' && !studentIds.length) {
        throw new HttpsError('invalid-argument', 'اربط حساب ولي الأمر بطالب واحد على الأقل');
    }

    const schoolRef = firestore.collection('schools').doc(manager.schoolId);
    if (role === 'teacher') {
        const classSnapshots = await Promise.all(classIds.map(classId =>
            schoolRef.collection('classes').doc(classId).get()));
        const invalidClassIndex = classSnapshots.findIndex((snapshot, index) =>
            !snapshot.exists || snapshot.data()?.schoolId !== manager.schoolId
                || snapshot.data()?.classId !== classIds[index]);
        if (invalidClassIndex >= 0) {
            throw new HttpsError('invalid-argument', 'أحد الفصول المحددة غير موجود في مدرسة المدير');
        }
    }
    if (role === 'parent') {
        const studentSnapshots = await Promise.all(studentIds.map(studentId =>
            schoolRef.collection('students').doc(String(studentId)).get()));
        const invalidStudentIndex = studentSnapshots.findIndex((snapshot, index) =>
            !snapshot.exists || snapshot.data()?.schoolId !== manager.schoolId
                || Number(snapshot.data()?.studentId) !== studentIds[index]
                || typeof snapshot.data()?.classId !== 'string'
                || !snapshot.data().classId.trim());
        if (invalidStudentIndex >= 0) {
            throw new HttpsError('invalid-argument', 'أحد الطلاب المحددين غير موجود في مدرسة المدير');
        }
        classIds = [...new Set(studentSnapshots.map(snapshot => snapshot.data()?.classId)
            .filter(value => typeof value === 'string' && value.trim()))];
        if (!classIds.length) {
            throw new HttpsError('failed-precondition', 'يجب تعيين الطلاب إلى فصول قبل إنشاء حساب ولي الأمر');
        }
        const classSnapshots = await Promise.all(classIds.map(classId =>
            schoolRef.collection('classes').doc(classId).get()));
        if (classSnapshots.some((snapshot, index) =>
            !snapshot.exists || snapshot.data()?.schoolId !== manager.schoolId
                || snapshot.data()?.classId !== classIds[index])) {
            throw new HttpsError('failed-precondition', 'أحد فصول الطلاب غير موجود في مدرسة المدير');
        }
    }
    if (role === 'teacher' && studentIds.length) {
        throw new HttpsError('invalid-argument', 'لا يمكن ربط حساب المعلم بقائمة طلاب');
    }
    if (role === 'parent' && requestedClassIds.length) {
        throw new HttpsError('invalid-argument', 'تُستخرج فصول ولي الأمر تلقائيًا من الطلاب المرتبطين');
    }

    let createdUser;
    try {
        createdUser = await auth.createUser({ email, displayName, disabled: false });
        await auth.setCustomUserClaims(createdUser.uid, {
            schoolId: manager.schoolId,
            role
        });
        await firestore.collection('users').doc(createdUser.uid).create({
            uid: createdUser.uid,
            email,
            displayName,
            role,
            schoolId: manager.schoolId,
            active: true,
            classIds,
            studentIds: role === 'parent' ? studentIds : [],
            createdAt: FieldValue.serverTimestamp(),
            createdBy: request.auth.uid
        });
        const passwordSetupLink = await auth.generatePasswordResetLink(email, {
            url: 'https://magaschool.firebaseapp.com'
        });
        await firestore.collection('schools').doc(manager.schoolId)
            .collection('auditLogs').add({
                action: 'PROVISION_ACCOUNT',
                entity: email,
                role,
                createdBy: request.auth.uid,
                timestamp: new Date().toISOString()
            });
        return { uid: createdUser.uid, email, role, passwordSetupLink };
    } catch (error) {
        if (createdUser) {
            await Promise.allSettled([
                firestore.collection('users').doc(createdUser.uid).delete(),
                auth.deleteUser(createdUser.uid)
            ]);
        }
        if (error instanceof HttpsError) throw error;
        console.error('Unable to provision school account', error);
        throw new HttpsError('internal', 'تعذر إنشاء الحساب. راجع إعدادات Firebase ثم حاول مجددًا');
    }
});

exports.provisionParentLogin = onCall({
    region: 'us-central1',
    maxInstances: 5,
    enforceAppCheck: true
}, async request => {
    const manager = await requireSchoolManager(request);
    const parentCode = cleanString(request.data?.parentCode, 60).toUpperCase();
    const displayName = cleanString(request.data?.displayName, 120);
    const phone = normalizePhone(request.data?.phone);
    const studentId = request.data?.studentId;
    const password = typeof request.data?.password === 'string' ? request.data.password : '';

    if (!/^PAR-[A-Z0-9-]{3,48}$/.test(parentCode)
        || !displayName || phone.length < 7 || phone.length > 20
        || !Number.isSafeInteger(studentId) || studentId <= 0) {
        throw new HttpsError('invalid-argument', 'بيانات حساب ولي الأمر غير صالحة');
    }
    if (password && (password.length < 8 || !/[a-z]/i.test(password)
        || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password))) {
        throw new HttpsError('invalid-argument', 'كلمة المرور لا تستوفي متطلبات الأمان');
    }

    const schoolRef = firestore.collection('schools').doc(manager.schoolId);
    const studentSnapshot = await schoolRef.collection('students').doc(String(studentId)).get();
    const student = studentSnapshot.data();
    if (!studentSnapshot.exists || student?.schoolId !== manager.schoolId
        || Number(student.studentId) !== studentId
        || typeof student.classId !== 'string' || !student.classId.trim()) {
        throw new HttpsError('invalid-argument', 'الطالب غير موجود في مدرسة المدير أو غير مرتبط بفصل');
    }

    const phoneIndexRef = schoolRef.collection('parentPhoneIndex').doc(parentPhoneIndexId(phone));
    const phoneIndexSnapshot = await phoneIndexRef.get();
    let uid = phoneIndexSnapshot.data()?.uid || null;
    let actualParentCode = phoneIndexSnapshot.data()?.parentCode || parentCode;
    let email = parentLoginEmail(manager.schoolId, actualParentCode);
    let userRecord = null;
    let createdUser = false;
    let reservationId = null;

    if (phoneIndexSnapshot.exists && !uid) {
        throw new HttpsError('aborted', 'يتم إعداد حساب ولي الأمر حالياً. حاول مرة أخرى بعد قليل.');
    }
    if (uid) {
        try {
            userRecord = await auth.getUser(uid);
        } catch (error) {
            if (error.code !== 'auth/user-not-found') throw error;
            await firestore.runTransaction(async transaction => {
                const current = await transaction.get(phoneIndexRef);
                if (current.data()?.uid === uid) transaction.delete(phoneIndexRef);
            });
            uid = null;
        }
    }
    if (!uid) {
        try {
            userRecord = await auth.getUserByEmail(email);
        } catch (error) {
            if (error.code !== 'auth/user-not-found') throw error;
        }
        if (userRecord) uid = userRecord.uid;
    }

    if (!userRecord && !password) return { needsPassword: true, parentCode: actualParentCode };

    if (!uid) {
        reservationId = randomUUID();
        const reservation = await firestore.runTransaction(async transaction => {
            const current = await transaction.get(phoneIndexRef);
            if (current.exists) return current.data();
            transaction.create(phoneIndexRef, {
                reservationId,
                parentCode: actualParentCode,
                createdAt: FieldValue.serverTimestamp()
            });
            return null;
        });
        if (reservation) {
            if (!reservation.uid) {
                throw new HttpsError('aborted', 'يتم إعداد حساب ولي الأمر حالياً. حاول مرة أخرى بعد قليل.');
            }
            uid = reservation.uid;
            actualParentCode = reservation.parentCode;
            email = parentLoginEmail(manager.schoolId, actualParentCode);
            userRecord = await auth.getUser(uid);
            reservationId = null;
        } else {
            try {
                email = parentLoginEmail(manager.schoolId, actualParentCode);
                userRecord = await auth.createUser({ email, password, displayName, disabled: false });
                uid = userRecord.uid;
                createdUser = true;
            } catch (error) {
                await phoneIndexRef.delete();
                if (error.code === 'auth/email-already-exists') {
                    throw new HttpsError('already-exists', 'كود ولي الأمر مستخدم بالفعل. حدّث بيانات المدرسة ثم حاول مجدداً.');
                }
                throw error;
            }
        }
    }

    const userRef = firestore.collection('users').doc(uid);
    try {
        const profileSnapshot = await userRef.get();
        const profile = profileSnapshot.data() || {};
        if (profileSnapshot.exists && (profile.schoolId !== manager.schoolId
            || profile.role !== 'parent'
            || String(profile.parentCode || '').toUpperCase() !== actualParentCode
            || profile.active !== true)) {
            throw new HttpsError('permission-denied', 'حساب ولي الأمر مرتبط بمدرسة أو هوية مختلفة');
        }
        if (userRecord.disabled) {
            throw new HttpsError('failed-precondition', 'حساب ولي الأمر موقوف');
        }

        const studentIds = [...new Set([...(profile.studentIds || []), studentId])]
            .filter(value => Number.isSafeInteger(value) && value > 0);
        const linkedStudents = await Promise.all(studentIds.map(id =>
            schoolRef.collection('students').doc(String(id)).get()));
        if (linkedStudents.some(snapshot => !snapshot.exists
            || snapshot.data()?.schoolId !== manager.schoolId
            || Number(snapshot.data()?.studentId) <= 0
            || typeof snapshot.data()?.classId !== 'string'
            || !snapshot.data().classId.trim())) {
            throw new HttpsError('failed-precondition', 'تعذر التحقق من جميع الطلاب المرتبطين بولي الأمر');
        }
        const classIds = [...new Set(linkedStudents.map(snapshot => snapshot.data().classId))];

        await auth.setCustomUserClaims(uid, { schoolId: manager.schoolId, role: 'parent' });
        await userRef.set({
            uid,
            email,
            displayName: profile.displayName || displayName,
            phone,
            parentCode: actualParentCode,
            role: 'parent',
            schoolId: manager.schoolId,
            active: true,
            classIds,
            studentIds,
            createdAt: profile.createdAt || FieldValue.serverTimestamp(),
            createdBy: profile.createdBy || request.auth.uid,
            updatedAt: FieldValue.serverTimestamp()
        }, { merge: true });
        await phoneIndexRef.set({
            uid,
            parentCode: actualParentCode,
            updatedAt: FieldValue.serverTimestamp()
        });
        await schoolRef.collection('auditLogs').add({
            action: 'PROVISION_PARENT_LOGIN',
            entity: actualParentCode,
            studentId,
            createdBy: request.auth.uid,
            timestamp: new Date().toISOString()
        });
        return { uid, email, parentCode: actualParentCode, studentIds, created: createdUser };
    } catch (error) {
        if (createdUser) {
            await Promise.allSettled([
                userRef.delete(),
                auth.deleteUser(uid),
                phoneIndexRef.delete()
            ]);
        } else if (reservationId) {
            await phoneIndexRef.delete();
        }
        if (error instanceof HttpsError) throw error;
        console.error('Unable to provision parent login', error);
        throw new HttpsError('internal', 'تعذر تفعيل دخول ولي الأمر عبر Firebase');
    }
});

exports.createCentralNotification = onCall({
    region: 'us-central1',
    maxInstances: 5,
    enforceAppCheck: true
}, async request => {
    const manager = await requireSchoolManager(request);
    const type = request.data?.type;
    if (!['new_school', 'school_updated', 'setup_completed'].includes(type)) {
        throw new HttpsError('invalid-argument', 'نوع الإشعار غير مدعوم');
    }

    const schoolSnapshot = await firestore.collection('schools').doc(manager.schoolId).get();
    const school = schoolSnapshot.data();
    if (!schoolSnapshot.exists || school?.schoolId !== manager.schoolId) {
        throw new HttpsError('failed-precondition', 'سجل المدرسة غير موجود أو غير متوافق مع معرفها');
    }

    const messages = {
        new_school: `مدرسة جديدة: ${cleanString(school.schoolName, 160) || manager.schoolId}`,
        school_updated: `تم تحديث بيانات مدرسة ${cleanString(school.schoolName, 160) || manager.schoolId}`,
        setup_completed: `اكتمل إعداد مدرسة ${cleanString(school.schoolName, 160) || manager.schoolId}`
    };
    const notification = await firestore.collection('adminNotifications').add({
        message: messages[type],
        type,
        schoolId: manager.schoolId,
        schoolName: cleanString(school.schoolName, 160),
        read: false,
        timestamp: FieldValue.serverTimestamp(),
        createdBy: request.auth.uid
    });
    return { notificationId: notification.id };
});
