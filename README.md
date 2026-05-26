# Cineverse

A responsive movie streaming web app with backend upload support, admin access, streaming quality selection, and download support.

## Features

- Admin login with `korantengoffei37@gmail.com` and password `Admin@123`
- Video upload with poster image and multiple quality versions (360p, 480p, 720p, 1080p)
- User-facing browse page with search
- Streaming via HTTP range requests
- Download links for each available quality
- Responsive layout for desktop and mobile

## Run locally

1. Open a terminal in `d:\SITE`
2. Install dependencies:

```bash
npm install
```

3. Start the server:

```bash
npm start
```

4. Open `http://localhost:3000`

5. Admin dashboard: `http://localhost:3000/admin`

## Uploading videos

- Use the admin page to upload a poster image and at least one video quality.
- The server stores files under `uploads/posters` and `uploads/videos`.
- Movies are saved in `db.json`.
