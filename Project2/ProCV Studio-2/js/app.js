import {
  state, getActiveProfile, activeDocType, isAnonymized, uiLang, subscribe,
  updateProfile, snapshot, undo, redo, setDocumentType, setAnonymized, setUiLanguage,
  addProfile, switchProfile, saveState
} from "./state.js";
import { parseResumeText } from "./parser.js";
import { matchJobDescription, auditResume } from "./nlp-ats.js";
import { renderDocument, makeVcardHtml, makeVcf, escapeHtml } from "./templates.js";
import { autoFitOnePage, updatePageBreaks } from "./print-fit.js";
import { QR_MAX_BYTES, normalizeQrUrl } from "./qr.js";

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const paper = $("#paper-canvas");
const pageBadge = $("#page-count");
const sectionNames = {
  en: { summary: "Summary", experience: "Experience", projects: "Projects", education: "Education", skills: "Skills", certifications: "Certifications", languages: "Languages" },
  ar: { summary: "النبذة", experience: "الخبرات", projects: "المشاريع", education: "التعليم", skills: "المهارات", certifications: "الشهادات", languages: "اللغات" }
};
const translations = {
  ar: {
    brandTag: "مساحتك المهنية", profile: "النسخة", newProfile: "＋ نسخة جديدة", saved: "محفوظ على جهازك", saveError: "تعذّر الحفظ على هذا الجهاز",
    workspaceLabel: "مساحة العمل", buildResume: "ابنِ سيرتك الذاتية", smartPaste: "لصق ذكي", sampleData: "جرّب مثالًا",
    contentTab: "المحتوى", designTab: "التصميم", insightsTab: "تحليل ATS", personalInfo: "المعلومات الشخصية",
    fullName: "الاسم الكامل", jobTitle: "المسمى المهني", email: "البريد الإلكتروني", phone: "رقم الهاتف",
    location: "الموقع", linkedin: "LinkedIn", portfolio: "الموقع / Portfolio", summary: "نبذة مهنية",
    experience: "الخبرات العملية", experienceHint: "خبرة واحدة في كل سطر", strongVerbs: "أفعال قوية:",
    education: "التعليم", educationHint: "مؤهل واحد في كل سطر", skills: "المهارات", skillsHint: "افصل بين المهارات بفاصلة",
    projects: "المشاريع", projectsHint: "مشروع واحد في كل سطر", otherSections: "أقسام إضافية",
    certifications: "الشهادات (كل شهادة بسطر)", languages: "اللغات (كل لغة بسطر)", sectionOrder: "ترتيب الأقسام",
    dragHint: "اسحب لإعادة الترتيب", documentSetup: "إعدادات المستند", documentLanguage: "لغة السيرة الذاتية",
    paperSize: "حجم الورق", template: "القالب", accentColor: "اللون الرئيسي", font: "الخط", fontSize: "حجم الخط",
    privacyMode: "إخفاء بيانات التواصل في المعاينة", qrLink: "رابط QR Code (افتراضيًا رابط Portfolio)", qrHintEmpty: "سيُنشأ QR من رابط Portfolio عند إضافته.",
    applicationStatus: "حالة التقديم",
    qrReady: "رمز QR جاهز للطباعة.", qrTooLong: `الرابط طويل جدًا؛ الحد ${QR_MAX_BYTES} بايت.`, qrInvalid: "أدخل رابط ويب صالحًا.",
    fitPage: "ضغط في صفحة واحدة",
    resetFit: "إعادة ضبط كثافة الصفحة", jobTracker: "متتبع الوظائف", jobMatcher: "مطابقة إعلان الوظيفة",
    matcherDesc: "الصق وصف الوظيفة لمعرفة مدى توافق سيرتك والكلمات المفتاحية الناقصة.", analyzeJob: "حلّل التوافق",
    atsAudit: "فحص جودة السيرة", auditDesc: "ملاحظات محلية لمساعدتك على تحسين وضوح سيرتك.",
    resumeDoc: "السيرة الذاتية", coverDoc: "خطاب التغطية", referencesDoc: "المراجع", vcardDoc: "بطاقة رقمية",
    downloadPdf: "طباعة / PDF", downloadDoc: "تحميل", localPrivacy: "بياناتك محفوظة محليًا على هذا الجهاز",
    pasteOldCv: "أضف سيرتك الحالية", pasteHint: "الصق النص هنا، وسنحاول استخراج بيانات التواصل والأقسام المعروفة تلقائيًا. راجع النتيجة قبل اعتمادها.",
    extractData: "استخراج البيانات", cancel: "إلغاء", chooseSample: "اختر شخصية جاهزة", sampleDev: "مطور برمجيات",
    sampleDevDesc: "خبرة تقنية ومشاريع", sampleMarketing: "مدير تسويق", sampleMarketingDesc: "استراتيجية ونمو",
    sampleDesign: "مصمم واجهات", sampleDesignDesc: "تصميم وتجربة مستخدم", sampleGraduate: "حديث تخرج",
    sampleGraduateDesc: "تعليم ومشاريع أكاديمية", company: "الشركة", role: "المسمى الوظيفي", addJob: "إضافة وظيفة",
    namePlaceholder: "مثال: أحمد محمد", titlePlaceholder: "مثال: مطور واجهات أمامية", locationPlaceholder: "القاهرة، مصر",
    portfolioPlaceholder: "yourportfolio.com", summaryPlaceholder: "اكتب نبذة عن خبرتك وأبرز نقاط قوتك...",
    experiencePlaceholder: "مطور أول | شركة التقنية | 2022 – الآن\nطوّرت منصة زادت التحويلات بنسبة 30%",
    educationPlaceholder: "بكالوريوس علوم الحاسب | جامعة القاهرة | 2022",
    skillsPlaceholder: "JavaScript، React، التواصل، إدارة المشاريع",
    projectsPlaceholder: "منصة تجارة إلكترونية | طوّرت منتجًا يخدم 10 آلاف مستخدم",
    jobDescriptionPlaceholder: "الصق وصف الوظيفة هنا...", pastePlaceholder: "الصق محتوى سيرتك الذاتية هنا...",
    noJobs: "لم تضف وظائف بعد.", remove: "حذف", coverFields: "تفاصيل خطاب التغطية",
    recipient: "اسم المستلم", companyName: "اسم الشركة", coverBody: "نص الخطاب", coverTemplate: "نموذج جاهز",
    referencesHint: "مرجع واحد في كل سطر: الاسم | المنصب | البريد | الهاتف", downloadVcf: "تحميل جهة اتصال .vcf",
    addSkill: "إضافة", score: "نسبة التوافق", missing: "كلمات مفتاحية ناقصة", matchEmpty: "أضف وصف وظيفة لتحليله.",
    fitWarning: "لم يتسع المحتوى في صفحة واحدة حتى بعد تقليل الكثافة.", resetDone: "أُعيد ضبط إعدادات الصفحة."
  },
  en: {
    brandTag: "Your career workspace", profile: "Profile", newProfile: "＋ New profile", saved: "Saved on this device", saveError: "Could not save on this device",
    workspaceLabel: "WORKSPACE", buildResume: "Build your resume", smartPaste: "Smart paste", sampleData: "Try a sample",
    contentTab: "Content", designTab: "Design", insightsTab: "ATS insights", personalInfo: "Personal information",
    fullName: "Full name", jobTitle: "Professional title", email: "Email", phone: "Phone", location: "Location",
    linkedin: "LinkedIn", portfolio: "Website / Portfolio", summary: "Professional summary",
    experience: "Work experience", experienceHint: "One experience detail per line", strongVerbs: "Strong verbs:",
    education: "Education", educationHint: "One qualification per line", skills: "Skills", skillsHint: "Separate skills with commas",
    projects: "Projects", projectsHint: "One project per line", otherSections: "Additional sections",
    certifications: "Certifications (one per line)", languages: "Languages (one per line)", sectionOrder: "Section order",
    dragHint: "Drag to reorder", documentSetup: "Document setup", documentLanguage: "Resume language", paperSize: "Paper size",
    template: "Template", accentColor: "Accent color", font: "Font", fontSize: "Font size",
    privacyMode: "Hide contact details in preview", qrLink: "QR destination (defaults to Portfolio URL)", qrHintEmpty: "A print-ready QR code is generated locally from your portfolio link.",
    applicationStatus: "Application status",
    qrReady: "QR code is ready to print.", qrTooLong: `Link too long; maximum ${QR_MAX_BYTES} bytes.`, qrInvalid: "Enter a valid website URL.",
    fitPage: "Fit on one page",
    resetFit: "Reset page density", jobTracker: "Job tracker", jobMatcher: "Job description match",
    matcherDesc: "Paste a job description to check resume alignment and missing keywords.", analyzeJob: "Analyze match",
    atsAudit: "Resume quality check", auditDesc: "Private, local suggestions to improve your resume.",
    resumeDoc: "Resume", coverDoc: "Cover letter", referencesDoc: "References", vcardDoc: "Digital card",
    downloadPdf: "Print / PDF", downloadDoc: "Download", localPrivacy: "Your data stays on this device",
    pasteOldCv: "Add your current resume", pasteHint: "Paste text to extract contact details and recognized sections. Review the result before applying.",
    extractData: "Extract details", cancel: "Cancel", chooseSample: "Choose a sample profile", sampleDev: "Software developer",
    sampleDevDesc: "Technical experience and projects", sampleMarketing: "Marketing manager", sampleMarketingDesc: "Strategy and growth",
    sampleDesign: "Product designer", sampleDesignDesc: "Product design and UX", sampleGraduate: "Recent graduate",
    sampleGraduateDesc: "Education and academic projects", company: "Company", role: "Job title", addJob: "Add job",
    namePlaceholder: "e.g. Alex Morgan", titlePlaceholder: "e.g. Frontend Developer", locationPlaceholder: "e.g. Austin, TX",
    portfolioPlaceholder: "yourportfolio.com", summaryPlaceholder: "Summarize your experience and strengths...",
    experiencePlaceholder: "Senior Developer | Acme | 2022 – Present\nImproved conversion by 30%",
    educationPlaceholder: "B.S. Computer Science | State University | 2022",
    skillsPlaceholder: "JavaScript, React, Communication, Project Management",
    projectsPlaceholder: "Commerce platform | Built a product for 10,000 users",
    jobDescriptionPlaceholder: "Paste the job description here...", pastePlaceholder: "Paste your resume text here...",
    noJobs: "No applications yet.", remove: "Remove", coverFields: "Cover letter details", recipient: "Recipient",
    companyName: "Company name", coverBody: "Letter text", coverTemplate: "Suggested starter", referencesHint: "One reference per line: Name | Title | Email | Phone",
    downloadVcf: "Download contact .vcf", addSkill: "Add", score: "Match score", missing: "Missing keywords",
    matchEmpty: "Add a job description to analyze.", fitWarning: "The document still exceeds one page at minimum density.",
    resetDone: "Page settings reset."
  }
};
const sampleProfiles = {
  developer: {
    name: "Alex Morgan", title: "Frontend Developer", email: "alex.morgan@email.com", phone: "+1 555 010 2040", location: "Austin, TX",
    linkedin: "linkedin.com/in/alexmorgan", website: "alexmorgan.dev",
    summary: "Frontend developer with 5 years of experience building accessible web products. Skilled in React, TypeScript, and design systems. Improved conversion and performance through close collaboration with product teams.",
    experience: "Senior Frontend Developer | Northstar Labs | 2022 – Present\nBuilt a React component library used across 4 products and 12 teams\nImproved page performance by 38% and increased conversion by 16%\nFrontend Developer | BrightApps | 2019 – 2022\nLaunched responsive experiences for 50,000 monthly users",
    education: "B.S. Computer Science | University of Texas | 2019",
    skills: "JavaScript, TypeScript, React, CSS, Accessibility, Jest, Git, Agile",
    projects: "Open-source design system | 300+ GitHub stars\nCommunity mentoring platform | Built with React and Node.js",
    certifications: "AWS Cloud Practitioner", languages: "English — Native\nSpanish — Conversational"
  },
  marketing: {
    name: "Jordan Lee", title: "Growth Marketing Manager", email: "jordan.lee@email.com", phone: "+1 555 012 4410", location: "Chicago, IL",
    linkedin: "linkedin.com/in/jordanlee", website: "jordanlee.me",
    summary: "Growth marketing manager with 7 years of experience building data-led acquisition programs. Led cross-functional campaigns that grew qualified pipeline by 42% and improved customer retention.",
    experience: "Growth Marketing Manager | Meridian | 2021 – Present\nIncreased qualified pipeline by 42% through multi-channel campaigns\nManaged a $1.2M annual budget across 6 acquisition channels\nMarketing Specialist | Fieldwork | 2018 – 2021\nRaised email conversion by 24% with audience segmentation",
    education: "B.A. Marketing | Northwestern University | 2018",
    skills: "Growth Strategy, SEO, Google Analytics, Campaign Management, CRM, A/B Testing",
    projects: "Lifecycle marketing refresh | Reduced onboarding drop-off by 18%",
    certifications: "Google Analytics Certification", languages: "English — Native"
  },
  design: {
    name: "Sam Rivera", title: "Product Designer", email: "sam.rivera@email.com", phone: "+1 555 014 8832", location: "Brooklyn, NY",
    linkedin: "linkedin.com/in/samrivera", website: "samrivera.design",
    summary: "Product designer with 4 years of experience translating user research into thoughtful digital products. Partnered with engineering and product teams to improve task completion by 28%.",
    experience: "Product Designer | Orbit | 2022 – Present\nRedesigned account setup and improved completion by 28%\nCreated a shared design system adopted by 3 product teams\nUX Designer | CommonGround | 2020 – 2022\nRan 20+ usability sessions to guide roadmap priorities",
    education: "B.F.A. Interaction Design | Pratt Institute | 2020",
    skills: "Figma, Prototyping, User Research, Design Systems, Accessibility, FigJam",
    projects: "Transit access study | Research and prototype for accessible trip planning",
    certifications: "NN/g UX Certification", languages: "English — Native\nSpanish — Fluent"
  },
  graduate: {
    name: "Taylor Chen", title: "Computer Science Graduate", email: "taylor.chen@email.com", phone: "+1 555 015 7700", location: "Boston, MA",
    linkedin: "linkedin.com/in/taylorchen", website: "taylorchen.dev",
    summary: "Recent computer science graduate with hands-on experience building full-stack applications and collaborating on student research. Interested in accessible products, web development, and solving practical problems.",
    experience: "Software Engineering Intern | Cedar Systems | Summer 2025\nAutomated 12 manual QA checks and reduced test time by 35%\nCollaborated with a team of 5 engineers on a customer dashboard",
    education: "B.S. Computer Science | Northeastern University | 2026\nDean's List | GPA 3.8 / 4.0",
    skills: "Python, JavaScript, React, SQL, Git, Problem Solving, Communication",
    projects: "Campus events platform | Built a full-stack app used by 200 students\nAccessible notes app | React, Node.js, PostgreSQL",
    certifications: "", languages: "English — Native\nMandarin — Conversational"
  }
};

