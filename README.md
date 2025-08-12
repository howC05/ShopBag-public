# ShopBag

Handmade Bag Online Shopping Application with 3D Model View

ShopBag is an e-commerce platform for custom handmade bags, allowing users to browse, personalize, and purchase bags with a unique 3D model viewer. The platform includes a customer-facing store, an admin dashboard, and backend services for order, product, material, and user management.

## Features

- Browse a catalog of handmade bags and materials
- 3D model viewer for bag customization
- Customer authentication and profile management
- Shopping cart and order management
- Admin dashboard for managing products, materials, orders, and reviews
- Real-time inventory and low-stock alerts
- Payment integration with Stripe
- Review and feedback system

## Project Structure

- `/frontend`: React-based customer web app (bootstrapped with Create React App)
- `/admin`: Admin dashboard (React + Vite)
- `/backend`: Node.js/Express backend with layered and monolithic entry points

## Demo

Live site: [https://shopbag-my.vercel.app](https://shopbag-my.vercel.app)

## Getting Started

### Prerequisites

- Node.js (v16+ recommended)
- npm or yarn
- MongoDB instance
- Stripe account (for payment integration)
- Firebase project (for authentication)

### Backend Setup

1. Copy `.env.example` to `.env` in the `/backend` directory and fill in required environment variables (MongoDB URI, Stripe secret, Firebase credentials, etc.).
2. Install dependencies:
   ```bash
   cd backend
   npm install
   ```
3. Start the backend server:
   ```bash
   npm start
   ```

### Frontend Setup

1. Install dependencies:
   ```bash
   cd frontend
   npm install
   ```
2. Start the development server:
   ```bash
   npm start
   ```
   The app will be available at [http://localhost:3000](http://localhost:3000).

### Admin Dashboard Setup

1. Install dependencies:
   ```bash
   cd admin
   npm install
   ```
2. Start the admin dashboard:
   ```bash
   npm run dev
   ```

## Available Scripts (Frontend)

- `npm start` — Runs the app in development mode
- `npm test` — Launches the test runner
- `npm run build` — Builds the app for production
- `npm run eject` — Ejects the Create React App configuration

See the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started) for more details.

## Technologies Used

- React, Vite
- Node.js, Express
- MongoDB, Mongoose
- Stripe API
- Firebase Authentication
- Three.js (for 3D model rendering)

## License

This project is currently private.

---

For more information, issues, or contributions, please contact [howC05](https://github.com/howC05).
