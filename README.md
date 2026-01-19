# 🏦 Full-Stack Banking System Dashboard

A modern, secure, and responsive banking dashboard built to simulate real-world financial operations.
This project demonstrates a complete flow from a **PostgreSQL** database, through a **Spring Boot** REST API, to a dynamic **React** frontend.

![Project Status](https://img.shields.io/badge/Status-Active-success)
![License](https://img.shields.io/badge/License-MIT-blue)

## 🚀 Tech Stack

* **Frontend:** React (Vite), Tailwind CSS, Lucide React (Icons), Axios.
* **Backend:** Java 17, Spring Boot 3, Spring Security (JWT), Spring Data JPA.
* **Database:** PostgreSQL.
* **Tools:** Maven, Git.

## ✨ Key Features

* **🔐 Secure Authentication:** Full Login/Register system using JWT (JSON Web Tokens) & Spring Security.
* **💳 Dynamic Card Management:** View multiple credit cards, fetched in real-time from the database.
* **🔄 Transactions History:** Track income and expenses with visual indicators.
* **🛡️ Robust Backend:** Data validation, error handling, and CORS configuration.
* **📱 Responsive Design:** Optimized for desktop and mobile usage.

## 🛠️ Installation & Setup

### Prerequisites
* Node.js & npm
* JDK 17+
* PostgreSQL

### 1. Database Setup
Ensure PostgreSQL is running and create a database named `banking_system`.
Configure your `application.properties` with your credentials.

### 2. Backend (Spring Boot)
```bash
cd banking-system
./mvnw spring-boot:run
```

### 3. Frontend (React)
```bash
cd client
npm install
npm run dev
```
