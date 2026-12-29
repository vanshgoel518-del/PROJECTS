# Experiment 12 — Student Management System

A MERN application with a React/Vite frontend, Express API and MongoDB storage. Docker Compose runs the complete stack locally. Render configuration is provided for a separate API web service and static frontend.

## Features
- Add students with roll number, name, age and branch.
- List records stored in MongoDB and delete individual records.
- Update records through the PUT API.
- Check API health at /health.

## Requirements
Node.js 22.12 or later with npm, and a running MongoDB server or Atlas database. For the container option, use Docker Desktop with Compose.

## Run locally
Open two terminals in this project root.

Backend
~~~powershell
cd backend
npm ci
Copy-Item .env.example .env
npm run dev
~~~

Frontend
~~~powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
~~~

Open http://localhost:5173. The API is at http://localhost:5000. Change backend/.env if your MongoDB connection differs. If you change the API port, update frontend/.env too. Restart Vite after changing environment variables.

## Run with Docker Compose
From the project root with Docker running

~~~powershell
docker compose up --build -d
docker compose ps
docker compose logs backend
~~~

Open http://localhost:5173. Compose starts MongoDB, the API on port 5000 and the frontend on port 5173. The browser calls the API through localhost:5000. MongoDB data is stored in the student-data volume.

Stop the containers with

~~~powershell
docker compose down
~~~

The named volume remains available for the next run.

## API endpoints

| Method | Path | Result |
| --- | --- | --- |
| GET | /health | 200, status ok |
| GET | /api/students | 200, student array |
| POST | /api/students | 201, created student |
| PUT | /api/students/:id | 200, updated student |
| DELETE | /api/students/:id | 200, confirmation |

Example POST JSON

~~~json
{"rollNo":"CSE301","name":"Aditi","age":20,"branch":"CSE"}
~~~

Use the returned _id for PUT or DELETE. Invalid input returns 400 and unknown IDs return 404.

## Verify
1. Add a student using the form. Confirm the success message and the new list entry.
2. Refresh the browser. The record should remain in MongoDB.
3. Delete the student and confirm it disappears.
4. Open http://localhost:5000/health to see `{"status":"ok"}`.

## Deploy to Render
The included render.yaml is a Blueprint for a standalone repository with backend and frontend at its root. Render deployment requires your own Render account and MongoDB Atlas connection.

1. Push this project to GitHub. In Render, create a Blueprint from that repository, or create the two services manually.
2. For the backend web service use root directory `backend`, build command `npm ci` and start command `npm start`. Set MONGODB_URI to your Atlas connection string and CLIENT_ORIGIN to the deployed frontend's exact HTTPS origin. Render supplies PORT. Use /health as the health check path.
3. For the static frontend use root directory `frontend`, build command `npm ci && npm run build` and publish directory `dist`. Set VITE_API_BASE_URL to the deployed backend's public HTTPS URL.
4. Deploy the backend, set the frontend API URL and deploy the frontend. Update CLIENT_ORIGIN on the backend once the frontend URL is known.
5. Open the deployed frontend, add a record, refresh and verify it persists. Check the backend logs for MongoDB connected.

If this project lives inside the workshop repository, copy render.yaml to the repository root and change its rootDir values to `Experiment-12-MERN-Student-System/backend` and `Experiment-12-MERN-Student-System/frontend` before creating a Blueprint. The manual service settings need the same directory prefixes.

VITE_API_BASE_URL is embedded during the frontend build. Rebuild after changing it. Keep database credentials in backend environment settings only. Do not commit .env or node_modules.

## Submission
Capture genuine screenshots of the application, add/delete results, Docker status and deployed application when available. Save them in the workshop output folder using names such as Experiment-12.png.
