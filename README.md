# 🎯 AI Job Matcher

An AI-powered job matching system that automatically scans multiple job boards daily, scores each job against your resume using LLaMA 3.3 AI, and sends a daily email digest with only the highest matching roles.

---

## 🚀 Features

- **AI Resume Parser** — Upload your PDF resume and AI extracts your skills, experience, and role automatically
- **Smart Job Matching** — Fetches real jobs from 3 free APIs and scores each one 0–100% against your profile
- **Daily Email Digest** — Automatically emails you every morning at 8AM IST with top matched jobs
- **Application Tracker** — Track every job from Matched → Applied → Interview → Offer
- **Manual Trigger** — Run job matching anytime with the "Run Now" button
- **React Dashboard** — Clean UI to view matches, scores, and manage applications

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express.js |
| Frontend | React.js |
| Database | MySQL |
| AI | Groq API (LLaMA 3.3 70B) |
| PDF Parsing | pdf-parse, Multer |
| Job APIs | Himalayas, RemoteOK, Jobicy |
| Email | Nodemailer + Gmail SMTP |
| Scheduler | node-cron |

---

## 📁 Project Structure

```
job-matcher/
├── src/
│   ├── controllers/
│   │   └── profile.controller.js   # API request handlers
│   ├── routes/
│   │   └── profile.routes.js       # API route definitions
│   ├── utils/
│   │   ├── ai.utils.js             # Groq AI — profile extraction + job scoring
│   │   ├── jobs.utils.js           # Fetch jobs from 3 APIs
│   │   ├── matcher.utils.js        # Core matching engine
│   │   ├── email.utils.js          # HTML email builder + sender
│   │   ├── pdf.utils.js            # PDF text extraction
│   │   └── upload.middleware.js    # Multer file upload config
│   ├── config/
│   │   ├── db.js                   # MySQL connection pool
│   │   └── groq.js                 # Groq AI client
│   ├── cron/
│   │   └── daily.cron.js           # 8AM daily job matching scheduler
│   └── app.js                      # Express server entry point
├── sql/
│   └── schema.sql                  # Database schema
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── UploadPage.jsx      # Resume upload page
│   │   │   └── DashboardPage.jsx   # Job matches dashboard
│   │   └── App.js
│   └── package.json
├── .env.example
└── package.json
```

---

## ⚙️ How It Works

```
User uploads Resume PDF
        ↓
Multer saves file → pdf-parse extracts text
        ↓
Groq LLaMA AI extracts structured profile
(name, skills, experience, role, location)
        ↓
Fetches real jobs from Himalayas + RemoteOK + Jobicy
        ↓
Groq LLaMA AI scores each job 0-100% match
(with matching skills, missing skills, recommendation)
        ↓
Top matches saved to MySQL
        ↓
Beautiful HTML email sent via Gmail SMTP
        ↓
Repeats automatically every morning at 8AM IST (node-cron)
```

---

## 🔧 Setup & Installation

### Prerequisites
- Node.js v18+
- MySQL 8+
- Gmail account with App Password
- Groq API key (free at console.groq.com)

### 1. Clone the repository
```bash
git clone https://github.com/your-username/job-matcher.git
cd job-matcher
```

### 2. Setup the database
```bash
mysql -u root -p < sql/schema.sql
```

### 3. Configure environment variables
```bash
cp .env.example .env
```

Edit `.env` with your values:
```dotenv
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=job_matcher
GROQ_API_KEY=gsk_your_groq_key
GROQ_MODEL=llama-3.3-70b-versatile
GMAIL_USER=your@gmail.com
GMAIL_APP_PASSWORD=your_16_digit_app_password
CRON_SCHEDULE=0 8 * * *
```

### 4. Install and run backend
```bash
npm install
npm run dev
# Backend runs on http://localhost:5000
```

### 5. Install and run frontend
```bash
cd frontend
npm install
npm start
# Frontend runs on http://localhost:3000
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/profile/upload` | Upload resume PDF + create profile |
| GET | `/api/profile/:email/matches` | Get all matched jobs |
| PATCH | `/api/profile/:email/matches/:id/status` | Update application status |
| POST | `/api/profile/:email/run-now` | Manually trigger job matching |
| GET | `/health` | Health check |

---

## 📧 Daily Email Digest

Every morning at 8AM IST the system automatically:
1. Reads all saved profiles from database
2. Fetches fresh jobs from 3 job APIs
3. Scores each job against the profile using AI
4. Sends an email showing top matches with score, company, salary and apply link

Sample email subject:
```
🔥 5 strong job matches found today! (Best: 92% match)
```

---

## 🎯 Job Sources

| Source | Type | API Key Required |
|---|---|---|
| [Himalayas](https://himalayas.app) | Remote tech jobs | ❌ Free |
| [RemoteOK](https://remoteok.com) | Remote jobs | ❌ Free |
| [Jobicy](https://jobicy.com) | Remote tech jobs | ❌ Free |

---

## 📊 Database Schema

| Table | Purpose |
|---|---|
| `profiles` | Candidate resume data, skills, experience |
| `jobs` | Fetched job listings from APIs |
| `applications` | Match score + status per profile per job |
| `digests` | History of daily emails sent |

---

## 🔒 Security

- Resume files deleted immediately after text extraction
- `.env` file excluded from version control
- Gmail App Password used instead of actual Gmail password
- Rate limiting on all API endpoints

---

## 👤 Author

**Naveen M**  
Senior Node.js Backend Engineer  
[GitHub](https://github.com/naveen-099) · [LinkedIn](https://linkedin.com/in/your-profile)

---

## 📄 License

MIT License — feel free to use and modify!
