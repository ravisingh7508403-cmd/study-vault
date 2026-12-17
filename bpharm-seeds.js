// Complete PCI B.Pharm (1st to 4th Year / Semesters 1 to 8)
// Includes verified Indian teachers, 1-2 hour classes, chapter-wise & subject-wise marathons, and full syllabus.

const BPHARM_SUBJECT = ['B.Pharm (All 4 Years)', '#0ea5e9', '💊'];

// Format: [name, subject, section, qualification, language, bio, avatar, contact_url]
const BPHARM_TEACHERS = [
  ['Carewell Pharma', 'All B.Pharm Subjects (Sem 1–8) & Marathons', 'bpharm', 'Top Indian B.Pharm Educator • YouTube', 'Hindi', 'Complete unit-wise 1–2 hour lectures, one-shot marathons, and free notes for PCI B.Pharm 1st to 4th Year.', '💊', 'https://www.youtube.com/@carewellpharma'],
  ['Solution Pharmacy (Dr. Puspendra)', 'Pharmacology, Toxicology, QA & GPAT', 'bpharm', 'Ph.D Pharmacy • Solution Pharmacy', 'Hindi', 'Deep conceptual Pharmacology, Industrial Pharmacy, QA, and GPAT classes with clear animations.', '🩺', 'https://www.youtube.com/@SolutionPharmacy'],
  ['KCL Tutorials (Anurag Jaiswal)', 'Pharmaceutics, Med Chem, POC & Jurisprudence', 'bpharm', 'M.Pharm • KCL Pharmacy Tutorials', 'Hindi', 'Chapter-wise PCI syllabus lectures across Pharmaceutics, Medicinal Chemistry, and Organic Chemistry.', '⚗️', 'https://www.youtube.com/@KclTutorials'],
  ['Depth of Biology', 'HAP, Biochemistry, Pathophysiology & Biotech', 'bpharm', 'Indian Pharmacy Educator • YouTube', 'Hindi', 'Detailed Human Anatomy & Physiology, Biochemistry, Microbiology, and Pharmacology unit-wise classes.', '🧬', 'https://www.youtube.com/@depthofbiology'],
  ['Pharmacy Wala', 'Pharmaceutics, Engineering, Analysis & NDDS', 'bpharm', 'B.Pharm / M.Pharm Educator • YouTube', 'Hindi', 'Easy exam-focused lectures, important questions, and chapter-wise B.Pharm revision marathons.', '📘', 'https://www.youtube.com/@pharmacywala'],
  ['Imperfect Pharmacy', 'Organic Chem, Med Chem, Physical Pharmaceutics', 'bpharm', 'Indian Pharmacy Mentor • YouTube', 'Hindi', 'Unit-wise B.Pharm long classes, reaction mechanisms, and university exam preparation.', '🧪', 'https://www.youtube.com/@ImperfectPharmacy'],
  ['GPAT Discussion Center (GDC)', 'GPAT, NIPER & B.Pharm Complete Revision', 'bpharm', 'GPAT / Pharmacy Faculty • YouTube', 'Hindi', 'Complete subject-wise marathons for Pharmacology, Pharmaceutics, Med Chem, Pharmacognosy & GPAT.', '🏆', 'https://www.youtube.com/@GPATDISCUSSIONCENTER'],
  ['B.Pharmacy Lectures', 'B.Pharm Sem 1–8 Unit-Wise Classes', 'bpharm', 'Pharmacy Faculty • YouTube', 'English', 'Structured PCI B.Pharm subject playlists and 1–2 hour chapter revision lectures.', '🎓', 'https://www.youtube.com/@BPharmacy']
];

