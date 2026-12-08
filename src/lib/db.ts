/**
 * Database layer – TiDB (MySQL-compatible) via mysql2/promise.
 * Falls back to a simple in-memory stub only when DATABASE_URL is unset in
 * local development so the app can still start.
 *
 * TiDB Cloud connection string format:
 *   mysql://user:password@host:4000/dbname?ssl={"rejectUnauthorized":true}
 */
import crypto from "node:crypto";
import type { Pool, PoolConnection, RowDataPacket } from "mysql2/promise";
import {
  DEFAULT_IMAGE_CONFIG,
  type Achievement,
  type Executive,
  type ExecutiveInput,
  type ExecutiveStatus,
  type SiteSettings,
} from "@/types/portfolio";
import { normalizeSlug } from "@/lib/slug";
import { normalizeImageConfig } from "@/lib/validators";

// ─── Connection pool (singleton) ────────────────────────────────────────────

const globalForDb = globalThis as unknown as {
  __nssPool?: Pool;
  __nssSchemaReady?: boolean;
};

async function getPool(): Promise<Pool> {
  if (globalForDb.__nssPool) return globalForDb.__nssPool;

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add a TiDB connection string to your environment variables."
    );
  }

  // Lazy-require so the bundle never imports mysql2 at build time on the edge
  const mysql = await import("mysql2/promise");

  // Parse the DATABASE_URL (mysql://user:pass@host:port/dbname?ssl=...)
  const parsed = new URL(url);
  const sslParam = parsed.searchParams.get("ssl");
  const ssl = sslParam
    ? (JSON.parse(sslParam) as { rejectUnauthorized?: boolean })
    : { rejectUnauthorized: true };

  const pool = mysql.createPool({
    host: parsed.hostname,
    port: parsed.port ? parseInt(parsed.port, 10) : 4000,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.slice(1), // remove leading "/"
    ssl,
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
    timezone: "Z",
  });

  globalForDb.__nssPool = pool;
  return pool;
}

async function getConn(): Promise<PoolConnection> {
  const pool = await getPool();
  return pool.getConnection();
}

// ─── Schema initialisation ───────────────────────────────────────────────────

async function initSchema(): Promise<void> {
  if (globalForDb.__nssSchemaReady) return;

  const pool = await getPool();

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS site_settings (
      \`key\`       VARCHAR(100) NOT NULL PRIMARY KEY,
      value       TEXT         NOT NULL,
      updated_at  VARCHAR(30)  NOT NULL
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS executives (
      id                VARCHAR(36)   NOT NULL PRIMARY KEY,
      slug              VARCHAR(120)  NOT NULL UNIQUE,
      full_name         VARCHAR(200)  NOT NULL,
      designation       VARCHAR(200)  NOT NULL,
      college_name      VARCHAR(300)  NOT NULL,
      department        VARCHAR(200)  NOT NULL,
      semester          VARCHAR(50)   DEFAULT NULL,
      flagship_name     VARCHAR(200)  DEFAULT NULL,
      flagship_logo_url VARCHAR(500)  DEFAULT NULL,
      bio               TEXT          DEFAULT NULL,
      profile_image_url VARCHAR(500)  DEFAULT NULL,
      original_image_url VARCHAR(500) DEFAULT NULL,
      image_config      TEXT          NOT NULL,
      phone             VARCHAR(30)   DEFAULT NULL,
      whatsapp          VARCHAR(30)   DEFAULT NULL,
      instagram_url     VARCHAR(500)  DEFAULT NULL,
      linkedin_url      VARCHAR(500)  DEFAULT NULL,
      status            VARCHAR(20)   NOT NULL DEFAULT 'published',
      display_order     INT           NOT NULL DEFAULT 0,
      created_at        VARCHAR(30)   NOT NULL,
      updated_at        VARCHAR(30)   NOT NULL,
      INDEX idx_slug (slug),
      INDEX idx_display_order (display_order)
    )
  `);

  await pool.execute(`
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

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS uploaded_assets (
      asset_key  VARCHAR(255) NOT NULL PRIMARY KEY,
      mime_type  VARCHAR(100) NOT NULL,
      data       MEDIUMBLOB   NOT NULL,
      created_at VARCHAR(30)  NOT NULL
    )
  `);

  // Insert default site settings
  const now = new Date().toISOString();
  const defaults: [string, string][] = [
    ["college_logo_url", "/logos/college-alazhar.png"],
    ["nss_logo_url", "/logos/nss-official.png"],
    ["unit_name", "NSS Unit 635"],
    ["college_name_default", "Al Azhar College of Engineering and Technology"],
  ];
  for (const [k, v] of defaults) {
    await pool.execute(
      `INSERT IGNORE INTO site_settings (\`key\`, value, updated_at) VALUES (?, ?, ?)`,
      [k, v, now]
    );
  }

  globalForDb.__nssSchemaReady = true;
}

