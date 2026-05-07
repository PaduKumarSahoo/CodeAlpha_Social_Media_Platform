# 🌐 NexusHub — Social Media Platform

<div align="center">

### 🚀 Modern Full-Stack Social Media Web Application

A premium social networking platform built using **Node.js**, **Express.js**, **MySQL**, and **Vanilla JavaScript** with a beautiful **glassmorphism UI** and responsive modern design.

<img src="https://img.shields.io/badge/Node.js-Backend-green?style=for-the-badge&logo=node.js" />
<img src="https://img.shields.io/badge/Express.js-Framework-black?style=for-the-badge&logo=express" />
<img src="https://img.shields.io/badge/MySQL-Database-blue?style=for-the-badge&logo=mysql" />
<img src="https://img.shields.io/badge/JavaScript-Frontend-yellow?style=for-the-badge&logo=javascript" />

</div>

---

# ✨ Features

## 🔐 Authentication System
- JWT-based secure authentication
- User Registration & Login
- Password hashing using bcrypt

## 📝 Post Management
- Create text posts
- Delete own posts
- 500-character post limit
- Real-time feed updates

## ❤️ Social Interaction
- Like / Unlike posts
- Comment system
- Delete own comments
- Follow & unfollow users

## 👤 User Profiles
- Editable profile information
- Display name & bio
- Avatar/Profile image URL
- Followers & following count

## 📰 Feed & Explore
- Personalized news feed
- Explore public posts
- Suggested users panel
- Real-time user search

## 📱 Responsive UI
- Mobile-friendly design
- Glassmorphism effects
- Smooth animations
- Bottom navigation for mobile

---

# 🛠️ Tech Stack

## ⚙️ Backend
- Node.js
- Express.js
- MySQL
- JWT Authentication
- bcryptjs
- express-validator
- dotenv

## 🎨 Frontend
- HTML5
- CSS3
- Vanilla JavaScript
- Responsive Design
- Glassmorphism UI

---

# 📂 Project Structure

```bash
Social_Media_Platform/
│
├── db/
│   └── init.sql
│
├── middleware/
│   └── auth.js
│
├── routes/
│   ├── auth.js
│   ├── posts.js
│   └── users.js
│
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── server.js
├── db.js
├── package.json
├── .env.example
└── README.md
```

---

# 🚀 Getting Started

## 1️⃣ Clone Repository

```bash
git clone https://github.com/PaduKumarSahoo/CodeAlpha_Social_Media_Platform.git
```

## 2️⃣ Open Project Folder

```bash
cd CodeAlpha_Social_Media_Platform
```

## 3️⃣ Install Dependencies

```bash
npm install
```

---

# 🗄️ Database Setup

## Start MySQL

```bash
mysql -u root -p
```

## Run Database Schema

```sql
SOURCE db/init.sql;
```

This creates:
- users table
- posts table
- comments table
- likes table
- follows table

---

# ⚙️ Environment Variables

Create `.env` file:

```env
DB_HOST=localhost
DB_USER=root
DB_PASS=your_password
DB_NAME=social_media
JWT_SECRET=your_secret_key
PORT=3000
```

---

# ▶️ Run Application

## Development Mode

```bash
npm run dev
```

## Production Mode

```bash
npm start
```

Open in browser:

```text
http://localhost:3000
```

---

# 🔒 Security Features

✔ Password Hashing with bcrypt  
✔ JWT Authentication  
✔ Input Validation  
✔ Protected Routes  
✔ Sanitized Requests  
✔ Secure API Structure  

---

# 📡 REST API Modules

| Module | Description |
|---|---|
| Auth API | Register & Login |
| Posts API | CRUD Posts |
| Comments API | Manage Comments |
| Likes API | Toggle Likes |
| Users API | Search & Follow |

---

# 📱 Responsive Design

Optimized for:

- 💻 Desktop
- 📱 Mobile
- 📲 Tablets

---

# 🌟 Future Improvements

- Real-time Chat System
- Story Feature
- Media Uploads
- Notifications
- Dark/Light Theme Toggle
- WebSocket Integration

---

# 👨‍💻 Author

## Pradyumna Sahoo

### 🔗 GitHub
https://github.com/PaduKumarSahoo

---

# 📜 License

This project is developed for educational and internship purposes.

---

<div align="center">

## ⭐ Star this repository if you like this project ⭐

Made with ❤️ using Node.js & JavaScript

</div>