// Helper to create both a 1-2 hour unit/chapter class AND a full subject marathon for every PCI subject
const SUBJECT_LIST = [
  // 1st Year - Sem 1
  ['1st Year • Sem 1', 'Human Anatomy & Physiology I (HAP-I)', 'Depth of Biology', 'https://www.youtube.com/@depthofbiology/playlists',
    '1h 45m Class', '5h 30m Marathon',
    'Unit 1: Intro to Human Body & Cell | Unit 2: Integumentary & Skeletal System | Unit 3: Body Fluids & Blood | Unit 4: Peripheral Nervous System | Unit 5: Cardiovascular System (Heart, ECG & BP).',
    'bpharm, sem-1, 1st-year, hap, anatomy, physiology'],
  ['1st Year • Sem 1', 'Pharmaceutical Analysis I', 'Carewell Pharma', 'https://www.youtube.com/@carewellpharma/playlists',
    '1h 30m Class', '4h 45m Marathon',
    'Unit 1: Errors & Primary/Secondary Standards | Unit 2: Acid-Base & Non-Aqueous Titration | Unit 3: Precipitation & Complexometric Titration | Unit 4: Redox Titrations | Unit 5: Conductometry, Potentiometry & Polarography.',
    'bpharm, sem-1, 1st-year, analysis, titration'],
  ['1st Year • Sem 1', 'Pharmaceutics I', 'KCL Tutorials (Anurag Jaiswal)', 'https://www.youtube.com/@KclTutorials/playlists',
    '1h 40m Class', '5h 00m Marathon',
    'Unit 1: History of Pharmacy, Pharmacopoeia & Posology | Unit 2: Powders & Liquid Dosage Forms | Unit 3: Monophasic & Biphasic Liquids (Suspensions, Emulsions) | Unit 4: Suppositories & Incompatibilities | Unit 5: Semisolid Dosage Forms.',
    'bpharm, sem-1, 1st-year, pharmaceutics'],
  ['1st Year • Sem 1', 'Pharmaceutical Inorganic Chemistry', 'Pharmacy Wala', 'https://www.youtube.com/@pharmacywala/playlists',
    '1h 35m Class', '4h 30m Marathon',
    'Unit 1: Impurities & Limit Tests (Cl, SO4, Fe, As, Pb) | Unit 2: Acids, Bases, Buffers & Dental Products | Unit 3: GI Agents (Antacids, Cathartics) | Unit 4: Electrolytes, Expectorants, Emetics & Haematinics | Unit 5: Radiopharmaceuticals.',
    'bpharm, sem-1, 1st-year, inorganic-chemistry'],

  // 1st Year - Sem 2
  ['1st Year • Sem 2', 'Human Anatomy & Physiology II (HAP-II)', 'Depth of Biology', 'https://www.youtube.com/@depthofbiology/playlists',
    '1h 50m Class', '5h 45m Marathon',
    'Unit 1: Nervous System (Brain, Spinal Cord, Cranial Nerves) | Unit 2: Digestive System | Unit 3: Respiratory & Urinary Systems | Unit 4: Endocrine System | Unit 5: Reproductive System & Genetics.',
    'bpharm, sem-2, 1st-year, hap-2, anatomy, physiology'],
  ['1st Year • Sem 2', 'Pharmaceutical Organic Chemistry I (POC-I)', 'Imperfect Pharmacy', 'https://www.youtube.com/@ImperfectPharmacy/playlists',
    '1h 45m Class', '5h 15m Marathon',
    'Unit 1: Classification, Nomenclature & Isomerism | Unit 2: Alkanes, Alkenes & Conjugated Dienes | Unit 3: Alkyl Halides (SN1/SN2/E1/E2) & Alcohols | Unit 4: Carbonyl Compounds (Aldehydes & Ketones) | Unit 5: Carboxylic Acids & Aliphatic Amines.',
    'bpharm, sem-2, 1st-year, poc-1, organic-chemistry'],
  ['1st Year • Sem 2', 'Biochemistry', 'Carewell Pharma', 'https://www.youtube.com/@carewellpharma/playlists',
    '1h 40m Class', '5h 00m Marathon',
    'Unit 1: Biomolecules & Bioenergetics | Unit 2: Carbohydrate Metabolism (Glycolysis, TCA, HMP, Glycogen) | Unit 3: Lipid & Amino Acid Metabolism (Beta-Oxidation, Urea Cycle) | Unit 4: Nucleic Acids & Protein Synthesis | Unit 5: Enzymes & Kinetics.',
    'bpharm, sem-2, 1st-year, biochemistry'],
  ['1st Year • Sem 2', 'Pathophysiology', 'Solution Pharmacy (Dr. Puspendra)', 'https://www.youtube.com/@SolutionPharmacy/playlists',
    '1h 30m Class', '4h 30m Marathon',
    'Unit 1: Cell Injury, Inflammation & Healing | Unit 2: CVS, Respiratory & Renal Disorders (Hypertension, Asthma, ARF/CRF) | Unit 3: Hematological, Endocrine & Nervous System Diseases | Unit 4: GI, Liver & Bone/Joint Disorders | Unit 5: Infectious Diseases & Cancer.',
    'bpharm, sem-2, 1st-year, pathophysiology'],

  // 2nd Year - Sem 3
  ['2nd Year • Sem 3', 'Pharmaceutical Organic Chemistry II (POC-II)', 'Carewell Pharma', 'https://www.youtube.com/@carewellpharma/playlists',
    '1h 45m Class', '5h 15m Marathon',
    'Unit 1: Benzene & Aromaticity | Unit 2: Phenols, Aromatic Amines & Aromatic Acids | Unit 3: Fats & Oils (Acid, Saponification & Iodine Value) | Unit 4: Polynuclear Hydrocarbons (Naphthalene, Anthracene) | Unit 5: Cycloalkanes & Baeyer Strain Theory.',
    'bpharm, sem-3, 2nd-year, poc-2, organic-chemistry'],
  ['2nd Year • Sem 3', 'Physical Pharmaceutics I', 'Imperfect Pharmacy', 'https://www.youtube.com/@ImperfectPharmacy/playlists',
    '1h 40m Class', '4h 50m Marathon',
    'Unit 1: Solubility of Drugs & Distribution Law | Unit 2: States of Matter & Physicochemical Properties | Unit 3: Surface & Interfacial Tension (HLB, Surfactants) | Unit 4: Complexation & Protein Binding | Unit 5: pH, Buffers & Isotonic Solutions.',
    'bpharm, sem-3, 2nd-year, physical-pharmaceutics'],
  ['2nd Year • Sem 3', 'Pharmaceutical Microbiology', 'Depth of Biology', 'https://www.youtube.com/@depthofbiology/playlists',
    '1h 50m Class', '5h 30m Marathon',
    'Unit 1: History, Bacteria Structure, Staining & Microscopy | Unit 2: Sterilization Methods & Evaluation | Unit 3: Fungi, Viruses, Disinfectants & Sterility Testing | Unit 4: Clean Room / Aseptic Area & Microbiological Assays | Unit 5: Spoilage & Cell Culture.',
    'bpharm, sem-3, 2nd-year, microbiology'],
  ['2nd Year • Sem 3', 'Pharmaceutical Engineering', 'Pharmacy Wala', 'https://www.youtube.com/@pharmacywala/playlists',
    '1h 45m Class', '5h 20m Marathon',
    'Unit 1: Flow of Fluids, Size Reduction & Size Separation | Unit 2: Heat Transfer, Evaporation & Distillation | Unit 3: Drying & Mixing | Unit 4: Filtration & Centrifugation | Unit 5: Materials of Construction & Corrosion Prevention.',
    'bpharm, sem-3, 2nd-year, pharmaceutical-engineering'],

  // 2nd Year - Sem 4
  ['2nd Year • Sem 4', 'Pharmaceutical Organic Chemistry III (POC-III)', 'Carewell Pharma', 'https://www.youtube.com/@carewellpharma/playlists',
    '1h 35m Class', '4h 40m Marathon',
    'Unit 1: Stereo Isomerism (Optical Activity, Enantiomers, Diastereomers) | Unit 2: Geometrical Isomerism & Conformations | Unit 3: Heterocyclic Compounds I (Pyrrole, Furan, Thiophene) | Unit 4: Heterocyclic Compounds II (Pyrazole, Imidazole, Pyridine, Quinoline) | Unit 5: Named Reactions.',
    'bpharm, sem-4, 2nd-year, poc-3, stereochemistry'],
  ['2nd Year • Sem 4', 'Medicinal Chemistry I', 'KCL Tutorials (Anurag Jaiswal)', 'https://www.youtube.com/@KclTutorials/playlists',
    '1h 55m Class', '6h 00m Marathon',
    'Unit 1: Physicochemical Properties & Drug Metabolism | Unit 2: Adrenergic & Anti-Adrenergic Drugs (SAR & Synthesis) | Unit 3: Cholinergic & Anticholinergic Agents | Unit 4: CNS Depressants (Sedatives, Antipsychotics, Anticonvulsants) | Unit 5: General Anaesthetics, Narcotic Analgesics & NSAIDs.',
    'bpharm, sem-4, 2nd-year, medicinal-chemistry'],
  ['2nd Year • Sem 4', 'Physical Pharmaceutics II', 'Pharmacy Wala', 'https://www.youtube.com/@pharmacywala/playlists',
    '1h 40m Class', '4h 50m Marathon',
    'Unit 1: Colloidal Dispersions | Unit 2: Rheology (Newtonian, Non-Newtonian, Thixotropy) | Unit 3: Coarse Dispersions (Suspensions & Emulsions) | Unit 4: Micromeritics (Particle Size, Density, Flow) | Unit 5: Drug Stability & Reaction Kinetics.',
    'bpharm, sem-4, 2nd-year, physical-pharmaceutics-2'],
  ['2nd Year • Sem 4', 'Pharmacology I', 'Solution Pharmacy (Dr. Puspendra)', 'https://www.youtube.com/@SolutionPharmacy/playlists',
    '2h 00m Class', '6h 30m Marathon',
    'Unit 1: General Pharmacology & Pharmacokinetics (ADME) | Unit 2: Pharmacodynamics & Receptors | Unit 3: Pharmacology of ANS (Cholinergic & Adrenergic) | Unit 4: CNS Pharmacology I (General/Local Anaesthetics, Sedatives, Antiepileptics) | Unit 5: CNS Pharmacology II (Antiparkinson, Antipsychotics, Opioids).',
    'bpharm, sem-4, 2nd-year, pharmacology-1'],
  ['2nd Year • Sem 4', 'Pharmacognosy & Phytochemistry I', 'KCL Tutorials (Anurag Jaiswal)', 'https://www.youtube.com/@KclTutorials/playlists',
    '1h 30m Class', '4h 30m Marathon',
    'Unit 1: Intro, Classification & Quality Control of Crude Drugs | Unit 2: Cultivation, Collection & Conservation | Unit 3: Plant Tissue Culture | Unit 4: Traditional Systems (Ayurveda, Unani, Siddha, Homeopathy) & Secondary Metabolites | Unit 5: Plant Fibers, Lipids, Volatile Oils & Resins.',
    'bpharm, sem-4, 2nd-year, pharmacognosy'],

  // 3rd Year - Sem 5
  ['3rd Year • Sem 5', 'Medicinal Chemistry II', 'Carewell Pharma', 'https://www.youtube.com/@carewellpharma/playlists',
    '1h 50m Class', '5h 45m Marathon',
    'Unit 1: Antihistamines & Antineoplastic Agents | Unit 2: Anti-anginal, Diuretics & Anti-hypertensives | Unit 3: Anti-arrhythmic, Anti-hyperlipidemic & Coagulants | Unit 4: Drugs Acting on Endocrine System (Steroids, Thyroid) | Unit 5: Antidiabetics & Local Anaesthetics.',
    'bpharm, sem-5, 3rd-year, medicinal-chemistry-2'],
  ['3rd Year • Sem 5', 'Industrial Pharmacy I', 'Pharmacy Wala', 'https://www.youtube.com/@pharmacywala/playlists',
    '1h 45m Class', '5h 30m Marathon',
    'Unit 1: Preformulation Studies | Unit 2: Tablets (Granulation, Coating & QC Defects) & Liquid Orals | Unit 3: Capsules (Hard & Soft Gelatin) & Pellets | Unit 4: Parenteral Products & Ophthalmic Preparations | Unit 5: Cosmetics, Aerosols & Packaging Materials.',
    'bpharm, sem-5, 3rd-year, industrial-pharmacy'],
  ['3rd Year • Sem 5', 'Pharmacology II', 'Solution Pharmacy (Dr. Puspendra)', 'https://www.youtube.com/@SolutionPharmacy/playlists',
    '2h 00m Class', '6h 15m Marathon',
    'Unit 1: CVS Pharmacology (CHF, Antihypertensives, Antianginals, Antiarrhythmics) | Unit 2: Shock, Coagulants, Fibrinolytics & Diuretics | Unit 3: Autocoids & NSAIDs (Histamine, Prostaglandins, Gout) | Unit 4: Endocrine I (Pituitary, Thyroid, Diabetes/Insulin) | Unit 5: Endocrine II (Adrenal, Sex Hormones, Bioassays).',
    'bpharm, sem-5, 3rd-year, pharmacology-2'],
  ['3rd Year • Sem 5', 'Pharmacognosy & Phytochemistry II', 'Depth of Biology', 'https://www.youtube.com/@depthofbiology/playlists',
    '1h 40m Class', '5h 00m Marathon',
    'Unit 1: Metabolic Pathways (Shikimic, Acetate, Amino Acid) | Unit 2: Alkaloids, Glycosides, Flavonoids, Tannins & Terpenoids | Unit 3: Isolation & Estimation of Phytoconstituents | Unit 4: Industrial Production of Phytomedicines | Unit 5: Spectroscopy & Chromatography in Herbal Drugs.',
    'bpharm, sem-5, 3rd-year, pharmacognosy-2, phytochemistry'],
  ['3rd Year • Sem 5', 'Pharmaceutical Jurisprudence', 'KCL Tutorials (Anurag Jaiswal)', 'https://www.youtube.com/@KclTutorials/playlists',
    '1h 25m Class', '4h 15m Marathon',
    'Unit 1: Drugs & Cosmetics Act 1940 & Rules 1945 (Schedules C, G, H, X, M, N) | Unit 2: Pharmacy Act 1948 & PCI | Unit 3: Medicinal & Toilet Preparations Act & NDPS Act | Unit 4: Drugs & Magic Remedies Act & DPCO | Unit 5: Pharmaceutical Ethics, RTI & Patents Act.',
    'bpharm, sem-5, 3rd-year, jurisprudence, pharmacy-law'],

  // 3rd Year - Sem 6
  ['3rd Year • Sem 6', 'Medicinal Chemistry III', 'Imperfect Pharmacy', 'https://www.youtube.com/@ImperfectPharmacy/playlists',
    '1h 50m Class', '5h 30m Marathon',
    'Unit 1: Antibiotics (Beta-Lactams, Aminoglycosides, Tetracyclines) | Unit 2: Macrolides, Antimalarials & Prodrugs | Unit 3: Anti-tubercular, Urinary Tract Anti-infectives & Antivirals | Unit 4: Antifungal, Anti-protozoal, Anthelmintic & Sulfonamides | Unit 5: Drug Design, QSAR & Combinatorial Chemistry.',
    'bpharm, sem-6, 3rd-year, medicinal-chemistry-3, qsar'],
  ['3rd Year • Sem 6', 'Pharmacology III', 'Solution Pharmacy (Dr. Puspendra)', 'https://www.youtube.com/@SolutionPharmacy/playlists',
    '1h 55m Class', '6h 00m Marathon',
    'Unit 1: Respiratory & GI Pharmacology (Asthma, COPD, Peptic Ulcer, Emesis) | Unit 2: Chemotherapy I (Penicillins, Cephalosporins, Quinolones, Aminoglycosides) | Unit 3: Chemotherapy II (ATT, Antileprosy, Antifungal, Antiviral, Antimalarial) | Unit 4: Anticancer & Immunosuppressants | Unit 5: Principles of Toxicology & Chronopharmacology.',
    'bpharm, sem-6, 3rd-year, pharmacology-3, chemotherapy'],
  ['3rd Year • Sem 6', 'Herbal Drug Technology', 'Carewell Pharma', 'https://www.youtube.com/@carewellpharma/playlists',
    '1h 30m Class', '4h 30m Marathon',
    'Unit 1: Herbs as Raw Materials & Biodynamic Agriculture | Unit 2: Nutraceuticals & Herb-Drug/Food Interactions | Unit 3: Herbal Cosmetics & Formulations | Unit 4: Evaluation of Herbal Drugs (WHO & ICH Guidelines) & Patenting | Unit 5: Schedule T (GMP for ASU Drugs) & Herbal Industry.',
    'bpharm, sem-6, 3rd-year, herbal-drug-technology'],
  ['3rd Year • Sem 6', 'Biopharmaceutics & Pharmacokinetics', 'Pharmacy Wala', 'https://www.youtube.com/@pharmacywala/playlists',
    '1h 45m Class', '5h 15m Marathon',
    'Unit 1: Absorption of Drugs (Mechanisms & Factors) | Unit 2: Distribution, Protein Binding & Elimination | Unit 3: Bioavailability & Bioequivalence (BA/BE) | Unit 4: One-Compartment Open Model (IV Bolus & Oral) | Unit 5: Multi-Compartment Models & Non-Linear Pharmacokinetics.',
    'bpharm, sem-6, 3rd-year, biopharmaceutics, pharmacokinetics'],
  ['3rd Year • Sem 6', 'Pharmaceutical Biotechnology', 'Depth of Biology', 'https://www.youtube.com/@depthofbiology/playlists',
    '1h 35m Class', '4h 40m Marathon',
    'Unit 1: Enzyme Immobilization & Biosensors | Unit 2: Genetic Engineering (rDNA, Cloning Vectors, PCR) | Unit 3: Immunology, Hybridoma & Monoclonal Antibodies | Unit 4: Vaccines, Blood Products & Microbial Genetics | Unit 5: Fermentation Technology (Penicillin, Citric Acid, Vitamin B12).',
    'bpharm, sem-6, 3rd-year, biotechnology'],
  ['3rd Year • Sem 6', 'Quality Assurance (QA)', 'Solution Pharmacy (Dr. Puspendra)', 'https://www.youtube.com/@SolutionPharmacy/playlists',
    '1h 30m Class', '4h 30m Marathon',
    'Unit 1: Quality Assurance, TQM, QbD & ICH Guidelines | Unit 2: Organization, Personnel, Premises & Equipment (cGMP) | Unit 3: Quality Control (GLP, Packaging, Complaints & Recalls) | Unit 4: Documentation (BMR, SOP, MFR) | Unit 5: Calibration, Validation & Warehousing.',
    'bpharm, sem-6, 3rd-year, quality-assurance, qa'],

  // 4th Year - Sem 7
  ['4th Year • Sem 7', 'Instrumental Methods of Analysis', 'Carewell Pharma', 'https://www.youtube.com/@carewellpharma/playlists',
    '1h 45m Class', '5h 30m Marathon',
    'Unit 1: UV-Visible Spectroscopy & Fluorimetry | Unit 2: IR Spectroscopy, Flame Photometry & AAS | Unit 3: Column, Thin Layer (TLC) & Paper Chromatography | Unit 4: Gas Chromatography (GC) & HPLC | Unit 5: Ion-Exchange, Gel & Affinity Chromatography & Electrophoresis.',
    'bpharm, sem-7, 4th-year, instrumental-analysis, hplc, uv-ir'],
  ['4th Year • Sem 7', 'Industrial Pharmacy II', 'Pharmacy Wala', 'https://www.youtube.com/@pharmacywala/playlists',
    '1h 35m Class', '4h 45m Marathon',
    'Unit 1: Pilot Plant Scale-Up Techniques (Tablets, Capsules, Liquids) | Unit 2: Technology Transfer (WHO Guidelines) | Unit 3: Regulatory Affairs & Drug Approval (CDSCO, USFDA, NDA, ANDA) | Unit 4: Quality Management Systems (ISO 9000, Six Sigma, NABL) | Unit 5: Indian Regulatory Requirements & COPP.',
    'bpharm, sem-7, 4th-year, industrial-pharmacy-2, regulatory'],
  ['4th Year • Sem 7', 'Pharmacy Practice', 'Depth of Biology', 'https://www.youtube.com/@depthofbiology/playlists',
    '1h 30m Class', '4h 30m Marathon',
    'Unit 1: Hospital & Community Pharmacy, Adverse Drug Reactions (ADR) | Unit 2: Drug Distribution Systems, Hospital Formulary & TDM | Unit 3: PTC, Drug Information Services & Patient Counseling | Unit 4: Budget Preparation, Clinical Pharmacy & OTC Medications | Unit 5: Drug Store Management & Investigational Drugs.',
    'bpharm, sem-7, 4th-year, pharmacy-practice, clinical-pharmacy'],
  ['4th Year • Sem 7', 'Novel Drug Delivery System (NDDS)', 'Carewell Pharma', 'https://www.youtube.com/@carewellpharma/playlists',
    '1h 40m Class', '5h 00m Marathon',
    'Unit 1: Controlled Release Drug Delivery & Polymers | Unit 2: Microencapsulation, Mucosal & Implantable DDS | Unit 3: Transdermal (TDDS) & Gastroretentive (GRDDS) Systems | Unit 4: Targeted DDS (Liposomes, Niosomes, Nanoparticles, Monoclonal Antibodies) | Unit 5: Ocular & Intrauterine DDS.',
    'bpharm, sem-7, 4th-year, ndds'],

  // 4th Year - Sem 8
  ['4th Year • Sem 8', 'Biostatistics & Research Methodology', 'B.Pharmacy Lectures', 'https://www.youtube.com/@BPharmacy/playlists',
    '1h 40m Class', '4h 45m Marathon',
    'Unit 1: Frequency Distribution, Mean/Median/Mode & Standard Deviation | Unit 2: Correlation, Regression & Probability (Binomial, Poisson, Normal) | Unit 3: Parametric & Non-Parametric Tests (t-test, ANOVA, Chi-Square) | Unit 4: Graphs, Research Design & Sample Size | Unit 5: Design of Experiments (Factorial Design) & Software.',
    'bpharm, sem-8, 4th-year, biostatistics, research'],
  ['4th Year • Sem 8', 'Social and Preventive Pharmacy', 'Carewell Pharma', 'https://www.youtube.com/@carewellpharma/playlists',
    '1h 25m Class', '4h 00m Marathon',
    'Unit 1: Concept of Health, Nutrition & Hygiene | Unit 2: Preventive Medicine (Cholera, Malaria, TB, HIV, Cancer, Hypertension) | Unit 3: National Health Programs (RNTCP, NACP, Pulse Polio, RMNCH+A) | Unit 4: Rural Health & Community Pharmacy Services | Unit 5: Health Education & WHO Initiatives.',
    'bpharm, sem-8, 4th-year, social-preventive-pharmacy'],
  ['4th Year • Sem 8', 'Pharmacovigilance, Quality Control & Pharma Marketing', 'Solution Pharmacy (Dr. Puspendra)', 'https://www.youtube.com/@SolutionPharmacy/playlists',
    '1h 30m Class', '4h 30m Marathon',
    'Electives Combined: Pharmacovigilance (ADR Reporting, ICSR, Vigibase, PvPI), Quality Control & Standardization of Herbals, Pharmaceutical Marketing Management (4Ps, Product Life Cycle) & Dietary Supplements.',
    'bpharm, sem-8, 4th-year, pharmacovigilance, pharma-marketing'],

  // GPAT & All Years Mega Marathon
  ['GPAT & All Years', 'GPAT / NIPER & B.Pharm Complete Mega Revision', 'GPAT Discussion Center (GDC)', 'https://www.youtube.com/@GPATDISCUSSIONCENTER/streams',
    '2h 00m Class', '8h 00m Marathon',
    'Complete 4-Year B.Pharm Integration for GPAT, NIPER & Pharmacist Exams — Pharmaceutics, Pharmacology, Medicinal Chemistry, Organic Chemistry, Analysis & Pharmacognosy PYQs.',
    'bpharm, gpat, niper, pharmacist, marathon']
];

