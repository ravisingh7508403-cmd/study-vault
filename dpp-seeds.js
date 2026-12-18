module.exports = [
  // B.Pharm
  {
    stream: 'bpharm',
    subject: 'Pharmaceutics & Pharmacology',
    chapter: 'Dosage Forms & Pharmacokinetics',
    question: 'Which route of drug administration completely bypasses hepatic first-pass metabolism?',
    options: ['Oral tablet', 'Sublingual route', 'Oral suspension', 'Enteric-coated capsule'],
    correct_index: 1,
    explanation: 'Sublingual absorption enters systemic circulation directly via sublingual veins, bypassing portal circulation and first-pass liver metabolism.'
  },
  {
    stream: 'bpharm',
    subject: 'Pharmaceutical Chemistry',
    chapter: 'Acid-Base & Buffers',
    question: 'According to the Henderson-Hasselbalch equation, when [Salt] = [Acid], the pH of an acidic buffer equals:',
    options: ['pKa + 1', 'pKa - 1', 'pKa', '7.0'],
    correct_index: 2,
    explanation: 'pH = pKa + log([Salt]/[Acid]). When [Salt] = [Acid], log(1) = 0, so pH = pKa.'
  },
  {
    stream: 'bpharm',
    subject: 'Pharmacognosy',
    chapter: 'Alkaloids & Glycosides',
    question: 'Which reagent gives a reddish-brown precipitate with almost all alkaloids?',
    options: ['Mayer’s reagent', 'Dragendorff’s reagent', 'Wagner’s reagent', 'Molisch’s reagent'],
    correct_index: 2,
    explanation: 'Wagner’s reagent (iodine-potassium iodide) forms a reddish-brown precipitate with alkaloids.'
  },
  {
    stream: 'bpharm',
    subject: 'Pharmaceutics',
    chapter: 'Tablets & Quality Control',
    question: 'As per IP, the standard friability limit for compressed tablets is not more than:',
    options: ['0.1%', '1.0%', '5.0%', '10.0%'],
    correct_index: 1,
    explanation: 'In Roche friabilator testing (100 revolutions), weight loss must not exceed 1.0%.'
  },

  // NEET UG
  {
    stream: 'neet',
    subject: 'Biology',
    chapter: 'Cell Cycle & Division',
    question: 'Crossing over during meiosis takes place in which substage of Prophase I?',
    options: ['Leptotene', 'Zygotene', 'Pachytene', 'Diplotene'],
    correct_index: 2,
    explanation: 'Recombinase-mediated crossing over between non-sister chromatids occurs during Pachytene.'
  },
  {
    stream: 'neet',
    subject: 'Physics',
    chapter: 'Electrostatics',
    question: 'The electric field inside a uniformly charged hollow spherical shell is:',
    options: ['Proportional to r', 'Inversely proportional to r²', 'Zero everywhere inside', 'Constant non-zero'],
    correct_index: 2,
    explanation: 'By Gauss’s law, enclosed charge inside a hollow spherical shell is zero, hence E = 0.'
  },
  {
    stream: 'neet',
    subject: 'Chemistry',
    chapter: 'Chemical Bonding',
    question: 'What is the hybridization and shape of SF₆ molecule?',
    options: ['sp³d, Trigonal bipyramidal', 'sp³d², Octahedral', 'sp³, Tetrahedral', 'dsp², Square planar'],
    correct_index: 1,
    explanation: 'Sulfur in SF₆ forms 6 sigma bonds with 0 lone pairs -> sp³d² hybridization and Octahedral geometry.'
  },

  // JEE
  {
    stream: 'jee',
    subject: 'Physics',
    chapter: 'Rotational Motion',
    question: 'A solid sphere rolls without slipping down an inclined plane of angle θ. Its linear acceleration is:',
    options: ['(5/7) g sinθ', '(2/3) g sinθ', '(1/2) g sinθ', 'g sinθ'],
    correct_index: 0,
    explanation: 'a = g sinθ / (1 + I/MR²). For a solid sphere I = 2/5 MR², so a = (5/7) g sinθ.'
  },
  {
    stream: 'jee',
    subject: 'Mathematics',
    chapter: 'Calculus — Definite Integrals',
    question: 'The value of ∫₀^(π/2) [sin x / (sin x + cos x)] dx is:',
    options: ['π/2', 'π/4', 'π', '1'],
    correct_index: 1,
    explanation: 'Using King’s property f(a+b-x), 2I = ∫₀^(π/2) 1 dx = π/2, therefore I = π/4.'
  },
  {
    stream: 'jee',
    subject: 'Chemistry',
    chapter: 'Thermodynamics',
    question: 'For a spontaneous process at constant temperature and pressure, ΔG must be:',
    options: ['Positive', 'Zero', 'Negative', 'Equal to TΔS'],
    correct_index: 2,
    explanation: 'Spontaneity at constant T and P requires Gibbs free energy change ΔG < 0.'
  },

  // Medical (MBBS)
  {
    stream: 'medical',
    subject: 'Anatomy',
    chapter: 'Upper Limb & Brachial Plexus',
    question: 'Injury to the radial nerve in the spiral groove most classically causes:',
    options: ['Claw hand', 'Wrist drop', 'Ape thumb deformity', 'Winging of scapula'],
    correct_index: 1,
    explanation: 'Radial nerve innervates extensor compartment of forearm; lesion in spiral groove causes wrist drop.'
  },
  {
    stream: 'medical',
    subject: 'Physiology',
    chapter: 'Cardiovascular System',
    question: 'The first heart sound (S1) is primarily produced by:',
    options: ['Closure of semilunar valves', 'Closure of AV (mitral & tricuspid) valves', 'Rapid ventricular filling', 'Atrial contraction'],
    correct_index: 1,
    explanation: 'S1 ("lub") marks onset of ventricular systole with closure of mitral and tricuspid valves.'
  },

  // Merchant Navy
  {
    stream: 'merchant-navy',
    subject: 'Navigation & IMU-CET',
    chapter: 'COLREGs & Seamanship',
    question: 'At night, what masthead and sidelights does a power-driven vessel under 50m underway exhibit?',
    options: ['Red & Green sidelights + 1 white masthead + sternlight', 'All-round red light only', 'Two yellow flashing lights', 'Green masthead only'],
    correct_index: 0,
    explanation: 'Per COLREG Rule 23, a power-driven vessel <50m shows 1 white masthead light forward, sidelights (port red, starboard green), and a white sternlight.'
  },
  {
    stream: 'merchant-navy',
    subject: 'Marine Engineering',
    chapter: 'Thermodynamics & Pumps',
    question: 'Which pump is most suitable for pumping high-viscosity heavy fuel oil (HFO) on a ship?',
    options: ['Centrifugal pump', 'Positive displacement screw/gear pump', 'Eductor pump', 'Axial flow fan'],
    correct_index: 1,
    explanation: 'Positive displacement screw/gear pumps maintain steady flow regardless of high viscosity.'
  },

  // Boards 9-12
  {
    stream: 'boards',
    subject: 'Science / Physics',
    chapter: 'Optics & Electricity',
    question: 'The SI unit of power of a lens is:',
    options: ['Watt', 'Joule', 'Dioptre', 'Tesla'],
    correct_index: 2,
    explanation: 'Power P = 1 / f(in meters), measured in Dioptre (D).'
  },
  {
    stream: 'boards',
    subject: 'Mathematics',
    chapter: 'Quadratic Equations',
    question: 'If discriminant D = b² - 4ac = 0 for a quadratic equation, its roots are:',
    options: ['Real and unequal', 'Real and equal', 'Imaginary', 'Zero only'],
    correct_index: 1,
    explanation: 'When D = 0, both roots equal -b / (2a), hence real and equal.'
  },

  // SSC / UP Police / Railway
  {
    stream: 'ssc',
    subject: 'General Awareness & Polity',
    chapter: 'Indian Constitution',
    question: 'Which Article of the Indian Constitution abolishes Untouchability?',
    options: ['Article 14', 'Article 17', 'Article 21', 'Article 32'],
    correct_index: 1,
    explanation: 'Article 17 under Fundamental Rights abolishes untouchability and forbids its practice in any form.'
  },
  {
    stream: 'uppp',
    subject: 'UP GK & Reasoning',
    chapter: 'Uttar Pradesh Special',
    question: 'Which city in Uttar Pradesh is known as the "Leather City" and "Manchester of North India"?',
    options: ['Lucknow', 'Kanpur', 'Varanasi', 'Agra'],
    correct_index: 1,
    explanation: 'Kanpur is famous for its textile and leather industries.'
  },
  {
    stream: 'railway',
    subject: 'General Science & Quant',
    chapter: 'Motion & Speed',
    question: 'A train 150m long passes a pole in 15 seconds. What is its speed in km/h?',
    options: ['10 km/h', '36 km/h', '45 km/h', '54 km/h'],
    correct_index: 1,
    explanation: 'Speed = 150/15 = 10 m/s = 10 × (18/5) = 36 km/h.'
  },

  // Arts & Class 1-8
  {
    stream: 'arts',
    subject: 'History & Humanities',
    chapter: 'Modern Indian History',
    question: 'Who gave the slogan "Do or Die" during the Quit India Movement in 1942?',
    options: ['Subhas Chandra Bose', 'Mahatma Gandhi', 'Bhagat Singh', 'Jawaharlal Nehru'],
    correct_index: 1,
    explanation: 'Mahatma Gandhi delivered the "Do or Die" call at Gowalia Tank Maidan, Bombay on 8 August 1942.'
  },
  {
    stream: 'class1to8',
    subject: 'Foundation Science',
    chapter: 'Plant Nutrition',
    question: 'Which gas is absorbed by green plants from the atmosphere during photosynthesis?',
    options: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Hydrogen'],
    correct_index: 2,
    explanation: 'Plants use Carbon Dioxide (CO₂) and water in the presence of sunlight and chlorophyll to make glucose.'
  }
];
