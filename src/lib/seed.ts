/**
 * Seed the database with initial executives on first run.
 * Called at startup from server page/route handlers.
 * Now fully async (TiDB).
 */
import { countExecutives, createExecutive } from "@/lib/db";
import type { ExecutiveInput } from "@/types/portfolio";

const COLLEGE_NAME = "Al Azhar College of Engineering and Technology";

const INITIAL_EXECUTIVES: ExecutiveInput[] = [
  {
    slug: "mashood",
    fullName: "Mashood P M",
    designation: "Volunteer Secretary",
    collegeName: COLLEGE_NAME,
    department: "Computer Science & Engineering",
    semester: "S7",
    flagshipName: "Tech for Society",
    flagshipLogoUrl: "/logos/flagship-tech.svg",
    bio: "Leading NSS Unit 635's student executive initiatives with a focus on civic technology, digital literacy drives, and community-oriented engineering outreach across Thodupuzha.",
    instagramUrl: "https://instagram.com",
    linkedinUrl: "https://linkedin.com",
    whatsapp: "919000000001",
    phone: "+919000000001",
    status: "published",
    achievements: [
      {
        title: "Best Volunteer Secretary Recognition",
        description:
          "Recognized at the APJ Abdul Kalam Technological University NSS cell regional conclave for unit coordination and digital record-keeping.",
        dateOrYear: "2025",
      },
      {
        title: "District Digital Literacy Camp Lead",
        description:
          "Coordinated 45 student volunteers to train 180 senior citizens on safe digital banking and e-governance services.",
        dateOrYear: "2024",
      },
    ],
  },
  {
    slug: "fathima-nasrin",
    fullName: "Fathima Nasrin K",
    designation: "Joint Secretary",
    collegeName: COLLEGE_NAME,
    department: "Electronics & Communication Engineering",
    semester: "S7",
    flagshipName: "Punarjani",
    flagshipLogoUrl: "/logos/flagship-punarjani.svg",
    bio: "Coordinating campus-to-community rehabilitation projects and hospital equipment restoration drives under the flagship Punarjani initiative.",
    instagramUrl: "https://instagram.com",
    linkedinUrl: "https://linkedin.com",
    whatsapp: "919000000002",
    status: "published",
    achievements: [
      {
        title: "Punarjani Taluk Hospital Drive",
        description:
          "Led a 7-day biomedical and furniture restoration camp restoring 60+ hospital beds and wheelchairs.",
        dateOrYear: "2025",
      },
    ],
  },
  {
    slug: "arjun-menon",
    fullName: "Arjun S Menon",
    designation: "Program Coordinator",
    collegeName: COLLEGE_NAME,
    department: "Mechanical Engineering",
    semester: "S7",
    flagshipName: "Energy Conservation Cell",
    flagshipLogoUrl: "/logos/flagship-energy.svg",
    bio: "Committed to rural energy audits, solar awareness workshops, and sustainable engineering practices among engineering undergraduates.",
    linkedinUrl: "https://linkedin.com",
    phone: "+919000000003",
    status: "published",
    achievements: [
      {
        title: "Urja Kiran Energy Audit Award",
        description:
          "Completed household energy conservation surveys across 250 homes in Perumpillichira panchayat.",
        dateOrYear: "2025",
      },
    ],
  },
  {
    slug: "aysha-rahman",
    fullName: "Aysha Rahman",
    designation: "Treasurer",
    collegeName: COLLEGE_NAME,
    department: "Civil Engineering",
    semester: "S5",
    flagshipName: "Haritha Campus",
    flagshipLogoUrl: "/logos/flagship-haritha.svg",
    bio: "Managing transparent unit fund allocation and green campus auditing while mentoring first-year NSS volunteers.",
    instagramUrl: "https://instagram.com",
    whatsapp: "919000000004",
    status: "published",
    achievements: [
      {
        title: "Zero-Waste Campus Certification",
        description:
          "Spearheaded segregation stations and plastic-free audit protocol across academic blocks.",
        dateOrYear: "2025",
      },
    ],
  },
  {
    slug: "muhammed-salman",
    fullName: "Muhammed Salman",
    designation: "Blood Cell Coordinator",
    collegeName: COLLEGE_NAME,
    department: "Electrical & Electronics Engineering",
    semester: "S7",
    flagshipName: "Blood Donation Wing",
    flagshipLogoUrl: "/logos/flagship-blood.svg",
    bio: "Organizing emergency donor networks and biannual blood donation camps in partnership with district medical colleges.",
    whatsapp: "919000000005",
    phone: "+919000000005",
    status: "published",
    achievements: [
      {
        title: "200+ Units Blood Drive Milestone",
        description: "Coordinated emergency donor registry and mega campus donation drive.",
        dateOrYear: "2025",
      },
    ],
  },
  {
    slug: "sneha-thomas",
    fullName: "Sneha Mariam Thomas",
    designation: "Documentation Head",
    collegeName: COLLEGE_NAME,
    department: "Computer Science & Engineering",
    semester: "S5",
    flagshipName: "Tech for Society",
    flagshipLogoUrl: "/logos/flagship-tech.svg",
    bio: "Archiving unit impact reports, annual special camp chronicles, and volunteer service hour registries.",
    linkedinUrl: "https://linkedin.com",
    instagramUrl: "https://instagram.com",
    status: "published",
    achievements: [
      {
        title: "Best Annual Report Compilation",
        description: "Compiled the 2024–25 NSS Unit 635 impact dossier with verified outreach metrics.",
        dateOrYear: "2025",
      },
    ],
  },
  {
    slug: "amal-krishnan",
    fullName: "Amal Krishnan",
    designation: "Media & Design Lead",
    collegeName: COLLEGE_NAME,
    department: "Computer Science & Engineering",
    semester: "S5",
    flagshipName: "Tech for Society",
    flagshipLogoUrl: "/logos/flagship-tech.svg",
    bio: "Shaping visual storytelling, awareness campaign graphics, and civic outreach documentation for NSS Unit 635.",
    instagramUrl: "https://instagram.com",
    linkedinUrl: "https://linkedin.com",
    status: "published",
  },
  {
    slug: "hannah-joseph",
    fullName: "Hannah Mariya Joseph",
    designation: "Health & Wellness Coordinator",
    collegeName: COLLEGE_NAME,
    department: "Electronics & Communication Engineering",
    semester: "S5",
    flagshipName: "Arogyam",
    flagshipLogoUrl: "/logos/flagship-arogyam.svg",
    bio: "Facilitating community health screening camps, mental wellness dialogues, and palliative care volunteer visits.",
    instagramUrl: "https://instagram.com",
    whatsapp: "919000000008",
    status: "published",
    achievements: [
      {
        title: "Palliative Care Outreach Fellowship",
        description:
          "Completed 80+ hours of community palliative care support in Idukki district.",
        dateOrYear: "2024",
      },
    ],
  },
  {
    slug: "rishad-ali",
    fullName: "Rishad Ali K",
    designation: "Camp Coordinator",
    collegeName: COLLEGE_NAME,
    department: "Civil Engineering",
    semester: "S7",
    flagshipName: "Punarjani",
    flagshipLogoUrl: "/logos/flagship-punarjani.svg",
    bio: "Planning seven-day special residential camps, community infrastructure restoration, and rural road safety drives.",
    phone: "+919000000009",
    whatsapp: "919000000009",
    status: "published",
  },
  {
    slug: "devika-nair",
    fullName: "Devika R Nair",
    designation: "Women Empowerment Lead",
    collegeName: COLLEGE_NAME,
    department: "Computer Science & Engineering",
    semester: "S5",
    flagshipName: "Arogyam",
    flagshipLogoUrl: "/logos/flagship-arogyam.svg",
    bio: "Advocating menstrual hygiene awareness, self-defense workshops, and women's entrepreneurship mentoring in adopted villages.",
    linkedinUrl: "https://linkedin.com",
    instagramUrl: "https://instagram.com",
    status: "published",
  },
  {
    slug: "nihal-muhammed",
    fullName: "Nihal Muhammed",
    designation: "Energy & Sustainability Lead",
    collegeName: COLLEGE_NAME,
    department: "Electrical & Electronics Engineering",
    semester: "S5",
    flagshipName: "Energy Conservation Cell",
    flagshipLogoUrl: "/logos/flagship-energy.svg",
    bio: "Driving LED bulb repair clinics and renewable energy literacy sessions for local schools.",
    linkedinUrl: "https://linkedin.com",
    whatsapp: "919000000011",
    status: "published",
  },
  {
    slug: "anjali-prakash",
    fullName: "Anjali Prakash",
    designation: "Green Campus Coordinator",
    collegeName: COLLEGE_NAME,
    department: "Civil Engineering",
    semester: "S5",
    flagshipName: "Haritha Campus",
    flagshipLogoUrl: "/logos/flagship-haritha.svg",
    bio: "Leading sapling plantation drives, rainwater harvesting maintenance, and biodiversity mapping across campus.",
    instagramUrl: "https://instagram.com",
    status: "published",
  },
  {
    slug: "adithyan-raj",
    fullName: "Adithyan Raj",
    designation: "Disaster Response Lead",
    collegeName: COLLEGE_NAME,
    department: "Mechanical Engineering",
    semester: "S5",
    flagshipName: "Punarjani",
    flagshipLogoUrl: "/logos/flagship-punarjani.svg",
    bio: "Trained in basic life support and rapid community relief logistics for monsoon preparedness in Idukki.",
    phone: "+919000000013",
    whatsapp: "919000000013",
    status: "published",
  },
  {
    slug: "meera-sebastian",
    fullName: "Meera Sebastian",
    designation: "Community Outreach Coordinator",
    collegeName: COLLEGE_NAME,
    department: "Electronics & Communication Engineering",
    semester: "S3",
    flagshipName: "Arogyam",
    flagshipLogoUrl: "/logos/flagship-arogyam.svg",
    bio: "Building bridge programs between engineering volunteers and local Anganwadis and primary schools.",
    instagramUrl: "https://instagram.com",
    linkedinUrl: "https://linkedin.com",
    status: "published",
  },
  {
    slug: "fahad-abdulla",
    fullName: "Fahad Abdulla",
    designation: "Volunteer Mobilization Lead",
    collegeName: COLLEGE_NAME,
    department: "Mechanical Engineering",
    semester: "S3",
    flagshipName: "Blood Donation Wing",
    flagshipLogoUrl: "/logos/flagship-blood.svg",
    bio: "Coordinating unit attendance, field logistics, and volunteer onboarding for newly enrolled NSS members.",
    whatsapp: "919000000015",
    phone: "+919000000015",
    status: "published",
  },
];

let seedPromise: Promise<void> | null = null;

/** Call once at app start; subsequent calls are no-ops. */
export async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    const counts = await countExecutives();
    if (counts.total === 0) {
      for (const exec of INITIAL_EXECUTIVES) {
        await createExecutive(exec);
      }
    }
  })();
  return seedPromise;
}