const BPHARM_VIDEOS = [
  // Complete Year-Wise B.Pharm 1-3 Hour Classes & Full Year Marathons (1st, 2nd, 3rd & 4th Year)
  ['B.Pharm (All 4 Years)', 'Carewell Pharma', 'bpharm', '1st Year (All Subjects)', 'Hindi', 'long_class', '2h 30m Class (1–3 Hr)',
    'B.Pharm 1st Year (Sem 1 & 2) — 1–3 Hour Combined Concept & Revision Class',
    '1–3 Hr Long Class covering HAP-I & II, Pharmaceutics-I, Analysis-I, Inorganic Chemistry, POC-I, Biochemistry & Pathophysiology.',
    'https://www.youtube.com/@carewellpharma/playlists', 'bpharm, 1st-year, 1-3-hour-class, all-subjects'],
  ['B.Pharm (All 4 Years)', 'Carewell Pharma', 'bpharm', '1st Year (All Subjects)', 'Hindi', 'marathon', '7h 30m Full Year Marathon',
    'B.Pharm 1st Year Complete All-Subjects Mega Marathon (Sem 1 & Sem 2)',
    'Full 1st Year B.Pharm Marathon covering all 8 subjects chapter-wise for university exams.',
    'https://www.youtube.com/@carewellpharma/streams', 'bpharm, 1st-year, marathon, all-subjects'],

  ['B.Pharm (All 4 Years)', 'Solution Pharmacy (Dr. Puspendra)', 'bpharm', '2nd Year (All Subjects)', 'Hindi', 'long_class', '2h 45m Class (1–3 Hr)',
    'B.Pharm 2nd Year (Sem 3 & 4) — 1–3 Hour Combined Concept & Revision Class',
    '1–3 Hr Long Class covering POC-II & III, Physical Pharmaceutics-I & II, Microbiology, Engineering, Med Chem-I, Pharmacology-I & Pharmacognosy-I.',
    'https://www.youtube.com/@SolutionPharmacy/playlists', 'bpharm, 2nd-year, 1-3-hour-class, all-subjects'],
  ['B.Pharm (All 4 Years)', 'KCL Tutorials (Anurag Jaiswal)', 'bpharm', '2nd Year (All Subjects)', 'Hindi', 'marathon', '8h 00m Full Year Marathon',
    'B.Pharm 2nd Year Complete All-Subjects Mega Marathon (Sem 3 & Sem 4)',
    'Full 2nd Year B.Pharm Marathon covering all 9 subjects chapter-wise including Pharmacology-I & Med Chem-I.',
    'https://www.youtube.com/@KclTutorials/playlists', 'bpharm, 2nd-year, marathon, all-subjects'],

  ['B.Pharm (All 4 Years)', 'Solution Pharmacy (Dr. Puspendra)', 'bpharm', '3rd Year (All Subjects)', 'Hindi', 'long_class', '2h 45m Class (1–3 Hr)',
    'B.Pharm 3rd Year (Sem 5 & 6) — 1–3 Hour Combined Concept & Revision Class',
    '1–3 Hr Long Class covering Med Chem-II & III, Pharmacology-II & III, Industrial Pharmacy-I, Jurisprudence, Biopharmaceutics, Biotech & QA.',
    'https://www.youtube.com/@SolutionPharmacy/playlists', 'bpharm, 3rd-year, 1-3-hour-class, all-subjects'],
  ['B.Pharm (All 4 Years)', 'Carewell Pharma', 'bpharm', '3rd Year (All Subjects)', 'Hindi', 'marathon', '8h 30m Full Year Marathon',
    'B.Pharm 3rd Year Complete All-Subjects Mega Marathon (Sem 5 & Sem 6)',
    'Full 3rd Year B.Pharm Marathon covering all 11 subjects chapter-wise for university & GPAT prep.',
    'https://www.youtube.com/@carewellpharma/streams', 'bpharm, 3rd-year, marathon, all-subjects'],

  ['B.Pharm (All 4 Years)', 'Pharmacy Wala', 'bpharm', '4th Year (All Subjects)', 'Hindi', 'long_class', '2h 30m Class (1–3 Hr)',
    'B.Pharm 4th Year (Sem 7 & 8) — 1–3 Hour Combined Concept & Revision Class',
    '1–3 Hr Long Class covering Instrumental Analysis (HPLC/UV/IR), Industrial Pharmacy-II, Pharmacy Practice, NDDS, Biostatistics & Pharmacovigilance.',
    'https://www.youtube.com/@pharmacywala/playlists', 'bpharm, 4th-year, 1-3-hour-class, all-subjects'],
  ['B.Pharm (All 4 Years)', 'GPAT Discussion Center (GDC)', 'bpharm', '4th Year (All Subjects)', 'Hindi', 'marathon', '7h 00m Full Year Marathon',
    'B.Pharm 4th Year Complete All-Subjects & GPAT Mega Marathon (Sem 7 & Sem 8)',
    'Full 4th Year B.Pharm Marathon covering NDDS, Instrumental Analysis, Regulatory Science, Biostatistics & GPAT PYQs.',
    'https://www.youtube.com/@GPATDISCUSSIONCENTER/streams', 'bpharm, 4th-year, marathon, gpat, all-subjects']
];
for (const [semBranch, subjTitle, teacherName, url, durClass, durMarathon, desc, tags] of SUBJECT_LIST) {
  // 1) 1-2 Hour Unit/Chapter Long Class
  BPHARM_VIDEOS.push([
    'B.Pharm (All 4 Years)',
    teacherName,
    'bpharm',
    semBranch,
    'Hindi',
    'long_class',
    durClass,
    `${subjTitle} — Unit-Wise Long Class (${semBranch})`,
    `Duration: ${durClass} per unit/module • ${desc}`,
    url,
    `${tags}, 1-2-hour-class`
  ]);
  // 2) Full Subject Chapter-Wise Marathon
  BPHARM_VIDEOS.push([
    'B.Pharm (All 4 Years)',
    teacherName,
    'bpharm',
    semBranch,
    'Hindi',
    'marathon',
    durMarathon,
    `${subjTitle} — Complete Chapter-Wise Subject Marathon`,
    `Full Subject One-Shot Marathon (${durMarathon}) • ${desc}`,
    url,
    `${tags}, marathon`
  ]);
  // 3) Individual Unit / Chapter-Wise Marathon Classes (Unit 1 to Unit 5)
  const unitParts = desc.split(/\s*\|\s*/).filter((u) => /^Unit\s+\d+:/i.test(u));
  for (const unitText of unitParts) {
    const unitNumMatch = unitText.match(/^(Unit\s+\d+):\s*(.+)$/i);
    if (!unitNumMatch) continue;
    const unitLabel = unitNumMatch[1];
    const unitTopics = unitNumMatch[2].replace(/\.$/, '');
    BPHARM_VIDEOS.push([
      'B.Pharm (All 4 Years)',
      teacherName,
      'bpharm',
      semBranch,
      'Hindi',
      'marathon',
      '1h 30m Chapter Marathon',
      `${subjTitle} (${unitLabel}) — Chapter-Wise Marathon`,
      `${semBranch} • ${unitLabel} Marathon Class: ${unitTopics}.`,
      url,
      `${tags}, chapter-wise, ${unitLabel.toLowerCase().replace(/\s+/g, '-')}, marathon`
    ]);
  }
}

