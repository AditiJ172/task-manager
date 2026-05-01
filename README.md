# TaskFlow — Team Task Manager

A full-stack web application for managing projects and tasks with role-based access control.

![Tech Stack](https://img.shields.io/badge/Stack-Node.js%20%7C%20React%20%7C%20PostgreSQL-blue)

## 🚀 Live Demo
- **Live URL**: [https://your-app.railway.app](https://your-app.railway.app)
- **GitHub**: [https://github.com/yourusername/task-manager](https://github.com/yourusername/task-manager)

---

## ✨ Features

### Authentication
- JWT-based signup & login
- First registered user automatically becomes **Admin**
- Secure password hashing with bcrypt

### Role-Based Access Control
| Feature | Admin | Project Admin | Member |
|---|---|---|---|
| View all projects | ✅ | ✅ | Own only |
| Create projects | ✅ | ✅ | ✅ |
| Delete any project | ✅ | Own only | ❌ |
| Manage members | ✅ | Own project | ❌ |
| Create tasks | ✅ | ✅ | ✅ |
| Edit any task | ✅ | ✅ | Own/Assigned |
| Delete tasks | ✅ | ✅ | Own only |
| Manage users | ✅ | ❌ | ❌ |

### Project Management
- Create, update, delete projects
- Add/remove team members with roles (Admin/Member)
- Project status tracking (active/completed/archived)

### Task Management
- Create tasks with title, description, status, priority, due date, assignee
- Two views: **Table view** and **Kanban board**
- Quick status updates directly in table
- Task filters by status and priority

### Dashboard
- Summary stats: Total, Todo, In Progress, Done, Overdue
- Recent tasks list
- Overdue tasks alert

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, React Router 6, Vite, CSS |
| **Backend** | Node.js, Express.js |
| **Database** | PostgreSQL with Sequelize ORM |
| **Auth** | JWT + bcryptjs |
| **Validation** | express-validator |
| **Deployment** | Railway |

---

## 📁 Project Structure

```
task-manager/
├── backend/
│   └── src/
│       ├── config/         # Database connection
│       ├── controllers/    # Route handlers
│       ├── middleware/     # Auth middleware
│       ├── models/         # Sequelize models
│       ├── routes/         # Express routes
│       └── index.js        # App entry point
├── frontend/
│   └── src/
│       ├── components/     # Reusable components (Layout)
│       ├── context/        # React context (Auth)
│       ├── pages/          # Page components
│       ├── utils/          # API helper
│       └── App.jsx
├── railway.toml            # Railway deployment config
└── README.md
```

---

## 🔌 REST API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |

### Projects
| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/projects` | All members |
| POST | `/api/projects` | All members |
| GET | `/api/projects/:id` | Project members |
| PUT | `/api/projects/:id` | Project admin |
| DELETE | `/api/projects/:id` | Project admin |
| POST | `/api/projects/:id/members` | Project admin |
| DELETE | `/api/projects/:id/members/:memberId` | Project admin |

### Tasks
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/tasks/dashboard` | Dashboard stats |
| GET | `/api/tasks/project/:projectId` | Project tasks |
| POST | `/api/tasks/project/:projectId` | Create task |
| PUT | `/api/tasks/:taskId` | Update task |
| DELETE | `/api/tasks/:taskId` | Delete task |

### Users (Admin only)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users` | List all users |
| PUT | `/api/users/:id/role` | Update user role |

---

## ⚙️ Local Development Setup

### Prerequisites
- Node.js v18+
- PostgreSQL 14+

### 1. Clone & Install
```bash
git clone https://github.com/yourusername/task-manager.git
cd task-manager
```

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your PostgreSQL credentials
npm install
npm run dev    # Starts on port 5000
```

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
# .env: VITE_API_URL=http://localhost:5000/api
npm install
npm run dev    # Starts on port 5173
```

### 4. Database
PostgreSQL database is auto-created/synced via Sequelize on first run. No manual migrations needed.

---

## 🚂 Deployment on Railway

### Step 1: Create a Railway Account
Go to [railway.app](https://railway.app) and sign up.

### Step 2: Create a PostgreSQL database
1. New Project → Add Service → PostgreSQL
2. Copy the `DATABASE_URL` from the Variables tab

### Step 3: Deploy the app
1. New Service → GitHub Repo → select your repo
2. Add environment variables:
   ```
   DATABASE_URL=<from PostgreSQL service>
   JWT_SECRET=<generate a long random string>
   NODE_ENV=production
   PORT=5000
   ```
3. Railway auto-detects `railway.toml` and builds/deploys

### Step 4: Frontend Environment
If deploying frontend separately, add:
```
VITE_API_URL=https://your-backend.railway.app/api
```

### Step 5: Done!
Visit your Railway-generated URL. The database tables are auto-created on first start.

---

## 🔐 Default Credentials (Demo)
Create an account via /signup. The **very first** user registered becomes Admin automatically.

---

## 📊 Database Schema

```
Users           Projects          Tasks
------          --------          -----
id (UUID)       id (UUID)         id (UUID)
name            name              title
email           description       description
password        status            status (todo/in_progress/done)
role            ownerId →Users    priority (low/medium/high)
createdAt       createdAt         dueDate
updatedAt       updatedAt         projectId →Projects
                                  assigneeId →Users
ProjectMembers                    createdById →Users
--------------                    createdAt
id                                updatedAt
projectId →Projects
userId →Users
role (admin/member)
```

---

## 👨‍💻 Author
Built for Ethara AI Software Engineer Internship Assignment.
