const jobInput = document.querySelector("#jobInput");
const candidateInput = document.querySelector("#candidateInput");
const fileInput = document.querySelector("#fileInput");
const rankBtn = document.querySelector("#rankBtn");
const loadSampleBtn = document.querySelector("#loadSampleBtn");
const exportBtn = document.querySelector("#exportBtn");
const results = document.querySelector("#results");
const roleInsights = document.querySelector("#roleInsights");
const cardTemplate = document.querySelector("#candidateCardTemplate");

let latestRanking = [];

const skillLexicon = [
  "python", "javascript", "typescript", "react", "next.js", "node", "fastapi", "django", "flask",
  "java", "spring", "c++", "c#", "go", "rust", "sql", "postgresql", "mysql", "mongodb",
  "aws", "azure", "gcp", "docker", "kubernetes", "terraform", "linux", "ci/cd", "rest api",
  "graphql", "machine learning", "deep learning", "nlp", "llm", "data science", "pandas",
  "spark", "airflow", "tableau", "power bi", "excel", "figma", "product management",
  "salesforce", "hubspot", "seo", "performance marketing", "content strategy", "recruiting",
  "sourcing", "screening", "ats", "greenhouse", "lever", "workday", "customer success",
  "project management", "agile", "scrum", "cybersecurity", "compliance", "fintech", "healthcare"
];

const leadershipTerms = [
  "led", "owned", "managed", "mentored", "hired", "architected", "launched", "founded",
  "strategy", "roadmap", "stakeholder", "cross-functional", "team lead", "principal"
];

const impactTerms = [
  "increased", "reduced", "improved", "grew", "saved", "optimized", "automated", "scaled",
  "revenue", "latency", "conversion", "retention", "cost", "efficiency", "users", "%"
];

