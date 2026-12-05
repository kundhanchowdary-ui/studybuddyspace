export const SITE_URL = "https://studybuddyspace.com";

export const SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "English",
  "Computer Science",
  "History",
  "Economics",
] as const;

export const CLASSES = [
  "Class 9",
  "Class 10",
  "Class 11",
  "Class 12",
  "College Year 1",
  "College Year 2",
  "College Year 3+",
  "Postgraduate",
] as const;

export const BOARDS = [
  "CBSE",
  "ICSE",
  "ISC",
  "State Board",
  "IB / IGCSE",
  "JEE",
  "NEET",
  "University / Autonomous",
  "Other",
] as const;

export const TARGET_EXAMS = [
  "Board Exams",
  "University Semester Exams",
  "JEE Main / Advanced",
  "NEET UG",
  "CUET",
  "EAMCET / State CET",
  "GATE",
  "CAT / MBA",
  "CA / CS / CMA",
  "UPSC / Civil Services",
  "SAT / AP",
  "General Skill Building",
] as const;

export const SENIOR_STREAMS = [
  "MPC (Mathematics, Physics, Chemistry)",
  "PCM + CS (Physics, Chemistry, Mathematics, Computer Science)",
  "BiPC (Biology, Physics, Chemistry)",
  "PCB + Biotech / Psych (Physics, Chemistry, Biology)",
  "PCMB (Physics, Chemistry, Mathematics, Biology)",
  "MEC (Mathematics, Economics, Commerce)",
  "CEC (Civics, Economics, Commerce)",
  "HEC (History, Economics, Civics)",
  "Commerce with Applied/Core Maths",
  "Commerce without Maths",
  "Arts / Humanities",
] as const;

export const COLLEGE_COURSES = [
  "CSE (Computer Science and Engineering)",
  "IT (Information Technology)",
  "AI & ML (Artificial Intelligence and Machine Learning)",
  "DS (Data Science and Engineering)",
  "Cyber Security (B.Tech / B.E. Cyber Security)",
  "ECE (Electronics and Communication Engineering)",
  "EEE (Electrical and Electronics Engineering)",
  "MECH (Mechanical Engineering)",
  "CIVIL (Civil Engineering)",
  "CHEM (Chemical Engineering)",
  "AERO (Aerospace Engineering)",
  "BIOTECH (Biotechnology Engineering)",
  "BCA (Bachelor of Computer Applications)",
  "MCA (Master of Computer Applications)",
  "B.Sc CS / IT (Bachelor of Science in Computer Science)",
  "B.Sc PCM (Bachelor of Science — Physics, Chemistry, Maths)",
  "B.Sc Life Sciences / Microbiology / Biotechnology",
  "MBBS (Bachelor of Medicine and Bachelor of Surgery)",
  "BDS (Bachelor of Dental Surgery)",
  "B.Pharm (Bachelor of Pharmacy)",
  "B.Sc Nursing (Bachelor of Science in Nursing)",
  "B.Com (Bachelor of Commerce)",
  "BBA (Bachelor of Business Administration)",
  "MBA (Master of Business Administration)",
  "CA / CS / CMA (Chartered Accountancy & Finance)",
  "BA (Bachelor of Arts — Humanities & Social Sciences)",
  "B.Arch (Bachelor of Architecture)",
  "LLB / BA LLB (Bachelor of Laws)",
  "B.Des (Bachelor of Design)",
] as const;

const JUNIOR_SUBJECTS = [
  "Mathematics",
  "Science (Physics, Chemistry, Biology)",
  "Physics",
  "Chemistry",
  "Biology",
  "English",
  "Social Studies (History, Geography, Civics, Economics)",
  "Computer Applications / IT",
  "Second Language (Hindi / Regional / Sanskrit / French)",
];

