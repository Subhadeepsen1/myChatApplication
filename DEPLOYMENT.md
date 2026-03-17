# Deployment Guide

This chat application consists of a **React Frontend** and a **Node.js/Socket.io Backend** with a **MongoDB** database. Due to WebSocket requirements, the frontend and backend must be deployed differently.

## 1. Database Deployment (MongoDB Atlas)
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a free cluster.
2. In Database Access, create a user and password.
3. In Network Access, allow access from anywhere (`0.0.0.0/0`).
4. Copy the connection string (URI).

## 2. Backend Deployment (Render or Railway)
Vercel is serverless and does not support the long-lived WebSockets needed by Socket.io. We recommend **Render.com** (Free tier available).

1. Push your `backend` folder to a GitHub repository.
2. Go to [Render](https://render.com/), click "New" -> "Web Service".
3. Connect your GitHub repository.
4. Set the Root Directory to `backend` (if you pushed the whole repo) or leave blank if you pushed just the backend.
5. Set Build Command to `npm install`.
6. Set Start Command to `npm start`.
7. Add Environment Variables:
   - `MONGO_URI` = `<Your MongoDB connection string from step 1>`
   - `JWT_SECRET` = `your_super_secret_string`
   - `PORT` = `5000`
8. Deploy! Copy the backend live URL once it's done (e.g., `https://chat-backend.onrender.com`).

## 3. Frontend Deployment (Vercel)
Vercel is perfect for the React app.

1. Open `frontend/src/pages/Login.jsx`, `Signup.jsx`, and `Chat.jsx`.
2. Find the URL `http://localhost:5000` in those files.
3. Replace it with your new Render backend URL (e.g., `https://chat-backend.onrender.com`).
4. Push your `frontend` code to GitHub.
5. Go to [Vercel](https://vercel.com) -> Add New Project -> Import your frontend repository.
6. The framework preset should automatically detect `Vite`.
7. Just click "Deploy". Vercel will install dependencies and build your React app.
8. Done! Your chat app is live.