function t(key) {
  return translations[uiLang][key] || translations.en[key] || key;
}

function applyTranslations() {
  $$("[data-i18n]").forEach(node => { node.textContent = t(node.dataset.i18n); });
  $$("[data-placeholder]").forEach(node => { node.placeholder = t(node.dataset.placeholder); });
  $$("[data-i18n-aria]").forEach(node => { node.setAttribute("aria-label", t(node.dataset.i18nAria)); });
  $("#language-toggle").textContent = uiLang === "ar" ? "EN" : "ع";
  $("#save-status span").textContent = document.documentElement.dataset.saved === "error" ? t("saveError") : t("saved");
  document.documentElement.lang = uiLang;
  document.documentElement.dir = uiLang === "ar" ? "rtl" : "ltr";
  document.title = "ProCV Studio";
}

function renderProfileSelect() {
  const select = $("#profile-select");
  select.replaceChildren(...Object.values(state.profiles).map(profile => {
    const option = document.createElement("option");
    option.value = profile.id;
    option.textContent = profile.name;
    option.selected = profile.id === state.activeProfileId;
    return option;
  }));
}

function renderFields() {
  const profile = getActiveProfile();
  $$("[data-field]").forEach(input => {
    const key = input.dataset.field;
    if (document.activeElement !== input && Object.hasOwn(profile.data, key)) input.value = profile.data[key] || "";
  });
  $("#doc-language").value = profile.meta.docLang;
  $("#paper-size").value = profile.meta.paperSize;
  $("#template").value = profile.meta.template;
  $("#accent-color").value = profile.meta.accent;
  $("#font-family").value = profile.meta.font;
  $("#font-size").value = profile.meta.fontSize;
  $("#font-size-value").textContent = `${profile.meta.fontSize} pt`;
  $("#qr-url").value = profile.meta.qrUrl || "";
  const qrStatus = $("#qr-status");
  const qrValue = profile.meta.qrUrl.trim() || profile.data.website.trim();
  if (!qrValue) {
    qrStatus.textContent = t("qrHintEmpty");
    qrStatus.className = "qr-status";
  } else {
    try {
      const url = normalizeQrUrl(qrValue);
      const byteLength = new TextEncoder().encode(url).length;
      qrStatus.textContent = byteLength > QR_MAX_BYTES ? t("qrTooLong") : t("qrReady");
      qrStatus.className = `qr-status${byteLength > QR_MAX_BYTES ? " warning" : " ready"}`;
    } catch (error) {
      if (!(error instanceof TypeError)) throw error;
      qrStatus.textContent = t("qrInvalid");
      qrStatus.className = "qr-status warning";
    }
  }
  $("#summary-count").textContent = `${(profile.data.summary || "").trim().split(/\s+/).filter(Boolean).length} ${uiLang === "ar" ? "كلمة" : "words"}`;
  $("#anonymize").checked = isAnonymized;
  renderProfileSelect();
  renderSectionOrder(profile);
  renderTracker();
}