function normalize(text) {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

function unique(items) {
  return [...new Set(items.filter(Boolean))];
}

function extractSkills(text) {
  const normalized = normalize(text);
  return skillLexicon.filter((skill) => normalized.includes(skill));
}

function extractYears(text) {
  const matches = [...text.matchAll(/(\d{1,2})\+?\s*(?:years|yrs)\b/gi)].map((match) => Number(match[1]));
  return matches.length ? Math.max(...matches) : 0;
}

function extractSentences(text) {
  return text
    .replace(/\n+/g, ". ")
    .split(/(?<=[.!?])\s+|(?:\s+-\s+)/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 24);
}

function extractEvidence(text, terms, fallbackCount = 3) {
  const sentences = extractSentences(text);
  const ranked = sentences
    .map((sentence) => {
      const lower = normalize(sentence);
      const score = terms.reduce((sum, term) => sum + (lower.includes(term) ? 1 : 0), 0) + (/\d|%|\$/.test(sentence) ? 1 : 0);
      return { sentence, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, fallbackCount)
    .map((item) => item.sentence);

  return ranked.length ? ranked : sentences.slice(0, fallbackCount);
}

function parseRole(jobText) {
  const skills = extractSkills(jobText);
  const years = extractYears(jobText);
  const lower = normalize(jobText);
  const seniority = lower.includes("senior") || years >= 5 ? "Senior" : lower.includes("lead") ? "Lead" : "Mid-level";
  const responsibilityEvidence = extractEvidence(jobText, ["build", "own", "lead", "manage", "design", "scale", "analyze"], 4);

  return {
    skills,
    years,
    seniority,
    responsibilities: responsibilityEvidence,
    mustHave: skills.slice(0, Math.min(8, skills.length))
  };
}

function parseCandidates(rawText) {
  return rawText
    .split(/\n\s*---+\s*\n/g)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((text, index) => {
      const lines = text.split(/\n/).map((line) => line.trim()).filter(Boolean);
      const name = inferName(lines, index);
      const title = inferTitle(lines);
      const skills = extractSkills(text);
      const years = extractYears(text);
      const achievements = extractEvidence(text, impactTerms, 4);
      const leadership = extractEvidence(text, leadershipTerms, 2);

      return { id: index + 1, name, title, text, skills, years, achievements, leadership };
    });
}

function inferName(lines, index) {
  const firstUseful = lines.find((line) => !line.includes("@") && line.length <= 60);
  return firstUseful ? firstUseful.replace(/resume|curriculum vitae/gi, "").trim() || `Candidate ${index + 1}` : `Candidate ${index + 1}`;
}

function inferTitle(lines) {
  const titleLine = lines.find((line) => /engineer|manager|designer|analyst|developer|recruiter|scientist|specialist|lead|consultant/i.test(line));
  return titleLine || "Profile summary";
}

function scoreCandidate(candidate, role, weights) {
  const matchedSkills = candidate.skills.filter((skill) => role.skills.includes(skill));
  const skillScore = role.skills.length ? matchedSkills.length / role.skills.length : 0.25;
  const seniorityScore = role.years ? Math.min(candidate.years / role.years, 1) : Math.min(candidate.years / 5, 1);
  const impactScore = Math.min(candidate.achievements.length / 4, 1);
  const leadershipScore = Math.min(candidate.leadership.length / 2, 1);
  const contextScore = semanticOverlap(candidate.text, role.responsibilities.join(" "));

  const totalWeight = weights.skill + weights.impact + weights.seniority + 20;
  const score = Math.round(
    ((skillScore * weights.skill) +
      (impactScore * weights.impact) +
      (seniorityScore * weights.seniority) +
      (((leadershipScore + contextScore) / 2) * 20)) /
      totalWeight *
      100
  );

  const missingSkills = role.mustHave.filter((skill) => !candidate.skills.includes(skill));

  return {
    ...candidate,
    score,
    matchedSkills,
    missingSkills,
    breakdown: {
      skill: Math.round(skillScore * 100),
      impact: Math.round(impactScore * 100),
      seniority: Math.round(seniorityScore * 100),
      context: Math.round(contextScore * 100)
    }
  };
}

function semanticOverlap(source, target) {
  const stopWords = new Set(["and", "the", "for", "with", "that", "this", "from", "into", "will", "are", "you", "our", "has", "have"]);
  const sourceWords = new Set(normalize(source).split(/\W+/).filter((word) => word.length > 3 && !stopWords.has(word)));
  const targetWords = normalize(target).split(/\W+/).filter((word) => word.length > 3 && !stopWords.has(word));
  if (!targetWords.length) return 0.3;
  const hits = targetWords.filter((word) => sourceWords.has(word)).length;
  return Math.min(hits / Math.max(targetWords.length, 1) + 0.15, 1);
}

function buildBrief(candidate, role) {
  const skillText = candidate.matchedSkills.length
    ? `matches on ${candidate.matchedSkills.slice(0, 6).join(", ")}`
    : "has limited direct skill overlap in the provided text";
  const yearsText = candidate.years ? `${candidate.years}+ years of experience` : "experience level not clearly stated";
  const roleText = role.seniority.toLowerCase();
  return `${candidate.name} appears to be a ${roleText} candidate with ${yearsText} and ${skillText}. The ranking is based on explicit skills, impact evidence, seniority signals, and contextual similarity to the role.`;
}

function renderRoleInsights(role) {
  roleInsights.className = "criteria-list";
  roleInsights.innerHTML = `
    <div>
      <h4>Detected seniority</h4>
      <p>${role.seniority}${role.years ? `, ${role.years}+ years expected` : ""}</p>
    </div>
    <div>
      <h4>Key skills</h4>
      <div class="criteria-chip-row">${renderChips(role.skills.length ? role.skills : ["No explicit skills detected"])}</div>
    </div>
    <div>
      <h4>Responsibilities</h4>
      <ul>${role.responsibilities.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
    </div>
  `;
}

function renderChips(items) {
  return items.map((item) => `<span class="chip">${escapeHtml(item)}</span>`).join("");
}

function renderResults(ranked, role) {
  results.className = "";
  results.innerHTML = "";
  if (!ranked.length) {
    results.className = "empty-state";
    results.textContent = "No candidates found. Paste candidate text separated by --- or upload text files.";
    return;
  }

  ranked.slice(0, 20).forEach((candidate, index) => {
    const node = cardTemplate.content.cloneNode(true);
    node.querySelector(".candidate-rank").textContent = `#${index + 1}`;
    node.querySelector("h3").textContent = candidate.name;
    node.querySelector(".candidate-title").textContent = candidate.title;
    node.querySelector(".score-pill").textContent = `${candidate.score}/100`;
    node.querySelector(".brief").textContent = buildBrief(candidate, role);

    fillList(node.querySelector(".evidence-list"), candidate.achievements.slice(0, 3));
    const gaps = candidate.missingSkills.length
      ? candidate.missingSkills.slice(0, 4).map((skill) => `Validate missing requirement: ${skill}`)
      : ["No major must-have skill gap detected in the provided text."];
    fillList(node.querySelector(".gap-list"), gaps);

    node.querySelector(".score-breakdown").innerHTML = [
      `Skill ${candidate.breakdown.skill}%`,
      `Impact ${candidate.breakdown.impact}%`,
      `Seniority ${candidate.breakdown.seniority}%`,
      `Context ${candidate.breakdown.context}%`
    ].map((metric) => `<span class="metric">${metric}</span>`).join("");

    results.appendChild(node);
  });
}

function fillList(list, items) {
  list.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    list.appendChild(li);
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function readUploadedFiles(files) {
  const texts = await Promise.all([...files].map((file) => file.text().then((text) => `${file.name}\n${text}`)));
  const existing = candidateInput.value.trim();
  candidateInput.value = [existing, texts.join("\n---\n")].filter(Boolean).join("\n---\n");
}

function rankCandidates() {
  const jobText = jobInput.value.trim();
  const candidateText = candidateInput.value.trim();
  if (!jobText || !candidateText) {
    alert("Please add both a job description and at least one candidate profile.");
    return;
  }

  const role = parseRole(jobText);
  const candidates = parseCandidates(candidateText);
  const weights = {
    skill: Number(document.querySelector("#skillWeight").value),
    impact: Number(document.querySelector("#impactWeight").value),
    seniority: Number(document.querySelector("#seniorityWeight").value)
  };

  latestRanking = candidates
    .map((candidate) => scoreCandidate(candidate, role, weights))
    .sort((a, b) => b.score - a.score)
    .slice(0, 20);

  renderRoleInsights(role);
  renderResults(latestRanking, role);
  exportBtn.disabled = !latestRanking.length;
}

function exportCsv() {
  const rows = [
    ["Rank", "Name", "Score", "Title", "Matched Skills", "Gaps", "Top Evidence"],
    ...latestRanking.map((candidate, index) => [
      index + 1,
      candidate.name,
      candidate.score,
      candidate.title,
      candidate.matchedSkills.join("; "),
      candidate.missingSkills.join("; "),
      candidate.achievements[0] || ""
    ])
  ];
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "top-20-candidate-ranking.csv";
  link.click();
  URL.revokeObjectURL(link.href);
}

function loadSampleData() {
  jobInput.value = `Senior Backend Engineer
We need a senior engineer with 5+ years of experience building production APIs and scalable backend services. Must have Python, FastAPI or Django, PostgreSQL, REST API design, Docker, AWS, and strong ownership. Nice to have Kubernetes, Terraform, and experience improving latency or reliability. The person will design services, mentor engineers, work cross-functionally with product, and own delivery for high-volume systems.`;

  candidateInput.value = `Aarav Sharma
Senior Backend Engineer
6 years experience building Python, FastAPI, PostgreSQL, Docker, and AWS services. Led migration from a monolith to microservices and reduced API latency by 42%. Owned REST API design for a payments platform processing 3M requests per day. Mentored two junior engineers and improved deployment reliability with CI/CD.
---
Meera Iyer
Data Analyst
4 years experience with SQL, Tableau, Power BI, Excel, and customer analytics. Increased retention reporting accuracy by 30% and automated weekly dashboards. Strong stakeholder communication but limited backend engineering experience.
---
Kabir Malhotra
Backend Developer
5 years experience with Django, PostgreSQL, REST API development, Docker, Linux, and AWS. Built internal tools that saved 18 hours per week for operations teams. Improved query performance by 55% and worked with product managers on roadmap planning.
---
Nisha Rao
Platform Engineer
7 years experience with Kubernetes, Terraform, AWS, Docker, CI/CD, Python, and reliability engineering. Led infrastructure cost reduction of 28%. Has strong platform ownership but less direct Django or FastAPI experience.`;
}

fileInput.addEventListener("change", (event) => readUploadedFiles(event.target.files));
rankBtn.addEventListener("click", rankCandidates);
exportBtn.addEventListener("click", exportCsv);
loadSampleBtn.addEventListener("click", loadSampleData);
