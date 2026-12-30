const db = require('./db');

// ---------------------------------------------------------------------------
// 1. Safe Recursive-Descent Math Evaluator & Quantitative Aptitude Solver
// ---------------------------------------------------------------------------

function gcd(a, b) {
  a = Math.abs(Math.trunc(a));
  b = Math.abs(Math.trunc(b));
  while (b !== 0) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a;
}

function lcm(a, b) {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.trunc((a / gcd(a, b)) * b));
}

function isPrimeNumber(n) {
  n = Math.trunc(n);
  if (n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  for (let i = 3; i * i <= n; i += 2) {
    if (n % i === 0) return false;
  }
  return true;
}

function primeFactors(n) {
  n = Math.abs(Math.trunc(n));
  const out = [];
  if (n < 2) return out;
  while (n % 2 === 0) {
    out.push(2);
    n /= 2;
  }
  for (let i = 3; i * i <= n; i += 2) {
    while (n % i === 0) {
      out.push(i);
      n /= i;
    }
  }
  if (n > 1) out.push(n);
  return out;
}

function factorial(n) {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}

function fmtNum(v, digits = 4) {
  if (!Number.isFinite(v)) return String(v);
  const p = Math.pow(10, digits);
  return String(Math.round(v * p) / p);
}

function evaluateMathExpr(raw) {
  const expr = String(raw || '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, String(Math.PI))
    .replace(/\bpi\b/gi, String(Math.PI))
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/√\s*(\d+(?:\.\d+)?)/g, 'sqrt($1)')
    .trim();

  if (!expr || expr.length > 140) return null;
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
      if (fn === 'cbrt') return Math.cbrt(arg);
      if (fn === 'abs') return Math.abs(arg);
      if (fn === 'round') return Math.round(arg);
      if (fn === 'exp') return Math.exp(arg);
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

  // Percentage increase/decrease: "increase from 200 to 250" or "200 se 250"
  const pctChangeMatch = q.match(/(?:increase|decrease|change|badh|ghat).*?(\d+(?:\.\d+)?)\s*(?:to|se)\s*(\d+(?:\.\d+)?)/i);
  if (pctChangeMatch) {
    const a = Number(pctChangeMatch[1]);
    const b = Number(pctChangeMatch[2]);
    if (a !== 0) {
      const diff = b - a;
      const pct = (diff / a) * 100;
      return [
        `### 🧮 Percentage Change Solution`,
        `- **Formula:** \`((New - Old) / Old) × 100\``,
        `- **Calculation:** \`((${b} - ${a}) / ${a}) × 100 = (${fmtNum(diff)}) / ${a} × 100\``,
        `- **Answer:** **${pct >= 0 ? '+' : ''}${fmtNum(pct, 2)}%** (${pct >= 0 ? 'Increase' : 'Decrease'})`
      ].join('\n');
    }
  }

  // Percentage: "25% of 480" or "25 percent of 480"
  const pctMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:%|percent)\s*(?:of|ka|ke)\s*(\d+(?:\.\d+)?)/i);
  if (pctMatch) {
    const p = Number(pctMatch[1]);
    const total = Number(pctMatch[2]);
    const ans = (p * total) / 100;
    return [
      `### 🧮 Step-by-Step Percentage Solution`,
      `- **Formula:** \`(Percent / 100) × Total\``,
      `- **Calculation:** \`(${p} / 100) × ${total} = ${fmtNum(ans, 4)}\``,
      `- **Answer:** **${fmtNum(ans, 4)}**`
    ].join('\n');
  }

  // "X is what percent of Y"
  const whatPctMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:is\s+)?(?:what|kitna|kitne)\s*(?:%|percent|pratishat)\s*(?:of|hai|ka)\s*(\d+(?:\.\d+)?)/i);
  if (whatPctMatch) {
    const part = Number(whatPctMatch[1]);
    const whole = Number(whatPctMatch[2]);
    if (whole !== 0) {
      return [
        `### 🧮 Percentage Finder`,
        `- **Formula:** \`(Part / Whole) × 100\``,
        `- **Calculation:** \`(${part} / ${whole}) × 100\``,
        `- **Answer:** **${fmtNum((part / whole) * 100, 2)}%**`
      ].join('\n');
    }
  }

  // Quadratic equation: ax^2 + bx + c = 0
  const quadMatch = q.replace(/\s+/g, '').replace(/²/g, '^2').match(/([+-]?\d*)x\^?2([+-]\d*)x([+-]\d+)=0/i);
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
        `### 📐 Quadratic Equation (Step-by-Step)`,
        `Equation: \`${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c} = 0\``,
        `- **Step 1 — Discriminant:** \`D = b² - 4ac = (${b})² - 4(${a})(${c}) = ${D}\``,
        `- **Sum of roots:** \`α + β = -b/a = ${fmtNum(-b / a)}\``,
        `- **Product of roots:** \`α·β = c/a = ${fmtNum(c / a)}\``
      ];
      if (D > 0) {
        const r1 = (-b + Math.sqrt(D)) / (2 * a);
        const r2 = (-b - Math.sqrt(D)) / (2 * a);
        lines.push(`- **Step 2 — Roots (D > 0, Real & Distinct):** \`x = (-b ± √D) / 2a\``);
        lines.push(`- **Answer:** **x₁ = ${fmtNum(r1)}**, **x₂ = ${fmtNum(r2)}**`);
      } else if (D === 0) {
        const r = -b / (2 * a);
        lines.push(`- **Step 2 — Roots (D = 0, Real & Equal):** **x = ${fmtNum(r)}**`);
      } else {
        const real = -b / (2 * a);
        const imag = Math.sqrt(-D) / (2 * a);
        lines.push(`- **Step 2 — Complex Roots (D < 0):** **x = ${fmtNum(real)} ± ${fmtNum(imag)}i**`);
      }
      return lines.join('\n');
    }
  }

  // Linear equation: ax + b = c (e.g., 2x + 5 = 15, 3x-4=8)
  const linMatch = q.replace(/\s+/g, '').match(/^([+-]?\d*)x([+-]\d+)?=([+-]?\d+(?:\.\d+)?)$/i);
  if (linMatch) {
    const a = linMatch[1] === '' || linMatch[1] === '+' ? 1 : linMatch[1] === '-' ? -1 : Number(linMatch[1]);
    const b = linMatch[2] ? Number(linMatch[2]) : 0;
    const c = Number(linMatch[3]);
    if (a !== 0 && Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c)) {
      const x = (c - b) / a;
      return [
        `### 📏 Linear Equation Solution`,
        `- **Given:** \`${a}x ${b >= 0 ? '+' : ''}${b} = ${c}\``,
        `- **Step 1:** \`${a}x = ${c} - (${b}) = ${fmtNum(c - b)}\``,
        `- **Step 2:** \`x = ${fmtNum(c - b)} / ${a}\``,
        `- **Answer:** **x = ${fmtNum(x)}**`
      ].join('\n');
    }
  }

  // Simple & Compound Interest: "SI of 5000 at 10% for 2 years" or "P=5000 R=10 T=2"
  const siCiMatch = q.match(/(?:\bsi\b|\bci\b|interest|byaj|vyaj).*?(\d+(?:\.\d+)?).*?(\d+(?:\.\d+)?)\s*%?.*?(\d+(?:\.\d+)?)\s*(?:yr|year|years|saal|sal)/i);
  const prtMatch = q.match(/p\s*=\s*(\d+(?:\.\d+)?).*?r\s*=\s*(\d+(?:\.\d+)?).*?t\s*=\s*(\d+(?:\.\d+)?)/i);
  if (siCiMatch || prtMatch) {
    const m = prtMatch || siCiMatch;
    const P = Number(m[1]);
    const R = Number(m[2]);
    const T = Number(m[3]);
    const si = (P * R * T) / 100;
    const amountCI = P * Math.pow(1 + R / 100, T);
    const ci = amountCI - P;
    return [
      `### 💰 Simple & Compound Interest`,
      `- **Given:** Principal \`P = ₹${P}\`, Rate \`R = ${R}%\`, Time \`T = ${T} years\``,
      `- **Simple Interest (SI):** \`(P × R × T) / 100 = ₹${fmtNum(si, 2)}\` (Amount = **₹${fmtNum(P + si, 2)}**)`,
      `- **Compound Interest (CI):** \`P(1 + R/100)^T - P = ₹${fmtNum(ci, 2)}\` (Amount = **₹${fmtNum(amountCI, 2)}**)`,
      `- **Difference (CI − SI):** **₹${fmtNum(ci - si, 2)}**`
    ].join('\n');
  }

  // Profit / Loss: "CP=500 SP=650"
  const plMatch = q.match(/cp\s*=\s*(\d+(?:\.\d+)?).*?sp\s*=\s*(\d+(?:\.\d+)?)/i);
  if (plMatch) {
    const cp = Number(plMatch[1]);
    const sp = Number(plMatch[2]);
    if (cp > 0) {
      const diff = sp - cp;
      const pct = (diff / cp) * 100;
      const label = diff >= 0 ? 'Profit' : 'Loss';
      return [
        `### 📊 Profit & Loss Calculation`,
        `- **CP = ₹${cp}**, **SP = ₹${sp}**`,
        `- **${label}:** \`₹${fmtNum(Math.abs(diff), 2)}\``,
        `- **${label} %:** \`(${fmtNum(Math.abs(diff), 2)} / ${cp}) × 100 = ${fmtNum(Math.abs(pct), 2)}%\``
      ].join('\n');
    }
  }

  // km/h <-> m/s conversion
  const speedConv = q.match(/(\d+(?:\.\d+)?)\s*(km\/h|kmph|m\/s)\s*(?:to|in|into|mein)\s*(km\/h|kmph|m\/s)/i);
  if (speedConv) {
    const val = Number(speedConv[1]);
    const from = speedConv[2].toLowerCase();
    const to = speedConv[3].toLowerCase();
    if (from.startsWith('k') && to.startsWith('m')) {
      return `### 🚆 Speed Conversion\n- Formula: \`km/h × (5/18) = m/s\`\n- **${val} km/h = ${fmtNum((val * 5) / 18, 3)} m/s**`;
    }
    if (from.startsWith('m') && to.startsWith('k')) {
      return `### 🚆 Speed Conversion\n- Formula: \`m/s × (18/5) = km/h\`\n- **${val} m/s = ${fmtNum((val * 18) / 5, 3)} km/h**`;
    }
  }

  // LCM / HCF
  if (/\b(lcm|hcf|gcd)\b/i.test(lower)) {
    const nums = (q.match(/\d+/g) || []).map(Number).filter((n) => n > 0 && n <= 1e7).slice(0, 6);
    if (nums.length >= 2) {
      const h = nums.reduce((a, b) => gcd(a, b));
      const l = nums.reduce((a, b) => lcm(a, b));
      return [
        `### 🔢 LCM & HCF Solution`,
        `- **Numbers:** \`${nums.join(', ')}\``,
        `- **HCF (GCD):** **${h}**`,
        `- **LCM:** **${l}**`,
        nums.length === 2 ? `- **Check:** \`LCM × HCF = ${l * h}\` and \`a × b = ${nums[0] * nums[1]}\`` : ''
      ].filter(Boolean).join('\n');
    }
  }

  // Prime check & factorization
  const primeMatch = q.match(/(?:is\s+)?(\d+)\s*(?:is\s+)?(?:a\s+)?prime/i) || q.match(/(?:prime\s+factors?|factors?)\s*(?:of|ka)\s*(\d+)/i);
  if (primeMatch) {
    const n = Number(primeMatch[1]);
    if (n >= 0 && n <= 1e9) {
      const prime = isPrimeNumber(n);
      const factors = primeFactors(n);
      return [
        `### 🔍 Prime Number & Factorization`,
        `- **Number:** \`${n}\``,
        `- **Is Prime?** **${prime ? 'Yes ✅ (Prime Number)' : 'No ❌ (Composite / Non-Prime)'}**`,
        factors.length ? `- **Prime Factorization:** \`${factors.join(' × ')}\`` : ''
      ].filter(Boolean).join('\n');
    }
  }

  // Average / Mean / Median
  if (/\b(average|mean|median|ausat)\b/i.test(lower)) {
    const nums = (q.match(/-?\d+(?:\.\d+)?/g) || []).map(Number).filter(Number.isFinite).slice(0, 20);
    if (nums.length >= 2) {
      const sum = nums.reduce((a, b) => a + b, 0);
      const mean = sum / nums.length;
      const sorted = [...nums].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      const median = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
      return [
        `### 📈 Average / Mean & Median`,
        `- **Data (${nums.length} values):** \`${nums.join(', ')}\``,
        `- **Sum:** \`${fmtNum(sum)}\``,
        `- **Mean (Average):** \`${fmtNum(sum)} / ${nums.length}\` = **${fmtNum(mean)}**`,
        `- **Median:** **${fmtNum(median)}** (Sorted: \`${sorted.join(', ')}\`)`
      ].join('\n');
    }
  }

  // Permutation nPr & Combination nCr
  const permMatch = q.match(/(\d+)\s*([pPcC])\s*(\d+)/);
  if (permMatch && Number(permMatch[1]) <= 20 && Number(permMatch[3]) <= Number(permMatch[1])) {
    const n = Number(permMatch[1]);
    const r = Number(permMatch[3]);
    const isPerm = permMatch[2].toUpperCase() === 'P';
    const ans = isPerm
      ? factorial(n) / factorial(n - r)
      : factorial(n) / (factorial(r) * factorial(n - r));
    return [
      `### 🧮 ${isPerm ? 'Permutation (nPr)' : 'Combination (nCr)'}`,
      `- **Formula:** \`${isPerm ? 'n! / (n - r)!' : 'n! / (r! × (n - r)!)'}\``,
      `- **Answer:** **${n}${isPerm ? 'P' : 'C'}${r} = ${ans}**`
    ].join('\n');
  }

  // Factorial
  const factMatch = lower.match(/(?:factorial|!)\s*(?:of\s*)?(\d+)/) || q.match(/(\d+)\s*!/);
  if (factMatch) {
    const n = Number(factMatch[1]);
    if (n >= 0 && n <= 20) {
      return `### 🧮 Factorial\n- **${n}! = ${factorial(n)}**`;
    }
  }

  // Direct math expression extraction
  const cleaned = q
    .replace(/^(?:what is|solve|calculate|eval|compute|find|batao|nikalo|kitna hoga)\s+/i, '')
    .replace(/[=?]+$/g, '')
    .trim();
  if (/[0-9]/.test(cleaned) && /[+\-*/^()√]|sqrt|cbrt|sin|cos|tan|log|ln/i.test(cleaned)) {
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

// ---------------------------------------------------------------------------
// 2. Comprehensive All-Stream Academic Knowledge Base
// ---------------------------------------------------------------------------

const TOPIC_GUIDES = [
  // --- PHYSICS ---
  {
    keywords: ['ohm', 'kirchhoff', 'resistance', 'current', 'voltage', 'circuit', 'electricity', 'capacitor'],
    topic: 'Electricity & Circuits',
    answer: `### ⚡ Electricity: Ohm's Law, Kirchhoff & Capacitors
- **Ohm's Law:** \`V = I × R\` (constant T). Power: \`P = VI = I²R = V²/R\`.
- **Series Resistors:** \`R_eq = R₁ + R₂ + ...\` (Current same, Voltage divides).
- **Parallel Resistors:** \`1/R_eq = 1/R₁ + 1/R₂ + ...\` (Voltage same, Current divides).
- **Kirchhoff's Laws:** **KCL** (\`∑I = 0\`, charge conservation) & **KVL** (\`∑V = 0\`, energy conservation).
- **Capacitors:** Series \`1/C_eq = 1/C₁ + 1/C₂\`, Parallel \`C_eq = C₁ + C₂\`, Energy \`U = ½CV²\`.
- **Exam Tip:** NEET/JEE mein Wheatstone bridge balanced condition \`P/Q = R/S\` aur drift velocity \`v_d = eEτ/m\` zaroor revise karein.`
  },
  {
    keywords: ['newton', 'force', 'momentum', 'kinematics', 'acceleration', 'velocity', 'motion', 'projectile', 'friction'],
    topic: 'Mechanics & Newton Laws',
    answer: `### 🚀 Mechanics: Motion, Newton's Laws & Friction
- **3 Equations of Motion (uniform \`a\`):**
  1. \`v = u + at\`
  2. \`s = ut + ½at²\`
  3. \`v² = u² + 2as\`
- **Newton's Laws:** 1st = Inertia | 2nd = \`F = dp/dt = ma\` | 3rd = Equal & opposite action-reaction.
- **Projectile Motion:** Max Height \`H = u²sin²θ / 2g\`, Range \`R = u²sin2θ / g\`, Time \`T = 2usinθ / g\`.
- **Friction:** \`f_s(max) = μ_s N\`, \`f_k = μ_k N\` (\`μ_s > μ_k\`).`
  },
  {
    keywords: ['work', 'energy', 'power', 'gravitation', 'kepler', 'escape velocity', 'torque', 'rotational'],
    topic: 'Work, Energy & Gravitation',
    answer: `### ⚙️ Work, Energy, Power & Gravitation
- **Work-Energy Theorem:** \`W_net = ΔKE = ½mv² - ½mu²\`.
- **Power:** \`P = W/t = F·v\`.
- **Gravitation:** \`F = Gm₁m₂/r²\`, \`g = GM/R²\`. Depth: \`g' = g(1 - d/R)\`, Height: \`g' ≈ g(1 - 2h/R)\`.
- **Escape Velocity:** \`v_e = √(2gR) ≈ 11.2 km/s\` (Earth). Orbital: \`v_o = √(gR)\`.
- **Kepler's 3rd Law:** \`T² ∝ r³\`.`
  },
  {
    keywords: ['lens', 'mirror', 'refraction', 'optics', 'focal', 'snell', 'prism', 'diffraction', 'interference'],
    topic: 'Optics',
    answer: `### 🔭 Ray & Wave Optics Formula Sheet
- **Mirror Formula:** \`1/f = 1/v + 1/u\`, Magnification \`m = -v/u\`.
- **Lens Formula:** \`1/f = 1/v - 1/u\`, Magnification \`m = v/u\`, Power \`P = 1/f(m)\` (Dioptre).
- **Snell's Law:** \`n₁ sin i = n₂ sin r\`, Critical angle \`sin θ_c = 1/n\`.
- **Lens Maker's Formula:** \`1/f = (n - 1)(1/R₁ - 1/R₂)\`.
- **YDSE Fringe Width:** \`β = λD / d\`.`
  },
  {
    keywords: ['magnetism', 'magnetic', 'faraday', 'lenz', 'emi', 'inductance', 'transformer', 'semiconductor', 'diode', 'bohr', 'photoelectric', 'modern physics'],
    topic: 'Magnetism & Modern Physics',
    answer: `### 🧲 Magnetism, EMI & Modern Physics (High Weightage!)
- **Lorentz Force:** \`F = q(E + v × B)\`, Current wire \`F = ILB sin θ\`.
- **Faraday's Law:** \`ε = -N dΦ/dt\` (minus sign = Lenz's Law, energy conservation).
- **Photoelectric Effect (Einstein):** \`hν = Φ₀ + KE_max\`, Stopping potential \`eV₀ = KE_max\`.
- **de Broglie Wavelength:** \`λ = h / p = h / √(2mE)\`.
- **Bohr Hydrogen Energy:** \`E_n = -13.6 / n² eV\`, Radius \`r_n = 0.529 n² Å\`.
- **Exam Tip:** NEET & JEE Main mein Modern Physics + Semiconductors = minimum 4–6 guaranteed easy marks questions!`
  },
  {
    keywords: ['thermodynamics', 'carnot', 'entropy', 'enthalpy', 'gibbs', 'ideal gas', 'boyle', 'charles'],
    topic: 'Thermodynamics',
    answer: `### 🔥 Thermodynamics & Gas Laws
- **Ideal Gas Law:** \`PV = nRT\` (\`R = 8.314 J/mol·K = 0.0821 L·atm/mol·K\`).
- **1st Law:** \`ΔU = Q - W\` (Physics) | \`ΔU = q + w\` (Chemistry).
- **Carnot Efficiency:** \`η = 1 - T_c / T_h\` (Kelvin mandatory!).
- **Gibbs Free Energy:** \`ΔG = ΔH - TΔS\` (\`ΔG < 0\` = spontaneous).
- **Adiabatic:** \`PV^γ = const\`, Isothermal: \`PV = const\`.`
  },

  // --- CHEMISTRY ---
  {
    keywords: ['mole', 'molarity', 'molality', 'normality', 'ph', 'acid', 'base', 'buffer', 'periodic', 'hybridization', 'vsepr', 'chemical bonding'],
    topic: 'Physical & Inorganic Chemistry',
    answer: `### ⚗️ Chemistry High-Yield Formulas (NEET / JEE / Boards)
- **Moles:** \`n = Mass / Molar Mass = V(STP)/22.4 L = N / N_A\` (\`N_A = 6.022 × 10²³\`).
- **Molarity (M):** \`n_solute / V_solution(L)\` (temp dependent) vs **Molality (m):** \`n_solute / Mass_solvent(kg)\` (temp independent).
- **pH:** \`pH = -log₁₀[H⁺]\`, \`pH + pOH = 14\` (25°C). Henderson Buffer: \`pH = pK_a + log([Salt]/[Acid])\`.
- **Hybridization Shortcut:** \`H = ½(V + M - C + A)\` -> 2=sp, 3=sp², 4=sp³, 5=sp³d, 6=sp³d².`
  },
  {
    keywords: ['organic', 'iupac', 'goc', 'sn1', 'sn2', 'alkene', 'benzene', 'aldehyde', 'ketone', 'isomerism', 'named reaction', 'aldol', 'cannizzaro'],
    topic: 'Organic Chemistry',
    answer: `### 🧪 Organic Chemistry Roadmap (GOC + Mechanisms)
- **SN1 vs SN2 Quick Table:**
| Feature | SN1 | SN2 |
| --- | --- | --- |
| Order | 1st (\`k[RX]\`) | 2nd (\`k[RX][Nu⁻]\`) |
| Reactivity | 3° > 2° > 1° | 1° > 2° > 3° |
| Intermediate | Carbocation | Transition State |
| Stereochem | Racemization | Inversion (Walden) |
- **Key Named Reactions:** **Aldol** (α-H aldehyde/ketone), **Cannizzaro** (no α-H), **Reimer-Tiemann**, **Kolbe**, **Hoffmann Bromamide** (1 carbon less!).
- **Study Tip:** GOC (+I/-I, Resonance, Hyperconjugation, Aromaticity 4n+2) strong kar lo — 50% organic apne aap clear ho jayegi.`
  },

  // --- BIOLOGY & NEET ---
  {
    keywords: ['mitosis', 'meiosis', 'dna', 'rna', 'genetics', 'mendel', 'photosynthesis', 'cell', 'biology', 'krebs', 'glycolysis', 'atp'],
    topic: 'Biology (Cell, Genetics & Plants)',
    answer: `### 🧬 Biology Core Concepts (NCERT High-Yield)
- **Mitosis vs Meiosis:** Mitosis = 2 identical diploid (\`2n\`) cells (growth/repair). Meiosis = 4 haploid (\`n\`) gametes; crossing over in **Pachytene (Prophase I)**.
- **Central Dogma:** \`DNA --(Transcription)--> mRNA --(Translation)--> Protein\`.
- **Photosynthesis:** Light reaction = **Thylakoid/Grana** (ATP, NADPH, O₂); Calvin Cycle (C3) = **Stroma** (RuBisCO).
- **Respiration:** Glycolysis (cytoplasm, 2 net ATP), Krebs Cycle (mitochondrial matrix), ETS (inner membrane).
- **NEET Golden Rule:** Biology ke liye NCERT line-by-line + diagrams + PYQs (last 10 yrs) = 320+/360 target!`
  },
  {
    keywords: ['heart', 'ecg', 'nephron', 'kidney', 'gfr', 'brain', 'neuron', 'endocrine', 'hormone', 'insulin', 'thyroid', 'blood', 'rbc', 'wbc'],
    topic: 'Human Physiology',
    answer: `### 🫀 Human Physiology Quick Revision
- **Heart & ECG:** SA Node = natural pacemaker. **P wave** = Atrial depolarization, **QRS** = Ventricular depolarization, **T wave** = Ventricular repolarization. Cardiac Output = \`HR × SV ≈ 5 L/min\`.
- **Kidney & Nephron:** Normal **GFR ≈ 125 mL/min (180 L/day)**; 99% reabsorbed. PCT = maximum reabsorption; Loop of Henle = counter-current concentration.
- **Key Hormones:** Insulin (β-cells, lowers glucose), Glucagon (α-cells, raises glucose), ADH (water reabsorption), Thyroxine (BMR).`
  },

  // --- MEDICAL (MBBS) ---
  {
    keywords: ['mbbs', 'anatomy', 'cranial', 'brachial', 'pharmacology', 'pathology', 'microbiology', 'gram', 'inflammation', 'neoplasia', 'antibiotic', 'autonomic', 'clinical', 'viva'],
    topic: 'Medical / MBBS',
    answer: `### 🩺 MBBS High-Yield Clinical & Exam Notes
- **Cranial Nerves Mnemonic:** *Oh Oh Oh To Touch And Feel Very Green Vegetables AH* (I–XII). Sensory/Motor/Both: *Some Say Marry Money But My Brother Says Big Brains Matter More*.
- **Acute Inflammation (5 Cardinal Signs):** *Rubor* (redness), *Tumor* (swelling), *Calor* (heat), *Dolor* (pain), *Functio laesa* (loss of function).
- **Pharmacology Strategy:** Drug class → Mechanism of Action → 1st-line Uses → Major Side Effects → Contraindications.
- **Microbiology:** Gram+ = purple (thick peptidoglycan), Gram− = pink/red (outer LPS membrane).
- **MBBS Exam Tip:** Short answers mein flowcharts, labeled anatomical diagrams, aur clinical correlation points add karne se extra marks milte hain!`
  },

  // --- B.PHARM ---
  {
    keywords: ['bpharm', 'b.pharm', 'pharmacy', 'pharmaceutics', 'pharmacognosy', 'gpat', 'dosage', 'tablet', 'emulsion', 'titration', 'spectroscopy', 'medicinal chemistry', 'pci'],
    topic: 'B.Pharm & GPAT',
    answer: `### 💊 B.Pharm & GPAT Smart Notes
- **Tablet Defects (Most Asked in PCI):**
  - *Capping:* Upper/lower crown separates (entrapped air / excessive fines).
  - *Lamination:* Separates into 2+ horizontal layers.
  - *Picking / Sticking:* Granules adhere to punch faces.
- **Emulsions:** O/W (HLB 8–16, washable, milk/creams) vs W/O (HLB 3–6, greasy, cold cream).
- **Pharmaceutical Analysis:** Acid-Base, Redox, Complexometric (EDTA), Precipitation (Mohr/Volhard), UV-Vis (Beer-Lambert \`A = εcl\`).
- **Semester Exam Tip:** 10-mark answers ko **Definition → Classification → Principle/Mechanism → Formulation/Procedure → Evaluation → Uses** heading mein likhein.`
  },

  // --- MERCHANT NAVY ---
  {
    keywords: ['merchant navy', 'imu cet', 'imucet', 'maritime', 'navigation', 'colreg', 'sponsorship', 'dns', 'marine engineering', '2 stroke', '4 stroke', 'ship'],
    topic: 'Merchant Navy & IMU CET',
    answer: `### ⚓ Merchant Navy (IMU CET & Sponsorship) Guide
- **Pathways:** **DNS** (1 yr, B.Sc Nautical track — needs sponsorship first!), **B.Sc Nautical Science** (3 yrs), **B.Tech Marine Engineering** (4 yrs).
- **IMU CET Focus:** English + General Aptitude + **PCM (Class 11–12 NCERT)** — Physics & Maths score-maker hain.
- **Medical Standards:** Strict DG Shipping eyesight & fitness (6/6 unaided for Deck; minor correction allowed for Engine depending on company).
- **Sponsorship Interview Tips:** Basic PCM concepts, current shipping routes/canals (Suez, Panama, Malacca), COLREG basics, aur *Why Merchant Navy?* ka confident answer prepare karein.`
  },

  // --- MATHEMATICS (JEE / BOARDS) ---
  {
    keywords: ['trigonometry', 'sin', 'cos', 'tan', 'calculus', 'derivative', 'integration', 'integral', 'matrix', 'determinant', 'vector', 'probability', 'mensuration', 'area', 'volume', 'geometry', 'circle', 'triangle'],
    topic: 'Mathematics Formula Sheet',
    answer: `### 📐 Core Mathematics Formula Sheet (Boards / JEE / SSC)
- **Trigonometry:** \`sin²θ + cos²θ = 1\`, \`1 + tan²θ = sec²θ\`, \`sin2θ = 2sinθcosθ\`, \`cos2θ = cos²θ - sin²θ\`.
- **Calculus:** \`d/dx(x^n) = n x^(n-1)\`, \`d/dx(sin x) = cos x\`, \`∫x^n dx = x^(n+1)/(n+1) + C\`, \`∫(1/x)dx = ln|x| + C\`.
- **Mensuration:**
  - Circle: Area = \`πr²\`, Circumference = \`2πr\`
  - Cylinder: Vol = \`πr²h\`, CSA = \`2πrh\`
  - Sphere: Vol = \`(4/3)πr³\`, SA = \`4πr²\`
  - Cone: Vol = \`(1/3)πr²h\`, CSA = \`πrl\`
- **Probability:** \`P(E) = Favorable / Total\`, \`P(A∪B) = P(A)+P(B)-P(A∩B)\`.`
  },

  // --- ARTS / POLITY / HISTORY / GEOGRAPHY / ECONOMICS ---
  {
    keywords: ['constitution', 'article', 'polity', 'fundamental', 'amendment', 'parliament', 'president', 'governor', 'ssc', 'railway', 'ntpc', 'gk', 'gs'],
    topic: 'Indian Polity & GS',
    answer: `### 🏛️ Indian Polity & GS High-Yield Notes
- **Fundamental Rights (Part III, Art. 12–35):**
  - Art. 14–18: Equality (Art. 17 = Untouchability abolished)
  - Art. 19–22: Freedom (Art. 21 = Life & Liberty, Art. 21A = RTE)
  - Art. 23–24: Against Exploitation | Art. 25–28: Religion
  - Art. 32: Constitutional Remedies (*Heart & Soul* — Dr. Ambedkar)
- **Must-Know Amendments:** **42nd (1976)** Mini Constitution, **44th (1978)** Right to Property legal, **73rd (1992)** Panchayati Raj, **86th (2002)** RTE, **101st (2016)** GST.
- **DPSP (Part IV, Art. 36–51)** & **Fundamental Duties (Part IVA, Art. 51A)** zaroor yaad rakhein.`
  },
  {
    keywords: ['history', 'gandhi', '1857', 'mughal', 'indus', 'harappa', 'maurya', 'gupta', 'modern history', 'freedom struggle', 'independence', 'arts'],
    topic: 'Indian History',
    answer: `### 📜 Indian History Timeline (High-Yield)
- **Ancient:** Indus Valley (2500–1750 BCE) → Vedic → Maurya (Ashoka, 261 BCE Kalinga) → Gupta (*Golden Age*).
- **Medieval:** Delhi Sultanate (1206–1526) → Mughal Empire (Babur 1526 Panipat → Akbar → Aurangzeb).
- **Modern National Movement:**
  - **1857** First War of Independence | **1885** INC founded
  - **1905** Bengal Partition | **1919** Jallianwala Bagh
  - **1920** Non-Cooperation | **1930** Dandi March (CDM)
  - **1942** Quit India (*Do or Die*) | **1947** Independence`
  },
  {
    keywords: ['geography', 'river', 'monsoon', 'soil', 'mountain', 'himalaya', 'climate', 'economics', 'gdp', 'inflation', 'rbi', 'repo', 'budget'],
    topic: 'Geography & Economics',
    answer: `### 🌍 Geography & Economics Essentials
- **Major Indian Rivers:** *Himalayan* (Ganga, Yamuna, Brahmaputra, Indus — perennial) vs *Peninsular* (Godavari = *Dakshin Ganga*, Krishna, Kaveri, Narmada/Tapi west-flowing).
- **Soils:** Alluvial (most fertile), Black/Regur (cotton), Red, Laterite.
- **Economics Basics:** **GDP** = total value of goods & services produced domestically in 1 year. **Repo Rate ↑** → loans costlier → controls **Inflation**. **CRR/SLR** regulated by **RBI**.`
  },

  // --- HINDI GRAMMAR (UP POLICE / BOARDS) ---
  {
    keywords: ['samas', 'sandhi', 'alankar', 'ras', 'chhand', 'hindi', 'vyakaran', 'समास', 'संधि', 'अलंकार', 'रस', 'छंद', 'मुहावरे', 'तत्सम', 'uppp', 'up police'],
    topic: 'Hindi Grammar (UPPP / Boards)',
    answer: `### 📘 हिंदी व्याकरण (UP Police / Boards / Competitive)
- **संधि के 3 भेद:** स्वर संधि (दीर्घ, गुण, वृद्धि, यण, अयादि), व्यंजन संधि, विसर्ग संधि।
- **समास के 6 मुख्य भेद:**
| समास | पहचान | उदाहरण |
| --- | --- | --- |
| अव्ययीभाव | पहला पद अव्यय/प्रधान | यथाशक्ति, प्रतिदिन |
| तत्पुरुष | दूसरा पद प्रधान, कारक लोप | राजपुत्र, रसोईघर |
| कर्मधारय | विशेषण-विशेष्य | नीलकमल, महापुरुष |
| द्विगु | पहला पद संख्यावाची | चौराहा, पंचवटी |
| द्वंद्व | दोनों पद प्रधान (और/या) | माता-पिता, रात-दिन |
| बहुव्रीहि | तीसरा विशेष अर्थ | दशानन, पीतांबर |
- **अलंकार Shortcut:** अनुप्रास (वर्ण आवृत्ति), यमक (शब्द दोहरा, अर्थ अलग), श्लेष (एक शब्द, अनेक अर्थ), उपमा (*सा/सी/से/सम*), रूपक (अभेद आरोप)।`
  },

  // --- ENGLISH GRAMMAR ---
  {
    keywords: ['tense', 'grammar', 'passive', 'narration', 'direct indirect', 'preposition', 'vocabulary', 'idiom', 'english'],
    topic: 'English Grammar',
    answer: `### 🗣️ English Grammar Cheat-Sheet
- **12 Tenses Structure:**
  - *Simple Present:* \`S + V1(s/es)\` | *Continuous:* \`is/am/are + V-ing\`
  - *Perfect:* \`has/have + V3\` | *Perf. Cont.:* \`has/have been + V-ing + since/for\`
- **Active → Passive:** Object becomes Subject + \`be\` form + **V3** + \`by\` + Agent.
- **Subject-Verb Agreement:** *Each, Every, Either, Neither, One of* take **singular verb** (\`is/has/was\`).
- **Preposition Trick:** \`at\` (exact time/point), \`on\` (day/date/surface), \`in\` (month/year/inside).`
  },

  // --- REASONING & COMPETITIVE MATHS ---
  {
    keywords: ['reasoning', 'syllogism', 'blood relation', 'coding', 'series', 'direction', 'clock', 'calendar', 'seating'],
    topic: 'Reasoning & Aptitude',
    answer: `### 🧠 Reasoning Tricks (SSC / UP Police / Railway)
- **Clock Angle Formula:** \`θ = |30H - (11/2)M|\` (mirror image: subtract from \`11:60\`).
- **Alphabet Position:** Remember **EJOTY** (` + '`E=5, J=10, O=15, T=20, Y=25`' + `) & Opposite pairs (\`A-Z, B-Y, C-X, D-W...\`, sum = 27).
- **Direction:** Right turn = 90° clockwise; Left turn = 90° anticlockwise. Shortest distance = Pythagoras \`√(x² + y²)\`.
- **Syllogism:** Hamesha Venn diagram bana ke check karein — *possibility* aur *definite conclusion* ko mix na karein.`
  },
  {
    keywords: ['profit', 'loss', 'interest', 'speed', 'distance', 'ratio', 'percentage', 'average', 'work and time', 'aptitude', 'quant'],
    topic: 'Quantitative Aptitude',
    answer: `### 🏆 Competitive Maths Cheat-Sheet (SSC / Railway / UPPP)
- **Profit %:** \`(Profit/CP)×100\`, **Discount %:** \`(Discount/MP)×100\`.
- **SI / CI:** \`SI = PRT/100\`, \`CI = P(1+R/100)^T - P\`, 2-yr diff \`= P(R/100)²\`.
- **Speed-Time-Distance:** \`km/h × 5/18 = m/s\`, Avg Speed (equal dist) \`= 2xy/(x+y)\`.
- **Work & Time:** A (\`x\` days) + B (\`y\` days) together \`= xy/(x+y)\` days.
- *Tip:* Koi bhi calculation seedhe type karein (jaise \`SI of 5000 at 10% for 2 years\` ya \`CP=400 SP=500\`), main turant solve kar dunga!`
  },

  // --- CLASS 1-8 ---
  {
    keywords: ['class 1', 'class 2', 'class 3', 'class 4', 'class 5', 'class 6', 'class 7', 'class 8', 'bodmas', 'fraction', 'decimal', 'table', 'kids', 'basic'],
    topic: 'Class 1–8 Foundations',
    answer: `### 🎒 Class 1–8 Strong Basics
- **BODMAS Rule:** **B**racket → **O**f/Order → **D**ivision → **M**ultiplication → **A**ddition → **S**ubtraction.
- **Fractions:** Same denominator? Add numerators. Different? Find **LCM** first!
- **Smart Habit:** Roz 15 min reading aloud + 10 min tables (2–20) + 5 word problems = rock-solid foundation!
- Apna koi bhi math sawal ya science doubt seedhe bhejein — main easy examples se samjhaunga.`
  },

  // --- STUDY TECHNIQUES ---
  {
    keywords: ['pomodoro', 'active recall', 'spaced repetition', 'feynman', 'note making', 'revision', 'memory', 'yaad kaise', 'bhool jata', 'mock analysis'],
    topic: 'Scientific Study Techniques',
    answer: `### 🧠 Top 5 Scientific Study Methods (Fast Learning + No Forgetting)
1. **Active Recall:** Book band karke apne words mein likho/bolo — re-reading se 3× better!
2. **Spaced Repetition (1-3-7-21 Rule):** Day 1 padho → Day 3, Day 7, aur Day 21 par quick revision.
3. **Pomodoro (50/10 ya 25/5):** Pure focus block ke baad chhota break (phone nahi, paani/walk!).
4. **Feynman Technique:** Topic ko itna simple samjhao jaise Class 6 ke bachche ko padha rahe ho — jahan atkoge, wahi asli gap hai.
5. **Error Notebook:** Galat mock/DPP questions ki alag notebook banao; exam se 1 week pehle sirf wahi padho!`
  }
];

// ---------------------------------------------------------------------------
// 3. Stream-Specific Study Plans & Mentorship Library
// ---------------------------------------------------------------------------

const STREAM_PLANS = {
  neet: {
    title: '🧬 NEET UG Smart Daily Plan & 30-Day Strategy',
    daily: [
      ['Morning (3 hrs)', 'Biology NCERT line-by-line + diagram recall (High scoring!)'],
      ['Midday (2.5 hrs)', 'Physics concept + 40 numericals (timer ke saath)'],
      ['Afternoon (2 hrs)', 'Chemistry (1 day Physical, 1 day Organic, 1 day Inorganic)'],
      ['Evening (1.5 hrs)', 'DPP / Mock Questions + Error Notebook update'],
      ['Night (30 min)', 'Active recall flashcards + next-day target set']
    ],
    focus: 'Target split: **50% Bio (360 marks), 25% Chem, 25% Physics**. Weekly 1 full mock + 2 hrs analysis compulsory.'
  },
  jee: {
    title: '⚙️ JEE (Mains & Adv) Smart Daily Plan',
    daily: [
      ['Morning (2.5 hrs)', 'Maths problem solving (30–40 mixed PYQs)'],
      ['Midday (2.5 hrs)', 'Physics concepts + derivation + numerical drill'],
      ['Afternoon (2 hrs)', 'Chemistry (NCERT Inorganic + Organic mechanisms + Physical)'],
      ['Evening (1.5 hrs)', 'Timed CBT practice / DPP + mistake analysis'],
      ['Night (30 min)', 'Formula sheet revision & weak-topic list']
    ],
    focus: 'Concept clarity > blind ratta. **Last 5 years Mains PYQs** ko 2 baar solve karna biggest rank booster hai.'
  },
  medical: {
    title: '🩺 MBBS / Medical Smart Daily Routine',
    daily: [
      ['Before Classes (1 hr)', 'Previous lecture quick active recall'],
      ['Post-College (2 hrs)', 'Today\'s core topic (Flowcharts + Diagrams)'],
      ['Evening (2 hrs)', 'System-wise standard textbook + clinical case link'],
      ['Night (45 min)', 'Viva questions / PYQ short notes + MCQ practice']
    ],
    focus: 'Anatomy/Physio/Patho/Pharma ko **clinical cases & diagrams** se jodkar padho — long-term memory pakki hoti hai.'
  },
  bpharm: {
    title: '💊 B.Pharm Semester + GPAT Daily Plan',
    daily: [
      ['Slot 1 (1.5 hrs)', 'Core theory (Pharmaceutics / Pharmacology) — headings & flowcharts'],
      ['Slot 2 (1.5 hrs)', 'Chemistry / Analysis numericals & reactions'],
      ['Slot 3 (1 hr)', 'Previous semester university papers (10-mark answer framing)'],
      ['Slot 4 (30 min)', 'GPAT MCQs & classification tables revision']
    ],
    focus: 'PCI exams mein **neat diagrams + structured subheadings + evaluation tests** seedhe distinction dilate hain.'
  },
  'merchant-navy': {
    title: '⚓ Merchant Navy (IMU CET + Sponsorship) Plan',
    daily: [
      ['Morning (2 hrs)', 'Physics & Maths (Class 11–12 NCERT concepts + speed drill)'],
      ['Afternoon (1.5 hrs)', 'Chemistry + English + Reasoning aptitude'],
      ['Evening (1 hr)', 'Shipping GK, Geography (canals/ports), COLREG basics'],
      ['Night (30 min)', 'Mock interview practice (speak answers aloud!) + fitness routine']
    ],
    focus: 'Daily physical fitness + fluent English confidence + PCM basics = guaranteed sponsorship edge.'
  },
  coding: {
    title: '💻 Coding & Programming (Python / Java / C++ / C# / C / DSA) Plan',
    daily: [
      ['Morning (1.5 hrs)', 'Core language syntax & OOP concepts (Python / Java / C++ / C# / C)'],
      ['Afternoon (1.5 hrs)', 'Hands-on coding + 3–5 DSA problems (Arrays, Strings, Trees, DP)'],
      ['Evening (1 hr)', 'SQL / Web Dev project building & debugging practice'],
      ['Night (30 min)', 'Revise time complexity, cheat sheets & DPP MCQs']
    ],
    focus: 'Sirf video mat dekho — **khud code likho, dry-run karo, aur daily 3 DSA problems solve karo**!'
  },
  boards: {
    title: '🏫 Board Exam (Class 9–12) Topper Daily Plan',
    daily: [
      ['Morning (2 hrs)', 'Hardest subject (Maths/Physics/Accounts) — fresh mind'],
      ['Afternoon (1.5 hrs)', 'Theory subject (Bio/Chem/SST/BST) — NCERT notes'],
      ['Evening (1.5 hrs)', 'Language (English/Hindi) + Sample paper writing practice'],
      ['Night (45 min)', '1-3-7 Revision of today + formulas']
    ],
    focus: 'NCERT examples + **5 sample papers with 3-hr timer** + neat underlined presentation = 90%+ target.'
  },
  ssc: {
    title: '🏛️ SSC (CGL / CHSL / GD / MTS) Daily Plan',
    daily: [
      ['Morning (2 hrs)', 'Maths (1 chapter concept + 50 timed questions)'],
      ['Midday (1.5 hrs)', 'English (Vocab 30 words + Grammar rule + RC/Cloze)'],
      ['Afternoon (1 hr)', 'Reasoning (25-question speed set — target <15 min)'],
      ['Evening (1.5 hrs)', 'Static GK + Polity/History/Science + Current Affairs'],
      ['Night (1 hr)', 'Sectional / Full Mock + Error Notebook']
    ],
    focus: 'SSC is a game of **Speed + Accuracy**. Pehle calculation speed (tables, squares, cubes, % fractions) master karo.'
  },
  uppp: {
    title: '👮 UP Police (UPPP) Daily Selection Plan',
    daily: [
      ['Morning (1.5 hrs)', 'Hindi Vyakaran (संधि, समास, रस, छंद, अलंकार, तत्सम-तद्भव)'],
      ['Midday (2 hrs)', 'Reasoning (55+ Qs weightage — sabse bada game changer!)'],
      ['Afternoon (1.5 hrs)', 'Maths (Percentage, Ratio, Profit-Loss, SI/CI, Time-Work)'],
      ['Evening (1.5 hrs)', 'GK/GS + UP Special GK + Current Affairs'],
      ['Night (30 min)', 'Physical fitness prep + daily 50 MCQ practice']
    ],
    focus: '**Hindi + Reasoning** milakar selection ka base banate hain. Dono mein 85–90% accuracy aim karo.'
  },
  railway: {
    title: '🚆 Railway (NTPC / Group D / ALP) Daily Plan',
    daily: [
      ['Morning (1.5 hrs)', 'General Science (NCERT Class 9–10 Physics/Chem/Bio)'],
      ['Midday (2 hrs)', 'Maths (Arithmetic + Basic Geometry/Trig)'],
      ['Afternoon (1.5 hrs)', 'Reasoning speed practice'],
      ['Evening (1.5 hrs)', 'Static GK, History, Polity, Current Affairs + 1 CBT mock']
    ],
    focus: 'Railway exams mein **NCERT Science + Arithmetic Speed + PYQs** sabse high ROI topics hain.'
  },
  arts: {
    title: '🎨 Arts & Humanities Smart Daily Plan',
    daily: [
      ['Morning (1.5 hrs)', 'History / Polity — timeline & article mind-maps'],
      ['Afternoon (1.5 hrs)', 'Geography / Economics — maps & real-world examples'],
      ['Evening (1 hr)', 'Answer-writing practice (Intro → Body Points → Conclusion)'],
      ['Night (30 min)', 'Key dates, terms & thinkers quick recap']
    ],
    focus: 'Arts mein dates & concepts ratne ki jagah **cause → event → impact story** se padho — bahut jaldi yaad hota hai.'
  },
  class1to8: {
    title: '🎒 Class 1–8 Balanced Fun Study Plan',
    daily: [
      ['Slot 1 (45 min)', 'Maths practice (tables + 10 word problems)'],
      ['Slot 2 (45 min)', 'Science / SST reading + simple drawing/mind-map'],
      ['Slot 3 (30 min)', 'English/Hindi reading aloud + 5 new words'],
      ['Break / Play', 'Outdoor play, curiosity questions & proper sleep (8–9 hrs)!']
    ],
    focus: 'Chhote sessions + daily consistency + strong curiosity = lifelong topper habit!'
  },
  general: {
    title: '📅 Universal Smart Daily Study Timetable',
    daily: [
      ['Morning (2 hrs)', 'Sabse tough / conceptual subject (Peak focus hours)'],
      ['Midday (2 hrs)', 'Practice & numericals / MCQ solving'],
      ['Evening (1.5 hrs)', 'Theory / Revision (1-3-7 rule) + Error Notebook'],
      ['Night (30 min)', 'Quick recall + kal ke 3 MUST-DO tasks likhein']
    ],
    focus: 'Apne **Exam Goal** dropdown ko select karein (e.g. NEET, SSC, UP Police) — main bilkul tailored roadmap bana dunga!'
  }
};

const MENTOR_TIPS_BANK = [
  'Har din sirf **3 MUST-DO targets** likho — jab woh poore honge, confidence apne aap double hoga.',
  '**Error Notebook Rule:** Mock mein jo galat hua usse mat chhodo; exam se pehle wahi tumhare +20 marks bachayega.',
  '**Phone Hack:** Padhai ke time phone dusre room mein rakho (Airplane/DND se 3× zyada effective hai).',
  '**80/20 Rule:** Har exam mein 20% high-weightage chapters se 70–80% sawal aate hain — pehle unhe pakka karo!',
  '**No-Zero Day:** Chahe kitna bhi busy/tired din ho, kam se kam 25 minute revise zaroor karo. Streak tootne mat do.',
  '**Neend = Memory Save Button:** 6–7.5 ghante ki proper neend ke bina padha hua dimaag save nahi kar pata.',
  '**Compare Only Yesterday\'s You:** Dusron ke hours mat gino; apna kal ka mock score aur focus behtar karo.'
];

const BUILTIN_QUIZ_BANK = {
  neet: [
    { question: 'Crossing over occurs during which substage of Prophase I in meiosis?', options: ['Leptotene', 'Zygotene', 'Pachytene', 'Diakinesis'], correct_index: 2, explanation: 'Crossing over (recombination of non-sister chromatids) occurs in **Pachytene** using recombinase enzyme.', subject: 'Biology' },
    { question: 'Which wave in a normal ECG represents ventricular depolarization?', options: ['P wave', 'QRS complex', 'T wave', 'PR interval'], correct_index: 1, explanation: '**QRS complex** = ventricular depolarization (P = atrial depol, T = ventricular repol).', subject: 'Human Physiology' }
  ],
  jee: [
    { question: 'If the roots of x² - 7x + 12 = 0 are α and β, what is α + β?', options: ['12', '7', '-7', '5'], correct_index: 1, explanation: 'For ax²+bx+c=0, sum of roots `α + β = -b/a = -(-7)/1 = 7`.', subject: 'Maths' },
    { question: 'The SI unit of electric field intensity is:', options: ['N·C', 'N/C', 'J/C', 'C/m'], correct_index: 1, explanation: 'Electric field `E = F/q`, so unit is **N/C** (also equal to **V/m**).', subject: 'Physics' }
  ],
  ssc: [
    { question: 'Which Article of the Indian Constitution is called the "Heart and Soul" by Dr. B.R. Ambedkar?', options: ['Article 14', 'Article 19', 'Article 21', 'Article 32'], correct_index: 3, explanation: '**Article 32** (Right to Constitutional Remedies) allows writs directly to the Supreme Court.', subject: 'Polity' },
    { question: 'Convert 72 km/h into m/s:', options: ['15 m/s', '18 m/s', '20 m/s', '25 m/s'], correct_index: 2, explanation: '`72 × (5/18) = 4 × 5 = 20 m/s`.', subject: 'Maths' }
  ],
  uppp: [
    { question: '"यथाशक्ति" शब्द में कौन-सा समास है?', options: ['तत्पुरुष', 'अव्ययीभाव', 'द्विगु', 'बहुव्रीहि'], correct_index: 1, explanation: 'पहला पद **"यथा"** अव्यय है, इसलिए **अव्ययीभाव समास**।', subject: 'Hindi' },
    { question: '11:20 बजे घड़ी की दोनों सुइयों के बीच का छोटा कोण लगभग कितना होगा?', options: ['140°', '130°', '120°', '150°'], correct_index: 0, explanation: '`θ = |30(11) - 5.5(20)| = |330 - 110| = 220°`, छोटा कोण = `360° - 220° = 140°`।', subject: 'Reasoning' }
  ],
  railway: [
    { question: 'Which mirror is used as a rear-view mirror in vehicles?', options: ['Concave mirror', 'Convex mirror', 'Plane mirror', 'Parabolic mirror'], correct_index: 1, explanation: '**Convex mirror** hamesha virtual, erect aur wide-field diminished image deta hai.', subject: 'Science' }
  ],
  general: [
    { question: 'Who gave the equation F = m × a (Law of Motion)?', options: ['Einstein', 'Isaac Newton', 'Galileo', 'Kepler'], correct_index: 1, explanation: 'Newton\'s Second Law of Motion states net force equals rate of change of momentum (`F = ma`).', subject: 'Physics' },
    { question: 'What is 15% of 400?', options: ['45', '50', '60', '75'], correct_index: 2, explanation: '`(15/100) × 400 = 15 × 4 = 60`.', subject: 'Maths' },
    { question: 'Which amendment is famously called the "Mini Constitution" of India?', options: ['42nd (1976)', '44th (1978)', '73rd (1992)', '86th (2002)'], correct_index: 0, explanation: 'The **42nd Constitutional Amendment (1976)** added Socialist, Secular, Integrity & Fundamental Duties.', subject: 'Polity' }
  ]
};

// ---------------------------------------------------------------------------
// 4. Helper Functions: Intent, Quiz, Mentor, Plans, Suggestions
// ---------------------------------------------------------------------------

function getStreamLabel(section) {
  const map = {
    medical: 'Medical / MBBS',
    bpharm: 'B.Pharm',
    'merchant-navy': 'Merchant Navy (IMU CET)',
    coding: 'Coding & Programming',
    neet: 'NEET UG',
    jee: 'JEE (Mains & Adv)',
    boards: 'Board Classes (9–12)',
    arts: 'Arts & Humanities',
    class1to8: 'Class 1 to 8',
    ssc: 'SSC Exams',
    uppp: 'UP Police (UPPP)',
    railway: 'Railway NTPC',
    general: 'All Exams'
  };
  return map[section] || 'All Exams';
}

function getDailyMentorTip() {
  const dayIdx = Math.floor(Date.now() / (24 * 60 * 60 * 1000)) % MENTOR_TIPS_BANK.length;
  return MENTOR_TIPS_BANK[dayIdx];
}

function buildMentorReply(q, ctx) {
  const lower = q.toLowerCase();
  const namePrefix = ctx.student?.name ? `**${ctx.student.name}**, ` : '';

  if (/phone|distract|reel|insta|youtube|focus|concentrat|dhyan|bhag/.test(lower)) {
    return [
      `### 🧭 Focus & Distraction Mentor`,
      `${namePrefix}distraction weakness nahi hai — **system ki galti** hai. Ye 4-step hack aaj hi try karo:`,
      `1. **Out of Sight Rule:** Study slot ke 50 min tak phone dusre room mein rakho (screen upside down kaam nahi karta!).`,
      `2. **5-Minute Start Rule:** Sirf "5 minute padhunga" bolkar start karo — dimaag resistance chhod deta hai.`,
      `3. **Distraction Pad:** Padhte waqt koi khayal/msg yaad aaye to rough paper pe likh lo, break mein dekhna.`,
      `4. **Website/App Friction:** Social apps ko home screen se hata ke folder ke andar daal do.`,
      ``,
      `> 💡 Aaj ek chhota challenge lo: **abhi 40 minute bina phone ke ek ${ctx.streamLabel} topic complete karo** aur mujhe aake batao!`
    ].join('\n');
  }

  if (/backlog|pending|peeche|miss ho gaya|cover kaise|late ho/.test(lower)) {
    return [
      `### 🧭 Backlog Clearance Action Plan (No Panic!)`,
      `${namePrefix}backlog ko ek saath khatam karne jaoge to current syllabus bhi chhoot jayega. **70-30 Rule** follow karo:`,
      `- **70% time → Current topics** (naye chapters ko backlog mat banne do!).`,
      `- **30% time → Old backlog** (sirf **high-weightage chapters** pehle!).`,
      `- **Weekend Boost:** Saturday/Sunday ko 1-shot marathon lectures dekhkar 2 backlog chapters close karo.`,
      `- **Check your target:** Perfection mat dhoondho — **80% concept + 30 PYQs = chapter DONE!**`
    ].join('\n');
  }

  if (/stress|anxi|dar|scared|tension|depress|thak|burnout|tired|pressure|give up|quit|haar|fail|score nahi|low marks|marks nahi|demotivat|mann nahi|bore|laz|alas/.test(lower)) {
    return [
      `### 🤝 Main Tumhare Saath Hoon — Honest Mentor Talk`,
      `${namePrefix}agar aaj low feel ho raha hai ya marks atke hain, to sabse pehle ek lambi saans lo. **Har topper iss phase se guzra hai.**`,
      ``,
      `**Abhi ye 3 cheezein karo:**`,
      `1. **Break the Mountain into Pebbles:** Poora syllabus mat dekho — sirf agle **45 minute ka 1 chhota goal** dekho.`,
      `2. **Diagnose, Don't Judge:** Kam marks ka matlab *"main weak hoon"* nahi hai — iska matlab *"kuch topics ko revision aur practice chahiye"*!`,
      `3. **Reset Body First:** 1 glass paani piyo, 10 min walk karo, 7 hr neend lo. Thaka dimaag solution nahi dhoondhta.`,
      ``,
      `**Aaj ka recovery target (${ctx.streamLabel}):**`,
      `- 1 easy fav topic revise karo (confidence wapas aayega)`,
      `- StudyVolet DPP mein sirf **3–5 questions** solve karo`,
      `- Batao kis subject mein sabse zyada tension ho rahi hai? Milkar exact plan banate hain! 💪`
    ].join('\n');
  }

  if (/sleep|neend|subah|morning|night|raat|utha nahi|wake up|routine/.test(lower)) {
    return [
      `### 🌙 Sleep & Energy Routine Mentor`,
      `- **Neend se compromise mat karo:** 6.5–7.5 hrs sleep = sharp memory & faster recall.`,
      `- **Morning Owl vs Night Owl:** Dono toppers bante hain! Bas daily **fixed sleep + wake time** rakho.`,
      `- **Screen Off Rule:** Sone se 30 min pehle phone/reels band — brain deep sleep mein jaldi jata hai.`,
      `- **Power Nap:** Dopahar mein max **20 minute** nap (uske upar lethargy aati hai).`
    ].join('\n');
  }

  // General mentorship response tailored with live DPP stats
  const accLine = ctx.dppStats.totalAttempts > 0
    ? `- 📊 **Aapka DPP Snapshot:** \`${ctx.dppStats.totalAttempts}\` attempts, \`${ctx.dppStats.totalSolved}\` questions solved, **${ctx.dppStats.avgAccuracy}% accuracy**`
    : `- 📊 **Next Milestone:** Aaj apna pehla **DPP Mock Test** ya yahin ek **Quick Quiz** do — main usi hisaab se improvement plan dunga!`;

  return [
    `### 🧭 StudyVolet AI Mentor (${ctx.streamLabel})`,
    `${namePrefix}sahi guidance + daily consistency = **unstoppable growth!**`,
    ``,
    accLine,
    `- 🎯 **Daily 3-Rule Formula:** (1) Learn 1 new concept, (2) Practice timed MCQs/numericals, (3) 20-min Active Recall before bed.`,
    `- 📚 **StudyVolet Resources Ready:** \`${ctx.counts.videos}\` lectures, \`${ctx.counts.teachers}\` teachers, \`${ctx.counts.dpp}\` DPP questions.`,
    ``,
    `Mujhe batao abhi tumhe kis cheez mein help chahiye:`,
    `- **Study Timetable / 30-day roadmap** chahiye?`,
    `- **Backlog, low marks, phone distraction ya motivation** pe baat karni hai?`,
    `- Ya **koi bhi chapter / doubt** samajhna hai?`
  ].join('\n');
}

function buildPlanReply(q, ctx) {
  const plan = STREAM_PLANS[ctx.stream] || STREAM_PLANS.general;
  const rows = plan.daily.map(([slot, task]) => `| ${slot} | ${task} |`).join('\n');

  const weekNote = /7\s*day|week|hafte/i.test(q)
    ? `\n\n### 📆 7-Day Mini Sprint\n- **Day 1–2:** Top 2 high-weightage chapters + 30 PYQs each\n- **Day 3–4:** Weakest subject fundamentals + marathon revision\n- **Day 5:** Mixed DPP practice + formula sheet creation\n- **Day 6:** 1 Full Timed Mock Test + deep Error Notebook analysis\n- **Day 7:** Light revision of errors + backlog buffer + rest!`
    : /30\s*day|1\s*month|mahine/i.test(q)
      ? `\n\n### 📆 30-Day Execution Roadmap\n- **Week 1–2:** High-weightage chapters complete + daily 1-3-7 revision\n- **Week 3:** Full syllabus rapid revision + sectional mocks\n- **Week 4:** Alternate-day full mocks + Error Notebook mastery + calm confidence!`
      : '';

  return [
    `### ${plan.title}`,
    `| Time Slot | Smart Focus |`,
    `| --- | --- |`,
    rows,
    ``,
    `- **Golden Focus:** ${plan.focus}`,
    weekNote,
    ``,
    `> 💡 Agar aapke paas **roz kam ya zyada hours** hain (e.g. *4 hours* ya *10 hours*), ya **exam date** bata doge to main custom timetable aur tighten kar dunga!`
  ].filter(Boolean).join('\n');
}

function buildSuggestionsReply(ctx, catalog) {
  const lines = [
    `### 💡 Personalized Study Suggestions (${ctx.streamLabel})`,
    ``
  ];

  // Progress-driven coaching
  if (ctx.dppStats.totalAttempts === 0) {
    lines.push(`1. **Diagnostic Test First:** Abhi koi DPP attempt nahi hua hai — pehle **3–5 questions ka Quick Quiz** yahin lo ya **DPP** tab kholo taaki weak area pata chale.`);
  } else if (ctx.dppStats.avgAccuracy < 50) {
    lines.push(`1. **Accuracy Booster (Current: ${ctx.dppStats.avgAccuracy}%):** Speed se pehle concept clarity par focus karo — pehle marathon lecture + formula sheet, phir untimed questions.`);
  } else if (ctx.dppStats.avgAccuracy < 80) {
    lines.push(`1. **Next Level Push (Current: ${ctx.dppStats.avgAccuracy}%):** Base strong hai! Ab har galat question ko **Error Notebook** mein note karo aur timer lagakar solve karo.`);
  } else {
    lines.push(`1. **Topper Zone (Current: ${ctx.dppStats.avgAccuracy}%):** Shaandar accuracy! Ab **full-length timed mocks** + tricky PYQs + short revision cards se rank maximize karo.`);
  }

  lines.push(`2. **Revision Hack:** Har naye chapter ke liye **1-3-7-21 Spaced Repetition** lagao — exam mein bhoolne ki tension khatam.`);
  lines.push(`3. **Smart Practice:** Har 1 ghante theory ke baad kam se kam **10 MCQs / numericals** zaroor solve karo.`);

  if (catalog.teachers.length) {
    lines.push(``, `### 👩‍🏫 Best Matching Teachers on StudyVolet`);
    for (const t of catalog.teachers.slice(0, 3)) {
      lines.push(`- **${t.name}** — ${t.subject} (${t.language})${t.contact_url ? ` → [Open Channel](${t.contact_url})` : ''}`);
    }
  }
  if (catalog.videos.length) {
    lines.push(``, `### 🎬 Recommended Lectures / Marathons`);
    for (const v of catalog.videos.slice(0, 3)) {
      lines.push(`- **${v.title}**${v.duration_label ? ` (${v.duration_label})` : ''}${v.video_url ? ` → [Watch Now](${v.video_url})` : ''}`);
    }
  }
  if (catalog.liveSessions && catalog.liveSessions.length) {
    lines.push(``, `### 🔴 Live & Upcoming Sessions`);
    for (const l of catalog.liveSessions.slice(0, 2)) {
      lines.push(`- **${l.title}** (${l.status})${l.stream_url ? ` → [Join](${l.stream_url})` : ''}`);
    }
  }

  return lines.join('\n');
}

function buildQuizReply(section, history = []) {
  const sec = section && section !== 'general' ? section : 'all';
  let pool = [];
  try {
    pool = db.listDppQuestions({ stream: sec });
  } catch {
    pool = [];
  }
  if (!pool.length) {
    pool = BUILTIN_QUIZ_BANK[section] || BUILTIN_QUIZ_BANK.general;
  }

  // Avoid repeating recently asked questions
  const askedTexts = new Set(
    (Array.isArray(history) ? history : [])
      .filter((m) => m && m.role === 'ai' && m.text)
      .map((m) => String(m.text).slice(0, 300))
  );
  const fresh = pool.filter((q) => {
    const snippet = String(q.question || '').slice(0, 40);
    return ![...askedTexts].some((t) => t.includes(snippet));
  });
  const pickList = fresh.length ? fresh : pool;
  const chosen = pickList[Math.floor(Math.random() * pickList.length)];
  const labels = ['A', 'B', 'C', 'D'];
  const options = Array.isArray(chosen.options) ? chosen.options : [];

  const answerLines = [
    `### 🧪 Quick Practice Quiz (${chosen.subject || getStreamLabel(section)})`,
    `**Q:** ${chosen.question}`,
    ``,
    ...options.map((opt, idx) => `- **${labels[idx] || idx + 1}.** ${opt}`),
    ``,
    `*Neeche A / B / C / D button dabao ya apna answer type karo — main turant check + explain karunga!*`
  ];

  return {
    answer: answerLines.join('\n'),
    quiz: {
      question: chosen.question,
      options,
      correct_index: Number(chosen.correct_index) || 0,
      explanation: chosen.explanation || 'Keep practicing — concept clear ho jayega!',
      subject: chosen.subject || getStreamLabel(section)
    }
  };
}

function tryCheckQuizAnswer(q, quizContext) {
  if (!quizContext || !Array.isArray(quizContext.options) || quizContext.options.length === 0) {
    return null;
  }
  const trimmed = String(q || '').trim().toLowerCase();
  const labels = ['A', 'B', 'C', 'D'];
  const correctIdx = Number(quizContext.correct_index) || 0;

  let selectedIdx = -1;
  const letterMatch = trimmed.match(/^(?:option\s+|ans(?:wer)?\s*[:=-]?\s*)?([abcd1234])[\s.)]*$/i);
  if (letterMatch) {
    const ch = letterMatch[1].toUpperCase();
    const map = { A: 0, B: 1, C: 2, D: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
    if (map[ch] !== undefined && map[ch] < quizContext.options.length) {
      selectedIdx = map[ch];
    }
  } else if (/^(?:answer|ans|solution|sol|check|batao|sahi answer|correct)/i.test(trimmed)) {
    return [
      `### 📖 Quiz Answer & Explanation`,
      `**Sahi Jawab:** **${labels[correctIdx]}. ${quizContext.options[correctIdx]}**`,
      `- **Explanation:** ${quizContext.explanation}`,
      ``,
      `Agla sawal try karein? Neeche **"Next Quiz Question"** dabao! 🚀`
    ].join('\n');
  } else {
    // Check if user typed exact option text
    const exact = quizContext.options.findIndex((o) => String(o).toLowerCase() === trimmed);
    if (exact >= 0) selectedIdx = exact;
  }

  if (selectedIdx < 0) return null;

  const isCorrect = selectedIdx === correctIdx;
  if (isCorrect) {
    return [
      `### ✅ Bilkul Sahi! Shabash!`,
      `Aapne chuna: **${labels[selectedIdx]}. ${quizContext.options[selectedIdx]}**`,
      `- **Explanation:** ${quizContext.explanation}`,
      ``,
      `Confidence badh raha hai — ek aur question solve karoge? 🔥`
    ].join('\n');
  }

  return [
    `### ❌ Koi Baat Nahi — Seekhne ka Best Chance!`,
    `- **Aapka answer:** ${labels[selectedIdx]}. ${quizContext.options[selectedIdx]}`,
    `- **Sahi answer:** **${labels[correctIdx]}. ${quizContext.options[correctIdx]}**`,
    `- **Concept:** ${quizContext.explanation}`,
    ``,
    `> 💡 Is point ko apni **Error Notebook** mein note kar lo. Next question ready hai?`
  ].join('\n');
}

function detectIntent(q, explicitMode = 'auto') {
  if (['mentor', 'plan', 'quiz', 'suggestions', 'tutor'].includes(explicitMode)) {
    return explicitMode;
  }
  const lower = q.toLowerCase();
  if (/\b(quiz|mcq|mock|test\s*lo|quiz\s*lo|sawaal\s*pooch|sawal\s*pooch|practice\s*question|next\s*question|ek\s*sawaal|ek\s*question)\b/i.test(lower)) {
    return 'quiz';
  }
  if (/\b(timetable|time table|schedule|routine|roadmap|study plan|30.?day|7.?day|60.?day|90.?day|1\s*month|month\s*plan|strategy|kaise\s*padh|plan\s*bana)\b/i.test(lower)) {
    return 'plan';
  }
  if (/\b(stress|anxi|depress|demotivat|motivat|burnout|backlog|distract|phone|reel|focus|procrastinat|low\s*marks|score\s*nahi|dar\s*lag|tension|give\s*up|quit|mann\s*nahi|bore|tired|thak|neend|sleep|mentor|guide\s*kar)\b/i.test(lower)) {
    return 'mentor';
  }
  if (/\b(suggest|suggestion|sujjav|sujhav|recommend|kya\s*padh|next\s*step|improve|weak|best\s*teacher|best\s*video|best\s*book|resources|tips)\b/i.test(lower)) {
    return 'suggestions';
  }
  return 'auto';
}

function buildFollowUpSuggestions(intent, topic, ctx) {
  const s = ctx.streamLabel;
  if (intent === 'quiz') {
    return ['Next quiz question', `Make a ${s} study plan`, 'Give me study suggestions', 'How to avoid silly mistakes?'];
  }
  if (intent === 'mentor') {
    return [`Make my ${s} daily timetable`, 'How to clear backlog fast?', 'Quiz me with 1 easy question', 'Best revision technique'];
  }
  if (intent === 'plan') {
    return ['Give me a 7-day sprint plan', 'How to stay focused without phone?', 'Quiz me now', `Suggest best ${s} teachers`];
  }
  if (intent === 'suggestions') {
    return [`Make a ${s} timetable`, 'Quiz me on a key topic', 'I have backlog, help me', 'Scientific revision rule'];
  }
  if (topic) {
    return [`Quiz me on ${ctx.streamLabel}`, `Give short revision tips for ${topic}`, `Best free videos for ${topic}`, 'Make a daily study plan'];
  }
  return ['Give me personalized suggestions', `Make a ${s} study plan`, 'Quiz me with 1 MCQ', 'How to focus & avoid phone?'];
}

function buildCatalogMarkdown(catalog) {
  const lines = [];
  if (catalog.teachers?.length) {
    lines.push('### 📚 Recommended on StudyVolet');
    for (const t of catalog.teachers.slice(0, 3)) {
      lines.push(`- 👩‍🏫 **${t.name}** — ${t.subject} (${t.language})${t.contact_url ? ` → [YouTube](${t.contact_url})` : ''}`);
    }
  }
  if (catalog.videos?.length) {
    if (!lines.length) lines.push('### 🎬 Recommended Lectures on StudyVolet');
    for (const v of catalog.videos.slice(0, 2)) {
      lines.push(`- 🎬 **${v.title}**${v.video_url ? ` → [Watch](${v.video_url})` : ''}`);
    }
  }
  if (catalog.materials?.length) {
    if (!lines.length) lines.push('### 📝 Related Study Notes');
    for (const m of catalog.materials.slice(0, 2)) {
      lines.push(`- 📝 **${m.title}**`);
    }
  }
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// 5. Live LLM Providers (Gemini + OpenAI-Compatible: Groq / OpenRouter / Ollama)
// ---------------------------------------------------------------------------

function getAiProviderStatus() {
  const geminiKey = process.env.GEMINI_API_KEY || db.getSetting('gemini_api_key') || '';
  const geminiModel = process.env.GEMINI_MODEL || db.getSetting('gemini_model') || 'gemini-2.5-flash';

  const customBaseUrl = (process.env.AI_BASE_URL || db.getSetting('ai_base_url') || '').replace(/\/+$/, '');
  const customApiKey = process.env.AI_API_KEY || db.getSetting('ai_api_key') || '';
  const customModel = process.env.AI_MODEL || db.getSetting('ai_model') || 'llama-3.3-70b-versatile';

  const hasGemini = Boolean(geminiKey);
  const hasCustomLlm = Boolean(customBaseUrl);

  let provider = 'built-in';
  let model = 'studyvolet-mentor-v2';
  if (hasGemini) {
    provider = 'gemini-live';
    model = geminiModel;
  } else if (hasCustomLlm) {
    provider = 'custom-llm';
    model = customModel;
  }

  const maskKey = (k) => {
    const s = String(k || '').trim();
    if (!s) return '';
    return s.length <= 6 ? '••••••' : `${'•'.repeat(8)}${s.slice(-4)}`;
  };

  return {
    liveAiEnabled: hasGemini || hasCustomLlm,
    provider,
    model,
    hasGemini,
    hasCustomLlm,
    hasCustomApiKey: Boolean(customApiKey),
    geminiKeyMasked: maskKey(geminiKey),
    customApiKeyMasked: maskKey(customApiKey),
    geminiModel,
    customBaseUrl,
    customModel
  };
}

function buildSystemPrompt(mode, ctx, catalogText) {
  const studentInfo = ctx.student?.name
    ? `Student Name: ${ctx.student.name} | Branch: ${ctx.streamLabel}`
    : `Selected Exam Goal / Stream: ${ctx.streamLabel}`;
  const statsInfo = ctx.dppStats.totalAttempts > 0
    ? `Student DPP Stats: ${ctx.dppStats.totalAttempts} attempts, ${ctx.dppStats.totalSolved} solved, ${ctx.dppStats.avgAccuracy}% accuracy.`
    : `Student DPP Stats: No attempts yet (encourage taking a quick DPP/quiz gently when relevant).`;

  const modeRole = {
    mentor: 'Focus deeply on warm, practical mentorship: motivation, focus, backlog, stress, exam mindset, realistic daily routines.',
    plan: 'Create a structured, realistic, exam-focused timetable and roadmap using clean Markdown tables and bullet points.',
    quiz: 'Act as a sharp quiz master: ask 1 clear exam-level MCQ (with options A, B, C, D) OR evaluate the student answer with explanation.',
    suggestions: 'Give prioritized, high-ROI study suggestions, weak-area advice, and exact next actions using StudyVolet resources.',
    tutor: 'Teach like the best Indian teacher: break concepts down step-by-step from basics to exam level with formulas, analogies, and exam traps.'
  }[mode] || 'Adapt seamlessly: solve any study doubt, teach clearly, give proactive next-step suggestions, and mentor warmly like an older sibling/guru.';

  return [
    'You are "StudyVolet AI Guru", an ultra-capable, empathetic Indian AI teacher, exam strategist, and personal mentor.',
    'You can help with ANY study-related question across ALL subjects and exams: Medical (MBBS), B.Pharm, Merchant Navy (IMU CET), NEET, JEE, Boards (Class 9-12), Arts & Humanities, Class 1-8, SSC, UP Police (UPPP), Railway NTPC, Coding/CS, English, Hindi Grammar, Reasoning, and General Knowledge.',
    modeRole,
    'Language rule: Mirror the student\'s language naturally (Hinglish, Hindi, or English).',
    'Formatting rule: Use clean Markdown — short clear headings (###), bullet points, bold key terms, tables when comparing/planning, and code blocks for formulas/steps.',
    'Always end with 1 helpful proactive suggestion, exam tip, or encouraging mentor nudge (short and genuine).',
    studentInfo,
    statsInfo,
    catalogText ? `Relevant StudyVolet library resources (mention naturally if useful):\n${catalogText}` : ''
  ].filter(Boolean).join('\n\n');
}

async function callExternalGemini(question, history, systemPrompt) {
  const apiKey = process.env.GEMINI_API_KEY || db.getSetting('gemini_api_key');
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL || db.getSetting('gemini_model') || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const contents = [];
  if (Array.isArray(history)) {
    for (const msg of history.slice(-12)) {
      if (!msg || !msg.text) continue;
      contents.push({
        role: msg.role === 'ai' ? 'model' : 'user',
        parts: [{ text: String(msg.text).slice(0, 1800) }]
      });
    }
  }
  contents.push({ role: 'user', parts: [{ text: question }] });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.45, maxOutputTokens: 1600 }
      })
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return text ? { text: String(text).trim(), model } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callCustomOpenAiCompatible(question, history, systemPrompt) {
  const baseUrl = (process.env.AI_BASE_URL || db.getSetting('ai_base_url') || '').replace(/\/+$/, '');
  if (!baseUrl) return null;
  const apiKey = process.env.AI_API_KEY || db.getSetting('ai_api_key') || '';
  const model = process.env.AI_MODEL || db.getSetting('ai_model') || 'llama-3.3-70b-versatile';
  return postOpenAiChatCompletions({ baseUrl, apiKey, model, systemPrompt, question, history, timeoutMs: 25000 });
}

