        const DB_NAME = 'SchoolManagementDB';
        const DB_VERSION = 8;
        const PBKDF2_ITERATIONS = 310000;
        let db;
        let currentUser = null;
        let currentPage = 'dashboard';
        let attendanceData = {};
        let currentEditingClass = null;
        let currentLogoData = null;
        let logoChangeHandler = null;
        let setupDraft = null;
        let currentSetupStep = 1;
        let isCompletingSchoolSetup = false;
        let currentSchoolImage = null;
        let setupImageHandler = null;
        let currentAdminPage = 'overview';
        let currentProfileSchoolId = null;
        let currentProfileTab = 'basic';
        let adminFilters = { query: '', governorate: '', stage: '', status: '', type: '' };
        let parentCommunicationTemplate = null;

const ROLE_LABEL_KEYS = {
            central_admin: 'roles.centralAdmin',
            system_manager: 'roles.systemManager',
            teacher: 'roles.teacher',
            parent: 'roles.parent',
            administrator: 'roles.administrator'
        };
        function roleLabel(role) { return window.i18n.t(ROLE_LABEL_KEYS[role] || role); }

        const EXPORT_COLUMN_KEYS = {
            'اسم الطالب': 'studentName', 'Student ID': 'studentId', 'الفصل': 'className', 'التاريخ': 'date', 'الحالة': 'status',
            'الترم': 'term', 'عدد الطلاب': 'studentCount', 'نسبة الغياب %': 'absenceRate', 'الحد الأقصى': 'maximum',
            'نسبة الإشغال %': 'occupancyRate', 'الاسم': 'name', 'عدد الغياب': 'absenceCount', 'العملية': 'action', 'العنصر': 'entity',
            'الملاحظة': 'note', 'المادة': 'subject', 'نوع التقييم': 'assessmentType', 'الدرجة': 'grade', 'الدرجة النهائية': 'maxGrade',
            'المادة / الامتحان': 'subjectExam', 'الإنجاز': 'achievement', 'الوصف': 'description', 'المعلم': 'teacher', 'الهاتف': 'phone',
            'البريد الإلكتروني': 'email', 'الفصول': 'classes', 'المرحلة': 'stage', 'الصف': 'gradeLevel', 'اسم ولي الأمر': 'parentName',
            'رقم ولي الأمر': 'parentPhone'
        };
        function localizedExportHeader(value) {
            const key = EXPORT_COLUMN_KEYS[value];
            return key ? window.i18n.t(`exportColumns.${key}`) : value;
        }

        // Unified permission system
        const PERMISSIONS = {
            VIEW_STUDENTS: 'view_students',
            ADD_STUDENT: 'add_student',
            EDIT_STUDENT: 'edit_student',
            DELETE_STUDENT: 'delete_student',
            VIEW_CLASSES: 'view_classes',
            ADD_CLASS: 'add_class',
            EDIT_CLASS: 'edit_class',
            DELETE_CLASS: 'delete_class',
            MOVE_STUDENTS: 'move_students',
            VIEW_TEACHERS: 'view_teachers',
            ADD_TEACHER: 'add_teacher',
            EDIT_TEACHER: 'edit_teacher',
            DELETE_TEACHER: 'delete_teacher',
            VIEW_ATTENDANCE: 'view_attendance',
            MARK_ATTENDANCE: 'mark_attendance',
            VIEW_GRADES: 'view_grades',
            ADD_GRADE: 'add_grade',
            EDIT_GRADE: 'edit_grade',
            VIEW_TIMETABLE: 'view_timetable',
            EDIT_TIMETABLE: 'edit_timetable',
            VIEW_INCIDENTS: 'view_incidents',
            CREATE_INCIDENT: 'create_incident',
            MANAGE_INCIDENT: 'manage_incident',
            VIEW_REPORTS: 'view_reports',
            VIEW_NOTIFICATIONS: 'view_notifications',
            MANAGE_NOTIFICATIONS: 'manage_notifications',
            MANAGE_ACCOUNTS: 'manage_accounts',
            MANAGE_SETTINGS: 'manage_settings',
            VIEW_AUDIT_LOGS: 'view_audit_logs',
            MANAGE_RULES: 'manage_rules',
            MANAGE_TERMS: 'manage_terms',
            RESET_ATTENDANCE: 'reset_attendance',
            VIEW_SENSITIVE_DATA: 'view_sensitive_data'
        };

        const ROLE_PERMISSIONS = {
            central_admin: Object.values(PERMISSIONS),
            system_manager: Object.values(PERMISSIONS),
            administrator: Object.values(PERMISSIONS),
            teacher: [
                PERMISSIONS.VIEW_STUDENTS,
                PERMISSIONS.VIEW_CLASSES,
                PERMISSIONS.VIEW_ATTENDANCE,
                PERMISSIONS.MARK_ATTENDANCE,
                PERMISSIONS.VIEW_GRADES,
                PERMISSIONS.ADD_GRADE,
                PERMISSIONS.EDIT_GRADE,
                PERMISSIONS.VIEW_TIMETABLE,
                PERMISSIONS.VIEW_INCIDENTS,
                PERMISSIONS.CREATE_INCIDENT,
                PERMISSIONS.MANAGE_INCIDENT,
                PERMISSIONS.VIEW_NOTIFICATIONS
            ],
            parent: [
                PERMISSIONS.VIEW_STUDENTS,
                PERMISSIONS.VIEW_ATTENDANCE,
                PERMISSIONS.VIEW_GRADES,
                PERMISSIONS.VIEW_TIMETABLE,
                PERMISSIONS.VIEW_INCIDENTS,
                PERMISSIONS.VIEW_REPORTS,
                PERMISSIONS.VIEW_NOTIFICATIONS
            ]
        };

        function hasPermission(permission) {
            if (!currentUser) return false;
            if (currentUser.accountType === 'central_admin') return true;
            const perms = ROLE_PERMISSIONS[currentUser.accountType] || [];
            if (!perms.includes(permission)) return false;
            const feature = configuredFeatureForPermission(permission);
            return !feature || featureIsEnabled(feature);
        }

        function canAccess(pageName) {
            if (!currentUser) return false;
            if (currentUser.accountType === 'central_admin') return true;
            if (currentUser.accountType === 'teacher' && ['schoolInfo', 'notifications'].includes(pageName)) return false;
            if (!pageIsEnabled(pageName)) return false;
            const pagePerms = PAGE_PERMISSIONS[pageName];
            if (!pagePerms) return true;
            return pagePerms.some(p => hasPermission(p));
        }

        function canEdit(entity) {
            if (!currentUser) return false;
            if (['system_manager', 'administrator'].includes(currentUser.accountType)) return true;
            if (currentUser.accountType === 'teacher') {
                if (entity === 'student') return false;
                if (entity === 'class') return false;
                if (entity === 'teacher') return false;
                if (entity === 'timetable') return false;
                if (entity === 'grades') return hasPermission(PERMISSIONS.EDIT_GRADE);
                if (entity === 'attendance') return hasPermission(PERMISSIONS.MARK_ATTENDANCE);
                if (entity === 'incident') return hasPermission(PERMISSIONS.MANAGE_INCIDENT);
                return false;
            }
            return false;
        }

        function canView(entity) {
            if (!currentUser) return false;
            if (['system_manager', 'administrator', 'teacher'].includes(currentUser.accountType)) return true;
            if (currentUser.accountType === 'parent') {
                return ['student', 'attendance', 'grades', 'timetable', 'incident', 'reports', 'notifications'].includes(entity);
            }
            return false;
        }

        function canManage(entity) {
            if (!currentUser) return false;
            return ['system_manager', 'administrator'].includes(currentUser.accountType);
        }

        const PAGE_PERMISSIONS = {
            dashboard: [PERMISSIONS.VIEW_STUDENTS],
            schoolInfo: [PERMISSIONS.VIEW_CLASSES],
            students: [PERMISSIONS.VIEW_STUDENTS],
            classes: [PERMISSIONS.VIEW_CLASSES],
            stages: [PERMISSIONS.VIEW_CLASSES],
            teachers: [PERMISSIONS.VIEW_TEACHERS],
            absence: [PERMISSIONS.VIEW_ATTENDANCE],
            calendar: [PERMISSIONS.VIEW_ATTENDANCE],
            incidents: [PERMISSIONS.VIEW_INCIDENTS],
            reports: [PERMISSIONS.VIEW_REPORTS],
            grades: [PERMISSIONS.VIEW_GRADES],
            timetable: [PERMISSIONS.VIEW_TIMETABLE],
            achievements: [PERMISSIONS.VIEW_STUDENTS],
            communication: [PERMISSIONS.VIEW_STUDENTS],
            notifications: [PERMISSIONS.VIEW_NOTIFICATIONS],
            teacherProfile: [PERMISSIONS.VIEW_STUDENTS],
            permissions: [PERMISSIONS.MANAGE_SETTINGS],
            settings: [PERMISSIONS.MANAGE_SETTINGS]
        };

        /* School-configurable access.  The role matrix above remains the safe
           baseline; these settings are an additional, per-school restriction. */
        const ACCESS_CATALOG = [
            { page: 'students', label: 'طلابي وفصولي', features: [['view_students', 'مشاهدة الطلاب'], ['add_student', 'إضافة طالب'], ['edit_student', 'تعديل بيانات طالب'], ['delete_student', 'حذف طالب'], ['move_students', 'نقل طالب']] },
            { page: 'absence', label: 'الحضور', features: [['view_attendance', 'مشاهدة الحضور'], ['mark_attendance', 'تسجيل الحضور'], ['edit_attendance', 'تعديل الحضور'], ['reset_attendance', 'إعادة ضبط الحضور']] },
            { page: 'grades', label: 'الدرجات والتقييمات', features: [['view_grades', 'مشاهدة الدرجات'], ['add_grade', 'إضافة درجات'], ['edit_grade', 'تعديل درجات'], ['delete_grade', 'حذف درجات']] },
            { page: 'timetable', label: 'جدول الحصص', features: [['view_timetable', 'مشاهدة الجدول'], ['edit_timetable', 'تعديل الجدول']] },
            { page: 'incidents', label: 'المشكلات', features: [['view_incidents', 'مشاهدة المشكلات'], ['create_incident', 'إضافة مشكلة'], ['manage_incident', 'إدارة المشكلات']] },
            { page: 'achievements', label: 'الإنجازات', features: [['view_achievements', 'مشاهدة الإنجازات'], ['add_achievement', 'إضافة إنجاز'], ['edit_achievement', 'تعديل إنجاز'], ['delete_achievement', 'حذف إنجاز']] },
            { page: 'communication', label: 'المحادثات', features: [['view_communication', 'مشاهدة المحادثات'], ['send_message', 'إرسال رسالة']] }
        ];
        const FEATURE_TO_PERMISSION = {
            view_students: PERMISSIONS.VIEW_STUDENTS, add_student: PERMISSIONS.ADD_STUDENT, edit_student: PERMISSIONS.EDIT_STUDENT, delete_student: PERMISSIONS.DELETE_STUDENT, move_students: PERMISSIONS.MOVE_STUDENTS,
            view_attendance: PERMISSIONS.VIEW_ATTENDANCE, mark_attendance: PERMISSIONS.MARK_ATTENDANCE, edit_attendance: PERMISSIONS.MARK_ATTENDANCE, reset_attendance: PERMISSIONS.RESET_ATTENDANCE,
            view_grades: PERMISSIONS.VIEW_GRADES, add_grade: PERMISSIONS.ADD_GRADE, edit_grade: PERMISSIONS.EDIT_GRADE,
            view_timetable: PERMISSIONS.VIEW_TIMETABLE, edit_timetable: PERMISSIONS.EDIT_TIMETABLE,
            view_incidents: PERMISSIONS.VIEW_INCIDENTS, create_incident: PERMISSIONS.CREATE_INCIDENT, manage_incident: PERMISSIONS.MANAGE_INCIDENT,
            view_achievements: PERMISSIONS.VIEW_STUDENTS, view_communication: PERMISSIONS.VIEW_STUDENTS
        };
        const ACCESS_PAGE_ALIASES = { classes: 'students', search: 'students' };
        let permissionsDraft = null;

        function configuredAccess() {
            if (!currentUser || !['teacher', 'parent'].includes(currentUser.accountType)) return null;
            const root = currentUser.schoolPermissionSettings?.[currentUser.accountType];
            if (!root) return null;
            const base = root.default || {};
            const specific = currentUser.accountType === 'teacher' ? (root.overrides?.[String(currentUser.accountId)] || {}) : {};
            return { pages: { ...(base.pages || {}), ...(specific.pages || {}) }, features: { ...(base.features || {}), ...(specific.features || {}) } };
        }
        function pageIsEnabled(page) {
            const access = configuredAccess();
            const key = ACCESS_PAGE_ALIASES[page] || page;
            return !access || access.pages?.[key] !== false;
        }
        function featureIsEnabled(feature) {
            const access = configuredAccess();
            return !access || access.features?.[feature] !== false;
        }
        function configuredFeatureForPermission(permission) {
            return Object.keys(FEATURE_TO_PERMISSION).find(key => FEATURE_TO_PERMISSION[key] === permission);
        }
        async function applyConfiguredPermissionsUI() {
            if (!['teacher', 'parent'].includes(currentUser?.accountType)) return;
            document.querySelectorAll('.nav-item[data-page]').forEach(item => {
                const page = item.dataset.page;
                if (ACCESS_CATALOG.some(entry => entry.page === page || entry.page === ACCESS_PAGE_ALIASES[page]) && !pageIsEnabled(page)) item.style.display = 'none';
            });
            document.querySelectorAll('#dashboardMenuGrid .menu-card').forEach(card => {
                const match = (card.getAttribute('onclick') || '').match(/showPage\('([^']+)'\)/);
                if (match && !pageIsEnabled(match[1])) card.style.display = 'none';
            });
            const addStudent = document.getElementById('addStudentBtn');
            if (addStudent && !featureIsEnabled('add_student')) addStudent.style.display = 'none';
            const addAchievement = document.getElementById('addAchievementBtn');
            if (addAchievement && !featureIsEnabled('add_achievement')) addAchievement.style.display = 'none';
        }

        async function getTeacherRecord() {
            if (!currentUser || currentUser.accountType !== 'teacher') return null;
            if (currentUser.teacherRecord) return currentUser.teacherRecord;
            const teachers = await dbOperation('teachers', 'readonly', store => store.getAll()) || [];
            const teacher = teachers.find(t =>
                t.schoolName === currentUser.schoolName &&
                (Number(t.teacherId) === Number(currentUser.teacherId) ||
                    t.accountId === currentUser.accountId || t.name === currentUser.name || t.username === currentUser.username)
            );
            if (teacher) currentUser.teacherRecord = teacher;
            return teacher;
        }

        async function getTeacherSubjects() {
            const teacher = await getTeacherRecord();
            const raw = teacher?.subjects ?? teacher?.subject ?? '';
            const subjects = Array.isArray(raw) ? raw : String(raw).split(/[,،]/);
            return subjects.map(subject => String(subject).trim()).filter(Boolean);
        }

        async function getTeacherClassIds() {
            if (!currentUser || currentUser.accountType !== 'teacher') return [];
            if (Array.isArray(currentUser.teacherClassIds) && currentUser.teacherClassIds.length) return currentUser.teacherClassIds;
            const teacher = await getTeacherRecord();
            if (!teacher) return [];
            const classIds = teacherClassIds(teacher);
            currentUser.teacherClassIds = classIds;
            return classIds;
        }

        async function getTeacherClasses() {
            await refreshSchoolClasses();
            const classIds = await getTeacherClassIds();
            if (!classIds.length) return [];
            return schoolClassCache.filter(cls => classIds.includes(cls.classId));
        }

        async function getTeacherStudents() {
            await refreshSchoolClasses();
            const classIds = await getTeacherClassIds();
            if (!classIds.length) return [];
            const students = await getSchoolStudents();
            return students.filter(s => classIds.includes(recordClassId(s) || s.classId));
        }

        async function getSchoolAdminAccount() {
            if (!currentUser?.schoolName) return null;
            const adminAccounts = await dbOperation('accounts', 'readonly', store => store.index('type').getAll('administrator')) || [];
            const sysAccounts = await dbOperation('accounts', 'readonly', store => store.index('type').getAll('system_manager')) || [];
            const all = [...adminAccounts, ...sysAccounts];
            return all.find(acc => acc.schoolName === currentUser.schoolName) || null;
        }

        async function teacherCanAccessClass(classId) {
            if (currentUser?.accountType !== 'teacher') return true;
            if (!classId) return false;
            const classIds = await getTeacherClassIds();
            return classIds.includes(classId);
        }

        async function isStudentInTeacherScope(student) {
            if (!currentUser || currentUser.accountType !== 'teacher') return false;
            const classIds = await getTeacherClassIds();
            if (!classIds.length) return false;
            await refreshSchoolClasses();
            const recordId = recordClassId(student);
            if (recordId) return classIds.includes(recordId);
            const cls = classById(String(student.className || ''));
            return !!cls && classIds.includes(cls.classId);
        }

        async function filterByTeacherScope(records, classField = 'classId') {
            if (!currentUser || currentUser.accountType !== 'teacher') return records;
            const classIds = await getTeacherClassIds();
            if (!classIds.length) return [];
            await refreshSchoolClasses();
            return records.filter(record => classIds.includes(recordClassId(record) || record[classField]));
        }

        const SCHOOL_STATUS_LABELS = {
            active: 'نشطة',
            incomplete: 'غير مكتملة',
            suspended: 'موقوفة'
        };

        const STAGE_LABELS = new Proxy({
            get kg() { return window.i18n.t('education.stage.kg'); },
            get primary() { return window.i18n.t('education.stage.primary'); },
            get preparatory() { return window.i18n.t('education.stage.preparatory'); },
            get secondary() { return window.i18n.t('education.stage.secondary'); }
        }, {
            get(target, property, receiver) {
                const direct = Reflect.get(target, property, receiver);
                if (direct !== undefined) return direct;
                const normalized = window.MegaSchoolDataCompat?.normalizeStoredValue('stage', property);
                return normalized && normalized !== property ? Reflect.get(target, normalized, receiver) : undefined;
            }
        });

        const SCHOOL_TYPE_LABELS = {
            get government() { return window.i18n.t('school.type.government'); },
            get private() { return window.i18n.t('school.type.private'); },
            get official() { return window.i18n.t('school.type.official'); },
            get other() { return window.i18n.t('school.type.other'); }
        };

        const GOVERNORATES = [
            'القاهرة', 'الجيزة', 'الإسكندرية', 'القليوبية', 'الشرقية', 'الدقهلية', 'البحيرة',
            'المنوفية', 'الغربية', 'كفر الشيخ', 'دمياط', 'بورسعيد', 'الإسماعيلية', 'السويس',
            'شمال سيناء', 'جنوب سيناء', 'بني سويف', 'الفيوم', 'المنيا', 'أسيوط', 'سوهاج',
            'قنا', 'أسوان', 'الأقصر', 'البحر الأحمر', 'الوادي الجديد', 'مطروح'
        ];

        const STAGE_GRADE_LIMITS = { kg: 2, primary: 6, preparatory: 3, secondary: 3 };

        async function initDB() {
            return new Promise((resolve, reject) => {
                const request = indexedDB.open(DB_NAME, DB_VERSION);
                request.onerror = () => reject(request.error);
                request.onsuccess = () => {
                    db = request.result;
                    migrateAccounts()
                        .then(migrateSchoolIdentity)
                        .then(migrateStudentParentCodes)
                        .then(migrateClassReferences)
                        .then(seedCentralAdmin)
                        .then(() => resolve(db))
                        .catch(reject);
                };
                request.onupgradeneeded = (event) => {
                    const database = event.target.result;
                    if (!database.objectStoreNames.contains('accounts')) {
                        const accountStore = database.createObjectStore('accounts', { keyPath: 'id' });
                        accountStore.createIndex('schoolName', 'schoolName', { unique: false });
                        accountStore.createIndex('username', 'username', { unique: false });
                        accountStore.createIndex('type', 'type', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('centralAdmins')) {
                        const centralStore = database.createObjectStore('centralAdmins', { keyPath: 'id' });
                        centralStore.createIndex('username', 'username', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('adminNotifications')) {
                        const adminNotifStore = database.createObjectStore('adminNotifications', { keyPath: 'id', autoIncrement: true });
                        adminNotifStore.createIndex('timestamp', 'timestamp', { unique: false });
                        adminNotifStore.createIndex('read', 'read', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('schools')) {
                        const schoolStore = database.createObjectStore('schools', { keyPath: 'schoolName' });
                        schoolStore.createIndex('schoolId', 'schoolId', { unique: false });
                        schoolStore.createIndex('status', 'status', { unique: false });
                    } else {
                        const schoolStore = event.target.transaction.objectStore('schools');
                        if (!schoolStore.indexNames.contains('schoolId')) schoolStore.createIndex('schoolId', 'schoolId', { unique: false });
                        if (!schoolStore.indexNames.contains('status')) schoolStore.createIndex('status', 'status', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('classes')) {
                        const classStore = database.createObjectStore('classes', { keyPath: 'classId' });
                        classStore.createIndex('schoolName', 'schoolName', { unique: false });
                    } else if (event.oldVersion < 6) {
                        // A class is identified by classId (stage + grade + name), never by its name alone.
                        const legacyStore = event.target.transaction.objectStore('classes');
                        const legacyClasses = [];
                        legacyStore.getAll().onsuccess = (legacyEvent) => {
                            legacyClasses.push(...(legacyEvent.target.result || []));
                            database.deleteObjectStore('classes');
                            const classStore = database.createObjectStore('classes', { keyPath: 'classId' });
                            classStore.createIndex('schoolName', 'schoolName', { unique: false });
                            const usedBySchool = new Map();
                            const legacyMap = [];
                            for (const record of legacyClasses) {
                                const school = record.schoolName || '';
                                if (!usedBySchool.has(school)) usedBySchool.set(school, new Set());
                                const used = usedBySchool.get(school);
                                const classId = buildClassId(record, used);
                                classStore.put({ ...record, classId });
                                legacyMap.push({
                                    schoolName: school,
                                    className: record.className || '',
                                    stage: record.stage || null,
                                    grade: record.grade ?? null,
                                    classId
                                });
                            }
                            window.__legacyClassMap = legacyMap;
                        };
                    }
                    if (!database.objectStoreNames.contains('students')) {
                        const studentStore = database.createObjectStore('students', { keyPath: 'studentId', autoIncrement: true });
                        studentStore.createIndex('schoolName', 'schoolName', { unique: false });
                        studentStore.createIndex('className', 'className', { unique: false });
                        studentStore.createIndex('studentCode', 'studentCode', { unique: false });
                    } else {
                        const studentStore = event.target.transaction.objectStore('students');
                        if (!studentStore.indexNames.contains('studentCode')) studentStore.createIndex('studentCode', 'studentCode', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('parentProfiles')) {
                        const parentProfileStore = database.createObjectStore('parentProfiles', { keyPath: 'parentCode' });
                        parentProfileStore.createIndex('schoolId', 'schoolId', { unique: false });
                        parentProfileStore.createIndex('schoolName', 'schoolName', { unique: false });
                        parentProfileStore.createIndex('accountId', 'accountId', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('attendance')) {
                        const attendanceStore = database.createObjectStore('attendance', { keyPath: 'recordId', autoIncrement: true });
                        attendanceStore.createIndex('schoolName', 'schoolName', { unique: false });
                        attendanceStore.createIndex('studentId', 'studentId', { unique: false });
                        attendanceStore.createIndex('date', 'date', { unique: false });
                    } else {
                        const attendanceStore = event.target.transaction.objectStore('attendance');
                        if (!attendanceStore.indexNames.contains('schoolName')) attendanceStore.createIndex('schoolName', 'schoolName', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('archivedTerms')) {
                        const archivedStore = database.createObjectStore('archivedTerms', { keyPath: 'id', autoIncrement: true });
                        archivedStore.createIndex('schoolName', 'schoolName', { unique: false });
                        archivedStore.createIndex('termId', 'termId', { unique: false });
                    } else {
                        const archivedStore = event.target.transaction.objectStore('archivedTerms');
                        if (!archivedStore.indexNames.contains('termId')) archivedStore.createIndex('termId', 'termId', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('incidents')) {
                        const incidentStore = database.createObjectStore('incidents', { keyPath: 'id', autoIncrement: true });
                        incidentStore.createIndex('schoolName', 'schoolName', { unique: false });
                        incidentStore.createIndex('status', 'status', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('auditLogs')) {
                        const auditStore = database.createObjectStore('auditLogs', { keyPath: 'id', autoIncrement: true });
                        auditStore.createIndex('schoolName', 'schoolName', { unique: false });
                        auditStore.createIndex('timestamp', 'timestamp', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('rules')) {
                        const rulesStore = database.createObjectStore('rules', { keyPath: 'id', autoIncrement: true });
                        rulesStore.createIndex('schoolName', 'schoolName', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('teachers')) {
                        const teacherStore = database.createObjectStore('teachers', { keyPath: 'teacherId', autoIncrement: true });
                        teacherStore.createIndex('schoolName', 'schoolName', { unique: false });
                        teacherStore.createIndex('subject', 'subject', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('subjects')) {
                        const subjectStore = database.createObjectStore('subjects', { keyPath: 'id', autoIncrement: true });
                        subjectStore.createIndex('schoolName', 'schoolName', { unique: false });
                        subjectStore.createIndex('className', 'className', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('parents')) {
                        const parentStore = database.createObjectStore('parents', { keyPath: 'id', autoIncrement: true });
                        parentStore.createIndex('schoolName', 'schoolName', { unique: false });
                        parentStore.createIndex('studentId', 'studentId', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('grades')) {
                        const gradeStore = database.createObjectStore('grades', { keyPath: 'id', autoIncrement: true });
                        gradeStore.createIndex('schoolName', 'schoolName', { unique: false });
                        gradeStore.createIndex('studentId', 'studentId', { unique: false });
                        gradeStore.createIndex('subject', 'subject', { unique: false });
                        gradeStore.createIndex('semester', 'semester', { unique: false });
                        gradeStore.createIndex('termId', 'termId', { unique: false });
                    } else {
                        const gradeStore = event.target.transaction.objectStore('grades');
                        if (!gradeStore.indexNames.contains('termId')) gradeStore.createIndex('termId', 'termId', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('timetable')) {
                        const timetableStore = database.createObjectStore('timetable', { keyPath: 'id', autoIncrement: true });
                        timetableStore.createIndex('schoolName', 'schoolName', { unique: false });
                        timetableStore.createIndex('className', 'className', { unique: false });
                        timetableStore.createIndex('dayOfWeek', 'dayOfWeek', { unique: false });
                        timetableStore.createIndex('period', 'period', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('activities')) {
                        const activityStore = database.createObjectStore('activities', { keyPath: 'id', autoIncrement: true });
                        activityStore.createIndex('schoolName', 'schoolName', { unique: false });
                        activityStore.createIndex('timestamp', 'timestamp', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('notifications')) {
                        const notifStore = database.createObjectStore('notifications', { keyPath: 'id', autoIncrement: true });
                        notifStore.createIndex('schoolName', 'schoolName', { unique: false });
                        notifStore.createIndex('studentId', 'studentId', { unique: false });
                        notifStore.createIndex('status', 'status', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('messages')) {
                        const msgStore = database.createObjectStore('messages', { keyPath: 'id', autoIncrement: true });
                        msgStore.createIndex('schoolName', 'schoolName', { unique: false });
                        msgStore.createIndex('className', 'className', { unique: false });
                        msgStore.createIndex('recipientType', 'recipientType', { unique: false });
                        msgStore.createIndex('recipientId', 'recipientId', { unique: false });
                        msgStore.createIndex('senderId', 'senderId', { unique: false });
                        msgStore.createIndex('timestamp', 'timestamp', { unique: false });
                        msgStore.createIndex('isPrivate', 'isPrivate', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('achievements')) {
                        const achStore = database.createObjectStore('achievements', { keyPath: 'id', autoIncrement: true });
                        achStore.createIndex('schoolName', 'schoolName', { unique: false });
                        achStore.createIndex('studentId', 'studentId', { unique: false });
                        achStore.createIndex('timestamp', 'timestamp', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('exams')) {
                        const examStore = database.createObjectStore('exams', { keyPath: 'id', autoIncrement: true });
                        examStore.createIndex('schoolName', 'schoolName', { unique: false });
                        examStore.createIndex('studentId', 'studentId', { unique: false });
                        examStore.createIndex('className', 'className', { unique: false });
                        examStore.createIndex('examType', 'examType', { unique: false });
                        examStore.createIndex('termId', 'termId', { unique: false });
                    }
                    if (!database.objectStoreNames.contains('examAttempts')) {
                        const attemptStore = database.createObjectStore('examAttempts', { keyPath: 'id', autoIncrement: true });
                        attemptStore.createIndex('schoolName', 'schoolName', { unique: false });
                        attemptStore.createIndex('examId', 'examId', { unique: false });
                        attemptStore.createIndex('studentId', 'studentId', { unique: false });
                        attemptStore.createIndex('parentAccountId', 'parentAccountId', { unique: false });
                        attemptStore.createIndex('status', 'status', { unique: false });
                    }
                };
            });
        }

        function legacyHashPassword(password, schoolName) {
            const str = password + schoolName + 'school';
            let hash = 0;
            for (let i = 0; i < str.length; i++) {
                const char = str.charCodeAt(i);
                hash = ((hash << 5) - hash) + char;
                hash = hash & hash;
            }
            return 'h' + Math.abs(hash).toString(36);
        }

        function bytesToHex(bytes) {
            return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
        }

        function constantTimeEqual(left, right) {
            if (typeof left !== 'string' || typeof right !== 'string' || left.length !== right.length) return false;
            let diff = 0;
            for (let i = 0; i < left.length; i++) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
            return diff === 0;
        }

        async function derivePBKDF2Hash(password, saltHex, iterations) {
            const salt = new Uint8Array(saltHex.match(/.{2}/g).map(byte => parseInt(byte, 16)));
            const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
            const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256);
            return bytesToHex(new Uint8Array(bits));
        }

        async function hashPasswordPBKDF2(password) {
            const salt = crypto.getRandomValues(new Uint8Array(16));
            const passwordSalt = bytesToHex(salt);
            const passwordIterations = PBKDF2_ITERATIONS;
            return {
                algorithm: 'pbkdf2-sha256',
                passwordSalt,
                passwordIterations,
                passwordHash: await derivePBKDF2Hash(password, passwordSalt, passwordIterations)
            };
        }

        function isStrongPassword(password) {
            return typeof password === 'string'
                && password.length >= 8
                && /\p{L}/u.test(password)
                && /\p{N}/u.test(password)
                && /[^\p{L}\p{N}\s]/u.test(password);
        }

        async function verifyPasswordPBKDF2(password, account) {
            try {
                let salt = account.passwordSalt;
                let iterations = account.passwordIterations;
                let expectedHash = account.passwordHash;
                // Compatibility only: accounts using the previous packed PBKDF2 value upgrade at login.
                if ((!salt || !iterations) && typeof expectedHash === 'string' && expectedHash.startsWith('pbkdf2:')) {
                    const parts = expectedHash.split(':');
                    if (parts.length !== 4) return false;
                    [, iterations, salt, expectedHash] = parts;
                }
                iterations = Number(iterations);
                if (!salt || !Number.isInteger(iterations) || iterations < 100000 || !/^[a-f0-9]{32,}$/i.test(salt)) return false;
                return constantTimeEqual(await derivePBKDF2Hash(password, salt, iterations), expectedHash);
            } catch {
                return false;
            }
        }

        async function verifyPassword(password, account) {
            if (!account || !account.passwordHash) return false;
            if (account.passwordSalt || account.algorithm === 'pbkdf2-sha256' || account.passwordHash.startsWith('pbkdf2:')) {
                return await verifyPasswordPBKDF2(password, account);
            }
            if (account.passwordHash.startsWith('sha256:')) {
                const payload = new TextEncoder().encode(`${password}${account.schoolName || ''}school`);
                const digest = await crypto.subtle.digest('SHA-256', payload);
                return constantTimeEqual(account.passwordHash, `sha256:${bytesToHex(new Uint8Array(digest))}`);
            }
            // Legacy hashes have no salt/stretching and are accepted once solely to migrate them.
            return constantTimeEqual(account.passwordHash, legacyHashPassword(password, account.schoolName || ''));
        }

        function handleLogoUpload(input) {
            const file = input.files[0];
            if (!file) return;
            
            const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
            if (!validTypes.includes(file.type)) {
                showToast('يرجى اختيار صورة PNG أو JPG', 'error');
                return;
            }
            
            if (file.size > 2 * 1024 * 1024) {
                showToast('حجم الصورة يجب أن يكون أقل من 2MB', 'error');
                return;
            }
            
            document.getElementById('loginLogoUrl').value = '';
            
            const reader = new FileReader();
            reader.onload = function(e) {
                currentLogoData = e.target.result;
                const preview = document.getElementById('logoPreview');
                setImagePreview(preview, currentLogoData, 'شعار المدرسة');
                preview.querySelector('span')?.remove();
                preview.querySelector('small')?.remove();
            };
            reader.readAsDataURL(file);
        }

        function showLoginLogoSource(source) {
            const fileSource = document.getElementById('loginFileSource');
            const urlSource = document.getElementById('loginUrlSource');
            const fileTab = document.getElementById('loginFileTab');
            const urlTab = document.getElementById('loginUrlTab');
            
            if (source === 'file') {
                fileSource.style.display = 'block';
                urlSource.style.display = 'none';
                fileTab.classList.add('btn-primary');
                fileTab.classList.remove('btn-secondary');
                urlTab.classList.add('btn-secondary');
                urlTab.classList.remove('btn-primary');
            } else {
                fileSource.style.display = 'none';
                urlSource.style.display = 'block';
                urlTab.classList.add('btn-primary');
                urlTab.classList.remove('btn-secondary');
                fileTab.classList.add('btn-secondary');
                fileTab.classList.remove('btn-primary');
            }
        }

        function handleLoginLogoUrl(url) {
            if (!url) return;
            currentLogoData = url;
            const preview = document.getElementById('logoPreview');
            setImagePreview(preview, url, 'شعار من رابط');
            preview.querySelector('span')?.remove();
            preview.querySelector('small')?.remove();
        }

        function resizeImage(base64, maxWidth, maxHeight) {
            return new Promise((resolve) => {
                const img = new Image();
                img.onload = function() {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;
                    
                    if (width > height) {
                        if (width > maxWidth) {
                            height *= maxWidth / width;
                            width = maxWidth;
                        }
                    } else {
                        if (height > maxHeight) {
                            width *= maxHeight / height;
                            height = maxHeight;
                        }
                    }
                    
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);
                    resolve(canvas.toDataURL('image/png', 0.8));
                };
                img.onerror = () => resolve(base64);
                img.src = base64;
            });
        }

        function getWeekNumber(date) {
            const d = new Date(date);
            d.setHours(0, 0, 0, 0);
            d.setDate(d.getDate() + 4 - (d.getDay() || 7));
            const yearStart = new Date(d.getFullYear(), 0, 1);
            return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
        }

        function getWeekday(date) {
            const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
            return days[new Date(date).getDay()];
        }



        function runWriteTransaction(storeNames, work) {
            return new Promise((resolve, reject) => {
                if (!db) return reject(new Error('قاعدة البيانات غير جاهزة'));
                const transaction = db.transaction(storeNames, 'readwrite');
                const stores = Object.fromEntries(storeNames.map(name => [name, transaction.objectStore(name)]));
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error || new Error('فشلت معاملة قاعدة البيانات'));
                transaction.onabort = () => reject(transaction.error || new Error('أُلغيت معاملة قاعدة البيانات'));
                try { work(stores, transaction); } catch (error) { transaction.abort(); reject(error); }
            });
        }

        async function migrateAccounts() {
            const schools = await dbOperation('schools', 'readonly', store => store.getAll()) || [];
            const accounts = await dbOperation('accounts', 'readonly', store => store.getAll()) || [];
            const existingKeys = new Set(accounts.map(account => `${account.schoolName}::${account.username.toLowerCase()}::${account.type}`));

            for (const school of schools) {
                const legacyAccounts = Array.isArray(school.accounts) ? school.accounts : [];
                const sourceAccounts = legacyAccounts.length ? legacyAccounts : (school.password ? [{
                    name: school.managerInfo?.name || 'المدير',
                    username: 'admin',
                    type: 'system_manager',
                    passwordHash: school.password
                }] : []);
                for (const account of sourceAccounts) {
                    const type = account.type === 'manager' ? 'system_manager' : account.type;
                    const username = (account.username || (type === 'system_manager' ? 'admin' : type)).trim();
                    const passwordHash = account.passwordHash || (typeof account.password === 'string' && account.password.startsWith('h') ? account.password : null);
                    if (!passwordHash || !['system_manager', 'administrator', 'teacher'].includes(type)) continue;
                    const key = `${school.schoolName}::${username.toLowerCase()}::${type}`;
                    if (existingKeys.has(key)) continue;
                    await dbOperation('accounts', 'readwrite', store => store.add({
                        id: account.id || (crypto.randomUUID ? crypto.randomUUID() : `account-${Date.now()}-${Math.random()}`),
                        schoolName: school.schoolName,
                        name: account.name || username,
                        username,
                        type,
                        passwordHash,
                        algorithm: account.algorithm || (passwordHash.startsWith('pbkdf2:') ? 'pbkdf2-packed' : 'legacy'),
                        active: account.active !== false,
                        createdAt: account.createdAt || new Date().toISOString()
                    }));
                    existingKeys.add(key);
                }
                if (school.password || school.accounts) {
                    delete school.password;
                    delete school.accounts;
                    await dbOperation('schools', 'readwrite', store => store.put(school));
                }
            }
        }

        function buildSchoolId(sequence) {
            return `SCH-${new Date().getFullYear()}-${String(sequence).padStart(5, '0')}`;
        }

        async function nextSchoolId() {
            const schools = await dbOperation('schools', 'readonly', store => store.getAll()) || [];
            const used = schools
                .map(school => Number(String(school.schoolId || '').split('-').pop()))
                .filter(value => Number.isInteger(value) && value > 0);
            return buildSchoolId((used.length ? Math.max(...used) : 0) + 1);
        }

        function buildStudentCode(sequence) {
            return `STU-${new Date().getFullYear()}-${String(sequence).padStart(5, '0')}`;
        }

        function buildParentCode(sequence) {
            return `PAR-${new Date().getFullYear()}-${String(sequence).padStart(5, '0')}`;
        }

        function codeSequence(value) {
            const tail = String(value || '').split('-').pop();
            const parsed = Number(tail);
            return Number.isInteger(parsed) && parsed > 0 ? parsed : 0;
        }

        async function nextStudentCode() {
            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            const used = students.map(student => codeSequence(student.studentCode)).filter(Boolean);
            return buildStudentCode((used.length ? Math.max(...used) : 0) + 1);
        }

        async function nextParentCode() {
            const profiles = await dbOperation('parentProfiles', 'readonly', store => store.getAll()) || [];
            const used = profiles.map(profile => codeSequence(profile.parentCode)).filter(Boolean);
            return buildParentCode((used.length ? Math.max(...used) : 0) + 1);
        }

        async function migrateStudentParentCodes() {
            const migrationKey = `studentParentCodes:${DB_NAME}`;
            if (localStorage.getItem(migrationKey) === 'done') return;
            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            let studentSequence = 0;
            for (const student of students) {
                if (!student.studentCode) {
                    studentSequence += 1;
                    student.studentCode = buildStudentCode(studentSequence);
                } else {
                    studentSequence = Math.max(studentSequence, codeSequence(student.studentCode));
                }
                if (!student.registeredAt) student.registeredAt = new Date().toISOString();
                await dbOperation('students', 'readwrite', store => store.put(student));
            }

            const accounts = await dbOperation('accounts', 'readonly', store => store.getAll()) || [];
            const parentProfiles = await dbOperation('parentProfiles', 'readonly', store => store.getAll()) || [];
            let parentSequence = parentProfiles.map(profile => codeSequence(profile.parentCode)).reduce((max, value) => Math.max(max, value), 0);

            for (const account of accounts.filter(item => item.type === 'parent')) {
                if (account.parentCode) {
                    parentSequence = Math.max(parentSequence, codeSequence(account.parentCode));
                    continue;
                }
                parentSequence += 1;
                account.parentCode = buildParentCode(parentSequence);
                const children = Array.isArray(account.studentIds) ? account.studentIds : (account.studentId ? [account.studentId] : []);
                await dbOperation('parentProfiles', 'readwrite', store => store.put({
                    parentCode: account.parentCode,
                    name: account.name || account.username,
                    phone: account.phone || '',
                    accountId: account.id,
                    schoolName: account.schoolName || null,
                    schoolId: account.schoolId || null,
                    children: children.map(Number),
                    createdAt: account.createdAt || new Date().toISOString()
                }));
                await dbOperation('accounts', 'readwrite', store => store.put(account));
            }

            localStorage.setItem(migrationKey, 'done');
        }

        async function migrateSchoolIdentity() {
            const migrationKey = `schoolIdentity:${DB_NAME}:${DB_VERSION}`;
            if (localStorage.getItem(migrationKey) === 'done') return;
            const schools = await dbOperation('schools', 'readonly', store => store.getAll()) || [];
            const accounts = await dbOperation('accounts', 'readonly', store => store.getAll()) || [];
            const [students, classes, teachers, attendance, incidents, subjects, grades, timetable, parents, notifications, auditLogs, activities, rules, archivedTerms, parentProfiles] = await Promise.all([
                dbOperation('students', 'readonly', store => store.getAll()),
                dbOperation('classes', 'readonly', store => store.getAll()),
                dbOperation('teachers', 'readonly', store => store.getAll()),
                dbOperation('attendance', 'readonly', store => store.getAll()),
                dbOperation('incidents', 'readonly', store => store.getAll()),
                dbOperation('subjects', 'readonly', store => store.getAll()),
                dbOperation('grades', 'readonly', store => store.getAll()),
                dbOperation('timetable', 'readonly', store => store.getAll()),
                dbOperation('parents', 'readonly', store => store.getAll()),
                dbOperation('notifications', 'readonly', store => store.getAll()),
                dbOperation('auditLogs', 'readonly', store => store.getAll()),
                dbOperation('activities', 'readonly', store => store.getAll()),
                dbOperation('rules', 'readonly', store => store.getAll()),
                dbOperation('archivedTerms', 'readonly', store => store.getAll()),
                dbOperation('parentProfiles', 'readonly', store => store.getAll())
            ]);
            const idByName = new Map();
            let sequence = 0;

            for (const school of schools) {
                if (!school.schoolId) {
                    sequence += 1;
                    school.schoolId = buildSchoolId(sequence);
                }
                sequence = Math.max(sequence, Number(String(school.schoolId).split('-').pop()) || 0);
                if (!school.status) school.status = 'incomplete';
                if (school.setupComplete === undefined) school.setupComplete = false;
                if (!school.permissions) {
                    school.permissions = { view: true, edit: false, reports: true, sensitive: false };
                }
                if (!school.registeredAt) school.registeredAt = new Date().toISOString();
                school.updatedAt = school.updatedAt || school.registeredAt;
                idByName.set(school.schoolName, school.schoolId);
                await dbOperation('schools', 'readwrite', store => store.put(school));
            }

            const sync = async (storeName, records) => {
                const pending = (records || []).filter(record => record.schoolName && !record.schoolId);
                for (const record of pending) {
                    record.schoolId = idByName.get(record.schoolName) || null;
                    await dbOperation(storeName, 'readwrite', store => store.put(record));
                }
            };

            await sync('classes', classes);
            await sync('students', students);
            await sync('teachers', teachers);
            await sync('attendance', attendance);
            await sync('incidents', incidents);
            await sync('subjects', subjects);
            await sync('grades', grades);
            await sync('timetable', timetable);
            await sync('parents', parents);
            await sync('notifications', notifications);
            await sync('auditLogs', auditLogs);
            await sync('activities', activities);
            await sync('rules', rules);
            await sync('archivedTerms', archivedTerms);
            await sync('parentProfiles', parentProfiles);

            for (const account of accounts || []) {
                if (account.schoolName && !account.schoolId) {
                    account.schoolId = idByName.get(account.schoolName) || null;
                    await dbOperation('accounts', 'readwrite', store => store.put(account));
                }
            }

            localStorage.setItem(migrationKey, 'done');
        }

        async function seedCentralAdmin() {
            let admins = await dbOperation('centralAdmins', 'readonly', store => store.getAll()) || [];
            const insecureDefault = admins.find(admin =>
                admin.id === 'central-admin-default' && String(admin.username || '').toLowerCase() === 'admin');
            if (insecureDefault) {
                await dbOperation('centralAdmins', 'readwrite', store => store.delete(insecureDefault.id));
                admins = admins.filter(admin => admin !== insecureDefault);
            }
            if (admins.length) {
                let changed = false;
                admins.forEach((admin, index) => {
                    if (!admin.adminId) {
                        admin.adminId = `ADM-${new Date().getFullYear()}-${String(index + 1).padStart(5, '0')}`;
                        changed = true;
                    }
                });
                if (changed) {
                    for (const admin of admins) {
                        await dbOperation('centralAdmins', 'readwrite', store => store.put(admin));
                    }
                }
                return;
            }
        }

        async function notifyCentralAdmin(message, type = 'info', schoolName = null) {
            if (!db) return;
            await dbOperation('adminNotifications', 'readwrite', store => store.add({
                message,
                type,
                schoolName,
                read: false,
                timestamp: new Date().toISOString()
            }));
            const firebase = window.megaSchoolFirebase;
            if (currentUser?.schoolId && firebase?.auth?.currentUser && firebase.appCheck) {
                try {
                    await window.megaSchoolCloud.notifyCentralAdmins(type, currentUser.schoolId);
                } catch (error) {
                    console.error('Unable to publish central notification to Firebase', error);
                    showToast('تم حفظ الإشعار محليًا، لكن تعذّر إرساله للإدارة المركزية على Firebase.', 'warning');
                }
            }
        }

        function showToast(message, type = 'success') {
            const toast = document.getElementById('toast');
            toast.textContent = message;
            toast.className = `toast ${type} show`;
            setTimeout(() => toast.classList.remove('show'), 3000);
        }

        function showLoadingState(containerId) {
            const container = document.getElementById(containerId);
            if (!container) return;
            container.innerHTML = '<div class="empty-state" role="status" aria-live="polite"><p>جاري مزامنة وجلب البيانات من السحابة...</p></div>';
        }

        function showEmptyState(containerId, message = 'لا توجد بيانات مسجلة سحابياً بعد.') {
            const container = document.getElementById(containerId);
            if (!container) return;
            const state = document.createElement('div');
            state.className = 'empty-state';
            const text = document.createElement('p');
            text.textContent = message;
            state.appendChild(text);
            container.replaceChildren(state);
        }

        function normalizeSubjectName(name) {
            return typeof name === 'string' ? name.trim() : '';
        }

        function escapeHTML(str) {
            if (str == null) return '';
            const text = String(str);
            return text
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        }

        function jsArg(value) {
            return encodeURIComponent(String(value ?? '')).replace(/'/g, '%27').replace(/"/g, '%22');
        }

        function setImagePreview(preview, src, alt) {
            preview.replaceChildren();
            const image = document.createElement('img');
            image.src = src;
            image.alt = alt;
            image.addEventListener('error', () => showToast('الرابط غير صالح', 'error'), { once: true });
            preview.appendChild(image);
        }

        function subjectKey(name) {
            return normalizeSubjectName(name).toLocaleLowerCase();
        }

        function hasRole(...roles) {
            return !!currentUser && roles.includes(currentUser.accountType);
        }

        async function ensureSubject(subjectName, schoolName = currentUser?.schoolName) {
            const name = normalizeSubjectName(subjectName);
            if (!name || !schoolName) return null;

            const subjects = await dbOperation('subjects', 'readonly', store => store.getAll()) || [];
            const matches = subjects.filter(subject =>
                subject.schoolName === schoolName && subjectKey(subject.name || subject.subject) === subjectKey(name)
            );
            const subject = matches[0];
            if (subject) {
                if (subject.name !== name || subject.active === undefined) {
                    await dbOperation('subjects', 'readwrite', store => store.put({
                        ...subject,
                        name,
                        schoolName,
                        active: subject.active !== false
                    }));
                }
                for (const duplicate of matches.slice(1)) {
                    await dbOperation('subjects', 'readwrite', store => store.delete(duplicate.id));
                }
                return { name, schoolName, active: subject.active !== false };
            }

            await dbOperation('subjects', 'readwrite', store => store.add({
                name,
                schoolName,
                active: true,
                createdAt: new Date().toISOString()
            }));
            return { name, schoolName, active: true };
        }

        async function syncSubjectsFromUsage() {
            if (!currentUser?.schoolName) return;
            const [teachers, grades, timetable] = await Promise.all([
                dbOperation('teachers', 'readonly', store => store.getAll()),
                dbOperation('grades', 'readonly', store => store.getAll()),
                dbOperation('timetable', 'readonly', store => store.getAll())
            ]);
            const usedSubjects = new Set();
            for (const record of [...(teachers || []), ...(grades || []), ...(timetable || [])]) {
                if (record.schoolName === currentUser.schoolName) {
                    const name = normalizeSubjectName(record.subject);
                    if (name) usedSubjects.add(name);
                }
            }
            for (const name of usedSubjects) await ensureSubject(name);
        }

        async function getCurrentSchoolSubjects() {
            await syncSubjectsFromUsage();
            const subjects = await dbOperation('subjects', 'readonly', store => store.getAll()) || [];
            const uniqueSubjects = new Map();
            for (const subject of subjects) {
                const name = normalizeSubjectName(subject.name || subject.subject);
                if (subject.schoolName === currentUser?.schoolName && name && subject.active !== false && !uniqueSubjects.has(subjectKey(name))) {
                    uniqueSubjects.set(subjectKey(name), { ...subject, name });
                }
            }
            return [...uniqueSubjects.values()];
        }

        // Theme
        function updateThemeToggles(icon) {
            document.querySelectorAll('[data-theme-toggle]').forEach(button => { button.textContent = icon; });
        }

        function toggleTheme() {
            const body = document.body;
            if (body.getAttribute('data-theme') === 'light') {
                body.setAttribute('data-theme', 'dark');
                localStorage.setItem('theme', 'dark');
                updateThemeToggles('🌙');
            } else {
                body.setAttribute('data-theme', 'light');
                localStorage.setItem('theme', 'light');
                updateThemeToggles('☀️');
                loadLightBgColor();
            }
            applyBg();
        }

        function loadTheme() {
            const savedTheme = localStorage.getItem('theme') || 'dark';
            if (savedTheme === 'light') {
                document.body.setAttribute('data-theme', 'light');
                document.getElementById('themeToggle').textContent = '☀️';
                loadLightBgColor();
            }
            applyBg();
        }

        // Background Images
        function setMorningBg(type) {
            localStorage.setItem('morningBg', type);
            updateBgButtons('morning', type);
            applyBg();
            showToast('تم حفظ خلفية الوضع الصباحي', 'success');
        }

        function setNightBg(type) {
            localStorage.setItem('nightBg', type);
            updateBgButtons('night', type);
            applyBg();
            showToast('تم حفظ خلفية الوضع الليلي', 'success');
        }

        function updateBgButtons(mode, type) {
            const prefix = mode === 'morning' ? 'morning' : 'night';
            const defaultBtn = document.getElementById(prefix + 'BgDefault');
            const imageBtn = document.getElementById(prefix + 'BgImage' + (mode === 'morning' ? '1' : '2'));

            if (defaultBtn && imageBtn) {
                if (type === 'default') {
                    defaultBtn.classList.add('btn-primary');
                    defaultBtn.classList.remove('btn-secondary');
                    imageBtn.classList.remove('btn-primary');
                    imageBtn.classList.add('btn-secondary');
                } else {
                    imageBtn.classList.add('btn-primary');
                    imageBtn.classList.remove('btn-secondary');
                    defaultBtn.classList.remove('btn-primary');
                    defaultBtn.classList.add('btn-secondary');
                }
            }
        }

        function loadBgSettings() {
            const morningBg = localStorage.getItem('morningBg') || 'default';
            const nightBg = localStorage.getItem('nightBg') || 'image2';
            updateBgButtons('morning', morningBg);
            updateBgButtons('night', nightBg);
        }

        function applyBg() {
            const theme = document.body.getAttribute('data-theme') || 'dark';
            const morningBg = localStorage.getItem('morningBg') || 'default';
            const nightBg = localStorage.getItem('nightBg') || 'image2';

            const bg = document.getElementById('global-bg');
            const overlay = document.getElementById('bg-overlay');

            let useCustom = false;
            let targetVideo = '';
            if (theme === 'light' && morningBg === 'image1') {
                targetVideo = './1video.mp4';
                useCustom = true;
            } else if (theme === 'dark' && nightBg === 'image2') {
                targetVideo = './2video.mp4';
                useCustom = true;
            }

            if (useCustom && bg.getAttribute('data-video-src') !== targetVideo) {
                bg.innerHTML = '<video autoplay loop muted playsinline style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;"><source src="' + targetVideo + '" type="video/mp4"></video>';
                bg.setAttribute('data-video-src', targetVideo);
            } else if (!useCustom) {
                bg.innerHTML = '';
                bg.style.backgroundImage = 'none';
                bg.removeAttribute('data-video-src');
            }

            bg.style.display = useCustom ? 'block' : 'none';
            overlay.style.display = useCustom ? 'block' : 'none';
        }

        // شاشة تسجيل الدخول دايمًا الوضع الليلي 🌑 (البحر) — بالخلفية الليلية الموجودة أصلًا
        // بعد تسجيل الدخول loadTheme() → applyBg() بترجع آخر خلفية المدرسة المحفوظة
        function applyLoginNightBg() {
            document.body.setAttribute('data-theme', 'dark');
            const bg = document.getElementById('global-bg');
            const overlay = document.getElementById('bg-overlay');
            if (!bg || !overlay) return;
            const targetVideo = './2video.mp4';
            if (bg.getAttribute('data-video-src') !== targetVideo) {
                bg.innerHTML = '<video autoplay loop muted playsinline style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;"><source src="' + targetVideo + '" type="video/mp4"></video>';
                bg.setAttribute('data-video-src', targetVideo);
            }
            bg.style.display = 'block';
            overlay.style.display = 'block';
        }

        // تعيين لون خلفية الوضع الفاتح
        function setLightBgColor(bgType) {
            const body = document.body;
            if (body.getAttribute('data-theme') === 'light') {
                body.setAttribute('data-bg', bgType);
            }
            localStorage.setItem('lightBgColor', bgType);
            showToast(`تم تغيير لون الخلفية إلى ${bgType === 'snow' ? 'ثلجي' : bgType === 'mint' ? 'نعناعي' : 'لافندر'}`, 'success');
        }

        // استعادة لون الخلفية المحفوظ عند تحميل الصفحة أو عند تفعيل الوضع الفاتح
        function loadLightBgColor() {
            const savedBg = localStorage.getItem('lightBgColor');
            if (savedBg && (savedBg === 'snow' || savedBg === 'mint' || savedBg === 'lavender')) {
                document.body.setAttribute('data-bg', savedBg);
            } else {
                document.body.setAttribute('data-bg', 'snow');
            }
        }

        // Notifications
        let notifications = [];

        async function showNotifications() {
            if (notifications.length === 0) {
                showToast('لا توجد إشعارات جديدة', 'warning');
                return;
            }
            await openNotificationCenter();
        }

        async function addNotification(message, type = 'system') {
            notifications.push({ message, time: new Date() });
            if (db && currentUser?.schoolName) {
                await dbOperation('notifications', 'readwrite', store => store.add({
                    schoolName: currentUser.schoolName,
                    schoolId: currentUser.schoolId || null,
                    message,
                    type,
                    read: false,
                    timestamp: new Date().toISOString()
                }));
            }
            const badge = document.getElementById('notificationBadge');
            if (badge) {
                badge.textContent = notifications.length;
                badge.classList.add('show');
            }
        }

        // Dashboard Stats
        async function getDashboardStats() {
            if (currentUser?.accountType === 'teacher') {
                const teacherClasses = await getTeacherClasses();
                const teacherStudents = await getTeacherStudents();
                const classIds = teacherClasses.map(cls => cls.classId);
                const studentIds = teacherStudents.map(s => s.studentId);

                const [attendance, schoolGrades, schoolIncidents, schoolMessages, schoolNotifications] = await Promise.all([
                    getSchoolRecords('attendance'), getSchoolRecords('grades'), getSchoolRecords('incidents'),
                    getSchoolRecords('messages'), getSchoolRecords('notifications')
                ]);
                const teacherAttendance = attendance.filter(a => studentIds.includes(a.studentId)
                    && (!a.classId || classIds.includes(a.classId)));

                const today = new Date().toISOString().split('T')[0];
                const todayAttendance = teacherAttendance.filter(a => a.date === today);
                const todayAbsent = todayAttendance.filter(a => a.status === 'absent').length;
                const todayTotal = todayAttendance.length;
                const todayPresent = todayTotal - todayAbsent;

                const recentAbsence = teacherAttendance
                    .filter(a => a.status === 'absent')
                    .sort((a, b) => new Date(b.date + ' ' + (b.timestamp || '')) - new Date(a.date + ' ' + (a.timestamp || '')))
                    .slice(0, 5);

                const grades = schoolGrades.filter(g => studentIds.includes(g.studentId));
                const incidents = schoolIncidents
                    .filter(i => i.status !== 'closed'
                        && (!i.classId || classIds.includes(i.classId)));
                const messages = schoolMessages.filter(m => m.senderId === currentUser.accountId || m.recipientId === currentUser.accountId);
                const notifications = schoolNotifications
                    .filter(n => !n.studentId || studentIds.includes(Number(n.studentId)))
                    .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));

                return {
                    isTeacher: true,
                    teacherClasses,
                    teacherStudents,
                    totalStudents: teacherStudents.length,
                    totalClasses: teacherClasses.length,
                    todayAbsent,
                    todayPresent,
                    todayTotal,
                    todayRate: todayTotal ? Math.round((todayAbsent / todayTotal) * 100) : 0,
                    recentAbsence,
                    gradesCount: grades.length,
                    openIncidents: incidents.length,
                    messagesCount: messages.length,
                    notifications: notifications.slice(0, 5),
                    notificationsCount: notifications.length
                };
            }

            const [schoolStudents, schoolClasses, attendance] = await Promise.all([
                getSchoolStudents(), getSchoolRecords('classes'), getSchoolRecords('attendance')
            ]);
            const studentIds = schoolStudents.map(s => s.studentId);
            const schoolAttendance = attendance.filter(a => studentIds.includes(a.studentId));

            const today = new Date().toISOString().split('T')[0];
            const todayAttendance = schoolAttendance.filter(a => a.date === today);

            const todayAbsent = todayAttendance.filter(a => a.status === 'absent').length;
            const todayTotal = todayAttendance.length;
            const todayRate = todayTotal > 0 ? Math.round((todayAbsent / todayTotal) * 100) : 0;

            const recentAbsence = schoolAttendance
                .filter(a => a.status === 'absent')
                .sort((a, b) => new Date(b.date + ' ' + (b.timestamp || '')) - new Date(a.date + ' ' + (a.timestamp || '')))
                .slice(0, 5);

            return {
                totalStudents: schoolStudents.length,
                totalClasses: schoolClasses.length,
                todayAbsent,
                todayRate,
                recentAbsence
            };
        }

        async function getDashboardStatsHTML() {
            const stats = await getDashboardStats();

            if (stats.isTeacher) {
                const subjects = await getTeacherSubjects();
                const classLabelOf = cls => classLabel(cls);
                const studentName = id => {
                    const student = stats.teacherStudents.find(s => Number(s.studentId) === Number(id));
                    return student?.name || 'غير معروف';
                };
                return `
                    <div class="stats-grid">
                        <div class="stat-card">
                            <div class="stat-icon">🏫</div>
                            <div class="stat-value">${stats.totalClasses}</div>
                            <div class="stat-label">فصولي</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon">👨‍🎓</div>
                            <div class="stat-value">${stats.totalStudents}</div>
                            <div class="stat-label">طلابي</div>
                        </div>
                        <div class="stat-card success">
                            <div class="stat-icon">✅</div>
                            <div class="stat-value">${stats.todayPresent}</div>
                            <div class="stat-label">حاضر اليوم</div>
                        </div>
                        <div class="stat-card ${stats.todayRate > 20 ? 'danger' : stats.todayRate > 10 ? 'warning' : 'success'}">
                            <div class="stat-icon">📊</div>
                            <div class="stat-value">${stats.todayRate}%</div>
                            <div class="stat-label">نسبة الغياب اليوم</div>
                        </div>
                    </div>

                    <div class="page-card">
                        <h3 style="margin-bottom: 15px;">🏫 فصولي (${stats.teacherClasses.length})</h3>
                        ${stats.teacherClasses.length ? stats.teacherClasses.map(cls => {
                            const count = stats.teacherStudents.filter(s => recordClassId(s) === cls.classId).length;
                            return `
                                <div class="student-row" style="margin-bottom: 10px;">
                                    <span class="name">${escapeHTML(classLabelOf(cls))}</span>
                                    <span>${count} طالب</span>
                                </div>`;
                        }).join('') : '<p style="color: var(--light-muted);">لم يتم إسناد فصول إليك بعد.</p>'}
                    </div>

                    <div class="page-card">
                        <h3 style="margin-bottom: 15px;">📝 ملخص سريع</h3>
                        <div class="info-grid">
                            ${infoItem('المواد التي تدرّسها', escapeHTML(subjects.length ? subjects.join('، ') : '—'))}
                            ${infoItem('درجات مسجلة', escapeHTML(String(stats.gradesCount)))}
                            ${infoItem('مشكلات تحتاج متابعة', escapeHTML(String(stats.openIncidents)))}
                            ${infoItem('رسائل المحادثات', escapeHTML(String(stats.messagesCount)))}
                            ${infoItem('إشعارات', escapeHTML(String(stats.notificationsCount)))}
                        </div>
                    </div>

                    <div class="page-card">
                        <h3 style="margin-bottom: 15px;">🚨 مشكلات تحتاج متابعة</h3>
                        <p style="color: var(--light-muted);">${stats.openIncidents}</p>
                        <button class="btn btn-secondary btn-small" onclick="showPage('incidents')">عرض المشكلات</button>
                    </div>

                    <div class="page-card">
                        <h3 style="margin-bottom: 15px;">🔔 آخر الإشعارات</h3>
                        <div class="recent-list">
                            ${stats.notifications.length
                                ? stats.notifications.map(n => `
                                    <div class="recent-item">
                                        <span class="name">${escapeHTML(n.message || '')}</span>
                                        <span class="time">${escapeHTML((n.timestamp || '').replace('T', ' ').slice(0, 16))}</span>
                                    </div>`).join('')
                                : '<p style="color: var(--light-muted);">لا توجد إشعارات</p>'}
                        </div>
                    </div>

                    <div class="page-card">
                        <h3 style="margin-bottom: 15px;">📉 آخر الغيابات</h3>
                        <div class="recent-list">
                            ${stats.recentAbsence.length ? stats.recentAbsence.map(a => `
                                <div class="recent-item">
                                    <span class="name">${escapeHTML(studentName(a.studentId))}</span>
                                    <span class="time">${escapeHTML(a.date || '')}</span>
                                </div>`).join('') : '<p style="color: var(--light-muted);">لا توجد غيابات حديثة</p>'}
                        </div>
                    </div>`;
            }

            const recentItems = [];

            for (const a of stats.recentAbsence) {
                const student = await dbOperation('students', 'readonly', store => store.get(a.studentId));
                recentItems.push(`
                    <div class="recent-item">
                        <span class="name">${escapeHTML(student?.name || 'غير معروف')}</span>
                        <span class="time">${a.date}</span>
                    </div>
                `);
            }

            return `
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-icon">👥</div>
                        <div class="stat-value">${stats.totalStudents}</div>
                        <div class="stat-label">إجمالي الطلاب</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">📚</div>
                        <div class="stat-value">${stats.totalClasses}</div>
                        <div class="stat-label">الفصول</div>
                    </div>
                    <div class="stat-card ${stats.todayRate > 20 ? 'danger' : stats.todayRate > 10 ? 'warning' : 'success'}">
                        <div class="stat-icon">📊</div>
                        <div class="stat-value">${stats.todayRate}%</div>
                        <div class="stat-label">نسبة الغياب اليوم</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">❌</div>
                        <div class="stat-value">${stats.todayAbsent}</div>
                        <div class="stat-label">غائب اليوم</div>
                    </div>
                </div>
                <div class="page-card">
                    <h3 style="margin-bottom: 15px;">آخر الغيابات</h3>
                    <div class="recent-list">
                        ${recentItems.length ? recentItems.join('') : '<p style="color: var(--light-muted);">لا توجد غيابات حديثة</p>'}
                    </div>
                </div>
            `;
        }

        // Login
        function selectLoginRole(role) {
            const typeInput = document.getElementById('accountType');
            if (typeInput && typeInput.value !== role) typeInput.value = role;
            updateLoginFields();
        }

        const LOGIN_HINTS = {
            central_admin: 'أدخل البريد الإلكتروني وكلمة المرور المسجلين للإدارة المركزية في Firebase.',
            system_manager: 'أدخل اسم المدرسة و ID المدرسة. إذا كانت المدرسة جديدة يتم إنشاء ID ثابت لها تلقائيًا.',
            teacher: 'أدخل ID المدرسة واسم المستخدم وكلمة المرور. الحساب يُنشئه مدير المدرسة.',
            parent: 'أدخل كود المدرسة ورقم ولي الأمر وكلمة المرور. يجب أن يكون الحساب مرتبطًا بيك.'
        };

        function updateLoginFields() {
            const accountTypeElement = document.getElementById('accountType');
            const usernameGroup = document.getElementById('usernameGroup');
            const confirmGroup = document.getElementById('confirmPasswordGroup');
            const logoGroup = document.getElementById('logoUploadGroup');
            const schoolGroup = document.getElementById('schoolNameGroup');
            const schoolIdGroup = document.getElementById('schoolIdGroup');
            const schoolIdInput = document.getElementById('schoolIdInput');
            const schoolIdLabel = document.getElementById('schoolIdLabel');
            const centralIdGroup = document.getElementById('centralAdminIdGroup');
            const parentNumberGroup = document.getElementById('parentNumberGroup');
            const hint = document.getElementById('loginModeHint');
            if (!accountTypeElement || !usernameGroup || !confirmGroup || !logoGroup || !schoolGroup) return;

            const accountType = accountTypeElement.value || 'central_admin';
            const isCentral = accountType === 'central_admin';
            const isManager = accountType === 'system_manager';
            const isParent = accountType === 'parent';
            const isTeacher = accountType === 'teacher';
            const usernameInput = document.getElementById('username');
            const usernameLabel = usernameGroup.querySelector('label');

            schoolGroup.style.display = isManager ? 'block' : 'none';
            if (centralIdGroup) centralIdGroup.style.display = 'none';
            usernameGroup.style.display = isParent ? 'none' : 'block';
            if (usernameInput) {
                usernameInput.type = isCentral ? 'email' : 'text';
                usernameInput.placeholder = isCentral ? 'أدخل البريد الإلكتروني' : 'أدخل اسم المستخدم';
            }
            if (usernameLabel) usernameLabel.textContent = isCentral ? 'البريد الإلكتروني' : 'اسم المستخدم';
            if (parentNumberGroup) parentNumberGroup.style.display = isParent ? 'block' : 'none';
            if (schoolIdGroup) schoolIdGroup.style.display = (isManager || isParent || isTeacher) ? 'block' : 'none';
            if (schoolIdLabel) schoolIdLabel.textContent = isParent ? 'كود المدرسة' : 'ID المدرسة';
            if (schoolIdInput) {
                schoolIdInput.readOnly = isManager;
                if (!isManager) schoolIdInput.value = '';
            }
            confirmGroup.style.display = 'none';
            logoGroup.style.display = 'none';

            const badge = document.getElementById('schoolStatusBadge');
            if (!isManager && badge) {
                badge.className = 'school-status-badge';
                badge.textContent = '';
            }

            if (hint) {
                hint.style.display = 'block';
                hint.textContent = LOGIN_HINTS[accountType] || '';
            }

            if (isManager) {
                const schoolName = document.getElementById('schoolName')?.value.trim() || '';
                if (schoolName) refreshManagerSchoolId(schoolName);
            }
        }

        async function refreshManagerSchoolId(schoolName) {
            if (!db) return;
            const schoolIdInput = document.getElementById('schoolIdInput');
            const badge = document.getElementById('schoolStatusBadge');
            const confirmGroup = document.getElementById('confirmPasswordGroup');
            const logoGroup = document.getElementById('logoUploadGroup');
            const school = await dbOperation('schools', 'readonly', store => store.get(schoolName));
            if (document.getElementById('accountType')?.value !== 'system_manager') return;
            if (document.getElementById('schoolName')?.value.trim() !== schoolName) return;
            if (school) {
                if (schoolIdInput) schoolIdInput.value = school.schoolId || '';
                confirmGroup.style.display = 'none';
                logoGroup.style.display = 'none';
                if (badge) {
                    badge.className = 'school-status-badge present';
                    badge.textContent = '✓ Present (موجود)';
                }
            } else {
                if (schoolIdInput) schoolIdInput.value = await nextSchoolId();
                confirmGroup.style.display = 'block';
                logoGroup.style.display = 'block';
                if (badge) {
                    badge.className = 'school-status-badge new';
                    badge.textContent = '✨ New (جديد)';
                }
            }
        }

        async function handleLoginSchoolNameInput(schoolName) {
            if (document.getElementById('accountType')?.value !== 'system_manager' || !db) {
                const badge = document.getElementById('schoolStatusBadge');
                if (badge) { badge.className = 'school-status-badge'; badge.textContent = ''; }
                return;
            }
            const value = String(schoolName || '').trim();
            if (!value) {
                const badge = document.getElementById('schoolStatusBadge');
                if (badge) { badge.className = 'school-status-badge'; badge.textContent = ''; }
                document.getElementById('confirmPasswordGroup').style.display = 'none';
                document.getElementById('logoUploadGroup').style.display = 'none';
                document.getElementById('schoolIdInput').value = '';
                return;
            }
            await refreshManagerSchoolId(value);
        }

        function createAccountData({ id, name, username, type, passwordHash, passwordSalt, passwordIterations, algorithm = 'pbkdf2-sha256', active = true, createdAt }) {
            return {
                id: id || (crypto.randomUUID ? crypto.randomUUID() : `account-${Date.now()}-${Math.random()}`),
                name: name || username,
                username: username.trim(),
                type,
                passwordHash,
                passwordSalt,
                passwordIterations,
                algorithm,
                active,
                createdAt: createdAt || new Date().toISOString()
            };
        }

        async function getAccountsForSchool(schoolName) {
            return (await dbOperation('accounts', 'readonly', store => store.getAll()) || [])
                .filter(account => account.schoolName === schoolName);
        }

        async function getCurrentSchoolAccounts() {
            return getAccountsForSchool(currentUser?.schoolName);
        }

        async function findSchoolById(schoolId) {
            const value = String(schoolId || '').trim().toUpperCase();
            if (!value) return null;
            const schools = await dbOperation('schools', 'readonly', store => store.getAll()) || [];
            return schools.find(school => String(school.schoolId || '').trim().toUpperCase() === value) || null;
        }

        async function authenticateFirebaseAccount(account, password, school) {
            const email = String(account?.email || account?.username || '').trim();
            if (!email || !email.includes('@') || !password || !school?.schoolId) return null;
            try {
                await window.megaSchoolFirebaseReady;
                const credential = await window.megaSchoolCloud.signIn(email, password);
                const claims = await window.megaSchoolCloudData.currentClaims();
                if (claims.schoolId !== school.schoolId || claims.role !== account.type) {
                    await window.megaSchoolCloud.signOut();
                    throw new Error('Firebase account does not belong to this school or role.');
                }
                return { credential, claims };
            } catch (error) {
                console.warn('Firebase authentication was not available; remaining in local migration mode.', error);
                return null;
            }
        }

        /* Cloud-first user context: after any successful login, load the school,
           profile and custom claims directly from Firestore so every device sees
           the same identity and permissions. Local fields are only a fallback. */
        async function loadCloudUserContext(localAccount, localSchool, firebaseResult) {
            const cloud = window.megaSchoolCloudData;
            const firebase = window.megaSchoolFirebase;
            const claims = firebaseResult ? firebaseResult.claims : await cloud.currentClaims();
            const uid = firebaseResult ? firebaseResult.credential.user.uid : (firebase.auth.currentUser && firebase.auth.currentUser.uid);
            let profile = null;
            let school = localSchool;

            if (uid) {
                profile = await cloud.getProfile(uid);
            }
            const cloudSchoolId = (claims && claims.schoolId) || (profile && profile.schoolId) || (localSchool && localSchool.schoolId);
            const cloudRole = (claims && claims.role) || (profile && profile.role) || (localAccount && localAccount.type);

            if (cloudSchoolId) {
                const cloudSchool = await cloud.getSchool(cloudSchoolId);
                if (cloudSchool) school = cloudSchool;
            }

            currentUser = {
                schoolName: school ? school.schoolName : (localSchool && localSchool.schoolName),
                schoolId: school ? school.schoolId : (localSchool && localSchool.schoolId),
                accountType: cloudRole || (localAccount && localAccount.type),
                accountId: uid || (localAccount && localAccount.id),
                username: (profile && profile.role === 'parent' && profile.parentCode)
                    || (profile && (profile.email || profile.displayName)) || (localAccount && localAccount.username),
                name: (profile && profile.displayName) || (localAccount && localAccount.name) || (localSchool && localSchool.managerInfo && localSchool.managerInfo.name),
                parentCode: (profile && profile.parentCode) || (localAccount && localAccount.parentCode) || null,
                studentIds: (profile && Array.isArray(profile.studentIds) ? profile.studentIds : localAccount?.studentIds) || [],
                schoolPermissionSettings: school ? (school.permissionSettings || {}) : {},
                _cloudClaims: claims || {},
                _cloudProfile: profile || {}
            };
            if (currentUser.accountType === 'parent') currentUser.selectedChildId = null;
            if (currentUser.accountType === 'teacher') currentUser.teacherId = (localAccount && localAccount.teacherId !== undefined && localAccount.teacherId !== null) ? Number(localAccount.teacherId) : null;

            /* Populate the session cache from Firestore (not localStorage). */
            if (currentUser.schoolId) {
                if (['system_manager', 'administrator'].includes(currentUser.accountType)) {
                    try {
                        await cloud.refreshSchoolCache?.(currentUser.schoolId);
                    } catch (error) {
                        console.warn('Cloud session cache preload skipped', error);
                    }
                }
                /* Mark this school as cloud-primary only when we authenticated via
                   Firebase, so later writes mirror to Firestore via setDoc / updateDoc
                   and are visible on every device. Local-only accounts keep writing
                   only to the session cache. */
                if (firebaseResult) {
                    try {
                        localStorage.setItem(`megaSchool:firebase-primary:${currentUser.schoolId}`, 'enabled');
                    } catch {
                        // localStorage unavailable; continue without flag
                    }
                }
            }

            return { school, profile, claims };
        }

        let schoolRealtimeSubscriptions = [];

        function cleanupRealtimeSchoolUI() {
            if (!schoolRealtimeSubscriptions.length) return;
            schoolRealtimeSubscriptions.forEach(unsubscribe => {
                try { unsubscribe(); } catch (error) { console.warn('Realtime UI cleanup warning', error); }
            });
            schoolRealtimeSubscriptions = [];
        }

        function attachRealtimeSchoolUI() {
            if (currentUser?.isGuest) return;
            const claims = currentUser?._cloudClaims || {};
            if (!currentUser?.schoolId || !window.megaSchoolFirebase?.auth?.currentUser
                || claims.schoolId !== currentUser.schoolId || claims.role !== currentUser.accountType
                || !window.megaSchoolFirebase.firestore || !window.megaSchoolFirestoreApi) return;
            cleanupRealtimeSchoolUI();
            const firestore = window.megaSchoolFirebase.firestore;
            const { collection, onSnapshot, query, where } = window.megaSchoolFirestoreApi;
            const schoolId = currentUser.schoolId;
            const targets = [
                { storeName: 'classes', render: async () => { if (currentPage === 'classes') await renderClasses(); if (currentPage === 'students') await renderStudents(); if (currentPage === 'dashboard' && currentUser?.accountType === 'parent') await loadDashboardStats(); } },
                { storeName: 'students', render: async () => { if (currentPage === 'students') await renderStudents(); if (currentPage === 'dashboard' && currentUser?.accountType === 'parent') await loadDashboardStats(); } },
                { storeName: 'teachers', render: async () => { if (currentPage === 'teachers') await renderTeachers(); } },
                { storeName: 'attendance', render: async () => { if (currentPage === 'absence') await renderAttendance(); if (currentPage === 'dashboard' && currentUser?.accountType === 'parent') await loadDashboardStats(); } },
                { storeName: 'grades', render: async () => { if (currentPage === 'grades') await renderGrades(); if (currentPage === 'dashboard' && currentUser?.accountType === 'parent') await loadDashboardStats(); } },
                { storeName: 'incidents', render: async () => { if (currentPage === 'incidents') await renderIncidents(); if (currentPage === 'dashboard' && currentUser?.accountType === 'parent') await loadDashboardStats(); } }
            ];

            targets.forEach(({ storeName, render }) => {
                const isManager = ['system_manager', 'administrator'].includes(currentUser.accountType);
                const cloudProfile = currentUser._cloudProfile || {};
                let queryGroups = [{ constraints: [], scopeField: null, scopeValues: null }];

                if (!isManager) {
                    if (storeName === 'teachers') return;
                    if (currentUser.accountType === 'teacher') {
                        const classIds = [...new Set((cloudProfile.classIds || []).map(String).filter(Boolean))];
                        if (!classIds.length) return;
                        queryGroups = [];
                        for (let index = 0; index < classIds.length; index += 30) {
                            const values = classIds.slice(index, index + 30);
                            queryGroups.push({ constraints: [where('classId', 'in', values)], scopeField: 'classId', scopeValues: values });
                        }
                    } else if (currentUser.accountType === 'parent') {
                        const studentIds = [...new Set((cloudProfile.studentIds || []).map(Number).filter(Number.isSafeInteger))];
                        const classIds = [...new Set((cloudProfile.classIds || []).map(String).filter(Boolean))];
                        if (storeName === 'classes') {
                            if (!classIds.length) return;
                            queryGroups = [];
                            for (let index = 0; index < classIds.length; index += 30) {
                                const values = classIds.slice(index, index + 30);
                                queryGroups.push({ constraints: [where('classId', 'in', values)], scopeField: 'classId', scopeValues: values });
                            }
                        } else {
                            if (!studentIds.length) return;
                            queryGroups = [];
                            for (let index = 0; index < studentIds.length; index += 30) {
                                const values = studentIds.slice(index, index + 30);
                                queryGroups.push({ constraints: [where('studentId', 'in', values)], scopeField: 'studentId', scopeValues: values });
                            }
                        }
                    } else {
                        return;
                    }
                }

                queryGroups.forEach(({ constraints, scopeField, scopeValues }) => {
                    const baseRef = collection(firestore, 'schools', schoolId, storeName);
                    const collectionRef = constraints.length ? query(baseRef, ...constraints) : baseRef;
                    let initialized = false;
                    const unsubscribe = onSnapshot(collectionRef, async snapshot => {
                        if (!db) return;
                        try {
                            const transaction = db.transaction([storeName], 'readwrite');
                            const store = transaction.objectStore(storeName);
                            const idField = storeName === 'attendance' ? 'recordId' : storeName === 'classes' ? 'classId'
                                : storeName === 'students' ? 'studentId' : storeName === 'teachers' ? 'teacherId' : 'id';
                            const applyChanges = () => snapshot.docChanges().forEach(change => {
                                const documentId = change.doc.id;
                                const numericId = Number(documentId);
                                const recordId = Number.isSafeInteger(numericId) && String(numericId) === documentId
                                    ? numericId : documentId;
                                if (change.type === 'removed') {
                                    store.delete(recordId);
                                    return;
                                }
                                const data = change.doc.data();
                                store.put({
                                    ...data,
                                    [idField]: data[idField] ?? recordId,
                                    __cloudId: documentId,
                                    schoolId: data.schoolId || schoolId,
                                    schoolName: data.schoolName || currentUser?.schoolName || null
                                });
                            });
                            if (!initialized) {
                                const request = store.getAll();
                                request.onsuccess = () => {
                                    request.result.forEach(record => {
                                        const belongsToSchool = record.schoolId === schoolId
                                            || record.schoolName === currentUser?.schoolName;
                                        const belongsToScope = !scopeValues
                                            || scopeValues.includes(record[scopeField]);
                                        if (belongsToSchool && belongsToScope) store.delete(record[store.keyPath]);
                                    });
                                    applyChanges();
                                };
                                request.onerror = () => transaction.abort();
                            } else {
                                applyChanges();
                            }
                            await new Promise((resolve, reject) => {
                                transaction.oncomplete = resolve;
                                transaction.onerror = () => reject(transaction.error || new Error('store sync failed'));
                                transaction.onabort = () => reject(transaction.error || new Error('store sync aborted'));
                            });
                            initialized = true;
                            try { await render(); } catch (error) { console.warn(`Realtime UI refresh failed for ${storeName}`, error); }
                        } catch (error) {
                            console.warn(`Realtime sync failed for ${storeName}`, error);
                        }
                    }, error => {
                        console.warn(`Realtime listener failed for ${storeName}`, error);
                    });
                    schoolRealtimeSubscriptions.push(unsubscribe);
                });
            });
        }

        async function finalizeAccountLogin(account, school) {
            const loginPassword = account.__plainPassword || '';
            if (account.algorithm !== 'pbkdf2-sha256' || !account.passwordSalt || account.passwordIterations !== PBKDF2_ITERATIONS) {
                const passwordData = await hashPasswordPBKDF2(account.__plainPassword || '');
                if (!loginPassword) {
                    showToast(window.i18n.t('auth.passwordMigrationFailed'), 'error');
                    return false;
                }
                const upgradedAccount = { ...account, ...passwordData };
                delete upgradedAccount.__plainPassword;
                const savedAccountId = await dbOperation('accounts', 'readwrite', store => store.put(upgradedAccount));
                if (savedAccountId !== account.id) {
                    showToast(window.i18n.t('auth.passwordMigrationFailed'), 'error');
                    return false;
                }
                Object.assign(account, upgradedAccount);
            } else {
                delete account.__plainPassword;
            }

            let firebaseResult = null;
            if (loginPassword && school?.schoolId) {
                firebaseResult = await authenticateFirebaseAccount(account, loginPassword, school).catch(() => null);
            }
            await loadCloudUserContext(account, school, firebaseResult);

            await addAuditLog('LOGIN', currentUser.schoolName, { accountType: currentUser.accountType });
            await showLoginSuccess();
            if (firebaseResult) {
                try {
                    await window.retryFirebaseSync?.();
                } catch (error) {
                    console.error('Firebase sync retry failed', error);
                    showToast('تم تسجيل الدخول، لكن تعذر مزامنةFirebase مع السحابة. راجع إعداد الحساب.', 'warning');
                }
            }
            window.updateFirebaseSyncStatus?.();
            if (currentUser.accountType === 'system_manager') {
                const schoolRec = await cloud.getSchool(currentUser.schoolId);
                if (schoolRec && schoolRec.setupComplete === false) {
                    startSchoolSetup(false);
                }
            }
        }

        async function getTeacherClassIdsFromAccount(account) {
            if (!account) return [];
            const teachers = await dbOperation('teachers', 'readonly', store => store.getAll()) || [];
            const teacher = teachers.find(t =>
                t.schoolName === account.schoolName &&
                (Number(t.teacherId) === Number(account.teacherId) ||
                    t.accountId === account.id || t.name === account.name || t.username === account.username)
            );
            return teacher ? teacherClassIds(teacher) : [];
        }

        function parentLoginEmail(schoolId, parentCode) {
            const school = String(schoolId || '').trim().toUpperCase();
            const code = String(parentCode || '').trim().toUpperCase();
            if (!/^SCH-\d{4}-\d{5}$/.test(school) || !/^PAR-[A-Z0-9-]{3,48}$/.test(code)) {
                throw new Error('بيانات المدرسة أو كود ولي الأمر غير صالحة');
            }
            return `parent.${school}.${code}@magaschool.firebaseapp.com`.toLowerCase();
        }

        async function loginParent(schoolCode, parentNumber, password) {
            const schoolId = String(schoolCode || '').trim().toUpperCase();
            const parentCode = String(parentNumber || '').trim().toUpperCase();
            let email;
            try {
                email = parentLoginEmail(schoolId, parentCode);
                await window.megaSchoolFirebaseReady;
                const credential = await window.megaSchoolCloud.signIn(email, password);
                const claims = await window.megaSchoolCloudData.currentClaims();
                if (claims.schoolId !== schoolId || claims.role !== 'parent') {
                    await window.megaSchoolCloud.signOut();
                    throw new Error('Parent account is not authorized for this school.');
                }

                const profile = await window.megaSchoolCloudData.getProfile(credential.user.uid);
                if (!profile || profile.active !== true || profile.role !== 'parent'
                    || profile.schoolId !== schoolId
                    || String(profile.parentCode || '').toUpperCase() !== parentCode) {
                    await window.megaSchoolCloud.signOut();
                    throw new Error('Parent profile does not match the authenticated account.');
                }

                const school = await window.megaSchoolCloudData.getSchool(schoolId);
                if (!school?.schoolName || school.schoolId !== schoolId) {
                    await window.megaSchoolCloud.signOut();
                    throw new Error('School cloud record is missing or invalid.');
                }
                await dbOperation('schools', 'readwrite', store => store.put(school));

                const studentIds = [...new Set((profile.studentIds || []).map(Number).filter(Number.isSafeInteger))];
                const passwordData = await hashPasswordPBKDF2(password);
                const account = {
                    ...createAccountData({
                        id: credential.user.uid,
                        name: profile.displayName || parentCode,
                        username: parentCode,
                        type: 'parent',
                        ...passwordData
                    }),
                    email,
                    firebaseUid: credential.user.uid,
                    parentCode,
                    phone: profile.phone || '',
                    studentIds,
                    schoolName: school.schoolName,
                    schoolId
                };
                const localProfile = {
                    parentCode,
                    name: account.name,
                    phone: account.phone,
                    accountId: account.id,
                    firebaseUid: credential.user.uid,
                    schoolName: school.schoolName,
                    schoolId,
                    children: studentIds,
                    createdAt: profile.createdAt || new Date().toISOString()
                };
                account.__plainPassword = password;
                await dbOperation('accounts', 'readwrite', store => store.put(account));
                await dbOperation('parentProfiles', 'readwrite', store => store.put(localProfile));
                await finalizeAccountLogin(account, school);
            } catch (error) {
                console.error('Firebase parent sign-in failed', error);
                const message = error.code === 'auth/invalid-credential'
                    || error.code === 'auth/user-not-found'
                    ? 'كود ولي الأمر أو كلمة المرور غير صحيحة، أو أن الحساب القديم لم يُفعّل على Firebase بعد.'
                    : 'تعذر تسجيل دخول ولي الأمر عبر Firebase. تحقق من الاتصال أو راجع إدارة المدرسة لتفعيل الحساب.';
                showToast(message, 'error');
            }
        }

        async function linkParentProfileChildren(profile) {
            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            const known = new Set(students.map(student => Number(student.studentId)));
            const children = (Array.isArray(profile.children) ? profile.children : []).map(Number).filter(id => known.has(id));
            const changed = children.length !== (profile.children || []).length;
            profile.children = children;
            if (changed) await dbOperation('parentProfiles', 'readwrite', store => store.put(profile));
            const account = await dbOperation('accounts', 'readonly', store => store.get(profile.accountId));
            if (account && JSON.stringify((account.studentIds || []).map(Number)) !== JSON.stringify(children)) {
                account.studentIds = children;
                await dbOperation('accounts', 'readwrite', store => store.put(account));
            }
            return children;
        }

        async function findTeacherAccountsByUsername(username) {
            const value = String(username || '').trim().toLowerCase();
            if (!value) return [];
            const accounts = await dbOperation('accounts', 'readonly', store => store.getAll()) || [];
            return accounts.filter(account =>
                account.type === 'teacher'
                && account.active !== false
                && String(account.username || '').trim().toLowerCase() === value);
        }

        async function handleLogin() {
            if (!db) {
                showToast('جاري تحميل قاعدة البيانات...', 'warning');
                return;
            }

            const accountType = document.getElementById('accountType').value;
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            const schoolIdInput = document.getElementById('schoolIdInput').value.trim();
            const parentNumber = document.getElementById('parentNumber')?.value.trim() || '';

            if (accountType === 'parent') {
                if (!schoolIdInput || !parentNumber || !password) {
                    showToast('يرجى إدخال كود المدرسة ورقم ولي الأمر وكلمة المرور', 'error');
                    return;
                }
                await loginParent(schoolIdInput, parentNumber, password);
                return;
            }

            if (!username || !password) {
                showToast('يرجى إدخال جميع البيانات', 'error');
                return;
            }

            if (accountType === 'central_admin') {
                await loginCentralAdmin(username, password);
                return;
            }

            if (accountType === 'teacher' && !schoolIdInput) {
                showToast('يرجى إدخال ID المدرسة', 'error');
                return;
            }

            let school = null;
            let schoolName = '';
            let matchedAccount = null;

            if (accountType === 'teacher') {
                school = await findSchoolById(schoolIdInput);
                if (!school) {
                    showToast('ID المدرسة غير صحيح', 'error');
                    return;
                }
                schoolName = school.schoolName;
                const matches = (await findTeacherAccountsByUsername(username)).filter(account =>
                    account.schoolName === schoolName &&
                    (!account.schoolId || String(account.schoolId).trim().toUpperCase() === String(school.schoolId || '').trim().toUpperCase()));
                if (matches.length !== 1) {
                    showToast('اسم المستخدم أو كلمة المرور غير صحيحة لهذه المدرسة', 'error');
                    return;
                }
                matchedAccount = matches[0];
            } else if (accountType === 'system_manager') {
                schoolName = document.getElementById('schoolName').value.trim();
                if (!schoolName) {
                    showToast('يرجى إدخال اسم المدرسة', 'error');
                    return;
                }
                school = await dbOperation('schools', 'readonly', store => store.get(schoolName));
            } else {
                school = await findSchoolById(schoolIdInput);
                if (!school) {
                    showToast('ID المدرسة غير صحيح', 'error');
                    return;
                }
                schoolName = school.schoolName;
            }

            if (!school) {
                if (accountType !== 'system_manager') {
                    showToast('هذه المدرسة غير مسجلة — اطلب من مدير المدرسة إنشاء الحساب', 'error');
                    return;
                }
                if (confirmPassword !== password) {
                    showToast('كلمات المرور غير متطابقة', 'error');
                    return;
                }

                let logoData = currentLogoData;
                if (currentLogoData && !currentLogoData.startsWith('http')) {
                    logoData = await resizeImage(currentLogoData, 150, 150);
                }

                const previewedId = document.getElementById('schoolIdInput').value.trim();
                const schoolId = /^SCH-/i.test(previewedId) ? previewedId.toUpperCase() : await nextSchoolId();
                const now = new Date().toISOString();
                const schoolData = {
                    schoolName,
                    schoolId,
                    managerInfo: { name: username, createdAt: now },
                    roleControl: 'full',
                    logo: logoData || null,
                    image: null,
                    schoolType: 'government',
                    phone: '',
                    email: '',
                    location: { governorate: '', city: '', address: '', lat: null, lng: null },
                    building: { floors: 1, classrooms: 1, labs: 0, playgrounds: 0, library: false, computerLab: false, medicalRoom: false, theater: false, otherFacilities: '' },
                    stages: [],
                    setupComplete: false,
                    setupStep: 1,
                    status: 'incomplete',
                    permissions: { view: true, edit: false, reports: true, sensitive: false },
                    registeredAt: now,
                    updatedAt: now
                };

                await dbOperation('schools', 'readwrite', store => store.add(schoolData));
                try {
                    if (window.megaSchoolCloud?.createInitialSchoolRecord) {
                        await window.megaSchoolCloud.createInitialSchoolRecord(schoolId, schoolData);
                        localStorage.setItem(`megaSchool:firebase-primary:${schoolId}`, 'enabled');
                    }
                } catch (error) {
                    console.error('Failed to sync the new school to Firebase', error);
                    showToast('تم حفظ المدرسة محليًا، لكن تعذّر رفعها إلى Firebase في هذه اللحظة.', 'warning');
                }
                const passwordData = await hashPasswordPBKDF2(password);
                const account = createAccountData({
                    name: username,
                    username,
                    type: 'system_manager',
                    ...passwordData
                });
                await dbOperation('accounts', 'readwrite', store => store.add({ ...account, schoolName, schoolId }));
                await notifyCentralAdmin(`مدرسة جديدة تم تسجيلها: ${schoolName} (${schoolId})`, 'new_school', schoolName);
                currentUser = { schoolName, schoolId, accountType: 'system_manager', accountId: account.id, username, name: username };
                await addAuditLog('LOGIN', schoolName, { accountType: 'system_manager' });
                startSchoolSetup(true);
                return;
            }

            if (!matchedAccount) {
                const accounts = await getAccountsForSchool(schoolName);
                matchedAccount = accounts.find(item => String(item.username || '').toLowerCase() === username.toLowerCase() && item.type === accountType && item.active !== false);
            }
            const account = matchedAccount;
            if (!account) {
                showToast('بيانات الحساب أو كلمة المرور غير صحيحة', 'error');
                return;
            }

            const isValid = await verifyPassword(password, account);
            if (!isValid) {
                showToast('بيانات الحساب أو كلمة المرور غير صحيحة', 'error');
                return;
            }

            account.__plainPassword = password;
            await finalizeAccountLogin(account, school);
        }

        const GUEST_SCHOOL = { schoolName: 'مدرسة تجريبية', schoolId: 'SCH-DEMO-00001' };
        const GUEST_STORES = ['accounts','schools','classes','students','parentProfiles','attendance','archivedTerms','incidents','auditLogs','rules','teachers','subjects','parents','grades','timetable','activities','notifications','messages','achievements','exams','examAttempts'];

        async function clearGuestRecords() {
            for (const storeName of GUEST_STORES) {
                if (!db.objectStoreNames.contains(storeName)) continue;
                await new Promise((resolve, reject) => {
                    const tx = db.transaction(storeName, 'readwrite');
                    const store = tx.objectStore(storeName);
                    const req = store.getAll();
                    req.onsuccess = () => req.result.forEach(record => {
                        if (record.schoolId === GUEST_SCHOOL.schoolId || record.schoolName === GUEST_SCHOOL.schoolName) store.delete(record[store.keyPath]);
                    });
                    tx.oncomplete = resolve;
                    tx.onerror = () => reject(tx.error);
                    tx.onabort = () => reject(tx.error);
                });
            }
        }

        async function seedGuestRecords() {
            const schoolName = GUEST_SCHOOL.schoolName;
            const classes = ['الأول الابتدائي / 1','الثاني الابتدائي / 1','الثالث الابتدائي / 1'];
            const school = { ...GUEST_SCHOOL, roleControl: 'full', schoolType: 'government', setupComplete: true, status: 'active', stages: ['ابتدائي'], registeredAt: new Date().toISOString() };
            await dbOperation('schools', 'readwrite', s => s.put(school));
            const classRecords = classes.map((className, i) => ({ classId: `demo-class-${i+1}`, schoolName, className, stage: 'ابتدائي', grade: i+1 }));
            for (const row of classRecords) await dbOperation('classes','readwrite',s=>s.put(row));
            const names = ['آدم محمد','ليلى أحمد','عمر محمود','مريم علي','يوسف حسن','نور خالد','سلمى إبراهيم','زياد مصطفى','ملك سامي'];
            const students = names.map((name,i)=>({ studentId: 90001+i, schoolName, schoolId: GUEST_SCHOOL.schoolId, name, studentName:name, className:classes[i%3], classId:`demo-class-${i%3+1}`, grade: i%3+1, stage:'ابتدائي', studentCode:`D${i+1}` }));
            for (const row of students) await dbOperation('students','readwrite',s=>s.put(row));
            for (const [i,name] of ['أحمد المعلم','سارة المعلمة'].entries()) await dbOperation('teachers','readwrite',s=>s.put({teacherId:99001+i,schoolName,name,subject:i?'اللغة العربية':'الرياضيات',classIds:classRecords.map(c=>c.classId)}));
            for (let i=0;i<students.length;i++) {
                await dbOperation('grades','readwrite',s=>s.put({id:98001+i,schoolName,studentId:students[i].studentId,studentName:students[i].name,className:students[i].className,subject:'الرياضيات',grade:80+(i%20),maxGrade:100,semester:'الفصل الأول',date:new Date().toISOString().slice(0,10)}));
                for(let d=1;d<=3;d++) await dbOperation('attendance','readwrite',s=>s.put({recordId:97000+i*3+d,schoolName,studentId:students[i].studentId,studentName:students[i].name,className:students[i].className,date:new Date(Date.now()-d*86400000).toISOString().slice(0,10),status:d===2&&i%4===0?'absent':'present'}));
            }
            for (const [i,c] of classRecords.entries()) for(let day=0;day<5;day++) await dbOperation('timetable','readwrite',s=>s.put({id:96000+i*5+day,schoolName,className:c.className,dayOfWeek:day,period:1,subject:day%2?'اللغة العربية':'الرياضيات',teacherName:day%2?'سارة المعلمة':'أحمد المعلم'}));
        }

        async function enterAsGuest() {
            if (!db) { showToast('جاري تحميل قاعدة البيانات...', 'warning'); return; }
            try {
                await clearGuestRecords();
                await seedGuestRecords();
                currentUser = { ...GUEST_SCHOOL, accountType:'system_manager', accountId:'guest-demo', username:'guest', name:'مدير المدرسة التجريبية', isGuest:true };
                await showLoginSuccess();
            } catch (error) { console.error('Guest demo setup failed', error); showToast('تعذر تجهيز النسخة التجريبية', 'error'); }
        }

        async function resetGuestDemo() {
            if (!currentUser?.isGuest) return;
            await enterAsGuest();
        }

        function leaveGuestForSignup() {
            currentUser = null;
            document.getElementById('demoBanner').style.display = 'none';
            document.getElementById('appContainer').classList.remove('active');
            document.getElementById('loginScreen').style.display = 'flex';
            document.getElementById('loginForm').reset();
            selectLoginRole('system_manager');
        }

        async function loginCentralAdmin(email, password) {
            try {
                const { user, profile } = await window.megaSchoolCloud.signInCentral(email, password);
                currentUser = {
                    schoolName: null,
                    schoolId: null,
                    accountType: 'central_admin',
                    accountId: user.uid,
                    username: user.email,
                    name: profile.displayName || user.email,
                    permissions: profile.permissions || { view: true, edit: true, reports: true, sensitive: true }
                };
                document.getElementById('loginScreen').style.display = 'none';
                document.getElementById('appContainer').classList.remove('active');
                document.getElementById('adminUserLabel').textContent = currentUser.name;
                document.getElementById('centralApp').classList.add('active');
                loadTheme();
                await centralShowPage('overview');
            } catch (error) {
                console.error('Central admin Firebase sign-in failed', error);
                showToast('تعذر الدخول. تحقق من البريد وكلمة المرور وأن الحساب مهيأ للإدارة المركزية.', 'error');
            }
        }

        async function centralLogout() {
            cleanupRealtimeSchoolUI();
            if (!userSnapshot?.isGuest && window.megaSchoolFirebase?.auth?.currentUser) {
                try {
                    await window.megaSchoolCloud.signOut();
                } catch (error) {
                    console.error('Central admin Firebase sign-out failed', error);
                    showToast('تعذر إنهاء جلسة Firebase بالكامل', 'warning');
                }
            }
            currentUser = null;
            window.updateFirebaseSyncStatus?.();
            document.getElementById('centralApp').classList.remove('active');
            document.getElementById('loginScreen').style.display = 'flex';
            applyLoginNightBg();
            document.getElementById('loginForm').reset();
            currentLogoData = null;
            selectLoginRole('central_admin');
        }

        async function showLoginSuccess() {
            document.getElementById('loginScreen').style.display = 'none';
            document.getElementById('appContainer').classList.add('active');
            document.body.classList.toggle('teacher-role', currentUser.accountType === 'teacher');
            document.getElementById('sidebarSchoolName').textContent = currentUser.isGuest ? `${currentUser.schoolName} (Demo)` : currentUser.schoolName;
            document.getElementById('demoBanner').style.display = currentUser.isGuest ? 'flex' : 'none';
            const roleNames = {
                'system_manager': 'مدير المدرسة',
                'administrator': 'الناظر',
                'teacher': 'المعلم',
                'parent': 'ولي الأمر'
            };
            document.getElementById('userRole').textContent = roleNames[currentUser.accountType] || currentUser.accountType;
            document.getElementById('userName').textContent = currentUser.name || currentUser.username || currentUser.schoolName;
            document.getElementById('userAvatar').textContent = currentUser.schoolName.charAt(0);

            loadTheme();
            attachRealtimeSchoolUI();

            const school = await dbOperation('schools', 'readonly', store => store.get(currentUser.schoolName));
            currentUser.schoolPermissionSettings = school?.permissionSettings || {};
            if (school && school.logo) {
                const logoImg = document.getElementById('schoolLogoImg');
                logoImg.src = school.logo;
                logoImg.style.display = 'block';
            }

            // Unified permission-based UI controls
            const addClassBtn = document.getElementById('addClassBtn');
            const addStudentBtn = document.getElementById('addStudentBtn');
            const addTeacherBtn = document.getElementById('addTeacherBtn');
            const settingsNavItem = document.getElementById('settingsNavItem');
            const resetAttendanceCard = document.getElementById('resetAttendanceCard');
            const permissionsNavItem = document.getElementById('permissionsNavItem');
            const teachersNavItem = document.getElementById('teachersNavItem');
            const gradesNavItem = document.getElementById('gradesNavItem');
            const timetableNavItem = document.getElementById('timetableNavItem');
            const incidentsNavItem = document.getElementById('incidentsNavItem');
            const reportsNavItem = document.getElementById('reportsNavItem');
            const notificationsNavItem = document.getElementById('notificationsNavItem');
            const calendarNavItem = document.getElementById('calendarNavItem');
            const studentsNavItem = document.getElementById('studentsNavItem');
            const classesNavItem = document.getElementById('classesNavItem');
            const stagesNavItem = document.getElementById('stagesNavItem');
            const schoolInfoNavItem = document.getElementById('schoolInfoNavItem');
            const searchNavItem = document.getElementById('searchNavItem');
            const absenceNavItem = document.getElementById('absenceNavItem');
            const achievementsNavItem = document.getElementById('achievementsNavItem');
            const communicationNavItem = document.getElementById('communicationNavItem');
            const teacherProfileNavItem = document.getElementById('teacherProfileNavItem');
            const dashboardMenuGrid = document.getElementById('dashboardMenuGrid');

            // Set visibility based on permissions
            const setDisplay = (el, show) => { if (el) el.style.display = show ? 'flex' : 'none'; };
            const setBlock = (el, show) => { if (el) el.style.display = show ? 'block' : 'none'; };

            setDisplay(addClassBtn, hasPermission(PERMISSIONS.ADD_CLASS));
            setDisplay(addStudentBtn, hasPermission(PERMISSIONS.ADD_STUDENT));
            setDisplay(addTeacherBtn, hasPermission(PERMISSIONS.ADD_TEACHER));
            setDisplay(settingsNavItem, hasPermission(PERMISSIONS.MANAGE_SETTINGS));
            setBlock(resetAttendanceCard, hasPermission(PERMISSIONS.RESET_ATTENDANCE));
            setDisplay(permissionsNavItem, hasPermission(PERMISSIONS.MANAGE_SETTINGS));
            setDisplay(teachersNavItem, hasPermission(PERMISSIONS.VIEW_TEACHERS));
            setDisplay(gradesNavItem, hasPermission(PERMISSIONS.VIEW_GRADES));
            setDisplay(timetableNavItem, hasPermission(PERMISSIONS.VIEW_TIMETABLE));
            setDisplay(incidentsNavItem, hasPermission(PERMISSIONS.VIEW_INCIDENTS));
            setDisplay(reportsNavItem, hasPermission(PERMISSIONS.VIEW_REPORTS));
            setDisplay(notificationsNavItem, hasPermission(PERMISSIONS.VIEW_NOTIFICATIONS));
            setDisplay(calendarNavItem, hasPermission(PERMISSIONS.VIEW_ATTENDANCE));
            setDisplay(document.getElementById('ministryNavItem'), currentUser.accountType === 'parent');
            setDisplay(studentsNavItem, hasPermission(PERMISSIONS.VIEW_STUDENTS));
            setDisplay(classesNavItem, hasPermission(PERMISSIONS.VIEW_CLASSES));
            setDisplay(stagesNavItem, hasPermission(PERMISSIONS.VIEW_CLASSES));
            setDisplay(schoolInfoNavItem, hasPermission(PERMISSIONS.VIEW_CLASSES));
            setDisplay(searchNavItem, hasPermission(PERMISSIONS.VIEW_STUDENTS));
            setDisplay(absenceNavItem, hasPermission(PERMISSIONS.VIEW_ATTENDANCE));
            setDisplay(achievementsNavItem, hasPermission(PERMISSIONS.VIEW_STUDENTS));
            setDisplay(communicationNavItem, hasPermission(PERMISSIONS.VIEW_STUDENTS));
            setDisplay(teacherProfileNavItem, currentUser.accountType === 'teacher');

            // Hide achievements and profile from admin menus
            if (['system_manager', 'administrator'].includes(currentUser.accountType)) {
                setDisplay(achievementsNavItem, false);
                setDisplay(teacherProfileNavItem, false);
                setDisplay(notificationsNavItem, false);
            }

            if (currentUser.accountType === 'teacher') {
                const allowed = ['dashboard', 'students', 'classes', 'absence', 'grades', 'timetable',
                    'incidents', 'achievements', 'communication', 'search', 'teacherProfile'];
                document.querySelectorAll('.nav-item').forEach(item => {
                    item.style.display = allowed.includes(item.dataset.page) ? 'flex' : 'none';
                });
                const mobileAllowed = ['dashboard', 'absence', 'students', 'incidents'];
                document.querySelectorAll('.mobile-nav-item').forEach((item, index) => {
                    const onclick = item.getAttribute('onclick') || '';
                    const pageMatch = onclick.match(/showPage\('([^']+)'\)/);
                    const show = pageMatch ? mobileAllowed.includes(pageMatch[1]) : true;
                    item.style.display = show ? 'flex' : 'none';
                });
                const teacherCards = ['students', 'classes', 'absence', 'incidents', 'search', 'grades',
                    'timetable', 'achievements', 'communication', 'teacherProfile'];
                if (dashboardMenuGrid) {
                    dashboardMenuGrid.querySelectorAll('.menu-card').forEach(card => {
                        const onclick = card.getAttribute('onclick') || '';
                        const pageMatch = onclick.match(/showPage\('([^']+)'\)/);
                        card.style.display = pageMatch && teacherCards.includes(pageMatch[1]) ? '' : 'none';
                    });
                }
                const gradeSaveBtn = document.querySelector('#gradesInputCard button');
                if (gradeSaveBtn) gradeSaveBtn.style.display = 'inline-flex';
                const copyBtn = Array.from(document.querySelectorAll('#timetablePage .btn'))
                    .find(btn => btn.textContent.includes('نسخ من فصل'));
                if (copyBtn) copyBtn.style.display = 'none';
            }

            // Admin dashboard cleanup: hide achievements and profile cards
            if (['system_manager', 'administrator'].includes(currentUser.accountType)) {
                if (dashboardMenuGrid) {
                    dashboardMenuGrid.querySelectorAll('.menu-card').forEach(card => {
                        const onclick = card.getAttribute('onclick') || '';
                        if (onclick.includes("showPage('achievements')")) {
                            card.style.display = 'none';
                        }
                    });
                }
            }

            // Dashboard menu cards
            if (dashboardMenuGrid) {
                const cards = dashboardMenuGrid.querySelectorAll('.menu-card');
                cards.forEach(card => {
                    const onclick = card.getAttribute('onclick') || '';
                    let show = true;
                    if (onclick.includes("showPage('schoolInfo')") || onclick.includes("showPage('stages')")) show = hasPermission(PERMISSIONS.VIEW_CLASSES);
                    else if (onclick.includes("showPage('classes')")) show = hasPermission(PERMISSIONS.VIEW_CLASSES);
                    else if (onclick.includes("showPage('students')")) show = hasPermission(PERMISSIONS.VIEW_STUDENTS);
                    else if (onclick.includes("showPage('absence')")) show = hasPermission(PERMISSIONS.VIEW_ATTENDANCE);
                    else if (onclick.includes("showPage('incidents')")) show = hasPermission(PERMISSIONS.VIEW_INCIDENTS);
                    else if (onclick.includes("showPage('search')")) show = hasPermission(PERMISSIONS.VIEW_STUDENTS);
                    else if (onclick.includes("showPage('calendar')")) show = hasPermission(PERMISSIONS.VIEW_ATTENDANCE);
                    else if (onclick.includes("showPage('reports')")) show = hasPermission(PERMISSIONS.VIEW_REPORTS);
                    card.style.display = show ? '' : 'none';
                });
            }

            if (currentUser.accountType === 'parent') {
                // ولي الأمر يتابع أبناءه فقط؛ لا نعرض له أدوات الإدارة أو صفحات
                // داخلية حتى لو حاول الوصول إليها من رابط/زر قديم.
                const allowed = ['dashboard', 'absence', 'grades', 'exams', 'timetable', 'ministry', 'incidents', 'communication'];
                document.querySelectorAll('.nav-item').forEach(item => {
                    item.style.display = allowed.includes(item.dataset.page) ? 'flex' : 'none';
                });
                const parentLabels = {
                    dashboard: 'لوحة التحكم', absence: 'الحضور والغياب',
                    grades: 'الدرجات والتقييمات', exams: 'الامتحانات والنتائج',
                    timetable: 'جدول الحصص', ministry: 'تقييمات ومواد الوزارة',
                    incidents: 'المشاكل والطلبات', communication: 'المحادثات'
                };
                Object.entries(parentLabels).forEach(([page, label]) => {
                    const item = document.querySelector(`.nav-item[data-page="${page}"] .nav-label`);
                    if (item) item.textContent = label;
                });
                document.querySelectorAll('.mobile-nav-item').forEach(item => {
                    item.style.display = item.dataset.page === 'dashboard' || item.dataset.page === 'absence' || item.dataset.action === 'toggle-sidebar' ? 'flex' : 'none';
                });
                if (dashboardMenuGrid) dashboardMenuGrid.style.display = 'none';
                document.getElementById('studentsPageHeading').textContent = 'أبنائي';
                document.getElementById('attendancePageHeading').textContent = 'الحضور والغياب';
                document.getElementById('addStudentBtn').style.display = 'none';
                document.querySelector('#gradesInputCard h3').textContent = 'درجات وتقييمات الابن';
                document.querySelector('#gradesInputCard button').style.display = 'none';
                ['gradeClassFilter', 'gradeSubjectFilter'].forEach(id => {
                    const input = document.getElementById(id);
                    if (input) input.style.display = 'none';
                });
                ['importAttendanceBtn', 'exportAttendanceBtn'].forEach(id => {
                    const button = document.getElementById(id);
                    if (button) button.style.display = 'none';
                });
                ['parentAttendanceFrom', 'parentAttendanceTo'].forEach(id => {
                    const input = document.getElementById(id);
                    if (input) input.style.display = '';
                });
                document.querySelector('#timetablePage .page-header h2').textContent = 'جدول الحصص';
                const timetableButtons = document.querySelectorAll('#timetablePage .page-header button');
                timetableButtons.forEach(button => {
                    if (!button.textContent.includes('طباعة')) button.style.display = 'none';
                });
                const achievementAdd = document.getElementById('addAchievementBtn');
                if (achievementAdd) achievementAdd.style.display = 'none';
                applyParentPortalUI();
                configureParentReportsPage();
                if (currentUser.parentCode) {
                    document.getElementById('userName').textContent = `${currentUser.name || ''} (${currentUser.parentCode})`;
                }
            }

            await applyConfiguredPermissionsUI();

            document.getElementById('absenceDate').value = new Date().toISOString().split('T')[0];
            notifications = [];
            if (currentUser.accountType === 'parent') {
                const children = await getParentChildren();
                if (children.length) currentUser.selectedChildId = Number(children[0].studentId);
                currentUser.parentShowAll = false;
                await renderParentChildSelector();
            }
            updateFilters();
            updateSchoolNotificationBadge();
            showPage('dashboard');
        }

        async function logout() {
            const userSnapshot = currentUser ? { ...currentUser } : null;
            currentUser = null;
            document.getElementById('demoBanner').style.display = 'none';
            window.updateFirebaseSyncStatus?.();
            if (window.megaSchoolFirebase?.auth?.currentUser) {
                await window.megaSchoolCloud.signOut().catch(error => console.warn('Firebase sign-out failed', error));
            }
            document.getElementById('parentGlobalChildBar').style.display = 'none';
            document.getElementById('parentRequestsContent').style.display = 'none';
            document.getElementById('parentRequestsContent').innerHTML = '';
            document.getElementById('parentAttendanceCalendar').innerHTML = '';
            document.querySelector('#incidentsPage .page-header h2').textContent = 'إدارة المشاكل';
            document.getElementById('loginScreen').style.display = 'flex';
            applyLoginNightBg();
            document.getElementById('appContainer').classList.remove('active');
            document.getElementById('loginForm').reset();
            document.getElementById('dashboardMenuGrid').style.display = '';
            document.getElementById('parentChildBar').style.display = 'none';
            document.getElementById('studentsPageHeading').textContent = 'قائمة الطلاب';
            document.getElementById('attendancePageHeading').textContent = 'تسجيل الغياب';
            document.getElementById('addStudentBtn').style.display = '';
            document.querySelector('#gradesInputCard h3').textContent = 'إدخال الدرجات';
            document.querySelector('#gradesInputCard button').style.display = '';
            ['gradeClassFilter', 'gradeSubjectFilter', 'importAttendanceBtn', 'exportAttendanceBtn', 'parentAttendanceFrom', 'parentAttendanceTo'].forEach(id => {
                const input = document.getElementById(id);
                if (input) input.style.display = '';
            });
            const navLabels = {
                students: 'الطلاب', absence: 'الحضور', grades: 'الدرجات والتقييمات',
                exams: 'الامتحانات والنتائج', timetable: 'جدول الحصص', incidents: 'المشاكل',
                ministry: 'تقييمات ومواد الوزارة', achievements: 'الإنجازات', communication: 'المحادثات', reports: 'التقارير'
            };
            Object.entries(navLabels).forEach(([page, label]) => {
                const item = document.querySelector(`.nav-item[data-page="${page}"] .nav-label`);
                if (item) item.textContent = label;
            });
            document.querySelectorAll('#timetablePage .page-header button, #timetablePage .page-header select').forEach(item => item.style.display = '');
            const achievementAdd = document.getElementById('addAchievementBtn');
            if (achievementAdd) achievementAdd.style.display = '';
            restoreDefaultReportsPage();
            if (parentCommunicationTemplate !== null) {
                const panel = document.getElementById('commClassesPanel');
                if (panel) panel.innerHTML = parentCommunicationTemplate;
                parentCommunicationTemplate = null;
            }
            resetParentPortalUI();
            currentLogoData = null;
            document.querySelectorAll('.nav-item').forEach(item => { item.style.display = 'flex'; });
            document.querySelectorAll('.mobile-nav-item').forEach(item => { item.style.display = 'flex'; });
            selectLoginRole('central_admin');
            if (userSnapshot?.schoolName && userSnapshot?.accountType) {
                await addAuditLog('LOGOUT', userSnapshot.schoolName, { accountType: userSnapshot.accountType, username: userSnapshot.username }, userSnapshot);
            }
        }

        function toggleSidebar() {
            const sidebar = document.getElementById('sidebar');
            const mainContent = document.getElementById('mainContent');
            const isMobile = window.innerWidth < 769;
            
            if (isMobile) {
                // Mobile: open/close as sliding overlay
                sidebar.classList.toggle('open');
                mainContent.classList.toggle('sidebar-open');
                const backdrop = document.getElementById('sidebarBackdrop');
                if (backdrop) backdrop.classList.toggle('active');
            } else {
                // Desktop: collapse/expand sidebar
                sidebar.classList.toggle('collapsed');
                if (sidebar.classList.contains('collapsed')) {
                    mainContent.style.marginRight = '70px';
                } else {
                    mainContent.style.marginRight = '260px';
                }
            }
        }

        const WIZARD_STEPS = [
            { n: 1, label: 'المعلومات الأساسية', icon: '🏫' },
            { n: 2, label: 'الموقع', icon: '📍' },
            { n: 3, label: 'مبنى المدرسة', icon: '🏢' },
            { n: 4, label: 'المراحل التعليمية', icon: '🎓' },
            { n: 5, label: 'المعلمون', icon: '👨‍🏫' }
        ];

        function renderWizardSteps() {
            document.getElementById('wizardSteps').innerHTML = WIZARD_STEPS.map(step => {
                const state = step.n === currentSetupStep ? 'active' : (step.n < currentSetupStep ? 'done' : '');
                return `<div class="wizard-step-dot ${state}">
                    <span class="dot-index">${step.n < currentSetupStep ? '✓' : step.n}</span>
                    <span>${step.icon} ${step.label}</span>
                </div>`;
            }).join('');
            document.getElementById('wizardProgressBar').style.width = `${(currentSetupStep / WIZARD_STEPS.length) * 100}%`;
            document.getElementById('wizardBackBtn').style.display = currentSetupStep === 1 ? 'none' : 'flex';
            const nextBtn = document.getElementById('wizardNextBtn');
            nextBtn.innerHTML = currentSetupStep === WIZARD_STEPS.length
                ? '<span data-i18n="wizard.confirmInformation">تأكيد المعلومات</span>'
                : '<span data-i18n="wizard.next">التالي</span> <span class="dir-arrow" aria-hidden="true">←</span>';
            window.i18n.applyDom(nextBtn);
        }

        function showWizardStep(step) {
            currentSetupStep = step;
            for (let i = 1; i <= 6; i++) {
                document.getElementById('wizardStep' + i)?.classList.toggle('active', i === step);
            }
            document.getElementById('wizardFooter').style.display = step === 6 ? 'none' : 'flex';
            renderWizardSteps();
        }

        function setFieldError(id, message) {
            const el = document.getElementById(id);
            if (el) {
                el.textContent = message || '';
                el.classList.toggle('show', !!message);
            }
        }

        function classSlug(text) {
            return String(text || '')
                .trim()
                .replace(/[\s_]+/g, '-')
                .replace(/[^\p{L}\p{N}-]/gu, '')
                .toLowerCase() || 'class';
        }

        function buildClassId(record = {}, used = null) {
            const stage = classSlug(record.stage || 'stage');
            const grade = classSlug(record.grade ?? '0');
            const name = classSlug(record.className);
            const base = `${stage}-${grade}-${name}`;
            if (!used) return base;
            let candidate = base;
            let counter = 1;
            while (used.has(candidate)) candidate = `${base}-${++counter}`;
            used.add(candidate);
            return candidate;
        }

        function classLabel(cls) {
            if (!cls) return '';
            const stage = STAGE_LABELS[cls.stage] || cls.stage || '';
            return [stage, cls.grade, cls.className].filter(value => value !== undefined && value !== null && value !== '').join(' / ');
        }

        async function syncSchoolStagesFromClasses(schoolName) {
            const [school, allClasses] = await Promise.all([
                dbOperation('schools', 'readonly', store => store.get(schoolName)),
                dbOperation('classes', 'readonly', store => store.getAll())
            ]);
            if (!school || !Array.isArray(allClasses)) {
                throw new Error('تعذر تحديث المراحل التعليمية من الفصول المحفوظة');
            }
            const classes = allClasses.filter(cls => cls.schoolName === schoolName);
            const stages = new Map();
            for (const entry of Array.isArray(school.stages) ? school.stages : []) {
                const stage = typeof entry === 'string' ? entry : entry?.stage;
                if (stage) {
                    stages.set(stage, {
                        ...(typeof entry === 'object' ? entry : {}),
                        stage,
                        grades: Array.isArray(entry?.grades) ? entry.grades.map(grade => ({ ...grade })) : []
                    });
                }
            }
            for (const cls of classes) {
                if (cls.stage && !stages.has(cls.stage)) {
                    stages.set(cls.stage, { stage: cls.stage, grades: [] });
                }
            }

            for (const [stageKey, stage] of stages) {
                const gradeKeys = new Set([
                    ...stage.grades.map(grade => String(grade.grade ?? '')),
                    ...classes.filter(cls => cls.stage === stageKey).map(cls => String(cls.grade ?? ''))
                ]);
                stage.grades = [...gradeKeys].map(gradeKey => ({
                    ...(stage.grades.find(item => String(item.grade ?? '') === gradeKey) || {}),
                    grade: gradeKey,
                    classes: Math.max(
                        stage.grades.find(item => String(item.grade ?? '') === gradeKey)?.classes || 0,
                        classes.filter(cls => cls.stage === stageKey && String(cls.grade ?? '') === gradeKey).length
                    )
                }));
            }

            school.stages = [...stages.values()];
            school.updatedAt = new Date().toISOString();
            const saved = await dbOperation('schools', 'readwrite', store => store.put(school));
            if (saved === null || saved === undefined) {
                throw new Error('تعذر حفظ تحديث المراحل التعليمية');
            }
        }

        let schoolClassCache = [];

        async function refreshSchoolClasses(schoolName = currentUser?.schoolName) {
            const classes = await dbOperation('classes', 'readonly', store => store.getAll()) || [];
            schoolClassCache = classes.filter(cls => cls.schoolName === schoolName);
            return schoolClassCache;
        }

        function classById(classId, schoolName = currentUser?.schoolName) {
            return schoolClassCache.find(cls => cls.classId === classId && (!schoolName || cls.schoolName === schoolName))
                || null;
        }

        function classOptionsHtml(classes, { includeAll = false, allLabel = 'جميع الفصول', selected = '' } = {}) {
            const head = includeAll ? `<option value="">${escapeHTML(allLabel)}</option>` : '<option value="">اختر الفصل</option>';
            return head + (classes || [])
                .map(cls => `<option value="${escapeHTML(cls.classId)}" ${cls.classId === selected ? 'selected' : ''}>${escapeHTML(classLabel(cls))}</option>`)
                .join('');
        }

        // Records store classId; the className fallback keeps legacy records working.
        function recordClassId(record) {
            if (!record) return null;
            if (record.classId) return record.classId;
            const cls = schoolClassCache.find(item =>
                item.className === record.className && item.schoolName === record.schoolName
                && (!record.stage || item.stage === record.stage)
                && (record.grade === undefined || record.grade === null || record.grade === '' || String(item.grade) === String(record.grade)));
            return cls?.classId || null;
        }

        function inClass(record, classId) {
            if (!classId) return true;
            const recordId = recordClassId(record);
            if (recordId) return recordId === classId;
            return record.className === classId;
        }

        async function migrateClassReferences() {
            const legacyMap = Array.isArray(window.__legacyClassMap) ? window.__legacyClassMap : [];
            window.__legacyClassMap = [];
            if (!legacyMap.length) return;
            const stores = [
                ['students', 'studentId'],
                ['attendance', 'recordId'],
                ['grades', 'id'],
                ['timetable', 'id']
            ];
            for (const [storeName, keyName] of stores) {
                if (!db.objectStoreNames.contains(storeName)) continue;
                const records = await dbOperation(storeName, 'readonly', store => store.getAll()) || [];
                for (const record of records) {
                    if (record.classId) continue;
                    const match = legacyMap.find(item =>
                        item.schoolName === (record.schoolName || '')
                        && item.className === (record.className || '')
                        && (!record.stage || item.stage === record.stage)
                        && (record.grade === undefined || record.grade === null || record.grade === '' || String(item.grade) === String(record.grade)));
                    if (!match) continue;
                    await dbOperation(storeName, 'readwrite', store => store.put({ ...record, classId: match.classId }));
                }
            }
        }

        async function attachClassToRecord(storeName, keyName, record, classId) {
            if (!record || !classId) return record;
            const cls = classById(classId);
            const updated = { ...record, classId, className: cls?.className || record.className };
            await dbOperation(storeName, 'readwrite', store => store.put(updated));
            return updated;
        }

        function validateWizardStep(step) {
            let valid = true;
            if (step === 1) {
                const name = document.getElementById('suSchoolName').value.trim();
                setFieldError('errSuSchoolName', name ? '' : 'اسم المدرسة مطلوب');
                if (!name) valid = false;
            }
            if (step === 2) {
                const gov = document.getElementById('suGovernorate').value;
                const city = document.getElementById('suCity').value.trim();
                const address = document.getElementById('suAddress').value.trim();
                setFieldError('errSuGovernorate', gov ? '' : 'اختر المحافظة');
                setFieldError('errSuCity', city ? '' : 'المدينة / المركز مطلوب');
                setFieldError('errSuAddress', address ? '' : 'العنوان مطلوب');
                if (!gov || !city || !address) valid = false;
            }
            if (step === 3) {
                const floors = Number(document.getElementById('suFloors').value);
                const rooms = Number(document.getElementById('suClassrooms').value);
                setFieldError('errSuFloors', Number.isInteger(floors) && floors > 0 ? '' : 'أدخل عدد الأدوار');
                setFieldError('errSuClassrooms', Number.isInteger(rooms) && rooms > 0 ? '' : 'أدخل عدد الفصول');
                if (!Number.isInteger(floors) || floors < 1 || !Number.isInteger(rooms) || rooms < 1) valid = false;
            }
            if (step === 4) {
                const stages = collectSetupStages();
                const err = document.getElementById('errStages');
                const hasStages = Object.keys(stages).length > 0;
                if (err) {
                    err.textContent = hasStages ? '' : 'اختر مرحلة واحدة على الأقل';
                    err.classList.toggle('show', !hasStages);
                }
                if (!hasStages) valid = false;
                else {
                    for (const [stageKey, data] of Object.entries(stages)) {
                        const total = data.grades.reduce((sum, grade) => sum + (Number(grade.classes) || 0), 0);
                        if (total < 1) {
                            if (err) {
                                err.textContent = `حدد عدد الفصول في ${STAGE_LABELS[stageKey] || stageKey}`;
                                err.classList.add('show');
                            }
                            valid = false;
                            break;
                        }
                    }
                }
            }
            if (step === 5) {
                const used = new Set();
                for (const teacher of collectSetupTeachers()) {
                    if (!isStrongPassword(teacher.password)) {
                        showToast(`كلمة مرور المعلم «${teacher.name}» يجب أن تكون 8 أحرف على الأقل وتحتوي على حرف ورقم ورمز`, 'error');
                        return false;
                    }
                    const username = String(teacher.username || '').trim().toLowerCase();
                    if (!username) continue;
                    if (used.has(username)) {
                        showToast(`اسم المستخدم «${teacher.username}» مكرر في قائمة المعلمين`, 'error');
                        return false;
                    }
                    used.add(username);
                }
            }
            return valid;
        }

        function collectSetupStages() {
            const stages = {};
            document.querySelectorAll('#wizardStep4 input[data-stage]').forEach(box => {
                if (!box.checked) return;
                const key = box.dataset.stage;
                const grades = [];
                document.querySelectorAll(`[data-grade-stage="${key}"]`).forEach(input => {
                    const count = Number(input.value) || 0;
                    if (count > 0) grades.push({ grade: input.dataset.grade, classes: count });
                });
                stages[key] = { stage: key, grades };
            });
            return stages;
        }

        function toggleStage(stageKey, checked) {
            document.getElementById('tglStage_' + stageKey)?.classList.toggle('checked', checked);
            const container = document.getElementById('stageGradesContainer');
            const existing = document.getElementById('stageBlock_' + stageKey);
            if (!checked) {
                existing?.remove();
                return;
            }
            if (existing) return;
            const limit = STAGE_GRADE_LIMITS[stageKey] || 3;
            const rows = Array.from({ length: limit }, (_, i) => `
                <div class="grade-row">
                    <span>Grade ${i + 1}</span>
                    <input type="number" min="0" max="20" value="0" class="field-input"
                           data-grade-stage="${stageKey}" data-grade="${i + 1}" placeholder="عدد الفصول">
                </div>`).join('');
            container.insertAdjacentHTML('beforeend', `
                <div class="stage-block" id="stageBlock_${stageKey}">
                    <div class="stage-block-title">
                        <span>${STAGE_LABELS[stageKey] || stageKey}</span>
                        <button type="button" class="btn btn-danger btn-small" onclick="toggleStage('${stageKey}', false)">إزالة</button>
                    </div>
                    ${rows}
                </div>`);
        }

        function addSetupTeacherRow(teacher = null) {
            const list = document.getElementById('setupTeachersList');
            const options = Object.entries(STAGE_LABELS).map(([key, label]) =>
                `<option value="${key}" ${teacher?.stage === key ? 'selected' : ''}>${label}</option>`).join('');
            const subjects = ['رياضيات', 'علوم', 'لغة عربية', 'لغة إنجليزية', 'تاريخ', 'جغرافيا', 'فيزياء', 'كيمياء', 'أحياء', 'تربية الفنية', 'التربية الإسلامية', 'حاسوب', 'رياض أطفال'];
            const subjectOptions = subjects.map(s => `<option value="${s}" ${teacher?.subject === s ? 'selected' : ''}>${s}</option>`).join('');
            list.insertAdjacentHTML('beforeend', `
                <div class="teacher-row">
                    <div>
                        <label class="field-label">Name</label>
                        <input type="text" class="field-input" data-tf="name" value="${escapeHTML(teacher?.name || '')}" placeholder="اسم المعلم">
                    </div>
                    <div>
                        <label class="field-label">Teacher ID</label>
                        <input type="text" class="field-input" data-tf="code" value="${escapeHTML(teacher?.code || '')}" placeholder="T-001">
                    </div>
                    <div>
                        <label class="field-label">Username — اسم المستخدم</label>
                        <input type="text" class="field-input" data-tf="username" value="${escapeHTML(teacher?.username || '')}" placeholder="يُستخدم لدخول المعلم" autocomplete="off">
                    </div>
                    <div>
                        <label class="field-label">Password — كلمة المرور</label>
                        <input type="password" class="field-input" data-tf="password" value="" placeholder="8 أحرف على الأقل مع حرف ورقم ورمز" autocomplete="new-password">
                    </div>
                    <div>
                        <label class="field-label">Subject</label>
                        <select class="field-select" data-tf="subject">${subjectOptions}</select>
                    </div>
                    <div>
                        <label class="field-label">Stage</label>
                        <select class="field-select" data-tf="stage">${options}</select>
                    </div>
                    <div>
                        <label class="field-label">Phone — رقم الهاتف</label>
                        <input type="tel" class="field-input" data-tf="phone" value="${escapeHTML(teacher?.phone || '')}" placeholder="01xxxxxxxxx">
                    </div>
                    <div>
                        <label class="field-label">Email — البريد الإلكتروني</label>
                        <input type="email" class="field-input" data-tf="email" value="${escapeHTML(teacher?.email || '')}" placeholder="teacher@example.com">
                    </div>
                    <button type="button" class="btn btn-danger btn-small" onclick="this.closest('.teacher-row').remove()">حذف</button>
                </div>`);
        }

        function collectSetupTeachers() {
            const teachers = [];
            document.querySelectorAll('#setupTeachersList .teacher-row').forEach(row => {
                const value = key => row.querySelector(`[data-tf="${key}"]`)?.value.trim() || '';
                const name = value('name');
                if (!name) return;
                teachers.push({
                    name,
                    code: value('code') || `T-${String(teachers.length + 1).padStart(3, '0')}`,
                    username: value('username'),
                    password: value('password'),
                    subject: value('subject'),
                    stage: value('stage'),
                    phone: value('phone'),
                    email: value('email')
                });
            });
            return teachers;
        }

        function readSetupForm() {
            return {
                schoolName: document.getElementById('suSchoolName').value.trim() || currentUser.schoolName,
                schoolType: document.getElementById('suSchoolType').value,
                phone: document.getElementById('suPhone').value.trim(),
                email: document.getElementById('suEmail').value.trim(),
                logo: document.getElementById('setupLogoPreview')?.dataset.value || null,
                image: document.getElementById('setupImagePreview')?.dataset.value || null,
                location: {
                    governorate: document.getElementById('suGovernorate').value,
                    city: document.getElementById('suCity').value.trim(),
                    address: document.getElementById('suAddress').value.trim(),
                    lat: parseFloat(document.getElementById('suLat').value) || null,
                    lng: parseFloat(document.getElementById('suLng').value) || null
                },
                building: {
                    floors: Number(document.getElementById('suFloors').value) || 0,
                    classrooms: Number(document.getElementById('suClassrooms').value) || 0,
                    labs: Number(document.getElementById('suLabs').value) || 0,
                    playgrounds: Number(document.getElementById('suPlaygrounds').value) || 0,
                    library: document.getElementById('suLibrary').checked,
                    computerLab: document.getElementById('suComputerLab').checked,
                    medicalRoom: document.getElementById('suMedicalRoom').checked,
                    theater: document.getElementById('suTheater').checked,
                    otherFacilities: document.getElementById('suOtherFacilities').value.trim()
                },
                stages: collectSetupStages(),
                teachers: collectSetupTeachers()
            };
        }

        function applySetupFormToUI(school) {
            document.getElementById('suSchoolName').value = school.schoolName || '';
            document.getElementById('suSchoolCode').value = school.schoolId || '';
            document.getElementById('suSchoolType').value = school.schoolType || 'government';
            document.getElementById('suPhone').value = school.phone || '';
            document.getElementById('suEmail').value = school.email || '';
            const govSelect = document.getElementById('suGovernorate');
            if (!govSelect.options.length) {
                govSelect.innerHTML = '<option value="">اختر المحافظة</option>' +
                    GOVERNORATES.map(g => `<option value="${g}">${g}</option>`).join('');
            }
            const location = school.location || {};
            govSelect.value = location.governorate || '';
            document.getElementById('suCity').value = location.city || '';
            document.getElementById('suAddress').value = location.address || '';
            document.getElementById('suLat').value = location.lat ?? '';
            document.getElementById('suLng').value = location.lng ?? '';
            document.getElementById('suOpenMapBtn').style.display = location.lat && location.lng ? 'flex' : 'none';

            const building = school.building || {};
            document.getElementById('suFloors').value = building.floors ?? 1;
            document.getElementById('suClassrooms').value = building.classrooms ?? 1;
            document.getElementById('suLabs').value = building.labs ?? 0;
            document.getElementById('suPlaygrounds').value = building.playgrounds ?? 0;
            document.getElementById('suLibrary').checked = !!building.library;
            document.getElementById('suComputerLab').checked = !!building.computerLab;
            document.getElementById('suMedicalRoom').checked = !!building.medicalRoom;
            document.getElementById('suTheater').checked = !!building.theater;
            document.getElementById('suOtherFacilities').value = building.otherFacilities || '';
            ['suLibrary', 'suComputerLab', 'suMedicalRoom', 'suTheater'].forEach(id => {
                const box = document.getElementById(id);
                document.getElementById('tgl' + id.slice(2))?.classList.toggle('checked', box.checked);
            });

            document.getElementById('stageGradesContainer').innerHTML = '';
            document.querySelectorAll('#wizardStep4 input[data-stage]').forEach(box => { box.checked = false; });
            const stages = Array.isArray(school.stages) ? school.stages : [];
            for (const stage of stages) {
                const key = typeof stage === 'string' ? stage : stage.stage;
                const box = document.querySelector(`#wizardStep4 input[data-stage="${key}"]`);
                if (!box) continue;
                box.checked = true;
                toggleStage(key, true);
                const grades = (stage.grades || []).map(g => ({ grade: g.grade, classes: g.classes }));
                grades.forEach(grade => {
                    const input = document.querySelector(`[data-grade-stage="${key}"][data-grade="${grade.grade}"]`);
                    if (input) input.value = grade.classes;
                });
            }

            document.getElementById('setupTeachersList').innerHTML = '';
            const teachers = Array.isArray(school.setupTeachers) ? school.setupTeachers : [];
            if (teachers.length) teachers.forEach(teacher => addSetupTeacherRow(teacher));
            else addSetupTeacherRow();

            if (school.logo) setSetupPreview('setupLogoPreview', school.logo, 'شعار المدرسة');
            if (school.image) setSetupPreview('setupImagePreview', school.image, 'صورة المدرسة');
        }

        function setSetupPreview(previewId, dataUrl, alt) {
            const preview = document.getElementById(previewId);
            if (!preview) return;
            if (dataUrl) {
                preview.dataset.value = dataUrl;
                setImagePreview(preview, dataUrl, alt);
            } else {
                delete preview.dataset.value;
                preview.replaceChildren();
            }
        }

        function handleSetupLogo(input) {
            const file = input.files[0];
            if (!file) return;
            if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
                showToast('صيغة الصورة غير مدعومة', 'error');
                return;
            }
            if (file.size > 2 * 1024 * 1024) {
                showToast('حجم الصورة أكبر من 2MB', 'error');
                return;
            }
            const reader = new FileReader();
            reader.onload = async e => {
                const data = await resizeImage(e.target.result, 200, 200);
                setSetupPreview('setupLogoPreview', data, 'شعار المدرسة');
            };
            reader.readAsDataURL(file);
        }

        function handleSetupImage(input) {
            const file = input.files[0];
            if (!file) return;
            if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
                showToast('صيغة الصورة غير مدعومة', 'error');
                return;
            }
            if (file.size > 2 * 1024 * 1024) {
                showToast('حجم الصورة أكبر من 2MB', 'error');
                return;
            }
            const reader = new FileReader();
            reader.onload = async e => {
                const data = await resizeImage(e.target.result, 900, 600);
                setSetupPreview('setupImagePreview', data, 'صورة المدرسة');
            };
            reader.readAsDataURL(file);
        }

        function useGpsLocation() {
            const status = document.getElementById('gpsStatus');
            if (!navigator.geolocation) {
                status.textContent = 'المتصفح لا يدعم تحديد الموقع';
                return;
            }
            status.textContent = 'جارٍ تحديد موقعك...';
            navigator.geolocation.getCurrentPosition(
                position => {
                    document.getElementById('suLat').value = position.coords.latitude.toFixed(6);
                    document.getElementById('suLng').value = position.coords.longitude.toFixed(6);
                    status.textContent = '✅ تم تحديد الموقع بنجاح';
                    document.getElementById('suOpenMapBtn').style.display = 'flex';
                },
                error => {
                    status.textContent = `تعذر تحديد الموقع: ${error.message}`;
                },
                { enableHighAccuracy: true, timeout: 15000 }
            );
        }

const SCHOOL_SCOPED_STORES = [
    'classes', 'students', 'teachers', 'attendance', 'incidents', 'subjects',
    'grades', 'timetable', 'parents', 'notifications', 'auditLogs', 'activities',
    'rules', 'archivedTerms', 'accounts', 'parentProfiles', 'messages',
    'achievements', 'exams', 'examAttempts'
];

        async function renameSchool(oldName, newName, schoolId) {
            if (!newName || newName === oldName) return;
            const existing = await dbOperation('schools', 'readonly', store => store.get(newName));
            if (existing) throw new Error('يوجد اسم مدرسة مسجل بهذا الاسم');

            const school = await dbOperation('schools', 'readonly', store => store.get(oldName));
            if (!school) throw new Error('المدرسة غير موجودة');

            delete school.schoolName;
            await dbOperation('schools', 'readwrite', store => store.add({ ...school, schoolName: newName, updatedAt: new Date().toISOString() }));

            const classes = await dbOperation('classes', 'readonly', store => store.getAll()) || [];
            for (const record of classes.filter(item => item.schoolName === oldName)) {
                const payload = { ...record, schoolName: newName, schoolId: schoolId || record.schoolId };
                await dbOperation('classes', 'readwrite', store => store.put(payload));
            }

            for (const storeName of SCHOOL_SCOPED_STORES) {
                if (storeName === 'classes') continue;
                const records = await dbOperation(storeName, 'readonly', store => store.getAll()) || [];
                for (const record of records.filter(item => item.schoolName === oldName)) {
                    await dbOperation(storeName, 'readwrite', store => store.put({ ...record, schoolName: newName }));
                }
            }

            await dbOperation('schools', 'readwrite', store => store.delete(oldName));
        }

        function openSetupInMap() {
            const lat = document.getElementById('suLat').value;
            const lng = document.getElementById('suLng').value;
            if (!lat || !lng) {
                showToast('حدد موقع المدرسة أولاً', 'error');
                return;
            }
            window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, '_blank');
        }

        async function startSchoolSetup(isNew) {
            const school = await dbOperation('schools', 'readonly', store => store.get(currentUser.schoolName));
            if (!school) {
                showToast('بيانات المدرسة غير موجودة', 'error');
                return;
            }
            if (!currentUser.schoolId) currentUser.schoolId = school.schoolId;
            if (isNew) await showLoginSuccess();
            applySetupFormToUI(school);
            document.getElementById('appContainer').classList.remove('active');
            document.getElementById('loginScreen').style.display = 'none';
            document.getElementById('wizardCancelBtn').style.display = 'flex';
            document.getElementById('setupWizard').classList.add('active');
            showWizardStep(1);
        }

        async function cancelSchoolSetup() {
            document.getElementById('setupWizard').classList.remove('active');
            await showLoginSuccess();
            showToast('يمكنك استكمال بيانات المدرسة لاحقًا من معلومات المدرسة', 'warning');
        }

        function wizardGoBack() {
            if (currentSetupStep > 1) showWizardStep(currentSetupStep - 1);
        }

        function normalizeUsername(value) {
            return String(value || '').trim();
        }

        function freeUsername(base, taken) {
            const key = normalizeUsername(base);
            if (!key) return '';
            if (!taken.has(key.toLowerCase())) return key;
            let suffix = 1;
            while (taken.has(`${key}${++suffix}`.toLowerCase())) { }
            return `${key}${suffix}`;
        }

        async function planSetupTeacherAccounts(teachers) {
            const schoolTeacherAccounts = (await getAccountsForSchool(currentUser.schoolName) || [])
                .filter(account => account.type === 'teacher');
            const schoolTeachers = (await dbOperation('teachers', 'readonly', store => store.getAll()) || [])
                .filter(item => item.schoolName === currentUser.schoolName);

            const accountByTeacherId = new Map();
            for (const account of schoolTeacherAccounts) {
                if (account.teacherId !== undefined && account.teacherId !== null) {
                    accountByTeacherId.set(Number(account.teacherId), account);
                }
            }

            const usedCodes = new Set();
            const plans = teachers.map(teacher => {
                const codeKey = teacher.code.trim().toLowerCase();
                const existingTeacher = codeKey && !usedCodes.has(codeKey)
                    ? schoolTeachers.find(item => String(item.teacherCode || '').trim().toLowerCase() === codeKey)
                    : null;
                usedCodes.add(codeKey);
                return {
                    teacher,
                    existingTeacher,
                    account: existingTeacher ? accountByTeacherId.get(Number(existingTeacher.teacherId)) || null : null,
                    username: ''
                };
            });

            const reusable = new Set(plans.map(plan => plan.account?.id).filter(Boolean));
            const taken = new Set(schoolTeacherAccounts
                .filter(account => !reusable.has(account.id))
                .map(account => normalizeUsername(account.username).toLowerCase())
                .filter(Boolean));

            const typed = new Set();
            for (const plan of plans) {
                const username = normalizeUsername(plan.teacher.username);
                if (!username) continue;
                const key = username.toLowerCase();
                if (typed.has(key)) {
                    showToast(`اسم المستخدم «${username}» مكرر في قائمة المعلمين`, 'error');
                    return null;
                }
                if (taken.has(key)) {
                    showToast(`اسم المستخدم «${username}» مستخدم بالفعل لمعلم آخر`, 'error');
                    return null;
                }
                typed.add(key);
                taken.add(key);
                plan.username = username;
            }

            for (const plan of plans) {
                if (plan.username) continue;
                plan.username = freeUsername(normalizeUsername(plan.account?.username) || plan.teacher.code, taken);
                taken.add(plan.username.toLowerCase());
            }

            return { plans, taken };
        }

        async function applySetupTeacherAccount(plan, taken, now) {
            const teacher = plan.teacher;
            await ensureSubject(teacher.subject, currentUser.schoolName);

            const teacherId = plan.existingTeacher
                ? await dbOperation('teachers', 'readwrite', store => store.put({
                    ...plan.existingTeacher,
                    name: teacher.name,
                    subject: teacher.subject,
                    stage: teacher.stage,
                    phone: teacher.phone || plan.existingTeacher.phone || '',
                    email: teacher.email || plan.existingTeacher.email || '',
                    updatedAt: now
                }))
                : await dbOperation('teachers', 'readwrite', store => store.add({
                    name: teacher.name,
                    teacherCode: teacher.code,
                    subject: teacher.subject,
                    stage: teacher.stage,
                    phone: teacher.phone || '',
                    email: teacher.email || '',
                    schoolName: currentUser.schoolName,
                    schoolId: currentUser.schoolId,
                    createdAt: now
                }));
            if (teacherId === null || teacherId === undefined) return;

            if (plan.account) {
                const account = plan.account;
                if (plan.username && plan.username.toLowerCase() !== normalizeUsername(account.username).toLowerCase()) {
                    account.username = plan.username;
                }
                if (teacher.password) Object.assign(account, await hashPasswordPBKDF2(teacher.password));
                account.name = teacher.name;
                account.active = true;
                if (teacher.phone) account.phone = teacher.phone;
                if (teacher.email) account.email = teacher.email;
                await dbOperation('accounts', 'readwrite', store => store.put(account));
                return;
            }

            const username = plan.username || freeUsername(`teacher.${teacherId}`, taken);
            taken.add(username.toLowerCase());
            if (!isStrongPassword(teacher.password)) {
                throw new Error(`أدخل كلمة مرور قوية للمعلم «${teacher.name}» قبل إنشاء الحساب`);
            }
            const account = createAccountData({
                name: teacher.name,
                username,
                type: 'teacher',
                ...await hashPasswordPBKDF2(teacher.password)
            });
            await dbOperation('accounts', 'readwrite', store => store.add({
                ...account,
                teacherId: Number(teacherId),
                phone: teacher.phone || '',
                email: teacher.email || '',
                schoolName: currentUser.schoolName,
                schoolId: currentUser.schoolId || null
            }));
        }

        async function wizardGoNext() {
            if (isCompletingSchoolSetup) return;
            if (!validateWizardStep(currentSetupStep)) {
                showToast('يرجى إكمال الحقول المطلوبة', 'error');
                return;
            }
            const form = readSetupForm();
            setupDraft = form;

            if (currentSetupStep < WIZARD_STEPS.length) {
                showWizardStep(currentSetupStep + 1);
                return;
            }

            isCompletingSchoolSetup = true;
            const confirmButton = document.getElementById('wizardNextBtn');
            if (confirmButton) confirmButton.disabled = true;
            try {
                const teacherSync = await planSetupTeacherAccounts(form.teachers);
                if (!teacherSync) return;
                for (const plan of teacherSync.plans) {
                    if (!isStrongPassword(plan.teacher.password)) {
                        showToast(`أدخل كلمة مرور قوية للمعلم «${plan.teacher.name}» قبل حفظ الحساب`, 'error');
                        return;
                    }
                }
                const school = await dbOperation('schools', 'readonly', store => store.get(currentUser.schoolName));
                if (!school) throw new Error('بيانات المدرسة غير موجودة');
                const now = new Date().toISOString();

                const newName = form.schoolName;
                if (newName && newName !== school.schoolName) {
                    await renameSchool(school.schoolName, newName, school.schoolId);
                    currentUser.schoolName = newName;
                }

                const target = await dbOperation('schools', 'readonly', store => store.get(currentUser.schoolName));
                if (!target) throw new Error('تعذر تحميل بيانات المدرسة للحفظ');
                Object.assign(target, {
                    schoolType: form.schoolType,
                    phone: form.phone,
                    email: form.email,
                    logo: form.logo ?? target.logo,
                    image: form.image ?? target.image,
                    location: form.location,
                    building: form.building,
                    stages: Object.values(form.stages).filter(stage => stage.grades.length),
                    setupTeachers: form.teachers.map((teacher, index) => ({
                        name: teacher.name,
                        code: teacher.code,
                        username: teacherSync.plans[index]?.username || '',
                        passwordSet: !!teacher.password || !!teacherSync.plans[index]?.account,
                        subject: teacher.subject,
                        stage: teacher.stage,
                        phone: teacher.phone,
                        email: teacher.email
                    })),
                    setupComplete: target.setupComplete === true,
                    setupStep: 5,
                    updatedAt: now
                });
                const savedSchoolName = await dbOperation('schools', 'readwrite', store => store.put(target));
                if (savedSchoolName === null || savedSchoolName === undefined) {
                    throw new Error('تعذر حفظ بيانات المدرسة');
                }

                const classSync = await syncClassesFromStages(target);
                for (const plan of teacherSync.plans) {
                    await applySetupTeacherAccount(plan, teacherSync.taken, now);
                }

                await refreshSchoolClasses(target.schoolName);
                await updateFilters();
                target.setupComplete = true;
                target.setupStep = 5;
                target.status = 'active';
                target.updatedAt = new Date().toISOString();
                const completedSchoolName = await dbOperation('schools', 'readwrite', store => store.put(target));
                if (completedSchoolName === null || completedSchoolName === undefined) {
                    throw new Error('تعذر تأكيد اكتمال إعداد المدرسة');
                }
                const verifiedSchool = await dbOperation('schools', 'readonly', store => store.get(target.schoolName));
                if (!verifiedSchool?.setupComplete) {
                    throw new Error('لم يتم التحقق من حفظ اكتمال إعداد المدرسة');
                }
                await notifyCentralAdmin(`تم تحديث بيانات مدرسة ${target.schoolName}`, 'school_updated', target.schoolName);
                await addAuditLog('COMPLETE_SCHOOL_SETUP', target.schoolName, { schoolId: target.schoolId });
                await finishSetupAndGoToDashboard();
                if (classSync.retainedExcess > 0) {
                    showToast('تم الاحتفاظ بالفصول الزائدة لتجنب حذف الفصول المرتبطة ببيانات. راجعها من إدارة الفصول عند الحاجة.', 'warning');
                }
            } catch (error) {
                console.error('Unable to complete school setup', error);
                showToast(error.message || 'تعذر حفظ الفصول وإكمال إعداد المدرسة', 'error');
            } finally {
                isCompletingSchoolSetup = false;
                if (confirmButton) confirmButton.disabled = false;
            }
        }

        async function syncClassesFromStages(school) {
            const existing = await dbOperation('classes', 'readonly', store => store.getAll());
            if (!Array.isArray(existing)) throw new Error('تعذر قراءة الفصول المحفوظة');
            const schoolClasses = existing.filter(c => c.schoolName === school.schoolName);
            const usedIds = new Set(existing.map(c => c.classId).filter(Boolean));
            let retainedExcess = 0;

            for (const stage of school.stages || []) {
                for (const grade of stage.grades || []) {
                    const requestedCount = Number(grade.classes);
                    if (!Number.isInteger(requestedCount) || requestedCount < 0) {
                        throw new Error(`عدد الفصول غير صالح للصف ${grade.grade}`);
                    }
                    const gradeClasses = schoolClasses.filter(cls =>
                        cls.stage === stage.stage && String(cls.grade ?? '') === String(grade.grade ?? '')
                    );
                    const names = new Set(gradeClasses.map(cls => String(cls.className || '')));
                    let nextClassNumber = 1;
                    while (gradeClasses.length < requestedCount) {
                        let className = `فصل ${nextClassNumber++}`;
                        while (names.has(className)) className = `فصل ${nextClassNumber++}`;
                        names.add(className);
                        const record = {
                            classId: buildClassId({ stage: stage.stage, grade: grade.grade, className }, usedIds),
                            className,
                            schoolName: school.schoolName,
                            schoolId: school.schoolId || null,
                            stage: stage.stage,
                            grade: grade.grade,
                            maxStudents: 30,
                            createdAt: new Date().toISOString()
                        };
                        const savedId = await dbOperation('classes', 'readwrite', store => store.add(record));
                        if (savedId === null || savedId === undefined) {
                            const current = await dbOperation('classes', 'readonly', store => store.getAll());
                            const alreadySaved = Array.isArray(current) && current.some(cls =>
                                cls.classId === record.classId && cls.schoolName === school.schoolName
                                && cls.stage === record.stage && String(cls.grade ?? '') === String(record.grade ?? '')
                                && cls.className === record.className
                            );
                            if (!alreadySaved) {
                                throw new Error(`تعذر حفظ الفصل ${classLabel(record)}`);
                            }
                        }
                        usedIds.add(record.classId);
                        gradeClasses.push(record);
                    }
                }
            }

            const savedClasses = await dbOperation('classes', 'readonly', store => store.getAll());
            if (!Array.isArray(savedClasses)) throw new Error('تعذر التحقق من الفصول بعد الحفظ');
            for (const stage of school.stages || []) {
                for (const grade of stage.grades || []) {
                    const requiredCount = Number(grade.classes);
                    const persistedCount = savedClasses.filter(cls =>
                        cls.schoolName === school.schoolName && cls.stage === stage.stage
                        && String(cls.grade ?? '') === String(grade.grade ?? '')
                    ).length;
                    if (!Number.isInteger(requiredCount) || persistedCount < requiredCount) {
                        throw new Error(`لم يكتمل حفظ فصول الصف ${grade.grade}`);
                    }
                    retainedExcess += Math.max(0, persistedCount - requiredCount);
                }
            }
            return { retainedExcess };
        }

        async function finishSetupAndGoToDashboard() {
            document.getElementById('setupWizard').classList.remove('active');
            await showLoginSuccess();
            showToast('تم تسجيل معلومات المدرسة بنجاح');
        }

        async function centralShowPage(pageName) {
            if (currentUser?.accountType !== 'central_admin') {
                showToast('سجّل الدخول بحساب الإدارة المركزية أولًا', 'error');
                return;
            }
            currentAdminPage = pageName;
            document.querySelectorAll('.central-nav-item').forEach(item => {
                item.classList.toggle('active', item.dataset.page === pageName);
            });
            document.querySelectorAll('.central-page').forEach(page => page.classList.remove('active'));
            const target = pageName === 'overview' ? 'centralOverviewPage'
                : pageName === 'schools' ? 'centralSchoolsPage'
                : pageName === 'profile' ? 'centralProfilePage'
                : pageName === 'notifications' ? 'centralNotificationsPage'
                : 'centralPermissionsPage';
            document.getElementById(target).classList.add('active');

            try {
                if (pageName === 'overview') {
                    await renderCentralOverview();
                    await renderCentralSchools();
                } else if (pageName === 'schools') {
                    await renderCentralSchools('centralSchoolsListAll');
                } else if (pageName === 'notifications') {
                    await renderCentralNotifications();
                } else if (pageName === 'permissions') {
                    await renderCentralPermissions();
                }
            } catch (error) {
                console.error(`Unable to load central admin page: ${pageName}`, error);
                showToast('تعذر تحميل بيانات الإدارة المركزية من Firebase. تحقق من الصلاحيات والاتصال.', 'error');
            }
        }

        async function getAllSchools() {
            if (currentUser?.accountType === 'central_admin') {
                const schools = await window.megaSchoolCloud.readAllSchools();
                for (const school of schools) {
                    if (school.schoolName) {
                        const saved = await dbOperation('schools', 'readwrite', store => store.put(school));
                        if (saved !== school.schoolName) throw new Error(`تعذر تخزين بيانات المدرسة ${school.schoolId} محليًا`);
                    }
                }
                return schools;
            }
            return await dbOperation('schools', 'readonly', store => store.getAll()) || [];
        }

        async function cacheCentralSchoolRecords(school) {
            if (currentUser?.accountType !== 'central_admin' || !school?.schoolId) return;
            const storeNames = ['classes', 'students', 'teachers', 'attendance'];
            for (const storeName of storeNames) {
                const records = await window.megaSchoolCloud.readCentralStore(school.schoolId, storeName);
                const keyPath = CLOUD_KEY_PATHS[storeName];
                for (const record of records) {
                    delete record.__cloudId;
                    if (!record.schoolName) record.schoolName = school.schoolName;
                    if (record[keyPath] === undefined || record[keyPath] === null) continue;
                    const saved = await dbOperation(storeName, 'readwrite', store => store.put(record));
                    if (saved === null || saved === undefined) {
                        throw new Error(`تعذر تحميل سجلات ${storeName} للمدرسة ${school.schoolName}`);
                    }
                }
            }
        }

        function schoolMatchesFilters(school, stats) {
            const query = adminFilters.query.trim().toLowerCase();
            if (query) {
                const haystack = `${school.schoolName || ''} ${school.schoolId || ''}`.toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            if (adminFilters.governorate && school.location?.governorate !== adminFilters.governorate) return false;
            if (adminFilters.status && (school.status || 'incomplete') !== adminFilters.status) return false;
            if (adminFilters.type && (school.schoolType || 'government') !== adminFilters.type) return false;
            if (adminFilters.stage) {
                const stages = (school.stages || []).map(stage => (typeof stage === 'string' ? stage : stage.stage));
                if (!stages.includes(adminFilters.stage)) return false;
            }
            void stats;
            return true;
        }

        async function getSystemOverview() {
            if (currentUser?.accountType === 'central_admin') {
                const schools = await getAllSchools();
                const records = await Promise.all(schools.map(async school => {
                    const [students, classes, teachers] = await Promise.all(['students', 'classes', 'teachers']
                        .map(storeName => window.megaSchoolCloud.readCentralStore(school.schoolId, storeName)));
                    return { students: students.length, classes: classes.length, teachers: teachers.length };
                }));
                return {
                    schools: schools.length,
                    activeSchools: schools.filter(school => school.status === 'active').length,
                    needAttention: schools.filter(school => school.status !== 'active' || school.setupComplete === false).length,
                    students: records.reduce((sum, item) => sum + item.students, 0),
                    teachers: records.reduce((sum, item) => sum + item.teachers, 0),
                    classes: records.reduce((sum, item) => sum + item.classes, 0)
                };
            }
            const [schools, students, classes, teachers] = await Promise.all([
                getAllSchools(),
                dbOperation('students', 'readonly', store => store.getAll()),
                dbOperation('classes', 'readonly', store => store.getAll()),
                dbOperation('teachers', 'readonly', store => store.getAll())
            ]);
            const schoolNames = new Set(schools.map(s => s.schoolName));
            return {
                schools: schools.length,
                activeSchools: schools.filter(s => s.status === 'active').length,
                needAttention: schools.filter(s => s.status !== 'active' || s.setupComplete === false).length,
                students: (students || []).filter(s => schoolNames.has(s.schoolName)).length,
                teachers: (teachers || []).filter(t => schoolNames.has(t.schoolName)).length,
                classes: (classes || []).filter(c => schoolNames.has(c.schoolName)).length
            };
        }

        async function getSchoolStats(schoolName, centralSchool = null, includeAttendance = true) {
            if (currentUser?.accountType === 'central_admin') {
                const school = centralSchool || (await getAllSchools()).find(item => item.schoolName === schoolName);
                if (!school) return { students: 0, classes: 0, teachers: 0, todayTotal: 0, todayAbsent: 0, attendanceRate: null };
                const storeNames = includeAttendance
                    ? ['students', 'classes', 'teachers', 'attendance']
                    : ['students', 'classes', 'teachers'];
                const records = await Promise.all(storeNames
                    .map(storeName => window.megaSchoolCloud.readCentralStore(school.schoolId, storeName)));
                const [students, classes, teachers, attendance = []] = records;
                const today = new Date().toISOString().slice(0, 10);
                const todayRecords = attendance.filter(item => item.date === today);
                const todayAbsent = todayRecords.filter(item => item.status === 'absent').length;
                return {
                    students: students.length,
                    classes: classes.length,
                    teachers: teachers.length,
                    todayTotal: todayRecords.length,
                    todayAbsent,
                    attendanceRate: todayRecords.length
                        ? Math.round(((todayRecords.length - todayAbsent) / todayRecords.length) * 100)
                        : null
                };
            }
            const [students, classes, teachers, attendance] = await Promise.all([
                dbOperation('students', 'readonly', store => store.getAll()),
                dbOperation('classes', 'readonly', store => store.getAll()),
                dbOperation('teachers', 'readonly', store => store.getAll()),
                dbOperation('attendance', 'readonly', store => store.getAll())
            ]);
            const schoolStudents = (students || []).filter(s => s.schoolName === schoolName);
            const schoolClasses = (classes || []).filter(c => c.schoolName === schoolName);
            const today = new Date().toISOString().split('T')[0];
            const todayRecords = (attendance || []).filter(a => a.schoolName === schoolName && a.date === today);
            const todayAbsent = todayRecords.filter(a => a.status === 'absent').length;
            return {
                students: schoolStudents.length,
                classes: schoolClasses.length,
                teachers: (teachers || []).filter(t => t.schoolName === schoolName).length,
                todayTotal: todayRecords.length,
                todayAbsent,
                attendanceRate: todayRecords.length ? Math.round(((todayRecords.length - todayAbsent) / todayRecords.length) * 100) : null
            };
        }

        async function renderCentralOverview() {
            const overview = await getSystemOverview();
            const cards = [
                { icon: '🏫', value: overview.schools, label: 'Registered Schools' },
                { icon: '👨‍🎓', value: overview.students.toLocaleString('en-US'), label: 'Total Students' },
                { icon: '👨‍🏫', value: overview.teachers.toLocaleString('en-US'), label: 'Total Teachers' },
                { icon: '📚', value: overview.classes.toLocaleString('en-US'), label: 'Total Classes' },
                { icon: '🟢', value: overview.activeSchools, label: 'Active Schools' },
                { icon: '⚠️', value: overview.needAttention, label: 'Schools Requiring Attention' }
            ];
            document.getElementById('centralOverviewGrid').innerHTML = cards.map(card => `
                <div class="overview-card">
                    <div class="ov-icon">${card.icon}</div>
                    <div>
                        <div class="ov-value">${card.value}</div>
                        <div class="ov-label">${card.label}</div>
                    </div>
                </div>`).join('');
            await updateAdminNotificationBadge();
        }

        function syncAdminFilterOptions(schools) {
            const select = document.getElementById('centralFilterGovernorate');
            const current = select.value;
            const governorates = [...new Set(schools.map(s => s.location?.governorate).filter(Boolean))].sort();
            select.innerHTML = '<option value="">كل المحافظات</option>' +
                governorates.map(g => `<option value="${escapeHTML(g)}">${escapeHTML(g)}</option>`).join('');
            select.value = current;
        }

        async function renderCentralSchools(targetId) {
            const container = document.getElementById(targetId || 'centralSchoolsList');
            if (!container) return;
            const schools = await getAllSchools();
            syncAdminFilterOptions(schools);
            adminFilters.query = document.getElementById('centralSearchInput')?.value || '';
            adminFilters.governorate = document.getElementById('centralFilterGovernorate')?.value || '';
            adminFilters.stage = document.getElementById('centralFilterStage')?.value || '';
            adminFilters.status = document.getElementById('centralFilterStatus')?.value || '';
            adminFilters.type = document.getElementById('centralFilterType')?.value || '';

            const filtered = schools.filter(school => schoolMatchesFilters(school));
            if (!filtered.length) {
                container.innerHTML = '<div class="empty-state"><div class="icon">🔍</div><p>لا توجد مدارس مطابقة</p></div>';
                return;
            }

            const rows = await Promise.all(filtered.map(async school => {
                const stats = await getSchoolStats(school.schoolName, school, false);
                const status = school.status || 'incomplete';
                const stages = (school.stages || []).map(stage => STAGE_LABELS[typeof stage === 'string' ? stage : stage.stage] || stage).join(' + ') || '—';
                return `<div class="school-card">
                    <div class="school-card-main">
                        <div class="school-card-logo">${school.logo ? `<img src="${escapeHTML(school.logo)}" alt="" style="width:100%;height:100%;object-fit:cover;">` : '🏫'}</div>
                        <div>
                            <div class="school-card-name">${escapeHTML(school.schoolName || 'بدون اسم')}</div>
                            <div class="school-card-meta">
                                <span>School Code: ${escapeHTML(school.schoolId || '—')}</span>
                                <span>📍 ${escapeHTML(school.location?.governorate || 'غير محددة')}</span>
                                <span>🎓 ${escapeHTML(stages)}</span>
                            </div>
                            <div class="school-card-meta" style="margin-top: 4px;">
                                <span>👨‍🎓 ${stats.students} Students</span>
                                <span>👨‍🏫 ${stats.teachers} Teachers</span>
                                <span>📚 ${stats.classes} Classes</span>
                            </div>
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <span class="status-pill ${status}">${SCHOOL_STATUS_LABELS[status] || status}</span>
                        <button class="btn btn-primary btn-small" onclick="openSchoolProfile('${jsArg(school.schoolId || school.schoolName)}')">👁️ View School</button>
                    </div>
                </div>`;
            }));
            container.innerHTML = rows.join('');
        }

        function findSchoolByRef(ref) {
            return getAllSchools().then(schools =>
                schools.find(s => s.schoolId === ref) || schools.find(s => s.schoolName === ref));
        }

        async function openSchoolProfile(ref) {
            const school = await findSchoolByRef(decodeURIComponent(ref));
            if (!school) {
                showToast('المدرسة غير موجودة', 'error');
                return;
            }
            currentProfileSchoolId = school.schoolId || school.schoolName;
            currentProfileTab = 'basic';
            await cacheCentralSchoolRecords(school);
            document.getElementById('profileTitle').textContent = `📋 ${school.schoolName}`;
            await renderProfileTabs();
            centralShowPage('profile');
        }

        async function renderProfileTabs() {
            const school = await findSchoolByRef(currentProfileSchoolId);
            if (!school) return;
            const tabs = [
                { key: 'basic', label: 'Basic Information' },
                { key: 'location', label: 'Location' },
                { key: 'building', label: 'School Building' },
                { key: 'stages', label: 'Educational Stages' },
                { key: 'teachers', label: 'Teachers' },
                { key: 'students', label: 'Students' },
                { key: 'classes', label: 'Classes' },
                { key: 'statistics', label: 'Statistics' },
                { key: 'status', label: 'School Status' }
            ];
            document.getElementById('profileTabs').innerHTML = tabs.map(tab =>
                `<div class="profile-tab ${tab.key === currentProfileTab ? 'active' : ''}" onclick="switchProfileTab('${tab.key}')">${tab.label}</div>`
            ).join('');
            await renderProfilePanel(school);
        }

        async function switchProfileTab(tab) {
            currentProfileTab = tab;
            await renderProfileTabs();
        }

        function infoItem(label, value) {
            return `<div class="info-item">
                <div class="info-label">${label}</div>
                <div class="info-value">${value}</div>
            </div>`;
        }

        async function renderProfilePanel(school) {
            const panel = document.getElementById('profilePanels');
            const stats = await getSchoolStats(school.schoolName, school);
            const canSeeSensitive = currentUser?.permissions?.sensitive !== false;
            let html = '';

            if (currentProfileTab === 'basic') {
                const imageHtml = school.image
                    ? `<img src="${escapeHTML(school.image)}" alt="${escapeHTML(school.schoolName)}" style="width:100%;max-width:420px;border-radius:12px;border:1px solid var(--border);">`
                    : '<div class="lock-note">لم ترفع المدرسة صورة بعد</div>';
                const logoHtml = school.logo
                    ? `<img src="${escapeHTML(school.logo)}" alt="شعار" style="width:96px;height:96px;object-fit:cover;border-radius:16px;border:1px solid var(--border);">`
                    : '<div class="lock-note">لا يوجد شعار</div>';
                html = `
                    <div class="page-card" style="margin-bottom: 18px;">${imageHtml}</div>
                    <div class="page-card" style="margin-bottom: 18px;">${logoHtml}</div>
                    <div class="info-grid">
                        ${infoItem('School Name', escapeHTML(school.schoolName || '—'))}
                        ${infoItem('School Code', escapeHTML(school.schoolId || '—'))}
                        ${infoItem('School Type', escapeHTML(SCHOOL_TYPE_LABELS[school.schoolType] || school.schoolType || '—'))}
                        ${infoItem('Registered', escapeHTML((school.registeredAt || '').slice(0, 10) || '—'))}
                        ${infoItem('Last Updated', escapeHTML((school.updatedAt || '').slice(0, 10) || '—'))}
                        ${infoItem('Manager', escapeHTML(school.managerInfo?.name || '—'))}
                        ${infoItem('Phone', escapeHTML(school.phone || '—'))}
                        ${infoItem('Email', escapeHTML(school.email || '—'))}
                    </div>`;
            }

            if (currentProfileTab === 'location') {
                const lat = school.location?.lat;
                const lng = school.location?.lng;
                const mapLink = lat && lng
                    ? `<a class="btn btn-secondary btn-small" href="https://www.google.com/maps/search/?api=1&query=${lat},${lng}" target="_blank" rel="noopener">📍 View Location</a>`
                    : '<div class="lock-note">لم تسجل المدرسة إحداثيات GPS</div>';
                html = `
                    <div class="info-grid" style="margin-bottom: 18px;">
                        ${infoItem('Governorate', escapeHTML(school.location?.governorate || '—'))}
                        ${infoItem('City / District', escapeHTML(school.location?.city || '—'))}
                        ${infoItem('Address', escapeHTML(school.location?.address || '—'))}
                        ${infoItem('Latitude', lat ?? '—')}
                        ${infoItem('Longitude', lng ?? '—')}
                    </div>
                    ${mapLink}`;
            }

            if (currentProfileTab === 'building') {
                const b = school.building || {};
                const facilities = [
                    ['📚 Library', b.library], ['💻 Computer Lab', b.computerLab],
                    ['🩺 Medical Room', b.medicalRoom], ['🎭 Theater', b.theater]
                ];
                html = `
                    <div class="info-grid" style="margin-bottom: 18px;">
                        ${infoItem('Floors', b.floors ?? 0)}
                        ${infoItem('Classrooms', b.classrooms ?? 0)}
                        ${infoItem('Labs', b.labs ?? 0)}
                        ${infoItem('Playgrounds', b.playgrounds ?? 0)}
                    </div>
                    <div class="info-grid">
                        ${facilities.map(([label, value]) => infoItem(label, value ? 1 : 0)).join('')}
                    </div>
                    <div class="page-card" style="margin-top:18px;">${infoItem('Other Facilities', escapeHTML(b.otherFacilities?.trim() || '0'))}</div>`;
            }

            if (currentProfileTab === 'stages') {
                const stages = school.stages || [];
                const allStages = Object.entries(STAGE_LABELS);
                const summary = allStages.map(([key, label]) => {
                    const active = stages.some(stage => (typeof stage === 'string' ? stage : stage.stage) === key);
                    return `<label class="toggle-row ${active ? 'checked' : ''}" style="cursor:default;">
                        <span>${active ? '☑' : '☐'} ${label}</span>
                    </label>`;
                }).join('');
                const [students, classes] = await Promise.all([
                    dbOperation('students', 'readonly', store => store.getAll()),
                    dbOperation('classes', 'readonly', store => store.getAll())
                ]);
                const stageRows = stages.map(stage => {
                    const key = typeof stage === 'string' ? stage : stage.stage;
                    const grades = (typeof stage === 'string' ? [] : stage.grades) || [];
                    if (!grades.length) return '';
                    const rows = grades.map(grade => {
                        const stageClasses = (classes || []).filter(c => c.schoolName === school.schoolName && String(c.grade) === String(grade.grade));
                        const stageClassIds = new Set(stageClasses.map(c => c.classId));
                        const studentCount = (students || []).filter(s => s.schoolName === school.schoolName
                            && (stageClassIds.has(recordClassId(s)) || stageClasses.some(c => c.className === s.className))).length;
                        return `<tr><td>Grade ${escapeHTML(grade.grade)}</td><td>${stageClasses.length}</td><td>${studentCount}</td><td>${grade.classes}</td></tr>`;
                    }).join('');
                    return `<h4 style="margin:18px 0 10px;">${escapeHTML(STAGE_LABELS[key] || key)}</h4>
                        <table class="data-table"><thead><tr><th>Grade</th><th>Classes</th><th>Students</th><th>Planned Classes</th></tr></thead><tbody>${rows}</tbody></table>`;
                }).join('');
                html = `<div class="info-grid" style="margin-bottom: 22px;">${summary}</div>${stageRows || '<div class="lock-note">لم تسجل المدرسة مراحل تعليمية بعد</div>'}`;
            }

            if (currentProfileTab === 'teachers') {
                const teachers = await dbOperation('teachers', 'readonly', store => store.getAll()) || [];
                const schoolTeachers = teachers.filter(t => t.schoolName === school.schoolName);
                html = schoolTeachers.length ? `
                    <table class="data-table">
                        <thead><tr><th>Teacher</th><th>Subject</th><th>Stage</th>${canSeeSensitive ? '<th>Contact</th>' : ''}</tr></thead>
                        <tbody>${schoolTeachers.map(t => `<tr>
                            <td>${escapeHTML(t.name)}</td>
                            <td>${escapeHTML(t.subject || '—')}</td>
                            <td>${escapeHTML(STAGE_LABELS[t.stage] || t.stage || '—')}</td>
                            ${canSeeSensitive ? `<td>${escapeHTML(t.phone || '—')}</td>` : ''}
                        </tr>`).join('')}</tbody>
                    </table>` : '<div class="lock-note">لا يوجد معلمون مسجلون</div>';
            }

            if (currentProfileTab === 'students') {
                const [students, classes] = await Promise.all([
                    dbOperation('students', 'readonly', store => store.getAll()),
                    dbOperation('classes', 'readonly', store => store.getAll())
                ]);
                const schoolStudents = (students || []).filter(s => s.schoolName === school.schoolName);
                const byClass = {};
                for (const student of schoolStudents) {
                    const key = recordClassId(student) || student.className;
                    byClass[key] = (byClass[key] || 0) + 1;
                }
                const classList = (classes || []).filter(c => c.schoolName === school.schoolName);
                html = `
                    <div class="overview-grid">
                        <div class="overview-card"><div class="ov-icon">👨‍🎓</div><div><div class="ov-value">${schoolStudents.length}</div><div class="ov-label">Total Students</div></div></div>
                        <div class="overview-card"><div class="ov-icon">📚</div><div><div class="ov-value">${classList.length}</div><div class="ov-label">Classes</div></div></div>
                    </div>
                    <table class="data-table">
                        <thead><tr><th>Class</th><th>Class ID</th><th>Students</th><th>Capacity</th></tr></thead>
                        <tbody>${classList.map(c => `<tr><td>${escapeHTML(classLabel(c))}</td><td>${escapeHTML(c.classId || '—')}</td><td>${byClass[c.classId] || 0}</td><td>${c.maxStudents ?? '—'}</td></tr>`).join('') || '<tr><td colspan="4">لا توجد فصول</td></tr>'}</tbody>
                    </table>
                    ${canSeeSensitive ? '' : '<div class="lock-note" style="margin-top:16px;">🔐 البيانات التفصيلية للطلاب غير متاحة بصلاحيتك الحالية</div>'}`;
            }

            if (currentProfileTab === 'classes') {
                const [classes, students, teachers] = await Promise.all([
                    dbOperation('classes', 'readonly', store => store.getAll()),
                    dbOperation('students', 'readonly', store => store.getAll()),
                    dbOperation('teachers', 'readonly', store => store.getAll())
                ]);
                const schoolClasses = (classes || []).filter(c => c.schoolName === school.schoolName);
                html = schoolClasses.length ? `
                    <table class="data-table">
                        <thead><tr><th>Class</th><th>Class ID</th><th>Stage</th><th>Students</th><th>Capacity</th><th>Class Teacher</th></tr></thead>
                        <tbody>${schoolClasses.map(c => {
                            const count = (students || []).filter(s => s.schoolName === school.schoolName
                                && (recordClassId(s) === c.classId || (!recordClassId(s) && s.className === c.className))).length;
                            const teacher = (teachers || []).find(t => t.schoolName === school.schoolName
                                && (Array.isArray(t.classIds) ? t.classIds.includes(c.classId) : String(t.classes || '').includes(c.className)));
                            return `<tr>
                                <td>${escapeHTML(classLabel(c))}</td>
                                <td>${escapeHTML(c.classId || '—')}</td>
                                <td>${escapeHTML(STAGE_LABELS[c.stage] || c.stage || '—')}</td>
                                <td>${count}</td>
                                <td>${c.maxStudents ?? '—'}</td>
                                <td>${escapeHTML(teacher?.name || '—')}</td>
                            </tr>`;
                        }).join('')}</tbody>
                    </table>` : '<div class="lock-note">لا توجد فصول مسجلة</div>';
            }

            if (currentProfileTab === 'statistics') {
                const attendance = await dbOperation('attendance', 'readonly', store => store.getAll()) || [];
                const schoolAttendance = attendance.filter(a => a.schoolName === school.schoolName);
                const rate = stats.attendanceRate;
                html = `
                    <div class="overview-grid">
                        <div class="overview-card"><div class="ov-icon">📅</div><div><div class="ov-value">${rate === null ? '—' : rate + '%'}</div><div class="ov-label">Today's Attendance</div></div></div>
                        <div class="overview-card"><div class="ov-icon">❌</div><div><div class="ov-value">${rate === null ? 100 - (stats.todayTotal ? Math.round((stats.todayAbsent / stats.todayTotal) * 100) : 0) : 100 - rate}%</div><div class="ov-label">Today's Absence</div></div></div>
                        <div class="overview-card"><div class="ov-icon">👨‍🎓</div><div><div class="ov-value">${stats.students}</div><div class="ov-label">Total Students</div></div></div>
                        <div class="overview-card"><div class="ov-icon">👨‍🏫</div><div><div class="ov-value">${stats.teachers}</div><div class="ov-label">Total Teachers</div></div></div>
                        <div class="overview-card"><div class="ov-icon">📚</div><div><div class="ov-value">${stats.classes}</div><div class="ov-label">Total Classes</div></div></div>
                        <div class="overview-card"><div class="ov-icon">🗂️</div><div><div class="ov-value">${schoolAttendance.length}</div><div class="ov-label">Attendance Records</div></div></div>
                    </div>`;
            }

            if (currentProfileTab === 'status') {
                const status = school.status || 'incomplete';
                const permissions = school.permissions || {};
                html = `
                    <div class="info-grid" style="margin-bottom: 18px;">
                        ${infoItem('Current Status', `<span class="status-pill ${status}">${SCHOOL_STATUS_LABELS[status] || status}</span>`)}
                        ${infoItem('Setup', school.setupComplete ? '✅ مكتمل' : '🟡 غير مكتمل')}
                    </div>
                    <div class="page-card">
                        <h3 style="margin-bottom: 14px;">صلاحيات الإدارة المركزية على هذه المدرسة</h3>
                        <div class="perm-grid">
                            ${infoItem('👁️ View', permissions.view === false ? '🚫' : '✅')}
                            ${infoItem('✏️ Edit', permissions.edit ? '✅' : '🚫')}
                            ${infoItem('📊 Reports', permissions.reports === false ? '🚫' : '✅')}
                            ${infoItem('🔐 Sensitive Data', permissions.sensitive ? '✅' : '🚫')}
                        </div>
                    </div>`;
            }

            panel.innerHTML = html;
        }

        async function updateAdminNotificationBadge() {
            const items = currentUser?.accountType === 'central_admin'
                ? await window.megaSchoolCloud.readCentralNotifications()
                : await dbOperation('adminNotifications', 'readonly', store => store.getAll()) || [];
            const unread = items.filter(item => !item.read).length;
            const badge = document.getElementById('adminNotifBadge');
            if (badge) badge.textContent = unread;
        }

        async function renderCentralNotifications() {
            const container = document.getElementById('centralNotificationsList');
            const items = (await window.megaSchoolCloud.readCentralNotifications())
                .sort((a, b) => centralNotificationTimestamp(b) - centralNotificationTimestamp(a));
            if (!items.length) {
                container.innerHTML = '<div class="empty-state"><div class="icon">🔔</div><p>لا توجد إشعارات</p></div>';
                return;
            }
            const icons = { new_school: '🏫', school_updated: '📢', incomplete: '⚠️' };
            container.innerHTML = items.map(item => `
                <div class="admin-notif ${item.read ? '' : 'unread'}">
                    <span style="font-size: 1.2rem;">${icons[item.type] || '🔔'}</span>
                    <div style="flex: 1;">
                        <div>${escapeHTML(item.message)}</div>
                        <small style="color: var(--light-muted);">${escapeHTML(centralNotificationDate(item.timestamp))}</small>
                    </div>
                </div>`).join('');
            await updateAdminNotificationBadge();
        }

        function centralNotificationTimestamp(timestamp) {
            if (timestamp?.toDate) return timestamp.toDate().getTime();
            const value = new Date(timestamp || 0).getTime();
            return Number.isFinite(value) ? value : 0;
        }

        function centralNotificationDate(timestamp) {
            const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp || 0);
            return Number.isFinite(date.getTime()) ? window.i18n.formatDate(date, { dateStyle: 'medium', timeStyle: 'short' }) : '—';
        }

        async function showAdminNotifications() {
            await centralShowPage('notifications');
            const items = await window.megaSchoolCloud.readCentralNotifications();
            for (const item of items.filter(entry => !entry.read)) {
                await window.megaSchoolCloud.markCentralNotificationRead(item.id);
            }
            await updateAdminNotificationBadge();
            await renderCentralNotifications();
        }

        async function renderCentralPermissions() {
            const container = document.getElementById('centralPermissionsList');
            const schools = await getAllSchools();
            if (!schools.length) {
                container.innerHTML = '<div class="empty-state"><div class="icon">🏫</div><p>لا توجد مدارس مسجلة</p></div>';
                return;
            }
            container.innerHTML = schools.map(school => `
                <div class="page-card" style="margin-bottom: 14px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 12px;">
                        <strong>${escapeHTML(school.schoolName)}</strong>
                        <span style="color: var(--light-muted); font-size: 0.82rem;">${escapeHTML(school.schoolId || '')}</span>
                    </div>
                    <div class="perm-grid">
                        ${['view', 'edit', 'reports', 'sensitive'].map(key => `
                            <label class="toggle-row ${school.permissions?.[key] ? 'checked' : ''}">
                                <input type="checkbox" ${school.permissions?.[key] ? 'checked' : ''}
                                       onchange="updateSchoolPermission('${jsArg(school.schoolName)}', '${key}', this.checked)">
                                <span>${{ view: '👁️ View', edit: '✏️ Edit', reports: '📊 Reports', sensitive: '🔐 Sensitive' }[key]}</span>
                            </label>`).join('')}
                    </div>
                </div>`).join('');
        }

        async function updateSchoolPermission(schoolName, permission, value) {
            if (!requireRole('central_admin')) return;
            if (!['view', 'edit', 'reports', 'sensitive'].includes(permission) || typeof value !== 'boolean') {
                showToast('قيمة الصلاحية غير صالحة', 'error');
                return;
            }
            const school = await dbOperation('schools', 'readonly', store => store.get(decodeURIComponent(schoolName)));
            if (!school) {
                showToast('المدرسة غير موجودة', 'error');
                return;
            }
            school.permissions = { view: true, edit: false, reports: true, sensitive: false, ...(school.permissions || {}) };
            school.permissions[permission] = value;
            school.updatedAt = new Date().toISOString();
            const savedSchoolName = await dbOperation('schools', 'readwrite', store => store.put(school));
            if (savedSchoolName !== school.schoolName) {
                showToast('تعذر حفظ صلاحيات المدرسة', 'error');
                return;
            }
            try {
                await window.megaSchoolCloud.updateCentralSchool(school.schoolId, school);
            } catch (error) {
                console.error('Unable to sync central school permissions', error);
                showToast('تم حفظ الصلاحية محليًا، لكن تعذرت مزامنتها مع Firebase.', 'warning');
                return;
            }
            showToast('تم تحديث الصلاحيات');
        }

        function showPage(pageName) {
            const parentPages = new Set(['dashboard', 'absence', 'grades', 'exams', 'timetable', 'ministry', 'communication', 'incidents']);
            if (currentUser?.accountType === 'parent' && !parentPages.has(pageName)) {
                showToast('هذه الصفحة غير متاحة في بوابة ولي الأمر', 'error');
                pageName = 'dashboard';
            }
            if (currentUser?.accountType === 'parent' && pageName !== 'dashboard') currentUser.parentShowAll = false;
            currentPage = pageName;
            document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
            document.getElementById(pageName + 'Page')?.classList.add('active');

            document.querySelectorAll('.nav-item').forEach(item => {
                item.classList.remove('active');
                if (item.dataset.page === pageName) item.classList.add('active');
            });

            document.querySelectorAll('.mobile-nav-item').forEach(item => {
                item.classList.remove('active');
            });

            const titles = {
                'dashboard': 'لوحة التحكم',
                'schoolInfo': 'معلومات المدرسة',
                'classes': 'إدارة الفصول',
                'stages': 'المراحل التعليمية',
                'students': 'قائمة الطلاب',
                'absence': 'تسجيل الغياب',
                'search': 'البحث',
                'calendar': 'التقويم',
                'incidents': 'المشكلات',
                'reports': 'التقارير',
                'settings': 'الإعدادات',
                'teachers': 'إدارة المعلمين',
                'grades': 'الدرجات والتقييمات',
                'exams': 'الامتحانات والنتائج',
                'timetable': 'جدول الحصص',
                'ministry': 'تقييمات ومواد الوزارة',
                'achievements': 'الإنجازات',
                'communication': 'المحادثات',
                'notifications': 'الإشعارات',
                'teacherProfile': 'الملف الشخصي',
                'permissions': 'الصلاحيات'
            };
            document.getElementById('pageTitle').textContent = currentUser?.accountType === 'parent' && pageName === 'incidents'
                ? 'المشاكل والطلبات'
                : titles[pageName] || pageName;

            const backBtn = document.getElementById('backButton');
            backBtn.style.display = pageName === 'dashboard' ? 'none' : 'flex';

            if (pageName === 'dashboard') {
                loadDashboardStats();
            } else if (!canAccess(pageName)) {
                showPage('dashboard');
                showToast('لا تملك صلاحيات الوصول', 'error');
                return;
            } else if (pageName === 'schoolInfo') renderSchoolInfo();
            else if (pageName === 'classes') renderClasses();
            else if (pageName === 'stages') renderStages();
            else if (pageName === 'students') renderStudents();
            else if (pageName === 'absence') renderAttendance();
            else if (pageName === 'search') { updateSearchFilters(); performSearch(); }
            else if (pageName === 'calendar') renderCalendar();
            else if (pageName === 'incidents') renderIncidents();
            else if (pageName === 'reports') {
                if (currentUser?.accountType === 'parent') configureParentReportsPage();
                document.getElementById('reportContent').style.display = 'none';
            }
            else if (pageName === 'teachers') renderTeachers();
            else if (pageName === 'grades') renderGrades();
            else if (pageName === 'exams') {
                renderExams().catch(error => {
                    console.error('Unable to load exams', error);
                    showToast('تعذر تحميل بيانات الامتحانات', 'error');
                });
            }
            else if (pageName === 'timetable') renderTimetable();
            else if (pageName === 'ministry') renderMinistryPage();
            else if (pageName === 'achievements') renderAchievements();
            else if (pageName === 'communication') renderCommunication();
            else if (pageName === 'teacherProfile') {
                renderTeacherProfile().catch(error => {
                    console.error('Unable to load teacher profile', error);
                    showToast('تعذر تحميل الملف الشخصي. حاول مرة أخرى أو أبلغ إدارة المدرسة.', 'error');
                });
            }
            else if (pageName === 'notifications' && !['system_manager', 'administrator'].includes(currentUser?.accountType)) renderSchoolNotifications();
            else if (pageName === 'notifications') {
                showPage('dashboard');
                showToast('لا تملك صلاحيات الوصول', 'error');
                return;
            }
            else if (pageName === 'permissions') renderSchoolPermissions();
            else if (pageName === 'settings' && currentUser?.accountType !== 'system_manager') {
                showPage('dashboard');
                showToast('لا تملك صلاحيات الوصول', 'error');
            } else if (pageName === 'settings') {
                loadBgSettings();
            }
        }

        // Parent mode is a read/follow-up experience.  The functions below keep
        // employee controls out of the DOM flow instead of waiting to reject a click.
        function setParentHidden(selector) {
            document.querySelectorAll(selector).forEach(element => {
                element.dataset.parentHidden = 'true';
                element.style.display = 'none';
            });
        }

        function applyParentPortalUI() {
            if (currentUser?.accountType !== 'parent') return;
            // Attendance is read-only; the date range dedicated to parents remains visible.
            setParentHidden('#absenceClassFilter, #absenceDate, #absencePage .page-header button:not(#backButton)');
            // Administrative buttons in pages that parents can open.
            setParentHidden('#incidentsPage .page-header .btn-primary, #addAchievementBtn, #addExamBtn');
            setParentHidden('#gradesInputCard > button, #gradeClassFilter, #gradeSubjectFilter, #gradeMaxGroup');
            setParentHidden('#timetablePage .page-header button:not([onclick="printTimetable()"])');
            setParentHidden('#timetableClassFilter');
            setParentHidden('#examClassFilter');
            // The sidebar footer stays a sign-out control, while school-management modals
            // are guarded in openModal as a second line of defence.
        }

        function resetParentPortalUI() {
            document.querySelectorAll('[data-parent-hidden="true"]').forEach(element => {
                element.style.display = '';
                delete element.dataset.parentHidden;
            });
        }

        async function getSchoolNotifications() {
            const items = await dbOperation('notifications', 'readonly', store => store.getAll()) || [];
            const scoped = items.filter(item => item.schoolName === currentUser?.schoolName);
            if (currentUser?.accountType === 'teacher') {
                const classIds = new Set((await getTeacherClassIds()).map(String));
                const studentIds = new Set((await getTeacherStudents()).map(student => String(student.studentId)));
                return scoped.filter(item =>
                    String(item.recipientId || item.accountId || '') === String(currentUser.accountId || '') ||
                    classIds.has(String(item.classId || '')) || studentIds.has(String(item.studentId || ''))
                ).sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
            }
            if (currentUser?.accountType !== 'parent') {
                return scoped.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
            }
            const childIds = currentUser.parentShowAll
                ? await getParentStudentIds()
                : new Set([getSelectedChildId()].filter(Boolean));
            const preferences = getParentNotificationPreferences();
            return scoped
                .filter(item => item.parentVisible !== false && (!item.studentId || childIds.has(Number(item.studentId))))
                .filter(item => preferences[parentNotificationCategory(item)] !== false)
                .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
        }

        function parentNotificationCategory(item) {
            const category = item.notificationCategory || item.type;
            if (['absence', 'grade', 'homework', 'message', 'schedule'].includes(category)) return category;
            if (category === 'exam') return 'grade';
            return 'message';
        }

        function getParentNotificationPreferences() {
            if (!currentUser?.accountId) return {};
            try {
                return JSON.parse(localStorage.getItem(`parentNotificationPreferences:${currentUser.accountId}`) || '{}');
            } catch (error) {
                console.error('Unable to read notification preferences', error);
                return {};
            }
        }

        function saveParentNotificationPreferences() {
            if (currentUser?.accountType !== 'parent') return;
            const section = document.getElementById('parentNotificationPreferences');
            const preferences = Object.fromEntries([...section.querySelectorAll('[data-parent-notification]')]
                .map(input => [input.dataset.parentNotification, input.checked]));
            localStorage.setItem(`parentNotificationPreferences:${currentUser.accountId}`, JSON.stringify(preferences));
            updateSchoolNotificationBadge();
            showToast('تم حفظ تفضيلات الإشعارات');
        }

        async function addParentAttendanceNotification(student, date, status, update = false) {
            if (!student?.studentId || !currentUser?.schoolName) return;
            const message = update
                 ? window.i18n.t('attendance.notice.updated', { name: student.name, date: window.i18n.formatDate(date), status: window.i18n.t(`attendance.status.${status}`) })
                : `تم تسجيل غياب ${student.name} بتاريخ ${date}.`;
            await addParentNotification(student, 'absence', message);
        }

        async function addParentNotification(student, category, message) {
            if (!student?.studentId || !currentUser?.schoolName) return;
            const result = await dbOperation('notifications', 'readwrite', store => store.add({
                schoolName: currentUser.schoolName,
                schoolId: currentUser.schoolId || null,
                studentId: Number(student.studentId),
                studentName: student.name,
                type: category,
                notificationCategory: category,
                parentVisible: true,
                message,
                read: false,
                readBy: [],
                timestamp: new Date().toISOString()
            }));
            if (result === null || result === undefined) {
                console.error('Unable to save parent notification', { studentId: student.studentId, category });
            }
        }

        function notificationIcon(type) {
            return { absence: '⚠️', incident: '🚨', grade: '📒', system: '🔔' }[type] || '🔔';
        }

        function notificationIsRead(item) {
            if (currentUser?.accountType !== 'parent') return !!item.read;
            // `read` on legacy records meant "read by everyone". New records use
            // a per-account list, so one parent never changes another parent's badge.
            return !!item.read || (item.readBy || []).map(String).includes(String(currentUser.accountId));
        }

        function notificationMarkup(item) {
            return `<div class="admin-notif ${notificationIsRead(item) ? '' : 'unread'}">
                <span style="font-size: 1.2rem;">${notificationIcon(item.type)}</span>
                <div style="flex: 1;">
                    <div>${escapeHTML(item.message)}</div>
                    <small style="color: var(--light-muted);">${escapeHTML((item.timestamp || '').replace('T', ' ').slice(0, 16))}</small>
                </div>
            </div>`;
        }

        async function renderSchoolNotifications() {
            const container = document.getElementById('schoolNotificationsList');
            if (!container) return;
            const items = await getSchoolNotifications();
            container.innerHTML = items.length
                ? items.map(notificationMarkup).join('')
                : '<div class="empty-state"><div class="icon">🔔</div><p>لا توجد إشعارات</p></div>';
            await updateSchoolNotificationBadge();
        }

        async function updateSchoolNotificationBadge() {
            const items = await getSchoolNotifications();
            const badge = document.getElementById('notificationBadge');
            if (badge) badge.textContent = items.filter(item => !notificationIsRead(item)).length;
        }

        async function openNotificationCenter() {
            const body = document.getElementById('notificationCenterBody');
            const items = await getSchoolNotifications();
            body.innerHTML = items.length
                ? items.map(notificationMarkup).join('')
                : '<p style="color: var(--light-muted); text-align: center;">لا توجد إشعارات</p>';
            for (const item of items.filter(entry => !notificationIsRead(entry))) {
                if (currentUser?.accountType === 'parent') {
                    item.readBy = [...new Set([...(item.readBy || []), String(currentUser.accountId)])];
                } else {
                    item.read = true;
                }
                await dbOperation('notifications', 'readwrite', store => store.put(item));
            }
            await updateSchoolNotificationBadge();
            openModal('notificationCenterModal');
        }

        async function clearAllNotifications() {
            const items = await getSchoolNotifications();
            if (currentUser?.accountType === 'parent') {
                for (const item of items) {
                    item.readBy = [...new Set([...(item.readBy || []), String(currentUser.accountId)])];
                    await dbOperation('notifications', 'readwrite', store => store.put(item));
                }
                closeModal('notificationCenterModal');
                await updateSchoolNotificationBadge();
                showToast('تم تعليم الإشعارات كمقروءة');
                return;
            }
            for (const item of items) {
                await dbOperation('notifications', 'readwrite', store => store.delete(item.id));
            }
            closeModal('notificationCenterModal');
            await renderSchoolNotifications();
            showToast('تم مسح الإشعارات');
        }

        function openGlobalSearch() {
            openModal('globalSearchModal');
            const input = document.getElementById('globalSearchInput');
            if (input) setTimeout(() => input.focus(), 50);
        }

        async function performGlobalSearch() {
            const container = document.getElementById('globalResultsContainer') || document.getElementById('globalSearchResults');
            if (!container) return;
            const query = (document.getElementById('globalSearchInput')?.value || '').trim();
            if (!query) {
                container.innerHTML = '<p style="color: var(--light-muted); text-align: center; padding: 20px;">اكتب للبحث...</p>';
                return;
            }
            const lower = query.toLowerCase();
            const [students, teachers, classes] = await Promise.all([
                dbOperation('students', 'readonly', store => store.getAll()),
                dbOperation('teachers', 'readonly', store => store.getAll()),
                dbOperation('classes', 'readonly', store => store.getAll())
            ]);
            let schoolStudents = (students || []).filter(s => s.schoolName === currentUser?.schoolName);
            if (currentUser?.accountType === 'parent') {
                const childIds = await getParentStudentIds();
                schoolStudents = schoolStudents.filter(s => childIds.has(Number(s.studentId)));
            } else if (currentUser?.accountType === 'teacher') {
                schoolStudents = await getTeacherStudents();
            }
            const studentHits = schoolStudents.filter(s => (s.name || '').toLowerCase().includes(lower));
            const parentView = currentUser?.accountType === 'parent';
            const teacherHits = parentView ? [] : (teachers || []).filter(t => t.schoolName === currentUser?.schoolName && (t.name || '').toLowerCase().includes(lower));
            const classHits = parentView ? [] : (classes || []).filter(c => c.schoolName === currentUser?.schoolName
                && (`${c.className || ''} ${c.classId || ''}`).toLowerCase().includes(lower));

            const sections = [
                { label: '👨‍🎓 طلاب', items: studentHits.map(s => ({ title: s.name, meta: `${s.className || '—'} • ${s.absenceCount || 0} غياب` })) },
                { label: '👨‍🏫 معلمون', items: teacherHits.map(t => ({ title: t.name, meta: t.subject || '—' })) },
                { label: '📚 فصول', items: classHits.map(c => ({ title: classLabel(c), meta: `Class ID: ${c.classId || '—'} • السعة ${c.maxStudents ?? '—'}` })) }
            ];

            container.innerHTML = sections.filter(section => section.items.length).map(section => `
                <div style="margin-bottom: 16px;">
                    <h4 style="margin-bottom: 8px; color: var(--light-muted); font-size: 0.82rem;">${section.label}</h4>
                    ${section.items.slice(0, 20).map(item => `
                        <div class="result-card">
                            <h4>${escapeHTML(item.title)}</h4>
                            <div class="result-details"><span>${escapeHTML(item.meta)}</span></div>
                        </div>`).join('')}
                </div>`).join('') || '<p style="color: var(--light-muted); text-align: center; padding: 20px;">لا توجد نتائج</p>';
        }

        async function openAccountSettings() {
            if (!currentUser?.accountId) { showToast('انتهت الجلسة، سجّل الدخول مجددًا', 'error'); return; }
            const summary = document.getElementById('accountSummary');
            if (summary) summary.innerHTML = `${infoItem(window.i18n.t('common.name'), escapeHTML(currentUser.name || '—'))}${infoItem(window.i18n.t('auth.accountType'), escapeHTML(roleLabel(currentUser.accountType)))}${infoItem(window.i18n.t('auth.username'), escapeHTML(currentUser.parentCode || currentUser.username || '—'))}`;
            ['currentAccountPassword', 'newAccountPassword', 'confirmAccountPassword'].forEach(id => document.getElementById(id).value = '');
            const preferenceSection = document.getElementById('parentNotificationPreferences');
            if (preferenceSection) {
                preferenceSection.style.display = currentUser.accountType === 'parent' ? 'block' : 'none';
                const preferences = getParentNotificationPreferences();
                preferenceSection.querySelectorAll('[data-parent-notification]').forEach(input => {
                    input.checked = preferences[input.dataset.parentNotification] !== false;
                });
            }
            openModal('accountModal');
        }

        async function changeCurrentAccountPassword() {
            if (!currentUser?.accountId) { showToast('انتهت الجلسة، سجّل الدخول مجددًا', 'error'); return; }
            const currentPassword = document.getElementById('currentAccountPassword').value;
            const newPassword = document.getElementById('newAccountPassword').value;
            const confirmPassword = document.getElementById('confirmAccountPassword').value;
            if (!currentPassword || !newPassword || !confirmPassword) { showToast('أكمل حقول كلمة المرور', 'error'); return; }
            if (newPassword.length < 4) { showToast('كلمة المرور الجديدة يجب أن تكون 4 أحرف على الأقل', 'error'); return; }
            if (newPassword !== confirmPassword) { showToast('تأكيد كلمة المرور غير مطابق', 'error'); return; }
            const account = await dbOperation('accounts', 'readonly', store => store.get(currentUser.accountId));
            if (!account || account.schoolName !== currentUser.schoolName || !await verifyPassword(currentPassword, account)) {
                showToast('كلمة المرور الحالية غير صحيحة', 'error'); return;
            }
            Object.assign(account, await hashPasswordPBKDF2(newPassword));
            const savedAccountId = await dbOperation('accounts', 'readwrite', store => store.put(account));
            if (savedAccountId !== account.id) {
                showToast('تعذر حفظ كلمة المرور الجديدة. حاول مرة أخرى', 'error');
                return;
            }
            await addAuditLog('CHANGE_PASSWORD', account.username || account.id, { accountId: account.id });
            ['currentAccountPassword', 'newAccountPassword', 'confirmAccountPassword']
                .forEach(id => { document.getElementById(id).value = ''; });
            showToast('تم تغيير كلمة المرور بنجاح');
        }

        // ===== Language =====
        function applyTranslations(lang) {
            window.i18n.setLang(lang, rerenderLocalizedView);
            const loginBtn = document.getElementById('loginLangBtnText');
            const headerBtn = document.getElementById('headerLangBtnText');
            const adminBtn = document.getElementById('adminLangBtnText');
            const label = lang === 'ar' ? '🌐 العربية' : '🌐 English';
            if (loginBtn) loginBtn.textContent = label;
            if (headerBtn) headerBtn.textContent = label;
            if (adminBtn) adminBtn.textContent = label;
            updateThemeToggles(document.body.dataset.theme === 'light' ? '☀️' : '🌙');
        }

        function rerenderLocalizedView() {
            if (!currentUser) return;
            if (currentUser.accountType === 'central_admin') {
                if (typeof centralShowPage === 'function') void centralShowPage(currentAdminPage);
                return;
            }
            if (currentPage && typeof showPage === 'function') showPage(currentPage);
        }

        function selectLanguage(lang) {
            const target = lang === 'en' ? 'en' : 'ar';
            applyTranslations(target);
            closeLangMenus();
        }

        function closeLangMenus() {
            ['loginLangDropdown', 'headerLangDropdown', 'adminLangDropdown'].forEach(id => {
                document.getElementById(id)?.classList.remove('show');
            });
        }

        function toggleLangMenu(context) {
            const dropdown = document.getElementById(context === 'header' ? 'headerLangDropdown' : 'loginLangDropdown');
            if (!dropdown) return;
            const isOpen = dropdown.classList.contains('show');
            closeLangMenus();
            if (!isOpen) dropdown.classList.add('show');
        }

        document.addEventListener('click', event => {
            if (!event.target.closest('.lang-selector-container')) closeLangMenus();
        });

        const ROLE_MATRIX = [
            { role: '🏢 الإدارة المركزية', rows: ['مراقبة وإدارة كل المدارس', 'عرض School Profile', 'إحصائيات النظام', 'بيانات حساسة بصلاحية'] },
            { role: '🏫 مدير المدرسة', rows: ['إضافة وحذف الفصول والطلاب', 'تسجيل الغياب', 'إدارة المعلمين والحسابات', 'استكمال بيانات المدرسة'] },
            { role: '👨‍🏫 المعلم', rows: ['تسجيل الغياب', 'عرض الفصول والطلاب', 'لا يمكنه التعديل'] },
            { role: '👨‍👩‍👧 ولي الأمر', rows: ['عرض الطلاب المرتبطين', 'عرض التقويم والحضور', 'لا يمكنه التعديل'] }
        ];

        async function loadPermissionDraft() {
            const school = await dbOperation('schools', 'readonly', store => store.get(currentUser.schoolName));
            const saved = school?.permissionSettings || {};
            permissionsDraft = {
                teacher: { default: { pages: {}, features: {} }, overrides: {}, ...(saved.teacher || {}) },
                parent: { default: { pages: {}, features: {} }, ...(saved.parent || {}) }
            };
            ['teacher', 'parent'].forEach(role => {
                permissionsDraft[role].default ||= { pages: {}, features: {} };
                permissionsDraft[role].default.pages ||= {};
                permissionsDraft[role].default.features ||= {};
                ACCESS_CATALOG.forEach(item => {
                    if (permissionsDraft[role].default.pages[item.page] === undefined) permissionsDraft[role].default.pages[item.page] = true;
                    item.features.forEach(([key]) => {
                        if (permissionsDraft[role].default.features[key] === undefined) permissionsDraft[role].default.features[key] = true;
                    });
                });
            });
        }
        function selectedPermissionTarget() {
            const role = document.querySelector('input[name="permissionRole"]:checked')?.value || 'teacher';
            const teacherId = document.getElementById('permissionTeacherSelect')?.value || '';
            if (role === 'teacher' && teacherId) {
                permissionsDraft.teacher.overrides ||= {};
                permissionsDraft.teacher.overrides[teacherId] ||= { pages: {}, features: {} };
                return { role, target: permissionsDraft.teacher.overrides[teacherId], inherited: permissionsDraft.teacher.default, specific: true };
            }
            return { role, target: permissionsDraft[role].default, inherited: null, specific: false };
        }
        function permissionValue(targetInfo, kind, key) {
            const local = targetInfo.target?.[kind]?.[key];
            return local === undefined && targetInfo.inherited ? targetInfo.inherited[kind]?.[key] !== false : local !== false;
        }
        function setAccessPermission(kind, key, checked) {
            const current = selectedPermissionTarget();
            current.target[kind] ||= {};
            current.target[kind][key] = checked;
            renderAccessControl();
        }
        function resetTeacherOverride() {
            const selected = document.getElementById('permissionTeacherSelect')?.value;
            if (selected) delete permissionsDraft.teacher.overrides[selected];
            renderAccessControl();
        }
        async function saveAccessControl() {
            const school = await dbOperation('schools', 'readonly', store => store.get(currentUser.schoolName));
            if (!school || !permissionsDraft) {
                showToast('تعذر تحميل بيانات المدرسة لحفظ الصلاحيات', 'error');
                return;
            }
            school.permissionSettings = permissionsDraft;
            school.updatedAt = new Date().toISOString();
            const savedSchoolName = await dbOperation('schools', 'readwrite', store => store.put(school));
            if (savedSchoolName !== school.schoolName) {
                showToast('تعذر حفظ الصلاحيات. حاول مرة أخرى', 'error');
                return;
            }
            currentUser.schoolPermissionSettings = permissionsDraft;
            await addAuditLog('UPDATE_ACCESS_SETTINGS', 'صلاحيات المستخدمين', { roles: ['teacher', 'parent'] });
            showToast('تم حفظ الصلاحيات بنجاح');
        }
        async function renderAccessControl() {
            const container = document.getElementById('accessControlBody');
            if (!container || !currentUser?.schoolName) return;
            if (!permissionsDraft) await loadPermissionDraft();
            const accounts = await getAccountsForSchool(currentUser.schoolName);
            const teachers = accounts.filter(account => account.type === 'teacher');
            const activeRole = document.querySelector('input[name="permissionRole"]:checked')?.value || 'teacher';
            const selectedTeacher = document.getElementById('permissionTeacherSelect')?.value || '';
            const targetInfo = selectedPermissionTarget();
            const targetName = targetInfo.specific ? teachers.find(t => String(t.id) === selectedTeacher)?.name || 'المعلم المحدد' : activeRole === 'teacher' ? 'جميع المعلمين' : 'جميع أولياء الأمور';
            container.innerHTML = `
                <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:16px;">
                    <div><h3 style="margin:0 0 5px;">التحكم في الصفحات والميزات</h3><p style="margin:0;color:var(--light-muted);font-size:.86rem;">اختر من تظهر له الصفحة، ثم حدّد ما يستطيع فعله بداخلها.</p></div>
                    <button class="btn btn-primary btn-small" onclick="saveAccessControl()">حفظ التغييرات</button>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
                    <label class="btn btn-secondary btn-small" style="cursor:pointer;"><input type="radio" name="permissionRole" value="teacher" ${activeRole === 'teacher' ? 'checked' : ''} onchange="renderAccessControl()"> المعلمون</label>
                    <label class="btn btn-secondary btn-small" style="cursor:pointer;"><input type="radio" name="permissionRole" value="parent" ${activeRole === 'parent' ? 'checked' : ''} onchange="renderAccessControl()"> أولياء الأمور</label>
                    ${activeRole === 'teacher' ? `<select id="permissionTeacherSelect" onchange="renderAccessControl()" style="min-width:190px;"><option value="">جميع المعلمين</option>${teachers.map(t => `<option value="${t.id}" ${String(t.id) === selectedTeacher ? 'selected' : ''}>${escapeHTML(t.name || t.username)}</option>`).join('')}</select>` : '<span class="form-hint" style="align-self:center;">تنطبق الإعدادات على جميع أولياء الأمور.</span>'}
                    ${targetInfo.specific ? '<button class="btn btn-secondary btn-small" onclick="resetTeacherOverride()">العودة لإعدادات الجميع</button>' : ''}
                </div>
                <div style="padding:10px 12px;border-radius:10px;background:var(--dark-card-hover);margin-bottom:14px;font-size:.88rem;">تعديل الإعدادات لـ <strong>${escapeHTML(targetName)}</strong></div>
                <div style="display:grid;gap:10px;">
                ${ACCESS_CATALOG.map(item => {
                    const pageOn = permissionValue(targetInfo, 'pages', item.page);
                    return `<details style="border:1px solid var(--border);border-radius:12px;padding:12px;background:var(--dark-card);" ${pageOn ? '' : ''}>
                        <summary style="display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;list-style:none;">
                            <span><strong>${item.label}</strong><small style="display:block;color:var(--light-muted);margin-top:3px;">الصفحة ${pageOn ? '✓ ظاهرة' : '✕ مخفية'}</small></span>
                            <label class="btn btn-secondary btn-small" onclick="event.stopPropagation()"><input type="checkbox" ${pageOn ? 'checked' : ''} onchange="setAccessPermission('pages','${item.page}',this.checked)"> الصفحة</label>
                        </summary>
                        <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);">
                            <strong style="font-size:.9rem;">الميزة</strong>
                            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px;margin-top:8px;">
                            ${item.features.map(([key, label]) => `<label style="padding:8px;border-radius:8px;background:var(--dark-card-hover);font-size:.86rem;"><input type="checkbox" ${permissionValue(targetInfo, 'features', key) ? 'checked' : ''} onchange="setAccessPermission('features','${key}',this.checked)"> ${label}</label>`).join('')}
                            </div>
                        </div>
                    </details>`;
                }).join('')}</div>`;
        }

        async function renderSchoolPermissions() {
            if (!['system_manager', 'administrator'].includes(currentUser?.accountType)) return;
            await loadPermissionDraft();
            await renderAccessControl();
            const matrix = document.getElementById('rolesMatrix');
            if (matrix) {
                matrix.innerHTML = ROLE_MATRIX.map(item => `
                    <div class="info-item">
                        <div class="info-label">${item.role}</div>
                        <ul style="margin: 8px 0 0; padding-inline-start: 18px; font-size: 0.85rem; color: var(--light-muted); line-height: 1.8;">
                            ${item.rows.map(row => `<li>${row}</li>`).join('')}
                        </ul>
                    </div>`).join('');
            }
            const info = document.getElementById('schoolIdentityInfo');
            if (!info || !currentUser?.schoolName) return;
            const school = await dbOperation('schools', 'readonly', store => store.get(currentUser.schoolName));
            if (!school) return;
            const status = school.status || 'incomplete';
            info.innerHTML = [
                infoItem('School Code', escapeHTML(school.schoolId || '—')),
                infoItem('School Name', escapeHTML(school.schoolName)),
                infoItem('Status', `<span class="status-pill ${status}">${SCHOOL_STATUS_LABELS[status] || status}</span>`),
                infoItem('Setup', school.setupComplete ? '✅ مكتمل' : '🟡 غير مكتمل'),
                infoItem('Registered', escapeHTML((school.registeredAt || '').slice(0, 10) || '—'))
            ].join('');
            const card = document.getElementById('schoolIdentityCard');
            if (card) {
                card.innerHTML = `<h3 style="margin-bottom: 16px;">🏫 هوية المدرسة</h3>
                    <div class="info-grid">${info.innerHTML}</div>
                    <button class="btn btn-secondary btn-small" style="margin-top: 16px;" onclick="startSchoolSetup(false)">✏️ تعديل معلومات المدرسة</button>`;
            }
        }

        async function loadDashboardStats() {
            const container = document.getElementById('dashboardStats');
            if (!currentUser) return;
            container.innerHTML = currentUser.accountType === 'parent'
                ? await getParentDashboardHTML()
                : await getDashboardStatsHTML();
        }

        async function getSelectedChildRecord() {
            const childId = getSelectedChildId();
            if (!childId) return null;
            const students = await getSchoolStudents();
            return students.find(student => Number(student.studentId) === childId) || null;
        }

        // A parent account is always scoped to the children linked by the school.
        async function getParentStudentIds() {
            if (currentUser?.accountType !== 'parent') return new Set();
            const profiles = await dbOperation('parentProfiles', 'readonly', store => store.getAll()) || [];
            const sameSchool = item => (!item.schoolName || item.schoolName === currentUser.schoolName)
                && (!item.schoolId || !currentUser.schoolId || String(item.schoolId) === String(currentUser.schoolId));
            const profile = profiles.find(item => sameSchool(item) && String(item.accountId || '') === String(currentUser.accountId || '')
                || item.schoolName === currentUser.schoolName && sameSchool(item)
                    && String(item.parentCode || '').toUpperCase() === String(currentUser.parentCode || '').toUpperCase());
            const linkedStudentIds = currentUser._cloudClaims?.role === 'parent'
                ? (currentUser._cloudProfile?.studentIds || [])
                : [...(profile?.children || []), ...(currentUser.studentIds || [])];
            return new Set(linkedStudentIds.map(Number).filter(id => Number.isSafeInteger(id) && id > 0));
        }

        async function getParentChildren() {
            const ids = await getParentStudentIds();
            const students = await getSchoolStudents();
            return students.filter(student => ids.has(Number(student.studentId)));
        }

        function getSelectedChildId() {
            return Number(currentUser?.selectedChildId) || null;
        }

        async function selectParentChild(studentId) {
            const allowed = await getParentStudentIds();
            if (String(studentId) === 'all') {
                currentUser.parentShowAll = true;
                await renderParentChildSelector();
                currentPage = 'dashboard';
                showPage('dashboard');
                return;
            }
            const id = Number(studentId);
            if (!allowed.has(id)) { showToast('هذا الطالب غير مرتبط بحسابك', 'error'); return; }
            currentUser.parentShowAll = false;
            currentUser.selectedChildId = id;
            await renderParentChildSelector();
            await updateFilters();
            await loadDashboardStats();
            const active = currentPage || 'dashboard';
            if (active !== 'dashboard') showPage(active);
        }

        async function renderParentChildSelector() {
            const bar = document.getElementById('parentGlobalChildBar');
            if (!bar) return;
            if (currentUser?.accountType !== 'parent') {
                bar.style.display = 'none';
                bar.innerHTML = '';
                return;
            }
            const children = await getParentChildren();
            if (!children.length) {
                bar.style.display = 'none';
                return;
            }
            if (!getSelectedChildId()) currentUser.selectedChildId = Number(children[0].studentId);
            const options = [
                ...(children.length > 1 ? [`<option value="all" ${currentUser.parentShowAll ? 'selected' : ''}>ملخص جميع الأبناء</option>`] : []),
                ...children.map(child => `<option value="${child.studentId}" ${!currentUser.parentShowAll && Number(child.studentId) === getSelectedChildId() ? 'selected' : ''}>${escapeHTML(child.name)} — ${escapeHTML(child.studentCode || '')}</option>`)
            ].join('');
            bar.style.display = 'block';
            bar.innerHTML = `<div class="page-card"><strong>الابن المحدد</strong><select aria-label="اختيار الابن" onchange="selectParentChild(this.value)">${options}</select><button type="button" class="btn btn-secondary btn-small" onclick="openAccountSettings()">إعدادات الحساب</button><button type="button" class="btn btn-secondary btn-small" onclick="openNotificationCenter()">مركز الإشعارات</button></div>`;
        }

        async function renderParentChildBar(children) {
            const bar = document.getElementById('parentChildBar');
            if (!bar) return;
            if (!children.length) { bar.style.display = 'none'; return; }
            const selected = getSelectedChildId() || Number(children[0].studentId);
            bar.style.display = 'block';
            bar.innerHTML = `<div class="page-card" style="margin-bottom:16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
                <strong>أبنائي</strong><select onchange="selectParentChild(this.value)" style="min-width:220px;">${children.map(child => `<option value="${child.studentId}" ${Number(child.studentId) === selected ? 'selected' : ''}>${escapeHTML(child.name)} — ${escapeHTML(child.studentCode || '')}</option>`).join('')}</select>
                <span style="color:var(--light-muted);font-size:.88rem;">تغيير الابن يحدّث كل بيانات البوابة.</span>
            </div>`;
        }


        // Compact parent dashboard: summaries only, with direct paths to full records.
        async function getParentDashboardHTML() {
            const children = await getParentChildren();
            if (!children.length) return '<div class="empty-state"><div class="icon">👨‍👩‍👧</div><p>لا يوجد أبناء مرتبطون بهذا الحساب. راجع إدارة المدرسة.</p></div>';
            if (!getSelectedChildId()) currentUser.selectedChildId = Number(children[0].studentId);
            await refreshSchoolClasses();
            const [attendanceRows, gradeRows, examRows, noticeRows, messageRows, incidentRows] = await Promise.all([
                dbOperation('attendance', 'readonly', store => store.getAll()),
                dbOperation('grades', 'readonly', store => store.getAll()),
                dbOperation('exams', 'readonly', store => store.getAll()),
                dbOperation('notifications', 'readonly', store => store.getAll()),
                dbOperation('messages', 'readonly', store => store.getAll()),
                dbOperation('incidents', 'readonly', store => store.getAll())
            ]);
            const attendance = attendanceRows || [], grades = gradeRows || [], exams = examRows || [];
            const notifications = noticeRows || [], messages = messageRows || [], incidents = incidentRows || [];
            const notificationPreferences = getParentNotificationPreferences();
            const now = new Date();
            const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
            const monday = new Date(now);
            monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
            const weekStart = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
            const dashboardCard = async child => {
                const id = Number(child.studentId), classId = recordClassId(child), cls = classById(classId);
                const ownAttendance = attendance.filter(row => Number(row.studentId) === id && row.schoolName === currentUser.schoolName);
                const todays = ownAttendance.filter(row => row.date === today).sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
                const latestStatus = todays[0]?.status;
                const ownGrades = grades.filter(row => Number(row.studentId) === id && row.schoolName === currentUser.schoolName && row.status !== 'draft')
                    .sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0)).slice(0, 3);
                const upcomingExams = exams.filter(row => row.schoolName === currentUser.schoolName && classId && inClass(row, classId) && row.status !== 'draft' && row.date >= today)
                    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
                const ownExams = upcomingExams.slice(0, 3);
                const ownNotices = notifications.filter(row => row.schoolName === currentUser.schoolName && row.parentVisible !== false
                    && (!row.studentId || Number(row.studentId) === id)
                    && notificationPreferences[parentNotificationCategory(row)] !== false)
                    .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0)).slice(0, 4);
                const unreadMessageCount = messages.filter(row => row.schoolName === currentUser.schoolName
                    && row.senderId !== currentUser.accountId
                    && ((classId && row.classId === classId && row.type !== 'private')
                        || (row.type === 'private' && String(row.recipientId || '') === String(currentUser.accountId)))
                    && (row.read === false || (Array.isArray(row.readBy) && !row.readBy.map(String).includes(String(currentUser.accountId))))).length;
                const ownMessages = messages.filter(row => row.schoolName === currentUser.schoolName
                    && ((classId && row.classId === classId && row.type !== 'private')
                        || (row.type === 'private' && (!row.studentId || Number(row.studentId) === id)
                            && (String(row.senderId) === String(currentUser.accountId) || String(row.recipientId) === String(currentUser.accountId)))))
                    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 3);
                const ownHomework = messages.filter(row => classId && row.schoolName === currentUser.schoolName && row.classId === classId && row.type === 'assignment')
                    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 3);
                const weeklyHomework = messages.filter(row => classId && row.schoolName === currentUser.schoolName && row.classId === classId
                    && row.type === 'assignment' && String(row.createdAt || '').slice(0, 10) >= weekStart && String(row.createdAt || '').slice(0, 10) <= today);
                const ownIncidents = incidents.filter(row => Number(row.studentId) === id && row.schoolName === currentUser.schoolName
                    && (row.createdBy?.accountId === currentUser.accountId || (!row.parentRequest && row.parentVisible === true)))
                    .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0)).slice(0, 2);
                const weekAttendance = ownAttendance.filter(row => row.date >= weekStart && row.date <= today);
                const weekGrades = grades.filter(row => Number(row.studentId) === id && row.schoolName === currentUser.schoolName
                    && row.status !== 'draft' && String(row.date || row.createdAt || '').slice(0, 10) >= weekStart
                    && String(row.date || row.createdAt || '').slice(0, 10) <= today);
                const weekExams = upcomingExams.filter(row => row.date <= (() => {
                    const end = new Date(monday);
                    end.setDate(monday.getDate() + 6);
                    return `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;
                })());
                const photo = child.photo || child.image || child.avatar || '';
                const studentCard = `<button type="button" class="page-card parent-child-card" onclick="selectParentChild(${id})">
                    ${photo ? `<img src="${escapeHTML(photo)}" alt="صورة ${escapeHTML(child.name)}" loading="lazy" class="parent-child-photo">` : '<span class="parent-child-avatar" aria-hidden="true">👤</span>'}
                    <strong>${escapeHTML(child.name)}</strong><span>${escapeHTML(STAGE_LABELS[child.stage] || child.stage || 'المرحلة غير محددة')} · الصف ${escapeHTML(child.grade || '—')} · ${escapeHTML(classLabel(cls) || child.className || 'الفصل غير محدد')}</span>
                </button>`;
                const row = (title, body, page) => `<section class="page-card parent-dashboard-section"><div class="parent-dashboard-section-heading"><h3>${title}</h3><button type="button" class="btn btn-secondary btn-small" onclick="${page === 'notifications' ? 'openNotificationCenter()' : `showPage('${page}')`}">عرض التفاصيل</button></div>${body}</section>`;
                const absentCount = ownAttendance.filter(row => row.status === 'absent').length;
                const todayText = { present: 'حاضر', absent: 'غائب', late: 'متأخر' }[latestStatus] || 'غير مسجل';
                const recentGrades = ownGrades.length ? ownGrades.map(row => `<div class="student-row"><span class="name">${escapeHTML(row.subject || '—')} · ${escapeHTML(row.assessmentType || row.type || 'تقييم')}</span><span>${escapeHTML(String(row.grade ?? '—'))}/${escapeHTML(String(row.maxGrade ?? '—'))}</span></div>`).join('') : '<p>لا توجد درجات منشورة.</p>';
                const homework = ownHomework.length ? ownHomework.map(row => {
                    const due = row.dueDate || row.deadline || row.submissionDate;
                    return `<div class="student-row"><span class="name">${escapeHTML(row.subject || 'واجب')} · ${escapeHTML(row.senderName || 'المدرسة')}</span><span>${escapeHTML(due || 'موعد التسليم غير مسجل')}</span><p>${escapeHTML(row.text || '')}</p></div>`;
                }).join('') : '<p>لا توجد واجبات منشورة في رسائل الفصل.</p>';
                const examList = ownExams.length ? ownExams.map(row => `<div class="student-row"><span class="name">${escapeHTML(row.subject || 'امتحان')}</span><span>${escapeHTML(row.date || 'الموعد غير محدد')} ${escapeHTML(row.time || '')}</span></div>`).join('') : '<p>لا توجد امتحانات قادمة مسجلة.</p>';
                const alertList = ownNotices.length ? ownNotices.map(notificationMarkup).join('') : '<p>لا توجد تنبيهات منشورة.</p>';
                const latestMessages = ownMessages.length ? ownMessages.map(row => `<div class="student-row"><span class="name">${escapeHTML(row.senderName || 'المدرسة')}</span><span>${escapeHTML(String(row.createdAt || '').replace('T', ' ').slice(0, 16))}</span><p>${escapeHTML(row.text || '')}</p></div>`).join('') : '<p>لا توجد رسائل صفية منشورة.</p>';
                const weekly = `<div class="stats-grid"><div class="stat-card"><div class="stat-value">${weekAttendance.filter(row => row.status === 'absent').length}</div><div class="stat-label">غياب مسجل هذا الأسبوع</div></div><div class="stat-card"><div class="stat-value">${weekGrades.length}</div><div class="stat-label">درجات جديدة</div></div><div class="stat-card"><div class="stat-value">${weeklyHomework.length}</div><div class="stat-label">واجبات منشورة</div></div><div class="stat-card"><div class="stat-value">${weekExams.length}</div><div class="stat-label">امتحانات هذا الأسبوع</div></div></div><p class="form-hint">الواجبات المكتملة والمتأخرة وملاحظات المعلمين غير متاحة في السجلات الحالية، ولا تُحتسب افتراضيًا.</p>`;
                const statsMarkup = `<div class="stat-card ${latestStatus === 'absent' ? 'danger' : latestStatus === 'present' ? 'success' : ''}"><div class="stat-value">${todayText}</div><div class="stat-label">حالة حضور اليوم</div></div><div class="stat-card danger"><div class="stat-value">${absentCount}</div><div class="stat-label">أيام غياب مسجلة</div></div><div class="stat-card"><div class="stat-value">${ownGrades.length}</div><div class="stat-label">أحدث الدرجات المعروضة</div></div><div class="stat-card warning"><div class="stat-value">${ownExams.length}</div><div class="stat-label">أقرب الامتحانات المعروضة</div></div><div class="stat-card"><div class="stat-value">${unreadMessageCount}</div><div class="stat-label">رسائل غير مقروءة حسب بيانات الرسائل</div></div>`;
                return { child, studentCard, statsMarkup, cardSummary: `${studentCard}<div class="stats-grid">${statsMarkup}</div>`, sections: [
                    row('آخر الدرجات المنشورة', recentGrades, 'grades'),
                    row('الواجبات القادمة', homework, 'communication'),
                    row('الامتحانات القادمة', examList, 'exams'),
                    row('آخر الرسائل', latestMessages, 'communication'),
                    row('التنبيهات المهمة', alertList, 'notifications'),
                    row('المشاكل والطلبات', ownIncidents.length ? ownIncidents.map(row => `<div class="student-row"><span class="name">${escapeHTML(row.title || 'طلب')}</span><span>${escapeHTML({ open: 'جديد', in_progress: 'قيد المراجعة', closed: 'تم الحل' }[row.status] || 'قيد المراجعة')}</span></div>`).join('') : '<p>لا توجد طلبات مرتبطة بهذا الابن.</p>', 'incidents'),
                    row('التقرير الأسبوعي', weekly, 'dashboard')
                ] };
            };

            if (currentUser.parentShowAll && children.length > 1) {
                const summaries = await Promise.all(children.map(dashboardCard));
                return `<div class="page-card"><h2>لوحة تحكم ولي الأمر</h2><p>ملخص أبنائك بناءً على السجلات المنشورة. عدم وجود سجل لا يعني الغياب.</p></div>
                    <h3 class="parent-dashboard-title">الأبناء</h3><div class="parent-child-cards">${summaries.map(summary => summary.studentCard).join('')}</div>
                    ${summaries.map(summary => `<section class="page-card"><h3>${escapeHTML(summary.child.name)} · ملخص اليوم</h3><div class="stats-grid">${summary.statsMarkup}</div><button type="button" class="btn btn-primary btn-small" onclick="selectParentChild(${Number(summary.child.studentId)})">فتح ملف الابن</button></section>`).join('')}`;
            }
            const child = await getSelectedChildRecord();
            if (!child) return '<div class="empty-state"><p>تعذر العثور على بيانات الطالب.</p></div>';
            const summary = await dashboardCard(child);
            return `<div class="page-card parent-dashboard-welcome"><h2>أهلًا بك في بوابة ولي الأمر</h2><p>تابع الحضور والدرجات والواجبات والامتحانات والرسائل المنشورة لأبنائك.</p></div>
                ${summary.cardSummary}${summary.sections.join('')}`;
        }

        function goBack() {
            showPage('dashboard');
        }

async function updateFilters() {
            const isParentView = currentUser?.accountType === 'parent';
            const child = isParentView ? await getSelectedChildRecord() : null;
            let schoolClasses = await refreshSchoolClasses();
            schoolClasses = [...schoolClasses].sort(classSort);
            if (isParentView && child) {
                schoolClasses = schoolClasses.filter(c => inClass(child, c.classId));
            } else if (currentUser?.accountType === 'teacher') {
                schoolClasses = await getTeacherClasses();
            }

            const classOptions = classOptionsHtml(schoolClasses, { includeAll: true, allLabel: 'جميع الفصول' });
            const classOptions2 = classOptionsHtml(schoolClasses);
            const childClassId = child ? (recordClassId(child) || '') : '';

            document.getElementById('studentClassFilter').innerHTML = classOptions;
            if (isParentView) document.getElementById('studentClassFilter').value = '';
            document.getElementById('absenceClassFilter').innerHTML = classOptions2;
            document.getElementById('newStudentClass').innerHTML = classOptions2;
            document.getElementById('gradeClassFilter').innerHTML = classOptions2;
            document.getElementById('timetableClassFilter').innerHTML = classOptions2;
            if (child) {
                ['absenceClassFilter', 'gradeClassFilter', 'timetableClassFilter', 'calendarClassFilter'].forEach(id => {
                    const element = document.getElementById(id);
                    if (element) element.value = childClassId;
                });
            }

            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            let schoolStudents = students.filter(s => s.schoolName === currentUser?.schoolName);
            if (isParentView) {
                const childIds = await getParentStudentIds();
                schoolStudents = schoolStudents.filter(s => childIds.has(Number(s.studentId)));
            } else if (currentUser?.accountType === 'teacher') {
                schoolStudents = await getTeacherStudents();
            }
            const calendarStudentFilter = document.getElementById('calendarStudentFilter');
            calendarStudentFilter.innerHTML = '<option value="">اختر الطالب</option>' + schoolStudents.map(s => `<option value="${s.studentId}">${escapeHTML(s.name)}</option>`).join('');
            if (child) calendarStudentFilter.value = String(child.studentId);

            const teachers = await dbOperation('teachers', 'readonly', store => store.getAll()) || [];
            const schoolTeachers = teachers.filter(t => t.schoolName === currentUser?.schoolName);
            let schoolSubjects = await getCurrentSchoolSubjects();
            if (currentUser?.accountType === 'teacher') {
                const teacherSubjects = await getTeacherSubjects();
                schoolSubjects = schoolSubjects.filter(subject => teacherSubjects.includes(subject.name));
            }
            const subjectOptions = '<option value="">جميع التخصصات</option>' + schoolSubjects.map(s => `<option value="${escapeHTML(s.name)}">${escapeHTML(s.name)}</option>`).join('');
            document.getElementById('teacherSubjectFilter').innerHTML = subjectOptions;
            let gradeSubjects = [...new Set(schoolTeachers.map(teacher => String(teacher.subject || '').trim()).filter(Boolean))];
            if (currentUser?.accountType === 'teacher') {
                const teacherSubjects = await getTeacherSubjects();
                gradeSubjects = gradeSubjects.filter(subject => teacherSubjects.includes(subject));
            }
            document.getElementById('gradeSubjectFilter').innerHTML = '<option value="">اختر المادة</option>' + gradeSubjects.map(subject => `<option value="${escapeHTML(subject)}">${escapeHTML(subject)}</option>`).join('');

            // Calendar class filter
            document.getElementById('calendarClassFilter').innerHTML = classOptions2;

            const teacherOptions = schoolTeachers.map(t => `<option value="${escapeHTML(t.name)}">${escapeHTML(t.name)}</option>`).join('');
            const timetableTeacher = document.getElementById('timetableTeacher');
            if (timetableTeacher) timetableTeacher.innerHTML = teacherOptions;
        }

        function openModal(id) { document.getElementById(id).classList.add('active'); }
        function closeModal(id) { document.getElementById(id).classList.remove('active'); }

// School Info & Stages
        async function renderSchoolInfo() {
            const container = document.getElementById('schoolInfoContent');
            const schoolName = currentUser?.schoolName;
            if (!schoolName) {
                container.innerHTML = '<div class="empty-state"><div class="icon">🏫</div><p>لا توجد بيانات مدرسة</p></div>';
                return;
            }
            const [school, classes, students, teachers] = await Promise.all([
                dbOperation('schools', 'readonly', store => store.get(schoolName)),
                dbOperation('classes', 'readonly', store => store.getAll()),
                dbOperation('students', 'readonly', store => store.getAll()),
                dbOperation('teachers', 'readonly', store => store.getAll())
            ]);
            const schoolClasses = (classes || []).filter(c => c.schoolName === schoolName);
            const schoolStudents = (students || []).filter(s => s.schoolName === schoolName);
            const schoolTeachers = (teachers || []).filter(t => t.schoolName === schoolName);
            const location = school?.location || {};
            const building = school?.building || {};
            const stages = [...new Set([
                ...(school?.stages || []).map(item => typeof item === 'string' ? item : item?.stage),
                ...schoolClasses.map(cls => cls.stage)
            ].filter(Boolean))];
            const row = (label, value) => `
                <div class="student-row" style="margin-bottom: 8px;">
                    <span class="name">${escapeHTML(label)}</span>
                    <span>${escapeHTML(value ?? '—')}</span>
                </div>`;

            container.innerHTML = `
                <div class="page-card">
                    <div style="display: flex; align-items: center; gap: 16px; margin-bottom: 20px;">
                        <img id="schoolInfoLogo" src="" alt="" style="width: 70px; height: 70px; border-radius: 50%; object-fit: cover; border: 2px solid var(--border); display: none;">
                        <div>
                            <h3 style="font-size: 1.3rem;">${escapeHTML(school?.schoolName || schoolName)}</h3>
                            <p style="color: var(--light-muted);">School ID: ${escapeHTML(school?.schoolId || '—')}</p>
                        </div>
                    </div>
                    ${row('النوع', { government: 'حكومي', private: 'خاص', official: 'رسمي' }[school?.schoolType] || school?.schoolType)}
                    ${row('الهاتف', school?.phone)}
                    ${row('البريد الإلكتروني', school?.email)}
                    ${row('المحافظة', location.governorate)}
                    ${row('المدينة / المركز', location.city)}
                    ${row('العنوان', location.address)}
                </div>

                <div class="page-card">
                    <h3 style="margin-bottom: 16px;">📊 أرقام المدرسة</h3>
                    <div class="stats-grid">
                        <div class="stat-card"><div class="stat-value">${schoolStudents.length}</div><div class="stat-label">الطلاب</div></div>
                        <div class="stat-card"><div class="stat-value">${schoolTeachers.length}</div><div class="stat-label">المعلمون</div></div>
                        <div class="stat-card"><div class="stat-value">${schoolClasses.length}</div><div class="stat-label">الفصول</div></div>
                        <div class="stat-card"><div class="stat-value">${stages.length}</div><div class="stat-label">المراحل التعليمية</div></div>
                    </div>
                </div>

                <div class="page-card">
                    <h3 style="margin-bottom: 16px;">🏗️ المرافق</h3>
                    <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                        <span class="absence-badge normal">الأدوار: ${building.floors ?? 0}</span>
                        <span class="absence-badge normal">الفصول: ${building.classrooms ?? 0}</span>
                        <span class="absence-badge normal">المعامل: ${building.labs ?? 0}</span>
                        <span class="absence-badge normal">الملاعب: ${building.playgrounds ?? 0}</span>
                        <span class="absence-badge normal">مكتبة: ${building.library ? 1 : 0}</span>
                        <span class="absence-badge normal">معمل كمبيوتر: ${building.computerLab ? 1 : 0}</span>
                        <span class="absence-badge normal">عيادة: ${building.medicalRoom ? 1 : 0}</span>
                        <span class="absence-badge normal">مسرح: ${building.theater ? 1 : 0}</span>
                        <span class="absence-badge normal">مرافق أخرى: ${escapeHTML(building.otherFacilities?.trim() || '0')}</span>
                    </div>
                </div>

                <div class="page-card">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                        <h3>🪜 المراحل التعليمية</h3>
                        <button class="btn btn-secondary btn-small" onclick="showPage('stages')">عرض المراحل</button>
                    </div>
                    ${stages.length ? stages.map(stage => {
                        const stageKey = typeof stage === 'string' ? stage : stage?.stage;
                        const stageClasses = schoolClasses.filter(c => c.stage === stageKey);
                        const stageStudents = schoolStudents.filter(s => inClass(s, stageClasses.find(c => c.classId === recordClassId(s))?.classId));
                        return `<div class="stat-box" style="margin-bottom: 10px; text-align: right;">
                            <div style="font-weight: 600;">${escapeHTML(STAGE_LABELS[stageKey] || stageKey || '—')}</div>
                            <div class="label">${stageClasses.length} فصل • ${stageStudents.length} طالب</div>
                        </div>`;
                    }).join('') : '<p style="color: var(--light-muted);">لم يتم تسجيل مراحل تعليمية بعد.</p>'}
                </div>

                ${school?.image ? `
                <div class="page-card">
                    <h3 style="margin-bottom: 16px;">🖼️ صورة المدرسة</h3>
                    <img id="schoolInfoImage" src="${escapeHTML(school.image)}" alt="${escapeHTML(school.schoolName || schoolName)}"
                         style="width:100%;max-width:520px;display:block;border-radius:12px;border:1px solid var(--border);">
                </div>` : ''}`;

            const logo = document.getElementById('schoolInfoLogo');
            if (logo && school?.logo) {
                logo.src = school.logo;
                logo.style.display = 'block';
            }
        }

        async function renderStages() {
            const container = document.getElementById('stagesContent');
            const schoolName = currentUser?.schoolName;
            if (!schoolName) { container.innerHTML = ''; return; }
            const [school, classes, students] = await Promise.all([
                dbOperation('schools', 'readonly', store => store.get(schoolName)),
                dbOperation('classes', 'readonly', store => store.getAll()),
                dbOperation('students', 'readonly', store => store.getAll())
            ]);
            schoolClassCache = (classes || []).filter(c => c.schoolName === schoolName);
            const schoolStudents = (students || []).filter(s => s.schoolName === schoolName);
            const stages = [...new Set([
                ...(school?.stages || []).map(item => typeof item === 'string' ? item : item?.stage),
                ...schoolClassCache.map(cls => cls.stage)
            ].filter(Boolean))];

            if (!stages.length) {
                container.innerHTML = '<div class="empty-state"><div class="icon">🪜</div><p>لم يتم تسجيل مراحل تعليمية بعد</p></div>';
                return;
            }

            container.innerHTML = stages.map(stageKey => {
                const stageClasses = schoolClassCache.filter(c => c.stage === stageKey).sort(classSort);
                const grades = [...new Set(stageClasses.map(c => String(c.grade ?? '')))];
                return `
                    <div class="page-card">
                        <div class="page-header" style="margin-bottom: 16px;">
                            <h3 style="color: var(--primary-light);">${escapeHTML(STAGE_LABELS[stageKey] || stageKey)}</h3>
                            <span style="color: var(--light-muted); font-size: 0.85rem;">${stageClasses.length} فصل</span>
                        </div>
                        ${grades.length ? grades.map(grade => {
                            const gradeClasses = stageClasses.filter(c => String(c.grade ?? '') === grade);
                            const gradeLabel = grade || 'كل الصفوف';
                            return `
                                <div style="margin-bottom: 16px;">
                                    <h4 style="margin-bottom: 10px; color: var(--light-muted);">الصف: ${escapeHTML(gradeLabel)}</h4>
                                    <div class="classes-grid">
                                        ${gradeClasses.map(cls => {
                                            const classStudents = schoolStudents.filter(s => inClass(s, cls.classId));
                                            const encoded = encodeURIComponent(cls.classId).replace(/'/g, '%27');
                                            return `
                                                <div class="class-card" style="cursor: pointer;" onclick="openClassFile(decodeURIComponent('${encoded}'))">
                                                    <div class="class-card-header">
                                                        <h3>${escapeHTML(cls.className)}</h3>
                                                        <div class="class-card-actions"><span class="absence-badge normal">${escapeHTML(cls.classId)}</span></div>
                                                    </div>
                                                    <div class="class-card-body">
                                                        <div class="stat-box"><div class="number">${classStudents.length}</div><div class="label">طالب</div></div>
                                                    </div>
                                                </div>`;
                                        }).join('')}
                                    </div>
                                </div>`;
                        }).join('') : '<p style="color: var(--light-muted);">لا توجد فصول في هذه المرحلة بعد.</p>'}
                    </div>`;
            }).join('');
        }

        function openManageStagesModal() {
            showPage('settings');
            showToast('يمكن تعديل المراحل والصفوف من إعدادات المدرسة');
        }

        // School-scoped backup and restore
        const SCHOOL_BACKUP_FORMAT = 'MegaSchoolSchoolBackup';
        const SCHOOL_BACKUP_VERSION = 2;
        const LEGACY_SCHOOL_BACKUP_STORES = ['schools', ...SCHOOL_SCOPED_STORES];
        const SCHOOL_BACKUP_STORES = ['schools', ...SCHOOL_SCOPED_STORES.filter(name => name !== 'accounts')];

        function withoutSchoolCredentials(record) {
            const {
                password, passwordHash, passwordSalt, passwordIterations, algorithm, accounts,
                ...safeRecord
            } = record;
            return safeRecord;
        }

        function isBackupRecordForSchool(record, school, storeName) {
            if (!record || typeof record !== 'object') return false;
            if (storeName === 'schools') return record.schoolName === school.schoolName;
            if (record.schoolName) return record.schoolName === school.schoolName;
            return !!school.schoolId && record.schoolId !== undefined
                && String(record.schoolId) === String(school.schoolId);
        }

        async function readBackupStore(storeName) {
            return new Promise((resolve, reject) => {
                let transaction;
                try {
                    transaction = db.transaction([storeName], 'readonly');
                    const request = transaction.objectStore(storeName).getAll();
                    request.onsuccess = () => resolve(request.result || []);
                    request.onerror = () => reject(request.error || new Error(`تعذرت قراءة ${storeName}`));
                    transaction.onabort = () => reject(transaction.error || new Error(`تعذرت قراءة ${storeName}`));
                } catch (error) {
                    reject(error);
                }
            });
        }

        function schoolBackupHistoryKey() {
            return `schoolBackupHistory:${encodeURIComponent(currentUser.schoolId || currentUser.schoolName)}`;
        }

        function readSchoolBackupHistory() {
            try {
                const history = JSON.parse(localStorage.getItem(schoolBackupHistoryKey()) || '[]');
                return Array.isArray(history) ? history : [];
            } catch (error) {
                console.error('Unable to read backup history', error);
                return [];
            }
        }

        function renderSchoolBackupHistory() {
            const history = readSchoolBackupHistory();
            const lastBackup = history.find(item => item.action === 'download');
            document.getElementById('lastBackupInfo').textContent = lastBackup?.createdAt
                ? window.i18n.formatDate(lastBackup.createdAt, { dateStyle: 'medium', timeStyle: 'short' })
                : 'لم يتم تنزيل نسخة بعد';
            const list = document.getElementById('backupHistoryList');
            list.innerHTML = history.length ? history.map(item => `
                <div class="student-row" style="margin-bottom:8px;">
                    <span class="name">${escapeHTML(item.action === 'restore' ? 'استعادة نسخة' : 'تنزيل نسخة')}</span>
                    <span>${escapeHTML(window.i18n.formatDate(item.createdAt, { dateStyle: 'medium', timeStyle: 'short' }))}</span>
                </div>`).join('') : '<p class="form-hint">سيظهر هنا سجل النسخ التي أُنشئت أو استُعيدت على هذا المتصفح.</p>';
        }

        function recordSchoolBackupAction(action) {
            const history = readSchoolBackupHistory();
            history.unshift({ action, createdAt: new Date().toISOString() });
            try {
                localStorage.setItem(schoolBackupHistoryKey(), JSON.stringify(history.slice(0, 10)));
            } catch (error) {
                console.error('Unable to save backup history', error);
                showToast('تمت العملية، لكن تعذر تحديث سجل النسخ المحلي', 'warning');
            }
            renderSchoolBackupHistory();
        }

        async function openBackupRestoreModal() {
            if (!requireSchoolRole('system_manager', 'administrator', { message: 'إدارة النسخ الاحتياطية متاحة لإدارة المدرسة فقط' })) return;
            try {
                const school = await dbOperation('schools', 'readonly', store => store.get(currentUser.schoolName));
                if (!school) throw new Error('بيانات المدرسة غير موجودة');
                const counts = await Promise.all(['students', 'classes', 'attendance', 'teachers'].map(async storeName =>
                    (await readBackupStore(storeName)).filter(record => isBackupRecordForSchool(record, school, storeName)).length));
                ['backupStudentsCount', 'backupClassesCount', 'backupAttendanceCount', 'backupTeachersCount']
                    .forEach((id, index) => { document.getElementById(id).textContent = String(counts[index]); });
                renderSchoolBackupHistory();
                openModal('backupRestoreModal');
            } catch (error) {
                console.error('Unable to load backup information', error);
                showToast(error.message || 'تعذر تحميل بيانات النسخ الاحتياطي', 'error');
            }
        }

        async function createBackup() {
            if (!requireSchoolRole('system_manager', 'administrator', { message: 'إنشاء نسخة احتياطية متاح لإدارة المدرسة فقط' })) return;
            try {
                const school = await dbOperation('schools', 'readonly', store => store.get(currentUser.schoolName));
                if (!school) throw new Error('بيانات المدرسة غير موجودة');
                const storeNames = SCHOOL_BACKUP_STORES.filter(name => db.objectStoreNames.contains(name));
                const stores = {};
                for (const storeName of storeNames) {
                    const records = (await readBackupStore(storeName))
                        .filter(record => isBackupRecordForSchool(record, school, storeName));
                    stores[storeName] = storeName === 'schools' ? records.map(withoutSchoolCredentials) : records;
                }
                const backup = {
                    format: SCHOOL_BACKUP_FORMAT,
                    version: SCHOOL_BACKUP_VERSION,
                    createdAt: new Date().toISOString(),
                    school: { schoolName: school.schoolName, schoolId: school.schoolId || null },
                    stores
                };
                const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                const safeName = school.schoolName.replace(/[\\/:*?"<>|]+/g, '-');
                link.href = url;
                link.download = `MegaSchool-${safeName}-${new Date().toISOString().slice(0, 10)}.json`;
                document.body.appendChild(link);
                link.click();
                link.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
                recordSchoolBackupAction('download');
                showToast('تم إنشاء نسخة احتياطية وتنزيلها');
            } catch (error) {
                console.error('Unable to create school backup', error);
                showToast(error.message || 'تعذر إنشاء النسخة الاحتياطية', 'error');
            }
        }

        function backupRecordKey(record, keyPath) {
            if (Array.isArray(keyPath)) {
                const key = keyPath.map(path => record[path]);
                if (key.some(value => value === undefined)) throw new Error('تحتوي النسخة على سجل بلا مفتاح صالح');
                return JSON.stringify(key);
            }
            const key = record[keyPath];
            if (key === undefined) throw new Error('تحتوي النسخة على سجل بلا مفتاح صالح');
            return JSON.stringify(key);
        }

        async function restoreSchoolBackup(backup) {
            if (!backup || backup.format !== SCHOOL_BACKUP_FORMAT || ![1, SCHOOL_BACKUP_VERSION].includes(backup.version)
                || !backup.school || !backup.stores || typeof backup.stores !== 'object' || Array.isArray(backup.stores)) {
                throw new Error('صيغة النسخة الاحتياطية غير مدعومة أو الملف غير صالح');
            }
            const school = await dbOperation('schools', 'readonly', store => store.get(currentUser.schoolName));
            if (!school) throw new Error('بيانات المدرسة غير موجودة');
            if (backup.school.schoolName !== school.schoolName
                || (backup.school.schoolId && school.schoolId && String(backup.school.schoolId) !== String(school.schoolId))) {
                throw new Error('هذه النسخة تخص مدرسة مختلفة، ولم يتم تغيير أي بيانات');
            }

            const storeNames = SCHOOL_BACKUP_STORES.filter(name => db.objectStoreNames.contains(name));
            const expectedBackupStores = backup.version === 1 ? LEGACY_SCHOOL_BACKUP_STORES : SCHOOL_BACKUP_STORES;
            const backupStoreNames = Object.keys(backup.stores);
            if (backupStoreNames.length !== expectedBackupStores.length
                || expectedBackupStores.some(name => !Object.prototype.hasOwnProperty.call(backup.stores, name))) {
                throw new Error('النسخة غير مكتملة أو أُنشئت بإصدار مختلف من النظام');
            }
            for (const storeName of expectedBackupStores) {
                const records = backup.stores[storeName];
                if (!Array.isArray(records) || (storeName !== 'accounts'
                    && records.some(record => !isBackupRecordForSchool(record, school, storeName)))) {
                    throw new Error(`بيانات ${storeName} في النسخة غير صالحة أو تخص مدرسة أخرى`);
                }
            }
            if (backup.stores.schools.length !== 1) throw new Error('بيانات المدرسة في النسخة غير مكتملة');

            const recordCount = storeNames.reduce((count, name) => count + backup.stores[name].length, 0);
            if (!confirm(`سيتم استبدال بيانات مدرسة «${school.schoolName}» بالنسخة المختارة (${recordCount} سجل). لن تتأثر بيانات المدارس الأخرى. هل تريد المتابعة؟`)) return false;

            await new Promise((resolve, reject) => {
                let transaction;
                let failure = null;
                try {
                    transaction = db.transaction(storeNames, 'readwrite');
                    const existingByStore = {};
                    let pending = storeNames.length;
                    transaction.oncomplete = () => resolve();
                    transaction.onabort = () => reject(failure || transaction.error || new Error('تم إلغاء استعادة النسخة'));
                    transaction.onerror = () => { failure = transaction.error || new Error('تعذر استعادة النسخة'); };

                    for (const storeName of storeNames) {
                        const objectStore = transaction.objectStore(storeName);
                        const request = objectStore.getAll();
                        request.onsuccess = () => {
                            existingByStore[storeName] = request.result || [];
                            pending--;
                            if (pending) return;
                            try {
                                for (const name of storeNames) {
                                    const store = transaction.objectStore(name);
                                    const existing = existingByStore[name];
                                    const backupRows = name === 'schools'
                                        ? backup.stores[name].map(withoutSchoolCredentials)
                                        : backup.stores[name];
                                    const backupKeys = new Set(backupRows.map(record => backupRecordKey(record, store.keyPath)));
                                    const foreignConflict = existing.find(record =>
                                        !isBackupRecordForSchool(record, school, name)
                                        && backupKeys.has(backupRecordKey(record, store.keyPath)));
                                    if (foreignConflict) {
                                        throw new Error(`تعارض مفتاح في ${name} مع بيانات أخرى. لم يتم استبدال أي بيانات`);
                                    }
                                    existing.filter(record => isBackupRecordForSchool(record, school, name))
                                        .forEach(record => store.delete(backupRecordKeyValue(record, store.keyPath)));
                                    backupRows.forEach(record => store.put(record));
                                }
                            } catch (error) {
                                failure = error;
                                transaction.abort();
                            }
                        };
                        request.onerror = () => {
                            failure = request.error || new Error(`تعذرت قراءة ${storeName} للاستعادة`);
                            transaction.abort();
                        };
                    }
                } catch (error) {
                    reject(error);
                }
            });
            return true;
        }

        function backupRecordKeyValue(record, keyPath) {
            if (Array.isArray(keyPath)) return keyPath.map(path => record[path]);
            return record[keyPath];
        }

        async function handleBackupRestore(input) {
            const file = input.files?.[0];
            if (!file) return;
            if (file.size > 100 * 1024 * 1024) {
                showToast('حجم ملف النسخة يتجاوز الحد المسموح (100MB)', 'error');
                input.value = '';
                return;
            }
            try {
                const backup = JSON.parse(await file.text());
                const restored = await restoreSchoolBackup(backup);
                if (!restored) return;
                currentUser.schoolPermissionSettings = backup.stores.schools[0].permissionSettings || {};
                recordSchoolBackupAction('restore');
                await addAuditLog('RESTORE_SCHOOL_BACKUP', currentUser.schoolName, { recordCount: Object.values(backup.stores).reduce((sum, rows) => sum + rows.length, 0) });
                await openBackupRestoreModal();
                showToast('تمت استعادة النسخة الاحتياطية بنجاح');
            } catch (error) {
                console.error('Unable to restore school backup', error);
                showToast(error.message || 'تعذرت استعادة النسخة الاحتياطية', 'error');
            } finally {
                input.value = '';
            }
        }

        // Export / Import
        function formatExportDate(value, format = 'iso') {
            if (!value) return '';
            const [year, month, day] = String(value).split('-');
            if (format === 'ar') return `${day}/${month}/${year}`;
            if (format === 'en') return `${month}/${day}/${year}`;
            return value;
        }

        async function openExportModal(type) {
            if (type) document.getElementById('exportDataType').value = type;
            await updateExportFilters();
            openModal('exportDataModal');
        }

        async function updateExportFilters() {
            const schoolClasses = (await refreshSchoolClasses()).sort(classSort);
            const classFilter = document.getElementById('exportClassFilter');
            if (classFilter) classFilter.innerHTML = classOptionsHtml(schoolClasses, { includeAll: true, allLabel: 'جميع الفصول' });

            const schoolSubjects = await getCurrentSchoolSubjects();
            const subjectFilter = document.getElementById('exportSubjectFilter');
            if (subjectFilter) subjectFilter.innerHTML = '<option value="">جميع المواد</option>' + schoolSubjects
                .map(s => `<option value="${escapeHTML(s.name)}">${escapeHTML(s.name)}</option>`).join('');

            const termFilter = document.getElementById('exportTermFilter');
            if (termFilter && currentUser?.schoolName) {
                const archived = await dbOperation('archivedTerms', 'readonly', store => store.getAll()) || [];
                const schoolTerms = archived.filter(t => t.schoolName === currentUser.schoolName);
                termFilter.innerHTML = '<option value="">كل الفصول</option>' + schoolTerms
                    .map(t => `<option value="${escapeHTML(t.termId || t.termName || '')}">${escapeHTML(displayTermName(t.termName, t.termId || ''))}</option>`).join('');
            }
        }

        function downloadWorkbook(rows, sheetName, fileName) {
            const localizedRows = rows.map((row, index) => index === 0 ? row.map(localizedExportHeader) : row);
            const worksheet = XLSX.utils.aoa_to_sheet(localizedRows);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
            XLSX.writeFile(workbook, fileName);
        }

        async function executeExport() {
            const type = document.getElementById('exportDataType').value;
            const classFilter = document.getElementById('exportClassFilter').value;
            const subjectFilter = document.getElementById('exportSubjectFilter').value;
            const termFilter = document.getElementById('exportTermFilter').value;
            const dateFormat = document.getElementById('exportDateFormat').value;
            const label = classFilter && classById(classFilter) ? classLabel(classById(classFilter)) : 'كل الفصول';
            let rows = [];
            let sheetName = 'تصدير';

            if (type === 'attendance') {
                const [attendance, students] = await Promise.all([
                    dbOperation('attendance', 'readonly', store => store.getAll()),
                    dbOperation('students', 'readonly', store => store.getAll())
                ]);
                const studentsById = new Map((students || []).map(s => [Number(s.studentId), s]));
                rows = [['اسم الطالب', 'الفصل', 'التاريخ', 'الحالة', 'الترم']];
                for (const record of (attendance || []).filter(a => a.schoolName === currentUser?.schoolName)) {
                    if (classFilter && !inClass(record, classFilter)) continue;
                    if (termFilter && record.termId && record.termId !== termFilter) continue;
                    const student = studentsById.get(Number(record.studentId));
                    rows.push([
                        student?.name || record.studentId,
                        classFilter && classById(classFilter) ? classById(classFilter).className : (student?.className || ''),
                        formatExportDate(record.date, dateFormat),
                        window.i18n.t(`attendance.status.${record.status === 'absent' ? 'absent' : record.status === 'late' ? 'late' : record.status === 'excused' ? 'excused' : 'present'}`),
                        displayTermName(record.termName, record.termId || '')
                    ]);
                }
                sheetName = 'الحضور';
            } else if (type === 'students') {
                const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
                rows = [['اسم الطالب', 'Student ID', 'الفصل', 'المرحلة', 'الصف', 'عدد الغياب', 'اسم ولي الأمر', 'رقم ولي الأمر']];
                for (const student of students.filter(s => s.schoolName === currentUser?.schoolName)) {
                    if (classFilter && !inClass(student, classFilter)) continue;
                    const cls = classById(recordClassId(student) || '');
                    rows.push([
                        student.name,
                        student.studentCode || '',
                        cls ? classLabel(cls) : (student.className || ''),
                        STAGE_LABELS[student.stage] || student.stage || '',
                        student.grade ?? '',
                        student.absenceCount || 0,
                        student.additionalData?.parentName || '',
                        student.additionalData?.parentPhone || ''
                    ]);
                }
                sheetName = 'الطلاب';
            } else if (type === 'grades') {
                const [grades, students] = await Promise.all([
                    dbOperation('grades', 'readonly', store => store.getAll()),
                    dbOperation('students', 'readonly', store => store.getAll())
                ]);
                const studentsById = new Map((students || []).map(s => [Number(s.studentId), s]));
                rows = [['اسم الطالب', 'الفصل', 'المادة', 'الترم', 'الدرجة']];
                for (const record of (grades || []).filter(g => g.schoolName === currentUser?.schoolName)) {
                    if (classFilter && !inClass(record, classFilter)) continue;
                    if (subjectFilter && record.subject !== subjectFilter) continue;
                    if (termFilter && record.termId && record.termId !== termFilter) continue;
                    const student = studentsById.get(Number(record.studentId));
                    rows.push([
                        student?.name || record.studentName || record.studentId,
                        classFilter && classById(classFilter) ? classById(classFilter).className : (record.className || ''),
                        record.subject || '',
                        displayTermName(record.termName, record.termId || ''),
                        record.grade ?? ''
                    ]);
                }
                sheetName = 'الدرجات';
            } else {
                const teachers = await dbOperation('teachers', 'readonly', store => store.getAll()) || [];
                rows = [['المعلم', 'المادة', 'الهاتف', 'البريد الإلكتروني', 'الفصول']];
                for (const teacher of teachers.filter(t => t.schoolName === currentUser?.schoolName)) {
                    rows.push([
                        teacher.name,
                        teacher.subject || '',
                        teacher.phone || '',
                        teacher.email || '',
                        teacherClassIds(teacher).map(id => classById(id)?.className).filter(Boolean).join(' , ')
                    ]);
                }
                sheetName = 'المعلمون';
            }

            if (rows.length <= 1) {
                showToast('لا توجد بيانات للتصدير', 'warning');
                return;
            }
            downloadWorkbook(rows, sheetName, `${sheetName}-${label}-${new Date().toISOString().slice(0, 10)}.xlsx`);
            closeModal('exportDataModal');
            showToast('تم تصدير البيانات بنجاح');
            await addAuditLog('EXPORT_DATA', type, { classId: classFilter || null, rows: rows.length - 1 });
        }

        let excelImportHeaders = [];
        let excelImportDataRows = [];
        let excelImportStudents = [];
        let excelImportMatches = [];

        function showExcelImportStep(step) {
            [1, 2, 3, 4].forEach(number => {
                document.getElementById(`excelImportStep${number}`).style.display = number === step ? 'block' : 'none';
            });
        }

        function openExcelImport() {
            if (!requireSchoolRole('system_manager', 'administrator', 'teacher')) return;
            if (!canEdit('attendance')) {
                showToast('لا تملك صلاحية استيراد سجلات الحضور', 'error');
                return;
            }
            if (!document.getElementById('absenceClassFilter').value) {
                showToast('اختر الفصل من صفحة الحضور أولاً', 'error');
                return;
            }
            excelImportHeaders = [];
            excelImportDataRows = [];
            excelImportStudents = [];
            excelImportMatches = [];
            document.getElementById('excelFileInput').value = '';
            document.getElementById('excelMappingGrid').innerHTML = '';
            document.getElementById('excelPreviewHead').innerHTML = '';
            document.getElementById('excelPreviewBody').innerHTML = '';
            showExcelImportStep(1);
            openModal('excelImportModal');
        }

        function handleExcelFileDrop(event) {
            event.preventDefault();
            const files = event.dataTransfer?.files;
            if (files?.length) handleExcelFileSelect({ files });
        }

        function guessExcelColumn(headers, candidates) {
            return headers.findIndex(header => {
                const normalized = normalizeExcelHeader(header);
                return candidates.some(candidate => normalized === normalizeExcelHeader(candidate) || normalized.includes(normalizeExcelHeader(candidate)));
            });
        }

        function normalizeExcelHeader(value) {
            return String(value || '').normalize('NFKC').trim().toLocaleLowerCase().replace(/[\s_-]+/g, ' ');
        }

        function handleExcelFileSelect(input) {
            const file = input.files?.[0];
            if (!file) return;
            if (file.size > 20 * 1024 * 1024) {
                showToast('حجم ملف Excel يتجاوز الحد المسموح (20MB)', 'error');
                return;
            }
            const reader = new FileReader();
            reader.onload = event => {
                try {
                    if (typeof XLSX === 'undefined') throw new Error('مكتبة قراءة Excel غير متاحة');
                    const workbook = XLSX.read(new Uint8Array(event.target.result), { type: 'array', cellDates: false });
                    const firstSheet = workbook.SheetNames[0];
                    if (!firstSheet) throw new Error('الملف لا يحتوي على أوراق بيانات');
                    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], { header: 1, defval: '' });
                    const headerRowIndex = rows.findIndex(row => row.some(value => String(value ?? '').trim()));
                    if (headerRowIndex < 0 || headerRowIndex === rows.length - 1) throw new Error('الملف لا يحتوي على صفوف بيانات');
                    excelImportHeaders = rows[headerRowIndex].map((value, index) => String(value || '').trim() || `عمود ${index + 1}`);
                    excelImportDataRows = rows.slice(headerRowIndex + 1).filter(row => row.some(value => String(value ?? '').trim()));
                    if (excelImportDataRows.length > 5000) throw new Error('الملف يحتوي على أكثر من 5000 صف. قسّمه إلى ملفات أصغر ثم أعد المحاولة');
                    renderExcelColumnMapping();
                    renderExcelRawPreview();
                    showExcelImportStep(2);
                } catch (error) {
                    console.error('Unable to parse Excel attendance file', error);
                    showToast(error.message || 'تعذر قراءة الملف — تأكد أنه Excel أو CSV صحيح', 'error');
                }
            };
            reader.onerror = () => showToast('تعذرت قراءة الملف المحدد', 'error');
            reader.readAsArrayBuffer(file);
        }

        function renderExcelColumnMapping() {
            const fields = [
                { key: 'student', label: 'اسم الطالب أو الكود', required: true, candidates: ['اسم الطالب', 'الطالب', 'student name', 'student', 'name', 'student id', 'student code', 'كود الطالب'] },
                { key: 'date', label: 'التاريخ', required: true, candidates: ['التاريخ', 'date'] },
                { key: 'status', label: 'الحالة', required: true, candidates: ['الحالة', 'status', 'attendance', 'attendance status', 'حاضر', 'غياب'] },
                { key: 'class', label: 'الفصل (اختياري)', required: false, candidates: ['الفصل', 'class', 'class name', 'section', 'الشعبة'] }
            ];
            const columnOptions = `<option value="">${'اختر عمودًا'}</option>` + excelImportHeaders
                .map((header, index) => `<option value="${index}">${escapeHTML(header)}</option>`).join('');
            document.getElementById('excelMappingGrid').innerHTML = fields.map(field => {
                const guessed = guessExcelColumn(excelImportHeaders, field.candidates);
                return `<div class="form-group">
                    <label for="excelMap_${field.key}">${escapeHTML(field.label)}${field.required ? ' *' : ''}</label>
                    <select id="excelMap_${field.key}" data-required="${field.required}" onchange="updateExcelPreview()">
                        ${columnOptions}
                    </select>
                </div>`;
            }).join('');
            fields.forEach(field => {
                const select = document.getElementById(`excelMap_${field.key}`);
                const guessed = guessExcelColumn(excelImportHeaders, field.candidates);
                if (guessed >= 0) select.value = String(guessed);
                else if (!field.required) select.value = '';
            });
            updateExcelPreview();
        }

        function renderExcelRawPreview() {
            document.getElementById('excelPreviewHead').innerHTML = `<tr>${excelImportHeaders
                .map(header => `<th>${escapeHTML(header)}</th>`).join('')}</tr>`;
            document.getElementById('excelPreviewBody').innerHTML = excelImportDataRows.slice(0, 8).map(row =>
                `<tr>${excelImportHeaders.map((_, index) => `<td>${escapeHTML(String(row[index] ?? ''))}</td>`).join('')}</tr>`
            ).join('');
        }

        function updateExcelPreview() {
            const missing = ['student', 'date', 'status'].filter(key => !document.getElementById(`excelMap_${key}`)?.value);
            const summary = document.getElementById('excelImportTitle');
            if (summary) summary.textContent = missing.length
                ? `استيراد الحضور — اختر الأعمدة المطلوبة (${missing.length} متبقية)`
                : `معاينة ${excelImportDataRows.length} سجل حضور`;
        }

        function backToExcelStep1() {
            showExcelImportStep(1);
        }

        function normalizeExcelDate(value) {
            if (typeof value === 'number' && Number.isFinite(value)) {
                const parsed = XLSX.SSF.parse_date_code(value);
                if (!parsed) return '';
                return formatValidatedExcelDate(parsed.y, parsed.m, parsed.d);
            }
            const text = String(value ?? '').trim();
            if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(text)) {
                const [year, month, day] = text.split('-').map(Number);
                return formatValidatedExcelDate(year, month, day);
            }
            const dayFirst = text.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/);
            if (dayFirst) return formatValidatedExcelDate(Number(dayFirst[3]), Number(dayFirst[2]), Number(dayFirst[1]));
            return '';
        }

        function formatValidatedExcelDate(year, month, day) {
            const date = new Date(Date.UTC(year, month - 1, day));
            if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return '';
            return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        }

        function normalizeExcelAttendanceStatus(value) {
            const status = String(value ?? '').normalize('NFKC').trim().toLocaleLowerCase();
            if (['a', '1'].includes(status)) return 'absent';
            if (['p', '0'].includes(status)) return 'present';
            const canonical = window.MegaSchoolDataCompat?.normalizeStoredValue('attendanceStatus', status) || status;
            return ['present', 'absent', 'late', 'excused'].includes(canonical) ? canonical : '';
        }

        function normalizeExcelStudentKey(value) {
            return String(value ?? '').trim().toLocaleLowerCase().replace(/\s+/g, ' ');
        }

        async function proceedToMatching() {
            const mapping = Object.fromEntries(['student', 'date', 'status', 'class'].map(key =>
                [key, document.getElementById(`excelMap_${key}`)?.value ?? '']));
            if (['student', 'date', 'status'].some(key => mapping[key] === '')) {
                showToast('حدد عمود الطالب والتاريخ والحالة قبل المتابعة', 'error');
                return;
            }
            const classId = document.getElementById('absenceClassFilter').value;
            if (!classId) {
                showToast('اختر الفصل من صفحة الحضور أولاً', 'error');
                return;
            }
            let students = (await getSchoolStudents()).filter(student => inClass(student, classId));
            if (currentUser.accountType === 'teacher') {
                const assigned = new Set((await getTeacherStudents()).map(student => Number(student.studentId)));
                students = students.filter(student => assigned.has(Number(student.studentId)));
            }
            if (!students.length) {
                showToast('لا يوجد طلاب متاحون في الفصل المختار', 'error');
                return;
            }
            excelImportStudents = students;
            const studentsByKey = new Map();
            for (const student of students) {
                for (const key of [student.name, student.studentCode, student.studentId]) {
                    const normalized = normalizeExcelStudentKey(key);
                    if (!normalized) continue;
                    if (!studentsByKey.has(normalized)) studentsByKey.set(normalized, []);
                    studentsByKey.get(normalized).push(student);
                }
            }
            excelImportMatches = excelImportDataRows.map((row, index) => {
                const sourceName = String(row[Number(mapping.student)] ?? '').trim();
                const date = normalizeExcelDate(row[Number(mapping.date)]);
                const status = normalizeExcelAttendanceStatus(row[Number(mapping.status)]);
                const sourceClass = mapping.class === '' ? '' : String(row[Number(mapping.class)] ?? '').trim();
                const matches = studentsByKey.get(normalizeExcelStudentKey(sourceName)) || [];
                const uniqueMatches = [...new Map(matches.map(student => [Number(student.studentId), student])).values()];
                return {
                    rowNumber: index + 2,
                    sourceName,
                    sourceClass,
                    date,
                    status,
                    studentId: uniqueMatches.length === 1 ? Number(uniqueMatches[0].studentId) : '',
                    issue: !sourceName ? 'اسم الطالب فارغ'
                        : !date ? 'تاريخ غير صالح'
                            : !status ? 'حالة غير معروفة'
                                : uniqueMatches.length > 1 ? 'الاسم مكرر، اختر الطالب يدويًا'
                                    : uniqueMatches.length === 0 ? 'لم يتم العثور على الطالب' : ''
                };
            });
            renderExcelMatchingRows();
            showExcelImportStep(3);
        }

        function renderExcelMatchingRows() {
            const selectOptions = `<option value="">اختر الطالب</option>` + excelImportStudents.map(student =>
                `<option value="${Number(student.studentId)}">${escapeHTML(student.name)} — ${escapeHTML(student.studentCode || student.studentId)}</option>`
            ).join('');
            document.getElementById('matchingTableBody').innerHTML = excelImportMatches.map((item, index) => `
                <tr>
                    <td>${item.rowNumber}</td>
                    <td>${escapeHTML(item.sourceName || '—')}</td>
                    <td>${escapeHTML(item.sourceClass || '—')}</td>
                    <td><select aria-label="اختيار الطالب للصف ${item.rowNumber}" onchange="updateExcelStudentMatch(${index},this.value)">
                        ${selectOptions.replace(`value="${item.studentId}"`, `value="${item.studentId}" selected`)}
                    </select></td>
                    <td>${escapeHTML(item.issue || 'جاهز للاستيراد')} · ${escapeHTML(item.date || 'تاريخ غير صالح')} · ${item.status === 'absent' ? 'غائب' : item.status === 'present' ? 'حاضر' : 'حالة غير معروفة'}</td>
                </tr>`).join('');
            const ready = excelImportMatches.filter(item => item.studentId && !item.issue).length;
            document.getElementById('matchingStats').textContent = `${ready} جاهز للاستيراد من أصل ${excelImportMatches.length} صف`;
        }

        function updateExcelStudentMatch(index, studentId) {
            const item = excelImportMatches[index];
            if (!item) return;
            item.studentId = Number(studentId) || '';
            if (item.issue === 'لم يتم العثور على الطالب' || item.issue === 'الاسم مكرر، اختر الطالب يدويًا') item.issue = '';
            if (!item.date) item.issue = 'تاريخ غير صالح';
            else if (!item.status) item.issue = 'حالة غير معروفة';
            renderExcelMatchingRows();
        }

        function backToExcelStep2() {
            showExcelImportStep(2);
        }

        async function confirmExcelImport() {
            if (!requireSchoolRole('system_manager', 'administrator', 'teacher') || !canEdit('attendance')) return;
            const ready = excelImportMatches.filter(item => item.studentId && item.date && item.status);
            const skipped = excelImportMatches.length - ready.length;
            if (!ready.length) {
                showToast('لا توجد صفوف صالحة للاستيراد. راجع مطابقة الطلاب والتواريخ والحالات.', 'error');
                return;
            }
            const rows = ready.map(item => ({ studentId: item.studentId, date: item.date, status: item.status }));
            const result = await processImportedAttendance(rows);
            document.getElementById('resultAdded').textContent = String(result.added);
            document.getElementById('resultDuplicates').textContent = String(result.updated);
            document.getElementById('resultErrors').textContent = String(skipped + result.skipped);
            document.getElementById('importResultTitle').textContent = skipped + result.skipped
                ? 'اكتمل الاستيراد مع تجاوز بعض الصفوف'
                : 'اكتمل الاستيراد بنجاح';
            document.getElementById('importResultDetails').textContent =
                `تمت إضافة ${result.added} سجل، وتحديث ${result.updated} سجل، وتجاوز ${skipped + result.skipped} صف غير صالح أو غير مطابق.`;
            document.getElementById('importResultIcon').textContent = skipped + result.skipped ? '⚠️' : '✅';
            showExcelImportStep(4);
        }

        function openImportAttendance() {
            const result = document.getElementById('importAttendanceResult');
            if (result) result.innerHTML = '';
            document.getElementById('importAttendanceFile').value = '';
            openModal('importAttendanceModal');
        }

        function handleImportAttendanceFile(input) {
            const file = input.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async event => {
                try {
                    const workbook = XLSX.read(new Uint8Array(event.target.result), { type: 'array' });
                    const sheet = workbook.Sheets[workbook.SheetNames[0]];
                    const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
                    await processImportedAttendance(rows);
                } catch (error) {
                    showToast('تعذر قراءة الملف — تأكد أنه Excel أو CSV صحيح', 'error');
                }
            };
            reader.readAsArrayBuffer(file);
        }

        async function processImportedAttendance(rows) {
            if (!requireSchoolRole('system_manager', 'administrator', 'teacher') || !canEdit('attendance')) return { added: 0, updated: 0, skipped: rows.length };
            const classId = document.getElementById('absenceClassFilter').value;
            if (!classId) {
                showToast('اختر الفصل أولًا قبل الاستيراد', 'error');
                return { added: 0, updated: 0, skipped: rows.length };
            }
            const cls = classById(classId);
            if (!cls || (currentUser.accountType === 'teacher'
                && !(await getTeacherClasses()).some(teacherClass => teacherClass.classId === classId))) {
                showToast('الفصل المحدد خارج نطاق صلاحيتك', 'error');
                return { added: 0, updated: 0, skipped: rows.length };
            }
            const students = (await getSchoolStudents()).filter(student => inClass(student, classId));
            if (!students.length) {
                showToast('لا يوجد طلاب في هذا الفصل', 'error');
                return { added: 0, updated: 0, skipped: rows.length };
            }
            const byId = new Map(students.map(student => [Number(student.studentId), student]));
            const byName = new Map();
            for (const student of students) {
                for (const key of [student.name, student.studentCode]) {
                    const normalized = String(key || '').trim();
                    if (!normalized) continue;
                    if (!byName.has(normalized)) byName.set(normalized, []);
                    if (!byName.get(normalized).some(item => Number(item.studentId) === Number(student.studentId))) {
                        byName.get(normalized).push(student);
                    }
                }
            }
            const attendance = (await dbOperation('attendance', 'readonly', store => store.getAll()) || [])
                .filter(record => record.schoolName === currentUser.schoolName);
            const attendanceByKey = new Map(attendance.map(record =>
                [`${Number(record.studentId)}|${record.date}`, record]));
            const { term } = await getCurrentTerm(currentUser.schoolName);
            const validRows = [];
            const seenKeys = new Set();
            let skipped = 0;
            for (const row of rows) {
                const rowValue = aliases => {
                    const key = Object.keys(row || {}).find(candidate => aliases.includes(normalizeExcelHeader(candidate)));
                    return key == null ? '' : row[key];
                };
                const nameKey = String(rowValue(['اسم الطالب', 'الطالب', 'student name', 'student', 'name', 'student id', 'student code', 'كود الطالب']) ?? '').trim();
                const nameMatches = byName.get(nameKey) || [];
                const studentIdValue = rowValue(['student id', 'student code', 'كود الطالب']);
                const student = Number(studentIdValue || row.studentId) ? byId.get(Number(studentIdValue || row.studentId))
                    : nameMatches.length === 1 ? nameMatches[0] : null;
                const date = normalizeExcelDate(rowValue(['date', 'التاريخ']) || row.date);
                const rawStatus = rowValue(['status', 'attendance', 'attendance status', 'الحالة']) || row.status;
                const status = normalizeExcelAttendanceStatus(rawStatus);
                if (!student || !date || !status
                    || (currentUser.accountType === 'teacher' && !(await isStudentInTeacherScope(student)))) {
                    skipped++;
                    continue;
                }
                const key = `${Number(student.studentId)}|${date}`;
                if (seenKeys.has(key)) {
                    skipped++;
                    continue;
                }
                seenKeys.add(key);
                validRows.push({ student, date, status, key, existing: attendanceByKey.get(key) || null });
            }

            if (!validRows.length) {
                showToast('لم يتم استيراد أي صف؛ تحقق من أسماء الطلاب والتواريخ والحالات', 'error');
                return { added: 0, updated: 0, skipped };
            }

            const addedRows = validRows.filter(item => !item.existing).length;
            const updatedRows = validRows.filter(item => !!item.existing).length;
            const studentUpdates = new Map();
            for (const item of validRows) {
                const original = studentUpdates.get(Number(item.student.studentId)) || item.student;
                const oldStatus = item.existing?.status;
                if (oldStatus !== item.status) {
                    const delta = Number(item.status === 'absent') - Number(oldStatus === 'absent');
                    original.absenceCount = Math.max(0, (Number(original.absenceCount) || 0) + delta);
                }
                studentUpdates.set(Number(item.student.studentId), original);
            }

            const writeNames = studentUpdates.size ? ['attendance', 'students'] : ['attendance'];
            await new Promise((resolve, reject) => {
                let transaction;
                try {
                    transaction = db.transaction(writeNames, 'readwrite');
                    transaction.oncomplete = resolve;
                    transaction.onabort = () => reject(transaction.error || new Error('تعذر حفظ سجلات الحضور المستوردة'));
                    transaction.onerror = () => reject(transaction.error || new Error('تعذر حفظ سجلات الحضور المستوردة'));
                    const attendanceStore = transaction.objectStore('attendance');
                    for (const item of validRows) {
                        const payload = {
                            ...(item.existing || {}),
                            studentId: item.student.studentId,
                            schoolName: currentUser.schoolName,
                            classId,
                            className: cls.className || null,
                            date: item.date,
                            status: item.status,
                            week: getWeekNumber(item.date),
                            weekday: getWeekday(item.date),
                            termId: term.termId,
                            termName: term.termName
                        };
                        if (item.existing) attendanceStore.put(payload);
                        else attendanceStore.add(payload);
                    }
                    const studentStore = transaction.objectStore('students');
                    for (const student of studentUpdates.values()) studentStore.put(student);
                } catch (error) {
                    if (transaction) transaction.abort();
                    reject(error);
                }
            });

            const result = document.getElementById('importAttendanceResult');
            if (result) {
                result.innerHTML = `<div class="stat-box"><div class="number">${validRows.length}</div><div class="label">سجل تم استيراده</div></div>
                    <div class="stat-box" style="margin-top: 8px;"><div class="number">${skipped}</div><div class="label">سطر تم تجاهله</div></div>`;
            }
            showToast(`تم استيراد ${validRows.length} سجل حضور`);
            await addAuditLog('IMPORT_ATTENDANCE', cls.className || classId, { imported: validRows.length, added: addedRows, updated: updatedRows, skipped });
            await renderAttendance();
            await renderStudents();
            return { added: addedRows, updated: updatedRows, skipped };
        }

        // Classes
        function stageSelectHtml(selectedStage = '') {
            const stages = Object.entries(STAGE_LABELS);
            return '<option value="">اختر المرحلة</option>' + stages.map(([key, label]) =>
                `<option value="${key}" ${key === selectedStage ? 'selected' : ''}>${escapeHTML(label)}</option>`).join('');
        }

        function classSort(a, b) {
            const stageOrder = Object.keys(STAGE_LABELS);
            const stageDiff = stageOrder.indexOf(a.stage) - stageOrder.indexOf(b.stage);
            if (stageDiff) return stageDiff;
            const gradeA = String(a.grade ?? '');
            const gradeB = String(b.grade ?? '');
            const numA = parseFloat(gradeA);
            const numB = parseFloat(gradeB);
            if (!Number.isNaN(numA) && !Number.isNaN(numB) && numA !== numB) return numA - numB;
            if (gradeA !== gradeB) return gradeA.localeCompare(gradeB, 'ar');
            return String(a.className).localeCompare(String(b.className), 'ar', { numeric: true });
        }

        function classCapacity(cls, studentCount) {
            const maxStudents = Number(cls.maxStudents) || 0;
            const remainingSeats = Math.max(maxStudents - studentCount, 0);
            const capacityPercent = maxStudents > 0 ? Math.min(100, Math.round((studentCount / maxStudents) * 100)) : 0;
            const isFull = maxStudents > 0 && studentCount >= maxStudents;
            const barColor = isFull ? 'var(--danger)' : capacityPercent >= 80 ? 'var(--warning)' : 'var(--success)';
            return { maxStudents, remainingSeats, capacityPercent, isFull, barColor };
        }

        async function renderClasses() {
            const grid = document.getElementById('classesGrid');
            const schoolClasses = currentUser?.accountType === 'teacher'
                ? await getTeacherClasses()
                : await refreshSchoolClasses();
            const [schoolStudents, teachers, timetable] = await Promise.all([
                getSchoolStudents(), getSchoolRecords('teachers'), getSchoolRecords('timetable')
            ]);
            const canManage = ['system_manager', 'administrator'].includes(currentUser?.accountType);

            if (!schoolClasses.length) {
                grid.innerHTML = '<div class="empty-state"><div class="icon">📚</div><p>لا توجد فصول دراسية</p></div>';
                return;
            }

            const groups = new Map();
            for (const cls of [...schoolClasses].sort(classSort)) {
                const key = `${cls.stage || ''}||${cls.grade ?? ''}`;
                if (!groups.has(key)) groups.set(key, []);
                groups.get(key).push(cls);
            }

            grid.innerHTML = [...groups.values()].map(group => {
                const stageName = STAGE_LABELS[group[0].stage] || group[0].stage || 'فصول';
                const gradeName = group[0].grade ? ` — الصف ${escapeHTML(group[0].grade)}` : '';
                const cards = group.map(cls => {
                    const classStudents = schoolStudents.filter(s => inClass(s, cls.classId));
                    const encoded = encodeURIComponent(cls.classId).replace(/'/g, '%27');
                    const capacity = classCapacity(cls, classStudents.length);
                    const linkedTeachers = teachers.filter(t => teacherClassIds(t).includes(cls.classId)).length;
                    const slots = timetable.filter(slot => inClass(slot, cls.classId)).length;
                    return `
                        <div class="class-card">
                            <div class="class-card-header">
                                <h3>${escapeHTML(cls.className)}</h3>
                                <div class="class-card-actions">
                                    <span class="absence-badge normal" title="Class ID">${escapeHTML(cls.classId)}</span>
                                    ${canManage ? `
                                        <button class="btn btn-secondary btn-small" onclick="event.stopPropagation(); openEditClass(decodeURIComponent('${encoded}'))">تعديل</button>
                                        <button class="btn btn-danger btn-small" onclick="event.stopPropagation(); deleteClass(decodeURIComponent('${encoded}'))">حذف</button>` : ''}
                                </div>
                            </div>
                            <div class="class-card-body">
                                <p style="color: var(--light-muted); font-size: 0.85rem; margin-bottom: 10px;">${escapeHTML(STAGE_LABELS[cls.stage] || cls.stage || '—')}${cls.grade ? ` / ${escapeHTML(cls.grade)}` : ''}</p>
                                <div class="class-stats">
                                    <div class="stat-box">
                                        <div class="number ${capacity.isFull ? 'danger' : ''}">${classStudents.length} / ${capacity.maxStudents}</div>
                                        <div class="label">الطلاب من الحد الأقصى</div>
                                    </div>
                                    <div class="stat-box">
                                        <div class="number">${linkedTeachers}</div>
                                        <div class="label">معلمون مرتبطون</div>
                                    </div>
                                    <div class="stat-box">
                                        <div class="number">${slots}</div>
                                        <div class="label">حصص الجدول</div>
                                    </div>
                                </div>
                                <div class="capacity-bar"><span style="width: ${capacity.capacityPercent}%; background: ${capacity.barColor};"></span></div>
                                <div class="class-students-list">
                                    ${classStudents.slice(0, 4).map(s => `
                                        <div class="student-row">
                                            <span class="name">${escapeHTML(s.name)}</span>
                                            <span class="absence-badge ${s.absenceCount > 10 ? 'danger' : s.absenceCount > 5 ? 'warning' : 'normal'}">${s.absenceCount} غياب</span>
                                        </div>`).join('') || '<p style="color: var(--light-muted); text-align: center;">لا يوجد طلاب في هذا الفصل</p>'}
                                    ${classStudents.length > 4 ? `<p style="text-align:center;color:var(--light-muted);margin-top:10px;">+ ${classStudents.length - 4} طالب</p>` : ''}
                                </div>
                                <button class="btn btn-primary btn-small" style="width: 100%; margin-top: 12px;" onclick="openClassFile(decodeURIComponent('${encoded}'))">📁 فتح ملف الفصل</button>
                            </div>
                        </div>`;
                }).join('');
                return `
                    <div style="grid-column: 1 / -1; margin-top: 8px;">
                        <h3 style="font-size: 1.1rem; color: var(--primary-light); margin-bottom: 12px;">${escapeHTML(stageName)}${gradeName}</h3>
                        <div class="classes-grid">${cards}</div>
                    </div>`;
            }).join('');
        }

        function previewNewClassId() {
            const field = document.getElementById('newClassId');
            if (!field) return;
            const stage = document.getElementById('newClassStage')?.value || '';
            const grade = document.getElementById('newClassGrade')?.value.trim() || '';
            const className = document.getElementById('newClassName')?.value.trim() || '';
            field.value = stage || grade || className ? buildClassId({ stage, grade, className }) : '';
        }

        async function syncCurrentSchoolRecord(storeName, recordId, record) {
            if (!window.megaSchoolCloud?.writeRecord || !currentUser?.schoolId) return false;
            const payload = { ...(record || {}) };
            if (!payload.schoolId) payload.schoolId = currentUser.schoolId;
            if (!payload.schoolName && currentUser.schoolName) payload.schoolName = currentUser.schoolName;
            try {
                await window.megaSchoolCloud.writeRecord(currentUser.schoolId, storeName, recordId, payload);
                return true;
            } catch (error) {
                console.error(`Unable to sync ${storeName}/${recordId} to Firebase`, error);
                return false;
            }
        }

        async function openAddClassModal() {
            const school = currentUser?.schoolName
                ? await dbOperation('schools', 'readonly', store => store.get(currentUser.schoolName))
                : null;
            const stages = (school?.stages || []).map(item => (item.stage || item)).filter(Boolean);
            const stageSelect = document.getElementById('newClassStage');
            stageSelect.innerHTML = stageSelectHtml(stages[0] || '');
            document.getElementById('newClassName').value = '';
            document.getElementById('newClassGrade').value = '';
            document.getElementById('newClassMax').value = '30';
            document.getElementById('newClassId').value = '';
            previewNewClassId();
            openModal('addClassModal');
        }

        async function addNewClass() {
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية إضافة الفصول' })) return;
            const className = document.getElementById('newClassName').value.trim();
            const stage = document.getElementById('newClassStage').value || null;
            const grade = document.getElementById('newClassGrade').value.trim();
            const maxStudents = parseInt(document.getElementById('newClassMax').value);

            if (!className) { showToast('أدخل اسم الفصل', 'error'); return; }
            if (!stage) { showToast('اختر المرحلة التعليمية', 'error'); return; }
            if (!Number.isInteger(maxStudents) || maxStudents < 1) {
                showToast('أدخل الحد الأقصى للطلاب', 'error'); return;
            }

            await refreshSchoolClasses();
            const used = new Set(schoolClassCache.map(cls => cls.classId));
            if (schoolClassCache.some(cls => cls.className === className && cls.stage === stage && String(cls.grade ?? '') === grade)) {
                showToast('هذا الفصل موجود في نفس المرحلة والصف', 'error'); return;
            }
            const allClasses = await dbOperation('classes', 'readonly', store => store.getAll());
            if (!Array.isArray(allClasses)) {
                showToast('تعذر التحقق من معرفات الفصول الحالية', 'error');
                return;
            }
            allClasses.forEach(cls => used.add(cls.classId));
            const classId = buildClassId({ stage, grade, className }, used);

            const classRecord = {
                classId, className, stage, grade: grade || null, maxStudents,
                schoolName: currentUser.schoolName,
                schoolId: currentUser.schoolId || null,
                createdAt: new Date().toISOString()
            };
            const savedId = await dbOperation('classes', 'readwrite', store => store.add(classRecord));
            if (savedId === null || savedId === undefined) {
                showToast('تعذر حفظ الفصل', 'error');
                return;
            }
            try {
                await syncCurrentSchoolRecord('classes', classId, classRecord);
            } catch (error) {
                console.warn('Class cloud sync was skipped', error);
            }

            try {
                await syncSchoolStagesFromClasses(currentUser.schoolName);
            } catch (error) {
                console.error('Class was saved, but educational stage totals could not be synchronized', error);
                showToast('تم حفظ الفصل، لكن تعذر تحديث عدد الفصول في المراحل التعليمية', 'warning');
            }
            closeModal('addClassModal');
            showToast(`تم إضافة الفصل — Class ID: ${classId}`);
            await renderClasses();
            await updateFilters();
            await renderStages();
            await renderSchoolInfo();
            await addAuditLog('CREATE_CLASS', className, { classId, stage, grade, maxStudents });
        }

        function teacherClassIds(teacher) {
            if (Array.isArray(teacher?.classIds)) return teacher.classIds.filter(Boolean);
            if (Array.isArray(teacher?.classes)) return teacher.classes.filter(Boolean);
            return String(teacher?.classes || '').split(/[,،\s]+/).filter(Boolean);
        }

        function teacherHasSubject(teacher, subject) {
            const assigned = teacher?.subjects ?? teacher?.subject ?? '';
            const subjects = Array.isArray(assigned) ? assigned : String(assigned).split(/[,،]/);
            return subjects.some(item => String(item).trim() === String(subject || '').trim());
        }

        function currentClassFileId() {
            return document.getElementById('classFileModal')?.dataset.classId || null;
        }

        async function openClassFile(classId) {
            if (!(await teacherCanAccessClass(classId))) { showToast('هذا الفصل خارج فصولك', 'error'); return; }
            await refreshSchoolClasses();
            const cls = classById(classId);
            if (!cls) { showToast('الفصل غير موجود', 'error'); return; }
            const modal = document.getElementById('classFileModal');
            modal.dataset.classId = classId;
            document.getElementById('classFileTitle').textContent = `ملف الفصل — ${classLabel(cls)}`;
            await renderClassFile(cls);
            openModal('classFileModal');
        }

        async function renderClassFile(cls) {
            const body = document.getElementById('classFileBody');
            const canManage = ['system_manager', 'administrator'].includes(currentUser?.accountType);
            const [schoolStudents, schoolTeachers, timetable] = await Promise.all([
                getSchoolStudents(), getSchoolRecords('teachers'), getSchoolRecords('timetable')
            ]);
            const classStudents = schoolStudents.filter(s => inClass(s, cls.classId));
            const unassigned = schoolStudents.filter(s => !recordClassId(s));
            const classTeachers = schoolTeachers.filter(t => teacherClassIds(t).includes(cls.classId));
            const slots = timetable.filter(slot => inClass(slot, cls.classId));
            const capacity = classCapacity(cls, classStudents.length);
            const otherClasses = schoolClassCache.filter(item => item.classId !== cls.classId);
            const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];

            body.innerHTML = `
                <div class="stat-box" style="margin-bottom: 16px; text-align: right;">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px;">
                        <div><div class="label">المدرسة</div><div class="number" style="font-size: 1rem;">${escapeHTML(cls.schoolName || '')}</div></div>
                        <div><div class="label">Class ID</div><div class="number" style="font-size: 1rem;">${escapeHTML(cls.classId)}</div></div>
                        <div><div class="label">اسم الفصل</div><div class="number" style="font-size: 1rem;">${escapeHTML(cls.className)}</div></div>
                        <div><div class="label">المرحلة</div><div class="number" style="font-size: 1rem;">${escapeHTML(STAGE_LABELS[cls.stage] || cls.stage || '—')}</div></div>
                        <div><div class="label">الصف</div><div class="number" style="font-size: 1rem;">${escapeHTML(cls.grade || '—')}</div></div>
                        <div><div class="label">الطلاب / الحد الأقصى</div><div class="number" style="font-size: 1rem;">${classStudents.length} / ${capacity.maxStudents}</div></div>
                    </div>
                </div>

                <h4 style="margin-bottom: 10px;">👨‍🏫 المعلمون والمواد المرتبطة</h4>
                <div style="margin-bottom: 18px;">
                    ${schoolTeachers.length ? schoolTeachers.map(t => {
                        const linked = teacherClassIds(t).includes(cls.classId);
                        return `
                            <label class="toggle-row" style="display: flex; align-items: center; gap: 10px; padding: 10px 12px; margin-bottom: 8px; background: var(--dark-card-hover); border-radius: 8px; cursor: ${canManage ? 'pointer' : 'default'};">
                                <input type="checkbox" data-teacher-class="${t.teacherId}" ${linked ? 'checked' : ''} ${canManage ? '' : 'disabled'}>
                                <span>${escapeHTML(t.name)} — ${escapeHTML(t.subject || 'بدون مادة')}</span>
                            </label>`;
                    }).join('') : '<p style="color: var(--light-muted);">لا يوجد معلمون مسجلون بعد.</p>'}
                </div>

                <h4 style="margin-bottom: 10px;">🧑‍🎓 طلاب الفصل (${classStudents.length})</h4>
                ${canManage && unassigned.length ? `
                    <div class="form-group" style="margin-bottom: 12px;">
                        <label>إضافة طالب بدون فصل</label>
                        <div style="display: flex; gap: 8px;">
                            <select id="classFileUnassigned" style="flex: 1;">
                                ${unassigned.map(s => `<option value="${s.studentId}">${escapeHTML(s.name)}</option>`).join('')}
                            </select>
                            <button class="btn btn-primary btn-small" onclick="assignStudentToClass(Number(document.getElementById('classFileUnassigned').value), '${escapeHTML(cls.classId)}')">إضافة</button>
                        </div>
                    </div>` : ''}
                <div style="margin-bottom: 18px;">
                    ${classStudents.length ? classStudents.map(s => `
                        <div class="student-row" style="margin-bottom: 8px;">
                            <span class="name">${escapeHTML(s.name)} <small style="color: var(--light-muted);">${escapeHTML(s.studentCode || '')}</small></span>
                            <span style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                                <span class="absence-badge ${s.absenceCount > 10 ? 'danger' : s.absenceCount > 5 ? 'warning' : 'normal'}">${s.absenceCount || 0} غياب</span>
                                ${canManage && otherClasses.length ? `
                                    <select class="field-select" style="width: auto; padding: 6px 10px;" onchange="transferStudentToClass(${s.studentId}, this.value, '${escapeHTML(cls.classId)}')">
                                        <option value="">نقل إلى...</option>
                                        ${otherClasses.map(item => `<option value="${escapeHTML(item.classId)}">${escapeHTML(classLabel(item))}</option>`).join('')}
                                    </select>` : ''}
                            </span>
                        </div>`).join('') : '<p style="color: var(--light-muted);">لا يوجد طلاب في هذا الفصل.</p>'}
                </div>

                <h4 style="margin-bottom: 10px;">📅 جدول الفصل (${slots.length} حصة)</h4>
                <div style="margin-bottom: 10px;">
                    ${slots.length ? slots.sort((a, b) => (a.dayOfWeek || 0) - (b.dayOfWeek || 0) || (a.period || 0) - (b.period || 0)).map(slot => `
                        <div class="student-row" style="margin-bottom: 8px;">
                            <span class="name">${escapeHTML(days[slot.dayOfWeek] || '')} — الحصة ${slot.period || ''}</span>
                            <span>${escapeHTML(slot.subject || '')} ${slot.teacherName ? `• ${escapeHTML(slot.teacherName)}` : ''}</span>
                        </div>`).join('') : '<p style="color: var(--light-muted);">لا يوجد جدول لهذا الفصل بعد.</p>'}
                </div>
                <button class="btn btn-secondary btn-small" onclick="openTimetableForClass('${escapeHTML(cls.classId)}')">فتح صفحة الجدول</button>`;
        }

        async function refreshClassFile() {
            const cls = classById(currentClassFileId());
            if (cls) await renderClassFile(cls);
        }

        async function saveClassTeachers() {
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية ربط المعلمين' })) return;
            const classId = currentClassFileId();
            const cls = classById(classId);
            if (!cls) return;

            const teachers = await dbOperation('teachers', 'readonly', store => store.getAll()) || [];
            const schoolTeachers = teachers.filter(t => t.schoolName === currentUser?.schoolName);
            for (const teacher of schoolTeachers) {
                const box = document.querySelector(`#classFileBody input[data-teacher-class="${teacher.teacherId}"]`);
                const ids = teacherClassIds(teacher).filter(id => id !== classId);
                if (box?.checked) ids.push(classId);
                const classNames = ids.map(id => classById(id)?.className).filter(Boolean);
                teacher.classIds = ids;
                teacher.classes = classNames.join(', ');
                await dbOperation('teachers', 'readwrite', store => store.put(teacher));
            }
            showToast('تم حفظ المعلمين المرتبطين بالفصل');
            await addAuditLog('LINK_CLASS_TEACHERS', cls.className, { classId });
            await refreshSchoolClasses();
            await renderClasses();
            await refreshClassFile();
        }

        async function assignStudentToClass(studentId, classId) {
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية تعديل الطلاب' })) return;
            const student = await dbOperation('students', 'readonly', store => store.get(studentId));
            const cls = classById(classId);
            if (!student || !cls) return;
            const updated = {
                ...student,
                classId: cls.classId,
                className: cls.className,
                stage: cls.stage || student.stage,
                grade: cls.grade ?? student.grade
            };
            await dbOperation('students', 'readwrite', store => store.put(updated));
            showToast(`تم نقل ${student.name} إلى ${classLabel(cls)}`);
            await addAuditLog('ASSIGN_STUDENT_CLASS', student.name, { classId });
            await refreshSchoolClasses();
            await renderClasses();
            await refreshClassFile();
        }

        async function transferStudentToClass(studentId, targetClassId, sourceClassId) {
            if (!targetClassId) return;
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية نقل الطلاب' })) return;
            await assignStudentToClass(studentId, targetClassId);
            await addAuditLog('TRANSFER_STUDENT', sourceClassId || '', { studentId, targetClassId });
        }

        function openTimetableForClass(classId) {
            closeModal('classFileModal');
            showPage('timetable');
            const select = document.getElementById('timetableClassSelect');
            if (select) {
                select.value = classId;
                renderTimetable();
            }
        }

        async function openEditClass(classId) {
            currentEditingClass = classId;
            const classes = await dbOperation('classes', 'readonly', store => store.getAll()) || [];
            const cls = classes.find(c => c.classId === classId);
            if (!cls) return;
            document.getElementById('editClassId').value = cls.classId || '';
            document.getElementById('editClassName').value = cls.className || '';
            document.getElementById('editClassStage').innerHTML = stageSelectHtml(cls.stage || '');
            document.getElementById('editClassGrade').value = cls.grade ?? '';
            document.getElementById('editClassMax').value = cls.maxStudents || 30;
            openModal('editClassModal');
        }

        async function saveClassEdit() {
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية تعديل الفصول' })) return;
            const newName = document.getElementById('editClassName').value.trim();
            const stage = document.getElementById('editClassStage').value || null;
            const grade = document.getElementById('editClassGrade').value.trim();
            const maxStudents = parseInt(document.getElementById('editClassMax').value);
            if (!newName) { showToast('أدخل اسم الفصل', 'error'); return; }
            if (!Number.isInteger(maxStudents) || maxStudents < 1) { showToast('أدخل الحد الأقصى للطلاب', 'error'); return; }

            await refreshSchoolClasses();
            const cls = classById(currentEditingClass);
            if (!cls) { closeModal('editClassModal'); return; }
            if (schoolClassCache.some(c => c.classId !== cls.classId && c.className === newName && c.stage === stage && String(c.grade ?? '') === grade)) {
                showToast('يوجد فصل بنفس الاسم في نفس المرحلة والصف', 'error'); return;
            }

            const updated = { ...cls, className: newName, stage, grade: grade || null, maxStudents, updatedAt: new Date().toISOString() };
            await dbOperation('classes', 'readwrite', store => store.put(updated));

            const [students, attendance, grades, timetable] = await Promise.all([
                dbOperation('students', 'readonly', store => store.getAll()),
                dbOperation('attendance', 'readonly', store => store.getAll()),
                dbOperation('grades', 'readonly', store => store.getAll()),
                dbOperation('timetable', 'readonly', store => store.getAll())
            ]);
            await runWriteTransaction(['students', 'attendance', 'grades', 'timetable'], stores => {
                (students || []).filter(s => inClass(s, cls.classId)).forEach(s => stores.students.put({ ...s, className: newName, stage, grade: grade || s.grade }));
                (attendance || []).filter(a => inClass(a, cls.classId)).forEach(a => stores.attendance.put({ ...a, className: newName }));
                (grades || []).filter(g => inClass(g, cls.classId)).forEach(g => stores.grades.put({ ...g, className: newName }));
                (timetable || []).filter(t => inClass(t, cls.classId)).forEach(t => stores.timetable.put({ ...t, className: newName }));
            });

            closeModal('editClassModal');
            showToast('تم حفظ بيانات الفصل');
            await addAuditLog('UPDATE_CLASS', newName, { classId: cls.classId, maxStudents, stage, grade });
            await refreshSchoolClasses();
            await renderClasses();
            updateFilters();
        }

        async function deleteClass(classId) {
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية حذف الفصول' })) return;
            const targetId = typeof classId === 'string' && classId ? classId : currentEditingClass;
            await refreshSchoolClasses();
            const cls = classById(targetId);
            if (!cls) { closeModal('editClassModal'); return; }
            if (!confirm(`حذف الفصل "${classLabel(cls)}"؟ سيتم حذف كل طلابه وسجلاته.`)) return;

            await dbOperation('classes', 'readwrite', store => store.delete(cls.classId));

            const students = await getSchoolStudents();
            for (const s of students.filter(s => inClass(s, cls.classId))) {
                await deleteStudentCascade(s.studentId);
                await dbOperation('students', 'readwrite', store => store.delete(s.studentId));
            }
            const attendance = await dbOperation('attendance', 'readonly', store => store.getAll()) || [];
            for (const a of attendance.filter(a => inClass(a, cls.classId))) {
                await dbOperation('attendance', 'readwrite', store => store.delete(a.recordId));
            }
            const teachers = await dbOperation('teachers', 'readonly', store => store.getAll()) || [];
            for (const teacher of teachers.filter(t => t.schoolName === currentUser?.schoolName && teacherClassIds(t).includes(cls.classId))) {
                const classIds = teacherClassIds(teacher).filter(id => id !== cls.classId);
                teacher.classIds = classIds;
                teacher.classes = classIds.map(id => classById(id)?.className).filter(Boolean).join(', ');
                await dbOperation('teachers', 'readwrite', store => store.put(teacher));
            }

            closeModal('editClassModal');
            showToast('تم حذف الفصل');
            await addAuditLog('DELETE_CLASS', cls.className, { classId: cls.classId });
            await refreshSchoolClasses();
            await renderClasses();
            updateFilters();
        }

        // Students
        function gradeLabel(stage, grade) {
            const stagePart = STAGE_LABELS[stage] || stage || '';
            const gradePart = grade === undefined || grade === null || grade === '' ? '' : String(grade);
            return [stagePart, gradePart].filter(Boolean).join(' / ');
        }

        async function renderStudents() {
            const grid = document.getElementById('studentsGrid');
            const classFilter = document.getElementById('studentClassFilter').value;
            await refreshSchoolClasses();
            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            let schoolStudents = students.filter(s => s.schoolName === currentUser?.schoolName);
            if (currentUser?.accountType === 'parent') {
                const childIds = await getParentStudentIds();
                schoolStudents = schoolStudents.filter(s => childIds.has(Number(s.studentId)));
                await renderParentChildBar(schoolStudents);
            } else if (currentUser?.accountType === 'teacher') {
                schoolStudents = await getTeacherStudents();
            }
            if (classFilter) schoolStudents = schoolStudents.filter(s => inClass(s, classFilter));

            if (!schoolStudents.length) {
                grid.innerHTML = '<div class="empty-state"><div class="icon">👥</div><p>لا يوجد طلاب</p></div>';
                return;
            }

            const labelOf = student => {
                const cls = schoolClassCache.find(item => item.classId === recordClassId(student));
                return cls ? classLabel(cls) : (student.className || '—');
            };

            grid.innerHTML = schoolStudents.map(s => `
                <div class="student-card">
                    <div class="student-card-header">
                        <div class="student-avatar">${escapeHTML(s.name.charAt(0))}</div>
                        <div class="student-card-info">
                            <h4>${escapeHTML(s.name)}</h4>
                            <div class="class-name">${escapeHTML(labelOf(s))}</div>
                            <div class="class-name">Student ID: ${escapeHTML(s.studentCode || '—')}</div>
                        </div>
                    </div>
                    <div class="student-card-footer">
                        <span class="absence-badge ${s.absenceCount > 10 ? 'danger' : s.absenceCount > 5 ? 'warning' : 'normal'}">${s.absenceCount} غياب</span>
                        <button class="btn btn-secondary btn-small" onclick="openStudentProfile(${s.studentId})">الملف</button>
                        ${(currentUser?.accountType === 'system_manager' || currentUser?.accountType === 'administrator') ? `<button class="btn btn-danger btn-small" onclick="deleteStudent(${s.studentId})">حذف</button>` : ''}
                    </div>
                </div>
            `).join('');
        }

        async function openStudentProfile(studentId) {
            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            const student = students.find(s => Number(s.studentId) === Number(studentId));
            if (!student) return;
            if (student.schoolName !== currentUser?.schoolName) { showToast('لا تملك صلاحية', 'error'); return; }
            if (currentUser?.accountType === 'teacher' && !(await isStudentInTeacherScope(student))) {
                showToast('هذا الطالب خارج فصولك', 'error');
                return;
            }
            if (currentUser?.accountType === 'parent') {
                const childIds = await getParentStudentIds();
                if (!childIds.has(Number(student.studentId))) { showToast('لا تملك صلاحية', 'error'); return; }
            }
            await refreshSchoolClasses();
            const cls = classById(recordClassId(student));
            const [attendance, grades, incidents, achievements] = await Promise.all([
                getSchoolRecords('attendance'), getSchoolRecords('grades'),
                getSchoolRecords('incidents'), getSchoolRecords('achievements')
            ]);
            const sid = Number(student.studentId);
            const studentAttendance = (attendance || []).filter(a => Number(a.studentId) === sid);
            const absent = studentAttendance.filter(a => a.status === 'absent').length;
            const rate = studentAttendance.length ? Math.round(((studentAttendance.length - absent) / studentAttendance.length) * 100) : null;
            const parentView = currentUser?.accountType === 'parent';
            const studentGrades = (grades || []).filter(g => Number(g.studentId) === sid && (!parentView || g.status !== 'draft'));
            const studentIncidents = (incidents || []).filter(i => Number(i.studentId) === sid && (!parentView || i.parentVisible !== false));
            const studentAchievements = (achievements || []).filter(a => Number(a.studentId) === sid)
                .sort((a, b) => new Date(b.date || b.timestamp || 0) - new Date(a.date || a.timestamp || 0));

            document.getElementById('studentProfileTitle').textContent = `ملف الطالب — ${student.name}`;
            document.getElementById('studentProfileBody').innerHTML = `
                <div class="info-grid">
                    ${infoItem('اسم الطالب', escapeHTML(student.name || '—'))}
                    ${infoItem('Student ID', escapeHTML(student.studentCode || '—'))}
                    ${infoItem('الفصل', escapeHTML(cls ? classLabel(cls) : (student.className || '—')))}
                    ${infoItem('نسبة الحضور', rate === null ? 'لا توجد سجلات' : `${rate}%`)}
                </div>
                <h4 style="margin: 18px 0 10px;">📝 الدرجات</h4>
                ${studentGrades.length ? studentGrades.map(g => `
                    <div class="student-row" style="margin-bottom: 8px;">
                        <span class="name">${escapeHTML(g.subject || '—')}</span>
                        <span>${escapeHTML(String(g.grade ?? '—'))} / ${escapeHTML(String(g.maxGrade ?? '—'))}</span>
                    </div>`).join('') : '<p style="color: var(--light-muted);">لا توجد درجات مسجلة</p>'}
                <h4 style="margin: 18px 0 10px;">🚨 المشكلات</h4>
                ${studentIncidents.length ? studentIncidents.map(i => `
                    <div class="student-row" style="margin-bottom: 8px;">
                        <span class="name">${escapeHTML(i.title || '')}</span>
                        <span>${i.status === 'open' ? 'جديدة' : i.status === 'in_progress' ? 'قيد المتابعة' : 'مغلقة'}</span>
                    </div>`).join('') : '<p style="color: var(--light-muted);">لا توجد مشكلات مسجلة</p>'}
                <h4 style="margin: 18px 0 10px;">🏆 الإنجازات</h4>
                ${studentAchievements.length ? studentAchievements.map(a => `
                    <div class="student-row" style="margin-bottom: 8px;">
                        <span class="name">${escapeHTML(a.title || '')}</span>
                        <span>${escapeHTML(a.date || '')}</span>
                    </div>`).join('') : '<p style="color: var(--light-muted);">لا توجد إنجازات مسجلة</p>'}`;
            openModal('studentProfileModal');
        }

        async function onStudentStageChange() {
            const stage = document.getElementById('newStudentStage').value;
            const gradeSelect = document.getElementById('newStudentGrade');
            const school = currentUser?.schoolName
                ? await dbOperation('schools', 'readonly', store => store.get(currentUser.schoolName))
                : null;
            const stageEntry = (school?.stages || []).find(item => (item.stage || item) === stage);
            const grades = stageEntry?.grades || [];
            gradeSelect.innerHTML = '<option value="">اختر الصف</option>' + grades
                .map(item => `<option value="${escapeHTML(item.grade)}">${escapeHTML(gradeLabel(stage, item.grade))}</option>`)
                .join('');
            await onStudentGradeChange();
        }

        async function onStudentGradeChange() {
            const stage = document.getElementById('newStudentStage').value;
            const grade = document.getElementById('newStudentGrade').value;
            const classSelect = document.getElementById('newStudentClass');
            let schoolClasses = await refreshSchoolClasses();
            if (grade) {
                schoolClasses = schoolClasses.filter(c => (c.grade !== undefined && c.grade !== null)
                    ? String(c.grade) === String(grade)
                    : String(c.className || '').startsWith(String(grade)));
                if (stage) schoolClasses = schoolClasses.filter(c => c.stage === stage);
            } else if (stage) {
                schoolClasses = schoolClasses.filter(c => c.stage === stage);
            }
            classSelect.innerHTML = classOptionsHtml([...schoolClasses].sort(classSort));
        }

        async function openAddStudentModal() {
            if (!featureIsEnabled('add_student')) { showToast('لا تملك صلاحية إضافة طالب', 'error'); return; }
            document.getElementById('newStudentName').value = '';
            document.getElementById('newStudentCode').value = await nextStudentCode();
            document.getElementById('newStudentSchool').value = currentUser?.schoolName || '';
            document.getElementById('newStudentParentPhone').value = '';
            document.getElementById('newStudentParentName').value = '';
            document.getElementById('newStudentParentCode').value = await nextParentCode();
            document.getElementById('newStudentParentPassword').value = '';

            const school = currentUser?.schoolName
                ? await dbOperation('schools', 'readonly', store => store.get(currentUser.schoolName))
                : null;
            const stageSelect = document.getElementById('newStudentStage');
            const stages = (school?.stages || []).map(item => (item.stage || item)).filter(Boolean);
            stageSelect.innerHTML = '<option value="">اختر المرحلة</option>' + stages
                .map(stage => `<option value="${escapeHTML(stage)}">${escapeHTML(STAGE_LABELS[stage] || stage)}</option>`)
                .join('');
            document.getElementById('newStudentGrade').innerHTML = '<option value="">اختر الصف</option>';
            document.getElementById('newStudentClass').innerHTML = '<option value="">اختر الفصل</option>';
            openModal('addStudentModal');
        }

        async function syncParentLoginAccount(profile, account, studentId, password) {
            const firebaseAuth = window.megaSchoolFirebase?.auth?.currentUser;
            if (!firebaseAuth) {
                return localStorage.getItem(`megaSchool:firebase-primary:${currentUser?.schoolId}`) === 'enabled' ? false : null;
            }

            try {
                const provision = async initialPassword => {
                    const response = await window.megaSchoolCloud.provisionParentLogin({
                        parentCode: profile.parentCode,
                        displayName: profile.name,
                        phone: profile.phone,
                        studentId: Number(studentId),
                        password: initialPassword || ''
                    });
                    return response.data;
                };
                let result = await provision(password);
                if (result?.needsPassword) {
                    const initialPassword = window.prompt('أنشئ كلمة مرور سحابية لولي الأمر (8 أحرف على الأقل مع حرف ورقم ورمز):');
                    if (!initialPassword || !isStrongPassword(initialPassword)) return false;
                    result = await provision(initialPassword);
                }
                if (!result?.uid || !result.parentCode || !result.email) {
                    throw new Error('Parent provisioning returned an incomplete account.');
                }

                const previousCode = profile.parentCode;
                profile.parentCode = result.parentCode;
                profile.firebaseUid = result.uid;
                profile.children = result.studentIds || profile.children || [];
                account = account || (await dbOperation('accounts', 'readonly', store => store.get(profile.accountId)));
                if (account) {
                    account.firebaseUid = result.uid;
                    account.email = result.email;
                    account.parentCode = result.parentCode;
                    account.studentIds = profile.children;
                    await dbOperation('accounts', 'readwrite', store => store.put(account));
                }
                if (previousCode !== result.parentCode) {
                    await dbOperation('parentProfiles', 'readwrite', store => store.delete(previousCode));
                    const parentLinks = await dbOperation('parents', 'readonly', store => store.getAll()) || [];
                    for (const link of parentLinks.filter(item =>
                        String(item.accountId) === String(profile.accountId) || item.parentCode === previousCode)) {
                        link.parentCode = result.parentCode;
                        await dbOperation('parents', 'readwrite', store => store.put(link));
                    }
                }
                await dbOperation('parentProfiles', 'readwrite', store => store.put(profile));
                return true;
            } catch (error) {
                console.error('Unable to provision cloud parent login', error);
                return false;
            }
        }

        async function createOrLinkParentAccount({ phone, name, studentId }) {
            const password = document.getElementById('newStudentParentPassword').value;
            const profiles = await dbOperation('parentProfiles', 'readonly', store => store.getAll()) || [];
            const existing = profiles.find(profile =>
                (profile.schoolId === currentUser.schoolId || profile.schoolName === currentUser.schoolName)
                && profile.phone && profile.phone === phone);

            if (existing) {
                const children = Array.from(new Set([...(existing.children || []).map(Number), Number(studentId)]));
                existing.children = children;
                if (name && !existing.name) existing.name = name;
                await dbOperation('parentProfiles', 'readwrite', store => store.put(existing));
                const account = await dbOperation('accounts', 'readonly', store => store.get(existing.accountId));
                if (account) {
                    account.studentIds = children;
                    await dbOperation('accounts', 'readwrite', store => store.put(account));
                }
                const cloudAuthSynced = await syncParentLoginAccount(existing, account, studentId, password);
                return { parentCode: existing.parentCode, created: false, cloudAuthSynced };
            }

            const parentCode = await nextParentCode();
            const passwordData = await hashPasswordPBKDF2(password);
            const account = createAccountData({
                name: name || phone,
                username: parentCode,
                type: 'parent',
                ...passwordData
            });
            await dbOperation('accounts', 'readwrite', store => store.add({
                ...account,
                parentCode,
                phone,
                studentIds: [Number(studentId)],
                schoolName: currentUser.schoolName,
                schoolId: currentUser.schoolId || null
            }));
            await dbOperation('parentProfiles', 'readwrite', store => store.put({
                parentCode,
                name: name || phone,
                phone,
                accountId: account.id,
                schoolName: currentUser.schoolName,
                schoolId: currentUser.schoolId || null,
                children: [Number(studentId)],
                createdAt: new Date().toISOString()
            }));
            await dbOperation('parents', 'readwrite', store => store.add({
                accountId: account.id,
                parentCode,
                studentId: Number(studentId),
                schoolName: currentUser.schoolName,
                schoolId: currentUser.schoolId || null
            }));
            const profile = await dbOperation('parentProfiles', 'readonly', store => store.get(parentCode));
            const savedAccount = await dbOperation('accounts', 'readonly', store => store.get(account.id));
            const cloudAuthSynced = await syncParentLoginAccount(profile, savedAccount, studentId, password);
            return { parentCode: profile?.parentCode || parentCode, created: true, cloudAuthSynced };
        }

        async function addNewStudent() {
            if (!featureIsEnabled('add_student')) { showToast('لا تملك صلاحية إضافة طالب', 'error'); return; }
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية إضافة الطلاب' })) return;
            const name = document.getElementById('newStudentName').value.trim();
            const stage = document.getElementById('newStudentStage').value;
            const grade = document.getElementById('newStudentGrade').value;
            const classId = document.getElementById('newStudentClass').value;
            const parentPhone = document.getElementById('newStudentParentPhone').value.trim();
            const parentName = document.getElementById('newStudentParentName').value.trim();

            if (!name) { showToast('أدخل اسم الطالب', 'error'); return; }
            if (!parentName || !parentPhone) { showToast('أدخل اسم ورقم ولي الأمر', 'error'); return; }
            if (!classId) { showToast('اختر المرحلة والصف والفصل', 'error'); return; }
            const parentPassword = document.getElementById('newStudentParentPassword').value;
            const existingParent = (await dbOperation('parentProfiles', 'readonly', store => store.getAll()) || [])
                .some(profile => (profile.schoolId === currentUser.schoolId || profile.schoolName === currentUser.schoolName)
                    && profile.phone === parentPhone);
            if (!existingParent && !isStrongPassword(parentPassword)) {
                showToast('أدخل كلمة مرور ولي أمر قوية: 8 أحرف على الأقل مع حرف ورقم ورمز', 'error');
                return;
            }

            await refreshSchoolClasses();
            const cls = classById(classId);
            if (!cls) { showToast('الفصل غير موجود', 'error'); return; }
            const resolvedStage = cls.stage || stage || null;
            const resolvedGrade = cls.grade ?? grade ?? null;
            if (!resolvedStage || !resolvedGrade) {
                showToast('اختر المرحلة والصف قبل اختيار الفصل', 'error');
                return;
            }
            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            const classStudents = students.filter(s => inClass(s, classId) && s.schoolName === currentUser?.schoolName);

            if (cls.maxStudents && classStudents.length >= cls.maxStudents) {
                showToast('الفصل ممتلئ', 'error'); return;
            }

            const studentCode = document.getElementById('newStudentCode').value.trim() || await nextStudentCode();
            const now = new Date().toISOString();
            const studentRecord = {
                studentCode,
                name,
                schoolName: currentUser.schoolName,
                schoolId: currentUser.schoolId || null,
                stage: resolvedStage,
                grade: resolvedGrade,
                classId: cls.classId,
                className: cls.className,
                absenceCount: 0,
                additionalData: { parentName: parentName || null, parentPhone: parentPhone || null },
                registeredAt: now
            };
            const studentId = await dbOperation('students', 'readwrite', store => store.add(studentRecord));
            try {
                await syncCurrentSchoolRecord('students', studentId, { ...studentRecord, studentId });
            } catch (error) {
                console.warn('Student cloud sync was skipped', error);
            }

            const parentResult = await createOrLinkParentAccount({ phone: parentPhone, name: parentName, studentId });

            closeModal('addStudentModal');
            await addAuditLog('CREATE_STUDENT', name, { classId: cls.classId, className: cls.className, studentCode, parentCode: parentResult?.parentCode || null });
            const parentSyncWarning = parentResult?.cloudAuthSynced === false;
            showToast(`تم إضافة الطالب — رقم ولي الأمر: ${parentResult?.parentCode || '—'}${parentResult?.created ? ' (تم إنشاء حساب ولي الأمر)' : ''}${parentSyncWarning ? ' — تعذر تفعيل دخول ولي الأمر السحابي؛ راجع إعدادات Firebase.' : ''}`, parentSyncWarning ? 'warning' : 'success');
            renderStudents();
            renderClasses();
            updateFilters();
        }

        async function deleteStudentCascade(studentId) {
            const linkedStores = [
                ['attendance', 'recordId'],
                ['grades', 'id'],
                ['parents', 'id'],
                ['notifications', 'id']
            ];
            for (const [storeName, keyName] of linkedStores) {
                const records = await dbOperation(storeName, 'readonly', store => store.getAll()) || [];
                for (const record of records.filter(item => item.studentId === studentId && (!item.schoolName || item.schoolName === currentUser?.schoolName))) {
                    await dbOperation(storeName, 'readwrite', store => store.delete(record[keyName]));
                }
            }
            const profiles = await dbOperation('parentProfiles', 'readonly', store => store.getAll()) || [];
            for (const profile of profiles) {
                const children = (Array.isArray(profile.children) ? profile.children : []).map(Number);
                if (!children.includes(Number(studentId))) continue;
                profile.children = children.filter(id => id !== Number(studentId));
                await dbOperation('parentProfiles', 'readwrite', store => store.put(profile));
                const account = await dbOperation('accounts', 'readonly', store => store.get(profile.accountId));
                if (account) {
                    account.studentIds = profile.children;
                    if (account.studentId === Number(studentId)) delete account.studentId;
                    await dbOperation('accounts', 'readwrite', store => store.put(account));
                }
            }
        }

        async function deleteStudent(studentId) {
            if (!['system_manager', 'administrator'].includes(currentUser?.accountType)) {
                showToast('لا تملك صلاحية حذف الطلاب', 'error');
                return;
            }
            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            const student = students.find(item => item.studentId === studentId && item.schoolName === currentUser?.schoolName);
            if (!student || !confirm('حذف الطالب وجميع سجلاته المرتبطة؟')) return;

            await deleteStudentCascade(studentId);
            await dbOperation('students', 'readwrite', store => store.delete(studentId));
            showToast('تم حذف الطالب وسجلاته المرتبطة');
            await addAuditLog('DELETE_STUDENT', student.name, { studentId });
            await renderStudents();
            await renderClasses();
            await updateFilters();
        }

        // Attendance
        async function renderAttendance() {
            const grid = document.getElementById('attendanceGrid');
            const classFilter = document.getElementById('absenceClassFilter').value;
            if (!currentUser?.schoolName) return;
            showLoadingState('attendanceGrid');
            await refreshSchoolClasses();
            const { term } = await getCurrentTerm(currentUser.schoolName);
            attendanceData = {};
            const isParentView = currentUser?.accountType === 'parent';
            const submitBtn = document.querySelector('#absencePage .page-header button');
            if (submitBtn) submitBtn.style.display = isParentView ? 'none' : 'inline-flex';
            if (isParentView) {
                document.getElementById('attendancePageHeading').textContent = 'الحضور والغياب';
                return renderParentAttendance();
            }
            document.getElementById('parentAttendanceCalendar').innerHTML = '';
            document.getElementById('attendancePageHeading').textContent = 'تسجيل الغياب';

            if (!classFilter) {
                grid.innerHTML = '<div class="empty-state"><div class="icon">📝</div><p>اختر الفصل أولاً</p></div>';
                return;
            }
            if (currentUser?.accountType === 'teacher' && !(await teacherCanAccessClass(classFilter))) {
                grid.innerHTML = '<div class="empty-state"><p>هذا الفصل خارج فصولك المسندة.</p></div>';
                return;
            }

            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            let classStudents = students.filter(s => inClass(s, classFilter) && s.schoolName === currentUser?.schoolName);
            if (isParentView) {
                const childIds = await getParentStudentIds();
                classStudents = classStudents.filter(s => childIds.has(Number(s.studentId)));
            }

            if (!classStudents.length) {
                showEmptyState('attendanceGrid', 'لا يوجد طلاب في هذا الفصل.');
                return;
            }

            const date = document.getElementById('absenceDate').value;
            const attendance = await dbOperation('attendance', 'readonly', store => store.getAll()) || [];
            const existingForDate = attendance.filter(record => inClass(record, classFilter) && record.schoolName === currentUser?.schoolName && record.date === date && (!record.termId || record.termId === term.termId));
            classStudents.forEach(student => {
                const existing = existingForDate.find(record => record.studentId === student.studentId);
                attendanceData[student.studentId] = ['present', 'absent', 'late'].includes(existing?.status) ? existing.status : 'present';
            });

            grid.innerHTML = classStudents.map(s => `
                <div class="attendance-card">
                    <span class="student-name">${escapeHTML(s.name)}</span>
                    <div class="attendance-buttons">
                        <button class="btn-present ${attendanceData[s.studentId] === 'present' ? 'selected' : ''}" onclick="markAttendance(${s.studentId}, 'present', this)">حاضر</button>
                        <button class="btn-absent ${attendanceData[s.studentId] === 'absent' ? 'selected' : ''}" onclick="markAttendance(${s.studentId}, 'absent', this)">غائب</button>
                        <button class="btn btn-secondary btn-small ${attendanceData[s.studentId] === 'late' ? 'selected' : ''}" onclick="markAttendance(${s.studentId}, 'late', this)">متأخر</button>
                    </div>
                </div>
            `).join('');
        }

        async function renderParentAttendance() {
            const grid = document.getElementById('attendanceGrid');
            const calendarContainer = document.getElementById('parentAttendanceCalendar');
            const child = await getSelectedChildRecord();
            if (!child) {
                grid.innerHTML = '<div class="empty-state"><p>اختر ابنًا لعرض سجل الحضور.</p></div>';
                if (calendarContainer) calendarContainer.innerHTML = '';
                return;
            }
            const from = document.getElementById('parentAttendanceFrom')?.value || '';
            const to = document.getElementById('parentAttendanceTo')?.value || '';
            const allRecords = (await dbOperation('attendance', 'readonly', store => store.getAll()) || [])
                .filter(x => Number(x.studentId) === Number(child.studentId) && x.schoolName === currentUser.schoolName)
                .sort((a,b) => String(b.date || '').localeCompare(String(a.date || '')));
            let records = allRecords.filter(x => (!from || String(x.date || '') >= from) && (!to || String(x.date || '') <= to));
            const monthInput = document.getElementById('parentAttendanceMonth');
            const yearInput = document.getElementById('parentAttendanceYear');
            const currentDate = new Date();
            const month = Number(monthInput?.value) || currentDate.getMonth() + 1;
            const year = Number(yearInput?.value) || currentDate.getFullYear();
            if (!from && !to) records = allRecords.filter(record => {
                const date = new Date(`${record.date}T00:00:00`);
                return date.getFullYear() === year && date.getMonth() + 1 === month;
            });
            const monthlyRecords = new Map(allRecords.filter(record => {
                const date = new Date(`${record.date}T00:00:00`);
                return date.getFullYear() === year && date.getMonth() + 1 === month;
            }).map(record => [Number(String(record.date).slice(-2)), record]));
            const firstWeekday = new Date(year, month - 1, 1).getDay();
            const dayCount = new Date(year, month, 0).getDate();
            const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
            const statusText = { present: 'حاضر', absent: 'غائب', late: 'متأخر' };
            const yearOptions = Array.from({ length: 7 }, (_, index) => currentDate.getFullYear() - 3 + index)
                .map(value => `<option value="${value}" ${value === year ? 'selected' : ''}>${value}</option>`).join('');
            const calendarDays = `${Array.from({ length: firstWeekday }, () => '<span aria-hidden="true"></span>').join('')}${Array.from({ length: dayCount }, (_, index) => {
                const day = index + 1;
                const record = monthlyRecords.get(day);
                const state = record?.status === 'present' ? 'present' : record?.status === 'absent' ? 'absent' : record?.status === 'late' ? 'late' : 'unrecorded';
                const label = record ? statusText[record.status] || 'غير مسجل' : 'غير مسجل';
                return `<div class="parent-calendar-day ${state}" aria-label="${day} ${label}"><strong>${day}</strong><span class="parent-calendar-day-label">${label}</span></div>`;
            }).join('')}`;
            if (calendarContainer) calendarContainer.innerHTML = `<section class="page-card parent-calendar">
                <div class="page-header"><h3>تقويم الحضور · ${escapeHTML(child.name)}</h3><div class="filters-bar">
                    <select id="parentAttendanceMonth" aria-label="الشهر" onchange="renderAttendance()">${monthNames.map((name, index) => `<option value="${index + 1}" ${index + 1 === month ? 'selected' : ''}>${name}</option>`).join('')}</select>
                    <select id="parentAttendanceYear" aria-label="السنة" onchange="renderAttendance()">${yearOptions}</select>
                </div></div>
                <div class="parent-calendar-grid" aria-label="أيام الأسبوع"><strong>الأحد</strong><strong>الاثنين</strong><strong>الثلاثاء</strong><strong>الأربعاء</strong><strong>الخميس</strong><strong>الجمعة</strong><strong>السبت</strong>${calendarDays}</div>
                <p class="form-hint">لا يُعد اليوم غيابًا إلا إذا وُجد سجل صريح بالغياب.</p>
            </section>`;
            const present = records.filter(x => x.status === 'present').length, absent = records.filter(x => x.status === 'absent').length, late = records.filter(x => x.status === 'late').length;
            const rate = records.length ? Math.round(present * 100 / records.length) : null;
            const periodLabel = from || to ? `للفترة ${escapeHTML(from || 'بداية العام')} — ${escapeHTML(to || 'اليوم')}` : `لشهر ${monthNames[month - 1]} ${year}`;
            grid.innerHTML = `<p style="color:var(--light-muted);margin-bottom:12px;">${periodLabel} · آخر تحديث: ${records[0]?.updatedAt ? escapeHTML(String(records[0].updatedAt).replace('T', ' ').slice(0,16)) : '—'}</p><div class="stats-grid"><div class="stat-card"><div class="stat-value">${present}</div><div class="stat-label">أيام الحضور</div></div><div class="stat-card danger"><div class="stat-value">${absent}</div><div class="stat-label">أيام الغياب المسجلة</div></div><div class="stat-card warning"><div class="stat-value">${late}</div><div class="stat-label">التأخير</div></div><div class="stat-card success"><div class="stat-value">${rate === null ? '—' : rate + '%'}</div><div class="stat-label">نسبة الحضور من السجلات</div></div></div><div class="page-card" style="margin-top:16px;"><h3 style="margin-bottom:12px;">تفاصيل الأيام المسجلة</h3>${records.length ? `<table class="data-table"><thead><tr><th>التاريخ</th><th>الحالة</th><th>وقت الحضور</th><th>ملاحظة المدرسة</th></tr></thead><tbody>${records.map(x => `<tr><td>${escapeHTML(x.date || '—')}</td><td>${escapeHTML(statusText[x.status] || 'غير مسجل')}</td><td>${escapeHTML(x.checkInTime || x.time || '—')}</td><td>${escapeHTML(x.reason || x.note || '—')}</td></tr>`).join('')}</tbody></table>` : '<p style="color:var(--light-muted);">لا يوجد سجل حضور في الفترة المحددة. عدم وجود سجل لا يعني غياباً.</p>'}</div>`;
        }

        function markAttendance(studentId, status, btn) {
            attendanceData[studentId] = status;
            const parent = btn.parentElement;
            parent.querySelectorAll('button').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        }

        async function submitAttendance() {
            if (!featureIsEnabled('mark_attendance')) { showToast('لا تملك صلاحية تسجيل الحضور', 'error'); return; }
            const classFilter = document.getElementById('absenceClassFilter').value;
            const date = document.getElementById('absenceDate').value;

            if (!['system_manager', 'administrator', 'teacher'].includes(currentUser?.accountType)) {
                showToast('لا تملك صلاحية تسجيل الحضور', 'error');
                return;
            }
            if (!classFilter) { showToast('اختر الفصل', 'error'); return; }
            if (!date) { showToast('اختر التاريخ', 'error'); return; }
            if (currentUser?.accountType === 'teacher' && !(await teacherCanAccessClass(classFilter))) {
                showToast('هذا الفصل خارج فصولك', 'error');
                return;
            }

            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            const classStudents = students.filter(s => inClass(s, classFilter) && s.schoolName === currentUser?.schoolName);
            const absentStudents = classStudents.filter(s => attendanceData[s.studentId] === 'absent');

            document.getElementById('absentConfirmList').innerHTML = absentStudents.length
                ? absentStudents.map(s => `<div style="padding:10px;background:rgba(239,68,68,0.2);border-radius:8px;margin-bottom:8px;">${escapeHTML(s.name)}</div>`).join('')
                : '<div style="padding:10px;background:rgba(16,185,129,0.2);border-radius:8px;margin-bottom:8px;">جميع الطلاب حاضرون</div>';
            openModal('absentConfirmModal');
        }

        async function confirmAttendance() {
            const date = document.getElementById('absenceDate').value;
            const classFilter = document.getElementById('absenceClassFilter').value;
            const week = getWeekNumber(date);
            const weekday = getWeekday(date);

            if (!['system_manager', 'administrator', 'teacher'].includes(currentUser?.accountType) || !classFilter || !date) {
                showToast('لا يمكن حفظ سجل الحضور', 'error');
                return;
            }
            if (currentUser?.accountType === 'teacher' && !(await teacherCanAccessClass(classFilter))) {
                showToast('هذا الفصل خارج فصولك', 'error');
                return;
            }
            if (!currentUser?.schoolName) return;
            await refreshSchoolClasses();
            const { term } = await getCurrentTerm(currentUser.schoolName);

            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            const attendanceStudents = students.filter(student => inClass(student, classFilter) && student.schoolName === currentUser.schoolName);
            for (const student of attendanceStudents) {
                const sid = student.studentId;
                const status = attendanceData[sid] || 'present';

                const existingRecords = await dbOperation('attendance', 'readonly', store => store.getAll()) || [];
                const matchingRecords = existingRecords.filter(a => a.studentId === sid && a.date === date && (!a.schoolName || a.schoolName === currentUser.schoolName) && inClass(a, classFilter) && (!a.termId || a.termId === term.termId));
                const existingRecord = matchingRecords[0];

                if (existingRecord) {
                    const oldStatus = existingRecord.status;
                    existingRecord.status = status;
                    existingRecord.schoolName = currentUser.schoolName;
                    existingRecord.classId = classFilter;
                    existingRecord.className = classById(classFilter)?.className || null;
                    existingRecord.week = week;
                    existingRecord.weekday = weekday;
                    existingRecord.termId = term.termId;
                    existingRecord.termName = term.termName;
                    await dbOperation('attendance', 'readwrite', store => store.put(existingRecord));
                    for (const duplicate of matchingRecords.slice(1)) {
                        await dbOperation('attendance', 'readwrite', store => store.delete(duplicate.recordId));
                    }

                    if (oldStatus !== status) {
                        const student = await dbOperation('students', 'readonly', store => store.get(sid));
                        if (student) {
                            if (oldStatus === 'absent' && status === 'present') {
                                student.absenceCount = Math.max(0, (student.absenceCount || 0) - 1);
                            } else if (oldStatus === 'present' && status === 'absent') {
                                student.absenceCount = (student.absenceCount || 0) + 1;
                            }
                            await dbOperation('students', 'readwrite', store => store.put(student));
                            if (oldStatus === 'absent' || status === 'absent') {
                                await addParentAttendanceNotification(student, date, status, true);
                            }
                        }
                    }
                } else {
                    await dbOperation('attendance', 'readwrite', store => store.add({
                        studentId: sid, schoolName: currentUser.schoolName, classId: classFilter, className: classById(classFilter)?.className || null, date, status, week, weekday, termId: term.termId, termName: term.termName
                    }));

                    if (status === 'absent') {
                        const student = await dbOperation('students', 'readonly', store => store.get(sid));
                        if (student) {
                            student.absenceCount = (student.absenceCount || 0) + 1;
                            await dbOperation('students', 'readwrite', store => store.put(student));
                            await addParentAttendanceNotification(student, date, status);
                        }
                    }
                }
            }

            const allStudents = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            const classStudents = allStudents.filter(s => inClass(s, classFilter) && s.schoolName === currentUser?.schoolName);
            const classAttendance = await dbOperation('attendance', 'readonly', store => store.getAll()) || [];
            const todayAttendance = classAttendance.filter(a => a.date === date && classStudents.some(s => s.studentId === a.studentId));
            const absentCount = todayAttendance.filter(a => a.status === 'absent').length;
            const totalCount = todayAttendance.length;
            const absenceRate = totalCount > 0 ? Math.round((absentCount / classStudents.length) * 100) : 0;

            if (absenceRate > 20) {
                addNotification(`⚠️ نسبة غياب ${classById(classFilter) ? classLabel(classById(classFilter)) : classFilter} اليوم: ${absenceRate}%`);
            }

            await checkRules(classFilter, absenceRate, classStudents.length);
            await addAuditLog('ADD_ATTENDANCE', classFilter, {
                date,
                presentCount: classStudents.length - absentCount,
                absentCount,
                totalStudents: classStudents.length
            });

            closeModal('absentConfirmModal');
            showToast('تم حفظ السجل');
            attendanceData = {};
            renderStudents();
            renderClasses();
        }

        // Search
        async function performSearch() {
            const query = document.getElementById('searchInput').value.trim().toLowerCase();
            const searchType = document.getElementById('searchType').value;
            const results = document.getElementById('searchResults');
            const classFilter = document.getElementById('searchClassFilter')?.value || '';

            if (!query && !classFilter) { results.innerHTML = ''; return; }

            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            let schoolStudents = students.filter(s => s.schoolName === currentUser?.schoolName);
            if (currentUser?.accountType === 'parent') {
                const childIds = await getParentStudentIds();
                schoolStudents = schoolStudents.filter(s => childIds.has(Number(s.studentId)));
            } else if (currentUser?.accountType === 'teacher') {
                schoolStudents = await getTeacherStudents();
            }
            await refreshSchoolClasses();
            let found = [];

            found = schoolStudents.filter(s => {
                const nameMatch = searchType === 'name' ? s.name.toLowerCase().includes(query) : true;
                const classMatch = searchType === 'class' ? String(s.className || '').toLowerCase().includes(query) : true;
                const filterClass = classFilter ? inClass(s, classFilter) : true;
                return (nameMatch || classMatch) && filterClass;
            });

            results.innerHTML = found.map((s, index) => `
                <div class="result-card" style="animation-delay: ${index * 0.05}s">
                    <h4>${escapeHTML(s.name)}</h4>
                    <div class="result-details"><span>📚 ${escapeHTML(s.className)}</span><span>${s.absenceCount} غياب</span></div>
                </div>
            `).join('') || '<p>لا توجد نتائج</p>';
        }

        // Calendar
        async function updateSearchFilters() {
            const searchType = document.getElementById('searchType').value;
            const classFilter = document.getElementById('searchClassFilter');

            let schoolClasses = await refreshSchoolClasses();
            if (currentUser?.accountType === 'parent') {
                const childIds = await getParentStudentIds();
                const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
                const childIdsSet = new Set(students.filter(s => childIds.has(Number(s.studentId))).map(s => recordClassId(s)));
                schoolClasses = schoolClasses.filter(c => childIdsSet.has(c.classId));
            } else if (currentUser?.accountType === 'teacher') {
                schoolClasses = await getTeacherClasses();
            }

            classFilter.innerHTML = classOptionsHtml([...schoolClasses].sort(classSort), { includeAll: true, allLabel: 'جميع الفصول' });
        }

        async function renderCalendarStudents() {
            const className = document.getElementById('calendarClassFilter').value;
            const studentSelect = document.getElementById('calendarStudentFilter');
            await refreshSchoolClasses();
            
            if (!className) {
                studentSelect.innerHTML = '<option value="">اختر الطالب</option>';
                document.getElementById('calendarTitle').textContent = 'اختر فصل ثم طالب ثم شهر';
                document.getElementById('calendarGrid').innerHTML = '<div class="calendar-day-header">أحد</div><div class="calendar-day-header"> الاثنين</div><div class="calendar-day-header">ثلاثاء</div><div class="calendar-day-header">أربعاء</div><div class="calendar-day-header">خميس</div><div class="calendar-day-header">جمعة</div><div class="calendar-day-header">سبت</div>';
                return;
            }
            
            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            let classStudents = students.filter(s => inClass(s, className) && s.schoolName === currentUser?.schoolName);
            if (currentUser?.accountType === 'parent') {
                const childIds = await getParentStudentIds();
                classStudents = classStudents.filter(s => childIds.has(Number(s.studentId)));
            }
            studentSelect.innerHTML = '<option value="">اختر الطالب</option>' + classStudents.map(s => `<option value="${s.studentId}">${escapeHTML(s.name)}</option>`).join('');
            
            document.getElementById('calendarTitle').textContent = 'اختر طالب ثم شهر';
        }

        async function renderCalendar() {
            const className = document.getElementById('calendarClassFilter').value;
            const studentId = document.getElementById('calendarStudentFilter').value;
            await refreshSchoolClasses();
            const month = parseInt(document.getElementById('calendarMonth').value);
            const grid = document.getElementById('calendarGrid');
            const title = document.getElementById('calendarTitle');
            const currentYear = new Date().getFullYear();

            let expandedContent = document.getElementById('calendarExpandedContent');
            if (!expandedContent) {
                const calendarContainer = document.getElementById('calendarContainer');
                expandedContent = document.createElement('div');
                expandedContent.id = 'calendarExpandedContent';
                expandedContent.className = 'cal-expanded-day';
                expandedContent.style.display = 'none';
                calendarContainer.appendChild(expandedContent);
            }

            const headers = '<div class="calendar-day-header">أحد</div><div class="calendar-day-header"> اثنين</div><div class="calendar-day-header">ثلاثاء</div><div class="calendar-day-header">أربعاء</div><div class="calendar-day-header">خميس</div><div class="calendar-day-header">جمعة</div><div class="calendar-day-header">سبت</div>';
            grid.innerHTML = headers;

            if (!className) {
                title.textContent = 'اختر فصل أولاً';
                expandedContent.style.display = 'none';
                return;
            }

            if (!studentId) {
                title.textContent = 'اختر طالب';
                expandedContent.style.display = 'none';
                return;
            }

            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            const student = students.find(s => String(s.studentId) === String(studentId)
                && s.schoolName === currentUser?.schoolName && inClass(s, className));
            
            const attendance = await dbOperation('attendance', 'readonly', store => store.getAll()) || [];
            const studentAttendance = attendance.filter(a =>
                String(a.studentId) === String(studentId) &&
                (!a.schoolName || a.schoolName === currentUser?.schoolName));

            const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
            title.textContent = `${student?.name || ''} - ${months[month - 1]} ${currentYear}`;

            let html = headers;
            const firstDay = new Date(currentYear, month - 1, 1).getDay();
            const daysInMonth = new Date(currentYear, month, 0).getDate();

            const dayStats = {};
            const monthPrefix = `${currentYear}-${month.toString().padStart(2, '0')}-`;
            for (const a of studentAttendance) {
                if (!a.date || !a.date.startsWith(monthPrefix)) continue;
                const dateParts = a.date.split('-');
                const d = dateParts.length === 3 ? dateParts[2] : null;
                if (!d) continue;
                if (!dayStats[d]) dayStats[d] = { present: 0, absent: 0, total: 0 };
                dayStats[d].total++;
                if (a.status === 'present') dayStats[d].present++;
                else if (a.status === 'absent') dayStats[d].absent++;
            }

            for (let i = 0; i < firstDay; i++) html += '<div class="calendar-day empty"></div>';
            for (let day = 1; day <= daysInMonth; day++) {
                const dayStr = day.toString().padStart(2, '0');
                const dateStr = `${currentYear}-${month.toString().padStart(2, '0')}-${dayStr}`;
                
                const dayInfo = dayStats[dayStr];
                const hasAttendanceRecord = Boolean(dayInfo?.total);
                const status = dayInfo?.present ? 'present' : dayInfo?.absent ? 'absent' : '';
                let dayLabel = window.i18n.t('attendance.status.unrecorded');
                if (status === 'present') dayLabel = window.i18n.t('attendance.status.present');
                else if (status === 'absent') dayLabel = window.i18n.t('attendance.status.absent');
                else if (hasAttendanceRecord) dayLabel = window.i18n.t('attendance.status.recorded');
                let titleText = window.i18n.t('attendance.calendar.dateStatus', { date: window.i18n.formatDate(dateStr), status: dayLabel });
                if (hasAttendanceRecord) {
                    titleText = window.i18n.t('attendance.calendar.dayCounts', { date: window.i18n.formatDate(dateStr), present: window.i18n.formatNumber(dayInfo.present), absent: window.i18n.formatNumber(dayInfo.absent) });
                }
                
                html += `<div class="calendar-day ${status}" onclick="showDayDetails('${dateStr}')" title="${escapeHTML(titleText)}" aria-label="${escapeHTML(titleText)}" style="cursor: pointer;"><span class="day-num">${day}</span><span class="day-status">${hasAttendanceRecord ? dayLabel : 'لا يوجد سجل'}</span></div>`;
            }
            grid.innerHTML = html;
        }

        async function showDayDetails(date, studentName) {
            const expandedContent = document.getElementById('calendarExpandedContent');
            if (!expandedContent) return;

            const studentId = document.getElementById('calendarStudentFilter').value;
            const attendance = await dbOperation('attendance', 'readonly', store => store.getAll()) || [];
            const records = attendance.filter(a => a.date === date
                && String(a.studentId) === String(studentId)
                && (!a.schoolName || a.schoolName === currentUser?.schoolName));

            const present = records.filter(r => r.status === 'present').length;
            const absent = records.filter(r => r.status === 'absent').length;

            expandedContent.innerHTML = `
                <h4>${date}</h4>
                ${records.length ? `<div class="day-stats">
                    <div class="day-stat present">حاضر: ${present}</div>
                    <div class="day-stat absent">غائب: ${absent}</div>
                </div>` : '<p>لا يوجد سجل حضور لهذا اليوم.</p>'}
            `;
            expandedContent.style.display = 'block';
        }

        // Settings
        let settingsLogoData = null;

        function showLogoSource(source) {
            const fileSource = document.getElementById('fileSource');
            const urlSource = document.getElementById('urlSource');
            const fileTabBtn = document.getElementById('fileTabBtn');
            const urlTabBtn = document.getElementById('urlTabBtn');
            
            if (source === 'file') {
                fileSource.style.display = 'block';
                urlSource.style.display = 'none';
                fileTabBtn.classList.add('btn-primary');
                fileTabBtn.classList.remove('btn-secondary');
                urlTabBtn.classList.add('btn-secondary');
                urlTabBtn.classList.remove('btn-primary');
            } else {
                fileSource.style.display = 'none';
                urlSource.style.display = 'block';
                urlTabBtn.classList.add('btn-primary');
                urlTabBtn.classList.remove('btn-secondary');
                fileTabBtn.classList.add('btn-secondary');
                fileTabBtn.classList.remove('btn-primary');
            }
        }

        function handleLogoUrl(url) {
            if (!url) return;
            
            settingsLogoData = url;
            const preview = document.getElementById('urlLogoPreview');
            setImagePreview(preview, url, 'شعار من رابط');
        }

        function handleSettingsLogoUpload(input) {
            const file = input.files[0];
            if (!file) return;
            
            const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
            if (!validTypes.includes(file.type)) {
                showToast('يرجى اختيار صورة PNG أو JPG', 'error');
                return;
            }
            
            if (file.size > 2 * 1024 * 1024) {
                showToast('حجم الصورة يجب أن يكون أقل من 2MB', 'error');
                return;
            }
            
            document.getElementById('logoUrlInput').value = '';
            
            const reader = new FileReader();
            reader.onload = function(e) {
                settingsLogoData = e.target.result;
                const preview = document.getElementById('settingsLogoPreview');
                setImagePreview(preview, settingsLogoData, 'شعار المدرسة');
            };
            reader.readAsDataURL(file);
        }

        async function saveSettingsLogo() {
            if (!settingsLogoData) {
                showToast('اختر صورة أولاً', 'error');
                return;
            }

            let logoData = settingsLogoData;
            
            if (settingsLogoData.startsWith('http')) {
                logoData = settingsLogoData;
            } else {
                logoData = await resizeImage(settingsLogoData, 150, 150);
            }
            
            const school = await dbOperation('schools', 'readonly', store => store.get(currentUser.schoolName));
            
            if (school) {
                school.logo = logoData;
                await dbOperation('schools', 'readwrite', store => store.put(school));
                
                const logoImg = document.getElementById('schoolLogoImg');
                logoImg.src = logoData;
                logoImg.style.display = 'block';
                
                showToast('تم حفظ الشعار');
                settingsLogoData = null;
            }
        }

        function openResetAttendanceModal() {
            document.getElementById('resetConfirmText').value = '';
            openModal('resetAttendanceModal');
        }

        async function confirmResetAttendance() {
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية إعادة تعيين الغياب' })) return;
            if (!currentUser?.schoolName) {
                showToast('بيانات المستخدم غير مكتملة', 'error');
                return;
            }
            const confirmText = document.getElementById('resetConfirmText').value.trim();
            
            if (confirmText !== 'تأكيد') {
                showToast('اكتب "تأكيد" للمتابعة', 'error');
                return;
            }

            const user = { ...currentUser };
            document.getElementById('loadingOverlay').classList.add('active');
            try {
                const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
                const schoolStudents = students.filter(s => s.schoolName === user.schoolName);
                const studentIds = schoolStudents.map(s => s.studentId);

                const attendance = await dbOperation('attendance', 'readonly', store => store.getAll()) || [];
                const schoolAttendance = attendance.filter(a => a.schoolName === user.schoolName || (!a.schoolName && studentIds.includes(a.studentId)));

                for (const record of schoolAttendance) {
                    await dbOperation('attendance', 'readwrite', store => store.delete(record.recordId));
                }

                for (const student of schoolStudents) {
                    student.absenceCount = 0;
                    await dbOperation('students', 'readwrite', store => store.put(student));
                }

                closeModal('resetAttendanceModal');
                showToast('✅ تم إعادة تعيين الغياب بنجاح');
                await addAuditLog('RESET_ATTENDANCE', user.schoolName, { studentCount: schoolStudents.length }, user);
                renderStudents();
                renderClasses();
            } catch (error) {
                console.error(error);
                showToast('تعذر إعادة تعيين الغياب', 'error');
            } finally {
                document.getElementById('loadingOverlay').classList.remove('active');
            }
        }

        function makeTerm(schoolName) {
            const startedAt = new Date().toISOString();
            const termId = crypto.randomUUID ? crypto.randomUUID() : `term-${Date.now()}-${Math.random().toString(36).slice(2)}`;
            return { termId, termName: `term-${startedAt.slice(0, 10)}`, schoolName, startedAt, status: 'active' };
        }

        function displayTermName(termName, fallback = '') {
            const raw = String(termName || '');
            const stable = raw.match(/^term-(\d{4}-\d{2}-\d{2})$/i);
            const generated = raw.match(/^Term\s+(\d{4}-\d{2}-\d{2})/i);
            const date = stable?.[1] || generated?.[1];
            if (date) return window.i18n.t('term.name', { date: window.i18n.formatDate(date) });
            return raw || fallback || window.i18n.t('term.previous');
        }

        async function getCurrentTerm(schoolName) {
            const school = await dbOperation('schools', 'readonly', store => store.get(schoolName));
            if (!school) throw new Error('المدرسة غير موجودة');
            if (!school.currentTerm?.termId) {
                school.currentTerm = makeTerm(schoolName);
                await dbOperation('schools', 'readwrite', store => store.put(school));
            }
            return { school, term: school.currentTerm };
        }

        async function showArchivedTerm(selectedId) {
            const archivedTerms = await dbOperation('archivedTerms', 'readonly', store => store.getAll()) || [];
            const schoolArchived = archivedTerms.filter(t => t.schoolName === currentUser.schoolName);
            
            const content = document.getElementById('archivedTermContent');
            
            if (!schoolArchived.length) {
                content.innerHTML = '<div class="empty-state"><div class="icon">📦</div><p>لا يوجد ترم محفوظ</p></div>';
                openModal('archivedTermModal');
                return;
            }

            const orderedTerms = [...schoolArchived].sort((a, b) => new Date(b.archivedAt) - new Date(a.archivedAt));
            const term = orderedTerms.find(item => String(item.id) === String(selectedId)) || orderedTerms[0];
            const studentAbsenceCounts = {};
            
            for (const record of term.attendanceData || []) {
                if (record.status === 'absent') {
                    studentAbsenceCounts[record.studentId] = (studentAbsenceCounts[record.studentId] || 0) + 1;
                }
            }

            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            const schoolStudents = students.filter(s => s.schoolName === currentUser.schoolName);

            content.innerHTML = `
                <div style="margin-bottom: 12px;">
                    <label for="archivedTermSelector">الترم المحفوظ</label>
                    <select id="archivedTermSelector" onchange="showArchivedTerm(this.value)" style="width:100%;margin-top:6px;">
                        ${orderedTerms.map(item => `<option value="${Number(item.id)}" ${item.id === term.id ? 'selected' : ''}>${escapeHTML(displayTermName(item.termName))}</option>`).join('')}
                    </select>
                </div>
                <div style="margin-bottom: 20px;">
                    <h4 style="color: var(--primary-light);">${escapeHTML(displayTermName(term.termName))}</h4>
                    <p style="color: var(--light-muted); font-size: 0.9rem;">${escapeHTML(window.i18n.t('common.archivedAt', { date: window.i18n.formatDate(term.archivedAt) }))}</p>
                </div>
                <div style="max-height: 300px; overflow-y: auto;">
                    ${(term.studentsData || schoolStudents).map(s => `
                        <div class="student-row">
                            <span class="name">${escapeHTML(s.name)}</span>
                            <span class="absence-badge ${studentAbsenceCounts[s.studentId] > 10 ? 'danger' : studentAbsenceCounts[s.studentId] > 5 ? 'warning' : 'normal'}">${studentAbsenceCounts[s.studentId] || 0} غياب</span>
                        </div>
                    `).join('')}
                </div>
            `;
            openModal('archivedTermModal');
        }

        async function createNewIncident() {
            if (!requireSchoolRole('system_manager', 'administrator', 'teacher', { message: 'لا تملك صلاحية إنشاء المشاكل' })) return;
            const title = document.getElementById('incidentTitle').value.trim();
            const className = document.getElementById('incidentClass').value;
            const studentId = Number(document.getElementById('incidentStudent').value) || null;
            const type = document.getElementById('incidentType').value;
            const description = document.getElementById('incidentDescription').value.trim();

            if (!title) { showToast('أدخل عنوان المشكلة', 'error'); return; }
            if (currentUser?.accountType === 'teacher' && !className) {
                showToast('اختر أحد فصولك لتسجيل المشكلة', 'error');
                return;
            }
            if (className) {
                await refreshSchoolClasses();
                if (!classById(className)) {
                    showToast('الفصل لا يتبع المدرسة الحالية', 'error');
                    return;
                }
                if (currentUser?.accountType === 'teacher' && !(await teacherCanAccessClass(className))) {
                    showToast('هذا الفصل خارج فصولك', 'error');
                    return;
                }
            }
            let student = null;
            if (studentId) {
                const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
                student = students.find(item => Number(item.studentId) === studentId && item.schoolName === currentUser.schoolName);
                if (!student || (currentUser?.accountType === 'teacher' && !(await isStudentInTeacherScope(student)))) {
                    showToast('هذا الطالب خارج نطاقك', 'error');
                    return;
                }
                if (className && recordClassId(student) !== className) {
                    showToast('الطالب لا يتبع الفصل المختار', 'error');
                    return;
                }
            }

            const incident = {
                schoolName: currentUser.schoolName,
                title,
                classId: className || null,
                className: className ? (classById(className)?.className || null) : null,
                studentId: student?.studentId || null,
                studentName: student?.name || null,
                type,
                description,
                status: 'open',
                createdBy: { accountId: currentUser.accountId, username: currentUser.username, schoolName: currentUser.schoolName },
                createdAt: new Date().toISOString(),
                comments: []
            };
            const id = await dbOperation('incidents', 'readwrite', store => store.add(incident));
            await addAuditLog('CREATE_INCIDENT', title, { className, type, incidentId: id });
            closeModal('addIncidentModal');
            showToast('تم إنشاء المشكلة');
            renderIncidents();
        }

        // Incidents
        let currentIncidentFilter = 'all';

        async function filterIncidents(filter, btn) {
            currentIncidentFilter = filter;
            document.querySelectorAll('.incident-tab').forEach(t => t.classList.remove('active'));
            btn.classList.add('active');
            renderIncidents();
        }

        async function openAddIncidentModal() {
            document.getElementById('incidentTitle').value = '';
            document.getElementById('incidentDescription').value = '';
            let schoolClasses = (await refreshSchoolClasses()).sort(classSort);
            if (currentUser?.accountType === 'teacher') schoolClasses = await getTeacherClasses();
            const defaultOption = currentUser?.accountType === 'teacher' ? '<option value="">اختر الفصل</option>' : '<option value="">عام</option>';
            document.getElementById('incidentClass').innerHTML = defaultOption + classOptionsHtml(schoolClasses).replace('<option value="">اختر الفصل</option>', '');
            let students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            students = students.filter(student => student.schoolName === currentUser?.schoolName);
            if (currentUser?.accountType === 'teacher') students = await getTeacherStudents();
            document.getElementById('incidentStudent').innerHTML = '<option value="">لا يوجد طالب محدد</option>' + students
                .map(student => `<option value="${student.studentId}">${escapeHTML(student.name)} — ${escapeHTML(student.className || '')}</option>`).join('');
            openModal('addIncidentModal');
        }

        async function renderIncidents() {
            const grid = document.getElementById('incidentsGrid');
            const parentRequests = document.getElementById('parentRequestsContent');
            showLoadingState('incidentsGrid');
            await refreshSchoolClasses();

            const incidents = await dbOperation('incidents', 'readonly', store => store.getAll()) || [];
            let schoolIncidents = incidents.filter(i => i.schoolName === currentUser?.schoolName);
            if (currentUser?.accountType === 'teacher') {
                const classIds = await getTeacherClassIds();
                schoolIncidents = schoolIncidents.filter(incident => classIds.includes(incident.classId));
            } else if (currentUser?.accountType === 'parent') {
                const child = await getSelectedChildRecord();
                document.querySelector('#incidentsPage .page-header h2').textContent = 'المشاكل والطلبات';
                const allowedChildren = await getParentChildren();
                const allowedIds = new Set(allowedChildren.map(item => Number(item.studentId)));
                const visible = schoolIncidents.filter(incident => allowedIds.has(Number(incident.studentId))
                    && (incident.createdBy?.accountId === currentUser.accountId || (!incident.parentRequest && incident.parentVisible === true)))
                    .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
                if (parentRequests) {
                    parentRequests.style.display = 'block';
                    parentRequests.innerHTML = `<div class="page-card parent-request-form">
                        <h3>إرسال شكوى أو طلب</h3>
                        <div class="form-grid-2">
                            <div class="form-group"><label for="parentRequestChild">الابن المعني</label><select id="parentRequestChild">${allowedChildren.map(item => `<option value="${item.studentId}" ${Number(item.studentId) === Number(child?.studentId) ? 'selected' : ''}>${escapeHTML(item.name)}</option>`).join('')}</select></div>
                            <div class="form-group"><label for="parentRequestType">نوع الطلب</label><select id="parentRequestType"><option value="complaint">شكوى / بلاغ</option><option value="meeting">طلب مقابلة</option><option value="inquiry">استفسار</option><option value="other">طلب آخر</option></select></div>
                        </div>
                        <div class="form-group"><label for="parentRequestDetails">التفاصيل</label><textarea id="parentRequestDetails" rows="4" maxlength="3000" placeholder="اكتب تفاصيل الطلب"></textarea></div>
                        <p class="form-hint">إرفاق الملفات غير متاح في هذه النسخة. سيظهر الطلب ورقمه المرجعي هنا بعد الإرسال.</p>
                        <button type="button" class="btn btn-primary" onclick="submitParentRequest()">إرسال الطلب</button>
                    </div>
                    <section class="page-card"><h3>طلباتي وتحديثاتها</h3>${visible.length ? visible.map(incident => {
                        const state = { open: 'جديد', in_progress: 'قيد المراجعة', closed: 'تم الحل' }[incident.status] || 'قيد المراجعة';
                        const replies = (incident.comments || []).filter(comment => comment.parentVisible === true);
                        return `<article class="incident-card"><div class="incident-card-header"><div><div class="incident-card-title">${escapeHTML(incident.title || 'طلب')}</div><div class="incident-card-meta">${escapeHTML(String(incident.createdAt || '').slice(0, 10))} · ${escapeHTML(incident.reference || `#${incident.id}`)}</div></div><span class="incident-card-status ${escapeHTML(incident.status || 'open')}">${state}</span></div><div class="incident-card-body"><p>${escapeHTML(incident.description || '—')}</p><p class="form-hint">آخر تحديث: ${escapeHTML(String(incident.updatedAt || incident.createdAt || '').replace('T', ' ').slice(0, 16) || '—')}</p>${incident.parentAction ? `<p>${escapeHTML(incident.parentAction)}</p>` : ''}${replies.map(comment => `<div class="incident-comment"><div class="incident-comment-meta"><strong>${escapeHTML(comment.author || 'إدارة المدرسة')}</strong><time>${escapeHTML(String(comment.createdAt || '').slice(0, 10))}</time></div><p>${escapeHTML(comment.text || '')}</p></div>`).join('')}</div></article>`;
                    }).join('') : '<p>لا توجد طلبات مرسلة بعد.</p>'}</section>`;
                }
                grid.innerHTML = visible.length ? visible.filter(incident => !incident.parentRequest).map(incident => `<div class="incident-card"><div class="incident-card-header"><div><div class="incident-card-title">${escapeHTML(incident.title || 'مشكلة مسجلة')}</div><div class="incident-card-meta">${escapeHTML(String(incident.createdAt || '').slice(0,10))}</div></div><span class="incident-card-status ${escapeHTML(incident.status || 'open')}">${incident.status === 'closed' ? 'مغلقة' : incident.status === 'in_progress' ? 'قيد المتابعة' : 'جديدة'}</span></div><div class="incident-card-body"><div class="incident-card-description">${escapeHTML(incident.parentDescription || incident.description || 'لا يوجد وصف متاح')}</div><p style="margin-top:10px;color:var(--light-muted);">${escapeHTML(incident.parentAction || incident.lastUpdate || '')}</p></div></div>`).join('') : '';
                return;
            }

            let filtered = schoolIncidents;
            if (currentIncidentFilter !== 'all') {
                if (currentIncidentFilter === 'open') {
                    filtered = schoolIncidents.filter(i => i.status === 'open');
                } else if (currentIncidentFilter === 'in_progress') {
                    filtered = schoolIncidents.filter(i => i.status === 'in_progress');
                } else if (currentIncidentFilter === 'closed') {
                    filtered = schoolIncidents.filter(i => i.status === 'closed');
                }

            }

            if (!filtered.length) {
                showEmptyState('incidentsGrid', 'لا توجد مشكلات مسجلة حالياً.');
                return;
            }

            const incidentCards = [];
            for (const i of filtered) {
                const comments = i.comments || [];
                const commentItems = comments.map(c => `
                    <div class="incident-comment">
                        <div class="incident-comment-meta">
                            <span>${escapeHTML(c.author || 'المدير')}</span>
                            <span>${window.i18n.formatDate(c.createdAt)}</span>
                        </div>
                        <div>${escapeHTML(c.text || '')}</div>
                    </div>
                `).join('');

                incidentCards.push(`
                    <div class="incident-card">
                        <div class="incident-card-header">
                            <div>
                                <div class="incident-card-title">${escapeHTML(i.title)}</div>
                                <div class="incident-card-meta">${escapeHTML(i.classId ? (classById(i.classId) ? classLabel(classById(i.classId)) : (i.className || '')) : 'عام')} - ${window.i18n.formatDate(i.createdAt)}</div>
                            </div>
                            <span class="incident-card-status ${i.status}">${i.status === 'open' ? 'جديدة' : i.status === 'in_progress' ? 'قيد المتابعة' : 'مغلقة'}</span>
                        </div>
                        <div class="incident-card-body">
                            <div class="incident-card-description">${escapeHTML(i.description || 'لا يوجد وصف')}</div>
                        </div>
                        <div class="incident-card-comments">
                            ${commentItems}
                            <div class="comment-input-group">
                                <input type="text" id="comment-${i.id}" placeholder="إضافة تعليق...">
                                <button class="btn btn-primary btn-small" onclick="addIncidentComment(${i.id})">إرسال</button>
                            </div>
                        </div>
                        <div class="incident-actions">
                            ${i.status !== 'closed' ? `<button class="btn btn-secondary btn-small" onclick="assignIncident(${i.id})">تعيين</button>` : ''}
                            ${i.status !== 'closed' ? `<button class="btn btn-success btn-small" onclick="closeIncident(${i.id})">إغلاق</button>` : ''}
                            <button class="btn btn-secondary btn-small" onclick="printIncident(${i.id})">🖨️ طباعة</button>
                        </div>
                    </div>
                `);
            }

            grid.innerHTML = incidentCards.join('');
        }

        async function submitParentRequest() {
            if (currentUser?.accountType !== 'parent') { showToast('هذه الوظيفة متاحة لولي الأمر فقط', 'error'); return; }
            const children = await getParentChildren();
            const studentId = Number(document.getElementById('parentRequestChild')?.value);
            const student = children.find(item => Number(item.studentId) === studentId);
            const type = document.getElementById('parentRequestType')?.value || 'other';
            const description = document.getElementById('parentRequestDetails')?.value.trim() || '';
            if (!student || !description) { showToast('اختر الابن واكتب تفاصيل الطلب', 'error'); return; }
            const typeLabels = { complaint: 'شكوى / بلاغ', meeting: 'طلب مقابلة', inquiry: 'استفسار', other: 'طلب آخر' };
            const now = new Date().toISOString();
            const reference = `REQ-${now.replace(/\D/g, '').slice(0, 14)}-${studentId}`;
            const incident = {
                schoolName: currentUser.schoolName,
                classId: recordClassId(student),
                className: student.className || null,
                studentId,
                studentName: student.name,
                title: `${typeLabels[type] || typeLabels.other} — ${student.name}`,
                type: 'parent_request',
                requestType: type,
                parentRequest: true,
                parentVisible: true,
                description,
                status: 'open',
                reference,
                createdBy: { accountId: currentUser.accountId, username: currentUser.username, schoolName: currentUser.schoolName },
                createdAt: now,
                updatedAt: now,
                comments: []
            };
            const savedId = await dbOperation('incidents', 'readwrite', store => store.add(incident));
            if (savedId === null || savedId === undefined) { showToast('تعذر حفظ الطلب. حاول مرة أخرى.', 'error'); return; }
            document.getElementById('parentRequestDetails').value = '';
            showToast(`تم إرسال الطلب. الرقم المرجعي: ${reference}`);
            await renderIncidents();
        }

        async function addIncidentComment(incidentId) {
            if (!requireSchoolRole('system_manager', 'administrator', 'teacher', { message: 'يرجى تسجيل الدخول' })) return;
            const input = document.getElementById(`comment-${incidentId}`);
            const text = input.value.trim();
            if (!text) { showToast('اكتب تعليقاً', 'error'); return; }

            const incidents = await dbOperation('incidents', 'readonly', store => store.getAll()) || [];
            const incident = incidents.find(i => i.id === incidentId);
            if (!incident || incident.schoolName !== currentUser?.schoolName) {
                showToast('المشكلة غير موجودة أو تتبع مدرسة أخرى', 'error');
                return;
            }
            if (currentUser?.accountType === 'teacher' && !(await teacherCanAccessClass(incident.classId))) {
                showToast('هذه المشكلة خارج فصولك', 'error');
                return;
            }

            if (!incident.comments) incident.comments = [];
            incident.comments.push({
                text,
                author: currentUser.name || currentUser.username,
                authorAccountId: currentUser.accountId,
                schoolName: currentUser.schoolName,
                parentVisible: incident.parentRequest === true,
                createdAt: new Date().toISOString()
            });

            incident.updatedAt = new Date().toISOString();
            await dbOperation('incidents', 'readwrite', store => store.put(incident));
            if (incident.parentRequest) await notifyParentRequestUpdate(incident, 'أضافت إدارة المدرسة ردًا على طلبك.');
            await addAuditLog('ADD_INCIDENT_COMMENT', incident.title, { incidentId, className: incident.className });
            showToast('تم إضافة التعليق');
            renderIncidents();
        }

        function printIncident(incidentId) {
            const card = document.querySelector(`.incident-card`);
            if (card) {
                window.print();
            }
        }
        
        async function createIncident(title, classId, type) {
            if (!requireSchoolRole('system_manager', 'administrator', 'teacher')) return null;
            await refreshSchoolClasses();
            if (classId && !classById(classId)) return null;
            if (currentUser?.accountType === 'teacher' && (!classId || !(await teacherCanAccessClass(classId)))) return null;
            await dbOperation('incidents', 'readwrite', store => store.add({
                schoolName: currentUser.schoolName,
                title,
                classId: classId || null,
                className: classId ? (classById(classId)?.className || null) : null,
                type,
                createdBy: { accountId: currentUser.accountId, username: currentUser.username, schoolName: currentUser.schoolName },
                status: 'open',
                assignedTo: null,
                createdAt: new Date().toISOString()
            }));
            
            await addAuditLog('CREATE_INCIDENT', title, { classId, type });
            renderIncidents();
        }
        
        async function assignIncident(incidentId) {
            if (!requireSchoolRole('system_manager', 'administrator', { message: 'لا تملك صلاحية تعيين المشاكل' })) return;
            const incidents = await dbOperation('incidents', 'readonly', store => store.getAll()) || [];
            const incident = incidents.find(i => i.id === incidentId);
            if (!incident || incident.schoolName !== currentUser?.schoolName) {
                showToast('المشكلة غير موجودة أو تتبع مدرسة أخرى', 'error');
                return;
            }
            incident.status = 'in_progress';
            incident.assignedTo = currentUser.username || currentUser.accountId;
            incident.updatedAt = new Date().toISOString();
            if (incident.parentRequest) incident.parentAction = 'تم استلام الطلب وهو قيد المراجعة.';
            await dbOperation('incidents', 'readwrite', store => store.put(incident));
            if (incident.parentRequest) await notifyParentRequestUpdate(incident, 'تم استلام طلبك وهو قيد المراجعة.');
            await addAuditLog('ASSIGN_INCIDENT', incident.title, { incidentId, className: incident.className });
            showToast('تم تعيين المشكلة');
            renderIncidents();
        }
        
        async function closeIncident(incidentId) {
            if (!requireSchoolRole('system_manager', 'administrator', { message: 'لا تملك صلاحية إغلاق المشاكل' })) return;
            const incidents = await dbOperation('incidents', 'readonly', store => store.getAll()) || [];
            const incident = incidents.find(i => i.id === incidentId);
            if (!incident || incident.schoolName !== currentUser?.schoolName) {
                showToast('المشكلة غير موجودة أو تتبع مدرسة أخرى', 'error');
                return;
            }
            incident.status = 'closed';
            incident.updatedAt = new Date().toISOString();
            if (incident.parentRequest) incident.parentAction = 'تم حل الطلب وإغلاقه.';
            await dbOperation('incidents', 'readwrite', store => store.put(incident));
            if (incident.parentRequest) await notifyParentRequestUpdate(incident, 'تم حل طلبك وإغلاقه.');
            await addAuditLog('CLOSE_INCIDENT', incident.title, { incidentId, className: incident.className });
            showToast('تم إغلاق المشكلة');
            renderIncidents();
        }

        async function notifyParentRequestUpdate(incident, message) {
            const savedId = await dbOperation('notifications', 'readwrite', store => store.add({
                schoolName: incident.schoolName,
                studentId: Number(incident.studentId),
                type: 'incident',
                notificationCategory: 'message',
                parentVisible: true,
                message: `${message} ${incident.reference || ''}`.trim(),
                read: false,
                readBy: [],
                timestamp: new Date().toISOString()
            }));
            if (savedId === null || savedId === undefined) console.error('Unable to save parent request notification', { incidentId: incident.id });
        }
        
        // Rules Engine
        async function checkRules(classId, absenceRate, totalStudents) {
            const rules = await dbOperation('rules', 'readonly', store => store.getAll()) || [];
            const schoolRules = rules.filter(r => r.schoolName === currentUser?.schoolName);
            
            if (absenceRate > 20) {
                const incidents = await dbOperation('incidents', 'readonly', store => store.getAll()) || [];
                const existingIncident = incidents.find(i =>
                    i.schoolName === currentUser.schoolName &&
                    i.classId === classId &&
                    i.type === 'high_absence' &&
                    (i.status === 'open' || i.status === 'in_progress')
                );
                
                if (!existingIncident) {
                    const cls = classById(classId);
                    await createIncident(`نسبة غياب عالية - ${cls ? classLabel(cls) : ''}`, classId, 'high_absence');
                    showToast('⚠️ تم إنشاء مشكلة تلقائياً: نسبة غياب عالية', 'warning');
                }
            }

            if (absenceRate > 30) {
                const cls = classById(classId);
                await createIncident(`نسبة غياب خطيرة - ${cls ? classLabel(cls) : ''}`, classId, 'critical_absence');
            }
        }
        
        // Audit Logs
        async function addAuditLog(action, entity, details = {}, userSnapshot) {
            const user = userSnapshot || currentUser;
            if (!user?.schoolName) return;
            await dbOperation('auditLogs', 'readwrite', store => store.add({
                schoolName: user.schoolName,
                userId: user.accountId || user.username || user.accountType,
                accountId: user.accountId,
                username: user.username,
                accountType: user.accountType,
                userName: user.name || user.username || user.schoolName,
                action,
                entity,
                details,
                timestamp: new Date().toISOString()
            }));
        }
        
        async function getAuditLogs(startDate, endDate) {
            const logs = await dbOperation('auditLogs', 'readonly', store => store.getAll()) || [];
            return logs.filter(l => {
                if (l.schoolName !== currentUser?.schoolName) return false;
                if (!startDate && !endDate) {
                    const today = new Date().toISOString().split('T')[0];
                    return l.timestamp.startsWith(today);
                }
                const date = l.timestamp.split('T')[0];
                if (startDate && date < startDate) return false;
                if (endDate && date > endDate) return false;
                return true;
            });
        }
        
        // Reports
        let currentReportData = [];
        let currentReportType = '';
        let reportCancelToken = 0;

        function csvEscape(value) {
            const text = value === null || value === undefined ? '' : String(value);
            return `"${text.replace(/"/g, '""')}"`;
        }

        function configureParentReportsPage() {
            if (currentUser?.accountType !== 'parent') return;
            const page = document.getElementById('reportsPage');
            const cards = page?.querySelectorAll('.menu-card') || [];
            const parentReports = [
                ['attendance', '📊', 'تقرير الحضور والغياب', 'سجل الابن المحدد ونسبة الحضور'],
                ['grades', '📝', 'تقرير الدرجات والتقييمات', 'الدرجات المنشورة للابن المحدد'],
                ['exams', '📋', 'تقرير النتائج المنشورة', 'الامتحانات والنتائج المتاحة'],
                ['achievements', '🏆', 'تقرير الإنجازات', 'إنجازات الابن المحدد']
            ];
            cards.forEach((card, index) => {
                const [type, icon, title, description] = parentReports[index] || parentReports[0];
                card.setAttribute('onclick', `showParentReport('${type}')`);
                card.innerHTML = `<div class="icon">${icon}</div><h3>${title}</h3><p>${description}</p>`;
            });
            page.querySelectorAll('.page-header button').forEach(button => {
                if (button.textContent.includes('تصدير البيانات')) button.style.display = 'none';
            });
        }

        function restoreDefaultReportsPage() {
            const page = document.getElementById('reportsPage');
            const cards = page?.querySelectorAll('.menu-card') || [];
            const defaultReports = [
                ['absence', '📊', 'تقرير الغياب', 'نسبة الغياب لكل فصل'],
                ['classes', '📚', 'تقرير الفصول', 'إحصائيات الفصول'],
                ['students', '👥', 'تقرير الطلاب', 'أكثر الطلاب غياباً'],
                ['audit', '📋', 'سجل العمليات', 'سجل العمليات اليوم']
            ];
            cards.forEach((card, index) => {
                const [type, icon, title, description] = defaultReports[index] || defaultReports[0];
                card.setAttribute('onclick', `showReport('${type}')`);
                card.innerHTML = `<div class="icon">${icon}</div><h3>${title}</h3><p>${description}</p>`;
            });
            page?.querySelectorAll('.page-header button').forEach(button => button.style.display = '');
        }

        async function showParentReport(type) {
            const child = await getSelectedChildRecord();
            if (!child) { showToast('اختر ابناً مرتبطاً بالحساب أولاً', 'error'); return; }
            const allowed = await getParentStudentIds();
            if (!allowed.has(Number(child.studentId))) { showToast('لا تملك صلاحية هذا الطالب', 'error'); return; }
            const reportContent = document.getElementById('reportContent');
            const reportTitle = document.getElementById('reportTitle');
            const reportData = document.getElementById('reportData');
            reportContent.style.display = 'block';
            destroyReportChart();
            const sid = Number(child.studentId);
            const meta = `<p style="color:var(--light-muted);margin-bottom:14px;">${escapeHTML(window.i18n.t('report.studentCreatedAt', { name: child.name, date: window.i18n.formatDate(new Date()) }))}</p>`;
            if (type === 'attendance') {
                const records = (await dbOperation('attendance', 'readonly', store => store.getAll()) || [])
                    .filter(x => x.schoolName === currentUser.schoolName && Number(x.studentId) === sid);
                const present = records.filter(x => x.status === 'present').length;
                const absent = records.filter(x => x.status === 'absent').length;
                const late = records.filter(x => x.status === 'late').length;
                const rate = records.length ? Math.round(present * 100 / records.length) : null;
                currentReportType = 'parent_attendance';
                currentReportData = records.map(x => ({ date: x.date || '', status: x.status || '', note: x.reason || x.note || '' }));
                reportTitle.textContent = 'تقرير الحضور والغياب';
                renderChart([present, absent, late], ['حضور', 'غياب', 'تأخير'], 'parent_attendance');
                reportData.innerHTML = `${meta}<p>الحضور: ${present} · الغياب: ${absent} · التأخير: ${late} · نسبة الحضور: ${rate === null ? 'لا توجد بيانات' : rate + '%'}</p>`;
            } else if (type === 'grades') {
                const records = (await dbOperation('grades', 'readonly', store => store.getAll()) || [])
                    .filter(x => x.schoolName === currentUser.schoolName && Number(x.studentId) === sid && x.status !== 'draft');
                currentReportType = 'parent_grades';
                currentReportData = records.map(x => ({ subject: x.subject || '', type: x.assessmentType || x.type || 'تقييم', date: x.date || '', grade: x.grade ?? '—', maxGrade: x.maxGrade ?? '' }));
                reportTitle.textContent = 'تقرير الدرجات والتقييمات';
                reportData.innerHTML = `${meta}${currentReportData.length ? currentReportData.map(x => `<div class="student-row"><span class="name">${escapeHTML(x.subject)} · ${escapeHTML(x.type)}</span><span>${escapeHTML(String(x.grade))} / ${escapeHTML(x.maxGrade === '' ? '—' : String(x.maxGrade))}</span><span>${escapeHTML(x.date || '—')}</span></div>`).join('') : '<p>لا توجد درجات منشورة في الفترة الحالية.</p>'}`;
            } else if (type === 'exams') {
                const classId = recordClassId(child);
                const records = (await dbOperation('exams', 'readonly', store => store.getAll()) || [])
                    .filter(x => x.schoolName === currentUser.schoolName && inClass(x, classId) && x.status !== 'draft');
                currentReportType = 'parent_exams';
                currentReportData = records.map(x => ({ subject: x.subject || 'امتحان', date: x.date || '', status: x.status || 'published' }));
                reportTitle.textContent = 'تقرير الامتحانات والنتائج المنشورة';
                reportData.innerHTML = `${meta}${currentReportData.length ? currentReportData.map(x => `<div class="student-row"><span class="name">${escapeHTML(x.subject)}</span><span>${escapeHTML(x.date || '—')}</span><span>${x.status === 'approved' ? 'معتمدة' : 'منشورة'}</span></div>`).join('') : '<p>لا توجد امتحانات أو نتائج منشورة.</p>'}`;
            } else {
                const records = (await dbOperation('achievements', 'readonly', store => store.getAll()) || [])
                    .filter(x => x.schoolName === currentUser.schoolName && Number(x.studentId) === sid);
                currentReportType = 'parent_achievements';
                currentReportData = records.map(x => ({ title: x.title || 'إنجاز', date: x.date || '', description: x.description || '' }));
                reportTitle.textContent = 'تقرير الإنجازات';
                reportData.innerHTML = `${meta}${currentReportData.length ? currentReportData.map(x => `<div class="student-row"><span class="name">${escapeHTML(x.title)}</span><span>${escapeHTML(x.date || '—')}</span></div>`).join('') : '<p>لا توجد إنجازات مسجلة حتى الآن.</p>'}`;
            }
        }

        async function exportToCSV() {
            if (!currentReportData.length) {
                showToast('لا توجد بيانات للتصدير', 'error');
                return;
            }

            await addAuditLog('EXPORT_CSV', currentReportType, { rowCount: currentReportData.length });

            let rows = [];
            if (currentReportType === 'absence') {
                rows = [['الفصل', 'عدد الطلاب', 'نسبة الغياب %'], ...currentReportData.map(row => [row.name, row.studentCount, row.rate])];
            } else if (currentReportType === 'classes') {
                rows = [['الفصل', 'عدد الطلاب', 'الحد الأقصى', 'نسبة الإشغال %'], ...currentReportData.map(row => [row.name, row.count, row.max, row.rate])];
            } else if (currentReportType === 'students') {
                rows = [['الاسم', 'الفصل', 'عدد الغياب'], ...currentReportData.map(row => [row.name, row.className, row.absenceCount])];
            } else if (currentReportType === 'audit') {
                rows = [['العملية', 'العنصر', 'التاريخ'], ...currentReportData.map(row => [row.action, row.entity, row.timestamp])];
            } else if (currentReportType === 'parent_attendance') {
                rows = [['التاريخ', 'الحالة', 'الملاحظة'], ...currentReportData.map(row => [row.date, row.status, row.note])];
            } else if (currentReportType === 'parent_grades') {
                rows = [['المادة', 'نوع التقييم', 'التاريخ', 'الدرجة', 'الدرجة النهائية'], ...currentReportData.map(row => [row.subject, row.type, row.date, row.grade, row.maxGrade])];
            } else if (currentReportType === 'parent_exams') {
                rows = [['المادة / الامتحان', 'التاريخ', 'الحالة'], ...currentReportData.map(row => [row.subject, row.date, row.status])];
            } else if (currentReportType === 'parent_achievements') {
                rows = [['الإنجاز', 'التاريخ', 'الوصف'], ...currentReportData.map(row => [row.title, row.date, row.description])];
            }

            if (!rows.length) {
                showToast('لا توجد بيانات لهذا التقرير', 'error');
                return;
            }
            rows = rows.map((row, index) => index === 0 ? row.map(localizedExportHeader) : row);
            const csvContent = '\uFEFF' + rows.map(row => row.map(csvEscape).join(',')).join('\r\n');
            const encodedUri = `data:text/csv;charset=utf-8,${encodeURIComponent(csvContent)}`;
            const link = document.createElement('a');
            link.setAttribute('href', encodedUri);
            link.setAttribute('download', `تقرير_${currentReportType}_${new Date().toISOString().split('T')[0]}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }

        let chartInstance = null;

        function destroyReportChart() {
            if (chartInstance) {
                chartInstance.destroy();
                chartInstance = null;
            }
            const canvas = document.getElementById('reportChart');
            if (canvas) canvas.style.display = 'none';
        }

        function renderChart(data, labels, type) {
            const canvas = document.getElementById('reportChart');
            destroyReportChart();
            if (!canvas || typeof Chart !== 'function') return;

            const values = (Array.isArray(data) ? data : []).map(item => {
                if (typeof item === 'number') return Number.isFinite(item) ? item : 0;
                return Number(item?.rate ?? item?.count ?? item?.absenceCount ?? 0) || 0;
            });
            const chartLabels = (Array.isArray(labels) ? labels : []).slice(0, values.length);
            if (!values.length || !chartLabels.length) {
                canvas.style.display = 'none';
                return;
            }
            canvas.style.display = 'block';
            const chartValues = values.slice(0, chartLabels.length);
            const ctx = canvas.getContext('2d');

            const colors = type === 'absence' ?
                chartValues.map(value => value > 20 ? 'rgba(239, 68, 68, 0.7)' : value > 10 ? 'rgba(245, 158, 11, 0.7)' : 'rgba(16, 185, 129, 0.7)') :
                chartValues.map(() => 'rgba(99, 102, 241, 0.7)');

            chartInstance = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: chartLabels,
                    datasets: [{
                        label: type === 'absence' ? 'نسبة الغياب %' : type === 'classes' ? 'نسبة الإشغال %' : 'عدد الغياب',
                        data: chartValues,
                        backgroundColor: colors,
                        borderColor: colors.map(c => c.replace('0.7', '1')),
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: { color: 'rgba(255,255,255,0.1)' },
                            ticks: { color: '#94a3b8' }
                        },
                        x: {
                            grid: { color: 'rgba(255,255,255,0.1)' },
                            ticks: { color: '#94a3b8' }
                        }
                    },
                    plugins: {
                        legend: { labels: { color: '#f8fafc' } }
                    }
                }
            });
        }

        async function showReport(type) {
            if (currentUser?.accountType === 'parent') {
                const parentType = { absence: 'attendance', classes: 'grades', students: 'exams', audit: 'achievements' }[type] || type;
                return showParentReport(parentType);
            }
            const token = ++reportCancelToken;
            const reportContent = document.getElementById('reportContent');
            const reportTitle = document.getElementById('reportTitle');
            const reportData = document.getElementById('reportData');

            currentReportType = type;
            destroyReportChart();
            reportContent.style.display = 'block';

            if (type === 'absence') {
                reportTitle.textContent = 'تقرير الغياب';
                const schoolClasses = await refreshSchoolClasses();
                if (token !== reportCancelToken) return;
                const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
                const schoolStudents = students.filter(s => s.schoolName === currentUser?.schoolName);
                if (token !== reportCancelToken) return;
                const attendance = await dbOperation('attendance', 'readonly', store => store.getAll()) || [];
                if (token !== reportCancelToken) return;
                const schoolStudentIds = new Set(schoolStudents.map(student => student.studentId));
                const attendanceByStudentDate = new Map();
                for (const record of attendance) {
                    if (schoolStudentIds.has(record.studentId) && (!record.schoolName || record.schoolName === currentUser?.schoolName) && record.date) {
                        attendanceByStudentDate.set(`${record.studentId}::${record.date}`, record);
                    }
                }
                const schoolAttendance = [...attendanceByStudentDate.values()];

                const classStats = schoolClasses.map(cls => {
                    const classStudents = schoolStudents.filter(s => inClass(s, cls.classId));
                    const classAttendance = schoolAttendance.filter(a => classStudents.some(s => s.studentId === a.studentId));
                    const absentCount = classAttendance.filter(a => a.status === 'absent').length;
                    const totalRecords = classAttendance.length;
                    const rate = totalRecords > 0 ? Math.round((absentCount / totalRecords) * 100) : 0;

                    return { name: classLabel(cls), studentCount: classStudents.length, absentCount, rate };
                });

                currentReportData = classStats;
                renderChart(classStats.map(c => c.rate), classStats.map(c => c.name), 'absence');

                if (token !== reportCancelToken) return;
                reportData.innerHTML = classStats.length ? classStats.map(c => `
                    <div class="student-row" style="margin-bottom: 10px;">
                        <span class="name">${escapeHTML(c.name)}</span>
                        <span>${c.studentCount} طالب</span>
                        <span class="absence-badge ${c.rate > 20 ? 'danger' : c.rate > 10 ? 'warning' : 'normal'}">${c.rate}% غياب</span>
                    </div>
                `).join('') : '<p style="color: var(--light-muted); text-align: center;">لا توجد بيانات</p>';
            } else if (type === 'classes') {
                reportTitle.textContent = 'تقرير الفصول';
                const schoolClasses = await refreshSchoolClasses();
                if (token !== reportCancelToken) return;
                const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
                let schoolStudents = students.filter(s => s.schoolName === currentUser?.schoolName);
                if (currentUser?.accountType === 'parent') {
                    const childIds = await getParentStudentIds();
                    schoolStudents = schoolStudents.filter(s => childIds.has(Number(s.studentId)));
                }
                if (token !== reportCancelToken) return;

                const classData = schoolClasses.map(cls => {
                    const count = schoolStudents.filter(s => inClass(s, cls.classId)).length;
                    const max = Number(cls.maxStudents) || 0;
                    return { name: classLabel(cls), count, max, rate: max > 0 ? Math.round((count / max) * 100) : 0 };
                });

                currentReportData = classData;
                renderChart(classData.map(c => c.rate), classData.map(c => c.name), 'classes');

                if (token !== reportCancelToken) return;
                reportData.innerHTML = schoolClasses.length ? schoolClasses.map(cls => {
                    const count = schoolStudents.filter(s => inClass(s, cls.classId)).length;
                    return `
                        <div class="student-row" style="margin-bottom: 10px;">
                            <span class="name">${escapeHTML(classLabel(cls))}</span>
                            <span>${count} / ${cls.maxStudents} طالب</span>
                            <span class="absence-badge ${count >= cls.maxStudents ? 'danger' : 'normal'}">${cls.maxStudents > 0 ? Math.round((count/cls.maxStudents)*100) : 0}%</span>
                        </div>
                    `;
                }).join('') : '<p style="color: var(--light-muted); text-align: center;">لا توجد بيانات</p>';
            } else if (type === 'students') {
                reportTitle.textContent = 'تقرير الطلاب - الأكثر غياباً';
                const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
                let schoolStudents = students.filter(s => s.schoolName === currentUser?.schoolName);
                if (currentUser?.accountType === 'parent') {
                    const childIds = await getParentStudentIds();
                    schoolStudents = schoolStudents.filter(s => childIds.has(Number(s.studentId)));
                }
                if (token !== reportCancelToken) return;
                const sorted = [...schoolStudents].sort((a, b) => b.absenceCount - a.absenceCount);

                currentReportData = sorted.slice(0, 10).map(s => ({ name: s.name, className: s.className, absenceCount: s.absenceCount }));
                renderChart(sorted.slice(0, 10).map(s => s.absenceCount), sorted.slice(0, 10).map(s => s.name.substring(0, 10)), 'students');

                if (token !== reportCancelToken) return;
                reportData.innerHTML = sorted.length ? sorted.slice(0, 10).map(s => `
                    <div class="student-row" style="margin-bottom: 10px;">
                        <span class="name">${escapeHTML(s.name)}</span>
                        <span>${escapeHTML(s.className)}</span>
                        <span class="absence-badge ${s.absenceCount > 10 ? 'danger' : s.absenceCount > 5 ? 'warning' : 'normal'}">${s.absenceCount} غياب</span>
                    </div>
                `).join('') : '<p style="color: var(--light-muted); text-align: center;">لا توجد بيانات</p>';
            } else if (type === 'audit') {
                reportTitle.textContent = 'سجل العمليات';
                const logs = await getAuditLogs();
                currentReportData = logs;
                if (token !== reportCancelToken) return;

                reportData.innerHTML = logs.length ? logs.map(l => `
                    <div class="student-row" style="margin-bottom: 10px;">
                        <span class="name">${escapeHTML(l.action)}</span>
                        <span>${escapeHTML(l.entity)}</span>
                        <span style="color: var(--light-muted); font-size: 0.85rem;">${window.i18n.formatTime(l.timestamp)}</span>
                    </div>
                `).join('') : '<p style="color: var(--light-muted);">لا توجد عمليات اليوم</p>';
            }
        }

        // Teacher-facing achievements, communications, and profile are always scoped to assigned classes.
        async function renderAchievements() {
            const grid = document.getElementById('achievementsGrid');
            const classFilter = document.getElementById('achievementClassFilter');
            const priorClassId = classFilter.value;
            const type = document.getElementById('achievementTypeFilter').value;
            await refreshSchoolClasses();
            const allowedClasses = currentUser?.accountType === 'teacher' ? await getTeacherClasses() : schoolClassCache;
            classFilter.innerHTML = '<option value="">جميع الفصول</option>' + allowedClasses
                .map(cls => `<option value="${escapeHTML(cls.classId)}">${escapeHTML(classLabel(cls))}</option>`).join('');
            classFilter.value = priorClassId;
            const classId = classFilter.value;
            let records = (await dbOperation('achievements', 'readonly', store => store.getAll()) || [])
                .filter(record => record.schoolName === currentUser?.schoolName);
            if (currentUser?.accountType === 'teacher') {
                const studentIds = new Set((await getTeacherStudents()).map(student => Number(student.studentId)));
                records = records.filter(record => studentIds.has(Number(record.studentId)));
            } else if (currentUser?.accountType === 'parent') {
                const child = await getSelectedChildRecord();
                records = records.filter(record => Number(record.studentId) === Number(child?.studentId));
            }
            if (classId) records = records.filter(record => record.classId === classId);
            if (type !== 'all') records = records.filter(record => record.type === type);
            records.sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));
            grid.innerHTML = records.length ? records.map(record => `
                <div class="page-card">
                    <h3 style="margin-bottom:8px;">${escapeHTML(record.title || '')}</h3>
                    <p style="color:var(--light-muted); margin-bottom:10px;">${escapeHTML(record.studentName || '')} · ${escapeHTML(record.className || '')}</p>
                    <p style="margin-bottom:10px;">${escapeHTML(record.description || '')}</p>
                    <small style="color:var(--light-muted);">${escapeHTML(record.date || '')}</small>
                </div>`).join('') : '<div class="empty-state"><p>لا توجد إنجازات ضمن نطاقك الحالي.</p></div>';
        }

        async function openAddAchievementModal() {
            let students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            students = students.filter(student => student.schoolName === currentUser?.schoolName);
            if (currentUser?.accountType === 'teacher') students = await getTeacherStudents();
            document.getElementById('achievementStudent').innerHTML = '<option value="">اختر الطالب</option>' + students
                .map(student => `<option value="${student.studentId}">${escapeHTML(student.name)} — ${escapeHTML(student.className || '')}</option>`).join('');
            document.getElementById('achievementTitle').value = '';
            document.getElementById('achievementDescription').value = '';
            document.getElementById('achievementDate').value = new Date().toISOString().split('T')[0];
            openModal('addAchievementModal');
        }

        async function onAchievementClassChange() {
            const classSelect = document.getElementById('achievementPageClass');
            const studentSelect = document.getElementById('achievementPageStudent');
            const classId = classSelect.value;
            let students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            students = students.filter(student => student.schoolName === currentUser?.schoolName);
            if (currentUser?.accountType === 'teacher') {
                students = await getTeacherStudents();
            }
            if (classId) {
                students = students.filter(student => recordClassId(student) === classId);
            }
            studentSelect.innerHTML = '<option value="">اختر الطالب</option>' + students
                .map(student => `<option value="${student.studentId}">${escapeHTML(student.name)}${student.className ? ' — ' + escapeHTML(student.className) : ''}</option>`).join('');
        }

        function resetAchievementForm() {
            document.getElementById('achievementPageClass').value = '';
            document.getElementById('achievementPageStudent').innerHTML = '<option value="">اختر الطالب</option>';
            document.getElementById('achievementPageType').value = 'competition';
            document.getElementById('achievementPageTitle').value = '';
            document.getElementById('achievementPageDescription').value = '';
            document.getElementById('achievementPageDate').value = new Date().toISOString().split('T')[0];
            delete document.getElementById('achievementPageStudent').dataset.editingId;
        }

        async function saveAchievementInline() {
            const classId = document.getElementById('achievementPageClass').value;
            const studentId = Number(document.getElementById('achievementPageStudent').value);
            const title = document.getElementById('achievementPageTitle').value.trim();
            const type = document.getElementById('achievementPageType').value;
            const description = document.getElementById('achievementPageDescription').value.trim();
            const date = document.getElementById('achievementPageDate').value || new Date().toISOString().split('T')[0];
            const editingId = document.getElementById('achievementPageStudent').dataset.editingId;

            if (!studentId) {
                showToast('اختر الطالب', 'error');
                return;
            }
            if (!title) {
                showToast('أدخل عنوان الإنجاز', 'error');
                return;
            }

            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            const student = students.find(item => Number(item.studentId) === studentId && item.schoolName === currentUser?.schoolName);
            if (!student || (currentUser?.accountType === 'teacher' && !(await isStudentInTeacherScope(student)))) {
                showToast('هذا الطالب خارج نطاقك', 'error');
                return;
            }
            await refreshSchoolClasses();
            const cls = classById(recordClassId(student) || classId);
            
            const achievementData = {
                studentId, 
                studentName: student.name, 
                classId: cls?.classId || classId || student.classId || null,
                className: cls?.className || student.className || null, 
                schoolName: currentUser.schoolName,
                type, 
                title,
                description,
                date,
                createdBy: currentUser.accountId, 
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            if (editingId) {
                if (!featureIsEnabled('edit_achievement')) {
                    showToast('لا تملك صلاحية تعديل الإنجاز', 'error');
                    return;
                }
                achievementData.id = Number(editingId);
                await dbOperation('achievements', 'readwrite', store => store.put(achievementData));
                await addAuditLog('UPDATE_ACHIEVEMENT', title, { studentId, achievementId: editingId });
                delete document.getElementById('achievementPageStudent').dataset.editingId;
                showToast('تم تعديل الإنجاز');
            } else {
                if (!featureIsEnabled('add_achievement')) {
                    showToast('لا تملك صلاحية إضافة إنجاز', 'error');
                    return;
                }
                await dbOperation('achievements', 'readwrite', store => store.add(achievementData));
                await addAuditLog('CREATE_ACHIEVEMENT', title, { studentId });
                showToast('تم حفظ الإنجاز');
            }

            resetAchievementForm();
            renderAchievements();
        }

        async function editAchievement(id) {
            if (!featureIsEnabled('edit_achievement')) {
                showToast('لا تملك صلاحية تعديل الإنجاز', 'error');
                return;
            }
            const achievement = await dbOperation('achievements', 'readonly', store => store.get(Number(id)));
            if (!achievement) {
                showToast('الإنجاز غير موجود', 'error');
                return;
            }
            document.getElementById('achievementPageClass').value = achievement.classId || '';
            await onAchievementClassChange();
            document.getElementById('achievementPageStudent').value = achievement.studentId;
            document.getElementById('achievementPageStudent').dataset.editingId = id;
            document.getElementById('achievementPageType').value = achievement.type || 'competition';
            document.getElementById('achievementPageTitle').value = achievement.title || '';
            document.getElementById('achievementPageDescription').value = achievement.description || '';
            document.getElementById('achievementPageDate').value = achievement.date || new Date().toISOString().split('T')[0];
            document.getElementById('achievementPageSaveBtn').textContent = 'تحديث الإنجاز';
            window.scrollTo({ top: document.getElementById('achievementFormCard').offsetTop - 20, behavior: 'smooth' });
        }

        async function deleteAchievement(id) {
            if (!featureIsEnabled('delete_achievement')) {
                showToast('لا تملك صلاحية حذف الإنجاز', 'error');
                return;
            }
            if (!confirm('هل تريد حذف هذا الإنجاز؟')) return;
            await dbOperation('achievements', 'readwrite', store => store.delete(Number(id)));
            await addAuditLog('DELETE_ACHIEVEMENT', id, {});
            showToast('تم حذف الإنجاز');
            renderAchievements();
        }

        async function renderCommunication() {
            const isTeacher = currentUser?.accountType === 'teacher';
            const isAdmin = ['system_manager', 'administrator'].includes(currentUser?.accountType);
            const isParent = currentUser?.accountType === 'parent';

            document.getElementById('commTabs').style.display = isTeacher ? 'flex' : 'none';
            document.getElementById('commTeacherSelector').style.display = isAdmin ? 'block' : 'none';
            document.getElementById('commDirectorPanel').style.display = 'none';
            document.getElementById('commClassesPanel').style.display = 'none';
            document.getElementById('commAdminPanel').style.display = 'none';

            if (isTeacher) {
                setCommTab('director');
            } else if (isAdmin) {
                document.getElementById('commAdminPanel').style.display = 'block';
                await populateAdminTeacherSelect();
                await renderAdminTeacherChat();
            } else if (isParent) {
                document.getElementById('commClassesPanel').style.display = 'block';
                await renderParentCommunication();
            } else {
                document.getElementById('commClassesPanel').style.display = 'block';
                await renderClassChat();
            }
        }

        async function renderParentCommunication() {
            const panel = document.getElementById('commClassesPanel');
            if (parentCommunicationTemplate === null) parentCommunicationTemplate = panel.innerHTML;
            const child = await getSelectedChildRecord();
            if (!child) { panel.innerHTML = '<div class="empty-state"><p>اختر الابن أولاً.</p></div>'; return; }
            const allowed = await getParentStudentIds();
            if (!allowed.has(Number(child.studentId))) { panel.innerHTML = '<div class="empty-state"><p>لا تملك صلاحية الوصول إلى هذا الطالب.</p></div>'; return; }
            const classId = recordClassId(child);
            const messages = (await dbOperation('messages', 'readonly', store => store.getAll()) || [])
                .filter(message => message.schoolName === currentUser.schoolName)
                .filter(message => (classId && message.type !== 'private' && message.classId === classId)
                    || (message.type === 'private' && (!message.studentId || Number(message.studentId) === Number(child.studentId))
                        && (String(message.senderId) === String(currentUser.accountId) || String(message.recipientId) === String(currentUser.accountId))))
                .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
            panel.innerHTML = `<div class="page-card" style="margin-bottom:20px;"><h3 style="margin-bottom:10px;">التواصل بخصوص ${escapeHTML(child.name)}</h3><p style="color:var(--light-muted);">تظهر رسائل الفصل العامة ورسائلك الخاصة فقط.</p><div id="parentMessages" style="margin-top:16px;">${messages.length ? messages.map(message => `<div class="message-bubble" style="margin-bottom:10px;${message.senderId === currentUser.accountId ? 'margin-right:40px;' : 'margin-left:40px;'}"><div class="message-meta"><strong>${escapeHTML(message.senderName || 'المدرسة')}</strong><small>${escapeHTML((message.createdAt || '').replace('T',' ').slice(0,16))}</small></div><div class="message-body">${escapeHTML(message.text || '')}</div></div>`).join('') : '<div class="empty-state"><p>لا توجد محادثات متاحة حتى الآن.</p></div>'}</div></div><div class="page-card"><h3 style="margin-bottom:12px;">رسالة إلى إدارة المدرسة</h3><p class="form-hint">المساعد الذكي ومراسلة المعلم مباشرةً غير متاحين حتى تفعّلهما المدرسة.</p><textarea id="parentMessageText" rows="3" placeholder="اكتب رسالتك..." style="width:100%;padding:12px 16px;border-radius:12px;border:2px solid var(--border);background:var(--dark-card);color:var(--light);font-family:inherit;"></textarea><button class="btn btn-primary btn-small" onclick="sendParentMessage()" style="margin-top:10px;">إرسال</button></div>`;
        }

        async function sendParentMessage() {
            const child = await getSelectedChildRecord();
            const text = document.getElementById('parentMessageText')?.value.trim();
            if (!child || !text) { showToast('اختر الابن واكتب الرسالة', 'error'); return; }
            const allowed = await getParentStudentIds();
            if (!allowed.has(Number(child.studentId))) { showToast('لا تملك صلاحية هذا الطالب', 'error'); return; }
            const admin = await getSchoolAdminAccount();
            if (!admin) { showToast('لا يوجد حساب إدارة متاح للمراسلة', 'error'); return; }
            await dbOperation('messages', 'readwrite', store => store.add({
                schoolName: currentUser.schoolName, classId: recordClassId(child), studentId: Number(child.studentId),
                type: 'private', text, senderId: currentUser.accountId, senderName: currentUser.name || currentUser.parentCode,
                recipientId: admin.id, createdAt: new Date().toISOString()
            }));
            showToast('تم إرسال الرسالة');
            await renderParentCommunication();
        }

        async function populateAdminTeacherSelect() {
            const select = document.getElementById('adminTeacherSelect');
            if (!select) return;
            const accounts = await dbOperation('accounts', 'readonly', store => store.getAll()) || [];
            const teachers = accounts.filter(acc => acc.schoolName === currentUser?.schoolName && acc.type === 'teacher');
            select.innerHTML = '<option value="">اختر المعلم</option>' + teachers.map(t => `<option value="${escapeHTML(t.id)}">${escapeHTML(t.name || t.username)}</option>`).join('');
        }

        function setCommTab(tab) {
            document.querySelectorAll('.comm-tab').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.commTab === tab);
            });
            const isTeacher = currentUser?.accountType === 'teacher';
            document.getElementById('commDirectorPanel').style.display = (isTeacher && tab === 'director') ? 'block' : 'none';
            document.getElementById('commClassesPanel').style.display = (isTeacher && tab === 'classes') ? 'block' : 'none';
            if (isTeacher && tab === 'director') renderDirectorChat();
            if (isTeacher && tab === 'classes') renderClassChat();
        }

        async function renderDirectorChat() {
            const admin = await getSchoolAdminAccount();
            const adminId = admin?.id || '';
            const container = document.getElementById('directorMessages');
            let messages = (await dbOperation('messages', 'readonly', store => store.getAll()) || [])
                .filter(message => message.schoolName === currentUser?.schoolName && message.type === 'private')
                .filter(message =>
                    (message.senderId === adminId && message.recipientId === currentUser.accountId) ||
                    (message.senderId === currentUser.accountId && message.recipientId === adminId)
                );
            messages.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
            container.innerHTML = messages.length ? messages.map(message => `
                <div class="message-bubble" style="margin-bottom:10px; ${message.senderId === currentUser.accountId ? 'margin-right: 40px;' : 'margin-left: 40px;'}">
                    <div class="message-meta"><strong>${escapeHTML(message.senderName || '')}</strong><small>${escapeHTML((message.createdAt || '').replace('T', ' ').slice(0, 16))}</small></div>
                    <div class="message-body">${escapeHTML(message.text || '')}</div>
                </div>`).join('') : '<div class="empty-state"><p>لا توجد رسائل مع المدير بعد.</p></div>';
            container.scrollTop = container.scrollHeight;
        }

        async function renderClassChat() {
            const filterClass = document.getElementById('commClassFilter');
            const classes = await getTeacherClasses();
            const options = '<option value="">اختر الفصل</option>' + classes.map(cls => `<option value="${escapeHTML(cls.classId)}">${escapeHTML(classLabel(cls))}</option>`).join('');
            const priorFilter = filterClass.value;
            filterClass.innerHTML = options;
            filterClass.value = priorFilter;

            const container = document.getElementById('classChatMessages');
            if (!filterClass.value) {
                container.innerHTML = '<div class="empty-state"><p>اختر فصلاً لعرض الرسائل.</p></div>';
                return;
            }
            let messages = (await dbOperation('messages', 'readonly', store => store.getAll()) || [])
                .filter(message => message.schoolName === currentUser?.schoolName && message.classId === filterClass.value && message.type !== 'private');
            messages.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
            container.innerHTML = messages.length ? messages.map(message => `
                <div class="message-bubble" style="margin-bottom:10px;">
                    <div class="message-meta"><strong>${escapeHTML(message.senderName || '')}</strong><small>${escapeHTML((message.createdAt || '').replace('T', ' ').slice(0, 16))}</small></div>
                    <div class="message-body">${escapeHTML(message.text || '')}</div>
                </div>`).join('') : '<div class="empty-state"><p>لا توجد رسائل في هذا الفصل.</p></div>';
        }

        async function renderAdminTeacherChat() {
            const teacherId = document.getElementById('adminTeacherSelect').value;
            const container = document.getElementById('adminMessages');
            if (!teacherId) {
                container.innerHTML = '<div class="empty-state"><p>اختر معلمًا لبدء المحادثة.</p></div>';
                return;
            }
            let messages = (await dbOperation('messages', 'readonly', store => store.getAll()) || [])
                .filter(message => message.schoolName === currentUser?.schoolName && message.type === 'private')
                .filter(message =>
                    (message.senderId === currentUser.accountId && message.recipientId === teacherId) ||
                    (message.senderId === teacherId && message.recipientId === currentUser.accountId)
                );
            messages.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
            container.innerHTML = messages.length ? messages.map(message => `
                <div class="message-bubble" style="margin-bottom:10px; ${message.senderId === currentUser.accountId ? 'margin-right: 40px;' : 'margin-left: 40px;'}">
                    <div class="message-meta"><strong>${escapeHTML(message.senderName || '')}</strong><small>${escapeHTML((message.createdAt || '').replace('T', ' ').slice(0, 16))}</small></div>
                    <div class="message-body">${escapeHTML(message.text || '')}</div>
                </div>`).join('') : '<div class="empty-state"><p>لا توجد رسائل مع هذا المعلم بعد.</p></div>';
            container.scrollTop = container.scrollHeight;
        }

        async function sendDirectorMessage() {
            const text = document.getElementById('directorText').value.trim();
            if (!text) { showToast('اكتب رسالة', 'error'); return; }
            const admin = await getSchoolAdminAccount();
            if (!admin) { showToast('لم يتم العثور على حساب المدير', 'error'); return; }
            await dbOperation('messages', 'readwrite', store => store.add({
                schoolName: currentUser.schoolName,
                classId: '',
                className: '',
                type: 'private',
                text,
                senderId: currentUser.accountId,
                senderName: currentUser.name || currentUser.username,
                recipientId: admin.id,
                createdAt: new Date().toISOString()
            }));
            document.getElementById('directorText').value = '';
            showToast('تم إرسال الرسالة');
            renderDirectorChat();
        }

        async function sendAdminPrivateMessage() {
            const teacherId = document.getElementById('adminTeacherSelect').value;
            const text = document.getElementById('adminChatText').value.trim();
            if (!teacherId || !text) { showToast('اختر المعلم واكتب الرسالة', 'error'); return; }
            await dbOperation('messages', 'readwrite', store => store.add({
                schoolName: currentUser.schoolName,
                classId: '',
                className: '',
                type: 'private',
                text,
                senderId: currentUser.accountId,
                senderName: currentUser.name || currentUser.username,
                recipientId: teacherId,
                createdAt: new Date().toISOString()
            }));
            document.getElementById('adminChatText').value = '';
            showToast('تم إرسال الرسالة');
            renderAdminTeacherChat();
        }

        async function sendClassMessage() {
            if (!featureIsEnabled('send_message')) { showToast('لا تملك صلاحية إرسال الرسائل', 'error'); return; }
            const classId = document.getElementById('commSendClass').value;
            const type = document.getElementById('commSendType').value;
            const text = document.getElementById('commSendText').value.trim();
            if (!classId || !text) { showToast('اختر الفصل واكتب الرسالة', 'error'); return; }
            if (currentUser?.accountType === 'teacher' && !(await teacherCanAccessClass(classId))) { showToast('هذا الفصل خارج فصولك', 'error'); return; }
            await refreshSchoolClasses();
            await dbOperation('messages', 'readwrite', store => store.add({
                schoolName: currentUser.schoolName, classId, className: classById(classId)?.className || '', type, text,
                senderId: currentUser.accountId, senderName: currentUser.name || currentUser.username,
                recipientId: null, createdAt: new Date().toISOString()
            }));
            if (type === 'assignment') {
                const students = (await dbOperation('students', 'readonly', store => store.getAll()) || [])
                    .filter(student => student.schoolName === currentUser.schoolName && inClass(student, classId));
                for (const student of students) {
                    await addParentNotification(
                        student,
                        'homework',
                        `تم إضافة واجب جديد للفصل ${classLabel(classById(classId)) || 'المحدد'}: ${text}`
                    );
                }
            }
            document.getElementById('commSendText').value = '';
            showToast('تم إرسال الرسالة');
            renderClassChat();
        }

async function renderTeacherProfile() {
            const teacher = await getTeacherRecord();
            const classes = await getTeacherClasses();
            const subjects = await getTeacherSubjects();
            const students = await getTeacherStudents();
            const grades = (await dbOperation('grades', 'readonly', store => store.getAll()) || [])
                .filter(record => record.schoolName === currentUser?.schoolName
                    && classes.some(cls => cls.classId === (recordClassId(record) || record.classId))
                    && subjects.includes(record.subject));
            const exams = (await dbOperation('exams', 'readonly', store => store.getAll()) || [])
                .filter(exam => exam.schoolName === currentUser?.schoolName
                    && String(exam.createdBy?.accountId || '') === String(currentUser?.accountId || '')
                    && classes.some(cls => cls.classId === exam.classId));
            const admin = await getSchoolAdminAccount();
            const feedback = (await dbOperation('messages', 'readonly', store => store.getAll()) || [])
                .filter(message => message.schoolName === currentUser?.schoolName
                    && message.type === 'private'
                    && String(message.senderId) === String(admin?.id || '')
                    && String(message.recipientId) === String(currentUser?.accountId || ''))
                .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
            const name = teacher?.name || currentUser?.name || currentUser?.username || 'المعلم';
            const stages = [...new Set(classes.map(cls => cls.stage).filter(Boolean))];
            const classLabels = classes.map(classLabel).join('، ') || 'لا توجد فصول مسندة';
            const isInactive = teacher?.active === false || teacher?.status === 'inactive';
            const hero = document.getElementById('teacherProfileHero');
            hero.innerHTML = `
                <div class="teacher-profile-avatar" aria-hidden="true">${escapeHTML(name.trim().charAt(0) || 'م')}</div>
                <div class="teacher-profile-identity">
                    <span class="teacher-profile-eyebrow">الملف المهني</span>
                    <h2>${escapeHTML(name)}</h2>
                    <p>${escapeHTML(subjects.length ? `معلم ${subjects.join('، ')}` : 'معلم')}</p>
                    <div class="teacher-profile-meta">
                        <span>${escapeHTML(stages.join('، ') || 'المرحلة غير محددة')}</span>
                        <span class="teacher-profile-status ${isInactive ? 'inactive' : ''}">${isInactive ? 'غير نشط' : 'نشط'}</span>
                    </div>
                    <small>الفصول: ${escapeHTML(classLabels)}</small>
                </div>`;

            const detailPanel = document.getElementById('teacherProfilePanel');
            detailPanel.innerHTML = `
                <div class="page-card">
                    <h3>📋 المعلومات الشخصية</h3>
                    <div class="info-grid">
                        ${infoItem('الاسم', escapeHTML(name))}
                        ${infoItem('البريد الإلكتروني', escapeHTML(teacher?.email || '—'))}
                        ${infoItem('رقم الهاتف', escapeHTML(teacher?.phone || '—'))}
                        ${infoItem('تاريخ الانضمام', escapeHTML(teacher?.joinedAt || teacher?.createdAt || '—'))}
                        ${infoItem('اسم المستخدم', escapeHTML(currentUser?.username || '—'))}
                        ${infoItem('التخصص', escapeHTML(teacher?.specialization || subjects.join('، ') || '—'))}
                        ${infoItem('المؤهل الدراسي', escapeHTML(teacher?.qualification || '—'))}
                        ${infoItem('سنوات الخبرة', escapeHTML(teacher?.experience ? `${teacher.experience} سنوات` : '—'))}
                    </div>
                    <p class="form-hint" style="margin-top:12px;">الاسم والمسمى الوظيفي والتخصص والمؤهل والفصول بيانات إدارية للعرض فقط.</p>
                </div>
                <div class="page-card">
                    <h3>🏫 بيانات العمل</h3>
                    <div class="info-grid">
                        ${infoItem('المسمى الوظيفي', 'معلم')}
                        ${infoItem('المدرسة', escapeHTML(currentUser?.schoolName || '—'))}
                        ${infoItem('المادة / المواد', escapeHTML(subjects.join('، ') || '—'))}
                        ${infoItem('المرحلة', escapeHTML(stages.join('، ') || '—'))}
                    </div>
                    <h4 style="margin:16px 0 8px;">الفصول التي أدرسها</h4>
                    <div class="teacher-profile-class-list">${classes.length ? classes.map(cls => `
                        <button type="button" class="teacher-profile-class" onclick="showPage('classes')">${escapeHTML(classLabel(cls))}<span><span data-i18n="common.viewClasses">عرض الفصول</span> <span class="dir-arrow" aria-hidden="true">←</span></span></button>
                    `).join('') : '<p class="form-hint">لم يتم تعيين فصول لهذا الحساب.</p>'}</div>
                </div>
                <form class="page-card" id="teacherProfileEditForm" onsubmit="saveTeacherProfile(event)">
                    <h3>✏️ بيانات التواصل والنبذة</h3>
                    <p class="form-hint">يمكنك تعديل بيانات التواصل والنبذة فقط. المؤهلات والبيانات الوظيفية تعتمدها إدارة المدرسة.</p>
                    <div class="form-grid-2" style="margin-top:14px;">
                        <div class="form-group">
                            <label for="teacherProfileEmail">البريد الإلكتروني</label>
                            <input class="field-input" type="email" id="teacherProfileEmail" value="${escapeHTML(teacher?.email || '')}" autocomplete="email">
                        </div>
                        <div class="form-group">
                            <label for="teacherProfilePhone">رقم الهاتف</label>
                            <input class="field-input" type="tel" id="teacherProfilePhone" value="${escapeHTML(teacher?.phone || '')}" autocomplete="tel">
                        </div>
                        <div class="form-group" style="grid-column:1/-1;">
                            <label for="teacherProfileBio">نبذة قصيرة عني</label>
                            <textarea class="field-input" id="teacherProfileBio" rows="3" maxlength="500" placeholder="اكتب نبذة مهنية قصيرة">${escapeHTML(teacher?.bio || '')}</textarea>
                        </div>
                    </div>
                    <button class="btn btn-primary btn-small" type="submit" style="margin-top:12px;">حفظ التغييرات</button>
                </form>`;

            const publishedGrades = grades.filter(record => record.status === 'published' || record.status === 'approved' || record.status === undefined);
            const trendSubjects = [...new Set(publishedGrades.map(record => record.subject).filter(Boolean))];
            const earnedBadges = [
                ...(classes.length ? [{ icon: '🏫', title: `${classes.length} ${classes.length === 1 ? 'فصل' : 'فصول'} مسندة`, desc: 'عدد الفصول المسندة إليك حاليًا.' }] : []),
                ...(exams.length ? [{ icon: '📝', title: `${exams.length} امتحان`, desc: 'امتحانات أنشأتها من حسابك.' }] : []),
                ...(publishedGrades.length ? [{ icon: '📊', title: 'سجل تقييمات', desc: 'توجد نتائج منشورة في الفصول المسندة إليك.' }] : [])
            ];
            const history = [
                ...exams.map(exam => ({ date: exam.createdAt || exam.date, icon: '📝', title: `إنشاء امتحان: ${exam.title || 'امتحان'}`, detail: `${exam.className || ''}${exam.subject ? ` · ${exam.subject}` : ''}` })),
                ...feedback.map(message => ({ date: message.createdAt, icon: '💬', title: 'رسالة من إدارة المدرسة', detail: message.text || '' }))
            ].filter(item => item.date).sort((a, b) => new Date(b.date) - new Date(a.date));
            const achievementPanel = document.getElementById('teacherAchievementsPanel');
            achievementPanel.innerHTML = `
                <div class="page-card">
                    <h3>🏆 إنجازاتي ومؤشراتي</h3>
                    <p class="form-hint">هذه مؤشرات من نشاطك المسجل بالنظام وليست تقييمًا وظيفيًا رسميًا.</p>
                    <div class="teacher-profile-badges">${earnedBadges.length ? earnedBadges.map(badge => `
                        <article class="teacher-profile-badge"><span>${badge.icon}</span><strong>${escapeHTML(badge.title)}</strong><small>${escapeHTML(badge.desc)}</small></article>
                    `).join('') : '<div class="empty-state"><p>ستظهر المؤشرات عند توفر بيانات مسجلة في النظام.</p></div>'}</div>
                </div>
                <div class="page-card">
                    <h3>📊 إحصائياتي</h3>
                    <div class="teacher-profile-stats">
                        <div><strong>${students.length}</strong><span>الطلاب</span></div>
                        <div><strong>${classes.length}</strong><span>الفصول</span></div>
                        <div><strong>${exams.length}</strong><span>الامتحانات التي أنشأتها</span></div>
                        <div><strong>${publishedGrades.length}</strong><span>نتائج منشورة بفصولي</span></div>
                    </div>
                </div>
                <div class="page-card">
                    <h3>📈 تطور نتائج الطلاب</h3>
                    <p class="form-hint">متوسط النتائج المسجلة في الفصول المسندة إليك، حسب الفترة. لا يُستخدم كتقييم للمعلم.</p>
                    <label for="teacherProfileTrendSubject" style="display:block;margin:12px 0 6px;">المادة</label>
                    <select id="teacherProfileTrendSubject" class="field-select" onchange="renderTeacherProfileTrend()">
                        <option value="">كل المواد</option>
                        ${trendSubjects.map(subject => `<option value="${escapeHTML(subject)}">${escapeHTML(subject)}</option>`).join('')}
                    </select>
                    <div id="teacherProfileTrend" class="teacher-trend-list"></div>
                </div>
                <div class="page-card">
                    <h3>💬 رسائل إدارة المدرسة</h3>
                    ${feedback.length ? feedback.map(message => `
                        <article class="teacher-feedback"><p>${escapeHTML(message.text || '')}</p><small>${escapeHTML(message.senderName || admin?.name || 'إدارة المدرسة')} · ${window.i18n.formatDate(message.createdAt)}</small></article>
                    `).join('') : '<div class="empty-state"><p>لا توجد رسائل واردة من الإدارة حتى الآن.</p></div>'}
                </div>
                <div class="page-card">
                    <h3>📜 سجل النشاط</h3>
                    <div class="teacher-profile-timeline">${history.length ? history.map(item => `
                        <article><span class="teacher-timeline-icon">${item.icon}</span><div><strong>${escapeHTML(item.title)}</strong><p>${escapeHTML(item.detail)}</p><small>${window.i18n.formatDate(item.date)}</small></div></article>
                    `).join('') : '<div class="empty-state"><p>لا يوجد نشاط مسجل لعرضه بعد.</p></div>'}</div>
                </div>`;
            await renderTeacherProfileTrend();
            setTeacherProfileTab('profile');
        }

        async function renderTeacherProfileTrend() {
            const container = document.getElementById('teacherProfileTrend');
            if (!container || currentUser?.accountType !== 'teacher') return;
            const subjectFilter = document.getElementById('teacherProfileTrendSubject')?.value || '';
            const classes = await getTeacherClasses();
            const subjects = await getTeacherSubjects();
            const records = (await dbOperation('grades', 'readonly', store => store.getAll()) || [])
                .filter(record => record.schoolName === currentUser.schoolName
                    && classes.some(cls => cls.classId === (recordClassId(record) || record.classId))
                    && subjects.includes(record.subject)
                    && (record.status === 'published' || record.status === 'approved' || record.status === undefined)
                    && (!subjectFilter || record.subject === subjectFilter));
            const termAverages = new Map();
            records.forEach(record => {
                const score = Number(record.grade);
                const maximum = Number(record.maxGrade);
                const term = record.termName ? displayTermName(record.termName) : (record.semester === '1' ? 'الفترة الأولى' : record.semester === '2' ? 'الفترة الثانية' : '');
                if (!term || !Number.isFinite(score) || !Number.isFinite(maximum) || maximum <= 0) return;
                const current = termAverages.get(term) || { total: 0, count: 0 };
                current.total += score / maximum * 100;
                current.count += 1;
                termAverages.set(term, current);
            });
            const rows = [...termAverages.entries()].map(([term, value]) => {
                const average = value.total / value.count;
                return `<div class="teacher-trend-row"><span>${escapeHTML(term)}</span><strong>${Math.round(average)}%</strong><div class="teacher-trend-track"><i style="width:${Math.max(0, Math.min(100, average))}%"></i></div></div>`;
            }).join('');
            container.innerHTML = rows || '<div class="empty-state"><p>لا توجد نتائج منشورة كافية لعرض مقارنة بين الفترات.</p></div>';
        }

        function setTeacherProfileTab(tab) {
            const showAchievements = tab === 'achievements';
            document.getElementById('teacherProfilePanel')?.classList.toggle('active', !showAchievements);
            document.getElementById('teacherAchievementsPanel')?.classList.toggle('active', showAchievements);
            document.getElementById('teacherProfileTab')?.classList.toggle('active', !showAchievements);
            document.getElementById('teacherAchievementsTab')?.classList.toggle('active', showAchievements);
            document.getElementById('teacherProfileTab')?.setAttribute('aria-selected', String(!showAchievements));
            document.getElementById('teacherAchievementsTab')?.setAttribute('aria-selected', String(showAchievements));
        }

        async function saveTeacherProfile(event) {
            event.preventDefault();
            if (currentUser?.accountType !== 'teacher') {
                showToast('هذه البيانات متاحة لحساب المعلم فقط', 'error');
                return;
            }
            const teacher = await getTeacherRecord();
            const belongsToCurrentTeacher = teacher
                && teacher.schoolName === currentUser.schoolName
                && ((currentUser.teacherId !== undefined && Number(teacher.teacherId) === Number(currentUser.teacherId))
                    || (teacher.accountId !== undefined && String(teacher.accountId) === String(currentUser.accountId))
                    || (teacher.username && teacher.username === currentUser.username));
            if (!belongsToCurrentTeacher) {
                showToast('تعذر العثور على ملف المعلم لحفظ التغييرات', 'error');
                return;
            }
            teacher.email = document.getElementById('teacherProfileEmail').value.trim();
            teacher.phone = document.getElementById('teacherProfilePhone').value.trim();
            teacher.bio = document.getElementById('teacherProfileBio').value.trim();
            teacher.updatedAt = new Date().toISOString();
            const savedId = await dbOperation('teachers', 'readwrite', store => store.put(teacher));
            if (Number(savedId) !== Number(teacher.teacherId)) {
                showToast('تعذر حفظ بيانات الملف الشخصي', 'error');
                return;
            }
            currentUser.teacherRecord = teacher;
            showToast('تم حفظ بيانات الملف الشخصي');
            await renderTeacherProfile();
        }

        // Replace presentation emoji with the shared Lucide icon system, including dynamic UI.
        const uiCodePoint = (...points) => String.fromCodePoint(...points);
        const UI_EMOJI_ICONS = new Map([
            [uiCodePoint(0x1F4BE), 'save'], [uiCodePoint(0x1F4C1), 'folder'], [uiCodePoint(0x1F4C2), 'folder-open'],
            [uiCodePoint(0x1F4CA), 'chart-column'], [uiCodePoint(0x1F3EB), 'school'], [uiCodePoint(0x1F310), 'languages'],
            [uiCodePoint(0x1F1EA, 0x1F1EC), 'languages'], [uiCodePoint(0x1F1EC, 0x1F1E7), 'languages'],
            [uiCodePoint(0x1F468, 0x1F3FB, 0x200D, 0x1F4BB), 'code-2'], [uiCodePoint(0x1F517), 'link'],
            [uiCodePoint(0x1F5BC, 0xFE0F), 'image'], [uiCodePoint(0x1F468, 0x200D, 0x1F393), 'user-round'],
            [uiCodePoint(0x1F468, 0x200D, 0x1F3EB), 'user-round'], [uiCodePoint(0x1F4C5), 'calendar-days'],
            [uiCodePoint(0x1F5D3, 0xFE0F), 'calendar-days'], [uiCodePoint(0x1F6A8), 'siren'],
            [uiCodePoint(0x1F4C8), 'chart-column'], [uiCodePoint(0x1F4DD), 'file-text'],
            [uiCodePoint(0x1F4DA), 'book-open'], [uiCodePoint(0x1F3C6), 'trophy'], [uiCodePoint(0x1F4AC), 'message-circle'],
            [uiCodePoint(0x1F514), 'bell'], [uiCodePoint(0x1F50E), 'search'], [uiCodePoint(0x1F50D), 'search'],
            [uiCodePoint(0x1F464), 'user-round'], [uiCodePoint(0x1F4CB), 'clipboard-list'], [uiCodePoint(0x1FA9C), 'layers-3'],
            [uiCodePoint(0x1F510), 'lock-keyhole'], [uiCodePoint(0x2699, 0xFE0F), 'settings'], [uiCodePoint(0x1F6AA), 'log-out'],
            [uiCodePoint(0x2630), 'menu'], [uiCodePoint(0x1F319), 'moon'], [uiCodePoint(0x1F465), 'users'],
            [uiCodePoint(0x1F5C2, 0xFE0F), 'folders'], [uiCodePoint(0x1F4E5), 'download'], [uiCodePoint(0x1F4E4), 'upload'],
            [uiCodePoint(0x1F3A8), 'palette'], [uiCodePoint(0x2744, 0xFE0F), 'snowflake'], [uiCodePoint(0x1F33F), 'leaf'],
            [uiCodePoint(0x1F338), 'flower-2'], [uiCodePoint(0x1F504), 'rotate-ccw'], [uiCodePoint(0x1F4E6), 'package'],
            [uiCodePoint(0x2728), 'sparkles'], [uiCodePoint(0x1F5A8, 0xFE0F), 'printer'], [uiCodePoint(0x1F3E0), 'house'],
            [uiCodePoint(0x2709, 0xFE0F), 'mail'], [uiCodePoint(0x26A0, 0xFE0F), 'alert-triangle'], [uiCodePoint(0x2705), 'circle-check'],
            [uiCodePoint(0x274C), 'circle-x'], [uiCodePoint(0x1F680), 'rocket'], [uiCodePoint(0x2715), 'x'],
            [uiCodePoint(0x1F4CD), 'map-pin'], [uiCodePoint(0x1F6F0, 0xFE0F), 'satellite'], [uiCodePoint(0x1F5FA, 0xFE0F), 'map'],
            [uiCodePoint(0x1F3E2), 'building-2'], [uiCodePoint(0x1F4BB), 'laptop'], [uiCodePoint(0x1FA7A), 'stethoscope'],
            [uiCodePoint(0x1F3AD), 'drama'], [uiCodePoint(0x1F393), 'graduation-cap'], [uiCodePoint(0x1F7E2), 'circle-check'],
            [uiCodePoint(0x1F7E1), 'circle-alert'], [uiCodePoint(0x1F534), 'circle-x'], [uiCodePoint(0x1F441, 0xFE0F), 'eye'],
            [uiCodePoint(0x2611), 'square-check'], [uiCodePoint(0x2610), 'square'], [uiCodePoint(0x1F6AB), 'circle-off'],
            [uiCodePoint(0x1F9D1, 0x200D, 0x1F393), 'user-round'], [uiCodePoint(0x1F4D2), 'notebook-tabs'],
            [uiCodePoint(0x1F550), 'clock-3'], [uiCodePoint(0x1F3D7, 0xFE0F), 'building-2'], [uiCodePoint(0x1F4DE), 'phone'],
            [uiCodePoint(0x1F4E3), 'megaphone'], [uiCodePoint(0x1F4C9), 'chart-column']
            ,[uiCodePoint(0x1F4E2), 'megaphone'], [uiCodePoint(0x1F511), 'key'], [uiCodePoint(0x270F, 0xFE0F), 'pencil']
            ,[uiCodePoint(0x1F5D1, 0xFE0F), 'trash-2'], [uiCodePoint(0x2795), 'plus'], [uiCodePoint(0x27A1, 0xFE0F), 'arrow-right']
            ,[uiCodePoint(0x2B05, 0xFE0F), 'arrow-left'], [uiCodePoint(0x2600, 0xFE0F), 'sun'], [uiCodePoint(0x2713), 'check']
            ,[uiCodePoint(0x1F468, 0x200D, 0x1F469, 0x200D, 0x1F467), 'users-round']
        ]);
        const UI_EMOJI_PATTERN = new RegExp([...UI_EMOJI_ICONS.keys()]
            .sort((a, b) => b.length - a.length)
            .map(value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');

        function replaceUiEmojiWithIcons(root = document.body) {
            if (!root || !window.lucide) return;
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
                acceptNode(node) {
                    if (node.parentElement?.closest('script, style, svg, [data-preserve-emoji]')) return NodeFilter.FILTER_REJECT;
                    UI_EMOJI_PATTERN.lastIndex = 0;
                    return UI_EMOJI_PATTERN.test(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
                }
            });
            const nodes = [];
            while (walker.nextNode()) nodes.push(walker.currentNode);
            nodes.forEach(node => {
                const fragment = document.createDocumentFragment();
                let cursor = 0;
                node.nodeValue.replace(UI_EMOJI_PATTERN, (match, offset) => {
                    fragment.append(node.nodeValue.slice(cursor, offset));
                    const icon = document.createElement('i');
                    icon.className = 'ui-icon';
                    icon.setAttribute('data-lucide', UI_EMOJI_ICONS.get(match));
                    icon.setAttribute('aria-hidden', 'true');
                    fragment.append(icon);
                    cursor = offset + match.length;
                    return match;
                });
                fragment.append(node.nodeValue.slice(cursor));
                node.replaceWith(fragment);
            });
            if (nodes.length) window.lucide.createIcons({ attrs: { 'aria-hidden': 'true', focusable: 'false' } });
        }

        window.addEventListener('DOMContentLoaded', () => {
            replaceUiEmojiWithIcons();
            document.getElementById('mobileNav')?.addEventListener('click', event => {
                const item = event.target.closest('.mobile-nav-item');
                if (!item) return;
                if (item.dataset.page) showPage(item.dataset.page);
                else if (item.dataset.action === 'toggle-sidebar') toggleSidebar();
            });
            let queued = false;
            new MutationObserver(() => {
                if (queued) return;
                queued = true;
                requestAnimationFrame(() => {
                    queued = false;
                    replaceUiEmojiWithIcons();
                });
            }).observe(document.body, { childList: true, subtree: true, characterData: true });
            applyBg();
            applyLoginNightBg();
        });

        // Initialize
        // Teachers Management
        async function renderTeachers() {
            const grid = document.getElementById('teachersGrid');
            const subjectFilter = document.getElementById('teacherSubjectFilter').value;
            await refreshSchoolClasses();
            const teachers = await dbOperation('teachers', 'readonly', store => store.getAll()) || [];
            let schoolTeachers = teachers.filter(t => t.schoolName === currentUser?.schoolName);
            if (subjectFilter) schoolTeachers = schoolTeachers.filter(t => t.subject === subjectFilter);

            if (!schoolTeachers.length) {
                grid.innerHTML = '<div class="empty-state"><div class="icon">👨‍🏫</div><p>لا توجد معلمين</p></div>';
                return;
            }

            grid.innerHTML = schoolTeachers.map(t => `
                <div class="teacher-card" style="background: var(--dark-card); border-radius: 12px; border: 1px solid var(--border); padding: 20px;">
                    <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 15px;">
                        <div style="width: 50px; height: 50px; border-radius: 50%; background: linear-gradient(135deg, var(--primary), var(--secondary)); display: flex; align-items: center; justify-content: center; font-size: 1.5rem; font-weight: bold;">${escapeHTML(t.name.charAt(0))}</div>
                        <div>
                            <h4 style="font-size: 1.1rem;">${escapeHTML(t.name)}</h4>
                            <p style="color: var(--light-muted); font-size: 0.85rem;">${escapeHTML(t.subject)}</p>
                        </div>
                    </div>
                    <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                        <span style="padding: 4px 10px; background: var(--dark-card-hover); border-radius: 20px; font-size: 0.8rem;">📞 ${escapeHTML(t.phone || 'غير محدد')}</span>
                        <span style="padding: 4px 10px; background: var(--dark-card-hover); border-radius: 20px; font-size: 0.8rem;">✉️ ${escapeHTML(t.email || 'غير محدد')}</span>
                    </div>
                    <p style="margin-top: 12px; color: var(--light-muted); font-size: 0.85rem;">الفصول: ${escapeHTML(teacherClassIds(t).map(id => classLabel(classById(id)) || id).join('، ') || 'لم يتم تعيين فصول')}</p>
                    ${['system_manager', 'administrator'].includes(currentUser?.accountType)
                        ? `<button type="button" class="btn btn-secondary btn-small" style="margin-top: 12px;" onclick="openTeacherClassesModal(${Number(t.teacherId)})">الفصول وصلاحيات الامتحانات</button>`
                        : ''}
                </div>
            `).join('');
        }

        async function openTeacherClassesModal(teacherId) {
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية تعيين فصول المعلمين' })) return;
            await refreshSchoolClasses();
            const teacher = await dbOperation('teachers', 'readonly', store => store.get(Number(teacherId)));
            if (!teacher || teacher.schoolName !== currentUser?.schoolName) {
                showToast('تعذر العثور على المعلم في هذه المدرسة', 'error');
                return;
            }
            const assigned = new Set(teacherClassIds(teacher).map(String));
            const body = document.getElementById('teacherClassesBody');
            document.getElementById('teacherClassesTitle').textContent = `فصول المعلم — ${teacher.name}`;
            body.innerHTML = `${schoolClassCache.length ? schoolClassCache.map(cls => `
                <label class="toggle-row" style="display:flex;align-items:center;gap:10px;padding:10px 12px;margin-bottom:8px;background:var(--dark-card-hover);border-radius:8px;">
                    <input type="checkbox" data-teacher-assigned-class="${escapeHTML(cls.classId)}" ${assigned.has(String(cls.classId)) ? 'checked' : ''}>
                    <span>${escapeHTML(classLabel(cls))}</span>
                </label>`).join('') : '<p style="color:var(--light-muted);">لا توجد فصول مسجلة في المدرسة.</p>'}
                <hr style="border:none;border-top:1px solid var(--border);margin:16px 0;">
                <h4 style="margin-bottom:10px;">صلاحيات الامتحانات</h4>
                <label class="toggle-row"><input type="checkbox" id="teacherCanCreateExams" ${teacher.canCreateExams === true || teacher.examPermissions?.create === true ? 'checked' : ''}><span>إنشاء الامتحانات وإتاحتها</span></label>
                <label class="toggle-row"><input type="checkbox" id="teacherCanPublishExamResults" ${teacher.canPublishExamResults === true || teacher.examPermissions?.publishResults === true ? 'checked' : ''}><span>نشر النتائج بعد اعتماد الإدارة</span></label>`;
            document.getElementById('teacherClassesModal').dataset.teacherId = String(teacher.teacherId);
            openModal('teacherClassesModal');
        }

        async function saveTeacherClasses() {
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية تعيين فصول المعلمين' })) return;
            const modal = document.getElementById('teacherClassesModal');
            const teacherId = Number(modal.dataset.teacherId);
            const teacher = await dbOperation('teachers', 'readonly', store => store.get(teacherId));
            if (!teacher || teacher.schoolName !== currentUser?.schoolName) {
                showToast('تعذر العثور على المعلم في هذه المدرسة', 'error');
                return;
            }
            const classIds = [...document.querySelectorAll('#teacherClassesBody input[data-teacher-assigned-class]:checked')]
                .map(input => input.dataset.teacherAssignedClass);
            teacher.classIds = classIds;
            teacher.classes = classIds.map(id => classLabel(classById(id))).filter(Boolean).join(', ');
            teacher.canCreateExams = document.getElementById('teacherCanCreateExams')?.checked === true;
            teacher.canPublishExamResults = document.getElementById('teacherCanPublishExamResults')?.checked === true;
            teacher.examPermissions = {
                ...(teacher.examPermissions || {}),
                create: teacher.canCreateExams,
                publishResults: teacher.canPublishExamResults
            };
            const savedId = await dbOperation('teachers', 'readwrite', store => store.put(teacher));
            if (savedId !== teacher.teacherId) {
                showToast('تعذر حفظ فصول المعلم', 'error');
                return;
            }
            closeModal('teacherClassesModal');
            showToast('تم حفظ فصول المعلم وصلاحيات الامتحانات');
            await addAuditLog('UPDATE_TEACHER_ASSIGNMENTS', teacher.name, {
                classIds, canCreateExams: teacher.canCreateExams,
                canPublishExamResults: teacher.canPublishExamResults
            });
            await renderTeachers();
            await updateFilters();
        }

        function openAddTeacherModal() {
            document.getElementById('newTeacherName').value = '';
            document.getElementById('newTeacherSubject').value = '';
            document.getElementById('newTeacherPhone').value = '';
            document.getElementById('newTeacherEmail').value = '';
            document.getElementById('newTeacherUsername').value = '';
            document.getElementById('newTeacherPassword').value = '';
            openModal('addTeacherModal');
        }

        async function addNewTeacher() {
            if (!['system_manager', 'administrator'].includes(currentUser?.accountType)) {
                showToast('لا تملك صلاحية إضافة المعلمين', 'error');
                return;
            }
            const name = document.getElementById('newTeacherName').value.trim();
            const subject = document.getElementById('newTeacherSubject').value;
            const phone = document.getElementById('newTeacherPhone')?.value.trim() || '';
            const email = document.getElementById('newTeacherEmail')?.value.trim() || '';
            const usernameInput = document.getElementById('newTeacherUsername')?.value.trim() || '';
            const password = document.getElementById('newTeacherPassword')?.value || '';

            if (!name || !subject) {
                showToast('أدخل البيانات المطلوبة', 'error');
                return;
            }
            if (!isStrongPassword(password)) {
                showToast('أدخل كلمة مرور قوية: 8 أحرف على الأقل مع حرف ورقم ورمز', 'error');
                return;
            }

            const teacherRecord = { name, subject, phone, email, schoolName: currentUser.schoolName, schoolId: currentUser.schoolId || null };
            const teacherId = await dbOperation('teachers', 'readwrite', store => store.add(teacherRecord));
            try {
                await syncCurrentSchoolRecord('teachers', teacherId, { ...teacherRecord, teacherId });
            } catch (error) {
                console.warn('Teacher cloud sync was skipped', error);
            }

            const existingAccounts = await getAccountsForSchool(currentUser.schoolName);
            let username = usernameInput || `teacher.${teacherId}`;
            let suffix = 1;
            while (existingAccounts.some(account =>
                String(account.username || '').toLowerCase() === username.toLowerCase() && account.type === 'teacher')) {
                username = `${usernameInput || `teacher.${teacherId}`}${++suffix}`;
            }

            const passwordData = await hashPasswordPBKDF2(password);
            const account = createAccountData({
                name,
                username,
                type: 'teacher',
                ...passwordData
            });
            await dbOperation('accounts', 'readwrite', store => store.add({
                ...account,
                teacherId: Number(teacherId),
                phone,
                email,
                schoolName: currentUser.schoolName,
                schoolId: currentUser.schoolId || null
            }));

            closeModal('addTeacherModal');
            showToast(`تم إضافة المعلم وإنشاء حسابه — اسم المستخدم: ${username}`);
            await addAuditLog('CREATE_TEACHER', name, { subject, username });
            await addAuditLog('CREATE_ACCOUNT', username, { type: 'teacher' });
            renderTeachers();
            updateFilters();
        }

        const EXAM_TYPE_LABELS = {
            get monthly() { return window.i18n.t('exam.type.monthly'); },
            get midterm() { return window.i18n.t('exam.type.midterm'); },
            get final() { return window.i18n.t('exam.type.final'); },
            get practice() { return window.i18n.t('exam.type.practice'); }
        };
        const EXAM_ATTEMPT_STATUS_LABELS = {
            in_progress: 'قيد الحل',
            awaiting_grading: 'بانتظار تصحيح الأسئلة المقالية',
            awaiting_approval: 'بانتظار اعتماد الإدارة',
            approved: 'معتمدة بانتظار النشر',
            published: 'منشورة'
        };
        let examQuestionSequence = 0;
        let examTimerInterval = null;
        const submittingExamAttempts = new Set();

        async function openAddExamModal() {
            if (!requireRole('system_manager', 'administrator', 'teacher', { message: 'لا تملك صلاحية إنشاء امتحان' })) return;
            if (currentUser?.accountType === 'teacher' && !await teacherCanCreateExams()) {
                showToast('لم تمنحك الإدارة صلاحية إنشاء الامتحانات بعد', 'error');
                return;
            }
            await refreshSchoolClasses();
            let classes = [...schoolClassCache].sort(classSort);
            if (currentUser.accountType === 'teacher') {
                const teacher = await getTeacherRecord();
                classes = classes.filter(cls => teacherClassIds(teacher).includes(cls.classId));
            }
            if (!classes.length) {
                showToast(
                    currentUser.accountType === 'teacher'
                        ? 'لا يوجد فصل مُسند إليك لإنشاء امتحان'
                        : 'أضف فصلًا للمدرسة أولًا قبل إنشاء امتحان',
                    'warning'
                );
                return;
            }
            const classSelect = document.getElementById('newExamClass');
            classSelect.innerHTML = '<option value="">اختر الفصل</option>' + classes
                .map(cls => `<option value="${escapeHTML(cls.classId)}">${escapeHTML(classLabel(cls))}</option>`).join('');
            document.getElementById('newExamTitle').value = '';
            document.getElementById('newExamDuration').value = '30';
            document.getElementById('newExamStartDate').value = new Date().toISOString().slice(0, 10);
            document.getElementById('newExamEndDate').value = '';
            document.getElementById('newExamTargetMode').value = 'class';
            document.getElementById('newExamQuestions').innerHTML = '';
            examQuestionSequence = 0;
            document.getElementById('newExamSummary').textContent = '';
            await updateExamStudentTargets();
            addExamQuestion();
            openModal('createExamModal');
        }

        async function updateExamStudentTargets() {
            const classId = document.getElementById('newExamClass').value;
            const targetHost = document.getElementById('newExamStudentTargets');
            const subjectSelect = document.getElementById('newExamSubject');
            const students = (await getSchoolStudents()).filter(student => recordClassId(student) === classId);
            const mode = document.getElementById('newExamTargetMode').value;
            targetHost.dataset.studentCount = String(students.length);
            targetHost.innerHTML = mode === 'selected'
                ? students.map(student => `<label class="toggle-row" style="margin:4px;"><input type="checkbox" data-exam-target-student="${Number(student.studentId)}" onchange="updateExamSummary()"><span>${escapeHTML(student.name)} (${escapeHTML(student.studentCode || student.studentId)})</span></label>`).join('')
                    || '<p class="form-hint">لا يوجد طلاب مسجلون في هذا الفصل.</p>'
                : `<p class="form-hint">سيكون الامتحان متاحًا لكل الطلاب المسجلين في الفصل (${students.length} طالب).</p>`;
            let teachers = await getSchoolRecords('teachers');
            teachers = teachers.filter(teacher => (teacher.subject || teacher.subjects)
                && (!classId || teacherClassIds(teacher).includes(classId)));
            if (currentUser.accountType === 'teacher') {
                const teacher = await getTeacherRecord();
                teachers = teachers.filter(item => item.teacherId === teacher?.teacherId);
            }
            const subjects = [...new Set(teachers.flatMap(teacher => {
                const assigned = teacher.subjects ?? teacher.subject ?? '';
                return (Array.isArray(assigned) ? assigned : String(assigned).split(/[,،]/))
                    .map(subject => String(subject).trim()).filter(Boolean);
            }))];
            subjectSelect.innerHTML = '<option value="">اختر المادة</option>' + subjects
                .map(subject => `<option value="${escapeHTML(subject)}">${escapeHTML(subject)}</option>`).join('');
            updateExamSummary();
        }

        async function openScheduledExamModal() {
            if (!requireRole('system_manager', 'administrator', 'teacher', { message: 'لا تملك صلاحية تسجيل موعد امتحان' })) return;
            if (currentUser?.accountType === 'teacher' && !await teacherCanCreateExams()) {
                showToast('لم تمنحك الإدارة صلاحية إنشاء الامتحانات بعد', 'error');
                return;
            }
            await refreshSchoolClasses();
            let classes = [...schoolClassCache].sort(classSort);
            if (currentUser.accountType === 'teacher') {
                const teacher = await getTeacherRecord();
                classes = classes.filter(cls => teacherClassIds(teacher).includes(cls.classId));
            }
            if (!classes.length) {
                showToast('لا توجد فصول متاحة لتسجيل موعد امتحان', 'warning');
                return;
            }
            document.getElementById('scheduledExamTitle').value = '';
            document.getElementById('scheduledExamClass').innerHTML = '<option value="">اختر الفصل</option>' + classes
                .map(cls => `<option value="${escapeHTML(cls.classId)}">${escapeHTML(classLabel(cls))}</option>`).join('');
            document.getElementById('scheduledExamType').value = 'monthly';
            document.getElementById('scheduledExamSemester').value = '1';
            document.getElementById('scheduledExamDate').value = new Date().toISOString().slice(0, 10);
            document.getElementById('scheduledExamTime').value = '';
            document.getElementById('scheduledExamTargetMode').value = 'class';
            document.getElementById('scheduledExamInstructions').value = '';
            await updateScheduledExamTargets();
            openModal('scheduledExamModal');
        }

        async function updateScheduledExamTargets() {
            const classId = document.getElementById('scheduledExamClass').value;
            const targetHost = document.getElementById('scheduledExamStudentTargets');
            const subjectSelect = document.getElementById('scheduledExamSubject');
            const students = (await getSchoolStudents()).filter(student => recordClassId(student) === classId);
            targetHost.innerHTML = document.getElementById('scheduledExamTargetMode').value === 'selected'
                ? students.map(student => `<label class="toggle-row" style="margin:4px;"><input type="checkbox" data-scheduled-target-student="${Number(student.studentId)}"><span>${escapeHTML(student.name)} (${escapeHTML(student.studentCode || student.studentId)})</span></label>`).join('')
                    || '<p class="form-hint">لا يوجد طلاب مسجلون في هذا الفصل.</p>'
                : `<p class="form-hint">سيكون الموعد ظاهرًا لكل طلاب الفصل (${students.length} طالب).</p>`;
            let teachers = await getSchoolRecords('teachers');
            teachers = teachers.filter(teacher => (teacher.subject || teacher.subjects)
                && (!classId || teacherClassIds(teacher).includes(classId)));
            if (currentUser.accountType === 'teacher') {
                const teacher = await getTeacherRecord();
                teachers = teachers.filter(item => item.teacherId === teacher?.teacherId);
            }
            const subjects = [...new Set(teachers.flatMap(teacher => {
                const assigned = teacher.subjects ?? teacher.subject ?? '';
                return (Array.isArray(assigned) ? assigned : String(assigned).split(/[,،]/))
                    .map(subject => String(subject).trim()).filter(Boolean);
            }))];
            subjectSelect.innerHTML = '<option value="">اختر المادة</option>' + subjects
                .map(subject => `<option value="${escapeHTML(subject)}">${escapeHTML(subject)}</option>`).join('');
        }

        async function saveScheduledExam() {
            if (!requireRole('system_manager', 'administrator', 'teacher', { message: 'لا تملك صلاحية تسجيل موعد امتحان' })) return;
            if (currentUser?.accountType === 'teacher' && !await teacherCanCreateExams()) {
                showToast('لم تمنحك الإدارة صلاحية إنشاء الامتحانات بعد', 'error');
                return;
            }
            const title = document.getElementById('scheduledExamTitle').value.trim();
            const classId = document.getElementById('scheduledExamClass').value;
            const cls = classById(classId);
            const subject = document.getElementById('scheduledExamSubject').value;
            const date = document.getElementById('scheduledExamDate').value;
            const mode = document.getElementById('scheduledExamTargetMode').value;
            if (!title || !cls || !subject || !date) {
                showToast('أكمل اسم الامتحان والفصل والمادة والموعد', 'error');
                return;
            }
            if (currentUser.accountType === 'teacher') {
                const teacher = await getTeacherRecord();
                if (!teacherClassIds(teacher).includes(classId) || !teacherHasSubject(teacher, subject)) {
                    showToast('يمكنك تسجيل مواعيد فصولك وموادك المسندة فقط', 'error');
                    return;
                }
            }
            const studentIds = mode === 'selected'
                ? [...document.querySelectorAll('#scheduledExamStudentTargets [data-scheduled-target-student]:checked')]
                    .map(input => Number(input.dataset.scheduledTargetStudent))
                : [];
            if (mode === 'selected' && !studentIds.length) {
                showToast('حدد طالبًا واحدًا على الأقل أو اختر الفصل بالكامل', 'error');
                return;
            }
            if (mode === 'selected') {
                const classStudentIds = new Set((await getSchoolStudents())
                    .filter(student => recordClassId(student) === classId)
                    .map(student => Number(student.studentId)));
                if (studentIds.some(id => !classStudentIds.has(id))) {
                    showToast('قائمة الطلاب المستهدفين لا تطابق الفصل المحدد', 'error');
                    return;
                }
            }
            const { term } = await getCurrentTerm(currentUser.schoolName);
            const record = {
                title, subject, type: document.getElementById('scheduledExamType').value,
                semester: document.getElementById('scheduledExamSemester').value,
                termId: term.termId, termName: term.termName,
                classId, className: cls.className, stage: cls.stage, grade: cls.grade,
                date, time: document.getElementById('scheduledExamTime').value,
                instructions: document.getElementById('scheduledExamInstructions').value.trim(),
                studentIds, targetMode: mode, status: 'published',
                schoolName: currentUser.schoolName, schoolId: currentUser.schoolId || null,
                createdBy: { accountId: currentUser.accountId, type: currentUser.accountType, name: currentUser.name || currentUser.username },
                createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
            };
            const id = await dbOperation('exams', 'readwrite', store => store.add(record));
            if (id === null || id === undefined) {
                showToast('تعذر حفظ موعد الامتحان', 'error');
                return;
            }
            closeModal('scheduledExamModal');
            showToast('تم تسجيل موعد الامتحان');
            await addAuditLog('CREATE_SCHEDULED_EXAM', title, { examId: id, classId, subject });
            await renderExams();
        }

        function addExamQuestion() {
            const id = ++examQuestionSequence;
            document.getElementById('newExamQuestions').insertAdjacentHTML('beforeend', `
                <article class="page-card exam-question-editor" data-question-id="${id}" style="margin:12px 0;">
                    <div class="form-grid-2">
                        <div class="form-group">
                            <label>السؤال</label>
                            <textarea data-question-prompt rows="2" placeholder="اكتب السؤال" oninput="updateExamSummary()"></textarea>
                        </div>
                        <div class="form-group">
                            <label>نوع السؤال</label>
                            <select data-question-type onchange="updateExamQuestionEditor(this)">
                                <option value="mcq">اختيار من متعدد</option>
                                <option value="true_false">صح أو خطأ</option>
                                <option value="short">إجابة قصيرة</option>
                                <option value="essay">سؤال مقالي</option>
                            </select>
                            <label>الدرجة</label>
                            <input type="number" data-question-points min="0.5" step="0.5" value="1" oninput="updateExamSummary()">
                        </div>
                    </div>
                    <div data-question-options></div>
                    <button type="button" class="btn btn-danger btn-small" onclick="this.closest('.exam-question-editor').remove();updateExamSummary()">حذف السؤال</button>
                </article>`);
            updateExamQuestionEditor(document.querySelector(`.exam-question-editor[data-question-id="${id}"] [data-question-type]`));
        }

        function updateExamQuestionEditor(select) {
            const card = select.closest('.exam-question-editor');
            const host = card.querySelector('[data-question-options]');
            if (select.value === 'mcq') {
                host.innerHTML = `<div class="form-grid-2"><div class="form-group"><label>الاختيارات (اختيار في كل سطر)</label><textarea data-question-choices rows="3" placeholder="الاختيار الأول&#10;الاختيار الثاني"></textarea></div><div class="form-group"><label>الإجابة الصحيحة (اكتبها كما في الاختيارات)</label><input type="text" data-question-answer></div></div>`;
            } else if (select.value === 'true_false') {
                host.innerHTML = '<label>الإجابة الصحيحة</label><select data-question-answer><option value="true">صح</option><option value="false">خطأ</option></select>';
            } else if (select.value === 'short') {
                host.innerHTML = '<label>الإجابة المقبولة للتصحيح الآلي المبدئي</label><input type="text" data-question-answer><p class="form-hint">التصحيح الآلي يطابق الإجابة النصية بعد إزالة المسافات وتوحيد حالة الأحرف.</p>';
            } else {
                host.innerHTML = '<p class="form-hint">هذا السؤال يحتاج مراجعة المدرس وتحديد الدرجة يدويًا بعد التسليم.</p>';
            }
        }

        function updateExamSummary() {
            const title = document.getElementById('newExamTitle')?.value.trim() || 'امتحان جديد';
            const classId = document.getElementById('newExamClass')?.value;
            const cls = classById(classId);
            const subject = document.getElementById('newExamSubject')?.value || 'المادة';
            const duration = Number(document.getElementById('newExamDuration')?.value) || 0;
            const questionCards = [...document.querySelectorAll('#newExamQuestions .exam-question-editor')];
            const total = questionCards.reduce((sum, card) => sum + (Number(card.querySelector('[data-question-points]')?.value) || 0), 0);
            const selectedCount = document.querySelectorAll('#newExamStudentTargets [data-exam-target-student]:checked').length;
            const studentCount = Number(document.getElementById('newExamStudentTargets')?.dataset.studentCount) || 0;
            const mode = document.getElementById('newExamTargetMode')?.value;
            const host = document.getElementById('newExamSummary');
            const targetCount = mode === 'selected' ? selectedCount : studentCount;
            if (host) host.textContent = `${title} · ${classLabel(cls) || 'الفصل غير محدد'} · ${subject} · المدة ${duration} دقيقة · عدد الطلاب المستهدفين ${targetCount} · الدرجة الكاملة ${total}`;
        }

        function collectExamQuestions() {
            return [...document.querySelectorAll('#newExamQuestions .exam-question-editor')].map((card, index) => {
                const type = card.querySelector('[data-question-type]').value;
                const prompt = card.querySelector('[data-question-prompt]').value.trim();
                const points = Number(card.querySelector('[data-question-points]').value);
                const choices = type === 'mcq' ? card.querySelector('[data-question-choices]').value.split(/\r?\n/).map(value => value.trim()).filter(Boolean) : [];
                const answer = type === 'essay' ? null : card.querySelector('[data-question-answer]')?.value.trim();
                return { id: String(index + 1), type, prompt, points, choices, answer };
            });
        }

        async function saveNewExam(status) {
            if (!requireRole('system_manager', 'administrator', 'teacher', { message: 'لا تملك صلاحية إنشاء امتحان' })) return;
            if (currentUser?.accountType === 'teacher' && !await teacherCanCreateExams()) {
                showToast('لم تمنحك الإدارة صلاحية إنشاء الامتحانات بعد', 'error');
                return;
            }
            const title = document.getElementById('newExamTitle').value.trim();
            const classId = document.getElementById('newExamClass').value;
            const cls = classById(classId);
            const subject = document.getElementById('newExamSubject').value;
            const duration = Number(document.getElementById('newExamDuration').value);
            const startDate = document.getElementById('newExamStartDate').value;
            const endDate = document.getElementById('newExamEndDate').value;
            const questions = collectExamQuestions();
            if (!title || !cls || !subject || !Number.isInteger(duration) || duration < 1 || duration > 300 || !questions.length) {
                showToast('أكمل اسم الامتحان والفصل والمادة والمدة وأضف سؤالًا واحدًا على الأقل', 'error');
                return;
            }
            if (endDate && startDate && endDate < startDate) {
                showToast('آخر موعد للحل يجب ألا يسبق تاريخ إتاحة الامتحان', 'error');
                return;
            }
            if (currentUser.accountType === 'teacher') {
                const teacher = await getTeacherRecord();
                if (!(await teacherCanAccessClass(classId)) || !teacher || !teacherHasSubject(teacher, subject)) {
                    showToast('يمكنك إنشاء امتحان لفصولك ومادتك المسندة فقط', 'error');
                    return;
                }
            }
            for (const question of questions) {
                if (!question.prompt || !Number.isFinite(question.points) || question.points <= 0
                    || question.type === 'mcq' && (question.choices.length < 2 || !question.choices.includes(question.answer))
                    || question.type !== 'essay' && !question.answer) {
                    showToast('تحقق من نص كل سؤال ودرجته وإجابته الصحيحة واختياراته', 'error');
                    return;
                }
            }
            const mode = document.getElementById('newExamTargetMode').value;
            const studentIds = mode === 'selected'
                ? [...document.querySelectorAll('#newExamStudentTargets [data-exam-target-student]:checked')].map(input => Number(input.dataset.examTargetStudent))
                : [];
            if (mode === 'selected' && !studentIds.length) {
                showToast('حدد طالبًا واحدًا على الأقل أو اختر الفصل بالكامل', 'error');
                return;
            }
            if (mode === 'selected') {
                const classStudentIds = new Set((await getSchoolStudents())
                    .filter(student => recordClassId(student) === classId)
                    .map(student => Number(student.studentId)));
                if (studentIds.some(id => !classStudentIds.has(id))) {
                    showToast('قائمة الطلاب المستهدفين لا تطابق الفصل المحدد', 'error');
                    return;
                }
            }
            const { term } = await getCurrentTerm(currentUser.schoolName);
            const record = {
                title, subject, type: document.getElementById('newExamType').value,
                semester: document.getElementById('newExamSemester').value,
                termId: term.termId, termName: term.termName,
                classId, className: cls.className, stage: cls.stage, grade: cls.grade,
                durationMinutes: duration, startDate: startDate || null, endDate: endDate || null,
                date: startDate || endDate || '', questions,
                maxGrade: questions.reduce((sum, question) => sum + question.points, 0),
                studentIds, targetMode: mode, status,
                schoolName: currentUser.schoolName, schoolId: currentUser.schoolId || null,
                createdBy: { accountId: currentUser.accountId, type: currentUser.accountType, name: currentUser.name || currentUser.username },
                createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
            };
            const examId = await dbOperation('exams', 'readwrite', store => store.add(record));
            if (examId === null || examId === undefined) {
                showToast('تعذر حفظ الامتحان', 'error');
                return;
            }
            closeModal('createExamModal');
            showToast(status === 'published' ? 'تم نشر الامتحان للطلاب' : 'تم حفظ الامتحان كمسودة');
            await addAuditLog('CREATE_ELECTRONIC_EXAM', title, { examId, classId, subject, status });
            await renderExams();
        }

        async function setExamStatus(examId, status) {
            if (!requireRole('system_manager', 'administrator', 'teacher', { message: 'لا تملك صلاحية إدارة الامتحان' })) return;
            const exam = await dbOperation('exams', 'readonly', store => store.get(Number(examId)));
            if (!exam || exam.schoolName !== currentUser?.schoolName || !Array.isArray(exam.questions)) {
                showToast('الامتحان غير موجود', 'error');
                return;
            }
            if (!await canManageExamRecord(exam)) {
                showToast('لا يمكنك إدارة هذا الامتحان', 'error');
                return;
            }
            if (status === 'published' && !exam.questions.length) {
                showToast('أضف الأسئلة قبل نشر الامتحان', 'error');
                return;
            }
            exam.status = status;
            exam.updatedAt = new Date().toISOString();
            const saved = await dbOperation('exams', 'readwrite', store => store.put(exam));
            if (saved !== exam.id) {
                showToast('تعذر تحديث حالة الامتحان', 'error');
                return;
            }
            showToast(status === 'published' ? 'تم نشر الامتحان' : status === 'closed' ? 'تم إغلاق الامتحان' : 'تم تحديث حالة الامتحان');
            await renderExams();
        }

        async function previewExam(examId) {
            const exam = await dbOperation('exams', 'readonly', store => store.get(Number(examId)));
            if (!exam || !await canManageExamRecord(exam)) {
                showToast('لا تملك صلاحية معاينة هذا الامتحان', 'error');
                return;
            }
            const questions = Array.isArray(exam.questions) ? exam.questions : [];
            const details = questions.length
                ? questions.map((question, index) => `${index + 1}. ${question.prompt} (${question.points} درجة)`).join('\n')
                : (exam.instructions || exam.note || 'لا توجد أسئلة إلكترونية مضافة لهذا الامتحان.');
            alert(`${exam.title || exam.subject || 'امتحان'}\n${exam.subject || ''}\nالدرجة الكاملة: ${exam.maxGrade || '—'}\n\n${details}`);
        }

        async function deleteExam(examId) {
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية حذف الامتحان' })) return;
            const exam = await dbOperation('exams', 'readonly', store => store.get(Number(examId)));
            if (!exam || exam.schoolName !== currentUser?.schoolName) {
                showToast('الامتحان غير موجود', 'error');
                return;
            }
            if (!confirm(`سيُحذف الامتحان «${exam.title || exam.subject}». لا يمكن التراجع عن ذلك. هل تريد المتابعة؟`)) return;
            await dbOperation('exams', 'readwrite', store => store.delete(Number(examId)));
            await addAuditLog('DELETE_EXAM', exam.title || exam.subject, { examId: Number(examId) });
            showToast('تم حذف الامتحان');
            await renderExams();
        }

        async function renderExams() {
            const grid = document.getElementById('examsGrid');
            const overview = document.getElementById('examOverview');
            const workspaceGuide = document.getElementById('examWorkspaceGuide');
            const title = document.getElementById('examsPageTitle');
            const subtitle = document.getElementById('examsPageSubtitle');
            const resultsSection = document.getElementById('examResultsSection');
            const classFilter = document.getElementById('examClassFilter');
            const parentStudentCard = document.getElementById('parentExamStudentCard');
            const parentStudentSelect = document.getElementById('parentExamStudent');
            const attemptsSection = document.getElementById('examAttemptsSection');
            const isParent = currentUser?.accountType === 'parent';
            renderExamWorkspaceGuide(workspaceGuide, currentUser?.accountType);
            grid.innerHTML = '<div class="empty-state"><div class="icon">📝</div><p>جارٍ تحميل الامتحانات والنتائج…</p></div>';
            overview.innerHTML = '<div class="page-card" style="margin-bottom:18px;"><strong>الامتحانات والنتائج</strong><p class="form-hint" style="margin-top:8px;">يتم تجهيز بيانات الصفحة الآن.</p></div>';
            await refreshSchoolClasses();
            if (isParent) {
                title.textContent = 'امتحانات ونتائج أبنائي';
                subtitle.textContent = 'تظهر النتيجة هنا فقط بعد مراجعتها واعتمادها ونشرها من المدرسة.';
                overview.innerHTML = '';
                resultsSection.style.display = 'none';
                document.getElementById('addExamBtn').style.display = 'none';
                document.getElementById('addScheduledExamBtn').style.display = 'none';
                classFilter.style.display = 'none';
                attemptsSection.style.display = 'none';
                const children = await getParentChildren();
                parentStudentCard.style.display = children.length > 1 ? '' : 'none';
                const rememberedStudent = parentStudentSelect.value || (getSelectedChildId() ? String(getSelectedChildId()) : '');
                parentStudentSelect.innerHTML = '<option value="">اختر الطالب</option>' + children.map(student =>
                    `<option value="${Number(student.studentId)}">${escapeHTML(student.name)} — ${escapeHTML(student.studentCode || student.studentId)}</option>`).join('');
                if (children.length === 1) parentStudentSelect.value = String(children[0].studentId);
                else if (children.some(student => String(student.studentId) === rememberedStudent)) parentStudentSelect.value = rememberedStudent;
                const child = children.find(student => String(student.studentId) === parentStudentSelect.value);
                if (!children.length) {
                    grid.innerHTML = '<div class="empty-state"><div class="icon">👨‍🎓</div><p>لا يوجد طالب مرتبط بحساب ولي الأمر حتى الآن. اطلب من إدارة المدرسة ربط حسابك بملف الطالب.</p></div>';
                    document.getElementById('examTakingPanel').innerHTML = '';
                    return;
                }
                await renderParentElectronicExams(child, grid);
                return;
            }

            const isTeacher = currentUser?.accountType === 'teacher';
            title.textContent = isTeacher ? 'امتحاناتي ونتائج فصولي' : 'إدارة الامتحانات والنتائج';
            subtitle.textContent = isTeacher
                ? 'تظهر لك الفصول والمواد المسندة إليك فقط. ترسل النتائج للإدارة لاعتمادها قبل نشرها.'
                : 'إنشاء الامتحانات ومراجعة التصحيح واعتماد النتائج ثم نشرها لأولياء الأمور.';
            document.getElementById('addExamBtn').style.display = !isTeacher || await teacherCanCreateExams() ? '' : 'none';
            document.getElementById('addScheduledExamBtn').style.display = !isTeacher || await teacherCanCreateExams() ? '' : 'none';
            parentStudentCard.style.display = 'none';
            classFilter.style.display = '';
            attemptsSection.style.display = '';
            let allowedClasses = [...schoolClassCache].sort(classSort);
            if (currentUser?.accountType === 'teacher') {
                const teacher = await getTeacherRecord();
                allowedClasses = allowedClasses.filter(cls => teacherClassIds(teacher).includes(cls.classId));
            }
            const previousClassId = classFilter.value;
            classFilter.innerHTML = '<option value="">كل الفصول</option>' + allowedClasses.map(cls =>
                `<option value="${escapeHTML(cls.classId)}">${escapeHTML(classLabel(cls))}</option>`).join('');
            classFilter.value = allowedClasses.some(cls => cls.classId === previousClassId) ? previousClassId : '';
            const typeFilter = document.getElementById('examTypeFilter')?.value || 'all';
            let items = (await dbOperation('exams', 'readonly', store => store.getAll()) || [])
                .filter(exam => exam.schoolName === currentUser?.schoolName
                    && (!classFilter.value || inClass(exam, classFilter.value))
                    && (typeFilter === 'all' || exam.type === typeFilter));
            if (currentUser?.accountType === 'teacher') {
                const teacher = await getTeacherRecord();
                items = items.filter(exam => teacherClassIds(teacher).includes(exam.classId)
                    && teacherHasSubject(teacher, exam.subject));
            }
            items.sort((a, b) => String(a.startDate || a.date || '').localeCompare(String(b.startDate || b.date || '')));
            const allAttempts = (await dbOperation('examAttempts', 'readonly', store => store.getAll()) || [])
                .filter(attempt => attempt.schoolName === currentUser?.schoolName);
            const scopedAttempts = allAttempts.filter(attempt => items.some(item => Number(item.id) === Number(attempt.examId)));
            const awaitingGrading = scopedAttempts.filter(item => item.status === 'awaiting_grading').length;
            const awaitingApproval = scopedAttempts.filter(item => item.status === 'awaiting_approval').length;
            const publishedResults = scopedAttempts.filter(item => item.status === 'published').length;
            overview.innerHTML = `<div class="stats-grid" style="margin:0 0 18px;">
                <div class="stat-card"><div class="stat-value">${items.length}</div><div class="stat-label">${isTeacher ? 'امتحاناتي' : 'كل الامتحانات'}</div></div>
                <div class="stat-card warning"><div class="stat-value">${awaitingGrading}</div><div class="stat-label">تحتاج تصحيحًا</div></div>
                <div class="stat-card warning"><div class="stat-value">${awaitingApproval}</div><div class="stat-label">بانتظار الاعتماد</div></div>
                <div class="stat-card success"><div class="stat-value">${publishedResults}</div><div class="stat-label">نتائج منشورة</div></div>
            </div>`;
            grid.innerHTML = items.length ? items.map(exam => {
                const electronic = Array.isArray(exam.questions);
                const statusLabel = { draft: 'مسودة', published: 'منشور', closed: 'مغلق' }[exam.status] || (electronic ? 'مسودة' : 'موعد مسجل');
                return `<article class="page-card">
                    <h3>${escapeHTML(exam.title || exam.subject || 'امتحان')}</h3>
                    <p>${escapeHTML(exam.subject || '—')} · ${escapeHTML(classLabel(classById(exam.classId)) || exam.className || 'الفصل غير محدد')}</p>
                    <p class="form-hint">${escapeHTML(EXAM_TYPE_LABELS[exam.type] || exam.type || 'امتحان')} · ${escapeHTML(exam.startDate || exam.date || 'الموعد غير محدد')}${exam.endDate ? ` – ${escapeHTML(exam.endDate)}` : ''}${exam.time ? ` · ${escapeHTML(exam.time)}` : ''} · الحالة: ${statusLabel}</p>
                    ${electronic ? `<p class="form-hint">المدة: ${Number(exam.durationMinutes) || '—'} دقيقة · الدرجة: ${Number(exam.maxGrade) || 0} · ${exam.targetMode === 'selected' ? `${exam.studentIds?.length || 0} طالب محدد` : 'الفصل بالكامل'}</p>
                        ${exam.status === 'draft' ? `<button type="button" class="btn btn-primary btn-small" onclick="setExamStatus(${Number(exam.id)},'published')">نشر الامتحان</button>` : ''}
                        ${exam.status === 'published' ? `<button type="button" class="btn btn-secondary btn-small" onclick="setExamStatus(${Number(exam.id)},'closed')">إغلاق الامتحان</button>` : ''}
                        <button type="button" class="btn btn-secondary btn-small" onclick="previewExam(${Number(exam.id)})">معاينة</button>
                    ` : `<p class="form-hint">${escapeHTML(exam.instructions || exam.note || '')}</p>
                        <p class="form-hint">${exam.targetMode === 'selected' ? `${exam.studentIds?.length || 0} طالب محدد` : 'الفصل بالكامل'}</p>`}
                    ${['system_manager', 'administrator'].includes(currentUser?.accountType) ? `<button type="button" class="btn btn-danger btn-small" onclick="deleteExam(${Number(exam.id)})">حذف</button>` : ''}
                </article>`;
            }).join('') : !allowedClasses.length
                ? `<div class="empty-state"><div class="icon">🏫</div>
                    <p>${currentUser?.accountType === 'teacher'
                        ? 'لا توجد فصول مُسندة إليك لعرض امتحاناتها.'
                        : 'لا توجد فصول في المدرسة بعد، لذلك لا توجد امتحانات لعرضها.'}</p>
                    ${['system_manager', 'administrator'].includes(currentUser?.accountType)
                        ? '<button type="button" class="btn btn-primary btn-small" onclick="showPage(\'classes\')">إضافة فصل للمدرسة</button>'
                        : ''}
                </div>`
                : '<div class="empty-state"><div class="icon">📝</div><p>لا توجد امتحانات مسجلة ضمن هذه الفترة. أضف امتحانًا أو تحقق من الفصل المحدد.</p></div>';
            await renderExamResultsList(scopedAttempts, items, isTeacher);
            await renderTeacherExamAttempts();
        }

        function renderExamWorkspaceGuide(host, role) {
            if (!host) return;
            const manager = ['system_manager', 'administrator'].includes(role);
            if (role === 'parent') {
                host.innerHTML = `<article class="page-card"><h3>📅 الامتحانات القادمة</h3><p class="form-hint">مواعيد امتحانات أبنائك والمواد المطلوبة تظهر هنا.</p></article>
                    <article class="page-card"><h3>📋 الامتحانات السابقة</h3><p class="form-hint">تُعرض حالة كل امتحان: مكتمل، قيد المراجعة أو منشور.</p></article>
                    <article class="page-card"><h3>🏆 نتائج أبنائي</h3><p class="form-hint">الدرجة والنسبة والتقدير تظهر فقط بعد اعتماد المدرسة للنتيجة.</p></article>
                    <article class="page-card"><h3>🔔 إشعارات النتائج</h3><p class="form-hint">سيصلك إشعار تلقائي عند نشر نتيجة جديدة.</p></article>`;
                return;
            }
            if (role === 'teacher') {
                host.innerHTML = `<article class="page-card"><h3>📚 امتحاناتي</h3><p class="form-hint">تظهر لك امتحانات المواد والفصول المسندة إليك فقط.</p></article>
                    <article class="page-card"><h3>✍️ يحتاج تصحيحًا</h3><p class="form-hint">راجع الإجابات المقالية وأدخل درجات الطلاب ثم أرسلها للإدارة.</p></article>
                    <article class="page-card"><h3>👥 الحضور والنتائج</h3><p class="form-hint">تابع حضور الطلاب ونتائج الفصول التي تدرسها.</p></article>
                    <article class="page-card"><h3>📈 تقارير الفصول</h3><p class="form-hint">متوسط الدرجات ونسب النجاح تظهر هنا بعد نشر النتائج.</p></article>`;
                return;
            }
            host.innerHTML = `<article class="page-card"><h3>📝 إنشاء وإدارة الامتحانات</h3><p class="form-hint">حدّد المرحلة والصف والفصل والمادة والموعد والمدة والدرجة والأسئلة.</p>${manager ? '<button type="button" class="btn btn-primary btn-small" onclick="openAddExamModal()">إنشاء امتحان</button>' : ''}</article>
                <article class="page-card"><h3>✍️ التصحيح</h3><p class="form-hint">تابع الامتحانات التي تحتاج تصحيحاً والمراجعة قبل اعتماد النتائج.</p></article>
                <article class="page-card"><h3>✅ اعتماد ونشر النتائج</h3><p class="form-hint">لا تظهر النتيجة لولي الأمر قبل اعتمادها ونشرها من الإدارة.</p></article>
                <article class="page-card"><h3>📊 التقارير والإحصائيات</h3><p class="form-hint">متوسط الدرجات ونسب النجاح والرسوب ومقارنة الفصول.</p></article>`;
        }

        async function renderExamResultsList(attempts, exams, isTeacher) {
            const section = document.getElementById('examResultsSection');
            const list = document.getElementById('examResultsList');
            const title = document.getElementById('examResultsTitle');
            section.style.display = '';
            title.textContent = isTeacher ? 'نتائج طلاب فصولي' : 'النتائج المنشورة وتقارير الأداء';
            const publishedAttempts = attempts.filter(attempt => attempt.status === 'published');
            const paperExams = exams.filter(exam => !Array.isArray(exam.questions));
            const paperExamIds = new Set(paperExams.map(exam => String(exam.id)));
            const paperGrades = paperExamIds.size
                ? (await dbOperation('grades', 'readonly', store => store.getAll()) || [])
                    .filter(record => record.schoolName === currentUser?.schoolName
                        && record.status === 'published'
                        && paperExamIds.has(String(record.examId || record.assessmentId || '')))
                : [];
            const published = [
                ...publishedAttempts.map(attempt => ({
                    studentName: attempt.studentName,
                    examId: Number(attempt.examId),
                    subject: attempt.subject,
                    score: Number(attempt.score),
                    maxGrade: Number(attempt.maxGrade)
                })),
                ...paperGrades.map(record => ({
                    studentName: record.studentName,
                    examId: Number(record.examId || record.assessmentId),
                    subject: record.subject,
                    score: Number(record.grade),
                    maxGrade: Number(record.maxGrade)
                }))
            ];
            if (!published.length) {
                list.innerHTML = '<p class="form-hint">لا توجد نتائج منشورة بعد. تمر النتيجة بالتصحيح ثم الاعتماد قبل أن تظهر لولي الأمر.</p>';
                return;
            }
            const percentages = published.map(item => item.maxGrade ? (item.score / item.maxGrade) * 100 : 0);
            const average = percentages.reduce((sum, value) => sum + value, 0) / percentages.length;
            const success = percentages.filter(value => value >= 50).length;
            list.innerHTML = `<p class="form-hint">متوسط النتائج: ${average.toFixed(1)}% · نسبة النجاح: ${((success / published.length) * 100).toFixed(1)}%</p>
                <div style="overflow-x:auto;"><table class="data-table"><thead><tr><th>الطالب</th><th>الامتحان / المادة</th><th>الدرجة</th><th>النسبة</th><th>الحالة</th></tr></thead><tbody>${published.map(attempt => {
                    const exam = exams.find(item => Number(item.id) === Number(attempt.examId));
                    const percent = attempt.maxGrade ? (attempt.score / attempt.maxGrade) * 100 : 0;
                    return `<tr><td>${escapeHTML(attempt.studentName || '—')}</td><td>${escapeHTML(exam?.title || attempt.subject || 'امتحان')} · ${escapeHTML(attempt.subject || '')}</td><td>${attempt.score}/${attempt.maxGrade}</td><td>${percent.toFixed(1)}%</td><td>منشورة</td></tr>`;
                }).join('')}</tbody></table></div>`;
        }

        async function renderParentElectronicExams(student, container = document.getElementById('examsGrid')) {
            if (!student) {
                container.innerHTML = '<div class="empty-state"><p>اختر الطالب المرتبط بحساب ولي الأمر لعرض امتحاناته.</p></div>';
                document.getElementById('examTakingPanel').innerHTML = '';
                return;
            }
            await refreshSchoolClasses();
            const classId = recordClassId(student);
            const allSchoolExams = (await dbOperation('exams', 'readonly', store => store.getAll()) || [])
                .filter(exam => exam.schoolName === currentUser.schoolName && inClass(exam, classId));
            const attempts = (await dbOperation('examAttempts', 'readonly', store => store.getAll()) || [])
                .filter(attempt => attempt.schoolName === currentUser.schoolName
                    && Number(attempt.studentId) === Number(student.studentId)
                    && String(attempt.parentAccountId) === String(currentUser.accountId));
            const exams = allSchoolExams
                .filter(exam => exam.schoolName === currentUser.schoolName
                    && (exam.status === 'published' || attempts.some(attempt => Number(attempt.examId) === Number(exam.id)))
                    && Array.isArray(exam.questions) && inClass(exam, classId)
                    && (!Array.isArray(exam.studentIds) || !exam.studentIds.length || exam.studentIds.includes(Number(student.studentId)))
                    && (document.getElementById('examTypeFilter').value === 'all' || exam.type === document.getElementById('examTypeFilter').value));
            const today = new Date().toISOString().slice(0, 10);
            const publishedAttempts = attempts.filter(attempt => attempt.status === 'published');
            const parentVisibleExams = allSchoolExams.filter(exam => (exam.status === 'published'
                    || attempts.some(attempt => Number(attempt.examId) === Number(exam.id)))
                && (!Array.isArray(exam.studentIds) || !exam.studentIds.length || exam.studentIds.includes(Number(student.studentId))));
            const upcoming = parentVisibleExams.filter(exam => !exam.endDate || exam.endDate >= today).length;
            const average = publishedAttempts.length
                ? publishedAttempts.reduce((sum, attempt) => sum + (attempt.maxGrade ? (Number(attempt.score) / Number(attempt.maxGrade)) * 100 : 0), 0) / publishedAttempts.length
                : 0;
            document.getElementById('examOverview').innerHTML = `<div class="stats-grid" style="margin:0 0 18px;">
                <div class="stat-card"><div class="stat-value">${upcoming}</div><div class="stat-label">امتحانات قادمة أو متاحة</div></div>
                <div class="stat-card"><div class="stat-value">${attempts.filter(item => ['awaiting_grading', 'awaiting_approval', 'approved'].includes(item.status)).length}</div><div class="stat-label">نتائج قيد المراجعة</div></div>
                <div class="stat-card success"><div class="stat-value">${publishedAttempts.length}</div><div class="stat-label">نتائج منشورة</div></div>
                <div class="stat-card"><div class="stat-value">${publishedAttempts.length ? average.toFixed(1) + '%' : '—'}</div><div class="stat-label">متوسط نتائج ${escapeHTML(student.name)}</div></div>
            </div>`;
            const electronicCards = exams.map(exam => {
                const attempt = attempts.find(item => Number(item.examId) === Number(exam.id));
                const canStart = (!exam.startDate || exam.startDate <= today) && (!exam.endDate || exam.endDate >= today);
                const resultText = attempt?.status === 'published'
                    ? `<p class="absence-badge normal">النتيجة المنشورة: ${Number(attempt.score)}/${Number(attempt.maxGrade)}</p>`
                    : attempt ? `<p class="form-hint">${escapeHTML(EXAM_ATTEMPT_STATUS_LABELS[attempt.status] || 'تم استلام المحاولة')}</p>` : '';
                const startButton = !attempt && canStart
                    ? `<button type="button" class="btn btn-primary btn-small" onclick="startStudentExam(${Number(exam.id)},${Number(student.studentId)})">ابدأ الامتحان باسم ${escapeHTML(student.name)}</button>`
                    : attempt?.status === 'in_progress'
                        ? `<button type="button" class="btn btn-primary btn-small" onclick="resumeStudentExam(${Number(attempt.id)})">استكمال الامتحان</button>`
                        : !attempt && !canStart ? '<p class="form-hint">موعد بدء الامتحان لم يبدأ أو انتهى وقت إتاحته.</p>' : '';
                return `<article class="page-card"><h3>${escapeHTML(exam.title)}</h3>
                    <p>${escapeHTML(exam.subject)} · ${escapeHTML(classLabel(classById(classId)) || student.className || '')}</p>
                    <p class="form-hint">${escapeHTML(EXAM_TYPE_LABELS[exam.type] || exam.type)} · ${Number(exam.durationMinutes)} دقيقة · الدرجة الكاملة ${Number(exam.maxGrade)}</p>
                    <p class="form-hint">الطالب: ${escapeHTML(student.name)} · ${escapeHTML(student.studentCode || student.studentId)}</p>
                    ${resultText}${startButton}</article>`;
            }).join('');
            const scheduled = allSchoolExams.filter(exam => !Array.isArray(exam.questions)
                && exam.status !== 'draft'
                && (!Array.isArray(exam.studentIds) || !exam.studentIds.length || exam.studentIds.includes(Number(student.studentId)))
                && (document.getElementById('examTypeFilter').value === 'all' || exam.type === document.getElementById('examTypeFilter').value));
            const grades = (await dbOperation('grades', 'readonly', store => store.getAll()) || [])
                .filter(record => Number(record.studentId) === Number(student.studentId)
                    && record.schoolName === currentUser.schoolName && record.status !== 'draft');
            const scheduledCards = scheduled.map(exam => {
                const result = grades.find(record => String(record.examId || record.assessmentId || '') === String(exam.id));
                const date = exam.date || exam.startDate || '';
                return `<article class="page-card"><h3>${escapeHTML(exam.title || exam.subject || 'امتحان')}</h3>
                    <p>${escapeHTML(exam.subject || '')} · ${escapeHTML(EXAM_TYPE_LABELS[exam.type] || exam.type || 'امتحان')}</p>
                    <p class="form-hint">${escapeHTML(date || 'الموعد غير محدد')} ${escapeHTML(exam.time || '')}</p>
                    ${exam.instructions || exam.note ? `<p>${escapeHTML(exam.instructions || exam.note)}</p>` : ''}
                    ${result ? `<p class="absence-badge normal">النتيجة المنشورة: ${escapeHTML(String(result.grade ?? '—'))}/${escapeHTML(String(result.maxGrade ?? '—'))}</p>` : '<p class="form-hint">لم تُنشر نتيجة مرتبطة بهذا الامتحان بعد.</p>'}
                </article>`;
            }).join('');
            container.innerHTML = electronicCards || scheduledCards
                ? `${electronicCards}${scheduledCards}`
                : '<div class="empty-state"><p>لا توجد امتحانات منشورة أو مسجلة لهذا الطالب حاليًا.</p></div>';
            const activeAttempt = attempts.find(attempt => attempt.status === 'in_progress');
            if (activeAttempt) {
                const activeExam = allSchoolExams.find(item => Number(item.id) === Number(activeAttempt.examId)
                    && Array.isArray(item.questions));
                if (activeExam) await renderExamTakingPanel(activeAttempt, activeExam, student);
            } else {
                document.getElementById('examTakingPanel').innerHTML = '';
            }
        }

        async function startStudentExam(examId, studentId) {
            if (currentUser?.accountType !== 'parent') return;
            const childIds = await getParentStudentIds();
            if (!childIds.has(Number(studentId))) {
                showToast('هذا الطالب غير مرتبط بحساب ولي الأمر', 'error');
                return;
            }
            const student = (await getParentChildren()).find(item => Number(item.studentId) === Number(studentId));
            const exam = await dbOperation('exams', 'readonly', store => store.get(Number(examId)));
            if (!student || !exam || exam.schoolName !== currentUser.schoolName || exam.status !== 'published'
                || !Array.isArray(exam.questions) || !inClass(exam, recordClassId(student))
                || Array.isArray(exam.studentIds) && exam.studentIds.length && !exam.studentIds.includes(Number(studentId))) {
                showToast('الامتحان غير متاح لهذا الطالب', 'error');
                return;
            }
            const today = new Date().toISOString().slice(0, 10);
            if (exam.startDate && exam.startDate > today || exam.endDate && exam.endDate < today) {
                showToast('الامتحان خارج فترة الإتاحة', 'error');
                return;
            }
            const attempts = (await dbOperation('examAttempts', 'readonly', store => store.getAll()) || [])
                .filter(item => Number(item.examId) === Number(exam.id) && Number(item.studentId) === Number(student.studentId)
                    && item.schoolName === currentUser.schoolName);
            const existing = attempts[0];
            if (existing?.status === 'in_progress') return resumeStudentExam(existing.id);
            if (existing) {
                showToast('تم تسجيل محاولة لهذا الطالب، ولا يمكن بدء محاولة أخرى', 'warning');
                return;
            }
            if (!confirm(`سيبدأ ${student.name} (${student.studentCode || student.studentId}) الامتحان الآن. هل تؤكد؟`)) return;
            const startedAt = new Date();
            const attempt = {
                examId: Number(exam.id), studentId: Number(student.studentId), studentName: student.name,
                studentCode: student.studentCode || null, parentAccountId: currentUser.accountId,
                schoolName: currentUser.schoolName, schoolId: currentUser.schoolId || null,
                classId: exam.classId, subject: exam.subject, questionIds: exam.questions.map(question => String(question.id)), answers: {},
                status: 'in_progress', startedAt: startedAt.toISOString(),
                expiresAt: new Date(startedAt.getTime() + Number(exam.durationMinutes) * 60000).toISOString()
            };
            let created;
            try {
                created = await createExamAttemptOnce(attempt);
            } catch (error) {
                console.error('Unable to create exam attempt', error);
                showToast('تعذر بدء محاولة الامتحان', 'error');
                return;
            }
            if (created.existing) {
                if (created.existing.status === 'in_progress'
                    && String(created.existing.parentAccountId) === String(currentUser.accountId)) {
                    return resumeStudentExam(created.existing.id);
                }
                showToast('تم تسجيل محاولة لهذا الطالب، ولا يمكن بدء محاولة أخرى', 'warning');
                return;
            }
            attempt.id = created.id;
            await renderExamTakingPanel(attempt, exam, student);
            await renderExams();
        }

        function createExamAttemptOnce(attempt) {
            return new Promise((resolve, reject) => {
                if (!db) {
                    reject(new Error('Exam database is not initialized'));
                    return;
                }
                const transaction = db.transaction(['examAttempts'], 'readwrite');
                const store = transaction.objectStore('examAttempts');
                let outcome;
                const request = store.getAll();
                request.onsuccess = () => {
                    const existing = request.result.find(item => Number(item.examId) === Number(attempt.examId)
                        && Number(item.studentId) === Number(attempt.studentId)
                        && item.schoolName === attempt.schoolName);
                    if (existing) {
                        outcome = { existing };
                        return;
                    }
                    const addRequest = store.add(attempt);
                    addRequest.onsuccess = () => { outcome = { id: addRequest.result }; };
                };
                transaction.oncomplete = () => {
                    if (outcome?.id !== undefined) {
                        void mirrorCacheWriteToFirebase('examAttempts', outcome.id);
                    }
                    resolve(outcome || {});
                };
                transaction.onerror = () => reject(transaction.error || new Error('Exam attempt transaction failed'));
                transaction.onabort = () => reject(transaction.error || new Error('Exam attempt transaction was aborted'));
            });
        }

        async function resumeStudentExam(attemptId) {
            const attempt = await dbOperation('examAttempts', 'readonly', store => store.get(Number(attemptId)));
            if (!attempt || attempt.schoolName !== currentUser?.schoolName || attempt.parentAccountId !== currentUser?.accountId
                || attempt.status !== 'in_progress') {
                showToast('المحاولة غير متاحة', 'error');
                return;
            }
            const [exam, student] = await Promise.all([
                dbOperation('exams', 'readonly', store => store.get(Number(attempt.examId))),
                (await getParentChildren()).find(item => Number(item.studentId) === Number(attempt.studentId))
            ]);
            if (!exam || !student || exam.schoolName !== currentUser.schoolName) {
                showToast('تعذر تحميل الامتحان أو بيانات الطالب', 'error');
                return;
            }
            await renderExamTakingPanel(attempt, exam, student);
        }

        async function renderExamTakingPanel(attempt = null, exam = null, student = null) {
            const panel = document.getElementById('examTakingPanel');
            if (currentUser?.accountType !== 'parent' || !attempt) {
                if (!attempt) panel.innerHTML = '';
                return;
            }
            if (exam.questions.length && new Date(attempt.expiresAt) <= new Date()) {
                return submitStudentExam(attempt.id, true);
            }
            if (examTimerInterval) clearInterval(examTimerInterval);
            panel.innerHTML = `<section class="page-card"><h2>${escapeHTML(exam.title)}</h2>
                <p>الطالب: ${escapeHTML(student.name)} · رقم الطالب: ${escapeHTML(student.studentCode || student.studentId)}</p>
                <p id="examCountdown" class="absence-badge warning"></p>
                <form id="studentExamForm">${exam.questions.map((question, index) => {
                    const answer = attempt.answers?.[question.id] || '';
                    const input = question.type === 'mcq'
                        ? question.choices.map(choice => `<label class="toggle-row"><input type="radio" name="answer-${escapeHTML(question.id)}" value="${escapeHTML(choice)}" onchange="saveExamAnswer(${Number(attempt.id)},'${escapeHTML(question.id)}',this.value)" ${answer === choice ? 'checked' : ''}><span>${escapeHTML(choice)}</span></label>`).join('')
                        : question.type === 'true_false'
                            ? `<select name="answer-${escapeHTML(question.id)}" onchange="saveExamAnswer(${Number(attempt.id)},'${escapeHTML(question.id)}',this.value)"><option value="">اختر</option><option value="true" ${answer === 'true' ? 'selected' : ''}>صح</option><option value="false" ${answer === 'false' ? 'selected' : ''}>خطأ</option></select>`
                            : `                            <textarea name="answer-${escapeHTML(question.id)}" rows="3" oninput="saveExamAnswer(${Number(attempt.id)},'${escapeHTML(question.id)}',this.value)">${escapeHTML(answer)}</textarea>`;
                    return `<div class="page-card"><h3>${index + 1}. ${escapeHTML(question.prompt)} (${Number(question.points)} درجة)</h3>${input}</div>`;
                }).join('')}
                <button type="button" class="btn btn-primary" onclick="submitStudentExam(${Number(attempt.id)})">تسليم الامتحان</button></form></section>`;
            const updateCountdown = () => {
                const remaining = Math.max(0, new Date(attempt.expiresAt).getTime() - Date.now());
                const seconds = Math.ceil(remaining / 1000);
                const clock = document.getElementById('examCountdown');
                if (clock) clock.textContent = `الوقت المتبقي: ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
                if (!seconds) {
                    if (examTimerInterval) clearInterval(examTimerInterval);
                    examTimerInterval = null;
                    submitStudentExam(attempt.id, true);
                }
            };
            updateCountdown();
            examTimerInterval = setInterval(updateCountdown, 1000);
        }

        async function saveExamAnswer(attemptId, questionId, value) {
            if (!db || currentUser?.accountType !== 'parent') return;
            const transaction = db.transaction(['examAttempts'], 'readwrite');
            const store = transaction.objectStore('examAttempts');
            const request = store.get(Number(attemptId));
            let saved = false;
            request.onsuccess = () => {
                const attempt = request.result;
                if (!attempt || attempt.status !== 'in_progress'
                    || attempt.schoolName !== currentUser.schoolName
                    || String(attempt.parentAccountId) !== String(currentUser.accountId)
                    || new Date(attempt.expiresAt).getTime() <= Date.now()
                    || !attempt.questionIds?.includes(String(questionId))) return;
                attempt.answers = { ...(attempt.answers || {}), [questionId]: String(value || '') };
                store.put(attempt);
                saved = true;
            };
            transaction.oncomplete = () => {
                if (saved) void mirrorCacheWriteToFirebase('examAttempts', Number(attemptId));
            };
            transaction.onerror = () => console.error('Unable to save exam answer', {
                attemptId, questionId, error: transaction.error
            });
        }

        async function submitStudentExam(attemptId, timedOut = false) {
            if (currentUser?.accountType !== 'parent') return;
            if (submittingExamAttempts.has(Number(attemptId))) return;
            submittingExamAttempts.add(Number(attemptId));
            const attempt = await dbOperation('examAttempts', 'readonly', store => store.get(Number(attemptId)));
            if (!attempt || attempt.parentAccountId !== currentUser.accountId || attempt.schoolName !== currentUser.schoolName || attempt.status !== 'in_progress') {
                submittingExamAttempts.delete(Number(attemptId));
                showToast('تعذر تسليم محاولة الامتحان', 'error');
                return;
            }
            const exam = await dbOperation('exams', 'readonly', store => store.get(Number(attempt.examId)));
            const student = (await getParentChildren()).find(item => Number(item.studentId) === Number(attempt.studentId));
            if (!exam || !student || exam.schoolName !== currentUser.schoolName) {
                submittingExamAttempts.delete(Number(attemptId));
                showToast('تعذر العثور على الامتحان أو الطالب', 'error');
                return;
            }
            const answers = {};
            const form = document.getElementById('studentExamForm');
            const expired = new Date(attempt.expiresAt).getTime() <= Date.now();
            timedOut = timedOut || expired;
            for (const question of exam.questions) {
                const field = form?.elements[`answer-${question.id}`];
                answers[question.id] = timedOut
                    ? String(attempt.answers?.[question.id] || '')
                    : field?.type === 'radio'
                    ? form.querySelector(`input[name="answer-${CSS.escape(`answer-${question.id}`)}"]:checked`)?.value || ''
                    : field?.value || '';
            }
            let score = 0;
            let needsGrading = false;
            const gradedQuestions = exam.questions.map(question => {
                const response = String(answers[question.id] || '').trim();
                if (question.type === 'essay') {
                    needsGrading = true;
                    return { ...question, response, awardedPoints: null };
                }
                const normalizeAnswer = value => String(value || '').trim().toLocaleLowerCase();
                const correct = question.type === 'short'
                    ? normalizeAnswer(response).replace(/\s+/g, '') === normalizeAnswer(question.answer).replace(/\s+/g, '')
                    : normalizeAnswer(response) === normalizeAnswer(question.answer);
                const awardedPoints = correct ? Number(question.points) : 0;
                score += awardedPoints;
                return { ...question, response, awardedPoints };
            });
            attempt.answers = answers;
            attempt.questions = gradedQuestions;
            attempt.score = score;
            attempt.maxGrade = Number(exam.maxGrade) || 0;
            attempt.status = needsGrading ? 'awaiting_grading' : 'awaiting_approval';
            attempt.submittedAt = new Date().toISOString();
            attempt.timedOut = timedOut;
            attempt.updatedAt = attempt.submittedAt;
            const saved = await dbOperation('examAttempts', 'readwrite', store => store.put(attempt));
            if (saved !== attempt.id) {
                submittingExamAttempts.delete(Number(attemptId));
                showToast('تعذر حفظ الإجابات', 'error');
                return;
            }
            submittingExamAttempts.delete(Number(attemptId));
            if (examTimerInterval) clearInterval(examTimerInterval);
            document.getElementById('examTakingPanel').innerHTML = '<div class="page-card"><p>تم تسليم الإجابات. لن تظهر النتيجة حتى تراجعها المدرسة وتعتمدها وتنشرها.</p></div>';
            await renderExams();
        }

        async function canManageExamRecord(exam) {
            if (!exam || exam.schoolName !== currentUser?.schoolName) return false;
            if (['system_manager', 'administrator'].includes(currentUser?.accountType)) return true;
            if (currentUser?.accountType !== 'teacher') return false;
            const teacher = await getTeacherRecord();
            return !!teacher
                && teacherClassIds(teacher).includes(exam.classId)
                && teacherHasSubject(teacher, exam.subject);
        }

        async function teacherCanCreateExams() {
            if (currentUser?.accountType !== 'teacher') return true;
            const teacher = await getTeacherRecord();
            return teacher?.canCreateExams === true || teacher?.examPermissions?.create === true;
        }

        async function canPublishExamResults(exam) {
            if (['system_manager', 'administrator'].includes(currentUser?.accountType)) return true;
            if (!await canManageExamRecord(exam)) return false;
            const teacher = await getTeacherRecord();
            return teacher?.canPublishExamResults === true || teacher?.examPermissions?.publishResults === true;
        }

        async function renderTeacherExamAttempts() {
            const list = document.getElementById('examAttemptsList');
            const section = document.getElementById('examAttemptsSection');
            const selectedClass = document.getElementById('examClassFilter').value;
            let attempts = (await dbOperation('examAttempts', 'readonly', store => store.getAll()) || [])
                .filter(item => item.schoolName === currentUser?.schoolName
                    && (!selectedClass || item.classId === selectedClass)
                    && ['awaiting_grading', 'awaiting_approval', 'approved'].includes(item.status));
            const exams = await dbOperation('exams', 'readonly', store => store.getAll()) || [];
            if (currentUser?.accountType === 'teacher') {
                const teacher = await getTeacherRecord();
                attempts = attempts.filter(attempt => {
                    const exam = exams.find(item => Number(item.id) === Number(attempt.examId));
                    return exam && teacherClassIds(teacher).includes(exam.classId)
                        && teacherHasSubject(teacher, exam.subject);
                });
            }
            section.style.display = ['system_manager', 'administrator', 'teacher'].includes(currentUser?.accountType) ? '' : 'none';
            list.innerHTML = attempts.length ? attempts.map(attempt => `<div class="student-row">
                <span class="name">${escapeHTML(attempt.studentName)} · ${escapeHTML(attempt.subject)}</span>
                <span>${escapeHTML(EXAM_ATTEMPT_STATUS_LABELS[attempt.status])}</span>
                <button type="button" class="btn btn-secondary btn-small" onclick="reviewExamAttempt(${Number(attempt.id)})">مراجعة</button>
            </div>`).join('') : '<p class="form-hint">لا توجد محاولات بانتظار المراجعة أو النشر.</p>';
        }

        async function reviewExamAttempt(attemptId) {
            const attempt = await dbOperation('examAttempts', 'readonly', store => store.get(Number(attemptId)));
            const exam = attempt && await dbOperation('exams', 'readonly', store => store.get(Number(attempt.examId)));
            if (!attempt || !exam || attempt.schoolName !== currentUser?.schoolName || exam.schoolName !== currentUser?.schoolName) {
                showToast('المحاولة غير موجودة', 'error');
                return;
            }
            if (!await canManageExamRecord(exam)) {
                showToast('لا تملك صلاحية مراجعة هذه المحاولة', 'error');
                return;
            }
            const host = document.getElementById('examAttemptReview');
            host.innerHTML = `<article class="page-card" data-review-attempt="${Number(attempt.id)}">
                <h4>${escapeHTML(attempt.studentName)} · ${escapeHTML(exam.title)}</h4>
                ${attempt.questions.map(question => `<div class="form-group">
                    <label>${escapeHTML(question.prompt)} (${Number(question.points)} درجة)</label>
                    <p>إجابة الطالب: ${escapeHTML(question.response || '—')}</p>
                    ${question.type === 'essay' ? `<label>الدرجة المستحقة</label><input type="number" data-awarded-question="${escapeHTML(question.id)}" min="0" max="${Number(question.points)}" step="any" value="${question.awardedPoints ?? ''}">` : `<p>الدرجة الآلية: ${Number(question.awardedPoints || 0)}/${Number(question.points)}</p>`}
                </div>`).join('')}
                <p>المجموع الحالي: ${Number(attempt.score || 0)} / ${Number(attempt.maxGrade || exam.maxGrade)}</p>
                ${attempt.status === 'awaiting_grading' ? `<button type="button" class="btn btn-primary btn-small" onclick="saveExamManualGrades(${Number(attempt.id)})">حفظ التصحيح وإرساله للاعتماد</button>` : ''}
                ${attempt.status === 'awaiting_approval' && ['system_manager', 'administrator'].includes(currentUser?.accountType) ? `<button type="button" class="btn btn-primary btn-small" onclick="approveExamAttempt(${Number(attempt.id)})">اعتماد النتيجة</button>` : ''}
                ${attempt.status === 'awaiting_approval' && currentUser?.accountType === 'teacher' ? '<p class="form-hint">تم إرسال التصحيح للإدارة لاعتماد النتيجة.</p>' : ''}
                ${attempt.status === 'approved' && await canPublishExamResults(exam) ? `<button type="button" class="btn btn-primary btn-small" onclick="publishExamAttempt(${Number(attempt.id)})">نشر النتيجة وربطها بالدرجات</button>` : ''}
            </article>`;
        }

        async function saveExamManualGrades(attemptId) {
            const attempt = await dbOperation('examAttempts', 'readonly', store => store.get(Number(attemptId)));
            if (!attempt || attempt.status !== 'awaiting_grading') return;
            const exam = await dbOperation('exams', 'readonly', store => store.get(Number(attempt.examId)));
            if (!await canManageExamRecord(exam)) {
                showToast('لا تملك صلاحية تصحيح هذه المحاولة', 'error');
                return;
            }
            const review = document.querySelector(`[data-review-attempt="${Number(attemptId)}"]`);
            if (!review) return;
            let score = attempt.questions.reduce((sum, question) => sum + (Number(question.awardedPoints) || 0), 0);
            for (const input of review.querySelectorAll('[data-awarded-question]')) {
                const question = attempt.questions.find(item => item.id === input.dataset.awardedQuestion);
                const points = Number(input.value);
                if (!question || input.value.trim() === '' || !Number.isFinite(points)
                    || points < 0 || points > Number(question.points)) {
                    showToast('أدخل درجة صحيحة لكل سؤال مقالي', 'error');
                    return;
                }
                question.awardedPoints = points;
                score += points;
            }
            attempt.score = score;
            attempt.status = 'awaiting_approval';
            attempt.updatedAt = new Date().toISOString();
            const saved = await dbOperation('examAttempts', 'readwrite', store => store.put(attempt));
            if (saved !== attempt.id) {
                showToast('تعذر حفظ تصحيح الامتحان', 'error');
                return;
            }
            showToast('تم حفظ التصحيح وإرساله للاعتماد');
            await renderExams();
        }

        async function approveExamAttempt(attemptId) {
            if (!requireRole('system_manager', 'administrator', { message: 'اعتماد النتائج من صلاحيات الإدارة فقط' })) return;
            const attempt = await dbOperation('examAttempts', 'readonly', store => store.get(Number(attemptId)));
            if (!attempt || attempt.schoolName !== currentUser?.schoolName || attempt.status !== 'awaiting_approval') return;
            const exam = await dbOperation('exams', 'readonly', store => store.get(Number(attempt.examId)));
            if (!await canPublishExamResults(exam)) {
                showToast('لا تملك صلاحية اعتماد هذه النتيجة', 'error');
                return;
            }
            attempt.status = 'approved';
            attempt.approvedBy = currentUser.accountId;
            attempt.approvedAt = new Date().toISOString();
            const saved = await dbOperation('examAttempts', 'readwrite', store => store.put(attempt));
            if (saved !== attempt.id) {
                showToast('تعذر اعتماد النتيجة', 'error');
                return;
            }
            await renderExams();
        }

        async function publishExamAttempt(attemptId) {
            const attempt = await dbOperation('examAttempts', 'readonly', store => store.get(Number(attemptId)));
            const exam = attempt && await dbOperation('exams', 'readonly', store => store.get(Number(attempt.examId)));
            if (!attempt || !exam || attempt.schoolName !== currentUser?.schoolName || exam.schoolName !== currentUser?.schoolName || attempt.status !== 'approved') {
                showToast('النتيجة غير جاهزة للنشر', 'error');
                return;
            }
            if (!await canPublishExamResults(exam)) {
                showToast('لا تملك صلاحية نشر هذه النتيجة', 'error');
                return;
            }
            const existingGrades = await dbOperation('grades', 'readonly', store => store.getAll()) || [];
            const existingGrade = existingGrades.find(record => Number(record.examId) === Number(exam.id)
                && Number(record.studentId) === Number(attempt.studentId) && record.schoolName === currentUser.schoolName);
            const gradeRecord = {
                ...(existingGrade || {}),
                examId: Number(exam.id), assessmentId: Number(exam.id),
                assessmentName: exam.title, assessmentType: exam.type,
                studentId: Number(attempt.studentId), studentName: attempt.studentName,
                classId: exam.classId, className: exam.className, stage: exam.stage, academicGrade: exam.grade,
                subject: exam.subject, semester: exam.semester, termId: exam.termId, termName: exam.termName,
                grade: Number(attempt.score), maxGrade: Number(attempt.maxGrade),
                status: 'published', date: new Date().toISOString().slice(0, 10),
                schoolName: currentUser.schoolName, createdAt: existingGrade?.createdAt || new Date().toISOString(),
                publishedAt: new Date().toISOString()
            };
            const gradeId = await dbOperation('grades', 'readwrite', store => existingGrade ? store.put(gradeRecord) : store.add(gradeRecord));
            if (gradeId === null || gradeId === undefined) {
                showToast('تعذر ربط النتيجة بسجل الدرجات', 'error');
                return;
            }
            attempt.status = 'published';
            attempt.publishedAt = new Date().toISOString();
            attempt.publishedBy = currentUser.accountId;
            const saved = await dbOperation('examAttempts', 'readwrite', store => store.put(attempt));
            if (saved !== attempt.id) {
                showToast('تم حفظ الدرجة لكن تعذر تحديث حالة المحاولة', 'error');
                return;
            }
            const student = (await getSchoolStudents()).find(item => Number(item.studentId) === Number(attempt.studentId));
            if (student) {
                await addParentNotification(student, 'grade', `تم نشر نتيجة ${exam.subject} للطالب ${attempt.studentName}: ${attempt.score}/${attempt.maxGrade}.`);
            }
            showToast('تم نشر النتيجة وربطها بدرجات الطالب');
            await addAuditLog('PUBLISH_EXAM_RESULT', exam.title, { examId: exam.id, studentId: attempt.studentId, gradeId });
            await renderExams();
        }

        const MINISTRY_CONTENT_LABELS = {
            homework: 'الواجب',
            assessment: 'التقييم',
            exam: 'الاختبار',
            exam_specification: 'مواصفات الاختبار'
        };

        async function renderMinistryPage() {
            if (currentUser?.accountType !== 'parent') {
                showToast('هذه الصفحة متاحة لولي الأمر فقط', 'error');
                showPage('dashboard');
                return;
            }
            const student = await getSelectedChildRecord();
            const info = document.getElementById('ministryStudentInfo');
            const semester = document.getElementById('ministrySemester');
            const subject = document.getElementById('ministrySubject');
            const contentType = document.getElementById('ministryContentType');
            if (!student) {
                info.innerHTML = infoItem('بيانات الطالب', 'اختر ابنًا لعرض محتوى الصف المناسب');
                subject.innerHTML = '<option value="">اختر المادة</option>';
                subject.disabled = true;
                contentType.disabled = true;
                previewMinistryContent();
                return;
            }
            await refreshSchoolClasses();
            const classId = recordClassId(student);
            const cls = classById(classId);
            const teachers = await getSchoolRecords('teachers');
            const classSubjects = [...new Set(teachers
                .filter(teacher => student.stage && student.grade && classId && teacherClassIds(teacher).includes(classId) && teacher.subject)
                .map(teacher => String(teacher.subject).trim())
                .filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar'));
            const previousSubject = subject.value;
            const previousSemester = semester.value;
            const previousType = contentType.value;
            info.innerHTML = [
                infoItem('الابن', escapeHTML(student.name)),
                infoItem('المرحلة', escapeHTML(STAGE_LABELS[student.stage] || student.stage || 'غير مسجلة')),
                infoItem('الصف', escapeHTML(student.grade || 'غير مسجل')),
                infoItem('الفصل', escapeHTML(classLabel(cls) || student.className || 'غير مسجل'))
            ].join('');
            subject.innerHTML = '<option value="">اختر المادة</option>' + classSubjects.map(name => `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`).join('');
            subject.disabled = !semester.value || !classSubjects.length;
            if (classSubjects.includes(previousSubject)) subject.value = previousSubject;
            semester.value = previousSemester;
            contentType.value = previousType;
            contentType.disabled = !subject.value;
            previewMinistryContent();
        }

        async function findTrustedMinistryResource(student, semester, subject, contentType) {
            if (!student || !semester || !subject || !contentType) return null;
            const school = await dbOperation('schools', 'readonly', store => store.get(currentUser.schoolName));
            const links = Array.isArray(school?.ministryContentLinks) ? school.ministryContentLinks : [];
            const officialGovernmentUrl = value => {
                try {
                    const url = new URL(value);
                    const officialHost = /(^|\.)moe\.gov\.eg$/i.test(url.hostname) || /(^|\.)gov\.eg$/i.test(url.hostname);
                    return url.protocol === 'https:' && officialHost && !url.username && !url.password ? url.href : null;
                } catch (error) {
                    console.error('Invalid ministry resource URL', error);
                    return null;
                }
            };
            const resource = links.find(item => item.verified === true
                && item.verifiedAt
                && item.verificationSource
                && officialGovernmentUrl(item.verificationSource)
                && String(item.stage || '') === String(student.stage || '')
                && String(item.grade || '') === String(student.grade || '')
                && String(item.semester || '') === String(semester)
                && String(item.subject || '').trim() === String(subject).trim()
                && String(item.contentType || '') === String(contentType));
            if (!resource?.url) return null;
            return officialGovernmentUrl(resource.url);
        }

        async function previewMinistryContent() {
            const preview = document.getElementById('ministryContentPreview');
            const button = document.getElementById('openMinistryContentBtn');
            const semester = document.getElementById('ministrySemester')?.value || '';
            const subjectInput = document.getElementById('ministrySubject');
            const contentTypeInput = document.getElementById('ministryContentType');
            const subject = subjectInput?.value || '';
            const contentType = contentTypeInput?.value || '';
            if (!preview || !button) return;
            if (subjectInput) subjectInput.disabled = !semester || subjectInput.options.length <= 1;
            if (contentTypeInput) contentTypeInput.disabled = !subject;
            const student = await getSelectedChildRecord();
            const selected = !!(student?.stage && student?.grade && semester && subject && contentType);
            if (!selected) {
                preview.textContent = 'اختر الترم ثم المادة ونوع المحتوى. تُحدد المرحلة والصف تلقائيًا من ملف الطالب.';
                button.disabled = true;
                return;
            }
            const url = await findTrustedMinistryResource(student, semester, subject, contentType);
            preview.textContent = url
                ? `المحتوى المتاح: ${MINISTRY_CONTENT_LABELS[contentType]} · ${subject} · ${semester === '1' ? 'الترم الأول' : 'الترم الثاني'} · ${STAGE_LABELS[student.stage] || student.stage} · الصف ${student.grade}. سيتم فتح الرابط الرسمي في تبويب جديد.`
                : 'المحتوى غير متاح حاليًا: لا يوجد رابط رسمي موثوق ومتحقق لهذا الصف والترم والمادة ونوع المحتوى.';
            button.disabled = !url;
        }

        async function openMinistryContent(event) {
            event?.preventDefault();
            const tab = window.open('about:blank', '_blank');
            if (!tab) {
                showToast('تعذر فتح التبويب الجديد. اسمح بالنوافذ المنبثقة ثم حاول مجددًا.', 'error');
                return;
            }
            const student = await getSelectedChildRecord();
            const semester = document.getElementById('ministrySemester')?.value || '';
            const subject = document.getElementById('ministrySubject')?.value || '';
            const contentType = document.getElementById('ministryContentType')?.value || '';
            const url = await findTrustedMinistryResource(student, semester, subject, contentType);
            if (!url) {
                tab.close();
                await previewMinistryContent();
                showToast('المحتوى غير متاح حاليًا', 'warning');
                return;
            }
            tab.opener = null;
            tab.location.replace(url);
        }

        // Grades Management
        async function renderGrades() {
            const classFilter = document.getElementById('gradeClassFilter').value;
            const subjectFilter = document.getElementById('gradeSubjectFilter').value;
            const semesterFilter = document.getElementById('gradeSemesterFilter').value;
            const grid = document.getElementById('gradesInputGrid');
            showLoadingState('gradesInputGrid');
            const maxGradeInput = document.getElementById('gradeMaxValue');
            const maxGradeGroup = document.getElementById('gradeMaxGroup');
            const examLinkGroup = document.getElementById('gradeExamLinkGroup');
            const linkedExamSelect = document.getElementById('gradeLinkedExam');
            if (!currentUser?.schoolName) return;
            await refreshSchoolClasses();
            const { term } = await getCurrentTerm(currentUser.schoolName);
            if (maxGradeGroup) maxGradeGroup.style.display = currentUser?.accountType === 'parent' ? 'none' : '';
            if (examLinkGroup) examLinkGroup.style.display = currentUser?.accountType === 'parent' ? 'none' : '';

            if (currentUser?.accountType === 'parent') {
                const child = await getSelectedChildRecord();
                if (!child) {
                    grid.innerHTML = '<p style="color: var(--light-muted); text-align: center;">اختر الطالب من صفحة الطلاب</p>';
                    return;
                }
                const childGrades = (await dbOperation('grades', 'readonly', store => store.getAll()) || [])
                    .filter(record => Number(record.studentId) === Number(child.studentId)
                        && (record.schoolName === currentUser.schoolName || !record.schoolName)
                        && record.status !== 'draft')
                    .sort((a, b) => String(a.subject).localeCompare(String(b.subject)));
                const categoryFor = record => {
                    const type = String(record.assessmentType || record.type || '').toLowerCase();
                    if (/واجب|assignment|homework/.test(type)) return 'الواجبات';
                    if (/مشاركة|نشاط|قصير|مستمر|quiz|participation|activity|continuous/.test(type)) return 'التقييمات المستمرة';
                    return 'درجات المواد';
                };
                const gradeRow = record => {
                    const previous = childGrades.filter(item => item.subject === record.subject && item.id !== record.id
                        && new Date(item.date || item.createdAt || 0) < new Date(record.date || record.createdAt || 0))
                        .sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0))[0];
                    let comparison = 'لا توجد نتيجة سابقة للمقارنة';
                    if (previous && Number(record.maxGrade) > 0 && Number(previous.maxGrade) > 0) {
                        const currentRate = Number(record.grade) / Number(record.maxGrade);
                        const previousRate = Number(previous.grade) / Number(previous.maxGrade);
                        comparison = currentRate > previousRate ? 'تحسن عن التقييم السابق' : currentRate < previousRate ? 'تراجع عن التقييم السابق' : 'ثبات عن التقييم السابق';
                    }
                    return `<div class="student-row"><span class="name">${escapeHTML(record.subject || '—')}</span><span>${escapeHTML(record.assessmentName || record.assessmentType || record.type || 'تقييم')} · ${escapeHTML(record.date || '—')} · ${escapeHTML(displayTermName(record.termName, record.semester === '1' ? 'الترم الأول' : record.semester === '2' ? 'الترم الثاني' : 'الترم غير مسجل'))}</span><span class="absence-badge normal">${escapeHTML(String(record.grade ?? '—'))}/${escapeHTML(String(record.maxGrade ?? 'غير محدد'))}</span><small>${comparison}</small></div>`;
                };
                const categories = ['الواجبات', 'التقييمات المستمرة', 'درجات المواد'];
                if (childGrades.length) {
                    grid.innerHTML = categories.map(category => {
                        const records = childGrades.filter(record => categoryFor(record) === category);
                        return records.length ? `<section style="margin-bottom:18px;"><h4 style="margin-bottom:10px;">${category}</h4>${records.map(gradeRow).join('')}</section>` : '';
                    }).join('');
                } else {
                    showEmptyState('gradesInputGrid', 'لا توجد درجات منشورة لهذا الطالب في الفترة الحالية.');
                }
                return;
            }

            if (!classFilter || !subjectFilter) {
                if (maxGradeInput) maxGradeInput.value = '';
                if (linkedExamSelect) linkedExamSelect.innerHTML = '<option value="">تقييم عام</option>';
                grid.innerHTML = '<p style="color: var(--light-muted); text-align: center;">اختر الفصل والمادة</p>';
                return;
            }
            if (currentUser?.accountType === 'teacher') {
                const teacherSubjects = await getTeacherSubjects();
                if (!(await teacherCanAccessClass(classFilter)) || !teacherSubjects.includes(subjectFilter)) {
                    grid.innerHTML = '<p style="color: var(--light-muted); text-align: center;">يمكنك إدخال درجات فصولك والمواد المسندة إليك فقط.</p>';
                    return;
                }
            }

            const previousExamId = linkedExamSelect?.value || '';
            const scheduledExams = (await dbOperation('exams', 'readonly', store => store.getAll()) || [])
                .filter(exam => exam.schoolName === currentUser.schoolName
                    && !Array.isArray(exam.questions)
                    && exam.status !== 'draft'
                    && inClass(exam, classFilter)
                    && exam.subject === subjectFilter
                    && String(exam.semester || '') === String(semesterFilter));
            const selectedExam = scheduledExams.find(exam => String(exam.id) === previousExamId) || null;
            if (linkedExamSelect) {
                linkedExamSelect.innerHTML = '<option value="">تقييم عام</option>' + scheduledExams
                    .map(exam => `<option value="${Number(exam.id)}">${escapeHTML(exam.title || exam.subject)} · ${escapeHTML(exam.date || 'بلا موعد')}</option>`)
                    .join('');
                linkedExamSelect.value = scheduledExams.some(exam => String(exam.id) === previousExamId) ? previousExamId : '';
            }
            const selectedExamId = linkedExamSelect?.value || '';
            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            const classStudents = students.filter(s => inClass(s, classFilter) && s.schoolName === currentUser?.schoolName);
            const grades = await dbOperation('grades', 'readonly', store => store.getAll()) || [];
            const classStudentIds = new Set(classStudents.map(student => student.studentId));
            const classGrades = grades.filter(g =>
                (g.schoolName === currentUser?.schoolName || (!g.schoolName && classStudentIds.has(g.studentId))) &&
                inClass(g, classFilter) && g.subject === subjectFilter && g.semester === semesterFilter
                && (selectedExamId
                    ? (!selectedExam?.termId || !g.termId || g.termId === selectedExam.termId)
                    : (!g.termId || g.termId === term.termId))
                && (selectedExamId
                    ? String(g.examId || g.assessmentId || '') === selectedExamId
                    : !g.examId && !g.assessmentId)
            );
            const existingMaxGrades = [...new Set(classGrades
                .filter(record => record.maxGrade !== null && record.maxGrade !== undefined)
                .map(record => Number(record.maxGrade))
                .filter(Number.isFinite))];
            if (maxGradeInput) maxGradeInput.value = existingMaxGrades.length === 1 ? String(existingMaxGrades[0]) : '';

            grid.innerHTML = classStudents.map(s => {
                const studentGrade = classGrades.find(g => g.studentId === s.studentId);
                return `
                    <div style="display: flex; justify-content: space-between; align-items: center; gap:12px; padding: 12px; background: var(--dark-card-hover); border-radius: 8px; margin-bottom: 8px; flex-wrap:wrap;">
                        <span style="font-weight: 500;">${escapeHTML(s.name)}</span>
                        <label style="display:flex;align-items:center;gap:8px;">الدرجة:
                            <input type="number" id="grade-${s.studentId}" value="${studentGrade?.grade ?? ''}" placeholder="الدرجة" min="0" step="any" style="width: 90px; padding: 8px; border-radius: 8px; border: 2px solid var(--border); background: var(--dark-card); color: var(--light);">
                        </label>
                    </div>
                `;
            }).join('');
        }

        async function saveGrades() {
            if (!featureIsEnabled('add_grade') && !featureIsEnabled('edit_grade')) { showToast('لا تملك صلاحية حفظ الدرجات', 'error'); return; }
            if (!requireRole('system_manager', 'administrator', 'teacher', { message: 'لا تملك صلاحية إدخال الدرجات' })) return;
            const classFilter = document.getElementById('gradeClassFilter').value;
            const subjectFilter = document.getElementById('gradeSubjectFilter').value;
            const semesterFilter = document.getElementById('gradeSemesterFilter').value;
            const maxGrade = Number(document.getElementById('gradeMaxValue').value);
            const linkedExamId = document.getElementById('gradeLinkedExam')?.value || '';

            if (!classFilter || !subjectFilter) {
                showToast('اختر الفصل والمادة', 'error');
                return;
            }
            if (currentUser?.accountType === 'teacher') {
                const teacherSubjects = await getTeacherSubjects();
                if (!(await teacherCanAccessClass(classFilter)) || !teacherSubjects.includes(subjectFilter)) {
                    showToast('يمكنك حفظ درجات فصولك والمواد المسندة إليك فقط', 'error');
                    return;
                }
            }
            if (!currentUser?.schoolName) { showToast('بيانات المدرسة غير مكتملة', 'error'); return; }
            await refreshSchoolClasses();
            const { term } = await getCurrentTerm(currentUser.schoolName);
            await ensureSubject(subjectFilter);
            let linkedExam = null;
            if (linkedExamId) {
                linkedExam = await dbOperation('exams', 'readonly', store => store.get(Number(linkedExamId)));
                if (!linkedExam || linkedExam.schoolName !== currentUser.schoolName
                    || Array.isArray(linkedExam.questions) || linkedExam.status === 'draft'
                    || !inClass(linkedExam, classFilter) || linkedExam.subject !== subjectFilter
                    || String(linkedExam.semester || '') !== String(semesterFilter)) {
                    showToast('موعد الامتحان المحدد لا يطابق الفصل والمادة والترم', 'error');
                    return;
                }
            }

            const students = await dbOperation('students', 'readonly', store => store.getAll()) || [];
            const classStudents = students.filter(s => inClass(s, classFilter) && s.schoolName === currentUser?.schoolName);
            const existingGrades = await dbOperation('grades', 'readonly', store => store.getAll()) || [];

            const gradeEntries = classStudents.map(student => ({
                student,
                input: document.getElementById(`grade-${student.studentId}`)
            })).filter(entry => entry.input && entry.input.value !== '');
            if (gradeEntries.length && (!Number.isFinite(maxGrade) || maxGrade <= 0)) {
                showToast('أدخل الدرجة الكاملة للتقييم', 'error');
                return;
            }
            for (const { input } of gradeEntries) {
                const grade = Number(input.value);
                if (!Number.isFinite(grade) || grade < 0 || grade > maxGrade) {
                    showToast(`الدرجة يجب أن تكون بين 0 و${maxGrade}`, 'error');
                    return;
                }
            }

            for (const { student: s, input: gradeInput } of gradeEntries) {
                const grade = Number(gradeInput.value);
                const matchingGrades = existingGrades.filter(record =>
                    record.studentId === s.studentId &&
                    (!record.schoolName || record.schoolName === currentUser.schoolName) &&
                    inClass(record, classFilter) &&
                    record.subject === subjectFilter &&
                    record.semester === semesterFilter
                    && (!record.termId || record.termId === (linkedExam?.termId || term.termId))
                    && (linkedExam
                        ? String(record.examId || record.assessmentId || '') === String(linkedExam.id)
                        : !record.examId && !record.assessmentId)
                );
                const existingGrade = matchingGrades[0];
                const shouldNotifyParent = !existingGrade
                    || existingGrade.status === 'draft'
                    || Number(existingGrade.grade) !== grade
                    || Number(existingGrade.maxGrade) !== maxGrade;
                const savedAt = new Date().toISOString();
                const gradeData = {
                    ...(existingGrade || {}),
                    studentId: s.studentId,
                    studentName: s.name,
                    classId: classFilter,
                    className: classById(classFilter)?.className || null,
                    subject: subjectFilter,
                    semester: semesterFilter,
                    termId: linkedExam?.termId || term.termId,
                    termName: linkedExam?.termName || term.termName,
                    grade,
                    maxGrade,
                    ...(linkedExam ? {
                        examId: Number(linkedExam.id),
                        assessmentId: Number(linkedExam.id),
                        assessmentName: linkedExam.title || linkedExam.subject,
                        assessmentType: linkedExam.type
                    } : {}),
                    status: 'published',
                    publishedAt: savedAt,
                    schoolName: currentUser.schoolName,
                    createdAt: savedAt
                };
                const savedGradeId = await dbOperation('grades', 'readwrite', store => existingGrade
                    ? store.put(gradeData)
                    : store.add(gradeData));
                if (savedGradeId === null || savedGradeId === undefined) {
                    showToast(`تعذر حفظ درجة الطالب ${s.name}`, 'error');
                    return;
                }
                if (shouldNotifyParent) {
                    await addParentNotification(
                        s,
                        'grade',
                        `تم نشر نتيجة ${subjectFilter} للطالب ${s.name}: ${grade}/${maxGrade} (${semesterFilter}).`
                    );
                }
                for (const duplicate of matchingGrades.slice(1)) {
                    await dbOperation('grades', 'readwrite', store => store.delete(duplicate.id));
                }
            }

            await addAuditLog('SAVE_GRADES', classFilter, { subject: subjectFilter, semester: semesterFilter, termId: term.termId });
            showToast('تم حفظ الدرجات');
        }

        // Timetable Management
        const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
        const periods = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة'];

        async function renderTimetable() {
            const classFilter = document.getElementById('timetableClassFilter').value;
            const tbody = document.getElementById('timetableBody');
            await refreshSchoolClasses();

            if (!classFilter) {
                tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 40px; color: var(--light-muted);">اختر الفصل لعرض الجدول</td></tr>';
                return;
            }
            if (currentUser?.accountType === 'teacher' && !(await teacherCanAccessClass(classFilter))) {
                tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 40px; color: var(--light-muted);">هذا الفصل خارج فصولك المسندة.</td></tr>';
                return;
            }

            const timetable = await dbOperation('timetable', 'readonly', store => store.getAll()) || [];
            const classTimetable = timetable.filter(t => inClass(t, classFilter) && t.schoolName === currentUser?.schoolName);

            const canEditTimetable = ['system_manager', 'administrator'].includes(currentUser?.accountType);
            tbody.innerHTML = days.map((day, dIndex) => `
                <tr style="border-bottom: 1px solid var(--border);">
                    <td style="padding: 12px; text-align: center; font-weight: 600;">${day}</td>
                    ${periods.map((period, pIndex) => {
                        const slot = classTimetable.find(t => t.period === pIndex && t.dayOfWeek === dIndex);
                        return `
                            <td style="padding: 8px; ${canEditTimetable ? 'cursor: pointer;' : ''} transition: all 0.2s;" ${canEditTimetable ? `onclick="editTimetableSlot(decodeURIComponent('${encodeURIComponent(classFilter).replace(/'/g, '%27')}'), ${pIndex}, ${dIndex})"` : ''}>
                                <div style="padding: 10px; background: ${slot ? 'var(--dark-card-hover)' : 'transparent'}; border-radius: 8px; border: 1px dashed var(--border); min-height: 60px;">
                                    ${slot ? `<div style="font-weight: 500;">${escapeHTML(slot.subject)}</div><div style="font-size: 0.8rem; color: var(--light-muted);">${escapeHTML(slot.teacher)}</div>` : `<span style="color: var(--light-muted);">${canEditTimetable ? '+' : 'لا توجد حصة مسجلة'}</span>`}
                                </div>
                            </td>
                        `;
                    }).join('')}
                </tr>
            `).join('');
        }

        let currentTimetableSlot = null;

        async function saveTimetableSlot() {
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية تعديل الجدول' })) return;
            if (!currentTimetableSlot) return;
            const subject = document.getElementById('timetableSubject').value;
            const teacher = document.getElementById('timetableTeacher').value;

            if (!subject) {
                showToast('اختر المادة', 'error');
                return;
            }

            await ensureSubject(subject);

            const timetable = await dbOperation('timetable', 'readonly', store => store.getAll()) || [];
            const matchingSlots = timetable.filter(slot =>
                slot.schoolName === currentUser.schoolName &&
                inClass(slot, currentTimetableSlot.classId) &&
                slot.period === currentTimetableSlot.period &&
                slot.dayOfWeek === currentTimetableSlot.day
            );
            const slot = matchingSlots[0];
            const slotData = {
                ...(slot || {}),
                classId: currentTimetableSlot.classId,
                className: classById(currentTimetableSlot.classId)?.className || null,
                period: currentTimetableSlot.period,
                dayOfWeek: currentTimetableSlot.day,
                subject,
                teacher,
                schoolName: currentUser.schoolName
            };

            await dbOperation('timetable', 'readwrite', store => slot
                ? store.put(slotData)
                : store.add(slotData));

            if (slot && (slot.subject !== subject || slot.teacher !== teacher)) {
                const students = (await dbOperation('students', 'readonly', store => store.getAll()) || [])
                    .filter(student => student.schoolName === currentUser.schoolName && inClass(student, currentTimetableSlot.classId));
                const day = days[currentTimetableSlot.day];
                const period = periods[currentTimetableSlot.period];
                for (const student of students) {
                    await addParentNotification(
                        student,
                        'schedule',
                        `تم تحديث جدول ${student.name}: حصة ${day}، ${period} أصبحت ${subject}${teacher ? ` مع ${teacher}` : ''}.`
                    );
                }
            }

            for (const duplicate of matchingSlots.slice(1)) {
                await dbOperation('timetable', 'readwrite', store => store.delete(duplicate.id));
            }

            closeModal('editTimetableModal');
            await addAuditLog(slot ? 'UPDATE_TIMETABLE_SLOT' : 'CREATE_TIMETABLE_SLOT', classById(currentTimetableSlot.classId)?.className || currentTimetableSlot.classId, {
                period: currentTimetableSlot.period,
                dayOfWeek: currentTimetableSlot.day,
                subject
            });
            showToast(slot ? 'تم تعديل الحصة بنجاح' : 'تمت إضافة الحصة بنجاح');
            await renderTimetable();
        }

        async function editTimetableSlot(classId, period, day) {
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية تعديل الجدول' })) return;
            if (!classId) return;
            await refreshSchoolClasses();
            const timetable = await dbOperation('timetable', 'readonly', store => store.getAll()) || [];
            const slot = timetable.find(item =>
                item.schoolName === currentUser?.schoolName &&
                inClass(item, classId) &&
                item.period === period &&
                item.dayOfWeek === day
            );
            currentTimetableSlot = { classId, period, day, id: slot?.id || null };
            document.getElementById('timetableSubject').value = slot?.subject || '';
            document.getElementById('timetableTeacher').value = slot?.teacher || '';
            openModal('editTimetableModal');
        }

        async function deleteTimetableSlot() {
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية حذف حصص الجدول' })) return;
            if (!currentTimetableSlot) return;
            const timetable = await dbOperation('timetable', 'readonly', store => store.getAll()) || [];
            const matchingSlots = timetable.filter(slot =>
                slot.schoolName === currentUser?.schoolName &&
                inClass(slot, currentTimetableSlot.classId) &&
                slot.period === currentTimetableSlot.period &&
                slot.dayOfWeek === currentTimetableSlot.day
            );
            if (!matchingSlots.length) {
                closeModal('editTimetableModal');
                showToast('لا توجد حصة لحذفها', 'warning');
                return;
            }
            for (const slot of matchingSlots) {
                await dbOperation('timetable', 'readwrite', store => store.delete(slot.id));
            }
            closeModal('editTimetableModal');
            await addAuditLog('DELETE_TIMETABLE_SLOT', classById(currentTimetableSlot.classId)?.className || currentTimetableSlot.classId, {
                period: currentTimetableSlot.period,
                dayOfWeek: currentTimetableSlot.day
            });
            showToast('تم حذف الحصة بنجاح');
            await renderTimetable();
        }

        function printTimetable() {
            window.print();
        }

        async function copyTimetable() {
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية نسخ الجدول' })) return;
            const schoolClasses = (await refreshSchoolClasses()).sort(classSort);
            if (schoolClasses.length < 2) {
                showToast('يجب وجود فصلين على الأقل لنسخ الجدول', 'warning');
                return;
            }
            const options = classOptionsHtml(schoolClasses);
            document.getElementById('copyTimetableSource').innerHTML = options;
            document.getElementById('copyTimetableTarget').innerHTML = options;
            const selectedClass = document.getElementById('timetableClassFilter').value;
            if (selectedClass) {
                document.getElementById('copyTimetableSource').value = selectedClass;
                document.getElementById('copyTimetableTarget').value = schoolClasses.find(item => item.classId !== selectedClass)?.classId || '';
            }
            openModal('copyTimetableModal');
        }

        async function executeCopyTimetable() {
            if (!requireRole('system_manager', 'administrator', { message: 'لا تملك صلاحية نسخ الجدول' })) return;
            const sourceClass = document.getElementById('copyTimetableSource').value;
            const targetClass = document.getElementById('copyTimetableTarget').value;
            if (!sourceClass || !targetClass || sourceClass === targetClass) {
                showToast('اختر فصلين مختلفين للمصدر والهدف', 'error');
                return;
            }

            const timetable = await dbOperation('timetable', 'readonly', store => store.getAll()) || [];
            await refreshSchoolClasses();
            const sourceSlots = timetable.filter(slot => slot.schoolName === currentUser?.schoolName && inClass(slot, sourceClass));
            if (!sourceSlots.length) {
                showToast('لا توجد حصص في الفصل المصدر', 'warning');
                return;
            }

            const targetSlots = timetable.filter(slot => slot.schoolName === currentUser?.schoolName && inClass(slot, targetClass));
            let copiedCount = 0;
            for (const sourceSlot of sourceSlots) {
                const matches = targetSlots.filter(slot => slot.period === sourceSlot.period && slot.dayOfWeek === sourceSlot.dayOfWeek);
                const targetSlot = matches[0];
                const copiedSlot = {
                    ...(targetSlot || {}),
                    classId: targetClass,
                    className: classById(targetClass)?.className || null,
                    period: sourceSlot.period,
                    dayOfWeek: sourceSlot.dayOfWeek,
                    subject: sourceSlot.subject,
                    teacher: sourceSlot.teacher,
                    schoolName: currentUser.schoolName
                };
                await dbOperation('timetable', 'readwrite', store => targetSlot
                    ? store.put(copiedSlot)
                    : store.add(copiedSlot));
                for (const duplicate of matches.slice(1)) {
                    await dbOperation('timetable', 'readwrite', store => store.delete(duplicate.id));
                }
                copiedCount++;
            }

            closeModal('copyTimetableModal');
            await addAuditLog('COPY_TIMETABLE', classById(targetClass)?.className || targetClass, { sourceClass, copiedCount });
            document.getElementById('timetableClassFilter').value = targetClass;
            showToast(window.i18n.t('common.copiedLessons', { count: window.i18n.formatNumber(copiedCount) }));
            await renderTimetable();
        }

        // Enhanced Activity Logging
        async function logActivity(action, entity, details) {
            await dbOperation('activities', 'readwrite', store => store.add({
                schoolName: currentUser.schoolName,
                userId: currentUser.accountType,
                userName: currentUser.schoolName,
                action,
                entity,
                details,
                timestamp: new Date().toISOString()
            }));
        }

        // Initialize
        applyTranslations(localStorage.getItem('megaschool_lang') || localStorage.getItem('lang') || 'en');
        selectLoginRole('central_admin');
        initDB().then(() => console.log('DB Ready')).catch(e => console.error(e));
