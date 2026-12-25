import { PrismaClient } from "@prisma/client";

try {
  process.loadEnvFile(".env");
} catch {
  // .env optional when env vars are injected
}

const connectionUrl =
  process.env.DIRECT_MIGRATION_URL ?? process.env.DATABASE_URL;

const prisma = new PrismaClient(
  connectionUrl ? { datasources: { db: { url: connectionUrl } } } : undefined
);

const SCHOLARSHIPS = [
  {
    externalId: "sch-tg-epass-postmatric",
    titleEn: "Telangana ePASS Intermediate & Post-Matric Scholarship",
    titleTe: "తెలంగాణ ePASS ఇంటర్మీడియట్ & పోస్ట్-మెట్రిక్ స్కాలర్‌షిప్",
    sponsor: "Government of Telangana — Dept. of Social / BC / Tribal / Minority Welfare",
    states: ["TG"],
    level: "Class 11–12 (Inter) & B.Tech",
    awardTerms: "Tuition fee reimbursement (RTF) + monthly maintenance allowance (MTF)",
    eligibility: "Telangana Intermediate (Class 11–12) & EAPCET convenor-quota students; SC/ST/BC/EBC/Minority within state income limits.",
    documents: ["Bonafide Certificate", "SSC Memo", "Income Certificate", "Caste Certificate", "Aadhaar", "Bank Passbook"],
    deadlineKind: "ROLLING",
    closesAt: null,
    applicationUrl: "https://telanganaepass.cgg.gov.in",
    sourceTitle: "Telangana ePASS Official Portal",
    sourceUrl: "https://telanganaepass.cgg.gov.in",
    rightsBasis: "Official Government Public Notice",
  },
  {
    externalId: "sch-ap-jnanabhumi-vidya-deevena",
    titleEn: "AP Jnanabhumi Intermediate & Post-Matric Scholarship",
    titleTe: "AP జ్ఞానభూమి ఇంటర్మీడియట్ & పోస్ట్-మెట్రిక్ స్కాలర్‌షిప్",
    sponsor: "Government of Andhra Pradesh — Social Welfare Department",
    states: ["AP"],
    level: "Class 11–12 (Inter) & B.Tech",
    awardTerms: "Full/partial tuition fee reimbursement + hostel & mess allowance",
    eligibility: "Andhra Pradesh Intermediate (Class 11–12) & AP EAPCET students from eligible AP households meeting income & attendance criteria.",
    documents: ["SSC Memo", "Income Certificate", "Aadhaar", "Bank Passbook", "Admission Proof"],
    deadlineKind: "ROLLING",
    closesAt: null,
    applicationUrl: "https://jnanabhumi.ap.gov.in",
    sourceTitle: "AP Jnanabhumi Official Portal",
    sourceUrl: "https://jnanabhumi.ap.gov.in",
    rightsBasis: "Official Government Public Notice",
  },
  {
    externalId: "sch-dst-inspire-she",
    titleEn: "DST INSPIRE Scholarship (SHE) — Top 1% Class 12 Science",
    titleTe: "DST INSPIRE స్కాలర్‌షిప్ — ఇంటర్ సైన్స్ టాప్ 1% విద్యార్థులకు",
    sponsor: "Department of Science & Technology (DST), Govt. of India",
    states: ["AP", "TG", "NATIONAL"],
    level: "Class 12 Pass → B.Sc / Integrated M.Sc",
    awardTerms: "₹80,000 per annum (₹60,000 cash + ₹20,000 summer research mentorship)",
    eligibility: "Students in the top 1% of Class 12 Board Exams (AP/TS Inter) or JEE/NEET top rankers pursuing natural & basic sciences.",
    documents: ["Class 12 Board Marks Memo", "Endorsement Certificate", "Aadhaar", "SBI Bank Passbook"],
    deadlineKind: "ROLLING",
    closesAt: null,
    applicationUrl: "https://online-inspire.gov.in",
    sourceTitle: "DST INSPIRE Official Portal",
    sourceUrl: "https://online-inspire.gov.in",
    rightsBasis: "Official Government Science Scheme",
  },
  {
    externalId: "sch-hdfc-parivartan-ecss",
    titleEn: "HDFC Bank Parivartan's ECSS Programme (Class 11–12 & UG)",
    titleTe: "HDFC బ్యాంక్ పరివర్తన్ ECSS స్కాలర్‌షిప్ (ఇంటర్ & డిగ్రీ)",
    sponsor: "HDFC Bank Parivartan",
    states: ["AP", "TG", "NATIONAL"],
    level: "Class 11–12 (Inter) & Undergraduate",
    awardTerms: "₹15,000 – ₹18,000 (Class 11–12) / up to ₹50,000 (UG)",
    eligibility: "Indian students in Class 11–12 or UG with ≥55% in previous exam and annual family income ≤ ₹2.5 lakh.",
    documents: ["Previous Marksheet", "Income Proof", "School/College ID", "Bank Passbook"],
    deadlineKind: "ROLLING",
    closesAt: null,
    applicationUrl: "https://www.buddy4study.com/page/hdfc-bank-parivartans-ecss-programme",
    sourceTitle: "HDFC Bank Parivartan / Buddy4Study",
    sourceUrl: "https://www.buddy4study.com/page/hdfc-bank-parivartans-ecss-programme",
    rightsBasis: "Official CSR Scholarship Listing",
  },
  {
    externalId: "sch-nsp-csss-pm-usp",
    titleEn: "PM-USP Central Sector Scheme of Scholarship (After Class 12)",
    titleTe: "PM-USP కేంద్ర రంగ స్కాలర్‌షిప్ పథకం (ఇంటర్ తర్వాత)",
    sponsor: "Ministry of Education, Govt. of India (NSP)",
    states: ["AP", "TG", "NATIONAL"],
    level: "Class 12 → 1st Year B.Tech / UG",
    awardTerms: "₹12,000/year (Years 1–3) and ₹20,000/year (Year 4)",
    eligibility: "Students above 80th percentile in Class 12 Board Exam (AP/TS Inter) joining regular UG/B.Tech; parental income ≤ ₹4.5 lakh/year.",
    documents: ["Class 12 Marks Memo", "Income Certificate", "Aadhaar", "Bonafide Certificate"],
    deadlineKind: "FIXED",
    closesAt: new Date("2027-10-31T18:29:00Z"),
    applicationUrl: "https://scholarships.gov.in",
    sourceTitle: "Ministry of Education / NSP",
    sourceUrl: "https://scholarships.gov.in",
    rightsBasis: "Official Government Public Scheme",
  },
  {
    externalId: "sch-nsp-aicte-pragati",
    titleEn: "AICTE Pragati Scholarship for Girl Students (Post-EAPCET B.Tech)",
    titleTe: "AICTE ప్రగతి బాలికల స్కాలర్‌షిప్ (B.Tech మొదటి సంవత్సరం)",
    sponsor: "AICTE / National Scholarship Portal (NSP)",
    states: ["AP", "TG", "NATIONAL"],
    level: "Post-EAPCET (1st Year B.Tech)",
    awardTerms: "₹50,000 per annum for up to 4 years of technical degree study",
    eligibility: "Girl students joining 1st year of AICTE-approved B.Tech after EAPCET; family income ≤ ₹8 lakh/year (max 2 girls/family).",
    documents: ["10th & 12th Marksheets", "Admission Letter", "Family Income Certificate", "Aadhaar", "Bank Account"],
    deadlineKind: "FIXED",
    closesAt: new Date("2027-10-31T18:29:00Z"),
    applicationUrl: "https://scholarships.gov.in",
    sourceTitle: "National Scholarship Portal (NSP)",
    sourceUrl: "https://scholarships.gov.in",
    rightsBasis: "Official AICTE / NSP Public Scheme",
  },
  {
    externalId: "sch-reliance-foundation-ug",
    titleEn: "Reliance Foundation Undergraduate Scholarship (Post-EAPCET)",
    titleTe: "రిలయన్స్ ఫౌండేషన్ అండర్ గ్రాడ్యుయేట్ స్కాలర్‌షిప్",
    sponsor: "Reliance Foundation",
    states: ["AP", "TG", "NATIONAL"],
    level: "Post-EAPCET (1st Year B.Tech / UG)",
    awardTerms: "Up to ₹2,00,000 over the duration of the degree + mentorship",
    eligibility: "1st-year UG Indian students with ≥60% in Class 12 and household income < ₹15 lakh/year (online aptitude test).",
    documents: ["Class 10 & 12 Marksheets", "Bonafide / Fee Receipt", "Income Proof", "Aadhaar"],
    deadlineKind: "FIXED",
    closesAt: new Date("2027-10-15T18:29:00Z"),
    applicationUrl: "https://www.scholarships.reliancefoundation.org",
    sourceTitle: "Reliance Foundation Scholarships Portal",
    sourceUrl: "https://www.scholarships.reliancefoundation.org",
    rightsBasis: "Official Foundation Scholarship Notice",
  },
  {
    externalId: "sch-ongc-foundation",
    titleEn: "ONGC Foundation Scholarship (Post-EAPCET Engineering)",
    titleTe: "ONGC ఫౌండేషన్ ఇంజనీరింగ్ స్కాలర్‌షిప్",
    sponsor: "ONGC Foundation",
    states: ["AP", "TG", "NATIONAL"],
    level: "Post-EAPCET (1st Year B.Tech)",
    awardTerms: "₹48,000 per annum (₹4,000/month)",
    eligibility: "1st-year Engineering students with ≥60% in Class 12; category-wise income limits apply.",
    documents: ["12th Marksheet", "Income Certificate", "Caste/EWS Certificate", "College Verification Form"],
    deadlineKind: "ROLLING",
    closesAt: null,
    applicationUrl: "https://ongcscholar.org",
    sourceTitle: "ONGC Foundation Official Portal",
    sourceUrl: "https://ongcscholar.org",
    rightsBasis: "Official PSU CSR Scholarship Notice",
  },
];

