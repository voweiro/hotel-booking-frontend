# SkyStay Hotels Frontend

Fully responsive HTML/CSS/JS frontend for SkyStay Hotels.

## Run Locally

1. Set backend URL:

   - Open DevTools console and run:

     `localStorage.setItem('API_BASE_URL', 'http://localhost:5000')`

2. Serve the `public` folder with any static server:

   - PowerShell:

     `cd frontend/public`

     `python -m http.server 8080` or `npx serve .`

3. Open `http://localhost:8080`.

## Deploy to Vercel

1. Create a new Vercel project, select this repository, set `public/` as the root or framework None.
2. After deploy, set backend base URL from the browser console:

   `localStorage.setItem('API_BASE_URL', 'https://your-render-backend.onrender.com')`

3. Reload the page.

## Pages

- `index.html` homepage with hero and search.
- `hotels.html` search results.
- `hotel.html` hotel details and booking modal.
- `login.html` and `signup.html` auth forms.
- `dashboard.html` protected bookings list.