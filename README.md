# GitHub Profile Analyzer

A backend service that analyzes a GitHub user's public profile using the GitHub REST API and stores useful insights in a MySQL database.

## Tech Stack

- **Node.js**
- **Express.js**
- **MySQL** (via `mysql2`)
- **GitHub REST API** (third-party API)

## Features

- Fetch public profile data from GitHub using a username
- Compute and store useful insights:
  - Public repo count, followers, following
  - Follower/following ratio
  - Account age (days & years)
  - Total stars & forks across public repos
  - Most used language + top 5 languages
  - Most starred repo
  - A composite "activity score"
- `POST /api/profile/analyze/:username` — analyze & store/update a profile
- `GET /api/profile` — list all analyzed profiles (with sorting & pagination)
- `GET /api/profile/:username` — get a single stored profile
- `DELETE /api/profile/:username` — remove a stored profile (bonus)

## Project Structure

```
github-profile-analyzer/
├── app.js                     # Express app setup, middleware, routes
├── server.js                  # Entry point, starts server + inits DB
├── config/
│   └── db.js                  # MySQL pool + auto DB/table creation
├── controllers/
│   └── profileController.js   # Request handlers / business logic
├── routes/
│   └── profileRoutes.js       # /api/profile routes
├── services/
│   └── githubService.js       # GitHub API calls + insight computation
├── models/
│   └── schema.sql             # SQL schema (manual reference / export)
├── postman_collection.json    # Postman collection for testing
├── .env.example                # Environment variable template
└── package.json
```

## Setup Instructions

### 1. Prerequisites

- Node.js v18+
- A running MySQL server (local or hosted, e.g. PlanetScale, Railway, AWS RDS)

### 2. Install dependencies

```bash
cd github-profile-analyzer
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

```env
PORT=5000

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=github_analyzer

# Optional but recommended (raises GitHub rate limit from 60 -> 5000 req/hr)
GITHUB_TOKEN=
```

> The app automatically creates the database and `profiles` table on startup — you don't need to run `schema.sql` manually. It's included for reference/export purposes.

### 4. Run the server

```bash
npm start
# or, with auto-reload during development:
npm run dev
```

The server starts at `http://localhost:5000`.

## API Reference

### Analyze a profile
```
POST /api/profile/analyze/:username
```
Fetches the given user from GitHub, computes insights, and inserts/updates the record in MySQL.

**Example:**
```bash
curl -X POST http://localhost:5000/api/profile/analyze/octocat
```

### List all analyzed profiles
```
GET /api/profile?sortBy=followers&order=desc&limit=20&page=1
```
Optional query params: `sortBy` (followers | following | public_repos | total_stars | activity_score | analyzed_at | username), `order` (asc|desc), `limit`, `page`.

### Get a single profile
```
GET /api/profile/:username
```

### Delete a profile
```
DELETE /api/profile/:username
```

## Database Schema

See [`models/schema.sql`](./models/schema.sql). Core table: **`profiles`**

| Column | Type | Description |
|---|---|---|
| id | INT PK | Auto-increment ID |
| github_id | BIGINT | GitHub's numeric user ID (unique) |
| username | VARCHAR | GitHub login (unique) |
| name, bio, company, location, blog, email | VARCHAR/TEXT | Profile metadata |
| public_repos, public_gists, followers, following | INT | Raw GitHub counts |
| follower_following_ratio | DECIMAL | Derived insight |
| account_age_days / account_age_years | INT/DECIMAL | Derived from `created_at` |
| total_stars, total_forks | INT | Summed across public repos |
| most_used_language, top_languages | VARCHAR/JSON | Language breakdown |
| most_starred_repo, most_starred_repo_stars | VARCHAR/INT | Best-performing repo |
| activity_score | DECIMAL | Composite engagement metric |
| analyzed_at, last_refreshed_at | TIMESTAMP | Bookkeeping |

## Deployment

This app can be deployed to any Node-friendly host (Render, Railway, Fly.io, EC2, etc.) paired with a managed MySQL instance. Set the environment variables from `.env.example` in your host's dashboard and run `npm start`.

## Postman

Import [`postman_collection.json`](./postman_collection.json) into Postman to test all endpoints. Update the `baseUrl` and `username` collection variables as needed.