function renderSectionOrder(profile) {
  const list = $("#section-order");
  list.replaceChildren(...profile.sectionOrder.map(key => {
    const item = document.createElement("li");
    item.draggable = true;
    item.dataset.section = key;
    item.innerHTML = `<span class="drag-handle">⠿</span><span>${escapeHtml(sectionNames[uiLang][key] || key)}</span><span class="order-grip">⋮⋮</span>`;
    return item;
  }));
}

function renderTracker() {
  const container = $("#tracker-list");
  if (!state.tracker.length) {
    container.innerHTML = `<p class="empty-note">${escapeHtml(t("noJobs"))}</p>`;
    return;
  }
  const statuses = uiLang === "ar"
    ? { Applied: "تم التقديم", Interview: "مقابلة", Offer: "عرض وظيفي", Rejected: "مرفوض" }
    : { Applied: "Applied", Interview: "Interview", Offer: "Offer", Rejected: "Rejected" };
  container.replaceChildren(...state.tracker.map((job, index) => {
    const row = document.createElement("div");
    row.className = "tracker-item";
    row.innerHTML = `<div><b>${escapeHtml(job.company)}</b><small>${escapeHtml(job.role)} · ${escapeHtml(job.date)}</small></div>
      <select aria-label="${escapeHtml(t("applicationStatus"))}" data-tracker-status="${index}">
        ${["Applied", "Interview", "Offer", "Rejected"].map(status => `<option value="${status}" ${job.status === status ? "selected" : ""}>${statuses[status]}</option>`).join("")}
      </select><button class="remove-job" data-remove-job="${index}" aria-label="${escapeHtml(t("remove"))}">×</button>`;
    return row;
  }));
}

