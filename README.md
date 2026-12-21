# LodgeMe - Rental Marketplace Platform for Cameroon

LodgeMe is a modern, high-end rental marketplace designed specifically for the Cameroonian market. It addresses key challenges like "fake agent" scams and manual bookkeeping, providing a transparent and efficient platform for both landlords and tenants.

## 🌟 Key Features
### For Tenants

* **Advanced Property Search:** Find rentals by city, neighborhood,price range, and room type.
* **Interactive Map View:** Visually locate available rentals using Leaflet.js and OpenStreetMap.
* **Schedule Physical Visits:** Request and manage physical property viewings directly through the platform.
* **Secure Bookings:** Book rooms and track your rental status seamlessly.
* **Maintenance Tracking:** Report and monitor maintenance issues in your rented space.
* **Digital Payments:** View payment history and receive digital receipts.

### For Landlords

* **Property Management:** Easily list and manage multiple properties and "minicités".
* **Room Management:** Add, edit, and track the status of individual rooms within your properties.
* **Automated Invoicing:** Generate and manage invoices for your tenants.
* **Payment Tracking:** Record offline payments and track pending balances.
* **Maintenance Management:** Receive and manage maintenance requests from tenants.
* **Dashboard Analytics:** Get a high-level overview of your property performance and financials.

## 🛠️ Tech Stack

* **Frontend:** [React](https://react.dev/) with [Vite](https://vite.dev/) and React Router, [Tailwind CSS](https://tailwindcss.com/), [Leaflet.js](https://leafletjs.com/), [React Icons](https://react-icons.github.io/react-icons/)
* **Backend:** [Node.js](https://nodejs.org/), [Express](https://expressjs.com/), [MySQL](https://www.mysql.com/)
* **Authentication:** JSON Web Tokens (JWT)
* **Database:** MySQL with `mysql2` driver

## 🚀 Getting Started

### Prerequisites

* Node.js (v22 or higher recommended)
* npm or pnpm
* MySQL Server 8.0.16 or higher

### 1\. Clone the Repository

```bash
git clone https://github.com/nHallecn/LodgeMe-1.0
cd LodgeMe-1.0
```

### 2\. Database Setup

On a fresh MySQL instance, run `lodgeme_complete_db_setup.sql` to create the `lodgeme_db` database and its tables. For an existing database, follow the migration instructions linked below.

### 3\. Backend Setup

1. Navigate to the backend directory:

```bash
   cd backend
   ```

2. Install dependencies:

```bash
   npm install
   ```

3. Create a `.env` file and configure your environment variables:

```env
   PORT=5000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=your_mysql_user
   DB_PASSWORD=your_mysql_password
   DB_NAME=lodgeme_db
   JWT_SECRET=your_very_strong_jwt_secret
   CORS_ORIGINS=http://localhost:5173
   ```

4. Start the backend server:

```bash
   npm start
   ```

### 4\. Frontend Setup

1. Navigate to the frontend directory:

```bash
   cd ../frontend
   ```

2. Install dependencies:

```bash
   npm install
   ```

3. Create a `.env.local` file and configure your environment variables:

```env
   VITE_API_BASE_URL=http://localhost:5000/api
   ```

4. Place your static assets (images, icons) in the `public/` directory as described in the project documentation.
5. Start the frontend development server:

```bash
   npm run dev
   ```

## 📂 Project Structure

```
lodgeme-project/
├── backend/                # Node.js/Express API
│   ├── src/
│   │   ├── config/         # Database and app configuration
│   │   ├── controllers/    # API request handlers
│   │   ├── middleware/     # Auth and error handling
│   │   ├── models/         # Database models
│   │   ├── routes/         # API route definitions
│   │   ├── services/       # Business logic
│   │   └── utils/          # Utility functions
│   └── server.js           # Entry point
└── frontend/               # React/Vite application
    ├── public/             # Static assets (images, icons)
    ├── src/
    │   ├── pages/          # React Router pages
    │   ├── components/     # Reusable UI components
    │   ├── context/        # Global state (AuthContext)
    │   ├── lib/            # API client (Axios)
    │   └── styles/         # Global CSS and Tailwind config
    └── vite.config.ts      # Vite configuration
```

## Security and deployment

See [audit remediation and migration instructions](docs/AUDIT_REMEDIATION.md). Run `cd backend && npm test` for backend regression tests. For an existing database, follow the migration instructions instead of rerunning the fresh setup script.

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
