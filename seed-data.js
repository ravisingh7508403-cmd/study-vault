const SUBJECT_SEEDS = [
  ['Medical Science', '#e11d48', '🩺'],
  ['NEET UG', '#0d9488', '🧬'],
  ['JEE (Mains & Adv)', '#2563eb', '⚙️'],
  ['Board Classes (9–12)', '#7c3aed', '🏫'],
  ['Arts & Humanities', '#db2777', '🎨'],
  ['Class 1 to 8', '#16a34a', '🎒'],
  ['SSC Exams', '#ca8a04', '🏛️'],
  ['UP Police (UPPP)', '#dc2626', '👮'],
  ['Railway NTPC', '#0284c7', '🚆'],
  ['Computer Science', '#4f46e5', '💻'],
  ['Mathematics', '#0891b2', '📐'],
  ['Science', '#059669', '🔬'],
  ['General & Revision', '#d97706', '📝']
];

// Format: [name, subject, section, qualification, language, bio, avatar, contact_url]
const TEACHER_SEEDS = [
  // Core & Multilingual Medical / Board Mentors
  ['Ravi Singh', 'Core Subjects & Revision', 'general', 'StudyVolet Mentor', 'Hindi', 'Sharing organized study notes, PDFs, and exam revision guides freely for students.', '👨‍🏫', ''],
  ['Dr. Ananya Rao', 'Anatomy, Physiology, Pathology & Surgery', 'medical', 'MBBS, MD • Medical Science', 'English', 'Long-form medical science marathon lectures covering pre-clinical, para-clinical, and clinical branches.', '👩‍⚕️', 'https://www.youtube.com/results?search_query=medical+anatomy+physiology+marathon+lecture'],
  ['Dr. Vivek Verma', 'Pharmacology, Medicine, FMT & PSM', 'medical', 'MBBS, MD • Medical Science', 'Hindi', 'Hindi-medium medical marathon classes, high-yield clinical tables, and rapid revision sessions.', '🩺', 'https://www.youtube.com/results?search_query=mbbs+pharmacology+medicine+marathon+hindi'],
  ['Prof. Karthik Subramanian', 'Pediatrics & Class 12 Board Biology', 'medical', 'M.Sc, Medical & NEET Educator', 'Tamil', 'Tamil-medium long classes for Board Biology (Class 10–12) and core medical foundation topics.', '👨‍🏫', 'https://www.youtube.com/results?search_query=class+12+biology+one+shot+tamil'],
  ['Dr. Meera Nair', 'Biochemistry, Microbiology & Class 11 Bio', 'medical', 'MBBS, PhD • Medical Educator', 'Malayalam', 'Malayalam-medium concept marathons for Biochemistry, Microbiology, and Board Biology.', '👩‍⚕️', 'https://www.youtube.com/results?search_query=biochemistry+microbiology+malayalam+lecture'],
  ['Prof. Parth Patel', 'Ophthalmology, ENT & Class 10 Maths', 'boards', 'M.Sc • Medical & Board Educator', 'Gujarati', 'Gujarati-medium long classes for Class 9–12 Board Maths/Science and medical revision.', '👨‍🏫', 'https://www.youtube.com/results?search_query=class+10+maths+gujarati+one+shot'],
  ['Prof. Sneha Deshmukh', 'Dermatology, Psychiatry & Class 10 Science', 'boards', 'M.Sc, B.Ed • Board & Medical Mentor', 'Marathi', 'Marathi-medium full chapter long classes for SSC/HSC Board students and allied medical sciences.', '👩‍🏫', 'https://www.youtube.com/results?search_query=class+10+science+marathi+one+shot'],

  // Medical (MBBS & Allied) - Indian Educators
  ['Johari MBBS', 'Anatomy, Physiology & Biochemistry', 'medical', 'Indian Medical Educator • YouTube', 'Hindi', 'Simplified MBBS lectures, 3D anatomy explanations, diagrams, and prof exam rapid revision.', '🩺', 'https://www.youtube.com/@JohariMBBS'],
  ['Dr. Mohit Sheoran (Essentials of Medical Science)', 'Anatomy, Pathology & Microbiology', 'medical', 'MBBS • Essentials of Medical Science', 'Hindi', 'Structured chapter-wise MBBS playlists, handwritten notes guidance, and university exam prep.', '🔬', 'https://www.youtube.com/@EssentialsofMedicalScience'],
  ['Brainless Medicos', 'Medicine, Surgery, OBG & Pediatrics', 'medical', 'Indian MBBS Team • YouTube', 'English', 'Concise clinical subject summaries, prof exam important questions, and high-yield revision.', '🧠', 'https://www.youtube.com/@BrainlessMedicos'],
  ['Dr. Priyanka Sachdev (MedLive)', 'Pathology, Pharmacology, Micro & FMT', 'medical', 'MBBS, MD • MedLive', 'Hindi', 'High-yield visual mnemonics, pathology & pharmacology marathons for MBBS and NEET PG/FMGE.', '👩‍⚕️', 'https://www.youtube.com/@MedLiveByDrPriyanka'],
  ['Dr. Preeti Sharma', 'Pathology & Microbiology', 'medical', 'MBBS, MD • Medical Faculty', 'English', 'Conceptual pathology, microbiology flowcharts, and clinical case discussions.', '🧪', 'https://www.youtube.com/@DrPreetiSharma'],
  ['Dr. Aditya Gupta', 'Pediatrics & Clinical Medicine', 'medical', 'MBBS, MD (AIIMS) • Medical Mentor', 'English', 'AIIMS-level clinical insights, pediatrics high-yield topics, and smart medical study strategies.', '👨‍⚕️', 'https://www.youtube.com/@DrAdityaGupta'],

  // NEET UG - Indian Educators (Physics, Chemistry, Biology)
  ['Alakh Pandey (Physics Wallah)', 'NEET Physics & Physical Chemistry', 'neet', 'Founder, Physics Wallah • YouTube', 'Hindi', 'Crystal-clear foundational Physics & Chemistry concepts for NEET & JEE aspirants across India.', '⚡', 'https://www.youtube.com/@PhysicsWallah'],
  ['Competition Wallah Faculty', 'NEET Physics, Chemistry & Biology', 'neet', 'PW NEET Team • YouTube', 'Hindi', 'Complete free NCERT-aligned NEET playlists, Umeed marathons, and PYQ practice sessions.', '🧬', 'https://www.youtube.com/@CompetitionWallah'],
  ['PW NEET Wallah Team', 'NEET Full Syllabus Marathons & PYQs', 'neet', 'NEET Specialist Faculty • YouTube', 'Hindi', 'One-shot revision marathons, Maha-Revision series, and NCERT line-by-line coverage.', '🩺', 'https://www.youtube.com/@PW-NEETWallah'],
  ['Garima Goel', 'NEET Biology (Botany & Zoology)', 'neet', 'Senior NEET Biology Educator • YouTube', 'Hindi', 'NCERT line-by-line biology marathons, diagram mastery, and 360/360 target revision.', '🌿', 'https://www.youtube.com/@GarimaGoelBiology'],
  ['Seep Pahuja (Unacademy NEET)', 'NEET Zoology & Botany', 'neet', 'NEET Biology Top Educator • YouTube', 'Hindi', 'Detailed NCERT concepts, assertion-reason practice, and full-length Biology marathons.', '🔬', 'https://www.youtube.com/@UnacademyNEET'],

  // JEE (Mains & Advanced) - Indian Educators (Physics, Chemistry, Maths)
  ['Ashish Arora (Physics Galaxy)', 'JEE Physics (Mains & Advanced)', 'jee', 'Senior Physics Mentor • Physics Galaxy', 'English', 'Deep conceptual Physics lectures, revision checklists, and Olympiad/JEE Advanced problem solving.', '🌌', 'https://www.youtube.com/@physicsgalaxyworld'],
  ['Mohit Tyagi (Competishun)', 'JEE Mathematics, Physics & Chemistry', 'jee', 'IIT-JEE Senior Faculty • Competishun', 'Hindi', 'Full zero-to-JEE-Advanced theory playlists covering Calculus, Algebra, Physics, and Chemistry.', '📐', 'https://www.youtube.com/@MohitTyagi'],
  ['Sakshi Vora & Nishant Vora (Vora Classes)', 'JEE Chemistry & Mathematics', 'jee', 'IITians • Vora Classes', 'Hindi', 'High-yield JEE Main & Advanced one-shots, NCERT chemistry line-by-line, and Maths shortcuts.', '⚗️', 'https://www.youtube.com/@voraclasses'],
  ['PW JEE Wallah Faculty', 'JEE Physics, Chemistry & Maths (Manzil)', 'jee', 'JEE Specialist Team • YouTube', 'Hindi', 'Free Manzil & JEE Ultimate marathons covering entire Class 11–12 PCM syllabus and PYQs.', '⚙️', 'https://www.youtube.com/@PW-JEEWallah'],

  // Boards (Class 9-12) - Indian Educators
  ['Shobhit Nirwan', 'Class 9–12 Science, Maths & Strategy', 'boards', 'Board Topper Mentor • YouTube', 'Hindi', 'Free handwritten notes, NCERT Science & Maths marathons, and Class 10/12 board paper strategies.', '📘', 'https://www.youtube.com/@ShobhitNirwan17'],
  ['Roshni Mukherjee (LearnoHub)', 'Class 11–12 Physics, Chemistry, Bio & Maths', 'boards', 'Founder, LearnoHub • YouTube', 'Hindi', 'Free chapter-by-chapter NCERT lessons, derivations, and numericals for Class 9–12 students.', '💡', 'https://www.youtube.com/@LearnoHubClass1112'],
  ['Dear Sir (Prashant & Anshu)', 'Class 9–12 English Grammar & Maths', 'boards', 'Indian Educators • Dear Sir', 'Hindi', 'Easy Maths short tricks, English grammar rules, tenses, letter/essay formats, and literature.', '✍️', 'https://www.youtube.com/@DearSir'],
  ['Magnet Brains Educators', 'Class 9–12 All Board Subjects (Free)', 'boards', '100% Free K-12 Platform • YouTube', 'English', 'Complete CBSE/NCERT chapter-wise lectures, sample papers, and one-shot board revisions.', '🧲', 'https://www.youtube.com/@MagnetBrainsEducation'],

  // Arts & Humanities - Indian Educators
  ['Digraj Singh Rajput', 'History, Civics, Geography & Economics', 'arts', 'SST & Humanities Mentor • YouTube', 'Hindi', 'India’s favorite SST & Humanities educator for Class 9–12 History, Pol Science, Geo & Economics.', '🏛️', 'https://www.youtube.com/@DigrajSinghRajput214'],
  ['Simran Sahni', 'Class 11–12 Humanities, Pol Sci, History & English', 'arts', 'Humanities Educator • YouTube', 'Hindi', 'Detailed chapter explanations, CBSE sample paper practice, and Humanities notes.', '🎨', 'https://www.youtube.com/@SimranSahni'],
  ['Eklavya Study Point', 'Class 11–12 & BA Arts (History, Pol Sci, Geo, Hindi)', 'arts', 'Arts & Humanities Channel • YouTube', 'Hindi', 'Hindi-medium Class 11–12 Arts, BA Programme/Hons, History, Political Science, and Sociology.', '📜', 'https://www.youtube.com/@EklavyaStudyPoint'],
  ['Twin Bros', 'Class 11–12 Humanities & CUET Arts', 'arts', 'Humanities & CUET Mentors • YouTube', 'English', 'Political Science, Psychology, History, Sociology, and Economics NCERT marathons for Boards & CUET.', '📖', 'https://www.youtube.com/@TwinBros'],

  // Class 1 to 8 - Indian Educators
  ['LearnoHub Class 6–8', 'Class 6, 7 & 8 Maths & Science', 'class1to8', 'Middle School Free Platform • YouTube', 'English', 'Concept-based NCERT Science and Mathematics videos designed specifically for Classes 6 to 8.', '🎒', 'https://www.youtube.com/@LearnoHubClass678'],
  ['Magnet Brains Hindi Medium', 'Class 1 to 8 NCERT All Subjects (Hindi)', 'class1to8', 'Free School Education • YouTube', 'Hindi', 'Hindi-medium full syllabus coverage for Class 1–8 Maths, Science, Hindi, English & SST.', '📚', 'https://www.youtube.com/@MagnetBrainsHindiMedium'],
  ['PW Little Champs', 'Class 1 to 5 Maths, English, Science & GK', 'class1to8', 'Junior Foundation Team • YouTube', 'Hindi', 'Fun, visual, and interactive lessons for primary students (Class 1 to 5) to build strong basics.', '🌟', 'https://www.youtube.com/@PWLittleChamps'],
  ['Dear Sir Junior', 'Basic Maths, Tables, Tenses & English (1–8)', 'class1to8', 'Foundational Learning • YouTube', 'Hindi', 'Super easy calculation tricks, grammar basics, and spoken English for school students.', '✏️', 'https://www.youtube.com/@DearSir'],

  // SSC (CGL, CHSL, MTS, GD, CPO) - Indian Educators
  ['Gagan Pratap Sir', 'SSC Arithmetic & Advance Mathematics', 'ssc', 'SSC Maths Educator • YouTube', 'Hindi', 'Complete SSC CGL/CHSL/CPO Maths marathons, TCS PYQ sheets, and fast calculation methods.', '➗', 'https://www.youtube.com/@GaganPratapMaths'],
  ['Aditya Ranjan Sir (Rankers Gurukul)', 'SSC Maths, Reasoning & Complete Batches', 'ssc', 'Excise Inspector & Educator • Rankers Gurukul', 'Hindi', '60 Days 60 Marathon series, Brahmastra formula revision, and zero-to-hero SSC Maths.', '🏆', 'https://www.youtube.com/@RankersGurukulOfficial'],
  ['Abhinay Sharma Sir', 'SSC CGL Tier-1 & Tier-2 Maths', 'ssc', 'Founder, Abhinay Maths • YouTube', 'Hindi', 'Deep conceptual Maths, Geometry, Trigonometry, and Algebra lectures free on YouTube.', '📊', 'https://www.youtube.com/@AbhinayMaths'],
  ['Parmar Sir (Parmar SSC)', 'SSC GK / GS, Polity, History, Geo & Current Affairs', 'ssc', 'SSC GS Specialist • YouTube', 'Hindi', 'High-yield SSC PYQ Series, Static GK, Polity, History, and Science tailored for TCS pattern.', '🌍', 'https://www.youtube.com/@parmarssc'],
  ['Neetu Singh Ma\'am (KD Live)', 'SSC English Grammar, Vocab & Comprehension', 'ssc', 'Founder, KD Campus • YouTube', 'Hindi', 'Foundational English grammar rules, Plinth to Paramount concepts, and SSC Tier-2 practice.', '📕', 'https://www.youtube.com/@KDLive'],
  ['Rani Ma\'am (English With Rani Mam)', 'SSC English Vocab, Cloze Test & Grammar', 'ssc', 'Senior English Educator • YouTube', 'Hindi', 'Complete A-to-Z English grammar batch, 60 Important Rules, idioms, and cloze test tricks.', '📝', 'https://www.youtube.com/@EnglishWithRaniMam'],
  ['SSC Wallah (PW)', 'SSC CGL, CHSL, MTS & GD Complete Free Prep', 'ssc', 'PW SSC Faculty • YouTube', 'Hindi', 'Free full-length marathons for Maths, English, Reasoning, and GK/GS for all SSC exams.', '🏛️', 'https://www.youtube.com/@SSCWallahPW'],

  // UP Police (UPPP Constable, SI, Radio Operator) - Indian Educators
  ['Ankit Bhati Sir & Naveen Sir (RWA)', 'UP Police Hindi, GS, Maths & Reasoning', 'uppp', 'Founder, Rojgar with Ankit • YouTube', 'Hindi', 'India’s top UP Police Constable & UPSI free marathon batches, Gagar Mein Sagar series & mock tests.', '👮', 'https://www.youtube.com/@RojgarwithAnkit'],
  ['Vivek Sir (Exampur)', 'UP Police Hindi, UP GK, Moolvidhi & GS', 'uppp', 'Founder, Exampur • YouTube', 'Hindi', 'Specialized UP Police Hindi grammar, UP Special GK, Constitution, and Moolvidhi classes.', '⚖️', 'https://www.youtube.com/@Exampur__Official'],
  ['UP Exams Wallah (PW)', 'UP Police Constable, UPSI & UPSSSC Prep', 'uppp', 'PW State Exams Team • YouTube', 'Hindi', 'Structured free UP Police playlists covering Hindi, Reasoning, Numerical Ability, and UP GK.', '🛡️', 'https://www.youtube.com/@UPExamsWallah'],
  ['Satyam Sir (MD Classes)', 'UP Police Maths, Reasoning & Practice Sets', 'uppp', 'MD Classes • YouTube', 'Hindi', 'Topic-wise UP Police Maths, Reasoning shortcuts, and daily expected question sets.', '🎯', 'https://www.youtube.com/@MDClasses'],

  // Railway (RRB NTPC, Group D, ALP, Technician) - Indian Educators
  ['Khan Sir (Khan GS Research Centre)', 'Railway GS, GK, History, Polity & Geography', 'railway', 'Founder, Khan GS Research Centre • YouTube', 'Hindi', 'Easy, relatable GS/GK, Indian Polity, History, Map & Current Affairs for Railway NTPC & Group D.', '🌏', 'https://www.youtube.com/@khangsresearchcentre1685'],
  ['Sahil Khandelwal Sir', 'Railway NTPC, Group D & ALP Maths', 'railway', 'Quick Tricks by Sahil Sir • YouTube', 'Hindi', 'Catch The Math (CTM) daily sets, Railway PYQ Maths marathons, and quick calculation tricks.', '🚆', 'https://www.youtube.com/@QuickTricksBySahilSir'],
  ['Neeraj Jangid Sir (Science Magnet)', 'Railway Physics, Chemistry & Biology', 'railway', 'Founder, Science Magnet • YouTube', 'Hindi', 'NCERT + Railway PYQ General Science marathons, numericals, and visual animations.', '🧲', 'https://www.youtube.com/@ScienceMagnet'],
  ['SK Jha Sir', 'Railway Science, Basic Engineering & Trade', 'railway', 'Patna Railway Mentor • YouTube', 'Hindi', 'Specialized RRB ALP, Technician, NTPC & Group D Science, Numerical & Technical classes.', '🔧', 'https://www.youtube.com/@SK_Jha_Sir'],
  ['Vipin Yadav Sir (Maths Masti)', 'Railway Maths & Reasoning Tricks', 'railway', 'Maths Masti • YouTube', 'Hindi', 'Desi-style easy Maths and Reasoning shortcuts popular with Railway & Police aspirants.', '🧮', 'https://www.youtube.com/@mathsmasti']
];