const STREAM_SUBJECTS: Record<string, string[]> = {
  "MPC (Mathematics, Physics, Chemistry)": [
    "Mathematics",
    "Physics",
    "Chemistry",
    "English",
    "Sanskrit / Second Language",
    "Computer Science",
  ],
  "PCM + CS (Physics, Chemistry, Mathematics, Computer Science)": [
    "Physics",
    "Chemistry",
    "Mathematics",
    "Computer Science (Python / SQL)",
    "English",
    "Physical Education",
  ],
  "BiPC (Biology, Physics, Chemistry)": [
    "Botany",
    "Zoology",
    "Biology",
    "Physics",
    "Chemistry",
    "English",
    "Sanskrit / Second Language",
  ],
  "PCB + Biotech / Psych (Physics, Chemistry, Biology)": [
    "Physics",
    "Chemistry",
    "Biology",
    "Biotechnology",
    "Psychology",
    "English",
  ],
  "PCMB (Physics, Chemistry, Mathematics, Biology)": [
    "Physics",
    "Chemistry",
    "Mathematics",
    "Biology",
    "English",
  ],
  "MEC (Mathematics, Economics, Commerce)": [
    "Mathematics",
    "Economics",
    "Commerce / Business Studies",
    "Accountancy",
    "English",
  ],
  "CEC (Civics, Economics, Commerce)": [
    "Civics / Political Science",
    "Economics",
    "Commerce / Business Studies",
    "Accountancy",
    "English",
  ],
  "HEC (History, Economics, Civics)": [
    "History",
    "Economics",
    "Civics / Political Science",
    "English",
    "Geography / Sociology",
  ],
  "Commerce with Applied/Core Maths": [
    "Accountancy",
    "Business Studies",
    "Economics",
    "Applied / Core Mathematics",
    "English",
    "Informatics Practices",
  ],
  "Commerce without Maths": [
    "Accountancy",
    "Business Studies",
    "Economics",
    "Entrepreneurship",
    "English",
    "Legal Studies / IP",
  ],
  "Arts / Humanities": [
    "History",
    "Political Science",
    "Economics",
    "Geography",
    "Psychology",
    "Sociology",
    "English Literature",
  ],
};

