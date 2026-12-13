const STOP_WORDS = new Set((
  "a an and are as at be been being by can for from had has have having he her here hers him his i if in into is it its " +
  "me my of on or our ours she so than that the their theirs them then there these they this those through to too was we were " +
  "what when where which who will with would you your yours " +
  "و في من على إلى عن أن إن او أو مع هذا هذه التي الذي هو هي كان كانت يكون يتم لدى كما حسب ضمن جميع بعض"
).split(/\s+/));

const DISPLAY_KEYWORDS = {
  projectmanagement: { en: "Project Management", ar: "إدارة المشاريع" },
  nodejs: { en: "Node.js", ar: "Node.js" },
  javascript: { en: "JavaScript", ar: "JavaScript" },
  typescript: { en: "TypeScript", ar: "TypeScript" },
  userexperience: { en: "UX", ar: "تجربة المستخدم" },
  userinterface: { en: "UI", ar: "واجهة المستخدم" },
  docker: { en: "Docker", ar: "Docker" },
  kubernetes: { en: "Kubernetes", ar: "Kubernetes" },
  postgresql: { en: "PostgreSQL", ar: "PostgreSQL" },
  cicd: { en: "CI/CD", ar: "CI/CD" },
  aws: { en: "AWS", ar: "AWS" }
};

const BOOST_MARKERS = new Set([
  "required", "requirement", "requirements", "must", "musthave", "skills", "experience",
  "qualifications", "expertise", "خبرة", "مهارات", "مطلوب", "المتطلبات", "المؤهلات"
]);

function canonicalize(text) {
  return String(text || "").toLocaleLowerCase()
    .replace(/\breact(?:\s*\.?\s*js|js)\b/gi, " react ")
    .replace(/\bnode(?:\s*\.?\s*js|js)?\b/gi, " nodejs ")
    .replace(/\bjavascript\b|\bjs\b/gi, " javascript ")
    .replace(/\btypescript\b|\bts\b/gi, " typescript ")
    .replace(/\bproject\s+management\b|إدارة\s+المشاريع/giu, " projectmanagement ")
    .replace(/\buser\s+experience\b/gi, " userexperience ")
    .replace(/\buser\s+interface\b/gi, " userinterface ")
    .replace(/\bux\b/gi, " userexperience ")
    .replace(/\bui\b/gi, " userinterface ")
    .replace(/\bci\s*\/\s*cd\b|\bcontinuous integration\b|\bcontinuous delivery\b|\bcontinuous deployment\b/gi, " cicd ")
    .replace(/\bk8s\b|\bkubernetes\b/gi, " kubernetes ")
    .replace(/\bpostgres\b|\bpostgresql\b/gi, " postgresql ")
    .replace(/\bmust[\s-]+have\b/gi, " musthave ");
}

