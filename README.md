# KISAN PAY

**KISAN PAY** is a secure and transparent digital payment calculator designed specifically for the agricultural sector. It empowers farmers and dealers to accurately calculate crop sale payments, manage deductions, and generate professional receipts in real-time.

## 🌾 Key Features

- **Role-Based Access**: Specialized dashboards for both **Farmers** and **Dealers**.
- **Transparent Calculations**: Automated calculation of gross amounts, labour charges, tractor fees, and cash-cutting deductions.
- **Professional PDF Receipts**: Generate and download modern, professional digital receipts for every transaction.
- **Real-Time Data**: Securely store and track calculation history using Firebase.
- **Modern UI**: A clean, responsive, and intuitive interface built with React and Tailwind CSS.
- **Secure Authentication**: Google Sign-In and email-based authentication for data protection.

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS, Lucide React (Icons), Motion (Animations)
- **Backend**: Firebase (Authentication, Firestore)
- **PDF Generation**: jsPDF, jspdf-autotable

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd kisan-pay
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   Create a `.env` file in the root directory and add your Firebase configuration (refer to `.env.example`).

4. Start the development server:
   ```bash
   npm run dev
   ```

## 📄 License

This project is licensed under the MIT License.
