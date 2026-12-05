# ALMS – Academic Learning Management System

ALMS is a web-based Learning Management System developed as my CS50 Web Programming with Python and JavaScript final project. It is designed to provide a centralised platform for university academic activities, connecting students, lecturers, and administrators through course management, enrolment workflows, assignment distribution, submissions, grading, and administrative management.

The application uses React for the frontend, Django and Django REST Framework for the backend, and MySQL for data storage. The frontend communicates with the backend through REST APIs, while JWT authentication and role-based permissions control access to different features.

---

## Distinctiveness and Complexity

I chose to develop a Learning Management System because I noticed that many educational institutions in Sri Lanka rely on similar existing LMS platforms for managing their academic activities. I wanted to explore the possibility of creating something different: a modern, user-friendly learning platform built using modern web technologies, with a fresh design and an approach that could make everyday academic activities easier for both students and lecturers. Rather than simply accepting the existing solutions, I wanted to challenge myself to build an alternative of my own.

ALMS brings several connected academic workflows into one application. Students, lecturers, and administrators have different responsibilities and access different features depending on their roles. Students can browse courses, request enrolment, access assignments, submit their work, and receive grades and feedback. Lecturers can manage their courses, review enrolment requests, distribute assignments, review submissions, and provide grades and feedback. Administrators have broader responsibilities for managing users, courses, and other platform activities.

The project is complex because these features depend on relationships between users, courses, enrolments, assignments, and submissions. For example, a student must have an approved enrolment before accessing the relevant course assignments. An assignment belongs to a course, and a submission must be associated with the correct student and assignment. These relationships are represented through Django models and relational database relationships.

One of the important parts of the backend is its role-based access control system. Different users must have different levels of access. For example, a student should not be able to approve their own enrolment request, and a lecturer should not be able to manage another lecturer's courses. I implemented permission checks, queryset filtering, and object-level permissions to enforce these restrictions. The backend is responsible for security rather than relying only on frontend navigation or hidden interface elements.

Another challenging aspect was developing the React frontend and connecting it to the Django backend. Although I had already studied Python and Django through CS50, React, frontend state management, routing, and API integration introduced concepts that I had to learn independently. I learned how React components use state to update the interface, how `useEffect` manages operations such as fetching data, and how API helper functions separate HTTP communication from the page components.

Authentication also required coordination between the frontend and backend. The application uses JSON Web Tokens (JWT). I implemented a shared authentication context using React's Context API so that components can access the current user and authentication information without passing it through every intermediate component. The frontend also restores an existing session after a browser reload by using a stored refresh token to obtain a new access token and retrieve the current user's information.

The application follows a frontend-backend architecture. React handles the user interface and user interactions, while Django handles authentication, permissions, validation, business logic, and database operations. For example, when a student requests to join a course, React calls an API helper, which sends a POST request to Django with the course ID and JWT access token. Django identifies the student, checks the request, creates or updates the enrolment record, and returns a JSON response. React then updates its state and displays the new enrolment status.

I also introduced Docker and Docker Compose to make the application easier to run on another computer. The frontend, backend, and MySQL database operate as separate containers connected through Docker Compose. This separates the services and reduces the need to manually install and configure every dependency.

Together, these features demonstrate frontend development, backend development, API integration, relational database design, authentication, authorisation, file handling, automated testing, and containerisation. The complexity comes not just from the number of features, but from how these components work together to support complete academic workflows.

---

## Features

### Student

- Browse available courses.
- Request enrolment in courses.
- View enrolment status.
- Access assignments for approved courses.
- Submit assignment files.
- View grades and lecturer feedback.

### Lecturer

- Manage courses and course information.
- Review student enrolment requests.
- Approve or reject enrolment requests.
- Directly assign students to courses.
- Create and manage assignments.
- Review student submissions.
- Grade submissions and provide feedback.

### Administrator

- Manage user accounts.
- Create and manage courses.
- Update or deactivate user accounts.
- Monitor administrative activity records.

### General

- JWT-based authentication.
- Role-based access control.
- Protected frontend routes.
- REST API communication.
- MySQL database.
- Assignment file uploads.
- Administrative activity logging.

---

## Technologies Used

**Frontend**
- React
- JavaScript
- Vite
- React Router
- HTML and CSS

**Backend**
- Python
- Django
- Django REST Framework
- Simple JWT

**Database**
- MySQL 8.0

**Development Tools**
- Docker
- Docker Compose
- Git and GitHub
- VS Code

---

## Project Structure

The project is organised into separate frontend and backend directories.

### Root Directory

- `docker-compose.yml` – Defines the frontend, backend, and MySQL services, including their ports, networking, environment configuration, and startup dependencies.
- `.env.example` – Provides an example of the environment variables required to run the application.
- `.gitignore` – Specifies files and directories that should not be tracked by Git.
- `README.md` – Contains project documentation and setup instructions.
- `Daily-Documentation/` – Contains my day-by-day development notes. I used this folder to document new concepts I learned, particularly React, frontend development, API communication, and connecting the frontend to the Django backend.

### Backend

The `backend/` directory contains the Django application.

- `Dockerfile` – Defines how the backend Docker image is built.
- `requirements.txt` – Lists the Python dependencies required by the backend.
- `manage.py` – Django's command-line entry point.
- `config/` – Contains Django project configuration, including settings and URL routing.
- `core/` – Contains the main application functionality, including models, serializers, views, permissions, and tests.
- `media/` – Stores uploaded files, including assignment submissions.

Django models define the database structure and relationships. Serializers convert model data into JSON responses and validate incoming data. ViewSets handle API operations, while permission classes and queryset filtering control what authenticated users can access.