const COURSE_SUBJECTS: Record<string, string[]> = {
  "CSE (Computer Science and Engineering)": [
    "Data Structures & Algorithms",
    "Operating Systems",
    "Database Management Systems (DBMS)",
    "Computer Networks",
    "Discrete Mathematics",
    "Object-Oriented Programming",
    "Compiler Design & Automata",
    "Software Engineering",
  ],
  "IT (Information Technology)": [
    "Data Structures & Algorithms",
    "Web Technologies",
    "Database Management Systems",
    "Computer Networks & Security",
    "Operating Systems",
    "Cloud Computing",
    "Software Engineering",
  ],
  "AI & ML (Artificial Intelligence and Machine Learning)": [
    "Linear Algebra & Probability",
    "Machine Learning",
    "Deep Learning & Neural Networks",
    "Data Structures & Algorithms",
    "Natural Language Processing",
    "Computer Vision",
    "Python for Data Science",
  ],
  "DS (Data Science and Engineering)": [
    "Probability & Statistics",
    "Data Structures & Algorithms",
    "SQL & NoSQL Databases",
    "Machine Learning",
    "Data Visualization",
    "Big Data Analytics",
    "Linear Algebra",
  ],
  "Cyber Security (B.Tech / B.E. Cyber Security)": [
    "Computer Networks",
    "Cryptography & Network Security",
    "Operating Systems",
    "Ethical Hacking & Forensics",
    "Web Application Security",
    "Discrete Mathematics",
  ],
  "ECE (Electronics and Communication Engineering)": [
    "Analog Electronic Circuits",
    "Digital Logic Design",
    "Signals & Systems",
    "Microprocessors & Microcontrollers",
    "Control Systems",
    "VLSI Design",
    "Communication Systems",
    "Engineering Mathematics",
  ],
  "EEE (Electrical and Electronics Engineering)": [
    "Circuit Theory",
    "Electrical Machines",
    "Power Systems",
    "Control Systems",
    "Power Electronics",
    "Analog & Digital Electronics",
    "Engineering Mathematics",
  ],
  "MECH (Mechanical Engineering)": [
    "Engineering Mechanics",
    "Thermodynamics",
    "Strength of Materials",
    "Fluid Mechanics",
    "Theory of Machines",
    "Manufacturing Processes",
    "Heat & Mass Transfer",
    "CAD / CAM",
  ],
  "CIVIL (Civil Engineering)": [
    "Engineering Mechanics",
    "Strength of Materials",
    "Structural Analysis",
    "Geotechnical Engineering",
    "Fluid Mechanics & Hydraulics",
    "Surveying",
    "Transportation & Environmental Engg",
  ],
  "CHEM (Chemical Engineering)": [
    "Chemical Process Calculations",
    "Fluid Mechanics",
    "Chemical Engineering Thermodynamics",
    "Mass & Heat Transfer",
    "Chemical Reaction Engineering",
    "Process Control",
  ],
  "AERO (Aerospace Engineering)": [
    "Aerodynamics",
    "Flight Mechanics",
    "Aerospace Propulsion",
    "Aircraft Structures",
    "Thermodynamics",
    "Control & Guidance",
  ],
  "BIOTECH (Biotechnology Engineering)": [
    "Biochemistry",
    "Cell & Molecular Biology",
    "Microbiology",
    "Genetic Engineering",
    "Bioprocess Engineering",
    "Immunology",
  ],
  "BCA (Bachelor of Computer Applications)": [
    "Programming in C / C++ / Java",
    "Data Structures",
    "Database Management Systems",
    "Web Development",
    "Operating Systems",
    "Discrete Mathematics",
  ],
  "MCA (Master of Computer Applications)": [
    "Advanced Data Structures",
    "Full-Stack Engineering",
    "Distributed Systems",
    "Cloud & DevOps",
    "AI & Machine Learning",
    "DBMS Internals",
  ],
  "B.Sc CS / IT (Bachelor of Science in Computer Science)": [
    "Programming & Algorithms",
    "DBMS & SQL",
    "Operating Systems",
    "Computer Networks",
    "Discrete Mathematics",
  ],
  "B.Sc PCM (Bachelor of Science — Physics, Chemistry, Maths)": [
    "Classical & Quantum Physics",
    "Organic & Inorganic Chemistry",
    "Real Analysis & Linear Algebra",
    "Differential Equations",
  ],
  "B.Sc Life Sciences / Microbiology / Biotechnology": [
    "Microbiology",
    "Genetics & Molecular Biology",
    "Biochemistry",
    "Botany & Zoology",
    "Immunology",
  ],
  "MBBS (Bachelor of Medicine and Bachelor of Surgery)": [
    "Human Anatomy",
    "Physiology",
    "Biochemistry",
    "Pathology",
    "Pharmacology",
    "Microbiology",
    "Medicine & Surgery",
  ],
  "BDS (Bachelor of Dental Surgery)": [
    "Dental Anatomy & Histology",
    "General Anatomy & Physiology",
    "Oral Pathology",
    "Pharmacology",
    "Prosthodontics & Orthodontics",
  ],
  "B.Pharm (Bachelor of Pharmacy)": [
    "Pharmaceutics",
    "Pharmaceutical Chemistry",
    "Pharmacology",
    "Pharmacognosy",
    "Human Anatomy & Physiology",
  ],
  "B.Sc Nursing (Bachelor of Science in Nursing)": [
    "Anatomy & Physiology",
    "Nursing Foundations",
    "Microbiology",
    "Pharmacology & Pathology",
    "Medical-Surgical Nursing",
  ],
  "B.Com (Bachelor of Commerce)": [
    "Financial Accounting",
    "Corporate Accounting",
    "Business Economics",
    "Cost & Management Accounting",
    "Business Law & Taxation",
  ],
  "BBA (Bachelor of Business Administration)": [
    "Principles of Management",
    "Marketing Management",
    "Financial Management",
    "Human Resource Management",
    "Business Analytics",
    "Business Economics",
  ],
  "MBA (Master of Business Administration)": [
    "Corporate Finance",
    "Strategic Management",
    "Marketing & Brand Strategy",
    "Operations & Supply Chain",
    "Organizational Behavior",
    "Managerial Economics",
  ],
  "CA / CS / CMA (Chartered Accountancy & Finance)": [
    "Accounting & Financial Reporting",
    "Corporate & Other Laws",
    "Direct & Indirect Taxation (GST)",
    "Cost & Management Accounting",
    "Auditing & Assurance",
    "Financial Management",
  ],
  "BA (Bachelor of Arts — Humanities & Social Sciences)": [
    "History",
    "Political Science",
    "Economics",
    "Sociology",
    "Psychology",
    "English Literature",
  ],
  "B.Arch (Bachelor of Architecture)": [
    "Architectural Design Studio",
    "Building Construction & Materials",
    "History of Architecture",
    "Structural Mechanics",
    "Urban & Environmental Design",
  ],
  "LLB / BA LLB (Bachelor of Laws)": [
    "Constitutional Law",
    "Law of Contracts",
    "Criminal Law (BNS / IPC)",
    "Tort Law",
    "Jurisprudence",
    "Corporate & Property Law",
  ],
  "B.Des (Bachelor of Design)": [
    "Design Thinking & Foundations",
    "Typography & Visual Systems",
    "UI / UX & Interaction Design",
    "Industrial / Product Prototyping",
    "Color & Form Studies",
  ],
};

