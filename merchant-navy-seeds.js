// Complete Merchant Navy (IMU CET, DNS, B.Sc Nautical, B.Tech Marine, Sponsorship & GP Rating)
// Includes verified Indian teachers, 1-3 hr classes, chapter/subject marathons, syllabus, DPPs, and Last 5 Years Question Papers.

const MERCHANT_NAVY_SUBJECT = ['Merchant Navy (IMU CET)', '#0f766e', '⚓'];

// Format: [name, subject, section, qualification, language, bio, avatar, contact_url]
const MERCHANT_NAVY_TEACHERS = [
  ['Merchant Navy Decoded (Capt. Praneet)', 'IMU CET, DNS Sponsorship & Career Guidance', 'merchant-navy', 'Master Mariner • Merchant Navy Decoded', 'Hindi', 'India’s top Merchant Navy mentor guiding students through IMU CET, Anglo-Eastern/GEIMS/MSC sponsorship, and medicals.', '⚓', 'https://www.youtube.com/@MerchantNavyDecoded'],
  ['JMDi Academy', 'IMU CET Maths, Physics, Chem & GP Rating', 'merchant-navy', 'Merchant Navy Coaching • YouTube', 'Hindi', 'Complete 1–3 hour live classes, marathons, DPPs, and sponsorship interview batches for IMU CET & GP Rating.', '🧭', 'https://www.youtube.com/@JMDiAcademy'],
  ['Budding Mariners', 'IMU CET PCM, Aptitude & Sponsorship Interview', 'merchant-navy', 'Mariners Faculty • YouTube', 'Hindi', 'Dedicated IMU CET Physics, Maths, Chemistry marathons, mock tests, and shipping company interview prep.', '🚢', 'https://www.youtube.com/@BuddingMariners'],
  ['IMU CET Preparation', 'IMU CET Syllabus, PYQs & 1–3 Hr Classes', 'merchant-navy', 'Maritime Entrance Educator • YouTube', 'Hindi', 'Free chapter-wise IMU CET lectures, last 5 years memory-based PYQs, and formula revision marathons.', '📐', 'https://www.youtube.com/@IMUCETPreparation'],
  ['Marine Pedia', 'Marine Engineering, Sponsorship & Psychometric', 'merchant-navy', 'Marine Engineer • YouTube', 'Hindi', 'Technical interview prep for B.Tech Marine & DNS, psychometric tests, and shipboard engineering basics.', '⚙️', 'https://www.youtube.com/@MarinePedia'],
  ['Mariners Drive', 'Company Sponsorships (Anglo-Eastern, MSC, Synergy)', 'merchant-navy', 'Merchant Navy Mentors • YouTube', 'Hindi', 'Company sponsorship written exams, mock interviews, and GP Rating preparation.', '🌊', 'https://www.youtube.com/@MarinersDrive'],
  ['Seafarer World', 'Deck Seamanship, Navigation & GP Rating', 'merchant-navy', 'Deck & Engine Mentors • YouTube', 'English', 'Practical navigation basics, COLREGs, ship construction, and GP Rating deck/engine tutorials.', '🛟', 'https://www.youtube.com/@SeafarerWorld'],
  ['Merchant Navy LIFE', 'GP Rating, DNS & Seafarer Guidance', 'merchant-navy', 'Indian Seafarer • YouTube', 'Hindi', 'Free guidance on GP Rating colleges, IMU CET registration, medical standards, and sponsorship forms.', '⚓', 'https://www.youtube.com/@MerchantNavyLIFE']
];

