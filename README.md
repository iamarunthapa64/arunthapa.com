# Arun Thapa — Photographer Portfolio

Next.js (App Router, JavaScript) portfolio website built from `index_1.html`, using MongoDB Atlas (Mongoose) for photo metadata, Cloudinary for image storage and responsive delivery, and a single-admin upload dashboard.

## Features

- **Public Pages**
  - `/` — Home 3:2 photo grid (20 photos per page with "load more") and accessible lightbox (`Escape`, `ArrowLeft`, `ArrowRight`, close button, backdrop click).
  - `/projects` & `/projects/[slug]` — Project cards and project detail pages with `< back` navigation and full-screen YouTube popup player.
  - `/commercial` — Commercial work cards.
  - `/contact` — About and email contact.
- **Admin (`/admin` & `/admin/login`)**
  - Single-admin authentication backed by environment variables (`ADMIN_USERNAME` and scrypt-hashed `ADMIN_PASSWORD_HASH`) and a signed `httpOnly` session cookie.
  - Direct browser-to-Cloudinary uploads using server-generated signatures (`CLOUDINARY_API_SECRET` is never exposed to the client).
  - Automatic client-side resizing/compression (~2500px max width, under 10 MB) with per-file upload progress.
  - Photo preview grid with two-step delete confirmation (deletes from Cloudinary first, then MongoDB).
- **Performance**
  - All images served via Cloudinary with `f_auto,q_auto` and responsive `srcSet` widths (`400w`, `800w`, `1200w`) in the grid, lazy-loading below the fold, and a larger `w_2000` version in the lightbox.
  - Public home page cached (`revalidate = 3600`) and revalidated via `revalidatePath('/')` after every upload or delete.

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create `.env`**

   Copy `.env.example` to `.env` (`.env` is gitignored):

   ```bash
   cp .env.example .env
   ```

3. **Generate `ADMIN_PASSWORD_HASH` and `SESSION_SECRET`**

   ```bash
   node scripts/hash-password.mjs "your-strong-password"
   ```

   Paste the output into `ADMIN_PASSWORD_HASH` in `.env`, and set `SESSION_SECRET` to a random string of at least 32 characters (e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).

4. **Fill in MongoDB Atlas & Cloudinary credentials** in `.env`:
   - `MONGODB_URI`
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`

5. **Migrate base64 images from `index_1.html` (one-time)**

   This extracts the embedded base64 images from `index_1.html`, uploads them to Cloudinary, seeds the home photos into MongoDB, and updates `data/portfolio.js` with the Cloudinary thumbnail URL:

   ```bash
   npm run migrate:base64
   ```

6. **Run the development server**

   ```bash
   npm run dev
   ```

   Visit `http://localhost:3000` for the public site and `http://localhost:3000/admin` for the admin dashboard.

## Content Structure

- `data/portfolio.js` holds the projects and commercial work data so it can be moved to MongoDB later if needed.
- `app/globals.css` contains the exact design styles from `index_1.html` plus minimal admin styles.

## Deployment (Vercel / Node.js)

1. Push the repository to GitHub/GitLab (verify `.env` is not committed).
2. Import the project in Vercel (or your Node.js host).
3. Add all variables from `.env.example` to the host's Environment Variables settings.
4. Ensure your MongoDB Atlas Network Access allows connections from your hosting provider.
5. Deploy (`npm run build` / `npm start`).