export type ClassCategory = "junior" | "senior" | "college" | "none";

export function getClassCategory(classLevel?: string | null): ClassCategory {
  if (!classLevel) return "none";
  if (classLevel === "Class 9" || classLevel === "Class 10") return "junior";
  if (classLevel === "Class 11" || classLevel === "Class 12") return "senior";
  return "college";
}

export function getStreamsOrCoursesForClass(classLevel?: string | null): readonly string[] {
  const cat = getClassCategory(classLevel);
  if (cat === "senior") return SENIOR_STREAMS;
  if (cat === "college") return COLLEGE_COURSES;
  return [];
}

export function getSubjectsForCurriculum(
  classLevel?: string | null,
  streamOrCourse?: string | null,
): string[] {
  const cat = getClassCategory(classLevel);
  if (cat === "junior") return JUNIOR_SUBJECTS;
  if (cat === "senior") {
    if (streamOrCourse && STREAM_SUBJECTS[streamOrCourse]) {
      return STREAM_SUBJECTS[streamOrCourse];
    }
    return [...SUBJECTS];
  }
  if (cat === "college") {
    if (streamOrCourse && COURSE_SUBJECTS[streamOrCourse]) {
      return COURSE_SUBJECTS[streamOrCourse];
    }
    return [
      "Core Engineering / Major I",
      "Mathematics & Analytical Methods",
      "Data Structures / Computing",
      "Communication & Technical Writing",
    ];
  }
  return [...SUBJECTS];
}

export const TIMER_PRESETS = [
  { id: "classic", label: "25m / 5m", focusMinutes: 25, breakMinutes: 5 },
  { id: "deep", label: "50m / 10m", focusMinutes: 50, breakMinutes: 10 },
  { id: "quick", label: "15m / 5m", focusMinutes: 15, breakMinutes: 5 },
] as const;

export const ALL_BADGES = [
  {
    code: "first_session",
    name: "First Sprint",
    emoji: "🚀",
    desc: "Complete your first focus session",
  },
  { code: "focus_rookie", name: "Focus Rookie", emoji: "📚", desc: "Study for 10 hours total" },
  { code: "deep_diver", name: "Deep Diver", emoji: "🌊", desc: "Study for 50 hours total" },
  { code: "study_warrior", name: "Study Warrior", emoji: "🔥", desc: "Maintain a 7-day streak" },
  {
    code: "buddy_finder",
    name: "Buddy Finder",
    emoji: "🤝",
    desc: "Help or wave to 5 study buddies",
  },
  {
    code: "note_sharer",
    name: "Note Sharer",
    emoji: "📝",
    desc: "Publish or share a chapter note",
  },
  {
    code: "recall_master",
    name: "Recall Master",
    emoji: "🧠",
    desc: "Complete 25 flashcard reviews",
  },
  {
    code: "chapter_champion",
    name: "Chapter Champion",
    emoji: "🏆",
    desc: "Finish 10 planned study blocks",
  },
] as const;

