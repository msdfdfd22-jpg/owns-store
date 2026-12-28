# OWNS Store + Private Admin Dashboard

- Public storefront: root files (`index.html`, `product.html`, CSS/JS).
- Private admin dashboard: `admin.html`. Open the hidden page directly at `/owns-store/admin.html`. There is no visible navigation button or logo shortcut. The URL is not authentication; **the real security is server-side Discord user-ID authorization**.
- API: `api/` (Node.js API only; no Discord bot process/token required).

## Important setup
1. Deploy `api/` as a Node.js service with persistent storage. Run `npm install` then `npm start`. Node.js 20.11+.
2. Copy `.env.example` to `.env` on the host. Set your Discord OAuth Client Secret, your personal Discord USER ID in `ADMIN_DISCORD_IDS` (pre-filled with the ID you provided), a random `JWT_SECRET` (32+ chars), and the API HTTPS URL in redirect settings. Never commit `.env`.
3. In Discord Developer Portal set OAuth redirect to `https://YOUR-API-HOST/api/auth/discord/callback`.
4. Set `ADMIN_FRONTEND_URL=https://msdfdfd22-jpg.github.io/owns-store/admin.html`.
5. In website `config.js`, set `API_BASE_URL` to your API HTTPS origin and set the bank details.
6. Upload the website root files (including `admin.html`, `admin.js`, `admin.css`, `config.js`) to the GitHub repository.

Orders are stored in SQLite; receipts stay private on the API host. The admin endpoints require a valid Discord OAuth JWT **and** a Discord user ID listed in `ADMIN_DISCORD_IDS`. The dashboard never receives stored license keys. A license is returned only by `/api/me/orders` to the matching customer. Approvals start the subscription clock. The dashboard refreshes every five seconds.

Back up `data/` and `private-uploads/` on persistent storage. GitHub Pages alone cannot run this API.