const EVENTS = [
  {
    externalId: "evt-nptel-iit-madras-stem",
    titleEn: "NPTEL (IIT Madras) — Free Coding, AI & Core Engineering Tracks",
    titleTe: "NPTEL (IIT మద్రాస్) — ఉచిత కోడింగ్, AI మరియు ఇంజనీరింగ్ కోర్సులు",
    organizer: "NPTEL / IIT Madras & IISc",
    type: "Course & Workshop",
    tags: ["Coding", "AI & Data Science", "Mathematics", "Electronics"],
    ageRules: "Open to Class 11–12 & B.Tech students",
    mode: "ONLINE",
    district: null,
    venue: "SWAYAM / NPTEL Online Portal",
    startsAt: new Date("2027-01-18T04:30:00Z"),
    endsAt: new Date("2027-04-30T12:30:00Z"),
    feeTerms: "Free to learn & watch (optional proctored exam fee)",
    registrationUrl: "https://onlinecourses.nptel.ac.in",
    sourceTitle: "NPTEL Official Portal",
    sourceUrl: "https://onlinecourses.nptel.ac.in",
    rightsBasis: "Official Public Academic Portal",
  },
  {
    externalId: "evt-isro-iirs-outreach",
    titleEn: "ISRO IIRS — Space Science, Remote Sensing & GIS Outreach Program",
    titleTe: "ISRO IIRS — అంతరిక్ష శాస్త్రం మరియు రిమోట్ సెన్సింగ్ వర్క్‌షాప్",
    organizer: "Indian Institute of Remote Sensing (ISRO)",
    type: "Workshop",
    tags: ["Space & Physics", "Robotics", "AI & Data Science"],
    ageRules: "Open to High School & Undergraduate STEM students",
    mode: "ONLINE",
    district: null,
    venue: "IIRS ISRO Live E-Learning",
    startsAt: new Date("2027-02-05T09:30:00Z"),
    endsAt: new Date("2027-02-28T11:30:00Z"),
    feeTerms: "Free (Official e-certificate on attendance)",
    registrationUrl: "https://elearning.iirs.gov.in",
    sourceTitle: "IIRS ISRO Outreach Portal",
    sourceUrl: "https://elearning.iirs.gov.in",
    rightsBasis: "Official Government STEM Outreach",
  },
  {
    externalId: "evt-eyantra-iitb-robotics",
    titleEn: "IOQM & INMO — Indian Mathematical Olympiad (Class 8–12)",
    titleTe: "IOQM & INMO — భారత గణిత ఒలింపియాడ్ (ఇంటర్ విద్యార్థులకు)",
    organizer: "Mathematics Teachers' Association (MTA) & HBCSE",
    type: "Olympiad",
    tags: ["Mathematics", "Problem Solving"],
    ageRules: "Open to Class 8–12 / Intermediate students",
    mode: "IN_PERSON",
    district: "Hyderabad",
    venue: "AP & Telangana Exam Centres",
    startsAt: new Date("2027-09-05T04:30:00Z"),
    endsAt: new Date("2027-09-05T07:30:00Z"),
    feeTerms: "Nominal registration fee via school/centre",
    registrationUrl: "https://www.mtai.org.in",
    sourceTitle: "MTA India Olympiad Portal",
    sourceUrl: "https://www.mtai.org.in",
    rightsBasis: "Official National Olympiad Notice",
  },
  {
    externalId: "evt-sih-national-hackathon",
    titleEn: "IAPT NSEP & NSEC — National Physics & Chemistry Olympiads (Class 11–12)",
    titleTe: "IAPT NSEP & NSEC — జాతీయ భౌతిక & రసాయన శాస్త్ర ఒలింపియాడ్",
    organizer: "Indian Association of Physics Teachers (IAPT) & HBCSE",
    type: "Olympiad",
    tags: ["Space & Physics", "Chemistry", "Mathematics"],
    ageRules: "Open to Class 11–12 / Intermediate MPC students",
    mode: "IN_PERSON",
    district: "Hyderabad",
    venue: "Registered Inter Colleges across AP & TG",
    startsAt: new Date("2027-11-21T03:00:00Z"),
    endsAt: new Date("2027-11-21T07:30:00Z"),
    feeTerms: "₹200 per subject via IAPT centre",
    registrationUrl: "https://www.iapt.org.in",
    sourceTitle: "IAPT Official Olympiad Portal",
    sourceUrl: "https://www.iapt.org.in",
    rightsBasis: "Official National Olympiad Notice",
  },
  {
    externalId: "evt-iiith-outreach-ai-robotics",
    titleEn: "IIIT Hyderabad — Student Tech Outreach & Research Showcase",
    titleTe: "IIIT హైదరాబాద్ — విద్యార్థి టెక్ మరియు రీసెర్చ్ షోకేస్",
    organizer: "IIIT Hyderabad",
    type: "Seminar",
    tags: ["AI & Data Science", "Robotics", "Coding", "Mathematics"],
    ageRules: "Open to EAPCET / Inter & B.Tech aspirants",
    mode: "HYBRID",
    district: "Hyderabad",
    venue: "IIIT Hyderabad Campus, Gachibowli",
    startsAt: new Date("2027-03-28T04:30:00Z"),
    endsAt: new Date("2027-03-28T11:30:00Z"),
    feeTerms: "Free academic outreach",
    registrationUrl: "https://www.iiit.ac.in",
    sourceTitle: "IIIT Hyderabad Official Portal",
    sourceUrl: "https://www.iiit.ac.in",
    rightsBasis: "Official University Portal",
  },
  {
    externalId: "evt-codechef-starters-india",
    titleEn: "CodeChef Starters — Weekly Competitive Programming Contests",
    titleTe: "CodeChef స్టార్టర్స్ — వీక్లీ కోడింగ్ పోటీలు",
    organizer: "CodeChef",
    type: "Competition",
    tags: ["Coding", "Mathematics"],
    ageRules: "Open to all high school & college coders",
    mode: "ONLINE",
    district: null,
    venue: "Online Rated Contest Platform",
    startsAt: new Date("2027-01-27T14:30:00Z"),
    endsAt: new Date("2027-06-30T16:30:00Z"),
    feeTerms: "Free participation",
    registrationUrl: "https://www.codechef.com",
    sourceTitle: "CodeChef Official Contests",
    sourceUrl: "https://www.codechef.com",
    rightsBasis: "Official Public Contest Portal",
  },
];