### Frontend

The `frontend/` directory contains the React application.

- `Dockerfile` – Defines how the frontend Docker image is built.
- `package.json` – Contains frontend dependencies and available scripts.
- `package-lock.json` – Records the installed npm dependency versions.
- `index.html` – Provides the HTML entry point.
- `src/` – Contains React components, pages, authentication context, API helper functions, routing, and styles.

The frontend uses a shared authentication context to manage the current user and access token. API helper modules handle communication with Django, while React components display the returned information and respond to user interactions.

---

## Installation and Setup

The recommended way to run ALMS is using Docker Compose.

### Requirements

- Git
- Docker Engine
- Docker Compose plugin

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Alms
```

Replace `YOUR_GITHUB_REPOSITORY_URL` with the actual GitHub repository URL.

### 2. Configure environment variables

Create a local environment file:

```bash
cp .env.example .env
```

Open `.env` and configure the required values using `.env.example` as a reference. These include Django configuration, database credentials, allowed hosts, CORS settings, and frontend API configuration.

Do not commit the `.env` file or expose its secret values publicly.

### 3. Build and start the application

```bash
docker compose up --build
```

Docker Compose builds and starts the frontend, backend, and MySQL containers. The backend waits for the database health check before starting.

### 4. Apply database migrations

Open another terminal in the project directory and run:

```bash
docker compose exec backend python manage.py migrate
```

### 5. Create an administrator account

```bash
docker compose exec backend python manage.py create_admin
```

Follow the prompts to create an administrator account.

### 6. Access the application

| Service | Address |
|---|---|
| Frontend | http://localhost:5174 |
| Backend API | http://localhost:8001/api/ |
| Django Admin | http://localhost:8001/admin/ |

---

## Authentication and API Communication

ALMS uses Simple JWT for API authentication.

The main authentication endpoints include:

- `POST /api/token/` – Obtains access and refresh tokens.
- `POST /api/token/refresh/` – Obtains a new access token using a refresh token.
- `GET /api/me/` – Retrieves information about the authenticated user.

The frontend stores authentication information in a shared React authentication context. Protected routes check whether a user is authenticated and whether their role is permitted to access a particular page.

However, frontend route protection is not treated as the actual security mechanism. Django independently checks authentication and permissions whenever protected API operations are requested.

API helper modules separate HTTP requests from React page components. For example, a lecturer creating an assignment triggers a request from the frontend, which is authenticated and validated by Django before the assignment is saved to the database.

---

## Database

ALMS uses MySQL 8.0 as its relational database.

Django models define the structure of the application's data, while migrations manage changes to the database schema.

To create new migrations after modifying models:

```bash
docker compose exec backend python manage.py makemigrations
docker compose exec backend python manage.py migrate
```

The MySQL database runs in a separate Docker container and uses a named Docker volume to persist its data.

---

## Testing

The backend includes automated Django tests covering application functionality and API behaviour.

To run the test suite:

```bash
docker compose exec backend python manage.py test
```

The backend test suite was executed against MySQL during development, and all 57 tests passed.

---

## Additional Information for CS50 Staff

The application can be started by following the Installation and Setup instructions above.

An administrator account can be created using:

```bash
docker compose exec backend python manage.py create_admin
```

The application uses MySQL rather than SQLite. The database is managed through Docker Compose, and its data is stored in a named Docker volume.

Useful Docker commands:

Stop the application without deleting its database:

```bash
docker compose stop
```

Start the existing containers again:

```bash
docker compose start
```

Check container status:

```bash
docker compose ps
```

View application logs:

```bash
docker compose logs -f
```

Avoid using `docker compose down -v` unless you intentionally want to delete the database volume and its stored data.

---

## My Development Journey

I originally started learning web development because I wanted to become a web developer. I began learning Python through CS50 in mid-2023 and eventually started the CS50 Web Programming course. At first, I underestimated how much there was to learn. Web development turned out to be more challenging than I expected, and completing the course took much longer than I had planned.

During the development of ALMS, I realised that understanding backend development was only one part of building a complete web application. I was relatively comfortable with the Python and Django concepts covered in the course, but the React frontend and the communication between the frontend and backend introduced many new concepts.

I started documenting what I learned in the `Daily-Documentation` folder. These notes cover topics such as React components, state management, `useState`, `useEffect`, React Router, Context API, JWT authentication, API helper functions, asynchronous JavaScript, and how data travels between React and Django. I also documented backend concepts that I encountered while implementing frontend features, including serializers, ViewSets, queryset filtering, object-level permissions, and database relationships.

Rather than treating these technologies as separate pieces, I wanted to understand how they work together. For example, I explored what happens when a student clicks a button in React, how an API request reaches Django, how Django validates and processes the request, and how the returned data updates the frontend.

I also expanded my knowledge beyond the course by working with Docker, Docker Compose, MySQL, Git, GitHub, Simple JWT, backend validation, and automated testing. AI tools were also used as learning aids to help me understand unfamiliar concepts and investigate problems, rather than simply copying solutions without understanding them.

Although my interests have gradually shifted more towards embedded systems, software development remains something I enjoy. ALMS represents the knowledge I have gained through learning, experimenting, making mistakes, and improving my original project.

## Development Repository and Version Control

ALMS was developed and maintained in my personal GitHub repository throughout the development process. I used Git for version control, regularly committing changes as the project evolved.

The original development repository is:

**GitHub:** RyanJFM/Alms-learning

This repository contains the development history of the project. The final CS50 Capstone submission is maintained separately in the required CS50 submission repository, with the project organized according to the course's submission requirements.