const coverPresets = {
  en: [
    ["Direct", "I am excited to apply for this opportunity. My experience aligns closely with the role, and I would welcome the chance to contribute to your team."],
    ["Impact-led", "In my recent work, I have focused on delivering measurable outcomes through thoughtful collaboration. I would bring that same approach to your team."],
    ["Career change", "I am bringing a strong foundation in transferable skills and a deliberate commitment to this field. My recent projects have prepared me to contribute from day one."],
    ["Mission-led", "I am drawn to your organization's work and the opportunity to help create meaningful outcomes. I would be glad to bring my experience to this mission."],
    ["Experienced", "Across my career, I have built a track record of delivering results and helping teams do their best work. I am excited about the possibility of bringing that experience to your organization."]
  ],
  ar: [
    ["مباشر", "يسعدني التقدم لهذه الفرصة. تتوافق خبراتي مع متطلبات الدور، وأتطلع إلى فرصة المساهمة ضمن فريقكم."],
    ["الإنجازات", "ركزت في عملي الأخير على تحقيق نتائج واضحة من خلال التعاون الفعال. وأرغب في نقل هذا النهج إلى فريقكم."],
    ["تغيير المسار", "أمتلك مهارات قابلة للنقل والتزامًا جادًا بهذا المجال. وقد ساعدتني مشاريعي الأخيرة على الاستعداد للمساهمة من اليوم الأول."],
    ["الرسالة", "أقدّر ما تقدمه مؤسستكم، وأتطلع للمساهمة في تحقيق نتائج ذات أثر. يسعدني أن أضع خبرتي في خدمة هذه الرسالة."],
    ["الخبرة", "بنيت خلال مسيرتي سجلًا من الإنجازات ومساندة الفرق لتحقيق أفضل أداء. وأتطلع إلى فرصة توظيف هذه الخبرة معكم."]
  ]
};

