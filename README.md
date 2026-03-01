# Netlify fix

This fixes the Netlify build error by:
- Using `npm install` (no package-lock required)
- Correcting publish directory when base is `frontend` (publish should be `dist`)

Set env var on Netlify:
- VITE_BACKEND_URL = https://your-backend.example.com
