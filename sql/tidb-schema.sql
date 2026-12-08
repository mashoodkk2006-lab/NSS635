-- NSS Unit 635 Portfolio Platform — TiDB / MySQL Schema
-- You can run this directly in TiDB Cloud SQL Editor or via `npm run db:push`.

CREATE TABLE IF NOT EXISTS site_settings (
  `key`       VARCHAR(100) NOT NULL PRIMARY KEY,
  value       TEXT         NOT NULL,
  updated_at  VARCHAR(30)  NOT NULL
);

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
);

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
);

CREATE TABLE IF NOT EXISTS uploaded_assets (
  asset_key  VARCHAR(255) NOT NULL PRIMARY KEY,
  mime_type  VARCHAR(100) NOT NULL,
  data       MEDIUMBLOB   NOT NULL,
  created_at VARCHAR(30)  NOT NULL
);
