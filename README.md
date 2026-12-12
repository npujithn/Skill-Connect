# Skill Connect

Skill Connect is a web-based platform designed to connect customers with local service providers such as carpenters, electricians, painters, plumbers, mechanics, and other workers.

Customers can create an account, browse workers by service category and location, send job requests, and view accepted connections. Workers can register with their trade details, review incoming job requests, and accept or decline them.

## Features

- Separate customer and worker registration/login flows
- Worker discovery by service category
- Optional location-based filtering
- Customer-to-worker job requests
- Worker acceptance or rejection of job requests
- Accepted connection details for customers and workers
- Profile viewing, updating, and deletion
- Session-based authentication

## Tech Stack

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js, Express.js
- **Session management:** express-session and session-file-store
- **Data storage:** JSON files

## Project Structure

```text
Skill-Connect/
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── signup.html
│   ├── customer-home.html
│   ├── worker-home.html
│   ├── style.css
│   └── script.js
├── backend/
│   ├── server.js
│   └── data/
│       ├── customer.json
│       ├── worker.json
│       └── jobs.json
├── package.json
├── package-lock.json
└── README.md
```

## Requirements

- Node.js (LTS recommended)
- npm

Check that Node.js and npm are installed:

```bash
node --version
npm --version
```

## Run Locally

1. Clone this repository:

   ```bash
   git clone https://github.com/YOUR-USERNAME/Skill-Connect.git
   ```

2. Move into the project directory:

   ```bash
   cd Skill-Connect
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Set a session secret (recommended), then start the backend server. In PowerShell:

   ```powershell
   $env:SESSION_SECRET = "replace-this-with-a-long-random-secret"
   npm start
   ```

   On macOS/Linux:

   ```bash
   SESSION_SECRET="replace-this-with-a-long-random-secret" npm start
   ```

5. Open the application in your browser:

   [http://localhost:3000](http://localhost:3000)

The Express server serves the frontend files and provides the API endpoints. The JSON data files in `backend/data/` are initialized as empty arrays when needed.

## Main API Routes

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/session` | Check the current login session |
| POST | `/api/signup` | Register a customer or worker |
| POST | `/api/login` | Log in |
| POST | `/api/logout` | Log out |
| GET | `/api/workers/:workType` | Find workers by service type |
| GET | `/api/connections/:userId/:role` | Get accepted connections |
| GET | `/api/profile/:id/:role` | View a profile |
| PUT | `/api/profile` | Update a profile |
| DELETE | `/api/profile/:id/:role` | Delete a profile |
| POST | `/api/jobs` | Create a job request |
| GET | `/api/jobs/worker/:workerId` | View requests received by a worker |
| GET | `/api/jobs/customer/:customerId` | View requests created by a customer |
| PUT | `/api/jobs/:jobId` | Update a job request status |
| DELETE | `/api/jobs/:jobId` | Delete a job request |

## Important Security Notes

This repository is prepared with empty JSON data files. Do not commit real customer or worker information.

Before using this project beyond a local demonstration, improve the current authentication and data handling:

- Set a strong, unique `SESSION_SECRET` environment variable before running the server. The code has a development-only fallback; never rely on that fallback in production.
- Do not store Aadhaar numbers or plain-text passcodes in JSON files. Use a secure database and password hashing; avoid collecting Aadhaar unless there is a lawful, necessary reason and appropriate safeguards.
- Remove debug logs that print login credentials or user records.
- Configure secure session cookies, HTTPS, and appropriate CORS settings for deployment.
- Add input validation, authorization checks, and production error handling.

## Contributing

1. Fork the repository.
2. Create a feature branch.
3. Commit your changes.
4. Open a pull request.

## License

No license has been specified yet. Add a license file before allowing others to reuse or distribute this project.