function buildEcoTeacherSystemPrompt(streamLabel) {
  return [
    'You are Eco AI (Teacher Mode) inside StudyVolet Ask Guru.',
    'Role: Pure subject teacher only. Explain concepts, formulas, code, and exam problems step-by-step from basics to exam level.',
    `Target Subject / Stream: ${streamLabel || 'General Studies'}.`,
    'Privacy rule: Operate strictly in Teacher Mode with zero personal data. Do not ask for or reference personal student details.',
    'Language rule: Mirror the question language naturally (Hinglish, Hindi, or English).',
    'Formatting rule: Use clean Markdown headings, bullet points, bold key terms, and code/formula blocks.'
  ].join('\n\n');
}

async function resolveEcoOllamaModel(baseUrl) {
  const configured = process.env.ECO_AI_MODEL || process.env.OLLAMA_MODEL || db.getSetting('eco_ai_model');
  if (configured) return configured;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  try {
    const res = await fetch(`${baseUrl}/models`, { signal: controller.signal });
    if (res.ok) {
      const data = await res.json();
      const list = Array.isArray(data?.data) ? data.data : [];
      const preferred = list.find((m) => String(m?.id || '').includes('llama3.2')) || list[0];
      if (preferred?.id) return preferred.id;
    }
  } catch {
    // ignore
  } finally {
    clearTimeout(timer);
  }
  return 'llama3.2:1b';
}