function renderDocumentExtra() {
  const target = $("#document-extra");
  const profile = getActiveProfile();
  const { data } = profile;
  const viewKey = `${activeDocType}:${state.activeProfileId}:${uiLang}`;
  if (target.dataset.viewKey === viewKey) {
    target.querySelectorAll("[data-field]").forEach(input => {
      if (document.activeElement !== input) input.value = data[input.dataset.field] || "";
    });
    return;
  }
  target.dataset.viewKey = viewKey;
  if (activeDocType === "coverLetter") {
    target.innerHTML = `<div class="extra-fields">
      <b>${escapeHtml(t("coverFields"))}</b>
      <select id="cover-preset" aria-label="${escapeHtml(t("coverTemplate"))}">${coverPresets[uiLang].map((item, index) => `<option value="${index}">${escapeHtml(t("coverTemplate"))} ${index + 1} · ${escapeHtml(item[0])}</option>`).join("")}</select>
      <input data-field="coverRecipient" value="${escapeHtml(data.coverRecipient)}" placeholder="${escapeHtml(t("recipient"))}">
      <input data-field="coverCompany" value="${escapeHtml(data.coverCompany)}" placeholder="${escapeHtml(t("companyName"))}">
      <textarea data-field="coverText" rows="2" placeholder="${escapeHtml(t("coverBody"))}">${escapeHtml(data.coverText)}</textarea>
    </div>`;
  } else if (activeDocType === "references") {
    target.innerHTML = `<div class="extra-fields"><b>${escapeHtml(t("referencesDoc"))}</b><textarea data-field="references" rows="2" placeholder="${escapeHtml(t("referencesHint"))}">${escapeHtml(data.references)}</textarea></div>`;
  } else if (activeDocType === "vcard") {
    target.innerHTML = `<div class="extra-fields"><b>${escapeHtml(t("vcardDoc"))}</b><span>${escapeHtml(t("localPrivacy"))}</span><button id="download-vcf" class="button button-quiet">${escapeHtml(t("downloadVcf"))}</button></div>`;
  } else {
    target.replaceChildren();
  }
}

function renderPaper() {
  const profile = getActiveProfile();
  paper.innerHTML = renderDocument(profile);
  paper.className = `paper template-${profile.meta.template}`;
  paper.dataset.size = profile.meta.paperSize;
  paper.style.setProperty("--accent", profile.meta.accent);
  paper.style.setProperty("--doc-font", profile.meta.font);
  paper.style.setProperty("--doc-font-size", `${profile.meta.fontSize}pt`);
  paper.style.setProperty("--doc-line-height", profile.meta.lineHeight);
  paper.style.setProperty("--doc-margin", `${profile.meta.margin}mm`);
  paper.style.setProperty("--doc-direction", profile.meta.docLang === "ar" ? "rtl" : "ltr");
  paper.style.setProperty("--doc-text-align", profile.meta.docLang === "ar" ? "right" : "left");
  updatePageBreaks(paper, profile.meta.paperSize, pageBadge, profile.meta.docLang, uiLang);
  document.body.classList.toggle("printing-letter", activeDocType === "coverLetter");
}

function renderAudit() {
  const results = auditResume(getActiveProfile(), getActiveProfile().meta.docLang);
  $("#audit-results").replaceChildren(...results.map(result => {
    const item = document.createElement("div");
    item.className = `audit-item ${result.status}`;
    item.innerHTML = `<span>${result.status === "pass" ? "✓" : result.status === "warn" ? "!" : "×"}</span><p>${escapeHtml(result.text)}</p>`;
    return item;
  }));
}