function normalize(text) {
  return canonicalize(text)
    .replace(/[^\p{L}\p{N}+#.%$-]+/gu, " ")
    .split(/\s+/)
    .filter(word => word.length > 1 && !STOP_WORDS.has(word));
}

function requiredKeywords(tokens) {
  const required = new Set();
  for (let index = 0; index < tokens.length; index++) {
    if (!BOOST_MARKERS.has(tokens[index])) continue;
    let added = 0;
    for (let next = index + 1; next < tokens.length && added < 5; next++) {
      if (BOOST_MARKERS.has(tokens[next])) break;
      if (STOP_WORDS.has(tokens[next])) continue;
      required.add(tokens[next]);
      added++;
    }
  }
  return required;
}

function displayKeyword(word, language) {
  const translated = DISPLAY_KEYWORDS[word];
  return translated ? translated[language === "ar" ? "ar" : "en"] : word.replace(/^\p{L}/u, letter => letter.toLocaleUpperCase());
}

function profileText(profile) {
  const data = profile.data || {};
  return [
    data.name, data.title, data.location, data.summary, data.experience,
    data.education, data.skills, data.projects, data.certifications, data.languages
  ].filter(Boolean).join(" ");
}

export function matchJobDescription(jdText, profile) {
  const tokens = normalize(jdText);
  const required = requiredKeywords(tokens);
  const counts = new Map();
  tokens.forEach(token => counts.set(token, (counts.get(token) || 0) + 1));
  const resumeTokens = new Set(normalize(profileText(profile)));
  const language = profile.meta?.docLang;
  const keywords = [...counts.entries()]
    .filter(([word]) => !/^\d+$/.test(word) && !BOOST_MARKERS.has(word))
    .map(([word, count]) => ({
      word,
      display: displayKeyword(word, language),
      weight: Math.min(count, 4) + (required.has(word) ? 2 : 0)
    }))
    .sort((left, right) => right.weight - left.weight)
    .slice(0, 50);
  const totalWeight = keywords.reduce((sum, item) => sum + item.weight, 0);
  const matched = keywords.filter(item => resumeTokens.has(item.word));
  const matchedWeight = matched.reduce((sum, item) => sum + item.weight, 0);
  const missingKeywords = keywords.filter(item => !resumeTokens.has(item.word)).slice(0, 12).map(item => item.display);
  return {
    score: totalWeight ? Math.round((matchedWeight / totalWeight) * 100) : 0,
    missingKeywords,
    matched: matched.length,
    total: keywords.length
  };
}

export function auditResume(profile, language = "en") {
  const data = profile.data;
  const experiences = (data.experience || "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const metricPattern = /\d+%|\$\d+|\d+\+|\d+x/i;
  const metricCount = experiences.filter(line => metricPattern.test(line)).length;
  const words = (data.summary || "").trim().split(/\s+/).filter(Boolean).length;
  const starts = new Map();
  experiences.forEach(line => {
    const first = line.replace(/^[-*•]\s*/, "").split(/\s+/)[0]?.toLocaleLowerCase();
    if (first) starts.set(first, (starts.get(first) || 0) + 1);
  });
  const repeated = [...starts.entries()].filter(([, count]) => count > 2).map(([word]) => word);
  const isAr = language === "ar";
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email || "");
  const personalEmail = /(gmail|yahoo|hotmail|outlook|icloud)\./i.test(data.email || "");
  const alternatives = isAr
    ? ["طوّر", "حسّن", "أطلق", "زاد"]
    : ["Built", "Improved", "Launched", "Increased"];
  return [
    {
      status: validEmail ? (personalEmail ? "warn" : "pass") : data.email ? "fail" : "fail",
      text: !validEmail
        ? (isAr ? "أضف بريدًا إلكترونيًا صالحًا للتواصل." : "Add a valid contact email address.")
        : personalEmail
          ? (isAr ? "استخدم بريدًا احترافيًا باسمك إن أمكن." : "Consider a professional email address using your name.")
          : (isAr ? "البريد الإلكتروني صالح." : "Contact email is valid.")
    },
    {
      status: experiences.length && metricCount / experiences.length >= 0.3 ? "pass" : experiences.length ? "warn" : "fail",
      text: experiences.length
        ? metricCount / experiences.length >= 0.3
          ? (isAr ? "تتضمن الخبرات إنجازات قابلة للقياس." : "Experience includes measurable achievements.")
          : (isAr ? "أضف أرقامًا ونتائج قابلة للقياس إلى الخبرات." : "Add measurable results and numbers to your experience.")
        : (isAr ? "أضف خبراتك أو مشاريعك." : "Add work experience or projects.")
    },
    {
      status: words >= 25 && words <= 65 ? "pass" : words ? "warn" : "fail",
      text: words
        ? words >= 25 && words <= 65
          ? (isAr ? `طول النبذة مناسب (${words} كلمة).` : `Summary length is in range (${words} words).`)
          : (isAr ? `النبذة ${words} كلمة؛ استهدف 25–65 كلمة.` : `Summary is ${words} words; aim for 25–65 words.`)
        : (isAr ? "اكتب نبذة مهنية قصيرة." : "Add a concise professional summary.")
    },
    {
      status: repeated.length ? "warn" : "pass",
      text: repeated.length
        ? (isAr
          ? `نوّع بدايات النقاط المتكررة (${repeated.join(", ")}). جرّب: ${alternatives.join("، ")}.`
          : `Vary repeated bullet openings (${repeated.join(", ")}). Try: ${alternatives.join(", ")}.`)
        : (isAr ? "بدايات نقاط الخبرة متنوعة." : "Experience bullet openings look varied.")
    }
  ];
}
