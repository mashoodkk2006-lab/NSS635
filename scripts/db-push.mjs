#!/usr/bin/env node
/**
 * Push schema (and optional seed or SQLite migration) to TiDB.
 *
 * Usage:
 *   npm run db:push                     # Create tables + seed 15 executives if empty
 *   npm run db:push -- --schema-only    # Create tables + default settings only
 *   npm run db:migrate-sqlite           # Push schema + copy local SQLite data to TiDB
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";

function loadEnvFile(filename) {
  const fullPath = path.join(process.cwd(), filename);
  if (!fs.existsSync(fullPath)) return;
  const lines = fs.readFileSync(fullPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(".env");
loadEnvFile(".env.local");

const args = new Set(process.argv.slice(2));
const fromSqlite = args.has("--from-sqlite");
const schemaOnly = args.has("--schema-only");

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error(
    "ERROR: DATABASE_URL is not set.\n" +
      "Add your TiDB Cloud connection string to .env.local, for example:\n" +
      'DATABASE_URL="mysql://USER:PASSWORD@gateway01.region.prod.aws.tidbcloud.com:4000/nss_portfolio?ssl={\\"rejectUnauthorized\\":true}"'
  );
  process.exit(1);
}

function parseDatabaseUrl(url) {
  const parsed = new URL(url);
  const sslParam = parsed.searchParams.get("ssl");
  let ssl = { rejectUnauthorized: true };
  if (sslParam) {
    try {
      ssl = JSON.parse(sslParam);
    } catch {
      // keep default TLS
    }
  }
  return {
    host: parsed.hostname,
    port: parsed.port ? parseInt(parsed.port, 10) : 4000,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.slice(1),
    ssl,
    timezone: "Z",
  };
}

const DEFAULT_IMAGE_CONFIG = JSON.stringify({
  posX: 0,
  posY: 0,
  scale: 1,
  cropX: 0,
  cropY: 0,
  cropWidth: 100,
  cropHeight: 100,
  bgRemoved: false,
});

const COLLEGE_NAME = "Al Azhar College of Engineering and Technology";

const INITIAL_EXECUTIVES = [
  {
    slug: "mashood",
    fullName: "Mashood P M",
    designation: "Volunteer Secretary",
    department: "Computer Science & Engineering",
    semester: "S7",
    flagshipName: "Tech for Society",
    flagshipLogoUrl: "/logos/flagship-tech.svg",
    bio: "Leading NSS Unit 635's student executive initiatives with a focus on civic technology, digital literacy drives, and community-oriented engineering outreach across Thodupuzha.",
    instagramUrl: "https://instagram.com",
    linkedinUrl: "https://linkedin.com",
    whatsapp: "919000000001",
    phone: "+919000000001",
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
    department: "Electronics & Communication Engineering",
    semester: "S7",
    flagshipName: "Punarjani",
    flagshipLogoUrl: "/logos/flagship-punarjani.svg",
    bio: "Coordinating campus-to-community rehabilitation projects and hospital equipment restoration drives under the flagship Punarjani initiative.",
    instagramUrl: "https://instagram.com",
    linkedinUrl: "https://linkedin.com",
    whatsapp: "919000000002",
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
    department: "Mechanical Engineering",
    semester: "S7",
    flagshipName: "Energy Conservation Cell",
    flagshipLogoUrl: "/logos/flagship-energy.svg",
    bio: "Committed to rural energy audits, solar awareness workshops, and sustainable engineering practices among engineering undergraduates.",
    linkedinUrl: "https://linkedin.com",
    phone: "+919000000003",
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
    department: "Civil Engineering",
    semester: "S5",
    flagshipName: "Haritha Campus",
    flagshipLogoUrl: "/logos/flagship-haritha.svg",
    bio: "Managing transparent unit fund allocation and green campus auditing while mentoring first-year NSS volunteers.",
    instagramUrl: "https://instagram.com",
    whatsapp: "919000000004",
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
    department: "Electrical & Electronics Engineering",
    semester: "S7",
    flagshipName: "Blood Donation Wing",
    flagshipLogoUrl: "/logos/flagship-blood.svg",
    bio: "Organizing emergency donor networks and biannual blood donation camps in partnership with district medical colleges.",
    whatsapp: "919000000005",
    phone: "+919000000005",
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
    department: "Computer Science & Engineering",
    semester: "S5",
    flagshipName: "Tech for Society",
    flagshipLogoUrl: "/logos/flagship-tech.svg",
    bio: "Archiving unit impact reports, annual special camp chronicles, and volunteer service hour registries.",
    linkedinUrl: "https://linkedin.com",
    instagramUrl: "https://instagram.com",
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
    department: "Computer Science & Engineering",
    semester: "S5",
    flagshipName: "Tech for Society",
    flagshipLogoUrl: "/logos/flagship-tech.svg",
    bio: "Shaping visual storytelling, awareness campaign graphics, and civic outreach documentation for NSS Unit 635.",
    instagramUrl: "https://instagram.com",
    linkedinUrl: "https://linkedin.com",
  },
  {
    slug: "hannah-joseph",
    fullName: "Hannah Mariya Joseph",
    designation: "Health & Wellness Coordinator",
    department: "Electronics & Communication Engineering",
    semester: "S5",
    flagshipName: "Arogyam",
    flagshipLogoUrl: "/logos/flagship-arogyam.svg",
    bio: "Facilitating community health screening camps, mental wellness dialogues, and palliative care volunteer visits.",
    instagramUrl: "https://instagram.com",
    whatsapp: "919000000008",
    achievements: [
      {
        title: "Palliative Care Outreach Fellowship",
        description: "Completed 80+ hours of community palliative care support in Idukki district.",
        dateOrYear: "2024",
      },
    ],
  },
  {
    slug: "rishad-ali",
    fullName: "Rishad Ali K",
    designation: "Camp Coordinator",
    department: "Civil Engineering",
    semester: "S7",
    flagshipName: "Punarjani",
    flagshipLogoUrl: "/logos/flagship-punarjani.svg",
    bio: "Planning seven-day special residential camps, community infrastructure restoration, and rural road safety drives.",
    phone: "+919000000009",
    whatsapp: "919000000009",
  },
  {
    slug: "devika-nair",
    fullName: "Devika R Nair",
    designation: "Women Empowerment Lead",
    department: "Computer Science & Engineering",
    semester: "S5",
    flagshipName: "Arogyam",
    flagshipLogoUrl: "/logos/flagship-arogyam.svg",
    bio: "Advocating menstrual hygiene awareness, self-defense workshops, and women's entrepreneurship mentoring in adopted villages.",
    linkedinUrl: "https://linkedin.com",
    instagramUrl: "https://instagram.com",
  },
  {
    slug: "nihal-muhammed",
    fullName: "Nihal Muhammed",
    designation: "Energy & Sustainability Lead",
    department: "Electrical & Electronics Engineering",
    semester: "S5",
    flagshipName: "Energy Conservation Cell",
    flagshipLogoUrl: "/logos/flagship-energy.svg",
    bio: "Driving LED bulb repair clinics and renewable energy literacy sessions for local schools.",
    linkedinUrl: "https://linkedin.com",
    whatsapp: "919000000011",
  },
  {
    slug: "anjali-prakash",
    fullName: "Anjali Prakash",
    designation: "Green Campus Coordinator",
    department: "Civil Engineering",
    semester: "S5",
    flagshipName: "Haritha Campus",
    flagshipLogoUrl: "/logos/flagship-haritha.svg",
    bio: "Leading sapling plantation drives, rainwater harvesting maintenance, and biodiversity mapping across campus.",
    instagramUrl: "https://instagram.com",
  },
  {
    slug: "adithyan-raj",
    fullName: "Adithyan Raj",
    designation: "Disaster Response Lead",
    department: "Mechanical Engineering",
    semester: "S5",
    flagshipName: "Punarjani",
    flagshipLogoUrl: "/logos/flagship-punarjani.svg",
    bio: "Trained in basic life support and rapid community relief logistics for monsoon preparedness in Idukki.",
    phone: "+919000000013",
    whatsapp: "919000000013",
  },
  {
    slug: "meera-sebastian",
    fullName: "Meera Sebastian",
    designation: "Community Outreach Coordinator",
    department: "Electronics & Communication Engineering",
    semester: "S3",
    flagshipName: "Arogyam",
    flagshipLogoUrl: "/logos/flagship-arogyam.svg",
    bio: "Building bridge programs between engineering volunteers and local Anganwadis and primary schools.",
    instagramUrl: "https://instagram.com",
    linkedinUrl: "https://linkedin.com",
  },
  {
    slug: "fahad-abdulla",
    fullName: "Fahad Abdulla",
    designation: "Volunteer Mobilization Lead",
    department: "Mechanical Engineering",
    semester: "S3",
    flagshipName: "Blood Donation Wing",
    flagshipLogoUrl: "/logos/flagship-blood.svg",
    bio: "Coordinating unit attendance, field logistics, and volunteer onboarding for newly enrolled NSS members.",
    whatsapp: "919000000015",
    phone: "+919000000015",
  },
];

async function main() {
  const cfg = parseDatabaseUrl(databaseUrl);
  if (!cfg.database) {
    console.error("ERROR: DATABASE_URL must include a database name (e.g. /nss_portfolio).");
    process.exit(1);
  }

  console.log(`Connecting to TiDB at ${cfg.host}:${cfg.port}/${cfg.database} ...`);
  const { database, ...serverCfg } = cfg;
  const conn = await mysql.createConnection(serverCfg);
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database.replace(/`/g, "")}\``);
  await conn.changeUser({ database });

  try {
    console.log("Pushing schema tables (site_settings, executives, achievements)...");
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS site_settings (
        \`key\`       VARCHAR(100) NOT NULL PRIMARY KEY,
        value       TEXT         NOT NULL,
        updated_at  VARCHAR(30)  NOT NULL
      )
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS executives (
        id                 VARCHAR(36)   NOT NULL PRIMARY KEY,
        slug               VARCHAR(120)  NOT NULL UNIQUE,
        full_name          VARCHAR(200)  NOT NULL,
        designation        VARCHAR(200)  NOT NULL,
        college_name       VARCHAR(300)  NOT NULL,
        department         VARCHAR(200)  NOT NULL,
        semester           VARCHAR(50)   DEFAULT NULL,
        flagship_name      VARCHAR(200)  DEFAULT NULL,
        flagship_logo_url  VARCHAR(500)  DEFAULT NULL,
        bio                TEXT          DEFAULT NULL,
        profile_image_url  VARCHAR(500)  DEFAULT NULL,
        original_image_url VARCHAR(500)  DEFAULT NULL,
        image_config       TEXT          NOT NULL,
        phone              VARCHAR(30)   DEFAULT NULL,
        whatsapp           VARCHAR(30)   DEFAULT NULL,
        instagram_url      VARCHAR(500)  DEFAULT NULL,
        linkedin_url       VARCHAR(500)  DEFAULT NULL,
        status             VARCHAR(20)   NOT NULL DEFAULT 'published',
        display_order      INT           NOT NULL DEFAULT 0,
        created_at         VARCHAR(30)   NOT NULL,
        updated_at         VARCHAR(30)   NOT NULL,
        INDEX idx_slug (slug),
        INDEX idx_display_order (display_order)
      )
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS achievements (
        id            VARCHAR(36)  NOT NULL PRIMARY KEY,
        executive_id  VARCHAR(36)  NOT NULL,
        title         VARCHAR(300) NOT NULL,
        description   TEXT         DEFAULT NULL,
        date_or_year  VARCHAR(50)  DEFAULT NULL,
        image_url     VARCHAR(500) DEFAULT NULL,
        sort_order    INT          NOT NULL DEFAULT 0,
        created_at    VARCHAR(30)  NOT NULL,
        CONSTRAINT fk_ach_exec FOREIGN KEY (executive_id)
          REFERENCES executives(id) ON DELETE CASCADE,
        INDEX idx_ach_exec (executive_id, sort_order)
      )
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS uploaded_assets (
        asset_key  VARCHAR(255) NOT NULL PRIMARY KEY,
        mime_type  VARCHAR(100) NOT NULL,
        data       MEDIUMBLOB   NOT NULL,
        created_at VARCHAR(30)  NOT NULL
      )
    `);

    const now = new Date().toISOString();
    const defaults = [
      ["college_logo_url", "/logos/college-alazhar.png"],
      ["nss_logo_url", "/logos/nss-official.png"],
      ["unit_name", "NSS Unit 635"],
      ["college_name_default", COLLEGE_NAME],
    ];
    for (const [k, v] of defaults) {
      await conn.execute(
        `INSERT IGNORE INTO site_settings (\`key\`, value, updated_at) VALUES (?, ?, ?)`,
        [k, v, now]
      );
    }
    console.log("Schema and default settings pushed.");

    if (fromSqlite) {
      const sqlitePath = path.join(process.cwd(), "data", "nss-portfolio.db");
      if (!fs.existsSync(sqlitePath)) {
        console.error(`ERROR: Local SQLite database not found at ${sqlitePath}`);
        process.exit(1);
      }
      const sqlite = process.getBuiltinModule?.("node:sqlite");
      if (!sqlite?.DatabaseSync) {
        console.error("ERROR: Built-in node:sqlite requires Node.js 22+.");
        process.exit(1);
      }

      console.log(`Migrating data from ${sqlitePath} into TiDB...`);
      const sdb = new sqlite.DatabaseSync(sqlitePath);
      const settingsRows = sdb.prepare("SELECT key, value, updated_at FROM site_settings").all();
      for (const row of settingsRows) {
        await conn.execute(
          `INSERT INTO site_settings (\`key\`, value, updated_at) VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = VALUES(updated_at)`,
          [row.key, row.value, row.updated_at]
        );
      }

      const execRows = sdb.prepare("SELECT * FROM executives ORDER BY display_order ASC").all();
      for (const row of execRows) {
        await conn.execute(
          `INSERT INTO executives (
            id, slug, full_name, designation, college_name, department, semester,
            flagship_name, flagship_logo_url, bio, profile_image_url, original_image_url,
            image_config, phone, whatsapp, instagram_url, linkedin_url,
            status, display_order, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            full_name = VALUES(full_name),
            designation = VALUES(designation),
            college_name = VALUES(college_name),
            department = VALUES(department),
            semester = VALUES(semester),
            flagship_name = VALUES(flagship_name),
            flagship_logo_url = VALUES(flagship_logo_url),
            bio = VALUES(bio),
            profile_image_url = VALUES(profile_image_url),
            original_image_url = VALUES(original_image_url),
            image_config = VALUES(image_config),
            phone = VALUES(phone),
            whatsapp = VALUES(whatsapp),
            instagram_url = VALUES(instagram_url),
            linkedin_url = VALUES(linkedin_url),
            status = VALUES(status),
            display_order = VALUES(display_order),
            updated_at = VALUES(updated_at)`,
          [
            row.id, row.slug, row.full_name, row.designation, row.college_name,
            row.department, row.semester ?? null, row.flagship_name ?? null,
            row.flagship_logo_url ?? null, row.bio ?? null,
            row.profile_image_url ?? null, row.original_image_url ?? null,
            row.image_config, row.phone ?? null, row.whatsapp ?? null,
            row.instagram_url ?? null, row.linkedin_url ?? null,
            row.status, row.display_order, row.created_at, row.updated_at,
          ]
        );
      }

      const achRows = sdb.prepare("SELECT * FROM achievements ORDER BY sort_order ASC").all();
      for (const row of achRows) {
        await conn.execute(
          `INSERT INTO achievements (id, executive_id, title, description, date_or_year, image_url, sort_order, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             title = VALUES(title),
             description = VALUES(description),
             date_or_year = VALUES(date_or_year),
             image_url = VALUES(image_url),
             sort_order = VALUES(sort_order)`,
          [
            row.id, row.executive_id, row.title, row.description ?? null,
            row.date_or_year ?? null, row.image_url ?? null, row.sort_order, row.created_at,
          ]
        );
      }

      console.log(
        `Migrated ${settingsRows.length} settings, ${execRows.length} executives, ${achRows.length} achievements.`
      );
    } else if (!schemaOnly) {
      const [countRows] = await conn.execute("SELECT COUNT(*) AS cnt FROM executives");
      const existingCount = Number(countRows[0]?.cnt ?? 0);
      if (existingCount === 0) {
        console.log("Seeding 15 initial NSS Executive profiles...");
        for (const [idx, exec] of INITIAL_EXECUTIVES.entries()) {
          const id = crypto.randomUUID();
          await conn.execute(
            `INSERT INTO executives (
              id, slug, full_name, designation, college_name, department, semester,
              flagship_name, flagship_logo_url, bio, profile_image_url, original_image_url,
              image_config, phone, whatsapp, instagram_url, linkedin_url,
              status, display_order, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, ?, ?, 'published', ?, ?, ?)`,
            [
              id, exec.slug, exec.fullName, exec.designation, COLLEGE_NAME,
              exec.department, exec.semester ?? null, exec.flagshipName ?? null,
              exec.flagshipLogoUrl ?? null, exec.bio ?? null, DEFAULT_IMAGE_CONFIG,
              exec.phone ?? null, exec.whatsapp ?? null,
              exec.instagramUrl ?? null, exec.linkedinUrl ?? null,
              idx + 1, now, now,
            ]
          );

          if (exec.achievements) {
            for (const [aIdx, ach] of exec.achievements.entries()) {
              await conn.execute(
                `INSERT INTO achievements (id, executive_id, title, description, date_or_year, image_url, sort_order, created_at)
                 VALUES (?, ?, ?, ?, ?, NULL, ?, ?)`,
                [
                  crypto.randomUUID(), id, ach.title, ach.description ?? null,
                  ach.dateOrYear ?? null, aIdx, now,
                ]
              );
            }
          }
        }
        console.log("Seeded 15 executives successfully.");
      } else {
        console.log(`Database already contains ${existingCount} executives; skipping seed.`);
      }
    }

    console.log("TiDB push complete.");
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error("TiDB push failed:", err.message || err);
  process.exit(1);
});