function render() {
  applyTranslations();
  renderFields();
  renderDocumentExtra();
  renderPaper();
  renderAudit();
}

const verbList = {
  en: ["Led", "Built", "Improved", "Launched", "Increased", "Designed", "Reduced", "Delivered"],
  ar: ["قاد", "طوّر", "حسّن", "أطلق", "زاد", "صمّم", "خفّض", "أنجز"]
};
function renderVerbs() {
  $("#verb-list").replaceChildren(...verbList[uiLang].map(verb => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "verb-chip";
    button.textContent = verb;
    button.addEventListener("click", () => {
      const field = $('[data-field="experience"]');
      const start = field.selectionStart;
      const before = field.value.slice(0, start);
      const lineStart = before.lastIndexOf("\n") + 1;
      const next = `${before.slice(0, lineStart)}${verb} ${before.slice(lineStart)}${field.value.slice(start)}`;
      setField("experience", next);
      field.focus();
      field.setSelectionRange(lineStart + verb.length + 1, lineStart + verb.length + 1);
    });
    return button;
  }));
}

let activeField = null;
function setField(key, value) {
  updateProfile(profile => { profile.data[key] = value; }, { record: false });
  const input = $(`[data-field="${key}"]`);
  if (input && input !== document.activeElement) input.value = value;
}

document.addEventListener("focusin", event => {
  if (event.target.matches("[data-field]")) {
    activeField = event.target;
    snapshot();
  }
});
document.addEventListener("focusout", event => {
  if (event.target === activeField) activeField = null;
});
document.addEventListener("input", event => {
  if (event.target.matches("[data-field]")) {
    const { field } = event.target.dataset;
    setField(field, event.target.value);
  }
});

$$(".editor-tab").forEach(button => button.addEventListener("click", () => {
  $$(".editor-tab").forEach(tab => tab.classList.toggle("active", tab === button));
  $$(".tab-panel").forEach(panel => panel.classList.toggle("active", panel.id === `tab-${button.dataset.tab}`));
}));

$$(".doc-tab").forEach(button => button.addEventListener("click", () => {
  $$(".doc-tab").forEach(tab => tab.classList.toggle("active", tab === button));
  setDocumentType(button.dataset.doc);
}));

$("#language-toggle").addEventListener("click", () => {
  setUiLanguage(uiLang === "ar" ? "en" : "ar");
  render();
  renderVerbs();
});
$("#new-profile").addEventListener("click", addProfile);
$("#profile-select").addEventListener("change", event => switchProfile(event.target.value));
$("#undo").addEventListener("click", undo);
$("#redo").addEventListener("click", redo);
document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
    event.preventDefault();
    event.shiftKey ? redo() : undo();
  } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
    event.preventDefault();
    redo();
  }
});

$("#doc-language").addEventListener("change", event => updateProfile(profile => { profile.meta.docLang = event.target.value; }));
$("#paper-size").addEventListener("change", event => updateProfile(profile => { profile.meta.paperSize = event.target.value; }));
$("#template").addEventListener("change", event => updateProfile(profile => { profile.meta.template = event.target.value; }));
$("#accent-color").addEventListener("input", event => updateProfile(profile => { profile.meta.accent = event.target.value; }, { record: false }));
$("#accent-color").addEventListener("focus", snapshot);
$("#font-family").addEventListener("change", event => updateProfile(profile => { profile.meta.font = event.target.value; }));
$("#font-size").addEventListener("input", event => {
  $("#font-size-value").textContent = `${event.target.value} pt`;
  updateProfile(profile => { profile.meta.fontSize = Number(event.target.value); }, { record: false });
});
$("#font-size").addEventListener("focus", snapshot);
$("#qr-url").addEventListener("input", event => updateProfile(profile => { profile.meta.qrUrl = event.target.value; }, { record: false }));
$("#qr-url").addEventListener("focus", snapshot);
$("#anonymize").addEventListener("change", event => setAnonymized(event.target.checked));

$("#smart-paste-open").addEventListener("click", () => $("#smart-paste-dialog").showModal());
$("#parse-paste").addEventListener("click", () => {
  const parsed = parseResumeText($("#paste-input").value);
  if (!Object.keys(parsed).length) {
    $("#paste-input").setCustomValidity(uiLang === "ar" ? "لم يتم العثور على بيانات واضحة. جرّب نصًا يحتوي على بريد أو أقسام معنونة." : "No recognizable details found. Try text with an email or section headings.");
    $("#paste-input").reportValidity();
    $("#paste-input").setCustomValidity("");
    return;
  }
  updateProfile(profile => { Object.assign(profile.data, parsed); });
  $("#smart-paste-dialog").close();
  $("#paste-input").value = "";
});
$("#sample-open").addEventListener("click", () => $("#sample-dialog").showModal());
$$(".sample-option").forEach(button => button.addEventListener("click", () => {
  const sample = sampleProfiles[button.dataset.sample];
  updateProfile(profile => {
    Object.assign(profile.data, sample);
    profile.meta.docLang = "en";
    profile.sectionOrder = button.dataset.sample === "graduate"
      ? ["education", "projects", "experience", "skills", "certifications", "languages", "summary"]
      : ["summary", "experience", "projects", "education", "skills", "certifications", "languages"];
  });
  $("#sample-dialog").close();
}));

