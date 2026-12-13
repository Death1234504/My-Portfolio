const PAGE_MM = { A4: 297, Letter: 279.4 };

export function updatePageBreaks(paper, paperSize, badge, documentLanguage = "en", interfaceLanguage = document.documentElement.lang) {
  paper.querySelectorAll(".page-break-marker").forEach(marker => marker.remove());
  const pageHeight = PAGE_MM[paperSize] * 96 / 25.4;
  const contentHeight = paper.scrollHeight;
  const totalPages = Math.max(1, Math.ceil(Math.max(0, contentHeight - 2) / pageHeight));
  for (let page = 1; page < totalPages; page++) {
    const marker = document.createElement("div");
    marker.className = "page-break-marker";
    marker.style.top = `${page * pageHeight}px`;
    marker.innerHTML = `<span>${documentLanguage === "ar" ? `نهاية الصفحة ${page}` : `Page ${page} ends here`}</span>`;
    paper.append(marker);
  }
  badge.textContent = totalPages === 1 ? (interfaceLanguage === "ar" ? "صفحة واحدة" : "1 page") : (interfaceLanguage === "ar" ? `${totalPages} صفحات` : `${totalPages} pages`);
  return totalPages;
}

export function autoFitOnePage(profile, paper, render, badge, interfaceLanguage = document.documentElement.lang) {
  const pageHeight = PAGE_MM[profile.meta.paperSize] * 96 / 25.4;
  profile.meta.lineHeight = 1.45;
  profile.meta.margin = 16;
  profile.meta.fontSize = 10.5;
  const steps = [
    { key: "lineHeight", min: 1.22, reduce: value => Math.max(1.22, +(value - 0.04).toFixed(2)) },
    { key: "margin", min: 10, reduce: value => Math.max(10, value - 1) },
    { key: "fontSize", min: 9, reduce: value => Math.max(9, value - 0.25) }
  ];
  for (const step of steps) {
    while (paper.scrollHeight > pageHeight + 2 && profile.meta[step.key] > step.min) {
      profile.meta[step.key] = step.reduce(profile.meta[step.key]);
      render();
      if (paper.scrollHeight <= pageHeight + 2) break;
    }
    if (paper.scrollHeight <= pageHeight + 2) break;
  }
  updatePageBreaks(paper, profile.meta.paperSize, badge, profile.meta.docLang, interfaceLanguage);
  return paper.scrollHeight <= pageHeight + 2;
}