async function main() {
  for (const s of SCHOLARSHIPS) {
    await prisma.scholarship.upsert({
      where: { externalId: s.externalId },
      create: {
        ...s,
        verifiedAt: new Date("2026-12-25T00:00:00Z"),
        status: "PUBLISHED",
        isSample: false,
      },
      update: {
        ...s,
        verifiedAt: new Date("2026-12-25T00:00:00Z"),
        status: "PUBLISHED",
        isSample: false,
      },
    });
  }
  console.log(`Upserted ${SCHOLARSHIPS.length} verified scholarships.`);

  await prisma.eventListing.deleteMany({
    where: {
      externalId: {
        in: ["evt-thub-hyderabad-innovators", "evt-gdg-hyd-vijayawada-meetups"],
      },
    },
  });

  for (const e of EVENTS) {
    await prisma.eventListing.upsert({
      where: { externalId: e.externalId },
      create: {
        ...e,
        timezone: "Asia/Kolkata",
        verifiedAt: new Date("2026-12-25T00:00:00Z"),
        status: "PUBLISHED",
        isSample: false,
        isCanceled: false,
      },
      update: {
        ...e,
        timezone: "Asia/Kolkata",
        verifiedAt: new Date("2026-12-25T00:00:00Z"),
        status: "PUBLISHED",
        isSample: false,
        isCanceled: false,
      },
    });
  }
  console.log(`Upserted ${EVENTS.length} verified events & workshops.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