// Format: [subjectName, teacherName, category, branch, language, duration_type, duration_label, title, description, video_url, tags]
const VIDEO_SEEDS = [
  // Medical (MBBS)
  ['Medical Science', 'Johari MBBS', 'medical', 'Anatomy', 'Hindi', 'playlist', 'Full MBBS Playlist',
    'Complete Human Anatomy Video Series (Upper Limb, Thorax, Abdomen & Neuro)',
    'Easy diagrams, bone markings, and prof exam oriented Anatomy lectures by Johari MBBS.',
    'https://www.youtube.com/@JohariMBBS/playlists', 'anatomy, mbbs, medical, hindi'],
  ['Medical Science', 'Dr. Mohit Sheoran (Essentials of Medical Science)', 'medical', 'Physiology & Pathology', 'Hindi', 'playlist', 'Full Subject Series',
    'Essentials of Medical Science — Anatomy, Pathology & Microbiology Complete Series',
    'Chapter-wise MBBS lectures with crisp notes flow for university exams.',
    'https://www.youtube.com/@EssentialsofMedicalScience/playlists', 'pathology, microbiology, anatomy, mbbs'],
  ['Medical Science', 'Dr. Priyanka Sachdev (MedLive)', 'medical', 'Pharmacology & FMT', 'Hindi', 'marathon', 'Rapid Revision Marathons',
    'Pharmacology, Pathology & FMT High-Yield Marathons (MedLive)',
    'Mnemonic-rich rapid revision marathons for MBBS profs, FMGE, and NEET PG.',
    'https://www.youtube.com/@MedLiveByDrPriyanka/streams', 'pharmacology, fmt, pathology, medical'],
  ['Medical Science', 'Brainless Medicos', 'medical', 'Medicine, Surgery & OBG', 'English', 'playlist', 'Clinical Prof Series',
    'Clinical Medicine, Surgery, OBG & Pediatrics Prof Revision',
    'Concise high-yield revision for final-year MBBS clinical subjects.',
    'https://www.youtube.com/@BrainlessMedicos/playlists', 'medicine, surgery, obg, pediatrics, clinical'],

  // NEET UG
  ['NEET UG', 'Alakh Pandey (Physics Wallah)', 'neet', 'NEET Physics', 'Hindi', 'playlist', 'Full Foundation Series',
    'NEET Physics Complete Foundation Lectures by Alakh Pandey Sir',
    'Electrostatics, Mechanics, Optics, and Modern Physics taught from zero to NEET level.',
    'https://www.youtube.com/@PhysicsWallah/playlists', 'neet, physics, alakh-pandey'],
  ['NEET UG', 'PW NEET Wallah Team', 'neet', 'NEET Physics & Chemistry', 'Hindi', 'marathon', '8h+ Maha Marathons',
    'NEET UG Complete Physics & Chemistry One-Shot Maha Marathons',
    'Full syllabus NCERT + PYQ marathons by PW NEET Wallah faculty.',
    'https://www.youtube.com/@PW-NEETWallah/streams', 'neet, marathon, physics, chemistry'],
  ['NEET UG', 'Garima Goel', 'neet', 'NEET Biology', 'Hindi', 'marathon', 'NCERT Line-by-Line',
    'Complete NEET Biology NCERT Line-by-Line Marathon (Botany & Zoology)',
    'High-yield NCERT highlights, diagrams, and 360/360 biology revision.',
    'https://www.youtube.com/@GarimaGoelBiology/streams', 'neet, biology, botany, zoology, ncert'],
  ['NEET UG', 'Seep Pahuja (Unacademy NEET)', 'neet', 'NEET Zoology & Botany', 'Hindi', 'long_class', '5h+ One-Shots',
    'NEET Biology Complete Genetics, Human Physiology & Ecology One-Shots',
    'Detailed conceptual Biology marathons and assertion-reason practice.',
    'https://www.youtube.com/@UnacademyNEET/streams', 'neet, zoology, genetics, physiology'],

  // JEE (Mains & Advanced)
  ['JEE (Mains & Adv)', 'Ashish Arora (Physics Galaxy)', 'jee', 'JEE Physics', 'English', 'playlist', 'Concept Checklists',
    'Physics Galaxy — Complete JEE Main & Advanced Revision Checklists',
    'Fastest and deepest Physics revision checklists and illustration series by Ashish Arora Sir.',
    'https://www.youtube.com/@physicsgalaxyworld/playlists', 'jee, physics, ashish-arora'],
  ['JEE (Mains & Adv)', 'Mohit Tyagi (Competishun)', 'jee', 'JEE Mathematics', 'Hindi', 'playlist', 'Full IIT-JEE Course',
    'Complete IIT-JEE Mathematics, Physics & Chemistry Theory Playlists',
    'Full-length rigorous JEE Main + Advanced lectures from basic to Olympiad level.',
    'https://www.youtube.com/@MohitTyagi/playlists', 'jee, maths, calculus, algebra, competishun'],
  ['JEE (Mains & Adv)', 'Sakshi Vora & Nishant Vora (Vora Classes)', 'jee', 'JEE Chemistry & Maths', 'Hindi', 'one_shot', 'JEE One-Shots',
    'JEE Buland & Bounceback — Complete Chemistry & Maths One-Shots',
    'NCERT + PYQ focused one-shot classes for Organic, Inorganic, Physical Chemistry & Maths.',
    'https://www.youtube.com/@voraclasses/streams', 'jee, chemistry, maths, vora-classes'],
  ['JEE (Mains & Adv)', 'PW JEE Wallah Faculty', 'jee', 'JEE Manzil Marathons', 'Hindi', 'marathon', '7h+ Manzil Marathons',
    'JEE Main Manzil Series — Complete Class 11 & 12 PCM Marathons',
    'Chapter-by-chapter 6–9 hour live marathons with 5-year JEE Main PYQs.',
    'https://www.youtube.com/@PW-JEEWallah/streams', 'jee, manzil, physics, chemistry, maths'],

  // Boards (Class 9-12)
  ['Board Classes (9–12)', 'Shobhit Nirwan', 'boards', 'Class 10 & 12 Strategy', 'Hindi', 'one_shot', 'Board Marathons',
    'Class 10 & 12 Science, Maths & Board Exam Paper Strategy',
    'NCERT important questions, free notes, and 95%+ board exam action plan.',
    'https://www.youtube.com/@ShobhitNirwan17/videos', 'boards, class-10, class-12, strategy'],
  ['Board Classes (9–12)', 'Roshni Mukherjee (LearnoHub)', 'boards', 'Class 11–12 PCMB', 'Hindi', 'playlist', 'Free Full Syllabus',
    'Class 11 & 12 Physics, Chemistry, Maths & Biology Complete NCERT Series',
    'Clear board-level derivations, numericals, and sample paper solutions.',
    'https://www.youtube.com/@LearnoHubClass1112/playlists', 'class-11, class-12, boards, physics, chemistry'],
  ['Board Classes (9–12)', 'Dear Sir (Prashant & Anshu)', 'boards', 'Class 9–12 English & Maths', 'Hindi', 'long_class', 'Grammar & Maths Tricks',
    'Class 9–12 Complete English Grammar, Writing Skills & Board Maths',
    'Tenses, Modals, Active-Passive, Letter Writing, and Class 10 Maths shortcuts.',
    'https://www.youtube.com/@DearSir/playlists', 'english, grammar, maths, boards'],
  ['Board Classes (9–12)', 'Magnet Brains Educators', 'boards', 'Class 9–12 All Subjects', 'English', 'playlist', '100% Free Course',
    'Magnet Brains — Class 9 to 12 Complete Free CBSE / NCERT Lectures',
    'Full syllabus chapter explanations, NCERT solutions, and one-shot revisions.',
    'https://www.youtube.com/@MagnetBrainsEducation/playlists', 'cbse, ncert, boards, free'],

  // Arts & Humanities
  ['Arts & Humanities', 'Digraj Singh Rajput', 'arts', 'History, Civics & Geo', 'Hindi', 'marathon', 'Full SST Marathons',
    'Complete History, Political Science, Geography & Economics Marathons',
    'Most loved Indian SST & Humanities marathons with mind maps and PYQs.',
    'https://www.youtube.com/@DigrajSinghRajput214/streams', 'arts, sst, history, polity, geography'],
  ['Arts & Humanities', 'Simran Sahni', 'arts', 'Class 11–12 Humanities', 'Hindi', 'playlist', 'Humanities One-Shots',
    'Class 11 & 12 Political Science, History & English Humanities Batch',
    'Full chapter one-shots, handwritten notes, and CBSE board important questions.',
    'https://www.youtube.com/@SimranSahni/playlists', 'arts, humanities, pol-science, history'],
  ['Arts & Humanities', 'Eklavya Study Point', 'arts', 'Class 11–12 & BA Arts', 'Hindi', 'playlist', 'Hindi Medium Arts',
    'Class 11–12 & BA Arts — History, Political Science, Geography & Hindi',
    'Complete Hindi-medium Humanities & BA programme video lectures.',
    'https://www.youtube.com/@EklavyaStudyPoint/playlists', 'arts, ba, hindi-medium, history, sociology'],
  ['Arts & Humanities', 'Twin Bros', 'arts', 'Humanities & CUET Arts', 'English', 'one_shot', 'NCERT + CUET',
    'Class 11–12 Humanities & CUET Domain Subjects Complete Series',
    'Political Science, Psychology, Sociology, History, and Economics NCERT marathons.',
    'https://www.youtube.com/@TwinBros/playlists', 'arts, cuet, psychology, sociology, polity'],

  // Class 1 to 8
  ['Class 1 to 8', 'LearnoHub Class 6–8', 'class1to8', 'Class 6–8 Maths & Science', 'English', 'playlist', 'NCERT Class 6–8',
    'Class 6, 7 & 8 Science and Mathematics Complete NCERT Video Course',
    'Visual chapter explanations and exercise solutions for middle school students.',
    'https://www.youtube.com/@LearnoHubClass678/playlists', 'class-6, class-7, class-8, science, maths'],
  ['Class 1 to 8', 'Magnet Brains Hindi Medium', 'class1to8', 'Class 1–8 All Subjects', 'Hindi', 'playlist', 'Class 1–8 Hindi Medium',
    'Class 1 to 8 NCERT Maths, Science, Hindi, English & Social Science',
    'Complete free Hindi-medium school classes for Classes 1 through 8.',
    'https://www.youtube.com/@MagnetBrainsHindiMedium/playlists', 'class-1-to-8, ncert, hindi-medium'],
  ['Class 1 to 8', 'PW Little Champs', 'class1to8', 'Class 1–5 Foundation', 'Hindi', 'playlist', 'Primary Fun Classes',
    'Class 1 to 5 Maths, English, Science & General Knowledge Foundation',
    'Interactive and easy-to-understand junior classes for primary kids.',
    'https://www.youtube.com/@PWLittleChamps/playlists', 'class-1-to-5, primary, foundation'],
  ['Class 1 to 8', 'Dear Sir Junior', 'class1to8', 'Basic Maths & English', 'Hindi', 'one_shot', 'Basics Made Easy',
    'Basic Maths, Multiplication Tricks, Tenses & Spoken English (Class 1–8)',
    'Strong foundational arithmetic and English grammar made simple.',
    'https://www.youtube.com/@DearSir/videos', 'basic-maths, english-grammar, class-1-to-8'],

  // SSC (CGL, CHSL, MTS, GD)
  ['SSC Exams', 'Gagan Pratap Sir', 'ssc', 'SSC Maths', 'Hindi', 'marathon', '8h+ Maths Marathons',
    'SSC CGL / CHSL / CPO Complete Arithmetic & Advance Maths Marathons',
    'TCS latest pattern questions, Geometry, Mensuration, Algebra, and calculation hacks.',
    'https://www.youtube.com/@GaganPratapMaths/streams', 'ssc, cgl, chsl, maths, gagan-pratap'],
  ['SSC Exams', 'Aditya Ranjan Sir (Rankers Gurukul)', 'ssc', 'SSC Maths & Reasoning', 'Hindi', 'playlist', '60 Days 60 Marathon',
    '60 Days 60 Marathon Complete SSC Maths & Reasoning Batch',
    'Free complete SSC CGL/CHSL/GD batch from basics to Mains level.',
    'https://www.youtube.com/@RankersGurukulOfficial/playlists', 'ssc, aditya-ranjan, maths, reasoning'],
  ['SSC Exams', 'Parmar Sir (Parmar SSC)', 'ssc', 'SSC GK / GS', 'Hindi', 'playlist', 'SSC GK PYQ Series',
    'SSC Complete GK / GS — Polity, History, Geography, Economics & Static GK',
    'High-yield TCS pattern General Awareness series trusted by SSC toppers.',
    'https://www.youtube.com/@parmarssc/playlists', 'ssc, gk, gs, parmar-ssc, polity'],
  ['SSC Exams', 'Neetu Singh Ma\'am (KD Live)', 'ssc', 'SSC English Grammar', 'Hindi', 'playlist', 'English Grammar & Vocab',
    'Complete SSC English Grammar & Vocabulary by Neetu Singh Ma\'am',
    'Plinth-to-Paramount grammar rules, error spotting, and vocabulary practice.',
    'https://www.youtube.com/@KDLive/playlists', 'ssc, english, neetu-singh, grammar'],
  ['SSC Exams', 'Rani Ma\'am (English With Rani Mam)', 'ssc', 'SSC English Practice', 'Hindi', 'marathon', '60 Grammar Rules',
    'A-to-Z English Batch, 60 Important Rules & Cloze Test Marathon',
    'Complete free English grammar, idioms, one-word substitution & comprehension.',
    'https://www.youtube.com/@EnglishWithRaniMam/playlists', 'ssc, english, rani-mam, vocab'],

  // UP Police (UPPP)
  ['UP Police (UPPP)', 'Ankit Bhati Sir & Naveen Sir (RWA)', 'uppp', 'UP Police Complete', 'Hindi', 'marathon', 'Gagar Mein Sagar',
    'UP Police Constable & UPSI — Gagar Mein Sagar Complete Marathons',
    'Hindi, GS, UP GK, Maths, and Reasoning complete free marathon classes by RWA.',
    'https://www.youtube.com/@RojgarwithAnkit/streams', 'up-police, uppp, rwa, ankit-bhati, hindi'],
  ['UP Police (UPPP)', 'Vivek Sir (Exampur)', 'uppp', 'Hindi, UP GK & Moolvidhi', 'Hindi', 'marathon', 'UP Police Special',
    'UP Police Hindi Grammar, UP Special GK & Moolvidhi Marathon',
    'Complete UP Police Constable/SI Hindi, Constitution & Moolvidhi classes.',
    'https://www.youtube.com/@Exampur__Official/streams', 'up-police, uppp, exampur, hindi, moolvidhi'],
  ['UP Police (UPPP)', 'UP Exams Wallah (PW)', 'uppp', 'UPPP & UPSSSC', 'Hindi', 'playlist', 'Free Batch Playlists',
    'UP Police Constable & SI Complete Subject-Wise Free Batch',
    'Daily classes for Hindi, Reasoning, Numerical Ability, and UP GK.',
    'https://www.youtube.com/@UPExamsWallah/playlists', 'up-police, uppp, pw, upsssc'],
  ['UP Police (UPPP)', 'Satyam Sir (MD Classes)', 'uppp', 'UPPP Maths & Practice', 'Hindi', 'playlist', 'Practice & PYQ Sets',
    'UP Police Maths, Reasoning & Previous Year Paper Solution Series',
    'Fast problem solving and expected mock question sets for UPPP.',
    'https://www.youtube.com/@MDClasses/playlists', 'up-police, uppp, maths, md-classes'],

  // Railway (NTPC & Group D)
  ['Railway NTPC', 'Khan Sir (Khan GS Research Centre)', 'railway', 'Railway GS & GK', 'Hindi', 'playlist', 'GS / Map / Polity',
    'Khan Sir — General Studies, Indian Map, History, Polity & Science',
    'Famous simplified GS/GK classes for Railway NTPC, Group D, SSC, and State Exams.',
    'https://www.youtube.com/@khangsresearchcentre1685/videos', 'railway, ntpc, gs, gk, khan-sir'],
  ['Railway NTPC', 'Sahil Khandelwal Sir', 'railway', 'Railway Maths (CTM)', 'Hindi', 'playlist', 'Catch The Math',
    'Railway NTPC, Group D & ALP Complete Maths (Quick Tricks by Sahil Sir)',
    'Chapter-wise Railway Maths, PYQs, and daily Catch The Math practice sets.',
    'https://www.youtube.com/@QuickTricksBySahilSir/playlists', 'railway, ntpc, maths, sahil-sir'],
  ['Railway NTPC', 'Neeraj Jangid Sir (Science Magnet)', 'railway', 'Railway Science', 'Hindi', 'marathon', 'General Science Marathon',
    'Railway NTPC / ALP / Group D Complete Physics, Chemistry & Biology',
    'NCERT + Railway PYQ science marathons with animations and numericals.',
    'https://www.youtube.com/@ScienceMagnet/streams', 'railway, science, biology, physics, chemistry'],
  ['Railway NTPC', 'SK Jha Sir', 'railway', 'ALP / NTPC Science & Tech', 'Hindi', 'playlist', 'Science & Numericals',
    'Railway ALP, Technician, NTPC & Group D Science & Numerical Series',
    'Exam-focused Physics numericals, Chemistry, and Basic Science & Engineering.',
    'https://www.youtube.com/@SK_Jha_Sir/playlists', 'railway, alp, ntpc, science, sk-jha'],
  ['Railway NTPC', 'Vipin Yadav Sir (Maths Masti)', 'railway', 'Maths & Reasoning Tricks', 'Hindi', 'playlist', 'Tricky Maths',
    'Railway Group D & NTPC Maths & Reasoning Short Tricks',
    'Easy step-by-step arithmetic and reasoning tricks in Hindi.',
    'https://www.youtube.com/@mathsmasti/playlists', 'railway, maths, reasoning, maths-masti']
];