// ─── Type helpers ────────────────────────────────────────────────────────────

interface ExecutiveRow extends RowDataPacket {
  id: string;
  slug: string;
  full_name: string;
  designation: string;
  college_name: string;
  department: string;
  semester: string | null;
  flagship_name: string | null;
  flagship_logo_url: string | null;
  bio: string | null;
  profile_image_url: string | null;
  original_image_url: string | null;
  image_config: string;
  phone: string | null;
  whatsapp: string | null;
  instagram_url: string | null;
  linkedin_url: string | null;
  status: string;
  display_order: number;
  created_at: string;
  updated_at: string;
}

interface AchievementRow extends RowDataPacket {
  id: string;
  executive_id: string;
  title: string;
  description: string | null;
  date_or_year: string | null;
  image_url: string | null;
  sort_order: number;
  created_at: string;
}

function mapAchievement(row: AchievementRow): Achievement {
  return {
    id: row.id,
    executiveId: row.executive_id,
    title: row.title,
    description: row.description,
    dateOrYear: row.date_or_year,
    imageUrl: row.image_url,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

function mapExecutive(row: ExecutiveRow, achievements: Achievement[]): Executive {
  let parsedConfig = DEFAULT_IMAGE_CONFIG;
  try {
    parsedConfig = normalizeImageConfig(JSON.parse(row.image_config));
  } catch {
    parsedConfig = DEFAULT_IMAGE_CONFIG;
  }

  return {
    id: row.id,
    slug: row.slug,
    fullName: row.full_name,
    designation: row.designation,
    collegeName: row.college_name,
    department: row.department,
    semester: row.semester,
    flagshipName: row.flagship_name,
    flagshipLogoUrl: row.flagship_logo_url,
    bio: row.bio,
    profileImageUrl: row.profile_image_url,
    originalImageUrl: row.original_image_url,
    imageConfig: parsedConfig,
    phone: row.phone,
    whatsapp: row.whatsapp,
    instagramUrl: row.instagram_url,
    linkedinUrl: row.linkedin_url,
    status: row.status === "draft" ? "draft" : "published",
    displayOrder: row.display_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    achievements,
  };
}

// Ensure schema is initialised before every public call
async function ready(): Promise<Pool> {
  const pool = await getPool();
  await initSchema();
  return pool;
}

// ─── Public API (all async) ──────────────────────────────────────────────────

export async function getSiteSettings(): Promise<SiteSettings> {
  const pool = await ready();
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT \`key\`, value FROM site_settings`
  );
  const map = new Map((rows as { key: string; value: string }[]).map((r) => [r.key, r.value]));

  return {
    collegeLogoUrl: map.get("college_logo_url") || "/logos/college-alazhar.png",
    nssLogoUrl: map.get("nss_logo_url") || "/logos/nss-official.png",
    unitName: map.get("unit_name") || "NSS Unit 635",
    collegeNameDefault:
      map.get("college_name_default") || "Al Azhar College of Engineering and Technology",
  };
}

export async function updateSiteSetting(
  key: keyof SiteSettings,
  value: string
): Promise<SiteSettings> {
  const pool = await ready();
  const dbKeyMap: Record<keyof SiteSettings, string> = {
    collegeLogoUrl: "college_logo_url",
    nssLogoUrl: "nss_logo_url",
    unitName: "unit_name",
    collegeNameDefault: "college_name_default",
  };
  const dbKey = dbKeyMap[key];
  const now = new Date().toISOString();
  await pool.execute(
    `INSERT INTO site_settings (\`key\`, value, updated_at) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = VALUES(updated_at)`,
    [dbKey, value, now]
  );
  return getSiteSettings();
}

export async function ensureUniqueSlug(desired: string, excludeId?: string): Promise<string> {
  const pool = await ready();
  const base = normalizeSlug(desired);
  let candidate = base;
  let counter = 2;

  while (true) {
    const [rows] = excludeId
      ? await pool.execute<RowDataPacket[]>(
          `SELECT id FROM executives WHERE slug = ? AND id != ?`,
          [candidate, excludeId]
        )
      : await pool.execute<RowDataPacket[]>(
          `SELECT id FROM executives WHERE slug = ?`,
          [candidate]
        );
    if ((rows as RowDataPacket[]).length === 0) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

export async function listExecutives(): Promise<Executive[]> {
  const pool = await ready();
  const [execRows] = await pool.execute<ExecutiveRow[]>(
    `SELECT * FROM executives ORDER BY display_order ASC, created_at ASC`
  );
  const [achRows] = await pool.execute<AchievementRow[]>(
    `SELECT * FROM achievements ORDER BY sort_order ASC, created_at ASC`
  );

  const grouped = new Map<string, Achievement[]>();
  for (const row of achRows) {
    const list = grouped.get(row.executive_id) ?? [];
    list.push(mapAchievement(row));
    grouped.set(row.executive_id, list);
  }

  return execRows.map((row) => mapExecutive(row, grouped.get(row.id) ?? []));
}

export async function getExecutiveBySlug(
  slug: string,
  includeDraft = false
): Promise<Executive | null> {
  const pool = await ready();
  const [rows] = await pool.execute<ExecutiveRow[]>(
    `SELECT * FROM executives WHERE slug = ?`,
    [slug.toLowerCase()]
  );
  const row = rows[0];
  if (!row) return null;
  if (!includeDraft && row.status !== "published") return null;

  const [achRows] = await pool.execute<AchievementRow[]>(
    `SELECT * FROM achievements WHERE executive_id = ? ORDER BY sort_order ASC, created_at ASC`,
    [row.id]
  );
  return mapExecutive(row, achRows.map(mapAchievement));
}

export async function getExecutiveById(id: string): Promise<Executive | null> {
  const pool = await ready();
  const [rows] = await pool.execute<ExecutiveRow[]>(
    `SELECT * FROM executives WHERE id = ?`,
    [id]
  );
  const row = rows[0];
  if (!row) return null;

  const [achRows] = await pool.execute<AchievementRow[]>(
    `SELECT * FROM achievements WHERE executive_id = ? ORDER BY sort_order ASC, created_at ASC`,
    [row.id]
  );
  return mapExecutive(row, achRows.map(mapAchievement));
}

export async function createExecutive(input: ExecutiveInput): Promise<Executive> {
  const pool = await ready();
  const id = crypto.randomUUID();
  const slug = await ensureUniqueSlug(input.slug || input.fullName);
  const now = new Date().toISOString();

  const [maxRow] = await pool.execute<RowDataPacket[]>(
    `SELECT COALESCE(MAX(display_order), 0) AS max_order FROM executives`
  );
  const displayOrder = ((maxRow[0] as { max_order: number })?.max_order ?? 0) + 1;
  const imageConfigJson = JSON.stringify(normalizeImageConfig(input.imageConfig));
  const status: ExecutiveStatus = input.status === "draft" ? "draft" : "published";

  const conn = await getConn();
  await conn.beginTransaction();
  try {
    await conn.execute(
      `INSERT INTO executives (
        id, slug, full_name, designation, college_name, department, semester,
        flagship_name, flagship_logo_url, bio, profile_image_url, original_image_url,
        image_config, phone, whatsapp, instagram_url, linkedin_url,
        status, display_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, slug,
        input.fullName, input.designation, input.collegeName, input.department,
        input.semester ?? null, input.flagshipName ?? null, input.flagshipLogoUrl ?? null,
        input.bio ?? null, input.profileImageUrl ?? null,
        input.originalImageUrl ?? input.profileImageUrl ?? null,
        imageConfigJson,
        input.phone ?? null, input.whatsapp ?? null,
        input.instagramUrl ?? null, input.linkedinUrl ?? null,
        status, displayOrder, now, now,
      ]
    );

    if (input.achievements && input.achievements.length > 0) {
      for (const [idx, ach] of input.achievements.entries()) {
        await conn.execute(
          `INSERT INTO achievements (id, executive_id, title, description, date_or_year, image_url, sort_order, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            crypto.randomUUID(), id,
            ach.title, ach.description ?? null, ach.dateOrYear ?? null,
            ach.imageUrl ?? null, idx, now,
          ]
        );
      }
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  return (await getExecutiveById(id))!;
}

export async function updateExecutive(
  id: string,
  input: ExecutiveInput
): Promise<Executive | null> {
  const existing = await getExecutiveById(id);
  if (!existing) return null;

  const nextSlug =
    input.slug && input.slug.trim() && normalizeSlug(input.slug) !== existing.slug
      ? await ensureUniqueSlug(input.slug, id)
      : existing.slug;

  const now = new Date().toISOString();
  const imageConfigJson = JSON.stringify(normalizeImageConfig(input.imageConfig));
  const status: ExecutiveStatus = input.status === "draft" ? "draft" : "published";

  const conn = await getConn();
  await conn.beginTransaction();
  try {
    await conn.execute(
      `UPDATE executives SET
        slug = ?, full_name = ?, designation = ?, college_name = ?, department = ?,
        semester = ?, flagship_name = ?, flagship_logo_url = ?, bio = ?,
        profile_image_url = ?, original_image_url = ?, image_config = ?,
        phone = ?, whatsapp = ?, instagram_url = ?, linkedin_url = ?,
        status = ?, updated_at = ?
      WHERE id = ?`,
      [
        nextSlug,
        input.fullName, input.designation, input.collegeName, input.department,
        input.semester ?? null, input.flagshipName ?? null, input.flagshipLogoUrl ?? null,
        input.bio ?? null, input.profileImageUrl ?? null,
        input.originalImageUrl ?? input.profileImageUrl ?? null,
        imageConfigJson,
        input.phone ?? null, input.whatsapp ?? null,
        input.instagramUrl ?? null, input.linkedinUrl ?? null,
        status, now, id,
      ]
    );

    if (input.achievements !== undefined) {
      await conn.execute(`DELETE FROM achievements WHERE executive_id = ?`, [id]);
      for (const [idx, ach] of input.achievements.entries()) {
        await conn.execute(
          `INSERT INTO achievements (id, executive_id, title, description, date_or_year, image_url, sort_order, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            ach.id || crypto.randomUUID(), id,
            ach.title, ach.description ?? null, ach.dateOrYear ?? null,
            ach.imageUrl ?? null, idx, now,
          ]
        );
      }
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  return getExecutiveById(id);
}

export async function deleteExecutive(id: string): Promise<Executive | null> {
  const pool = await ready();
  const existing = await getExecutiveById(id);
  if (!existing) return null;
  await pool.execute(`DELETE FROM executives WHERE id = ?`, [id]);
  return existing;
}

export async function countExecutives(): Promise<{
  total: number;
  published: number;
  draft: number;
}> {
  const pool = await ready();
  const [rows] = await pool.execute<RowDataPacket[]>(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published,
      SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) AS draft
    FROM executives
  `);
  const row = rows[0] as { total: number; published: number | null; draft: number | null };
  return {
    total: Number(row.total) ?? 0,
    published: Number(row.published) ?? 0,
    draft: Number(row.draft) ?? 0,
  };
}

// ─── Uploaded binary asset storage (TiDB) ────────────────────────────────────

export async function saveDbAsset(
  assetKey: string,
  mimeType: string,
  data: Buffer
): Promise<void> {
  const pool = await ready();
  const now = new Date().toISOString();
  await pool.execute(
    `INSERT INTO uploaded_assets (asset_key, mime_type, data, created_at)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE mime_type = VALUES(mime_type), data = VALUES(data), created_at = VALUES(created_at)`,
    [assetKey, mimeType, data, now]
  );
}

export async function getDbAsset(
  assetKey: string
): Promise<{ mimeType: string; data: Buffer } | null> {
  const pool = await ready();
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT mime_type, data FROM uploaded_assets WHERE asset_key = ?`,
    [assetKey]
  );
  const row = rows[0] as { mime_type: string; data: Buffer | Uint8Array } | undefined;
  if (!row) return null;
  return {
    mimeType: row.mime_type,
    data: Buffer.isBuffer(row.data) ? row.data : Buffer.from(row.data),
  };
}

export async function deleteDbAsset(assetKey: string): Promise<void> {
  const pool = await ready();
  await pool.execute(`DELETE FROM uploaded_assets WHERE asset_key = ?`, [assetKey]);
}
