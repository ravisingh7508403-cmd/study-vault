# How to Publish StudyVolet Online for All Students

Deploy StudyVolet to your preferred Node.js cloud host or VPS with a custom domain (for example, `https://studyvolet.in` or `https://studyvolet.com`) so students can access it directly without any provider branding.

## Deployment Steps

1. Push the repository to your Git host.
2. Connect the repository to a Node.js hosting provider or VPS (using the included `Dockerfile` or `node server.js`).
3. Set environment variables:
   - `ADMIN_PASSWORD`: your strong secret admin password
   - `SESSION_SECRET`: any long random string
4. Attach your own custom domain so students see only your brand domain.

## How Access Control Works

- **Students (Public Visitors)**: Open the website directly, select their exam goal, solve DPPs, or sign in via branch login.
- **You (Admin)**: Click **Admin Login** at the bottom-left of the sidebar and enter your `ADMIN_PASSWORD` to upload PDFs, add/edit/delete notes, manage subjects, or mark items **Public / Private**.

## Search Indexing

- `robots.txt`, `sitemap.xml`, Open Graph tags, and `StudyVolet` / `study-volet` meta tags are already built in. Submit `https://YOUR-DOMAIN/sitemap.xml` in Search Console after connecting your domain.
