# Task Manager

This is a simple Node.js task management project built with Express, EJS, and MongoDB.

## Problem It Solves

This project helps users manage daily work in one place. A user can create an account, log in, add tasks, update them, track status, and remove tasks when they are no longer needed. Also user can view all tasks created by all users.

## What It Does

- User registration and login
- Password reset by email
- Create, edit, delete, and view tasks
- Update task status and priority
- View personal tasks and all tasks
- Basic form validation and session-based authentication
- Pagination on listing page
- CSRF protection and flash messages are included. 

## How It Works

- Express - handles routes and server logic
- EJS - renders the frontend pages
- MongoDB - stores users and tasks
- Mongoose - ODM library to connect MongoDB to NodeJS
- express-session - Authentication / session
- express-validation - for validation 
- bcryptjs - for encryption passowrd protection
- SendGrid - sends registration and password reset emails
- conncet-flash - for flash message


## Project Structure

```text
controllers/   Request handling logic
models/        MongoDB models and database connection
routes/        App routes
middleware/    Custom middleware
views/         EJS templates
public/        Static files such as CSS
app.js         Main application entry point
```

## How To Run

1. Install dependencies:

```bash
npm install
```

2. Make sure MongoDB is running locally on:

```text
mongodb://localhost:27017/task-manager
```

3. Add a `.env` file with your SendGrid API key:

```env
SGAPIKEY=your_sendgrid_api_key
```

4. Start the project:

```bash
npm start
```

For development:

```bash
npm run dev
```

5. Open in browser:

```text
http://localhost:3000
```