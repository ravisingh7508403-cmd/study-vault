// Complete Chapter-Wise Syllabi covering every section and hashtag in StudyVolet
// Format: [subjectName, teacherName, title, content, tags, pinned]

const SYLLABUS_SEEDS = [
  [
    'Medical Science',
    'Johari MBBS',
    '🩺 Medical (MBBS) Complete Chapter-Wise Syllabus — All 19 Subjects',
    `# 🩺 MBBS Complete Chapter-Wise Syllabus (Year 1 to Final Year)

## 1st Year — Pre-Clinical (#pre-clinical #anatomy #physiology #biochemistry)
### 1. Human Anatomy (#anatomy)
1. General Anatomy & Histology (Epithelium, Connective Tissue, Cartilage, Bone, Muscle)
2. General Embryology (Gametogenesis, Fertilization, Cleavage, Placenta, Systemic Embryology)
3. Upper Limb (Pectoral Region, Axilla, Brachial Plexus, Arm, Forearm, Hand, Joints)
4. Lower Limb (Femoral Triangle, Gluteal Region, Thigh, Popliteal Fossa, Leg, Foot Arches)
5. Thorax (Thoracic Wall, Mediastinum, Pleura, Lungs, Heart & Pericardium, Great Vessels)
6. Abdomen & Pelvis (Anterior Abdominal Wall, Inguinal Canal, GI Tract, Liver, Biliary Tree, Kidney, Pelvic Viscera)
7. Head & Neck (Scalp, Face, Triangles of Neck, Parotid, Thyroid, Pharynx, Larynx, Cranial Nerves)
8. Neuroanatomy (Spinal Cord Tracts, Brainstem, Cerebellum, Cerebrum, Ventricles, Blood Supply)

### 2. Physiology (#physiology)
1. General Physiology (Cell Membrane Transport, Body Fluids, Homeostasis)
2. Nerve-Muscle Physiology (Action Potential, NMJ, Skeletal/Smooth Muscle Contraction)
3. Hematology (RBC, Erythropoiesis, Hemoglobin, WBC, Immunity, Platelets, Coagulation)
4. Cardiovascular System (Cardiac Cycle, ECG, Cardiac Output, BP Regulation, Shock)
5. Respiratory System (Mechanics, Spirometry, Gas Exchange, O₂/CO₂ Transport, Regulation)
6. Renal Physiology (GFR, Tubular Reabsorption, Countercurrent Mechanism, Acid-Base Balance)
7. GI & Endocrine Physiology (GI Motility & Secretions, Pituitary, Thyroid, Adrenal, Pancreas, Reproduction)
8. CNS & Special Senses (Synapses, Motor/Sensory Tracts, Basal Ganglia, Vision, Hearing)

### 3. Biochemistry (#biochemistry)
1. Enzymes & Bioenergetics (Classification, Kinetics, Inhibition, ETC & Oxidative Phosphorylation)
2. Carbohydrate Metabolism (Glycolysis, TCA Cycle, Gluconeogenesis, Glycogen Metabolism, HMP Shunt)
3. Lipid Metabolism (Beta-Oxidation, Ketone Bodies, Cholesterol, Lipoproteins)
4. Amino Acid & Protein Metabolism (Urea Cycle, Inborn Errors, Heme Synthesis & Porphyrias)
5. Molecular Biology & Genetics (DNA Replication, Transcription, Translation, PCR, Recombinant DNA)
6. Vitamins, Minerals, Nutrition & Organ Function Tests (LFT, RFT, TFT)

---

## 2nd Year — Para-Clinical (#para-clinical #pathology #pharmacology #microbiology #fmt)
### 4. Pathology (#pathology)
1. Cell Injury, Adaptation & Cell Death (Necrosis, Apoptosis, Autophagy, Calcification)
2. Acute & Chronic Inflammation, Tissue Repair & Wound Healing
3. Hemodynamics (Edema, Thrombosis, Embolism, Infarction, Shock)
4. Immunopathology (Hypersensitivity, Autoimmunity, Amyloidosis, Transplant Rejection)
5. Neoplasia (Oncogenes, Tumor Suppressors, Hallmarks, Carcinogenesis, Staging)
6. Hematology (Anemias, Leukemias, Lymphomas, Bleeding Disorders)
7. Systemic Pathology (CVS, Respiratory, GI, Liver, Renal, Male/Female Genital, Breast, CNS, Bone)

### 5. Pharmacology (#pharmacology)
1. General Pharmacology (Pharmacokinetics, Pharmacodynamics, ADRs, Clinical Trials)
2. Autonomic Nervous System (Cholinergic, Anticholinergic, Adrenergic, Antiadrenergic)
3. Cardiovascular & Renal (Antihypertensives, Antianginals, CHF, Antiarrhythmics, Diuretics)
4. Central Nervous System (Sedatives, Antiepileptics, Antipsychotics, Antidepressants, Opioids, Anaesthetics)
5. Endocrine & Autocoids (Insulin, Oral Hypoglycemics, Thyroid, Corticosteroids, NSAIDs)
6. Antimicrobials & Chemotherapy (Beta-lactams, Macrolides, ATT, Antivirals, Antifungals, Anticancer Drugs)

### 6. Microbiology (#microbiology)
1. General Microbiology & Sterilization/Disinfection
2. Immunology (Antigens, Antibodies, Complement, Hypersensitivity, Vaccines)
3. Systemic Bacteriology (Staph, Strep, Neisseria, Mycobacteria, Enteric Bacilli, Spirochetes)
4. Virology (HIV, Hepatitis A–E, Herpesviruses, Influenza, COVID-19, Arboviruses, Rabies)
5. Medical Mycology (Superficial, Subcutaneous & Systemic Mycoses)
6. Parasitology (Malaria, Leishmania, Amoebiasis, Helminths) & Hospital Infection Control

### 7. Forensic Medicine & Toxicology (#fmt #forensic)
1. Legal Procedure, BNS/BNSS/BSA Sections & Medical Ethics
2. Identification, Thanatology (Changes After Death) & Autopsy
3. Mechanical, Regional, Firearm & Thermal Injuries, Asphyxia Deaths
4. Sexual Offences, Forensic Psychiatry & Clinical Toxicology (Organophosphates, Arsenic, Lead, Alcohol, Snakebite)

---

## 3rd & Final Year — Clinical (#clinical #psm #medicine #surgery #obg #pediatrics #orthopaedics #ophthalmology #ent #dermatology #psychiatry #radiology #anaesthesia)
### 8. Community Medicine / PSM (#psm #community-medicine)
1. Concepts of Health & Disease, Epidemiology (Cohort, Case-Control, RCT)
2. Screening of Disease, Biostatistics & Demography
3. Communicable & Non-Communicable Disease Epidemiology, Immunization
4. National Health Programs, Nutrition, Environment, Maternal & Child Health (RMNCH+A)

### 9. Ophthalmology & ENT (#ophthalmology #ent)
1. **Ophthalmology:** Optics & Refraction, Conjunctiva, Cornea, Lens (Cataract), Glaucoma, Retina, Neuro-ophthalmology
2. **ENT:** Ear Anatomy, Hearing Loss & Audiometry, CSOM, Vertigo, Nose & Sinusitis, Pharynx, Larynx & Stridor

### 10. General Medicine (#medicine)
1. Cardiology (IHD/MI, Heart Failure, Valvular Heart Disease, Arrhythmias, Hypertension)
2. Pulmonology (Asthma, COPD, Pneumonia, TB, Pleural Effusion, Respiratory Failure)
3. Gastroenterology & Hepatology (GERD, Peptic Ulcer, Cirrhosis, Hepatitis, IBD)
4. Nephrology & Electrolytes (AKI, CKD, Glomerulonephritis, Hyponatremia/Hyperkalemia)
5. Neurology (Stroke, Epilepsy, Meningitis, Parkinsonism, Neuropathies) & Endocrinology/Rheumatology

### 11. General Surgery (#surgery)
1. General Principles (Shock, Fluids, Wound Healing, Burns, Trauma/ATLS, Surgical Infections)
2. Endocrine & Breast (Thyroid, Parathyroid, Adrenal, Breast Carcinoma)
3. GI & Hepatobiliary Surgery (Esophagus, Stomach, Appendicitis, Intestinal Obstruction, Hernia, Gallstones, Pancreatitis)
4. Urology (Renal Stones, BPH, Prostate/Bladder Cancer) & Vascular Surgery

### 12. Obstetrics & Gynaecology (#obg)
1. **Obstetrics:** Placenta, Antenatal Care, Normal & Abnormal Labor, PPH, Pre-eclampsia/Eclampsia, GDM, Ectopic Pregnancy
2. **Gynaecology:** Menstrual Disorders, PCOS, Fibroids, Endometriosis, Prolapse, Cervical & Ovarian Cancer, Contraception

### 13. Pediatrics (#pediatrics)
1. Neonatology (NRP, Low Birth Weight, Neonatal Jaundice, Sepsis, RDS)
2. Growth, Development Milestones, PEM & Immunization Schedule
3. Congenital Heart Diseases, Pediatric Respiratory/Renal/CNS Infections

### 14. Orthopaedics, Dermatology, Psychiatry, Radiology & Anaesthesia
- **#orthopaedics:** Upper/Lower Limb Fractures, Named Fractures, Nerve Injuries, Bone Tumors, Spine/TB Spine
- **#dermatology:** Papulosquamous, Vesiculobullous, Fungal/Bacterial/Viral Skin Infections, Leprosy, STIs
- **#psychiatry:** Schizophrenia, Mood Disorders, Anxiety/OCD, Substance Abuse, Psychopharmacology
- **#radiology & #anaesthesia:** X-ray/CT/MRI/USG Signs, Airway Management, IV/Inhalational Anaesthetics, Spinal/Epidural Block`,
    'medical, mbbs, syllabus, anatomy, physiology, biochemistry, pathology, pharmacology, microbiology, fmt, forensic, psm, community-medicine, medicine, surgery, obg, pediatrics, orthopaedics, ophthalmology, ent, dermatology, psychiatry, radiology, anaesthesia, pre-clinical, para-clinical, clinical',
    1
  ],

  [
    'NEET UG',
    'PW NEET Wallah Team',
    '🧬 NEET UG Complete Chapter-Wise Syllabus (Physics, Chemistry & Biology)',
    `# 🧬 NEET UG Complete Chapter-Wise Syllabus (NCERT Class 11 & 12)

## 1. Physics (#physics #neet)
### Class 11 Physics
1. Units and Measurements
2. Motion in a Straight Line
3. Motion in a Plane
4. Laws of Motion
5. Work, Energy and Power
6. System of Particles and Rotational Motion
7. Gravitation
8. Mechanical Properties of Solids
9. Mechanical Properties of Fluids
10. Thermal Properties of Matter
11. Thermodynamics
12. Kinetic Theory
13. Oscillations
14. Waves

### Class 12 Physics
15. Electric Charges and Fields
16. Electrostatic Potential and Capacitance
17. Current Electricity
18. Moving Charges and Magnetism
19. Magnetism and Matter
20. Electromagnetic Induction
21. Alternating Current
22. Electromagnetic Waves
23. Ray Optics and Optical Instruments
24. Wave Optics
25. Dual Nature of Radiation and Matter
26. Atoms
27. Nuclei
28. Semiconductor Electronics (Materials, Devices and Simple Circuits)

---

## 2. Chemistry (#chemistry #neet)
### Physical Chemistry
1. Some Basic Concepts of Chemistry (Mole Concept)
2. Structure of Atom
3. Thermodynamics
4. Equilibrium (Chemical & Ionic)
5. Redox Reactions
6. Solutions
7. Electrochemistry
8. Chemical Kinetics

### Inorganic Chemistry
9. Classification of Elements and Periodicity in Properties
10. Chemical Bonding and Molecular Structure
11. The p-Block Elements (Group 13 to 18)
12. The d- and f-Block Elements
13. Coordination Compounds

### Organic Chemistry
14. Organic Chemistry: Some Basic Principles & Techniques (IUPAC, Isomerism, GOC)
15. Hydrocarbons (Alkanes, Alkenes, Alkynes, Aromatic)
16. Haloalkanes and Haloarenes
17. Alcohols, Phenols and Ethers
18. Aldehydes, Ketones and Carboxylic Acids
19. Amines
20. Biomolecules
21. Principles Related to Practical Chemistry

---

## 3. Biology — Botany & Zoology (#biology #botany #zoology #genetics #ncert)
### Class 11 Biology
1. The Living World
2. Biological Classification
3. Plant Kingdom
4. Animal Kingdom
5. Morphology of Flowering Plants
6. Anatomy of Flowering Plants
7. Structural Organisation in Animals (Frog & Tissues)
8. Cell: The Unit of Life
9. Biomolecules
10. Cell Cycle and Cell Division
11. Photosynthesis in Higher Plants
12. Respiration in Plants
13. Plant Growth and Development
14. Breathing and Exchange of Gases
15. Body Fluids and Circulation
16. Excretory Products and their Elimination
17. Locomotion and Movement
18. Neural Control and Coordination
19. Chemical Coordination and Integration

### Class 12 Biology
20. Sexual Reproduction in Flowering Plants
21. Human Reproduction
22. Reproductive Health
23. Principles of Inheritance and Variation (#genetics)
24. Molecular Basis of Inheritance (#genetics)
25. Evolution
26. Human Health and Disease
27. Microbes in Human Welfare
28. Biotechnology: Principles and Processes
29. Biotechnology and its Applications
30. Organisms and Populations
31. Ecosystem
32. Biodiversity and Conservation`,
    'neet, syllabus, ncert, physics, chemistry, biology, botany, zoology, genetics, roadmap, alakh-pandey, marathon',
    1
  ],

  [
    'JEE (Mains & Adv)',
    'Mohit Tyagi (Competishun)',
    '⚙️ JEE (Mains & Advanced) Complete Chapter-Wise PCM Syllabus',
    `# ⚙️ JEE Main & Advanced Complete Chapter-Wise Syllabus

## 1. Mathematics (#maths #calculus #algebra #jee #iit)
### Algebra (#algebra)
1. Sets, Relations and Functions
2. Complex Numbers and Quadratic Equations
3. Matrices and Determinants
4. Permutations and Combinations
5. Binomial Theorem and its Simple Applications
6. Sequence and Series (AP, GP, AGP)
7. Logarithms & Mathematical Induction (Adv)

### Calculus (#calculus)
8. Limits, Continuity and Differentiability
9. Differentiation & Applications of Derivatives (Maxima/Minima, Tangents, Monotonicity)
10. Indefinite Integration
11. Definite Integration & Area Under Curves
12. Differential Equations

### Coordinate Geometry, Vectors & Trigonometry
13. Trigonometric Ratios, Identities & Equations (Inverse Trigonometry)
14. Straight Lines and Pair of Straight Lines
15. Circle
16. Conic Sections (Parabola, Ellipse, Hyperbola)
17. Vectors & 3D Geometry
18. Statistics and Probability

---

## 2. Physics (#physics #jee #mains #advanced)
1. Units, Dimensions & Error Analysis (Experimental Skills)
2. Kinematics (1D & 2D Projectile, Relative Motion)
3. Laws of Motion & Friction
4. Work, Energy, Power & Circular Motion
5. Centre of Mass, Momentum & Collisions
6. Rotational Dynamics (Moment of Inertia, Torque, Angular Momentum, Rolling)
7. Gravitation
8. Properties of Solids & Fluids (Elasticity, Surface Tension, Viscosity, Bernoulli)
9. Thermal Physics, Calorimetry, KTG & Thermodynamics
10. Simple Harmonic Motion (SHM) & Waves (Sound, Doppler)
11. Electrostatics & Capacitors
12. Current Electricity & Circuits
13. Magnetic Effects of Current & Magnetism
14. Electromagnetic Induction (EMI) & Alternating Current (AC)
15. Electromagnetic Waves
16. Ray Optics & Wave Optics (Interference, Diffraction, Polarization)
17. Modern Physics (Photoelectric Effect, Atomic Models, X-rays, Nuclear Physics)
18. Semiconductors & Electronic Devices

---

## 3. Chemistry (#chemistry #jee #pcm)
### Physical Chemistry
1. Mole Concept & Stoichiometry
2. Atomic Structure
3. Chemical Bonding & Molecular Orbital Theory
4. Chemical Thermodynamics & Thermochemistry
5. Chemical & Ionic Equilibrium
6. Solutions & Colligative Properties
7. Electrochemistry
8. Chemical Kinetics & Surface Chemistry (Adv)

### Inorganic Chemistry
9. Periodic Classification & Properties
10. s-Block, p-Block (Groups 13–18), Hydrogen (Adv)
11. d- and f-Block Elements
12. Coordination Compounds
13. Metallurgy & Qualitative Salt Analysis

### Organic Chemistry
14. IUPAC, Structural/Stereo Isomerism & GOC
15. Hydrocarbons (Alkanes, Alkenes, Alkynes, Benzene)
16. Haloalkanes & Haloarenes
17. Alcohols, Phenols & Ethers
18. Aldehydes, Ketones & Carboxylic Acids
19. Amines & Diazonium Salts
20. Biomolecules, Polymers (Adv) & Practical Organic Chemistry`,
    'jee, iit, mains, advanced, pcm, syllabus, physics, chemistry, maths, calculus, algebra, ashish-arora, competishun, vora-classes, manzil',
    1
  ],

  [
    'Board Classes (9–12)',
    'Shobhit Nirwan',
    '🏫 Boards (Class 9 & 10) Complete Chapter-Wise Syllabus',
    `# 🏫 Class 9 & Class 10 Board Complete Chapter-Wise Syllabus (CBSE / State Boards)

## Class 9 Syllabus (#class-9 #boards #ncert #cbse)
### Class 9 Mathematics (#maths)
1. Number Systems | 2. Polynomials | 3. Coordinate Geometry | 4. Linear Equations in Two Variables | 5. Euclid's Geometry | 6. Lines and Angles | 7. Triangles | 8. Quadrilaterals | 9. Circles | 10. Heron's Formula | 11. Surface Areas and Volumes | 12. Statistics

### Class 9 Science (#science)
1. Matter in Our Surroundings | 2. Is Matter Around Us Pure? | 3. Atoms and Molecules | 4. Structure of the Atom | 5. The Fundamental Unit of Life | 6. Tissues | 7. Motion | 8. Force and Laws of Motion | 9. Gravitation | 10. Work and Energy | 11. Sound | 12. Improvement in Food Resources

### Class 9 Social Science (#sst)
- **History:** French Revolution, Socialism in Europe & Russian Revolution, Nazism & Rise of Hitler, Forest Society, Pastoralists
- **Geography:** India Size & Location, Physical Features, Drainage, Climate, Natural Vegetation, Population
- **Civics:** What is Democracy?, Constitutional Design, Electoral Politics, Working of Institutions, Democratic Rights
- **Economics:** Village Palampur, People as Resource, Poverty as a Challenge, Food Security

---

## Class 10 Board Syllabus (#class-10 #boards #cbse #ncert)
### Class 10 Mathematics (#maths)
1. Real Numbers | 2. Polynomials | 3. Pair of Linear Equations in Two Variables | 4. Quadratic Equations | 5. Arithmetic Progressions | 6. Triangles | 7. Coordinate Geometry | 8. Introduction to Trigonometry | 9. Applications of Trigonometry (Heights & Distances) | 10. Circles | 11. Areas Related to Circles | 12. Surface Areas and Volumes | 13. Statistics | 14. Probability

### Class 10 Science (#science)
1. Chemical Reactions and Equations | 2. Acids, Bases and Salts | 3. Metals and Non-metals | 4. Carbon and its Compounds | 5. Life Processes | 6. Control and Coordination | 7. How do Organisms Reproduce? | 8. Heredity | 9. Light – Reflection and Refraction | 10. The Human Eye and the Colourful World | 11. Electricity | 12. Magnetic Effects of Electric Current | 13. Our Environment

### Class 10 Social Science (#sst #history #polity #geography)
- **History:** Rise of Nationalism in Europe, Nationalism in India, Making of a Global World, Age of Industrialisation, Print Culture
- **Geography:** Resources & Development, Forest & Wildlife, Water Resources, Agriculture, Minerals & Energy, Manufacturing Industries, Lifelines of National Economy
- **Civics (Pol Science):** Power Sharing, Federalism, Gender Religion & Caste, Political Parties, Outcomes of Democracy
- **Economics:** Development, Sectors of the Indian Economy, Money & Credit, Globalisation & Indian Economy

### Class 9–10 English & Hindi (#english #hindi #grammar)
- **English:** Reading Comprehension, Tenses, Modals, Subject-Verb Concord, Reported Speech, Determiners, Formal Letter & Analytical Paragraph, First Flight & Footprints Without Feet
- **Hindi:** अपठित गद्यांश/पद्यांश, रचना के आधार पर वाक्य भेद, वाच्य, पद परिचय, अलंकार, क्षितिज व कृतिका (स्पर्श/संचयन)`,
    'boards, class-9, class-10, cbse, ncert, syllabus, maths, science, sst, english, hindi, grammar, strategy, gujarati, marathi',
    1
  ],

  [
    'Board Classes (9–12)',
    'Roshni Mukherjee (LearnoHub)',
    '🏫 Boards (Class 11 & 12) Complete Chapter-Wise Syllabus',
    `# 🏫 Class 11 & Class 12 Board Complete Chapter-Wise Syllabus

## Class 11 Core Chapters (#class-11 #boards)
- **Physics:** Units & Measurements, Motion in 1D/2D, Laws of Motion, Work-Energy-Power, Rotational Motion, Gravitation, Properties of Solids & Fluids, Thermal Properties, Thermodynamics, KTG, Oscillations & Waves
- **Chemistry:** Basic Concepts, Structure of Atom, Periodicity, Chemical Bonding, Thermodynamics, Equilibrium, Redox, Organic Basic Principles, Hydrocarbons
- **Mathematics:** Sets, Relations & Functions, Trigonometric Functions, Complex Numbers, Linear Inequalities, Permutations & Combinations, Binomial Theorem, Sequences & Series, Straight Lines, Conic Sections, 3D Intro, Limits & Derivatives, Statistics, Probability
- **Biology:** Living World, Biological Classification, Plant & Animal Kingdom, Morphology & Anatomy of Plants, Cell, Biomolecules, Cell Cycle, Plant Physiology (Photosynthesis, Respiration, PGR), Human Physiology (Breathing, Circulation, Excretion, Locomotion, Neural, Chemical Coordination)

---

## Class 12 Board Chapters (#class-12 #boards #cbse #ncert)
### Class 12 Physics (#physics)
1. Electric Charges and Fields | 2. Electrostatic Potential & Capacitance | 3. Current Electricity | 4. Moving Charges & Magnetism | 5. Magnetism & Matter | 6. Electromagnetic Induction | 7. Alternating Current | 8. Electromagnetic Waves | 9. Ray Optics & Optical Instruments | 10. Wave Optics | 11. Dual Nature of Radiation & Matter | 12. Atoms | 13. Nuclei | 14. Semiconductor Electronics

### Class 12 Chemistry (#chemistry)
1. Solutions | 2. Electrochemistry | 3. Chemical Kinetics | 4. The d- and f-Block Elements | 5. Coordination Compounds | 6. Haloalkanes & Haloarenes | 7. Alcohols, Phenols & Ethers | 8. Aldehydes, Ketones & Carboxylic Acids | 9. Amines | 10. Biomolecules

### Class 12 Mathematics (#maths #calculus)
1. Relations & Functions | 2. Inverse Trigonometric Functions | 3. Matrices | 4. Determinants | 5. Continuity & Differentiability | 6. Application of Derivatives | 7. Integrals | 8. Application of Integrals | 9. Differential Equations | 10. Vector Algebra | 11. Three Dimensional Geometry | 12. Linear Programming | 13. Probability

### Class 12 Biology (#biology #tamil)
1. Sexual Reproduction in Flowering Plants | 2. Human Reproduction | 3. Reproductive Health | 4. Principles of Inheritance & Variation | 5. Molecular Basis of Inheritance | 6. Evolution | 7. Human Health & Disease | 8. Microbes in Human Welfare | 9. Biotechnology: Principles & Processes | 10. Biotechnology & its Applications | 11. Organisms & Populations | 12. Ecosystem | 13. Biodiversity & Conservation

### Class 11–12 English Core (#english)
- Reading Unseen Passages, Notice/Invitation/Letter/Article/Report Writing, Flamingo & Vistas / Hornbill & Snapshots`,
    'boards, class-11, class-12, cbse, ncert, syllabus, physics, chemistry, biology, maths, calculus, english, malayalam, tamil',
    1
  ],

  [
    'Arts & Humanities',
    'Digraj Singh Rajput',
    '🎨 Arts & Humanities Complete Chapter-Wise Syllabus (11–12, BA & CUET)',
    `# 🎨 Arts & Humanities Complete Chapter-Wise Syllabus

## 1. History (#history #arts #humanities)
### Class 11 — Themes in World History
1. Writing and City Life (Mesopotamia) | 2. An Empire Across Three Continents (Roman Empire) | 3. Nomadic Empires | 4. The Three Orders | 5. Changing Cultural Traditions | 6. Displacing Indigenous Peoples | 7. Paths to Modernisation

### Class 12 — Themes in Indian History
- **Part I (Ancient):** Bricks, Beads and Bones (Harappan), Kings, Farmers and Towns, Kinship, Caste and Class, Thinkers, Beliefs and Buildings
- **Part II (Medieval):** Through the Eyes of Travellers, Bhakti-Sufi Traditions, An Imperial Capital: Vijayanagara, Peasants, Zamindars and the State
- **Part III (Modern):** Colonialism and the Countryside, Rebels and the Raj (1857), Mahatma Gandhi and the Nationalist Movement, Framing the Constitution

## 2. Political Science (#pol-science #polity)
### Class 11 — Indian Constitution at Work & Political Theory
1. Constitution: Why & How?, Rights in the Indian Constitution, Election & Representation, Executive, Legislature, Judiciary, Federalism, Local Governments
2. Political Theory: Freedom, Equality, Social Justice, Rights, Citizenship, Nationalism, Secularism

### Class 12 — Contemporary World & Indian Politics
- **World Politics:** End of Bipolarity, Contemporary Centres of Power, Contemporary South Asia, International Organisations, Security, Environment, Globalisation
- **Politics in India Since Independence:** Challenges of Nation Building, Planned Development, India's External Relations, Crisis of Democratic Order, Regional Aspirations, Recent Developments

## 3. Geography (#geography)
- **Class 11:** Geography as a Discipline, Origin & Evolution of Earth, Interior of Earth, Landforms, Atmosphere & Climate, Oceans, Biodiversity, India Physical Environment (Physiography, Drainage, Climate, Natural Vegetation, Hazards)
- **Class 12:** Human Geography Nature & Scope, World Population, Human Development, Primary/Secondary/Tertiary/Quaternary Activities, Transport & Trade, India: People & Economy (Population, Land/Water/Mineral Resources, Planning, International Trade)

## 4. Economics, Sociology & Psychology (#sociology #psychology #cuet #ba)
- **Economics:** Microeconomics, Statistics, Macroeconomics (National Income, Money & Banking, Income Determination, Govt Budget, BoP), Indian Economic Development (1947–Present)
- **Sociology:** Indian Society (Demographic Structure, Social Institutions, Caste, Market, Inequality, Social Movements & Cultural Change)
- **Psychology:** Variations in Psychological Attributes, Self & Personality, Meeting Life Challenges, Psychological Disorders, Therapeutic Approaches, Attitude & Social Cognition`,
    'arts, humanities, history, pol-science, polity, geography, sociology, psychology, cuet, ba, sst, ncert, hindi-medium, syllabus',
    1
  ],

  [
    'Class 1 to 8',
    'LearnoHub Class 6–8',
    '🎒 Class 1 to 8 Complete Chapter-Wise Syllabus (Primary & Middle School)',
    `# 🎒 Class 1 to 8 Complete School Syllabus (NCERT)

## Classes 1 to 5 — Primary Foundation (#class-1-to-5 #primary #foundation #basic-maths)
- **Class 1–2:** Counting (1–1000), Place Value, Addition & Subtraction, Basic Shapes, Time & Money, Phonics, Alphabet, Simple Sentences, My Family & Surroundings (EVS)
- **Class 3–5 Maths:** Large Numbers, Multiplication & Division, Factors & Multiples, Fractions & Decimals, Perimeter & Area, Measurements (Length/Weight/Capacity), Pictographs, Patterns
- **Class 3–5 English & Hindi (#english-grammar):** Nouns, Pronouns, Verbs, Adjectives, Tenses, Singular-Plural, Antonyms/Synonyms, Reading Stories & Paragraph Writing, हिंदी वर्णमाला, मात्राएँ, संज्ञा-सर्वनाम, विलोम-पर्यायवाची
- **Class 3–5 EVS/Science:** Plants & Animals, Human Body & Health, Food & Nutrition, Water & Air, States of India, Solar System

---

## Class 6 Syllabus (#class-6 #school #ncert)
- **Maths:** Knowing Our Numbers, Whole Numbers, Playing with Numbers, Basic Geometrical Ideas, Understanding Elementary Shapes, Integers, Fractions, Decimals, Data Handling, Mensuration, Algebra, Ratio & Proportion
- **Science:** Components of Food, Sorting Materials, Separation of Substances, Getting to Know Plants, Body Movements, Living Organisms, Motion & Measurement, Light Shadows & Reflections, Electricity & Circuits, Fun with Magnets, Air Around Us
- **SST:** What Where How & When, Early Humans, Harappa, Ashoka, Solar System, Motions of Earth, Maps, Panchayati Raj, Rural & Urban Livelihoods

## Class 7 Syllabus (#class-7 #school #ncert)
- **Maths:** Integers, Fractions & Decimals, Data Handling, Simple Equations, Lines & Angles, Triangle & its Properties, Comparing Quantities, Rational Numbers, Perimeter & Area, Algebraic Expressions, Exponents & Powers, Symmetry, Visualising Solid Shapes
- **Science:** Nutrition in Plants & Animals, Heat, Acids Bases & Salts, Physical & Chemical Changes, Respiration, Transportation in Animals & Plants, Reproduction in Plants, Motion & Time, Electric Current & Effects, Light, Forests, Wastewater Story
- **SST:** Delhi Sultans, Mughals, Bhakti & Regional Cultures, Environment, Inside Our Earth, Air, Water, Equality in Democracy, State Government, Role of Media

## Class 8 Syllabus (#class-8 #class-1-to-8 #science)
- **Maths:** Rational Numbers, Linear Equations in One Variable, Understanding Quadrilaterals, Data Handling, Squares & Square Roots, Cubes & Cube Roots, Comparing Quantities, Algebraic Expressions & Identities, Mensuration, Exponents & Powers, Direct & Inverse Proportions, Factorisation, Introduction to Graphs
- **Science:** Crop Production, Microorganisms, Coal & Petroleum, Combustion & Flame, Conservation of Plants & Animals, Reproduction in Animals, Reaching the Age of Adolescence, Force & Pressure, Friction, Sound, Chemical Effects of Electric Current, Some Natural Phenomena, Light
- **SST:** How When & Where, Trade to Territory, 1857 Revolt, Civilising the Native, Women Caste & Reform, National Movement, Resources, Agriculture, Industries, Indian Constitution, Secularism, Parliament & Judiciary`,
    'class-1-to-8, class-1-to-5, class-6, class-7, class-8, primary, foundation, basic-maths, english-grammar, science, maths, school, ncert, hindi-medium, syllabus',
    1
  ],

  [
    'SSC Exams',
    'Gagan Pratap Sir',
    '🏛️ SSC (CGL / CHSL / MTS / GD / CPO) Complete Chapter-Wise Syllabus',
    `# 🏛️ SSC Complete Chapter-Wise Syllabus (Tier-1 & Tier-2)

## 1. Quantitative Aptitude / Maths (#ssc #cgl #chsl #maths #gagan-pratap #aditya-ranjan)
### Arithmetic
1. Number System, Divisibility, Remainder Theorem, Unit Digit & HCF/LCM
2. Simplification, Surds & Indices
3. Percentage, Profit, Loss & Discount
4. Simple Interest (SI) & Compound Interest (CI)
5. Ratio, Proportion, Partnership & Mixtures/Alligation
6. Average & Ages
7. Time & Work, Pipes & Cisterns
8. Time, Speed & Distance, Boats & Streams, Trains & Races
9. Data Interpretation (Bar, Pie, Line, Table Graphs)

### Advance Mathematics
10. Algebra & Algebraic Identities
11. Linear & Quadratic Equations
12. Geometry (Lines, Angles, Triangles, Similarity, Congruence, Circles, Quadrilaterals)
13. Mensuration 2D & 3D (Prism, Pyramid, Cylinder, Cone, Sphere, Frustum)
14. Trigonometry, Identities & Heights-Distances
15. Coordinate Geometry, Statistics & Probability (Tier-2)

---

## 2. English Comprehension (#english #vocab #grammar #neetu-singh #rani-mam)
1. **Grammar:** Parts of Speech, Tenses, Subject-Verb Agreement, Conditionals, Articles, Prepositions, Active & Passive Voice, Direct & Indirect Narration, Question Tags
2. **Vocabulary:** Synonyms, Antonyms, One-Word Substitution, Idioms & Phrases, Spelling Correction
3. **Comprehension:** Cloze Test, Para Jumbles (PQRS), Reading Comprehension, Sentence Improvement & Error Spotting

---

## 3. General Intelligence & Reasoning (#reasoning)
1. Analogy & Classification (Number, Letter, Word)
2. Number & Alphabetical Series, Missing Numbers
3. Coding-Decoding, Blood Relations, Direction Sense
4. Syllogism, Venn Diagrams, Statement & Conclusions
5. Order & Ranking, Seating Arrangement, Calendar & Clock
6. Dice, Cube & Cuboid, Mirror/Water Image, Paper Folding & Counting Figures

---

## 4. General Awareness / GK & GS (#gk #gs #polity #history #parmar-ssc)
- **History:** Indus Valley, Vedic, Buddhism/Jainism, Mauryas, Guptas, Delhi Sultanate, Mughals, Advent of Europeans, 1857, Gandhian Era (1915–1947)
- **Polity:** Making of Constitution, Preamble, Fundamental Rights, DPSP, President, Parliament, Supreme Court, Constitutional Bodies, Amendments
- **Geography:** Solar System, Latitudes/Longitudes, Himalayas & Rivers, Monsoon, Soils, Crops, National Parks, Dams & Minerals
- **Economics:** Five-Year Plans, RBI & Monetary Policy, Fiscal Budget, Inflation, Poverty & Unemployment
- **General Science:** Physics (Units, Optics, Electricity), Chemistry (Acids/Bases, Metals, Alloys, Periodic Table), Biology (Vitamins, Diseases, Cell, Human Systems)
- **Static GK & Computer:** Classical Dances, Festivals, Books, Awards, Sports, International Orgs, MS Word/Excel, Shortcuts & Networking (Tier-2)`,
    'ssc, cgl, chsl, mts, gd, govt-exams, syllabus, maths, english, vocab, grammar, reasoning, gk, gs, polity, history, gagan-pratap, aditya-ranjan, parmar-ssc, neetu-singh, rani-mam',
    1
  ],

  [
    'UP Police (UPPP)',
    'Ankit Bhati Sir & Naveen Sir (RWA)',
    '👮 UP Police (UPPP Constable & UPSI) Complete Chapter-Wise Syllabus',
    `# 👮 UP Police (UPPP Constable, SI & UPSSSC) Complete Chapter-Wise Syllabus

## 1. सामान्य हिंदी — General Hindi (#hindi #up-police #uppp #upsi)
1. हिंदी और अन्य भारतीय भाषाएँ, हिंदी वर्णमाला (स्वर, व्यंजन, उच्चारण स्थान)
2. तद्भव-तत्सम, पर्यायवाची, विलोम, अनेकार्थक, वाक्यांश के लिए एक शब्द
3. समरूपी भिन्नार्थक शब्द, अशुद्ध वाक्यों को शुद्ध करना
4. लिंग, वचन, कारक, सर्वनाम, विशेषण, क्रिया, काल, वाच्य, अव्यय
5. उपसर्ग, प्रत्यय, संधि (स्वर, व्यंजन, विसर्ग), समास
6. विराम चिह्न, मुहावरे एवं लोकोक्तियाँ
7. रस, छंद, अलंकार (अनुप्रास, यमक, श्लेष, उपमा, रूपक, उत्प्रेक्षा, अतिशयोक्ति)
8. अपठित बोध एवं प्रसिद्ध कवि, लेखक व उनकी प्रसिद्ध रचनाएँ (साहित्य अकादमी/ज्ञानपीठ पुरस्कार)

---

## 2. सामान्य ज्ञान, UP GK व मूलविधि (#up-gk #moolvidhi #gs #polity)
1. **UP Special GK:** उत्तर प्रदेश की शिक्षा, संस्कृति, कृषि, उद्योग, व्यापार, नदियाँ, बांध, वन्यजीव विहार, जनगणना, जिले व मंडल, प्रमुख मेले व त्यौहार, पुलिस व प्रशासनिक व्यवस्था
2. **मूलविधि व संविधान (UPSI Special):** भारतीय न्याय संहिता (BNS) / IPC, भारतीय नागरिक सुरक्षा संहिता (BNSS) / CrPC, महिला/बच्चों/SC-ST से संबंधित कानून, यातायात नियम, पर्यावरण संरक्षण, मानवाधिकार, RTI, साइबर क्राइम
3. **सामान्य ज्ञान:** भारतीय इतिहास, भारतीय संविधान, भूगोल, भारतीय अर्थव्यवस्था, सामान्य विज्ञान, भारत व पड़ोसी देश, राष्ट्रीय/अंतर्राष्ट्रीय पुरस्कार, पुस्तकें, करेंट अफेयर्स

---

## 3. संख्यात्मक एवं मानसिक योग्यता — Maths (#maths)
1. Number System, Simplification, Decimals & Fractions, HCF & LCM
2. Ratio & Proportion, Percentage, Profit & Loss, Discount
3. Simple & Compound Interest, Partnership, Average
4. Time & Work, Time & Distance, Use of Tables & Graphs, Mensuration

---

## 4. मानसिक अभिरुचि, बुद्धिलब्धि एवं तार्किक क्षमता — Reasoning (#reasoning)
1. **Mental Aptitude (UP Police Special):** जनहित, कानून एवं शांति व्यवस्था, साम्प्रदायिक सद्भाव, अपराध नियंत्रण, विधि का शासन, पुलिस प्रणाली, व्यावसायिक सूचना, मानसिक दृढ़ता
2. **IQ & Reasoning:** समरूपता, भिन्नता, खाली स्थान भरना, श्रृंखला, कोडिंग-डिकोडिंग, रक्त संबंध, दिशा ज्ञान, वेन आरेख, न्याय निगमन (Syllogism), दर्पण/जल प्रतिबिंब, पासा, कैलेंडर एवं घड़ी`,
    'up-police, uppp, upsi, upsssc, syllabus, hindi, up-gk, moolvidhi, maths, reasoning, gs, polity, rwa, ankit-bhati, exampur, md-classes',
    1
  ],

  [
    'Railway NTPC',
    'Khan Sir (Khan GS Research Centre)',
    '🚆 Railway (RRB NTPC, Group D & ALP) Complete Chapter-Wise Syllabus',
    `# 🚆 Railway (RRB NTPC, Group D, ALP & Technician) Complete Chapter-Wise Syllabus

## 1. Mathematics (#railway #ntpc #group-d #alp #maths #sahil-sir #maths-masti)
1. Number System, BODMAS, Decimals, Fractions, LCM & HCF
2. Ratio & Proportion, Percentages, Mensuration
3. Time & Work, Time & Distance, Simple & Compound Interest
4. Profit & Loss, Elementary Algebra, Geometry & Trigonometry
5. Elementary Statistics, Square Root, Age Calculations, Calendar & Clock, Pipes & Cistern

---

## 2. General Intelligence & Reasoning (#reasoning)
1. Analogies, Alphabetical and Number Series, Coding & Decoding
2. Mathematical Operations, Relationships, Syllogism, Jumbling
3. Venn Diagram, Data Interpretation & Sufficiency
4. Conclusions & Decision Making, Similarities & Differences
5. Analytical Reasoning, Classification, Directions, Statement – Arguments & Assumptions

---

## 3. General Science — Physics, Chemistry & Biology (#science #physics #chemistry #biology #sk-jha)
- **Physics (NCERT Class 9–10):** Units & Measurement, Motion, Force & Laws of Motion, Work-Energy-Power, Gravitation, Sound, Light (Reflection, Refraction, Human Eye), Electricity & Circuits, Magnetism, Heat & Temperature
- **Chemistry (NCERT Class 9–10):** Matter & Atoms, Periodic Classification, Chemical Reactions, Acids Bases & Salts, Metals & Non-metals, Carbon Compounds, Fuels, Alloys & Polymers
- **Biology (NCERT Class 9–10):** Cell & Tissues, Classification of Organisms, Nutrition, Respiration, Circulation, Excretion, Nervous System, Reproduction, Vitamins, Human Diseases & Ecology
- **ALP / Tech Part B (Basic Science & Engineering):** Engineering Drawing, Projections, Views, Units, Mass Weight Density, Work Power Energy, Speed & Velocity, Heat & Temperature, Basic Electricity, Levers & Simple Machines, Occupational Safety

---

## 4. General Awareness & Current Affairs (#gk #gs #khan-sir)
1. Current Events of National and International Importance, Sports & Personalities
2. Indian History & Freedom Struggle, Art & Culture of India
3. Indian Polity & Governance (Constitution, Parliament, Panchayati Raj)
4. Indian & World Geography (Rivers, Mountains, Soils, Transport Systems of India)
5. Indian Economy, General Scientific & Technological Developments, Space (ISRO) & Defence, UN & Important World Organisations, Flagship Government Schemes`,
    'railway, ntpc, group-d, alp, syllabus, science, physics, chemistry, biology, maths, reasoning, gk, gs, khan-sir, sahil-sir, sk-jha, maths-masti',
    1
  ],

  [
    'Computer Science',
    'Ravi Singh',
    '💻 Computer Science & Programming Complete Chapter-Wise Syllabus',
    `# 💻 Computer Science Complete Chapter-Wise Syllabus (#guide #study-tips)

## 1. Programming Fundamentals (C / C++ / Python / Java)
1. Variables, Data Types, Operators & Control Flow (Loops, Conditionals)
2. Functions, Recursion & Scope
3. Arrays, Strings, Pointers & Memory Management
4. Object-Oriented Programming (Classes, Inheritance, Polymorphism, Encapsulation, Abstraction)

## 2. Data Structures & Algorithms (DSA)
1. Time & Space Complexity (Big-O Notation)
2. Linked Lists (Singly, Doubly, Circular), Stacks & Queues
3. Trees (Binary Trees, BST, AVL, Heaps, Trie) & Graphs (BFS, DFS, Dijkstra, MST)
4. Searching, Sorting, Greedy Algorithms, Backtracking & Dynamic Programming

## 3. Core CS Subjects
- **DBMS:** ER Model, Relational Algebra, SQL Queries, Normalization (1NF–BCNF), Transactions, ACID, Indexing (B+ Trees)
- **Operating Systems:** Processes & Threads, CPU Scheduling, Deadlocks, Synchronization, Paging & Virtual Memory
- **Computer Networks:** OSI & TCP/IP Models, IPv4/Subnetting, HTTP/DNS/TCP/UDP, Routing & Network Security`,
    'computer-science, guide, study-tips, syllabus, formulas, exam, lectures, practice',
    0
  ]
];

module.exports = { SYLLABUS_SEEDS };