const MN_BRANCHES = [
  ['IMU CET Mathematics', 'JMDi Academy', 'https://www.youtube.com/@JMDiAcademy/streams',
    '2h 30m Class', '5h 30m Marathon',
    'Chapters: Sets/Relations, Complex Numbers, Quadratic Equations, Matrices & Determinants, Trigonometry, Coordinate Geometry (Lines, Circles, Conics), Calculus (Limits, Derivatives, Integrals), Vectors, 3D & Probability.',
    'merchant-navy, imu-cet, maths'],
  ['IMU CET Physics', 'Budding Mariners', 'https://www.youtube.com/@BuddingMariners/streams',
    '2h 15m Class', '5h 00m Marathon',
    'Chapters: Units & Dimensions, Kinematics, Laws of Motion, Work-Energy-Power, Rotational Motion, Gravitation, Properties of Fluids (Archimedes/Bernoulli), Thermodynamics, Electrostatics, Current, Magnetism, Optics & Modern Physics.',
    'merchant-navy, imu-cet, physics'],
  ['IMU CET Chemistry', 'IMU CET Preparation', 'https://www.youtube.com/@IMUCETPreparation/videos',
    '1h 45m Class', '4h 15m Marathon',
    'Chapters: Atomic Structure, Chemical Bonding, Mole Concept, Thermodynamics, Equilibrium, Electrochemistry, Solutions, Periodic Table, d/f-Block, Coordination Compounds, GOC, Hydrocarbons & Functional Groups.',
    'merchant-navy, imu-cet, chemistry'],
  ['IMU CET English & General Aptitude', 'Budding Mariners', 'https://www.youtube.com/@BuddingMariners/playlists',
    '1h 30m Class', '3h 45m Marathon',
    'Chapters: Grammar (Tenses, Prepositions, Active-Passive, Narration), Synonyms/Antonyms, Reading Comprehension, Number/Letter Series, Coding-Decoding, Blood Relations, Direction, Syllogism, Time-Work, Percentage & DI.',
    'merchant-navy, imu-cet, english, aptitude, reasoning'],
  ['Company Sponsorship & Interview', 'Merchant Navy Decoded (Capt. Praneet)', 'https://www.youtube.com/@MerchantNavyDecoded/playlists',
    '2h 00m Class', '4h 30m Marathon',
    'Targets: Anglo-Eastern, Great Eastern (GEIMS), MSC, Synergy, TORM & Fleet Management — Written PCM/Aptitude, Psychometric Test, Technical & HR Interview (Why Merchant Navy?, Ship Parts, Basic Physics/Geography).',
    'merchant-navy, sponsorship, dns, interview'],
  ['GP Rating (Deck & Engine)', 'Seafarer World', 'https://www.youtube.com/@SeafarerWorld/playlists',
    '1h 40m Class', '4h 00m Marathon',
    'Chapters: GP Rating Entrance Maths/Science/English, General Ship Knowledge (GSK), Ropes/Knots/Anchors, Safety & Fire Fighting, Engine Room Tools, Pumps, Valves & Marine Auxiliary Machinery.',
    'merchant-navy, gp-rating, deck, engine'],
  ['Marine Engineering & Nautical Basics', 'Marine Pedia', 'https://www.youtube.com/@MarinePedia/playlists',
    '2h 45m Class', '5h 00m Marathon',
    'Chapters: 2-Stroke & 4-Stroke Marine Diesel Engines, Boilers, Refrigeration, Archimedes Principle & Ship Stability, COLREGs (Rules of the Road), Compass, Latitude/Longitude & Marine Meteorology.',
    'merchant-navy, marine-engineering, nautical, dns']
];

const MERCHANT_NAVY_VIDEOS = [];
for (const [branch, teacher, url, durClass, durMarathon, desc, tags] of MN_BRANCHES) {
  // 1) 1-3 Hour Long Class
  MERCHANT_NAVY_VIDEOS.push([
    'Merchant Navy (IMU CET)',
    teacher,
    'merchant-navy',
    branch,
    'Hindi',
    'long_class',
    durClass,
    `${branch} — 1–3 Hour Concept & PYQ Long Class`,
    `Duration: ${durClass} • ${desc}`,
    url,
    `${tags}, 1-3-hour-class`
  ]);
  // 2) Subject / Chapter-Wise Marathon
  MERCHANT_NAVY_VIDEOS.push([
    'Merchant Navy (IMU CET)',
    teacher,
    'merchant-navy',
    branch,
    'Hindi',
    'marathon',
    durMarathon,
    `${branch} — Complete Chapter-Wise Marathon`,
    `Full Marathon (${durMarathon}) • ${desc}`,
    url,
    `${tags}, marathon, chapter-wise`
  ]);
}