let draggedSection;
$("#section-order").addEventListener("dragstart", event => {
  const item = event.target.closest("[data-section]");
  if (!item) return;
  draggedSection = item.dataset.section;
  event.dataTransfer.effectAllowed = "move";
});
$("#section-order").addEventListener("dragover", event => {
  if (event.target.closest("[data-section]")) event.preventDefault();
});
$("#section-order").addEventListener("drop", event => {
  event.preventDefault();
  const target = event.target.closest("[data-section]")?.dataset.section;
  if (!draggedSection || !target || draggedSection === target) return;
  updateProfile(profile => {
    const order = profile.sectionOrder.filter(key => key !== draggedSection);
    order.splice(order.indexOf(target), 0, draggedSection);
    profile.sectionOrder = order;
  });
  draggedSection = null;
});

function renderMatchResult() {
  const text = $("#job-description").value.trim();
  const result = $("#match-result");
  if (!text) {
    result.innerHTML = `<p class="empty-note">${escapeHtml(t("matchEmpty"))}</p>`;
    return;
  }
  const analysis = matchJobDescription(text, getActiveProfile());
  result.innerHTML = `<div class="score-result"><strong>${analysis.score}%</strong><span>${escapeHtml(t("score"))}</span><div class="score-track"><i style="width:${analysis.score}%"></i></div></div>
    <b class="missing-label">${escapeHtml(t("missing"))}</b><div class="keyword-list">${analysis.missingKeywords.length
      ? analysis.missingKeywords.map(word => `<button class="keyword-chip" data-keyword="${escapeHtml(word)}">＋ ${escapeHtml(word)}</button>`).join("")
      : `<span class="empty-note">—</span>`}</div>`;
}
$("#match-job").addEventListener("click", renderMatchResult);
$("#match-result").addEventListener("click", event => {
  const button = event.target.closest("[data-keyword]");
  if (!button) return;
  const current = getActiveProfile().data.skills;
  const skill = button.dataset.keyword;
  if (!current.toLowerCase().includes(skill.toLowerCase())) setField("skills", [current, skill].filter(Boolean).join(", "));
  renderMatchResult();
});

$("#fit-page").addEventListener("click", () => {
  const profile = getActiveProfile();
  snapshot();
  const fit = autoFitOnePage(profile, paper, renderPaper, pageBadge, uiLang);
  state.profiles[state.activeProfileId] = profile;
  saveState();
  renderFields();
  if (!fit) window.alert(t("fitWarning"));
});
$("#reset-fit").addEventListener("click", () => {
  updateProfile(profile => {
    profile.meta.lineHeight = 1.45;
    profile.meta.margin = 16;
    profile.meta.fontSize = 10.5;
  });
  window.alert(t("resetDone"));
});

$("#tracker-add").addEventListener("click", () => {
  const company = $("#tracker-company").value.trim();
  const role = $("#tracker-role").value.trim();
  if (!company || !role) {
    (company ? $("#tracker-role") : $("#tracker-company")).focus();
    return;
  }
  state.tracker.unshift({ company, role, status: "Applied", date: new Date().toLocaleDateString(uiLang === "ar" ? "ar" : "en-US"), profileId: state.activeProfileId });
  $("#tracker-company").value = "";
  $("#tracker-role").value = "";
  saveState();
  renderTracker();
});
$("#tracker-list").addEventListener("change", event => {
  const index = Number(event.target.dataset.trackerStatus);
  if (!Number.isInteger(index) || !state.tracker[index]) return;
  state.tracker[index].status = event.target.value;
  saveState();
});
$("#tracker-list").addEventListener("click", event => {
  const button = event.target.closest("[data-remove-job]");
  if (!button) return;
  state.tracker.splice(Number(button.dataset.removeJob), 1);
  saveState();
  renderTracker();
});

$("#document-extra").addEventListener("change", event => {
  if (event.target.id === "cover-preset") {
    const coverLanguage = getActiveProfile().meta.docLang === "ar" ? "ar" : "en";
    const preset = coverPresets[coverLanguage][Number(event.target.value)];
    if (preset) setField("coverText", preset[1]);
  }
});
$("#document-extra").addEventListener("click", event => {
  if (event.target.id !== "download-vcf") return;
  const blob = new Blob([makeVcf()], { type: "text/vcard;charset=utf-8" });
  downloadBlob(blob, `${safeFilename(getActiveProfile().data.name)}.vcf`);
});

