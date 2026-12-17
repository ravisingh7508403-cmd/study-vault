# How to Publish StudyVault Online for All Students

Right now, `http://127.0.0.1:3000` only runs locally on your device. To let any student open **StudyVault** from any browser and find it on Google Search under **study-vault**, deploy it to a public cloud host.

## Option 1: Deploy to Render / Railway / Fly.io / VPS (Recommended)

1. Push `/data/data/com.termux/files/home/study-vault` to a GitHub repository (for example, `study-vault`).
2. Connect the repository to **Render** (using the included `render.yaml` or `Dockerfile`), **Railway**, or a VPS.
3. Set environment variables:
   - `ADMIN_PASSWORD`: your strong secret admin password
   - `SESSION_SECRET`: any long random string
4. Your public URL will look like `https://study-vault.onrender.com` (or your own custom domain like `https://study-vault.in` / `https://study-vault.com`).

## How Access Control Works

- **Students (Public Visitors)**: Open the website directly—no login needed. They can read all public notes, view PDFs/images, search, filter, and track their own progress in their browser. They **cannot** add, edit, or delete your materials.
- **You (Admin)**: Click **Admin Login** at the bottom-left of the sidebar and enter your `ADMIN_PASSWORD` to upload PDFs, add/edit/delete notes, manage subjects, or mark items **Public / Private**.

## Making "study-vault" Appear in Google Search

1. Once deployed to a public `https://...` URL, open **Google Search Console** (`https://search.google.com/search-console`).
2. Add and verify your website URL/domain.
3. Submit your built-in sitemap URL: `https://YOUR-SITE-URL/sitemap.xml`.
   - `robots.txt`, `sitemap.xml`, Open Graph tags, and `StudyVault` / `study-vault` meta tags are already built in.
