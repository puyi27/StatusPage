# 🌌 PulseHub Telemetry — Global Status Page

PulseHub is a premium, real-time status page and telemetry platform designed to monitor the availability, response time (latency), and operational status of distributed services and APIs. It features a modern interface with fluid micro-animations, native dark and light modes, and automatic background synchronization.

---

## ✨ Key Features

* 📡 **Real-Time Monitoring**: Automatic status and latency synchronization every 30 seconds with instant manual sync support.
* 📊 **Global System Metrics**: Smart visual indicators tracking system reliability percentage, active operational clusters, and overall average latency.
* 🎨 **Premium Interface**: A gorgeous, high-fidelity UI featuring glassmorphic designs, vibrant gradients, and smooth animated transitions optimized for both light and dark modes.
* 🛠️ **CRUD Node Management**: Seamlessly add new monitors, edit properties of existing services, view telemetry logs, and purge nodes from the platform.
* 💾 **Robust Persistence**: Deep PostgreSQL (Neon DB) database integration managed through **Drizzle ORM** for ultra-fast queries and schemas.
* 📑 **Telemetry Data Export**: Instantly export and download node histories and active telemetry configurations as structured JSON files.

---

## 🛠️ Tech Stack

* **Framework**: [Next.js 16 (App Router)](https://nextjs.org/)
* **Language**: [TypeScript](https://www.typescriptlang.org/)
* **Styling & Animations**: [TailwindCSS v4](https://tailwindcss.com/) & [Framer Motion](https://www.framer.com/motion/)
* **Icons & Notifications**: [Lucide React](https://lucide.dev/) & [React Hot Toast](https://react-hot-toast.com/)
* **Database**: [PostgreSQL (Neon DB)](https://neon.tech/)
* **ORM**: [Drizzle ORM](https://orm.drizzle.team/) & [Drizzle Kit](https://orm.drizzle.team/kit-docs/overview)

---

## 🚀 Getting Started

### Prerequisites

Ensure you have [Node.js](https://nodejs.org/) (version 18 or higher) installed along with an active PostgreSQL instance (such as Neon).

### 1. Navigate to the project directory

```bash
cd mi-status-page
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Environment Variables (`.env`)

Create a `.env` file in the root of the `mi-status-page` directory with your credentials:

```env
DATABASE_URL="your-neon-postgres-connection-string"
SEARCH_API="your-search-api-key"
```

### 4. Run Database Migrations

Generate and push your PostgreSQL schema using Drizzle ORM:

```bash
# Generate schema migrations
npx drizzle-kit generate

# Push schemas to Neon DB
npx drizzle-kit push
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to view and interact with your custom telemetry status page.

---

## 🌎 Deployment

The easiest way to deploy your Next.js telemetry panel is to use **Vercel**:

1. Push your updated code to GitHub.
2. Import the `StatusPage` repository in Vercel, making sure to select `mi-status-page` as your root directory.
3. Configure your production environment variables (`DATABASE_URL` and `SEARCH_API`) inside Vercel's project settings.
4. Deploy! Vercel will build and distribute your status page globally with automated CI/CD for every subsequent `git push`.


