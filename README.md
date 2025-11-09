# Simple Educational Proxy (ready to deploy)

This is a minimal educational proxy (Express) protected by a simple password (`max2025` by default).
**Do not use to bypass restrictions or access private networks.**

## Files included
- server.js
- package.json
- public/login.html
- public/index.html

## Run locally
1. `npm install`
2. `PROXY_PASSWORD=max2025 node server.js` or `node server.js`
3. Open http://localhost:3000/login

## Deploying (recommended options)
### Render (recommended for beginners)
1. Push this repository to GitHub.
2. Create a new **Web Service** on Render and connect the GitHub repo. Render will detect Node.js and deploy automatically.
3. Set environment variables on Render:
   - `PROXY_PASSWORD` (optional — set to a secure password, default is `max2025`)
   - `SESSION_SECRET` (set to a long random string)
4. Click deploy. Your service will be available at `<your-service>.onrender.com`.
Render docs: https://render.com/docs/deploy-node-express-app

### Railway
1. Push repo to GitHub.
2. Create a new project on Railway and deploy from GitHub.
3. Set `PROXY_PASSWORD` and `SESSION_SECRET` in Railway environment variables.
Railway docs: https://docs.railway.app/guides/express

### Replit (fast, beginner-friendly)
1. Create a new Repl from GitHub import.
2. Start the Repl — Replit will run the server; use "Publish" to get a public URL.
Replit docs: https://replit.com/deployments

## Security notes
- Use HTTPS in production.
- Change `PROXY_PASSWORD` and `SESSION_SECRET` environment variables.
- Consider using a persistent session store (Redis) for production.
- Add stricter rate limits and login brute-force protections.