const MATERIAL_SEEDS = [
  ['NEET UG', 'Garima Goel', 'note', 'NEET UG Complete Syllabus, Weightage & Free Teacher Guide',
    `# NEET UG Free Study Roadmap (720 Marks)

## Exam Pattern
- **Physics:** 45 Questions (180 Marks)
- **Chemistry:** 45 Questions (180 Marks)
- **Biology (Botany + Zoology):** 90 Questions (360 Marks)

## Best Free Indian Teachers Included
- **Physics & Chem:** Alakh Pandey (Physics Wallah), Competition Wallah
- **Biology:** Garima Goel (NCERT Line-by-Line), Seep Pahuja (Unacademy NEET), PW NEET Wallah

## Daily Strategy
1. Read NCERT Biology line by line (every diagram & summary box).
2. Solve last 15 years NEET PYQs after each chapter.`,
    '', 'neet, syllabus, roadmap, biology, physics, chemistry', 'reading', 1],

  ['JEE (Mains & Adv)', 'Mohit Tyagi (Competishun)', 'note', 'JEE Main & Advanced Syllabus & High-Yield Chapters',
    `# JEE (Mains & Advanced) Complete Roadmap

## Core Subjects
- **Physics:** Mechanics, Electrostatics, Current Electricity, Magnetism, Optics, Modern Physics (Ashish Arora / PW JEE Wallah).
- **Chemistry:** Physical, Organic (GOC, Carbonyls, Biomolecules), Inorganic NCERT (Sakshi Vora / Mohit Tyagi).
- **Mathematics:** Calculus, Coordinate Geometry, Vectors & 3D, Algebra (Mohit Tyagi / Nishant Vora).

## Tip
Finish NCERT Chemistry + 5 Years JEE Main PYQs first before moving to Advanced sheets.`,
    '', 'jee, iit, mains, advanced, pcm', 'to_read', 1],

  ['Arts & Humanities', 'Digraj Singh Rajput', 'note', 'Arts & Humanities (Class 11–12 / BA / CUET) Subject Guide',
    `# Arts & Humanities Complete Study Guide

## Core Subjects Covered
- **History:** Ancient, Medieval, Modern Indian & World History
- **Political Science:** Indian Constitution, Contemporary World Politics
- **Geography:** Physical Geography, Human Geography & India Maps
- **Economics / Sociology / Psychology:** NCERT & CUET Domain Prep

## Free Indian Teachers on StudyVolet
- Digraj Singh Rajput, Simran Sahni, Eklavya Study Point, Twin Bros.`,
    '', 'arts, humanities, history, polity, geography, cuet', 'to_read', 0],

  ['Class 1 to 8', 'LearnoHub Class 6–8', 'note', 'Class 1 to 8 NCERT Foundation & Basic Skills Guide',
    `# Class 1 to 8 Complete School Guide

## Classes 1–5 (Primary Foundation)
- Basic Addition, Subtraction, Multiplication Tables (1–20), Fractions
- English Reading, Phonics, Basic Grammar & Environmental Studies (PW Little Champs / Magnet Brains)

## Classes 6–8 (Middle School NCERT)
- **Mathematics:** Integers, Algebraic Expressions, Mensuration, Geometry
- **Science:** Physics, Chemistry & Biology NCERT chapters (LearnoHub Class 6–8 / Magnet Brains Hindi Medium)`,
    '', 'class-1-to-8, ncert, school, basics', 'to_read', 0],

  ['SSC Exams', 'Gagan Pratap Sir', 'note', 'SSC CGL, CHSL, MTS & GD Complete Exam & Teacher Guide',
    `# SSC Exams (CGL / CHSL / CPO / MTS / GD) Complete Guide

## 4 Core Sections
1. **Quantitative Aptitude (Maths):** Gagan Pratap Sir, Aditya Ranjan Sir, Abhinay Sharma Sir
2. **English Comprehension:** Neetu Singh Ma'am (KD Live), Rani Ma'am (English With Rani Mam)
3. **General Awareness (GS/GK):** Parmar Sir (Parmar SSC), Khan Sir
4. **Reasoning:** Rankers Gurukul, SSC Wallah

## Key Focus
Practice TCS PYQs (2019–2025) with timed sectional mocks.`,
    '', 'ssc, cgl, chsl, mts, gd, govt-exams', 'reading', 1],

  ['UP Police (UPPP)', 'Ankit Bhati Sir & Naveen Sir (RWA)', 'note', 'UP Police (UPPP Constable & SI) Syllabus & Free Batch Guide',
    `# UP Police (UPPP) Complete Syllabus & Strategy

## Exam Sections
- **General Hindi (सामान्य हिंदी):** वर्णमाला, संधि, समास, रस, छंद, अलंकार, मुहावरे, रचनाएँ (Naveen Sir RWA / Vivek Sir Exampur)
- **General Knowledge & UP GK:** UP History, Districts, Polity, Moolvidhi (UPSI), Current Affairs
- **Numerical & Mental Ability (Maths):** Percentage, Profit-Loss, Time & Work, Mensuration
- **Reasoning (तर्कशक्ति):** Coding-Decoding, Series, Blood Relation, Venn Diagram

## Best Free Series
Watch **Gagar Mein Sagar (RWA)** & **UP Exams Wallah** marathons.`,
    '', 'up-police, uppp, upsi, hindi, up-gk', 'reading', 1],

  ['Railway NTPC', 'Khan Sir (Khan GS Research Centre)', 'note', 'Railway NTPC, Group D & ALP Complete Syllabus & Teacher Guide',
    `# Railway (RRB NTPC / Group D / ALP) Complete Guide

## Core Subjects
1. **General Science (Physics, Chem, Bio):** Neeraj Jangid Sir (Science Magnet), SK Jha Sir
2. **Mathematics:** Sahil Khandelwal Sir (Quick Tricks), Vipin Yadav Sir (Maths Masti)
3. **General Awareness / GS:** Khan Sir (Khan GS Research Centre)
4. **General Intelligence & Reasoning:** Daily PYQ practice sets

## Must-Do
Cover NCERT Class 9–10 Science completely for Railway CBT-1 & CBT-2.`,
    '', 'railway, ntpc, group-d, alp, science, gs', 'reading', 1]
];

