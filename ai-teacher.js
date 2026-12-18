const db = require('./db');

// Safe recursive-descent math expression evaluator (no eval / Function)
function evaluateMathExpr(raw) {
  const expr = String(raw || '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\bpi\b/gi, String(Math.PI))
    .replace(/\bsqrt\b/gi, 'sqrt')
    .trim();

  if (!expr || expr.length > 120) return null;
  if (!/^[0-9+\-*/^().\s,a-zA-Z]+$/.test(expr)) return null;

  let pos = 0;
  const peek = () => expr[pos] || '';
  const skipWs = () => {
    while (pos < expr.length && /\s/.test(expr[pos])) pos++;
  };

  function parseExpression() {
    let val = parseTerm();
    while (true) {
      skipWs();
      const ch = peek();
      if (ch === '+') {
        pos++;
        val += parseTerm();
      } else if (ch === '-') {
        pos++;
        val -= parseTerm();
      } else {
        break;
      }
    }
    return val;
  }

  function parseTerm() {
    let val = parsePower();
    while (true) {
      skipWs();
      const ch = peek();
      if (ch === '*') {
        pos++;
        val *= parsePower();
      } else if (ch === '/') {
        pos++;
        const d = parsePower();
        if (d === 0) throw new Error('Division by zero');
        val /= d;
      } else {
        break;
      }
    }
    return val;
  }

  function parsePower() {
    let base = parseUnary();
    skipWs();
    if (peek() === '^') {
      pos++;
      const exp = parsePower();
      base = Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary() {
    skipWs();
    if (peek() === '+') {
      pos++;
      return parseUnary();
    }
    if (peek() === '-') {
      pos++;
      return -parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary() {
    skipWs();
    if (peek() === '(') {
      pos++;
      const v = parseExpression();
      skipWs();
      if (peek() !== ')') throw new Error('Missing )');
      pos++;
      return v;
    }

    if (/[a-zA-Z]/.test(peek())) {
      const start = pos;
      while (pos < expr.length && /[a-zA-Z]/.test(expr[pos])) pos++;
      const fn = expr.slice(start, pos).toLowerCase();
      if (fn === 'e') return Math.E;
      skipWs();
      if (peek() !== '(') throw new Error('Expected (');
      pos++;
      const arg = parseExpression();
      skipWs();
      if (peek() !== ')') throw new Error('Missing )');
      pos++;
      if (fn === 'sqrt') return Math.sqrt(arg);
      if (fn === 'abs') return Math.abs(arg);
      if (fn === 'sin') return Math.sin((arg * Math.PI) / 180);
      if (fn === 'cos') return Math.cos((arg * Math.PI) / 180);
      if (fn === 'tan') return Math.tan((arg * Math.PI) / 180);
      if (fn === 'log') return Math.log10(arg);
      if (fn === 'ln') return Math.log(arg);
      throw new Error('Unknown function');
    }

    const numMatch = expr.slice(pos).match(/^\d+(?:\.\d+)?/);
    if (!numMatch) throw new Error('Invalid number');
    pos += numMatch[0].length;
    return Number(numMatch[0]);
  }

  try {
    const result = parseExpression();
    skipWs();
    if (pos !== expr.length || !Number.isFinite(result)) return null;
    return Math.round(result * 1e9) / 1e9;
  } catch {
    return null;
  }
}

function trySolveMathQuestion(q) {
  const lower = q.toLowerCase();

  // Percentage: "25% of 480" or "25 percent of 480"
  const pctMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:%|percent)\s*(?:of|ka|ke)\s*(\d+(?:\.\d+)?)/i);
  if (pctMatch) {
    const p = Number(pctMatch[1]);
    const total = Number(pctMatch[2]);
    const ans = Math.round(((p * total) / 100) * 1e6) / 1e6;
    return [
      `### 🧮 Step-by-Step Percentage Solution`,
      `- **Formula:** \`(Percent / 100) × Total\``,
      `- **Calculation:** \`(${p} / 100) × ${total} = ${ans}\``,
      `- **Answer:** **${ans}**`
    ].join('\n');
  }

  // Quadratic equation: ax^2 + bx + c = 0
  const quadMatch = q.replace(/\s+/g, '').match(/([+-]?\d*)x\^?2([+-]\d*)x([+-]\d+)=0/i);
  if (quadMatch) {
    const parseCoeff = (s, def = 1) => {
      if (s === '' || s === '+') return def;
      if (s === '-') return -def;
      return Number(s);
    };
    const a = parseCoeff(quadMatch[1], 1);
    const b = parseCoeff(quadMatch[2], 1);
    const c = Number(quadMatch[3]);
    if (a !== 0 && Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c)) {
      const D = b * b - 4 * a * c;
      const lines = [
        `### 📐 Quadratic Equation Solution`,
        `Equation: \`${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c} = 0\``,
        `- **Discriminant (D):** \`b² - 4ac = (${b})² - 4(${a})(${c}) = ${D}\``
      ];
      if (D > 0) {
        const r1 = Math.round(((-b + Math.sqrt(D)) / (2 * a)) * 1e4) / 1e4;
        const r2 = Math.round(((-b - Math.sqrt(D)) / (2 * a)) * 1e4) / 1e4;
        lines.push(`- **Roots (D > 0, Real & Distinct):** \`x = (-b ± √D) / 2a\``);
        lines.push(`- **Answer:** **x₁ = ${r1}**, **x₂ = ${r2}**`);
      } else if (D === 0) {
        const r = Math.round((-b / (2 * a)) * 1e4) / 1e4;
        lines.push(`- **Roots (D = 0, Real & Equal):** **x = ${r}**`);
      } else {
        const real = Math.round((-b / (2 * a)) * 1e4) / 1e4;
        const imag = Math.round((Math.sqrt(-D) / (2 * a)) * 1e4) / 1e4;
        lines.push(`- **Complex Roots (D < 0):** **x = ${real} ± ${imag}i**`);
      }
      return lines.join('\n');
    }
  }

  // Prime check or factorial or LCM/HCF
  const factMatch = lower.match(/(?:factorial|!)\s*(?:of\s*)?(\d+)/) || q.match(/(\d+)\s*!/);
  if (factMatch) {
    const n = Number(factMatch[1]);
    if (n >= 0 && n <= 20) {
      let f = 1;
      for (let i = 2; i <= n; i++) f *= i;
      return `### 🧮 Factorial\n- **${n}! = ${f}**`;
    }
  }

  // Direct math expression extraction
  const cleaned = q
    .replace(/^(?:what is|solve|calculate|eval|compute|find|batao|nikalo)\s+/i, '')
    .replace(/[=?]+$/g, '')
    .trim();
  if (/[0-9]/.test(cleaned) && /[+\-*/^()]|sqrt|sin|cos|tan|log|ln/i.test(cleaned)) {
    const val = evaluateMathExpr(cleaned);
    if (val !== null) {
      return [
        `### 🧮 Calculation Result`,
        `- **Expression:** \`${cleaned}\``,
        `- **Answer:** **${val}**`
      ].join('\n');
    }
  }

  return null;
}

const TOPIC_GUIDES = [
  {
    keywords: ['ohm', 'kirchhoff', 'resistance', 'current', 'voltage', 'circuit'],
    answer: `### ⚡ Electricity: Ohm's Law & Kirchhoff's Rules
- **Ohm's Law:** \`V = I × R\` (at constant temperature), where \`V\` = Voltage (Volt), \`I\` = Current (Ampere), \`R\` = Resistance (Ohm).
- **Series Resistors:** \`R_eq = R₁ + R₂ + ...\` (Current same, Voltage divides).
- **Parallel Resistors:** \`1/R_eq = 1/R₁ + 1/R₂ + ...\` (Voltage same, Current divides).
- **Power:** \`P = V·I = I²R = V²/R\`.
- **Kirchhoff's Laws:** KCL (\`∑I = 0\` at junction -> conservation of charge), KVL (\`∑V = 0\` in loop -> conservation of energy).`
  },
  {
    keywords: ['newton', 'force', 'momentum', 'kinematics', 'acceleration', 'velocity', 'motion'],
    answer: `### 🚀 Mechanics: Newton's Laws & Equations of Motion
- **3 Equations of Motion (uniform acceleration):**
  1. \`v = u + at\`
  2. \`s = ut + ½at²\`
  3. \`v² = u² + 2as\`
- **Newton's 1st Law (Inertia):** Body stays at rest or uniform motion unless acted on by net external force.
- **Newton's 2nd Law:** \`F = dp/dt = m·a\` (1 Newton = 10⁵ dyne).
- **Newton's 3rd Law:** Every action has an equal and opposite reaction (on different bodies).`
  },
  {
    keywords: ['lens', 'mirror', 'refraction', 'optics', 'focal', 'snell'],
    answer: `### 🔭 Ray Optics Formula Sheet
- **Mirror Formula:** \`1/f = 1/v + 1/u\`, Magnification \`m = -v/u\`
- **Lens Formula:** \`1/f = 1/v - 1/u\`, Magnification \`m = v/u\`
- **Power of Lens:** \`P = 1/f(in meters)\` (Dioptre, D)
- **Snell's Law:** \`n₁ sin(i) = n₂ sin(r)\`
- **Sign Convention:** Distances measured in direction of incident light are positive.`
  },
  {
    keywords: ['mole', 'molarity', 'molality', 'ph', 'acid', 'base', 'chemistry', 'periodic'],
    answer: `### ⚗️ Chemistry Essentials (NEET / JEE / Boards)
- **Moles (n):** \`n = Given Mass / Molar Mass = Particles / N_A\` (\`N_A = 6.022 × 10²³\`)
- **Molarity (M):** \`Moles of solute / Volume of solution (L)\` (temperature dependent)
- **Molality (m):** \`Moles of solute / Mass of solvent (kg)\` (temperature independent)
- **pH Formula:** \`pH = -log₁₀[H⁺]\`, at 25°C \`pH + pOH = 14\``
  },
  {
    keywords: ['mitosis', 'meiosis', 'dna', 'rna', 'photosynthesis', 'cell', 'nephron', 'heart', 'ecg', 'biology', 'anatomy', 'physiology'],
    answer: `### 🧬 Biology & Medical Quick Concept
- **Mitosis vs Meiosis:** Mitosis = 2 identical diploid (2n) daughter cells (growth/repair). Meiosis = 4 haploid (n) gametes with crossing over in Pachytene (Prophase I).
- **Central Dogma:** \`DNA --(Transcription)--> mRNA --(Translation)--> Protein\`.
- **Photosynthesis:** Light reaction in **Thylakoid/Grana** (produces ATP, NADPH, O₂); Calvin Cycle (C3) in **Stroma** (RuBisCO fixes CO₂).
- **Human Heart & ECG:** SA Node = natural pacemaker. P wave = atrial depolarization, QRS = ventricular depolarization, T wave = ventricular repolarization.`
  },
  {
    keywords: ['samas', 'sandhi', 'alankar', 'ras', 'hindi', 'समास', 'संधि', 'अलंकार', 'uppp', 'up police'],
    answer: `### 📘 हिंदी व्याकरण (UP Police / Boards / Competitive)
- **संधि के 3 भेद:** स्वर संधि (दीर्घ, गुण, वृद्धि, यण, अयादि), व्यंजन संधि, विसर्ग संधि।
- **समास के 6 मुख्य भेद:**
  1. **अव्ययीभाव:** प्रथम पद अव्यय/प्रधान (जैसे: *यथाशक्ति, प्रतिदिन*)
  2. **तत्पुरुष:** द्वितीय पद प्रधान, कारक चिह्न का लोप (जैसे: *राजपुत्र*)
  3. **कर्मधारय:** विशेषण-विशेष्य या उपमेय-उपमान (जैसे: *नीलकमल*)
  4. **द्विगु:** प्रथम पद संख्यावाची (जैसे: *चौराहा, पंचवटी*)
  5. **द्वंद्व:** दोनों पद प्रधान, बीच में 'और/या' (जैसे: *माता-पिता*)
  6. **बहुव्रीहि:** दोनों पद मिलकर तीसरा अर्थ दें (जैसे: *दशानन, पीतांबर*)`
  },
  {
    keywords: ['constitution', 'article', 'polity', 'fundamental', 'ssc', 'railway', 'ntpc', 'gk', 'history', 'gs'],
    answer: `### 🏛️ Indian Polity & GS High-Yield Notes (SSC / Railway / UP Police / Arts)
- **Fundamental Rights (Part III, Articles 12–35):**
  - Art. 14–18: Right to Equality (Art. 17 = Abolition of Untouchability)
  - Art. 19–22: Right to Freedom (Art. 21 = Right to Life, Art. 21A = Right to Education)
  - Art. 23–24: Against Exploitation | Art. 25–28: Freedom of Religion
  - Art. 32: Constitutional Remedies (*Heart & Soul of Constitution* — Dr. B.R. Ambedkar)
- **Key Schedules & Amendments:** 42nd Amendment (1976 = Mini Constitution), 44th (1978), 73rd (Panchayati Raj), 86th (RTE), 101st (GST).`
  },
  {
    keywords: ['profit', 'loss', 'interest', 'speed', 'distance', 'time', 'ratio', 'percentage', 'average', 'tense', 'grammar'],
    answer: `### 🏆 Competitive Maths & English Formula Cheat-Sheet (SSC / Railway / UPPP)
- **Profit %:** \`(Profit / CP) × 100\`, **Discount %:** \`(Discount / MP) × 100\`
- **Simple Interest:** \`SI = (P × R × T) / 100\` | **Compound:** \`A = P(1 + R/100)^T\`
- **Speed-Time-Distance:** \`km/h × (5/18) = m/s\`, Average Speed = \`2xy / (x + y)\` (equal distances)
- **Work & Time:** If A takes \`x\` days and B takes \`y\` days -> together = \`(xy) / (x + y)\` days.`
  }
];

async function callExternalGeminiIfConfigured(question, history, catalogContext) {
  const apiKey = process.env.GEMINI_API_KEY || db.getSetting('gemini_api_key');
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemPrompt = [
    'You are "StudyVolet AI Guru", a friendly, accurate Indian AI teacher.',
    'You help Indian students across Medical (MBBS), NEET, JEE, Boards (Class 9-12), Arts, Class 1-8, SSC, UP Police (UPPP), and Railway NTPC.',
    'Reply in the same language/style as the student (Hindi, Hinglish, or English).',
    'Give clear step-by-step solutions, formulas, and exam tips. Keep formatting clean in Markdown.',
    catalogContext ? `Relevant StudyVolet resources you can mention if helpful:\n${catalogContext}` : ''
  ].filter(Boolean).join('\n\n');

  const contents = [];
  if (Array.isArray(history)) {
    for (const msg of history.slice(-6)) {
      if (!msg || !msg.text) continue;
      contents.push({
        role: msg.role === 'ai' ? 'model' : 'user',
        parts: [{ text: String(msg.text).slice(0, 1200) }]
      });
    }
  }
  contents.push({ role: 'user', parts: [{ text: question }] });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.4, maxOutputTokens: 1024 }
      })
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return text ? String(text).trim() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function askAiTeacher(question, section = 'general', history = []) {
  const cleanQ = String(question || '').trim();
  const catalog = db.searchCatalogForAi(`${cleanQ} ${section !== 'general' ? section : ''}`);

  const catalogLines = [];
  if (catalog.teachers.length) {
    catalogLines.push('Teachers: ' + catalog.teachers.map((t) => `${t.name} (${t.subject})`).join('; '));
  }
  if (catalog.videos.length) {
    catalogLines.push('Videos: ' + catalog.videos.map((v) => `${v.title} [${v.video_url}]`).join('; '));
  }

  // 1) Try live Gemini API if configured
  const liveAnswer = await callExternalGeminiIfConfigured(cleanQ, history, catalogLines.join('\n'));
  if (liveAnswer) {
    return {
      mode: 'gemini-live',
      answer: liveAnswer,
      recommendations: catalog
    };
  }

  // 2) Built-in Smart AI Guru Solver
  const parts = [];
  const mathAns = trySolveMathQuestion(cleanQ);
  if (mathAns) parts.push(mathAns);

  const lower = cleanQ.toLowerCase();
  for (const guide of TOPIC_GUIDES) {
    if (guide.keywords.some((kw) => lower.includes(kw))) {
      parts.push(guide.answer);
      break;
    }
  }

  if (catalog.teachers.length || catalog.videos.length || catalog.materials.length) {
    const recLines = ['### 📚 Recommended on StudyVolet'];
    for (const t of catalog.teachers.slice(0, 3)) {
      recLines.push(`- 👩‍🏫 **${t.name}** — ${t.subject} (${t.language})${t.contact_url ? ` → [YouTube](${t.contact_url})` : ''}`);
    }
    for (const v of catalog.videos.slice(0, 2)) {
      recLines.push(`- 🎬 **${v.title}**${v.video_url ? ` → [Watch](${v.video_url})` : ''}`);
    }
    for (const m of catalog.materials.slice(0, 2)) {
      recLines.push(`- 📝 **${m.title}**`);
    }
    parts.push(recLines.join('\n'));
  }

  if (parts.length === 0) {
    parts.push([
      `### 🤖 StudyVolet AI Guru`,
      `Aapka sawaal: **"${cleanQ}"**`,
      ``,
      `Main ye sab turant solve aur guide kar sakta hoon:`,
      `- **🧮 Maths & Numericals:** koi bhi calculation (\`25% of 480\`, \`(15*8)+sqrt(144)\`), quadratic equation (\`x^2-5x+6=0\`), ya \`5!\` bhejein.`,
      `- **🔬 Science / Medical / NEET / JEE:** \`Ohm's law\`, \`Newton\`, \`Optics\`, \`Mole/pH\`, \`Mitosis/DNA/ECG\`, \`Anatomy\` poochein.`,
      `- **🏛️ SSC / UP Police / Railway / Arts:** \`Constitution Articles\`, \`Samas/Sandhi\`, \`Profit-Loss/SI/CI\` formula poochein.`,
      `- **👩‍🏫 Teacher Finder:** kisi bhi subject ya exam ka naam likhein (jaise \`SSC Maths teacher\` ya \`NEET Biology\`) — main best free Indian teachers aur playlists suggest kar doonga!`
    ].join('\n'));
  }

  return {
    mode: 'built-in',
    answer: parts.join('\n\n'),
    recommendations: catalog
  };
}

module.exports = {
  askAiTeacher
};
