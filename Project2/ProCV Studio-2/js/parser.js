const SECTION_HEADERS = {
  summary: /^(summary|professional summary|profile|نبذة(?: مهنية)?|الملخص المهني)\s*:?\s*$/i,
  experience: /^(experience|work experience|professional experience|employment|work history|الخبرات(?: العملية)?|الخبرة العملية|الخبرات المهنية)\s*:?\s*$/i,
  education: /^(education|academic background|التعليم|المؤهلات العلمية)\s*:?\s*$/i,
  skills: /^(skills|key skills|technical skills|المهارات|المهارات التقنية|المهارات الأساسية)\s*:?\s*$/i,
  projects: /^(projects|selected projects|المشاريع|المشروعات)\s*:?\s*$/i,
  certifications: /^(certifications|certificates|الشهادات|الدورات)\s*:?\s*$/i,
  languages: /^(languages|اللغات)\s*:?\s*$/i
};

export function parseResumeText(text) {
  const source = String(text || "");
  const result = {};
  const email = source.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phone = source.match(/(\+?\d{1,3}[\s.-]?)?\(?\d{3,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}/);
  const linkSource = email ? source.replace(email[0], "") : source;
  const links = (linkSource.match(/\b(?:https?:\/\/|www\.)[^\s,;<>]+|\b(?:[a-z0-9-]+\.)+[a-z]{2,63}(?:\/[^\s,;<>]*)?/ig) || [])
    .map(link => link.replace(/[).!?]+$/, ""));
  if (email) result.email = email[0];
  if (phone) result.phone = phone[0].trim();
  const linkedin = links.find(link => /linkedin\.com/i.test(link));
  const github = links.find(link => /github\.com/i.test(link));
  const website = links.find(link => !/linkedin\.com|github\.com/i.test(link));
  if (linkedin) result.linkedin = linkedin;
  if (website || github) result.website = website || github;

  const lines = source.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const headerIndex = lines.findIndex(line => Object.values(SECTION_HEADERS).some(regex => regex.test(line)));
  const preamble = lines.slice(0, headerIndex < 0 ? 6 : headerIndex);
  const candidates = preamble.map(line => line.replace(/^(name|full name|الاسم)\s*:\s*/i, "").trim())
    .filter(line => line && !/@/.test(line) && !/https?:\/\//i.test(line) && !/^\+?[\d\s().-]+$/.test(line));
  const nameCandidate = candidates[0];
  if (nameCandidate && nameCandidate.length < 72) result.name = nameCandidate;
  const titleCandidate = candidates.slice(1).find(line => line.length < 80 && !/,/.test(line) && !/\d{3}/.test(line));
  if (titleCandidate && !/^(resume|curriculum vitae|السيرة الذاتية)$/i.test(titleCandidate)) result.title = titleCandidate;
  const locationCandidate = candidates.find(line => line !== nameCandidate && /,/.test(line) && line.length < 100);
  if (locationCandidate) result.location = locationCandidate;

  let section = "";
  const sections = Object.fromEntries(Object.keys(SECTION_HEADERS).map(key => [key, []]));
  for (const line of lines) {
    const found = Object.entries(SECTION_HEADERS).find(([, regex]) => regex.test(line));
    if (found) {
      section = found[0];
      continue;
    }
    if (section) sections[section].push(line);
  }
  for (const [key, content] of Object.entries(sections)) {
    if (content.length) result[key] = content.join("\n");
  }
  return result;
}