const LIVE_SEEDS = [
  ['SSC Exams', 'Aditya Ranjan Sir (Rankers Gurukul)', 'SSC CGL / CHSL Maths & Strategy Live Class',
    'Free YouTube live practice & marathon classes for SSC aspirants.',
    'https://www.youtube.com/@RankersGurukulOfficial/streams', 'Daily • Evening IST', 'upcoming'],
  ['UP Police (UPPP)', 'Ankit Bhati Sir & Naveen Sir (RWA)', 'UP Police Constable & SI Live Practice Batch',
    'Daily Hindi, GS, Maths & Reasoning practice sessions on Rojgar with Ankit.',
    'https://www.youtube.com/@RojgarwithAnkit/streams', 'Daily • 8:00 PM IST', 'upcoming'],
  ['Railway NTPC', 'Sahil Khandelwal Sir', 'Railway NTPC & Group D — Catch The Math Live',
    'Daily Railway Maths PYQ practice and shortcut session.',
    'https://www.youtube.com/@QuickTricksBySahilSir/streams', 'Daily • 9:00 PM IST', 'upcoming'],
  ['NEET UG', 'PW NEET Wallah Team', 'NEET UG Complete Revision & Doubt Session',
    'Free live NEET Physics, Chemistry & Biology marathon sessions.',
    'https://www.youtube.com/@PW-NEETWallah/streams', 'Daily • 6:00 PM IST', 'upcoming']
];

module.exports = {
  SUBJECT_SEEDS,
  TEACHER_SEEDS,
  VIDEO_SEEDS,
  MATERIAL_SEEDS,
  LIVE_SEEDS
};
