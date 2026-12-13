import { getActiveProfile, activeDocType, isAnonymized } from "./state.js";
import { createQrSvg, normalizeQrUrl } from "./qr.js";

export function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

const SECTION_LABELS = {
  en: { summary: "Professional Summary", experience: "Experience", projects: "Projects", education: "Education", skills: "Skills", certifications: "Certifications", languages: "Languages" },
  ar: { summary: "نبذة مهنية", experience: "الخبرات العملية", projects: "المشاريع", education: "التعليم", skills: "المهارات", certifications: "الشهادات", languages: "اللغات" }
};

function visibleContact(value, fakeValue) {
  return isAnonymized && value ? fakeValue : value;
}

function safeUrl(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

function lines(text) {
  return (text || "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}

function renderSection(key, data, lang) {
  const label = SECTION_LABELS[lang][key];
  if (!data[key]?.trim()) return "";
  if (key === "summary") return `<section class="cv-section"><h2>${label}</h2><p class="summary-copy">${escapeHtml(data.summary)}</p></section>`;
  const items = key === "skills"
    ? data.skills.split(/[,،;；\n]+/).map(item => item.trim()).filter(Boolean)
    : lines(data[key]);
  return `<section class="cv-section"><h2>${label}</h2>${key === "skills"
    ? `<div class="skill-list">${items.map(item => `<span>${escapeHtml(item)}</span>`).join("")}</div>`
    : `<ul>${items.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`}</section>`;
}

function renderHeader(data, lang, { includeQr = false } = {}) {
  const contact = [
    visibleContact(data.email, "alex@example.com"),
    visibleContact(data.phone, "+1 (555) 019-2834"),
    data.location,
    data.linkedin,
    data.website
  ].filter(Boolean);
  let qrMarkup = "";
  if (includeQr && data.metaQr) {
    try {
      const portfolioUrl = normalizeQrUrl(data.metaQr);
      qrMarkup = `<a class="cv-qr" href="${escapeHtml(portfolioUrl)}" rel="noopener noreferrer" title="${lang === "ar" ? "افتح ملف الأعمال" : "Open portfolio"}">${createQrSvg(portfolioUrl)}<span>${lang === "ar" ? "ملف الأعمال" : "Portfolio"}</span></a>`;
    } catch (error) {
      if (!(error instanceof TypeError || error instanceof RangeError)) throw error;
      const message = error instanceof RangeError
        ? (lang === "ar" ? "رابط QR أطول من المسموح" : "QR link is too long")
        : (lang === "ar" ? "أدخل رابط ويب صالحًا لإنشاء QR" : "Enter a valid website URL for the QR code");
      qrMarkup = `<span class="cv-qr-error">${escapeHtml(message)}</span>`;
    }
  }
  return `<header class="cv-header${qrMarkup ? " has-qr" : ""}"><div class="cv-header-content"><h1>${escapeHtml(visibleContact(data.name, "Alex Morgan") || (lang === "ar" ? "اسمك" : "Your Name"))}</h1>
    ${data.title ? `<p class="cv-title">${escapeHtml(data.title)}</p>` : ""}
    ${contact.length ? `<div class="contact-list">${contact.map(value => `<span>${escapeHtml(value)}</span>`).join("")}</div>` : ""}
    </div>${qrMarkup}</header>`;
}

function renderResume(profile) {
  const { data, meta, sectionOrder } = profile;
  const lang = meta.docLang === "ar" ? "ar" : "en";
  const order = Array.isArray(sectionOrder) ? sectionOrder : Object.keys(SECTION_LABELS.en);
  const header = renderHeader({ ...data, metaQr: meta.qrUrl || data.website }, lang, { includeQr: true });
  const sections = order.map(key => renderSection(key, data, lang)).join("");
  return `<div class="cv-document cv-${meta.template}" lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}">${header}<div class="cv-body">${sections}</div></div>`;
}

function renderCoverLetter(profile) {
  const { data, meta } = profile;
  const lang = meta.docLang === "ar" ? "ar" : "en";
  const salutation = lang === "ar" ? "السيد/ة" : "Dear";
  const closing = lang === "ar" ? "مع خالص التقدير،" : "Sincerely,";
  const body = data.coverText || (lang === "ar" ? "اكتب خطابًا مخصصًا يوضح سبب اهتمامك بالدور، وكيف تتوافق خبراتك مع احتياجات الفريق." : "Write a tailored note explaining your interest in the role and how your experience aligns with the team's needs.");
  return `<div class="cv-document cv-${meta.template} cover-document" lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}">
    ${renderHeader(data, lang)}<article class="letter-body"><p>${escapeHtml(data.location || "")}${data.location ? " · " : ""}${new Date().toLocaleDateString(lang === "ar" ? "ar" : "en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
    <p>${salutation} ${escapeHtml(data.coverRecipient || (lang === "ar" ? "مدير التوظيف" : "Hiring Manager"))}${data.coverCompany ? `، ${escapeHtml(data.coverCompany)}` : ""}</p>
    ${body.split(/\n{2,}/).map(paragraph => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`).join("")}
    <p>${closing}<br><b>${escapeHtml(data.name || "")}</b></p></article></div>`;
}

function renderReferences(profile) {
  const { data, meta } = profile;
  const lang = meta.docLang === "ar" ? "ar" : "en";
  const references = lines(data.references).map(line => line.split("|").map(part => part.trim()));
  return `<div class="cv-document cv-${meta.template}" lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}">
    ${renderHeader(data, lang)}<div class="cv-body"><section class="cv-section"><h2>${lang === "ar" ? "المراجع المهنية" : "Professional References"}</h2>
    ${references.length ? `<div class="reference-grid">${references.map(parts => `<article class="reference-card"><h3>${escapeHtml(parts[0] || "")}</h3><p>${escapeHtml(parts[1] || "")}</p><p>${escapeHtml(parts[2] || "")}</p><p>${escapeHtml(parts[3] || "")}</p></article>`).join("")}</div>` : `<p>${lang === "ar" ? "أضف مرجعًا في لوحة التحرير (كل سطر: الاسم | المنصب | البريد | الهاتف)." : "Add references in the editor (one per line: Name | Title | Email | Phone)."}</p>`}
    </section></div></div>`;
}

export function renderDocument(profile = getActiveProfile()) {
  if (activeDocType === "coverLetter") return renderCoverLetter(profile);
  if (activeDocType === "references") return renderReferences(profile);
  if (activeDocType === "vcard") return renderVcardPreview(profile);
  return renderResume(profile);
}

function renderVcardPreview(profile) {
  const { data, meta } = profile;
  const lang = meta.docLang === "ar" ? "ar" : "en";
  const links = [
    [visibleContact(data.email, "alex@example.com"), "mailto:"],
    [visibleContact(data.phone, "+1 (555) 019-2834"), "tel:"],
    [data.linkedin, "url"],
    [data.website, "url"]
  ].filter(([value]) => value).map(([value, kind]) => {
    const href = kind === "url" ? safeUrl(value) : `${kind}${value}`;
    return href ? `<a href="${escapeHtml(href)}" rel="noopener noreferrer">${escapeHtml(value)}</a>` : "";
  }).join("");
  return `<div class="vcard-preview" lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}">
    <div class="vcard-orb">P</div><p class="eyebrow">${lang === "ar" ? "بطاقة تواصل رقمية" : "DIGITAL CONTACT CARD"}</p><h1>${escapeHtml(visibleContact(data.name, "Alex Morgan") || (lang === "ar" ? "اسمك" : "Your Name"))}</h1>
    <p class="vcard-title">${escapeHtml(data.title || "")}</p><p>${escapeHtml(data.summary || "")}</p>
    <div class="vcard-links">${links}</div>
  </div>`;
}

export function makeVcardHtml(profile = getActiveProfile()) {
  const { data } = profile;
  const lang = profile.meta.docLang === "ar" ? "ar" : "en";
  const cardTitle = lang === "ar" ? "بطاقة تواصل رقمية" : "Digital Contact Card";
  const saveContact = lang === "ar" ? "حفظ جهة الاتصال (.vcf)" : "Save contact (.vcf)";
  const safe = escapeHtml;
  const linkedinUrl = safeUrl(data.linkedin);
  const portfolioUrl = safeUrl(data.website);
  const vcf = encodeURIComponent(makeVcf(profile));
  return `<!doctype html><html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${safe(data.name || cardTitle)}</title>
  <style>body{font:16px/1.6 Arial,sans-serif;background:#f4f6fb;color:#17233c;margin:0;padding:40px}.card{max-width:560px;margin:6vh auto;background:white;border-radius:22px;padding:38px;box-shadow:0 15px 50px #12204418}h1{margin:0;color:#253f9c}.muted{color:#69758c}.links a{display:block;color:#334ec1;margin:10px 0}</style>
  <main class="card"><p class="muted">ProCV Studio · ${cardTitle}</p><h1>${safe(data.name || "")}</h1><p>${safe(data.title || "")}</p><p>${safe(data.summary || "")}</p>
  <div class="links">${data.email ? `<a href="mailto:${safe(data.email)}">${safe(data.email)}</a>` : ""}${data.phone ? `<a href="tel:${safe(data.phone)}">${safe(data.phone)}</a>` : ""}${linkedinUrl ? `<a href="${safe(linkedinUrl)}" rel="noopener noreferrer">LinkedIn</a>` : ""}${portfolioUrl ? `<a href="${safe(portfolioUrl)}" rel="noopener noreferrer">Portfolio</a>` : ""}<a download="${safe((data.name || "contact").replace(/[^a-z0-9_-]+/gi, "-") || "contact")}.vcf" href="data:text/vcard;charset=utf-8,${vcf}">${saveContact}</a></div></main></html>`;
}

export function makeVcf(profile = getActiveProfile()) {
  const data = profile.data;
  const escapeVcf = value => String(value || "").replace(/([,;\\])/g, "\\$1").replace(/\r?\n/g, "\\n");
  return ["BEGIN:VCARD", "VERSION:3.0", `FN:${escapeVcf(data.name)}`, `TITLE:${escapeVcf(data.title)}`,
    data.email ? `EMAIL:${escapeVcf(data.email)}` : "",
    data.phone ? `TEL;TYPE=CELL:${escapeVcf(data.phone)}` : "",
    safeUrl(data.website) ? `URL:${escapeVcf(safeUrl(data.website))}` : "",
    "END:VCARD"].filter(Boolean).join("\r\n");
}
