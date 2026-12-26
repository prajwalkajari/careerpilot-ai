# CareerPilot AI 🚀

**AI-Powered Personalized Career Counselling Platform**

CareerPilot AI helps students discover suitable career paths, identify skill gaps, build personalized learning roadmaps, and prepare for their professional future using Artificial Intelligence.

## ✨ Key Features

- **Career DNA Assessment:** Understand your interests, strengths, skills, and career goals.
- **AI Career Recommendations:** Discover career options with compatibility scores and skill-match insights.
- **Personalized Learning Roadmap:** Follow structured learning plans and track task completion.
- **AI Career Mentor:** Get AI-powered guidance on careers, skills, and interview preparation.
- **Certificate Generation:** Earn completion certificates with QR-based verification.
- **Resume Assistance:** Access resume-related support.
- **Career What-If Analysis:** Explore alternative career possibilities.

## 🛠️ Technology Stack

**Frontend**
- HTML5
- CSS3
- JavaScript

**Backend**
- Python
- FastAPI
- SQLAlchemy

**Database**
- MySQL

**AI**
- Google Gemini API
- Machine Learning libraries

## 📁 Project Structure

```text
careerpilot-ai/
├── backend/
│   ├── api/
│   ├── models/
│   ├── schemas/
│   ├── services/
│   ├── main.py
│   └── requirements.txt
├── database/
│   ├── schema.sql
│   └── seed_data.sql
├── frontend/
│   ├── css/
│   ├── js/
│   ├── index.html
│   ├── dashboard.html
│   ├── assessment.html
│   ├── roadmap.html
│   └── mentor.html
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd careerpilot-ai
```

### 2. Create and activate a Python virtual environment

```bash
cd backend
python -m venv venv
```

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```bash
python -m pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file inside the `backend` directory.

Configure your MySQL database credentials, JWT secret, and Gemini API credentials using the environment variable names required by the backend configuration.

**Never upload your `.env` file or API keys to GitHub.**

### 5. Configure MySQL

Create the database in MySQL and import the required SQL files from the `database` folder.

### 6. Start the backend server

From the `backend` directory, run:

```bash
python -m uvicorn main:app --reload
```

### 7. Open the application

Visit:

```text
http://127.0.0.1:8000/
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

## 🔐 Security

- JWT-based authentication.
- Password hashing.
- Environment-based secret configuration.
- Protected API endpoints.

## 🎯 Project Objective

To make career guidance more accessible, personalized, and practical by combining Artificial Intelligence, skill analysis, and structured learning roadmaps.

## 👨‍💻 Developed For

A student-focused AI career counselling project.

**CareerPilot AI — Don't Guess Your Future. Discover Your Potential.**