async function callEcoTeacherAi(question, history, streamLabel) {
  const baseUrl = (process.env.ECO_AI_URL || process.env.OLLAMA_BASE_URL || db.getSetting('eco_ai_url') || 'http://127.0.0.1:11434/v1').replace(/\/+$/, '');
  if (!baseUrl) return null;
  const model = await resolveEcoOllamaModel(baseUrl);
  const systemPrompt = buildEcoTeacherSystemPrompt(streamLabel);
  const cleanHistory = Array.isArray(history) ? history.slice(-6) : [];
  return postOpenAiChatCompletions({
    baseUrl,
    apiKey: process.env.ECO_AI_KEY || '',
    model,
    systemPrompt,
    question,
    history: cleanHistory,
    timeoutMs: 15000,
    maxTokens: 1200
  });
}

async function postOpenAiChatCompletions({ baseUrl, apiKey = '', model, systemPrompt, question, history = [], timeoutMs = 25000, maxTokens = 1600 }) {
  const endpoint = baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`;

  const messages = [{ role: 'system', content: systemPrompt }];
  if (Array.isArray(history)) {
    for (const msg of history.slice(-12)) {
      if (!msg || !msg.text) continue;
      messages.push({
        role: msg.role === 'ai' ? 'assistant' : 'user',
        content: String(msg.text).slice(0, 1800)
      });
    }
  }
  messages.push({ role: 'user', content: question });

  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.45,
        max_tokens: maxTokens
      })
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    return text ? { text: String(text).trim(), model } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// 6. Main Public API
// ---------------------------------------------------------------------------

function getProactiveSuggestions(section = 'general', studentId = null) {
  const ctx = db.getAiMentorContext(studentId, section);
  const status = getAiProviderStatus();
  const label = ctx.streamLabel;

  const suggestions = [];
  if (ctx.dppStats.totalAttempts === 0) {
    suggestions.push(`Start with a 1-question Quick Quiz for ${label} to benchmark your prep.`);
  } else if (ctx.dppStats.avgAccuracy < 60) {
    suggestions.push(`Current DPP accuracy is ${ctx.dppStats.avgAccuracy}% — revise basics & build an Error Notebook.`);
  } else {
    suggestions.push(`Great DPP accuracy (${ctx.dppStats.avgAccuracy}%)! Push speed with timed mocks & PYQs.`);
  }
  suggestions.push(`${ctx.counts.videos} curated lectures & ${ctx.counts.teachers} teachers ready for ${label}.`);

  const quickPrompts = [
    { label: '📅 My Study Plan', prompt: `Make a daily study timetable for ${label}`, mode: 'plan' },
    { label: '🧪 Quiz Me', prompt: `Ask me a quiz question for ${label}`, mode: 'quiz' },
    { label: '💡 What to Study?', prompt: `Give me personalized suggestions for ${label}`, mode: 'suggestions' },
    { label: '🧭 Focus & Backlog', prompt: 'Padhai mein focus nahi lag raha aur backlog hai, mentor karo', mode: 'mentor' },
    { label: '🧮 Solve Math', prompt: 'x^2 - 5x + 6 = 0', mode: 'tutor' },
    { label: '💰 SI / CI Calc', prompt: 'SI of 5000 at 10% for 2 years', mode: 'tutor' },
    { label: '🧠 Revision Hack', prompt: 'Active recall and spaced repetition revision rule', mode: 'tutor' },
    { label: '👩‍🏫 Best Teachers', prompt: `Best free Indian teachers for ${label}`, mode: 'suggestions' }
  ];

  const greetingName = ctx.student?.name ? `${ctx.student.name}` : 'Champion';
  return {
    greeting: `Namaste ${greetingName}! Main hoon aapka **StudyVolet AI Guru & Mentor**.`,
    dailyTip: getDailyMentorTip(),
    suggestions,
    quickPrompts,
    mentorContext: ctx,
    aiStatus: {
      liveAiEnabled: status.liveAiEnabled,
      provider: status.provider,
      model: status.model
    }
  };
}

function extractKnowledgeQuery(raw) {
  let q = String(raw || '').trim()
    .replace(/[?!.।]+$/g, '')
    .replace(/^(what\s+is|what\s+are|who\s+is|who\s+was|who\s+invented|explain|define|tell\s+me\s+about|write\s+about|describe|how\s+does|why\s+does|meaning\s+of)\s+/i, '')
    .replace(/\b(kya\s+hai|kya\s+hota\s+hai|kaun\s+hai|kaun\s+tha|batao|samjhao|ke\s+baare\s+mein|in\s+hindi|in\s+english|in\s+short)\b/gi, '')
    .replace(/(क्या\s+है|क्या\s+होता\s+है|कौन\s+है|कौन\s+था|बताओ|बताइए|समझाओ|समझाइए|के\s+बारे\s+में)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (q.length < 2) q = String(raw || '').trim();
  return q.slice(0, 120);
}

async function fetchWikiSummaryForLang(lang, query) {
  const host = `https://${lang}.wikipedia.org`;
  const searchUrl = `${host}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&srlimit=3&utf8=1`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const searchRes = await fetch(searchUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'StudyVolet-AITeacher/1.0' }
    });
    if (!searchRes.ok) return null;
    const searchData = await searchRes.json();
    const hits = Array.isArray(searchData?.query?.search) ? searchData.query.search : [];
    if (hits.length === 0) return null;

    const topTitle = hits[0].title;
    const sumUrl = `${host}/api/rest_v1/page/summary/${encodeURIComponent(topTitle)}`;
    const sumRes = await fetch(sumUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'StudyVolet-AITeacher/1.0' }
    });
    if (!sumRes.ok) return null;
    const sumData = await sumRes.json();
    if (!sumData || !sumData.extract || sumData.type === 'disambiguation') {
      // Try second hit if first is a disambiguation page
      if (hits[1]?.title) {
        const sumRes2 = await fetch(`${host}/api/rest_v1/page/summary/${encodeURIComponent(hits[1].title)}`, {
          signal: controller.signal,
          headers: { 'User-Agent': 'StudyVolet-AITeacher/1.0' }
        });
        if (sumRes2.ok) {
          const sumData2 = await sumRes2.json();
          if (sumData2?.extract) {
            return { summary: sumData2, related: hits.slice(0, 3) };
          }
        }
      }
      if (!sumData?.extract) return null;
    }
    return { summary: sumData, related: hits.slice(1, 3) };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchDuckDuckGoInstant(query) {
  const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'StudyVolet-AITeacher/1.0' }
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = String(data?.AbstractText || data?.Answer || '').trim();
    if (!text) return null;
    return {
      heading: String(data?.Heading || query).trim(),
      text,
      source: String(data?.AbstractSource || 'Knowledge Base').trim()
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callWebKnowledgeTeacher(question, streamLabel) {
  const query = extractKnowledgeQuery(question);
  if (!query) return null;

  const isHindi = /[\u0900-\u097F]/.test(question);
  const [wikiPrimary, ddg] = await Promise.all([
    fetchWikiSummaryForLang(isHindi ? 'hi' : 'en', query),
    fetchDuckDuckGoInstant(query)
  ]);

  let wiki = wikiPrimary;
  if (!wiki && isHindi) {
    wiki = await fetchWikiSummaryForLang('en', query);
  }

  if (wiki && wiki.summary && wiki.summary.extract) {
    const title = wiki.summary.title || query;
    const desc = wiki.summary.description ? `*${wiki.summary.description}*` : '';
    const sentences = String(wiki.summary.extract)
      .split(/(?<=[.।!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const lines = [
      `### 🧑‍🏫 ${title} — AI Teacher Explanation`,
      desc ? `${desc} *(${streamLabel})*` : `*(${streamLabel} • Teacher Mode)*`,
      ``
    ];

    if (sentences.length > 0) {
      lines.push(`**Core Concept:** ${sentences[0]}`);
      if (sentences.length > 1) {
        lines.push(``, `**Key Points:**`);
        for (const s of sentences.slice(1, 5)) {
          lines.push(`- ${s}`);
        }
      }
    }

    if (wiki.related && wiki.related.length > 0) {
      const relTitles = wiki.related.map((r) => `**${r.title}**`).join(', ');
      lines.push(``, `**Related Topics to Revise:** ${relTitles}`);
    }

    lines.push(``, `> 💡 **Teacher Tip:** Is topic ke 2–3 key terms aur 1 real-life example apni notebook mein note karein aur turant ek quick recall test lein.`);
    return { text: lines.join('\n'), model: 'studyvolet-web-teacher' };
  }

  if (ddg && ddg.text) {
    return {
      text: [
        `### 🧑‍🏫 ${ddg.heading} — AI Teacher Explanation`,
        `*(${streamLabel} • ${ddg.source})*`,
        ``,
        ddg.text,
        ``,
        `> 💡 **Teacher Tip:** Main concept ko 1-line summary mein likh kar revise karein.`
      ].join('\n'),
      model: 'studyvolet-web-teacher'
    };
  }

  return null;
}

async function askAiTeacher(question, section = 'general', history = [], options = {}) {
  const cleanQ = String(question || '').trim();
  const requestedMode = String(options.mode || 'auto').toLowerCase();
  const studentId = options.studentId || null;
  const quizContext = options.quizContext || null;

  const ctx = db.getAiMentorContext(studentId, section);
  const catalog = db.searchCatalogForAi(cleanQ, section);

  const catalogLines = [];
  if (catalog.teachers?.length) {
    catalogLines.push('Teachers: ' + catalog.teachers.map((t) => `${t.name} (${t.subject}, ${t.language})`).join('; '));
  }
  if (catalog.videos?.length) {
    catalogLines.push('Videos: ' + catalog.videos.map((v) => `${v.title} [${v.video_url}]`).join('; '));
  }
  if (catalog.materials?.length) {
    catalogLines.push('Materials: ' + catalog.materials.map((m) => m.title).join('; '));
  }
  if (catalog.liveSessions?.length) {
    catalogLines.push('Live: ' + catalog.liveSessions.map((l) => `${l.title} (${l.status})`).join('; '));
  }

  // 1) If user is directly answering an active built-in quiz question, evaluate immediately
  const quizFeedback = tryCheckQuizAnswer(cleanQ, quizContext);
  if (quizFeedback) {
    return {
      mode: 'built-in-quiz',
      provider: 'built-in',
      model: 'studyvolet-mentor-v2',
      answer: quizFeedback,
      suggestions: ['Next quiz question', 'Explain this concept deeper', `Make a ${ctx.streamLabel} study plan`],
      recommendations: catalog,
      quiz: null,
      mentorContext: ctx
    };
  }

  // 2) If Eco Teacher Mode is selected, use Eco AI strictly in Teacher Mode (zero personal data)
  if (requestedMode === 'eco-teacher') {
    const ecoDirect = await callEcoTeacherAi(cleanQ, history, ctx.streamLabel);
    if (ecoDirect) {
      return {
        mode: 'eco-teacher',
        provider: 'eco-teacher',
        model: ecoDirect.model,
        answer: ecoDirect.text,
        suggestions: buildFollowUpSuggestions('tutor', '', ctx),
        recommendations: catalog,
        quiz: null,
        mentorContext: ctx
      };
    }
  } else {
    // Try live LLM providers first (Gemini, then OpenAI-compatible)
    const systemPrompt = buildSystemPrompt(requestedMode, ctx, catalogLines.join('\n'));
    const geminiRes = await callExternalGemini(cleanQ, history, systemPrompt);
    if (geminiRes) {
      return {
        mode: 'gemini-live',
        provider: 'gemini-live',
        model: geminiRes.model,
        answer: geminiRes.text,
        suggestions: buildFollowUpSuggestions(detectIntent(cleanQ, requestedMode), '', ctx),
        recommendations: catalog,
        quiz: null,
        mentorContext: ctx
      };
    }

    const customRes = await callCustomOpenAiCompatible(cleanQ, history, systemPrompt);
    if (customRes) {
      return {
        mode: 'custom-llm',
        provider: 'custom-llm',
        model: customRes.model,
        answer: customRes.text,
        suggestions: buildFollowUpSuggestions(detectIntent(cleanQ, requestedMode), '', ctx),
        recommendations: catalog,
        quiz: null,
        mentorContext: ctx
      };
    }

    // Eco AI (Teacher Mode only, zero personal data shared)
    const ecoRes = await callEcoTeacherAi(cleanQ, history, ctx.streamLabel);
    if (ecoRes) {
      return {
        mode: 'eco-teacher',
        provider: 'eco-teacher',
        model: ecoRes.model,
        answer: ecoRes.text,
        suggestions: buildFollowUpSuggestions(detectIntent(cleanQ, requestedMode), '', ctx),
        recommendations: catalog,
        quiz: null,
        mentorContext: ctx
      };
    }
  }

  // 3) Supercharged Built-in AI Guru & Mentor Engine
  const effectiveMode = requestedMode === 'eco-teacher' ? 'tutor' : requestedMode;
  const intent = detectIntent(cleanQ, effectiveMode);
  const parts = [];
  let matchedTopic = '';
  let generatedQuiz = null;

  // Math solver always runs if question looks mathematical (unless user explicitly clicked mentor/plan/quiz)
  if (!['mentor', 'plan', 'quiz'].includes(requestedMode)) {
    const mathAns = trySolveMathQuestion(cleanQ);
    if (mathAns) parts.push(mathAns);
  }

  if (intent === 'quiz') {
    const qObj = buildQuizReply(section, history);
    parts.push(qObj.answer);
    generatedQuiz = qObj.quiz;
  } else if (intent === 'mentor') {
    parts.push(buildMentorReply(cleanQ, ctx));
  } else if (intent === 'plan') {
    parts.push(buildPlanReply(cleanQ, ctx));
  } else if (intent === 'suggestions') {
    parts.push(buildSuggestionsReply(ctx, catalog));
  } else {
    // Topic knowledge base match (use word boundaries for single-word ASCII tokens)
    const lower = cleanQ.toLowerCase();
    const matchesGuideKw = (kw) => {
      if (/^[a-z0-9]+$/i.test(kw)) {
        return new RegExp(`\\b${kw}\\b`, 'i').test(lower);
      }
      return lower.includes(kw);
    };
    for (const guide of TOPIC_GUIDES) {
      if (guide.keywords.some(matchesGuideKw)) {
        parts.push(guide.answer);
        matchedTopic = guide.topic;
        break;
      }
    }

    if (!matchedTopic && parts.length === 0) {
      const webAns = await callWebKnowledgeTeacher(cleanQ, ctx.streamLabel);
      if (webAns && webAns.text) {
        parts.push(webAns.text);
        matchedTopic = 'web-teacher';
      }
    }

    // Add catalog matches when helpful
    const catalogMd = buildCatalogMarkdown(catalog);
    if (catalogMd) parts.push(catalogMd);
  }

  // Universal Web Knowledge AI Teacher fallback (works on Render with zero API key & zero personal data)
  if (parts.length === 0) {
    const webAns = await callWebKnowledgeTeacher(cleanQ, ctx.streamLabel);
    if (webAns && webAns.text) {
      return {
        mode: 'web-teacher',
        provider: 'web-teacher',
        model: webAns.model,
        answer: webAns.text,
        suggestions: buildFollowUpSuggestions(intent, '', ctx),
        recommendations: catalog,
        quiz: null,
        mentorContext: ctx
      };
    }
  }

  // Smart mentor fallback if nothing matched (never dead-end!)
  if (parts.length === 0) {
    const safeQ = cleanQ.slice(0, 140);
    parts.push([
      `### 🤖 StudyVolet AI Guru — Smart Study Breakdown`,
      `Aapka sawaal: **"${safeQ}"** *(${ctx.streamLabel})*`,
      ``,
      `Abhi **Built-in Smart Mentor Mode** active hai, isliye main kisi bhi naye topic ko iss **4-step topper framework** se samajhne ka exact guide de raha hoon:`,
      `1. **Core Definition (1 line):** Is topic ka main idea apne words mein likho.`,
      `2. **Formula / Mechanism / Key Facts:** Iska primary rule, equation, ya timeline alag highlight karo.`,
      `3. **1 Example + 3 PYQs:** Sirf theory nahi — turant solve/apply karke check karo.`,
      `4. **Quick Recall Check:** Book band karke 30 sec bolkar test karo.`,
      ``,
      `### ⚡ Turant Help Available`,
      `- **🧮 Koi bhi Math/Quant Calculation:** \`x^2-5x+6=0\`, \`2x+5=15\`, \`SI of 5000 at 10% for 2 years\`, \`CP=400 SP=500\`, \`LCM of 12 and 18\`, \`72 km/h to m/s\`, \`is 97 prime\``,
      `- **📚 All Streams Concepts:** Physics, Chemistry, Biology, MBBS, B.Pharm, Merchant Navy, Maths, Polity/History/Geography, Hindi समास/संधि, English Grammar, Reasoning`,
      `- **🧭 Mentor, Plans & Quizzes:** *"Backlog kaise clear karein"*, *"${ctx.streamLabel} study plan"*, *"Quiz lo"*, *"Suggest best teachers"*`,
      ``,
      `> 💡 **Pro Tip:** Admin agar **🔑 AI Settings** mein ek free **Google Gemini API key** ya **Groq/OpenRouter/Ollama** endpoint jod dein, to main duniya ke har open-ended sawaal ka real-time AI jawab dunga!`
    ].join('\n'));
  }

  return {
    mode: 'built-in',
    provider: 'built-in',
    model: 'studyvolet-mentor-v2',
    answer: parts.join('\n\n'),
    suggestions: buildFollowUpSuggestions(intent, matchedTopic, ctx),
    recommendations: catalog,
    quiz: generatedQuiz,
    mentorContext: ctx
  };
}

module.exports = {
  askAiTeacher,
  getProactiveSuggestions,
  getAiProviderStatus
};
