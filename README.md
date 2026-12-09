# ServiceBlog CMS — Architecture, Local Development & AlmaLinux Production Runbook

A full-stack, WordPress-alternative Publishing & Service CMS built on **Next.js `16.5.1` (`cacheComponents` + `standalone`)**, **PostgreSQL + Prisma 5**, **Cloudinary**, **Jodit WYSIWYG**, **Splide Carousels**, and a live split-screen **Elementor-style Page & Custom Landing Page Builder (`/p/[slug]`)**.

---

## Table of Contents

1. [Core Capabilities](#1-core-capabilities)
2. [Tech Stack & Runtime Requirements](#2-tech-stack--runtime-requirements)
3. [Local Development Setup (Step-by-Step)](#3-local-development-setup-step-by-step)
4. [Database Migrations & Pushing Dummy Seed Data](#4-database-migrations--pushing-dummy-seed-data)
5. [Environment Variables Reference (`.env`)](#5-environment-variables-reference-env)
6. [Owner Desk (`/desk`) Modules & RBAC Roles](#6-owner-desk-desk-modules--rbac-roles)
7. [Production Deployment on AlmaLinux (`PM2` + `Nginx` + `PostgreSQL`)](#7-production-deployment-on-almalinux-pm2--nginx--postgresql)
8. [Multi-Site Deployment (`thane.clezo.in` & `pune.clezo.in`)](#8-multi-site-deployment-thaneclezoin--puneclezoin)
9. [Scheduled Publishing Cron & Postfix SMTP (`Port 25`)](#9-scheduled-publishing-cron--postfix-smtp-port-25)
10. [Ongoing Updates & Troubleshooting](#10-ongoing-updates--troubleshooting)

---

## 1. Core Capabilities

- **Visual Page & Campaign Builder (`/desk/pages`):**
  - Core pages: Landing (`/`), About (`/about`), Services (`/services`), Blog (`/blog`), Contact (`/contact`), Privacy Policy (`/privacy-policy`), Terms (`/terms-and-conditions`), plus Header & Footer Navigation + Floating Contact Widget.
  - **Elementor Tier 1 Live Split-Screen Canvas:** Desktop (`100%`), Tablet (`768px`), and Mobile (`375px`) live preview with 10 responsive widgets (`hero-split`, `columns-richtext`, `bento-grid`, `pricing`, `faq-accordion`, `testimonials`, `logo-marquee`, `process-steps`, `stats-grid`, `banner-cta`), per-block background surfaces, padding, container width, device visibility, entrance animations, and `#anchor` IDs.
  - **Elementor Tier 2:** Unlimited **Custom Standalone Pages (`/p/[slug]`)** with Starter Page Templates, Draft/Published state, `?preview=1`, Soft-Delete Trash, auto-301 slug redirects, Sitemap/Search/`llms-full.txt` integration, and **Reusable Saved Section Templates (`My Templates`)**.
- **Brand & Typography Studio (`/desk/brand`):** Custom logo sizing, `.ico` favicon, 5 dynamic CSS theme colors, and Google Fonts or custom `.woff2/.ttf/.otf` font uploads via Cloudinary.
- **Services & Blogs CMS (`/desk/services`, `/desk/blogs`, `/desk/categories`):** Toggleable `/services/[slug]` pages, hierarchical `/blog/[categorySlug]/[slug]` routing, Jodit WYSIWYG, FAQ builder, Author Namecards, Post Revisions, GMT+5:30 IST scheduled publishing, and soft-delete Trash.
- **Smart Cloudinary Media Pipeline (`/desk/media`):** Cropper + direct video/image API uploads (`/api/media/upload`), compact Mini Media Picker popup with 1-click **Upload & Connect**, automatic unused-asset cleanup across 7+ database tables on Delete/Replace/Cancel/Tab-Close (`/api/media/cleanup`).
- **Technical SEO & Syndication (`/desk/seo`):** Toggleable `/rss.xml` (RSS 2.0 + mRSS in IST), dynamic `sitemap.xml` & `robots.txt`, Global/Per-page JSON-LD `@graph`, DB-stored `/llms.txt` & `/llms-full.txt` with MD5 compilation, 301/302 Redirect Manager, 404 monitor, and full JSON CMS Backup/Restore.
- **Enterprise Security & Session Management (`/desk/security`, `/desk/admins`):** Honeypot 2-strike IP ban firewall, in-memory bounded token-bucket rate limiting, SEO bot whitelist (`Googlebot`, `Bingbot`, `GPTBot`, etc.), `bcrypt` timing-safe login with soft/hard lockouts, Postfix forgot-password reset flow, RBAC (`SUPER_ADMIN`, `MARKETING`, `STAFF`), and per-write-operation rotating `HttpOnly` JWT + hashed refresh tokens (`AdminSession`).

---

## 2. Tech Stack & Runtime Requirements

- **Node.js:** `v20+` or `v24.x` (tested on `v24.19.0`)
- **Package Manager:** `yarn` (`1.22.22`)
- **Database:** PostgreSQL `14+` (separate DB per site in multi-site deployments)
- **Media CDN:** Cloudinary account (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`)
- **Process Manager (Prod):** PM2 (`fork` mode, `instances: 1` per app because rate-limit buckets & ban cache are per-process)
- **Reverse Proxy (Prod):** Nginx (`client_max_body_size 50M;`)
- **Outbound Email (Optional Prod):** Local Postfix on `127.0.0.1:25` for Forgot Password reset links

---

## 3. Local Development Setup (Step-by-Step)

```bash
# 1. Install dependencies
yarn install

# 2. Copy the example environment file and fill in your local values
cp .env.example .env
```

Edit `.env` for local development (at minimum `DATABASE_URL`, `JWT_SECRET`, `NEXT_PUBLIC_SITE_URL="http://localhost:3000"`, and your Cloudinary credentials).

```bash
# 3. Generate Prisma Client & apply database migrations
npx prisma migrate deploy

# 4. Seed initial Super Admin + baseline brand, SEO, category, service & sample post
yarn db:seed

# 5. Start Next.js dev server
yarn dev
```

Visit:
- **Public Site:** `http://localhost:3000`
- **Owner Desk Login:** `http://localhost:3000/desk/login`

---

## 4. Database Migrations & Pushing Dummy Seed Data

### What `yarn db:seed` Inserts ([`prisma/seed.js`](./prisma/seed.js))

Running `yarn db:seed` safely upserts baseline records so you never start with a broken/empty site:
1. **Initial `SUPER_ADMIN` user:** Uses `SEED_ADMIN_USERNAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` from `.env` (defaults in `seed.js`: `admin` / `admin@serviceblog.local` / `SecurePassword123!`).
2. **Baseline Site Settings:** `BrandSettings` (`id: 1`), `CompanySettings` (`id: 1`), `SeoSettings` (`id: 1`) with default colors & initial `llms.txt` MD5 hashes.
3. **Sample Category & Namecard:** `"engineering"` category (`/blog/engineering`) and an editorial Author Namecard.
4. **1 Starter Service & 1 Sample Blog Post:** Only created if `prisma.service.count() === 0` and `prisma.blogPost.count() === 0` (so re-running `yarn db:seed` never duplicates or overwrites content you created later).

> [!IMPORTANT]
> Always run `npx prisma migrate deploy && yarn db:seed` **before** running `yarn build` on any fresh database. Next.js 16 `cacheComponents` executes `generateStaticParams()` at build time and requires at least one published category, blog post, and service row in Postgres.

### Resetting / Updating Seed Credentials
You can override the seed admin account directly when running the seed command:

```bash
SEED_ADMIN_USERNAME="owner" \
SEED_ADMIN_EMAIL="owner@yourdomain.com" \
SEED_ADMIN_PASSWORD="StrongPassword#2026" \
yarn db:seed
```

Change the password immediately after logging into `/desk`.

---

## 5. Environment Variables Reference (`.env`)

Use [`.env.example`](./.env.example) as your template (`.env*` files are ignored by [`.gitignore`](./.gitignore)):

| Variable | Required | Description |
| :--- | :---: | :--- |
| `DATABASE_URL` | Yes | PostgreSQL connection URL, e.g. `postgresql://user:pass@127.0.0.1:5432/db_name?schema=public` |
| `JWT_SECRET` | Yes | 64-char hex secret (`openssl rand -hex 32`) used for access & refresh JWTs |
| `CRON_SECRET` | Prod | 64-char hex secret (`openssl rand -hex 32`) protecting `/api/cron/publish-scheduled` |
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical public origin without trailing slash (`https://thane.clezo.in`) |
| `PORT` / `HOSTNAME` | Multi-site | App bind port & host read by `ecosystem.config.cjs` (defaults `3000` / `127.0.0.1`) |
| `TZ` | Optional | Timezone (defaults `Asia/Kolkata` in `ecosystem.config.cjs`) |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary signed upload/delete API key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary signed upload/delete API secret |
| `CLOUDINARY_FOLDER` | Prod | Dedicated Cloudinary root folder per site (e.g. `clezo-thane` / `clezo-pune`) |
| `CLOUDINARY_ALLOW_CUSTOM_FOLDER` | Optional | Set `"false"` in production to lock uploads to matching `NEXT_PUBLIC_SITE_URL` host |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Optional | Same cloud name for fallback unsigned preset mode |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Optional | Fallback unsigned preset (leave empty when using signed keys) |
| `TRUST_PROXY_HEADERS` | Prod | `"true"` behind Nginx so firewall sees real client IPs from `X-Real-IP` / `X-Forwarded-For` |
| `TRUST_CF_HEADER` | Optional | `"true"` only if fronted by Cloudflare Proxy (`cf-connecting-ip`) |
| `ADMIN_WHITELIST_IPS` | Optional | Comma-separated trusted IPs exempt from honeypot/lockout bans (e.g. `127.0.0.1`) |
| `SMTP_HOST` / `SMTP_PORT` | Prod Email | `127.0.0.1` and `25` for local AlmaLinux Postfix outbound mail |
| `MAIL_FROM` / `MAIL_FROM_NAME` | Prod Email | Sender address/name for forgot-password reset links |
| `PASSWORD_RESET_TTL_MINUTES` | Optional | Expiry minutes (`5`–`60`, default `15`) for password reset links |
| `NEXT_PUBLIC_GTM_ID` | Optional | Fallback GTM ID (`GTM-XXXXXXX`; overridden cleanly from `/desk/settings`) |

---

## 6. Owner Desk (`/desk`) Modules & RBAC Roles

| Path | Capability | `SUPER_ADMIN` | `MARKETING` | `STAFF` |
| :--- | :--- | :---: | :---: | :---: |
| `/desk` | Dashboard KPIs & Recent Activity | Yes | Yes | Yes |
| `/desk/pages` | Pages Studio, Elementor Canvas, `/p/[slug]`, My Templates | Yes | Yes | 404 |
| `/desk/brand` | Brand Identity, Fonts, `.ico` Favicon, 5 Colors | Yes | Yes | 404 |
| `/desk/services` | Services CRUD, Detail Pages & Trash | Yes | Yes | 404 |
| `/desk/blogs` | Blog Posts (`STAFF` = Draft-only; `MARKETING`/`SUPER_ADMIN` = Publish/Schedule/Trash) | Yes | Yes | Drafts only |
| `/desk/categories` | Blog Categories CRUD & Trash | Yes | Yes | 404 |
| `/desk/media` | Media Library, Inspect References, Cleanup | Yes | Yes | Upload Only |
| `/desk/seo` | RSS, `llms.txt`, Namecards, 301 Redirects, 404 Monitor, Backup | Yes | Yes | 404 (no Backup) |
| `/desk/leads` | Contact Submissions, Status, Notes & Follow-ups | Yes | 404 | Yes |
| `/desk/security` | Honeypot Firewall Telemetry & IP Quarantine | Yes | 404 | 404 |
| `/desk/admins` | Admin Team CRUD, Sessions Modal & Activity Logs | Yes | 404 | 404 |
| `/desk/settings` | Company Info, Socials, Floating Contact, GTM | Yes | 404 | 404 |

---

## 7. Production Deployment on AlmaLinux (`PM2` + `Nginx` + `PostgreSQL`)

### Step A — Create PostgreSQL User & Database

```bash
sudo -u postgres psql
```

Inside the `psql` prompt:

```sql
CREATE USER thane_cms_user WITH PASSWORD 'STRONG_RANDOM_DB_PASSWORD_1';
CREATE DATABASE thane_cms OWNER thane_cms_user;
GRANT ALL PRIVILEGES ON DATABASE thane_cms TO thane_cms_user;

-- If deploying a second instance (e.g. Pune):
CREATE USER pune_cms_user WITH PASSWORD 'STRONG_RANDOM_DB_PASSWORD_2';
CREATE DATABASE pune_cms OWNER pune_cms_user;
GRANT ALL PRIVILEGES ON DATABASE pune_cms TO pune_cms_user;

\q
```

### Step B — Pull Project, Configure `.env`, Migrate, Seed & Build

```bash
cd /var/www/thane

# 1. Install packages
yarn install --frozen-lockfile

# 2. Configure production .env (see Section 5)
cp .env.example .env
nano .env

# 3. Push migrations & seed BEFORE building
npx prisma migrate deploy
yarn db:seed

# 4. Generate Prisma + build standalone Next.js output + copy static/public assets
yarn build
```

Verify `.next/standalone/server.js` exists after `yarn build`.

---

## 8. Multi-Site Deployment (`thane.clezo.in` & `pune.clezo.in`)

Because `ecosystem.config.cjs` loads variables from each project directory's `.env` (`PORT`, `HOSTNAME`, `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`, `CLOUDINARY_FOLDER`), you can run **two isolated CMS instances** on different ports cleanly behind your existing Nginx `/etc/nginx/conf.d/clezo-wordpress.conf` without touching `clezo.in`.

### Directory Layout & Ports Example
- `/var/www/thane` -> `.env` sets `PORT="3004"`, `NEXT_PUBLIC_SITE_URL="https://thane.clezo.in"`, `CLOUDINARY_FOLDER="clezo-thane"`
- `/var/www/pune` -> `.env` sets `PORT="3005"`, `NEXT_PUBLIC_SITE_URL="https://pune.clezo.in"`, `CLOUDINARY_FOLDER="clezo-pune"`

### PM2 Setup (Integrated into Your Root `ecosystem.config.cjs`)

Each site's own [`ecosystem.config.cjs`](./ecosystem.config.cjs) already supports running directly with `.env` overrides, or you can add entries using this helper inside your global `/var/www/ecosystem.config.cjs`:

```js
// Reuse loadDotEnv helper from ./thane/ecosystem.config.cjs
const path = require("path");
const fs = require("fs");

function loadEnvFile(dir) {
  const envPath = path.join(dir, ".env");
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

// Inside apps: [ ...your existing 3 apps...,
// {
//   name: "clezo-thane",
//   cwd: "/var/www/thane",
//   script: ".next/standalone/server.js",
//   instances: 1,
//   exec_mode: "fork",
//   autorestart: true,
//   max_memory_restart: "1G",
//   env: { ...loadEnvFile("/var/www/thane"), NODE_ENV: "production", HOSTNAME: "127.0.0.1", TZ: "Asia/Kolkata" },
// },
// {
//   name: "clezo-pune",
//   cwd: "/var/www/pune",
//   script: ".next/standalone/server.js",
//   instances: 1,
//   exec_mode: "fork",
//   autorestart: true,
//   max_memory_restart: "1G",
//   env: { ...loadEnvFile("/var/www/pune"), NODE_ENV: "production", HOSTNAME: "127.0.0.1", TZ: "Asia/Kolkata" },
// }
// ]
```

Start or reload PM2:

```bash
pm2 start ecosystem.config.cjs
pm2 save
```

### Nginx Setup (`/etc/nginx/conf.d/clezo-wordpress.conf`)

Keep your existing SSL `ssl_certificate` / `ssl_certificate_key` directives (Certbot auto-renewal continues working unchanged) and replace the PHP/WordPress location blocks with reverse proxy blocks:

```nginx
server {
    listen 443 ssl http2;
    server_name thane.clezo.in;

    # Keep your existing Certbot SSL lines here
    ssl_certificate /etc/letsencrypt/live/thane.clezo.in/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/thane.clezo.in/privkey.pem;

    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:3004;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}

server {
    listen 443 ssl http2;
    server_name pune.clezo.in;

    ssl_certificate /etc/letsencrypt/live/pune.clezo.in/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/pune.clezo.in/privkey.pem;

    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:3005;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Test and reload Nginx:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

---

## 9. Scheduled Publishing Cron & Postfix SMTP (`Port 25`)

### IST Scheduled Posts & Security Log Auto-Purge Cron

Open root or deploy user crontab (`crontab -e`) and trigger `/api/cron/publish-scheduled` every minute (or every 5 minutes) for each site:

```cron
* * * * * curl -fsS -X POST -H "Authorization: Bearer YOUR_THANE_CRON_SECRET" http://127.0.0.1:3004/api/cron/publish-scheduled >/dev/null 2>&1
* * * * * curl -fsS -X POST -H "Authorization: Bearer YOUR_PUNE_CRON_SECRET" http://127.0.0.1:3005/api/cron/publish-scheduled >/dev/null 2>&1
```

### Local Postfix Outbound Check (Forgot Password Emails)

```bash
sudo systemctl enable --now postfix
sudo systemctl status postfix
ss -tulpn | grep :25
```

Ensure `SMTP_HOST="127.0.0.1"`, `SMTP_PORT="25"`, `MAIL_FROM="no-reply@clezo.in"` (or subdomain), and valid SPF/DKIM DNS records exist for `clezo.in`.

---

## 10. Ongoing Updates & Troubleshooting

### Deploying Code Updates Zero-Mess

```bash
cd /var/www/thane
git pull origin main
yarn install --frozen-lockfile
npx prisma migrate deploy
yarn build
pm2 restart clezo-thane --update-env
```

### Common Fixes

1. **`413 Request Entity Too Large` on image/video upload:**
   - Ensure `client_max_body_size 50M;` is set in Nginx `server` block and reload Nginx (`sudo nginx -t && sudo systemctl reload nginx`).
2. **`Upload mismatch: Contact architect for .env verification.`:**
   - Check `CLOUDINARY_FOLDER` is set in `.env` and `NEXT_PUBLIC_SITE_URL` hostname matches the domain in the browser address bar (`Host` header).
3. **`Error: When using Cache Components, all generateStaticParams functions must return at least one result` during `yarn build`:**
   - Postgres wasn't running, or migrations/seed weren't run yet. Start Postgres and run `npx prisma migrate deploy && yarn db:seed` before `yarn build`.
4. **`TypeError: Cannot read properties of undefined (reading 'findMany')` during local `yarn dev` after a Prisma migration:**
   - Stop `yarn dev` (`Ctrl+C`) and start `yarn dev` again so Node clears the cached pre-migration `@prisma/client`.
5. **Firewall always showing `127.0.0.1` in Owner Desk Security Hub:**
   - Set `TRUST_PROXY_HEADERS="true"` in `.env` and verify Nginx sends `X-Real-IP` and `X-Forwarded-For`, then restart PM2 with `--update-env`.