const MERCHANT_NAVY_MATERIALS = [
  [
    'Merchant Navy (IMU CET)',
    'Merchant Navy Decoded (Capt. Praneet)',
    'note',
    '⚓ Merchant Navy (IMU CET, DNS Sponsorship & GP Rating) Complete Chapter-Wise Syllabus',
    `# ⚓ Merchant Navy Complete Chapter-Wise Syllabus

## 1. IMU CET Exam Pattern (200 Questions • 3 Hours • +1 / -0.25)
- **Mathematics:** 50 Questions | **Physics:** 50 Questions
- **Chemistry:** 25 Questions | **English:** 25 Questions
- **General Aptitude & Reasoning:** 25–50 Questions (varies by IMU session)

## 2. Mathematics Chapter-Wise Syllabus (Class 11 & 12)
1. Sets, Relations & Functions, Complex Numbers, Quadratic Equations
2. Matrices & Determinants, Permutations & Combinations, Binomial Theorem
3. Sequences & Series (AP/GP), Trigonometry & Inverse Trigonometry
4. Straight Lines, Circles, Conic Sections (Parabola, Ellipse, Hyperbola)
5. Limits, Continuity & Differentiability, Applications of Derivatives
6. Indefinite & Definite Integration, Area Under Curves, Differential Equations
7. Vectors, 3D Geometry, Statistics & Probability

## 3. Physics Chapter-Wise Syllabus (Class 11 & 12)
1. Units & Dimensions, Kinematics, Laws of Motion & Friction
2. Work, Energy, Power, Rotational Motion & Gravitation
3. Hydrostatics, Archimedes Principle, Surface Tension, Viscosity & Bernoulli's Theorem *(Very High-Yield for Merchant Navy Interviews!)*
4. Thermodynamics, Heat Transfer, SHM & Waves
5. Electrostatics, Capacitors, Current Electricity & Kirchhoff's Laws
6. Magnetic Effects of Current, EMI & Alternating Current
7. Ray & Wave Optics, Dual Nature, Atoms, Nuclei & Semiconductors

## 4. Chemistry, English & General Aptitude
- **Chemistry:** Mole Concept, Atomic Structure, Bonding, Thermodynamics, Equilibrium, Electrochemistry, Solutions, Periodic Trends, Coordination Compounds, GOC, Hydrocarbons, Alcohols, Carbonyls & Amines.
- **English:** Tenses, Prepositions, Active-Passive, Narration, Vocabulary (Synonyms/Antonyms/Idioms), Cloze Test & Reading Comprehension.
- **Aptitude:** Number Series, Coding-Decoding, Blood Relations, Directions, Percentages, Profit-Loss, Time-Work, Speed-Distance & World Geography (Oceans, Straits, Ports, Canals like Suez & Panama).

## 5. Sponsorship & GP Rating Additional Syllabus
- **Sponsorship (Anglo-Eastern, Great Eastern, MSC, Synergy):** PCM Written + Psychometric Test + Technical Interview (Buoyancy, Ship Stability, Gas Laws, World Ports/Straits) + Eyesight (6/6 unaided for Deck, Ishihara Color Vision).
- **GP Rating (6 Months Pre-Sea):** Class 10 Maths, Science, English + Basic Ship Knowledge, Ropes/Knots, Tools & Safety.`,
    '',
    'merchant-navy, imu-cet, dns, gp-rating, sponsorship, syllabus',
    'reading',
    1
  ],

  [
    'Merchant Navy (IMU CET)',
    'JMDi Academy',
    'note',
    '📝 Merchant Navy DPP — IMU CET Physics & Mathematics (Daily Practice Problems + Solutions)',
    `# 📝 Merchant Navy DPP — Physics & Mathematics (Solved Practice Set)

## Part A: Physics DPP (High-Yield Maritime & IMU CET Questions)
1. **Q:** A ship floats higher in sea water than in river water. Why?
   - **Ans:** Sea water has higher density due to dissolved salts, so by **Archimedes Principle** (\`F_b = ρVg\`), less submerged volume displaces weight equal to the ship.
2. **Q:** What is the SI unit of Dynamic Viscosity and Kinematic Viscosity?
   - **Ans:** Dynamic = \`Pa·s\` (or \`N·s/m²\`), Kinematic = \`m²/s\`.
3. **Q:** A wire of resistance \`10 Ω\` is stretched to double its length. Find new resistance.
   - **Ans:** \`R' = n²R = 2² × 10 = 40 Ω\` (volume remains constant).
4. **Q:** Escape velocity on Earth is \`11.2 km/s\`. What will it be on a planet with 2× mass and 2× radius?
   - **Ans:** \`v_e = √(2GM/R)\` -> \`v_e' = 11.2 × √(2/2) = 11.2 km/s\`.
5. **Q:** Focal length of a convex lens is \`+25 cm\`. Find its power.
   - **Ans:** \`P = 100 / 25 = +4 D\`.
6. **Q:** Which law explains lift on an aeroplane wing and attraction between two parallel moving ships?
   - **Ans:** **Bernoulli's Principle** (higher fluid velocity between close ships creates lower pressure, pulling them together — *Ship Squat / Interaction*).
7. **Q:** Calculate work done when \`2 C\` charge moves across \`12 V\` potential difference.
   - **Ans:** \`W = qV = 2 × 12 = 24 J\`.
8. **Q:** At what temperature do Celsius and Fahrenheit scales read the same?
   - **Ans:** **-40°**.

---

## Part B: Mathematics DPP (Solved Questions)
1. **Q:** Find \`∫₀^(π/2) sin²x dx\`.
   - **Ans:** Using King's Property (\`I = ∫ cos²x dx\`), \`2I = ∫₀^(π/2) 1 dx = π/2\` -> **\`I = π/4\`**.
2. **Q:** If \`A\` is a \`3×3\` matrix with \`|A| = 5\`, find \`|adj(A)|\`.
   - **Ans:** \`|adj(A)| = |A|^(n-1) = 5² = 25\`.
3. **Q:** Find the distance between parallel lines \`3x + 4y - 5 = 0\` and \`3x + 4y + 15 = 0\`.
   - **Ans:** \`d = |15 - (-5)| / √(3² + 4²) = 20 / 5 = 4 units\`.
4. **Q:** Find \`dy/dx\` if \`y = x^x\`.
   - **Ans:** Taking log: \`ln y = x ln x\` -> \`(1/y) dy/dx = 1 + ln x\` -> **\`dy/dx = x^x (1 + ln x)\`**.
5. **Q:** Two dice are thrown. Probability of getting sum = 9?
   - **Ans:** Favourable: \`(3,6), (4,5), (5,4), (6,3)\` = 4 -> \`4/36 = 1/9\`.
6. **Q:** Find the modulus of complex number \`z = (3 + 4i) / (1 - i)\`.
   - **Ans:** \`|z| = √(3²+4²) / √(1²+1²) = 5 / √2\`.`,
    '',
    'merchant-navy, dpp, imu-cet, physics, maths, practice',
    'to_read',
    1
  ],

  [
    'Merchant Navy (IMU CET)',
    'Budding Mariners',
    'note',
    '📝 Merchant Navy DPP — Chemistry, English, Aptitude & Sponsorship Interview',
    `# 📝 Merchant Navy DPP — Chemistry, Aptitude & Maritime Geography

## Part A: Chemistry DPP
1. **Q:** Hybridization and shape of \`SF₆\` and \`XeF₄\`?
   - **Ans:** \`SF₆\` = \`sp³d²\` (Octahedral); \`XeF₄\` = \`sp³d²\` (Square Planar, 2 lone pairs).
2. **Q:** Order of acidic strength: \`HF, HCl, HBr, HI\`?
   - **Ans:** \`HI > HBr > HCl > HF\` (bond dissociation enthalpy decreases down the group).
3. **Q:** Which gas law states \`PV = constant\` at constant temperature?
   - **Ans:** **Boyle's Law** (used in diving & ship air compressors).
4. **Q:** Number of moles in \`90 g\` of water (\`H₂O\`, Molar mass = 18)?
   - **Ans:** \`90 / 18 = 5 moles\`.

---

## Part B: Maritime Geography & General Aptitude DPP (Asked in IMU CET & Sponsorship!)
1. **Q:** Which canal connects the **Mediterranean Sea** to the **Red Sea**?
   - **Ans:** **Suez Canal** (Egypt).
2. **Q:** Which canal connects the **Atlantic Ocean** to the **Pacific Ocean**?
   - **Ans:** **Panama Canal**.
3. **Q:** Which strait separates **India and Sri Lanka**, and which separates **Asia and North America**?
   - **Ans:** **Palk Strait** (India–Sri Lanka); **Bering Strait** (Asia–North America).
4. **Q:** **Strait of Malacca** lies between which two landmasses?
   - **Ans:** **Malay Peninsula** and **Sumatra (Indonesia)** — one of the busiest shipping lanes in the world!
5. **Q:** A ship sails 12 km North, then 5 km East. How far is it from the starting point?
   - **Ans:** \`√(12² + 5²) = √169 = 13 km\`.
6. **Q:** Synonym of **NAVIGATE / STEER** and Antonym of **TURBULENT**?
   - **Ans:** Steer = *Pilot / Direct*; Antonym of Turbulent = *Calm / Serene / Placid*.

---

## Part C: Sponsorship Interview Rapid-Fire DPP
- **What is Plimsoll Line (Load Line)?** Markings on ship hull showing maximum safe loading limit in different water densities (TF, F, T, S, W, WNA).
- **Port vs Starboard:** Facing forward (bow), Left = **Port (Red light)**, Right = **Starboard (Green light)**, Front = **Bow**, Back = **Stern**.`,
    '',
    'merchant-navy, dpp, chemistry, english, aptitude, sponsorship, interview',
    'to_read',
    0
  ],

  [
    'Merchant Navy (IMU CET)',
    'IMU CET Preparation',
    'note',
    '📄 Merchant Navy Last 5 Years Question Papers (2021–2025) — IMU CET Solved PYQs',
    `# 📄 IMU CET Last 5 Years Question Papers & Solved PYQs (2021–2025)

## IMU CET 2025 (Memory-Based Key Questions & Answers)
1. **Physics:** Value of \`g\` at the center of the Earth? -> **Zero (0)**.
2. **Physics:** Which phenomenon proves light is transverse in nature? -> **Polarization**.
3. **Maths:** Value of \`lim (x→0) (sin 5x) / x\`? -> **5**.
4. **Maths:** If \`A\` and \`B\` are independent events with \`P(A)=0.4, P(B)=0.5\`, find \`P(A∩B)\`. -> \`0.4 × 0.5 = 0.2\`.
5. **Chemistry:** Oxidation number of \`Cr\` in \`K₂Cr₂O₇\`? -> **+6**.
6. **Aptitude:** World's largest container port? -> **Port of Shanghai** (India's largest container port = **JNPT / Nhava Sheva, Mumbai**).

## IMU CET 2024 (Memory-Based Key Questions & Answers)
1. **Physics:** Bernoulli's theorem is based on conservation of? -> **Energy**.
2. **Physics:** Dimensions of Planck's constant \`h\` match with? -> **Angular Momentum (\`ML²T⁻¹\`)**.
3. **Maths:** Derivative of \`tan⁻¹(x)\` w.r.t \`x\`? -> **\`1 / (1 + x²)\`**.
4. **Maths:** Sum of infinite GP with \`a = 6, r = 1/3\`? -> \`6 / (1 - 1/3) = 9\`.
5. **Chemistry:** Aqua regia is a mixture of? -> **3 parts conc. HCl + 1 part conc. HNO₃**.
6. **English:** "To weather the storm" idiom meaning? -> **To survive a difficult situation successfully**.

## IMU CET 2023 (Memory-Based Key Questions & Answers)
1. **Physics:** Lenz's law is a consequence of conservation of? -> **Energy**.
2. **Physics:** Why do iron ships float while a solid iron needle sinks? -> **Ship's hollow shape displaces water equal to its weight (average density < water)**.
3. **Maths:** Angle between vectors \`i + j\` and \`j + k\`? -> \`cos θ = 1 / (√2·√2) = 1/2\` -> **60°**.
4. **Chemistry:** Bleaching powder chemical formula? -> **\`CaOCl₂\`**.
5. **Aptitude:** Strait connecting Red Sea and Gulf of Aden? -> **Bab-el-Mandeb**.

## IMU CET 2022 (Memory-Based Key Questions & Answers)
1. **Physics:** Transformer works on the principle of? -> **Mutual Induction** (AC only, not DC).
2. **Maths:** If \`y = e^(3x)\`, find \`d²y/dx²\`. -> **\`9e^(3x)\`**.
3. **Maths:** Number of diagonals in a decagon (10 sides)? -> \`10(10-3)/2 = 35\`.
4. **Chemistry:** pH of pure neutral water at 25°C? -> **7**.
5. **English:** Passive of "The captain steered the ship." -> **"The ship was steered by the captain."**

## IMU CET 2021 (Memory-Based Key Questions & Answers)
1. **Physics:** Unit of Magnetic Flux? -> **Weber (Wb)**.
2. **Physics:** Specific gravity is measured using? -> **Hydrometer**.
3. **Maths:** Value of \`∫ (1 / x) dx\`? -> **\`ln|x| + C\`**.
4. **Chemistry:** Most electronegative element in periodic table? -> **Fluorine (F)**.
5. **Aptitude:** Headquarters of **IMO (International Maritime Organization)**? -> **London, UK** (and **IMU HQ** = **Chennai, India**).`,
    '',
    'merchant-navy, pyq, last-5-years, imu-cet, question-paper, 2021, 2022, 2023, 2024, 2025',
    'reading',
    1
  ],

  [
    'Merchant Navy (IMU CET)',
    'Mariners Drive',
    'note',
    '📄 GP Rating & Shipping Company Sponsorship Last 5 Years Papers (2021–2025)',
    `# 📄 GP Rating & Sponsorship Last 5 Years Practice Papers (2021–2025)

## Frequently Repeated Sponsorship Written Questions (Anglo-Eastern / GEIMS / MSC / Synergy)
1. **Physics:** State Archimedes Principle & Law of Floatation.
2. **Physics:** A car travels half distance at \`40 km/h\` and next half at \`60 km/h\`. Average speed?
   - **Ans:** \`2(40)(60)/(40+60) = 48 km/h\`.
3. **Maths:** If \`sin θ = 3/5\`, find \`tan θ + sec θ\` (acute).
   - **Ans:** \`3/4 + 5/4 = 8/4 = 2\`.
4. **Aptitude:** If A can fill a ballast tank in 6 hrs and B in 3 hrs, together how long?
   - **Ans:** \`(6×3)/(6+3) = 2 hours\`.
5. **Maritime GK:**
   - **1 Nautical Mile** = \`1.852 km\` (\`1852 meters\`), **1 Knot** = \`1 Nautical Mile / hour\`.
   - **1 Fathom** = \`6 feet\` (used for measuring depth).
   - **Major Indian Ports (12 Major Ports):** Kandla (Deendayal), Mumbai, JNPT, Mormugao, New Mangalore, Kochi (West Coast); Tuticorin, Chennai, Ennore, Visakhapatnam, Paradip, Kolkata/Haldia (East Coast).

## GP Rating Entrance Pattern & Repeated Questions (2021–2025)
- **Subjects:** Class 10 Maths (25 Qs), Class 10 Science (25 Qs), English (25 Qs), GK/Aptitude (25 Qs) — Total 100 Qs, No Negative Marking in most institutes (TS Rahaman, NUSI, GEIMS, Seven Islands).
- **Repeated GP Rating Science Questions:**
  - Ohm's law formula: \`V = IR\` | Boiling point of water: \`100°C (373 K)\`
  - Chemical formula of rust: \`Fe₂O₃·xH₂O\` | Acid in car battery: \`H₂SO₄\` (Sulfuric Acid)
  - Full form of **SOLAS**: *Safety of Life at Sea* | **MARPOL**: *Marine Pollution* | **STCW**: *Standards of Training, Certification and Watchkeeping*`,
    '',
    'merchant-navy, gp-rating, sponsorship, pyq, last-5-years, question-paper',
    'to_read',
    0
  ]
];

const MERCHANT_NAVY_LIVE = [
  ['Merchant Navy (IMU CET)', 'Merchant Navy Decoded (Capt. Praneet)', 'IMU CET, Sponsorship & GP Rating Live Guidance',
    'Free YouTube live guidance for IMU CET PCM, company sponsorships, DPPs, and medical/interview prep.',
    'https://www.youtube.com/@MerchantNavyDecoded/streams', 'Weekly Live • IST', 'upcoming']
];

module.exports = {
  MERCHANT_NAVY_SUBJECT,
  MERCHANT_NAVY_TEACHERS,
  MERCHANT_NAVY_VIDEOS,
  MERCHANT_NAVY_MATERIALS,
  MERCHANT_NAVY_LIVE
};