export const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const ALLOWED_PDF_TYPES = ["application/pdf"] as const;
export const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
export const MAX_PDF_BYTES = 25 * 1024 * 1024;

/** Prevent open redirects by allowing only relative app paths. */
export function getSafeRedirect(target?: string | null, fallback = "/dashboard"): string {
  if (!target || typeof target !== "string") return fallback;
  const trimmed = target.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("://")) {
    return fallback;
  }
  return trimmed;
}

export interface SubjectTone {
  badge: string;
  iconBg: string;
  borderHover: string;
}

const MUTED_TONES: SubjectTone[] = [
  {
    badge:
      "bg-[var(--color-primary)]/10 text-[var(--color-primary)] border-[var(--color-primary)]/20",
    iconBg: "bg-[var(--color-primary)]/10 text-[var(--color-primary)]",
    borderHover: "hover:border-[var(--color-primary)]/35",
  },
  {
    badge: "bg-[var(--accent-teal)]/10 text-[var(--accent-teal)] border-[var(--accent-teal)]/20",
    iconBg: "bg-[var(--accent-teal)]/10 text-[var(--accent-teal)]",
    borderHover: "hover:border-[var(--accent-teal)]/35",
  },
  {
    badge: "bg-[var(--accent-ai)]/10 text-[var(--accent-ai)] border-[var(--accent-ai)]/20",
    iconBg: "bg-[var(--accent-ai)]/10 text-[var(--accent-ai)]",
    borderHover: "hover:border-[var(--accent-ai)]/35",
  },
  {
    badge:
      "bg-[var(--accent-streak)]/12 text-[var(--accent-streak)] border-[var(--accent-streak)]/25",
    iconBg: "bg-[var(--accent-streak)]/12 text-[var(--accent-streak)]",
    borderHover: "hover:border-[var(--accent-streak)]/35",
  },
  {
    badge: "bg-[var(--accent-sky)]/10 text-[var(--accent-sky)] border-[var(--accent-sky)]/20",
    iconBg: "bg-[var(--accent-sky)]/10 text-[var(--accent-sky)]",
    borderHover: "hover:border-[var(--accent-sky)]/35",
  },
  {
    badge: "bg-[var(--accent-coral)]/10 text-[var(--accent-coral)] border-[var(--accent-coral)]/20",
    iconBg: "bg-[var(--accent-coral)]/10 text-[var(--accent-coral)]",
    borderHover: "hover:border-[var(--accent-coral)]/35",
  },
];

/** Deterministic calm Light Studio accent tone per study subject. */
export function getSubjectTone(subject: string): SubjectTone {
  const s = subject.toLowerCase();
  if (s.includes("phys") || s.includes("circuit") || s.includes("mech") || s.includes("civil")) {
    return MUTED_TONES[0];
  }
  if (
    s.includes("chem") ||
    s.includes("bio") ||
    s.includes("anat") ||
    s.includes("botan") ||
    s.includes("zool")
  ) {
    return MUTED_TONES[1];
  }
  if (s.includes("math") || s.includes("alg") || s.includes("prob") || s.includes("calc")) {
    return MUTED_TONES[2];
  }
  if (
    s.includes("econ") ||
    s.includes("comm") ||
    s.includes("acc") ||
    s.includes("tax") ||
    s.includes("fin")
  ) {
    return MUTED_TONES[3];
  }
  if (
    s.includes("comp") ||
    s.includes("data") ||
    s.includes("soft") ||
    s.includes("oper") ||
    s.includes("net") ||
    s.includes("ai")
  ) {
    return MUTED_TONES[4];
  }
  let hash = 0;
  for (let i = 0; i < subject.length; i += 1) {
    hash = (hash * 31 + subject.charCodeAt(i)) >>> 0;
  }
  return MUTED_TONES[hash % MUTED_TONES.length];
}
