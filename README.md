# OWNS Store v2

This project replaces Discord OAuth with OWNS username/password accounts. It includes a static frontend (GitHub Pages compatible) and an Express API (Render compatible).

## Deploy
1. Upload all files and folders from this package to the root of the `owns-store` GitHub repository. The root-level HTML/CSS/JS files are for GitHub Pages; the matching `public/` folder is used by Render.
2. Keep GitHub Pages configured for `main` / root. The frontend API address is in both `config.js` (GitHub Pages) and `public/config.js` (Render).
3. In the Render web service, use Node 22, Build Command `npm install`, Start Command `npm start`.
4. Add these Render Environment variables:
   - `JWT_SECRET`: random secret, at least 32 characters.
   - `ADMIN_USERNAME`: admin username, 3-24 lowercase letters/numbers/underscore.
   - `ADMIN_PASSWORD`: unique password, at least 12 characters.
   - `DISCORD_WEBHOOK_URL`: Discord channel webhook URL (optional until configured).
   - `DATABASE_PATH=./data/owns.sqlite`
   - `UPLOAD_DIR=./private-uploads`
   - `MAX_RECEIPT_MB=6`
5. Keep `.env` and webhook URL private. Never put the webhook URL in GitHub or frontend files.

The admin account is created automatically on first boot using `ADMIN_USERNAME` and `ADMIN_PASSWORD`. Public registration only creates regular users. The first version supports the Rob Run External product in the update selector; add more product options in `index.js` and `public/admin.html` when needed.

**Important:** Render's ephemeral filesystem can lose SQLite data and uploaded receipts on redeploy/restart unless a persistent disk is attached. Before taking real orders, configure persistent storage or migrate to a managed database/object storage.