function safeFilename(name) {
  return (name || "procv-document").replace(/[<>:"/\\|?*\x00-\x1F]/g, "-").trim() || "procv-document";
}
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function makeDocumentHtml(profile) {
  const { meta, data } = profile;
  const lang = meta.docLang === "ar" ? "ar" : "en";
  const paperSize = meta.paperSize === "Letter" ? "Letter" : "A4";
  const pageHeight = paperSize === "Letter" ? "279.4mm" : "297mm";
  const safeFont = ["Arial, sans-serif", "Georgia, serif", "Tahoma, sans-serif", "Verdana, sans-serif"].includes(meta.font)
    ? meta.font : "Arial, sans-serif";
  const safeAccent = /^#[\da-f]{6}$/i.test(meta.accent) ? meta.accent : "#3957d7";
  const safeTemplate = ["harvard", "tech", "split", "swiss", "academic", "creative"].includes(meta.template) ? meta.template : "harvard";
  const fontSize = Math.min(12, Math.max(9, Number(meta.fontSize) || 10.5));
  const lineHeight = Math.min(1.6, Math.max(1.15, Number(meta.lineHeight) || 1.45));
  const margin = Math.min(20, Math.max(8, Number(meta.margin) || 16));
  const html = renderDocument({ ...profile, meta: { ...meta, template: safeTemplate } });
  return `<!doctype html><html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(data.name || "Resume")}</title>
  <style>
    @page { size: ${paperSize}; margin: 0 }
    * { box-sizing: border-box }
    body { margin: 0; color: #20283a; font-family: ${safeFont}; font-size: ${fontSize}pt; line-height: ${lineHeight}; }
    .cv-document { width: ${paperSize === "Letter" ? "215.9mm" : "210mm"}; min-height: ${pageHeight}; margin: 0 auto; padding: ${margin}mm; font-size: inherit; line-height: inherit; direction: ${lang === "ar" ? "rtl" : "ltr"}; text-align: ${lang === "ar" ? "right" : "left"}; }
    .cv-header { position: relative; border-bottom: 1px solid #dfe3eb; padding-bottom: 12px; margin-bottom: 17px; }
    .cv-header.has-qr .cv-header-content { padding-inline-end: 29mm; }
    .cv-header h1 { color: ${safeAccent}; margin: 0; font-size: 2.25em; line-height: 1.15; }
    .cv-title { color: #4a566c; margin: 5px 0 7px; font-size: 1.13em; }
    .contact-list { display: flex; flex-wrap: wrap; gap: 4px 12px; color: #707b8e; font-size: .82em; }
    .cv-section { margin: 0 0 15px; break-inside: avoid; }
    .cv-section h2 { margin: 0 0 6px; padding-bottom: 4px; border-bottom: 1px solid #dfe3eb; color: ${safeAccent}; font-size: 1.02em; text-transform: uppercase; letter-spacing: .06em; }
    .cv-section ul { padding-inline-start: 18px; margin: 3px 0 0; }
    .cv-section li { margin: 0 0 4px; }
    .skill-list { display: flex; flex-wrap: wrap; gap: 6px; }
    .skill-list span { padding: 3px 7px; border-radius: 4px; background: #f1f3f8; }
    .cv-tech .cv-header { border-bottom: 3px solid ${safeAccent}; }
    .cv-tech .cv-section h2 { border: 0; border-inline-start: 3px solid ${safeAccent}; padding-inline-start: 8px; }
    .cv-split { border-top: 8px solid ${safeAccent}; }
    .cv-split .cv-header { background: #f5f6fb; padding: 14px; border: 0; }
    .cv-academic .cv-header, .cv-academic .cv-section h2 { text-align: center; }
    .cv-creative .cv-header { padding: 16px; background: ${safeAccent}; color: #fff; border-radius: 0 0 15px 15px; }
    .cv-creative .cv-header h1, .cv-creative .cv-title, .cv-creative .contact-list { color: #fff; }
    .cv-qr { position: absolute; inset-inline-end: 0; top: 0; width: 27mm; text-align: center; color: ${safeAccent}; text-decoration: none; }
    .cv-qr svg { display: block; width: 100%; height: auto; }
    .cv-qr span { display: block; margin-top: 2px; font-size: 7pt; font-weight: 600; }
    .cv-qr-error { position: absolute; inset-inline-end: 0; top: 0; max-width: 27mm; color: #b34a45; font-size: 7pt; }
    .letter-body { line-height: 1.8; }
    .letter-body p { margin: 0 0 17px; }
    .reference-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .reference-card { border: 1px solid #e3e6ee; border-radius: 7px; padding: 12px; break-inside: avoid; }
    .reference-card h3 { color: ${safeAccent}; margin: 0 0 5px; }
    .reference-card p { margin: 2px 0; color: #69758a; }
    @media print { .cv-document { margin: 0; } }
  </style></head><body>${html}</body></html>`;
}
$("#download-doc").addEventListener("click", () => {
  const profile = getActiveProfile();
  if (activeDocType === "vcard") {
    downloadBlob(new Blob([makeVcardHtml(profile)], { type: "text/html;charset=utf-8" }), `${safeFilename(profile.data.name)}-contact.html`);
    return;
  }
  downloadBlob(new Blob([makeDocumentHtml(profile)], { type: "text/html;charset=utf-8" }), `${safeFilename(profile.data.name)}-${activeDocType}.html`);
});
$("#print-document").addEventListener("click", () => window.print());

subscribe(render);
applyTranslations();
renderVerbs();
render();
document.documentElement.dataset.saved = "true";