const BPHARM_SYLLABUS = [
  [
    'B.Pharm (All 4 Years)',
    'Carewell Pharma',
    '💊 B.Pharm 1st & 2nd Year (Sem 1–4) Complete PCI Chapter-Wise Syllabus',
    `# 💊 B.Pharm 1st & 2nd Year Complete PCI Chapter-Wise Syllabus

## 1st Year — Semester 1 (#sem-1 #1st-year)
1. **Human Anatomy & Physiology I (BP101T):** Intro to Human Body, Cellular Level, Tissues, Integumentary, Skeletal, Joints, Body Fluids & Blood, Lymphatic, Peripheral Nervous System, Special Senses, Cardiovascular System.
2. **Pharmaceutical Analysis I (BP102T):** Errors & Calibration, Acid-Base Titrations, Non-Aqueous, Precipitation, Complexometric, Gravimetric, Diazotisation, Redox Titrations, Conductometry, Potentiometry & Polarography.
3. **Pharmaceutics I (BP103T):** History & Pharmacopoeia, Prescription & Posology, Pharmaceutical Calculations, Powders, Liquid Dosage Forms, Monophasic/Biphasic (Suspensions, Emulsions), Suppositories, Pharmaceutical Incompatibilities, Semisolids.
4. **Pharmaceutical Inorganic Chemistry (BP104T):** Impurities & Limit Tests, Acids-Bases-Buffers, Major Intra/Extracellular Electrolytes, Dental Products, GI Agents (Acidifiers, Antacids, Cathartics, Antimicrobials), Expectorants, Emetics, Haematinics, Antidotes, Radiopharmaceuticals.

## 1st Year — Semester 2 (#sem-2 #1st-year)
5. **Human Anatomy & Physiology II (BP201T):** Nervous System (CNS), Digestive System & Energetics, Respiratory System, Urinary System, Endocrine System, Reproductive System & Genetics.
6. **Pharmaceutical Organic Chemistry I (BP202T):** Classification/IUPAC/Isomerism, Alkanes/Alkenes/Dienes, Alkyl Halides (SN1/SN2/E1/E2) & Alcohols, Carbonyl Compounds, Carboxylic Acids & Aliphatic Amines.
7. **Biochemistry (BP203T):** Biomolecules & Bioenergetics, Carbohydrate Metabolism, Biological Oxidation, Lipid Metabolism, Amino Acid Metabolism, Nucleic Acid & Genetic Info Transfer, Enzymes.
8. **Pathophysiology (BP204T):** Basic Principles of Cell Injury & Inflammation, CVS/Respiratory/Renal/Hematological/Endocrine/CNS/GI/Liver/Bone/Infectious/Cancer Pathophysiology.

## 2nd Year — Semester 3 (#sem-3 #2nd-year)
9. **Pharmaceutical Organic Chemistry II (BP301T):** Benzene & Derivatives, Phenols/Aromatic Amines/Aromatic Acids, Fats & Oils, Polynuclear Hydrocarbons, Cycloalkanes.
10. **Physical Pharmaceutics I (BP302T):** Solubility of Drugs, States of Matter & Physicochemical Properties, Surface & Interfacial Phenomena, Complexation & Protein Binding, pH, Buffers & Isotonic Solutions.
11. **Pharmaceutical Microbiology (BP303T):** Bacteriology & Microscopy, Staining & Sterilization, Fungi/Viruses/Disinfectants/Sterility Testing, Aseptic Area & Microbiological Assays, Microbial Spoilage & Cell Culture.
12. **Pharmaceutical Engineering (BP304T):** Flow of Fluids, Size Reduction & Separation, Heat Transfer, Evaporation, Distillation, Drying, Mixing, Filtration, Centrifugation, Materials & Corrosion.

## 2nd Year — Semester 4 (#sem-4 #2nd-year)
13. **Pharmaceutical Organic Chemistry III (BP401T):** Optical & Geometrical Isomerism, Conformations, Heterocyclic Compounds (5 & 6-membered & Fused Rings), Named Reactions of Synthetic Importance.
14. **Medicinal Chemistry I (BP402T):** Physicochemical Properties & Metabolism, Adrenergic & Anti-Adrenergic, Cholinergic & Anticholinergic, CNS Depressants, General Anaesthetics, Opioid Analgesics & NSAIDs.
15. **Physical Pharmaceutics II (BP403T):** Colloidal Dispersions, Rheology, Coarse Dispersions (Suspensions & Emulsions), Micromeritics, Drug Stability & Kinetics.
16. **Pharmacology I (BP404T):** General Pharmacology (PK & PD), ANS Pharmacology, CNS Pharmacology (Anaesthetics, Sedatives, Antiepileptics, Antiparkinson, Antipsychotics, Opioids, Drug Dependence).
17. **Pharmacognosy & Phytochemistry I (BP405T):** Crude Drugs Intro/Classification/QC, Cultivation/Collection/Processing, Plant Tissue Culture, Traditional Systems & Secondary Metabolites, Fibers, Lipids, Volatile Oils & Resins.`,
    'bpharm, b-pharm, pharmacy, sem-1, sem-2, sem-3, sem-4, 1st-year, 2nd-year, syllabus, pci',
    1
  ],
  [
    'B.Pharm (All 4 Years)',
    'Solution Pharmacy (Dr. Puspendra)',
    '💊 B.Pharm 3rd & 4th Year (Sem 5–8) + GPAT Complete PCI Chapter-Wise Syllabus',
    `# 💊 B.Pharm 3rd & 4th Year (Sem 5–8) + GPAT Complete PCI Chapter-Wise Syllabus

## 3rd Year — Semester 5 (#sem-5 #3rd-year)
18. **Medicinal Chemistry II (BP501T):** Antihistamines, Antineoplastics, Anti-anginals, Diuretics, Antihypertensives, Antiarrhythmics, Antihyperlipidemics, Coagulants, Endocrine Steroids, Antidiabetics, Local Anaesthetics.
19. **Industrial Pharmacy I (BP502T):** Preformulation Studies, Tablets & Coating, Liquid Orals, Hard & Soft Gelatin Capsules, Pellets, Parenteral Products, Ophthalmic Preparations, Cosmetics, Aerosols, Packaging.
20. **Pharmacology II (BP503T):** CVS & Renal Pharmacology, Blood/Shock, Autocoids & NSAIDs, Endocrine System Pharmacology, Bioassays.
21. **Pharmacognosy & Phytochemistry II (BP504T):** Metabolic Pathways (Shikimic, Acetate, Amino Acid), Alkaloids/Glycosides/Terpenoids/Tannins/Resins, Isolation & Identification, Industrial Extraction, Spectroscopy & Chromatography.
22. **Pharmaceutical Jurisprudence (BP505T):** Drugs & Cosmetics Act 1940 & Rules 1945, Pharmacy Act 1948, Medicinal & Toilet Preparations Act, NDPS Act, Drugs & Magic Remedies Act, Prevention of Cruelty to Animals, DPCO, Code of Ethics, RTI & Patents.

## 3rd Year — Semester 6 (#sem-6 #3rd-year)
23. **Medicinal Chemistry III (BP601T):** Antibiotics (Beta-Lactams, Aminoglycosides, Tetracyclines, Macrolides), Antimalarials, Prodrugs, Anti-TB, Antivirals, Antifungals, Anthelmintics, Sulfonamides, Drug Design & QSAR.
24. **Pharmacology III (BP602T):** Respiratory & GI Pharmacology, Chemotherapy (Antibiotics, ATT, Antileprosy, Antifungal, Antiviral, Antimalarial, Anticancer, Immunopharmacology), Toxicology & Chronopharmacology.
25. **Herbal Drug Technology (BP603T):** Herbs as Raw Materials, Nutraceuticals, Herb-Drug/Food Interactions, Herbal Cosmetics, Evaluation (WHO/ICH) & Patenting, Schedule T (GMP for ASU).
26. **Biopharmaceutics & Pharmacokinetics (BP604T):** Drug Absorption, Distribution, Protein Binding, Elimination, Bioavailability & Bioequivalence, Compartmental Models (1-Comp & Multi-Comp) & Non-Linear PK.
27. **Pharmaceutical Biotechnology (BP605T):** Enzyme Immobilization & Biosensors, rDNA & Genetic Engineering, Immunology & Hybridoma (mAbs), Vaccines & Blood Products, Fermentation Technology.
28. **Quality Assurance (BP606T):** QA, TQM, QbD & ICH Guidelines, Premises & Equipment (cGMP), QC/GLP/Complaints & Recalls, Documentation (SOP, BMR, MFR), Calibration, Validation & Warehousing.

## 4th Year — Semester 7 & 8 (#sem-7 #sem-8 #4th-year #gpat)
29. **Instrumental Methods of Analysis (BP701T):** UV-Vis, Fluorimetry, IR, Flame Photometry, AAS, Nepheloturbidimetry, Column/TLC/Paper/GC/HPLC/Ion-Exchange/Gel/Affinity Chromatography & Electrophoresis.
30. **Industrial Pharmacy II (BP702T):** Pilot Plant Scale-Up, Technology Transfer, Regulatory Affairs (CDSCO, USFDA, NDA, ANDA), QMS (ISO, Six Sigma, NABL), Indian Regulatory Requirements.
31. **Pharmacy Practice (BP703T):** Hospital/Community Pharmacy, ADR, Drug Distribution, Formulary, TDM, PTC, Clinical Pharmacy, Patient Counseling, OTC, Inventory & Budget.
32. **Novel Drug Delivery System (BP704T):** Controlled Release & Polymers, Microencapsulation, Mucosal, Implantable, TDDS, GRDDS, Targeted DDS (Liposomes, Niosomes, Nanoparticles), Ocular & Intrauterine DDS.
33. **Biostatistics & Research Methodology (BP801T):** Mean/Median/Mode/SD, Correlation, Regression, Probability, t-test/ANOVA/Chi-Square, Research Design & Factorial Experiments.
34. **Social and Preventive Pharmacy (BP802T):** Health, Nutrition, Hygiene, Preventive Medicine, National Health Programs (RNTCP, NACP, RMNCH+A), Rural Health & WHO Initiatives.
35. **Sem 8 Electives:** Pharma Marketing Management, Pharmaceutical Regulatory Science, Pharmacovigilance, Quality Control & Standardization of Herbals, Computer Aided Drug Design, Cosmetic Science, Dietary Supplements & Nutraceuticals.`,
    'bpharm, b-pharm, pharmacy, sem-5, sem-6, sem-7, sem-8, 3rd-year, 4th-year, gpat, niper, syllabus, pci',
    1
  ],
  [
    'B.Pharm (All 4 Years)',
    'Carewell Pharma',
    '📝 B.Pharm All 4 Years (Sem 1–8) Important University Questions, PYQs & GPAT DPP',
    `# 📝 B.Pharm Important University Questions, PYQs & GPAT DPP

## 1st Year High-Yield University Questions (AKTU / RGPV / PCI)
- **HAP I & II:** Structure of Cell & Plasma Membrane, Blood Coagulation Cascade, Cardiac Cycle & ECG, Conduction of Nerve Impulse, Mechanism of Urine Formation (Nephron).
- **Pharmaceutics I:** Factors affecting Posology (Young's/Dilling's/Clark's formula), Suspensions vs Emulsions (Flocculated vs Deflocculated), Suppository Bases & Displacement Value.
- **Analysis & Inorganic:** Limit tests for Chloride/Sulphate/Iron/Arsenic (Gutzeit apparatus), Acid-Base indicators, Non-aqueous titration, Buffers & Antacids.
- **POC-I & Biochem:** SN1 vs SN2 & E1 vs E2, Aldol & Cannizzaro reactions, Glycolysis (10 steps + ATP), TCA Cycle, Urea Cycle & Enzyme Inhibition (Competitive vs Non-competitive).

## 2nd Year High-Yield Questions
- **POC-II & III:** Huckel's Rule, Nitration/Sulphonation of Benzene, Saponification & Iodine Value, Synthesis of Pyrrole/Furan/Thiophene/Pyridine/Quinoline, Optical Isomerism (R/S, D/L).
- **Microbiology & Engineering:** Autoclave & Hot Air Oven validation, Gram Staining, Sterility Testing, Reynolds Number, Bernoulli's Theorem, Fluidized Bed Dryer & Ball Mill.
- **Pharmacology I & Med Chem I:** Pharmacokinetics (Zero vs First Order, Bioavailability), Dose-Response Curve, Muscarinic vs Nicotinic receptors, SAR of Sympathomimetics, Benzodiazepines, Morphine & NSAIDs.

## 3rd & 4th Year High-Yield Questions + GPAT DPP
- **Pharmacology II & III:** CHF Drugs (ACEi, Digoxin), Antihypertensives, Insulin & Oral Hypoglycemics, Penicillins/Cephalosporins, ATT (RIPE regimen), Anticancer drugs.
- **Industrial Pharmacy & NDDS:** Tablet defects (Capping, Lamination, Sticking, Picking), Sugar vs Film coating, Bioavailability & Compartmental PK, Liposomes, Niosomes, TDDS & GRDDS.
- **Jurisprudence & QA:** Drugs & Cosmetics Act Schedules (C, G, H, M, N, T, X, Y), Pharmacy Act (PCI), NDPS Act, ICH Stability Zones, SOP/BMR/MFR & Validation.
- **Instrumental Analysis:** Beer-Lambert Law, Woodward-Fieser Rules, IR functional group frequencies, HPLC vs GC detectors (UV, PDA, FID, ECD).`,
    'bpharm, b-pharm, dpp, pyq, last-5-years, gpat, important-questions, sem-1, sem-4, sem-6, sem-8',
    1
  ]
];

const BPHARM_LIVE = [
  ['B.Pharm (All 4 Years)', 'Carewell Pharma', 'B.Pharm Sem 1–8 Unit-Wise Doubt & Exam Marathon Live',
    'Free B.Pharm 1–2 hour live revision classes, university important questions & GPAT prep.',
    'https://www.youtube.com/@carewellpharma/streams', 'Daily • 6:30 PM IST', 'upcoming']
];

module.exports = {
  BPHARM_SUBJECT,
  BPHARM_TEACHERS,
  BPHARM_VIDEOS,
  BPHARM_SYLLABUS,
  BPHARM_LIVE
};
