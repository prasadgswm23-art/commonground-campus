# CommonGround (Working Name)

A student-first social discovery and college community platform built with Next.js, TypeScript, Tailwind CSS, and Supabase (free tier).

> **Note:** `CommonGround` is a temporary working brand name. You can rename it across the entire app by editing `src/config/site.ts`.

## Current Status: Milestone 1 (Interactive UI Prototype)

Milestone 1 includes:
- Dark navy / indigo / violet design system and responsive layout (desktop sidebar + mobile navigation)
- Landing page and prototype Login / Sign Up screens
- Home Feed with tabs (*Following*, *My College*, *My Department*, *My Communities*, *Explore*)
- Discover People with structured filters (College, Department, Course, Year, City, public Hometown, public Languages, Interests, Talents, Communities, Goals) and clear empty states
- College Directory & College Profile pages (with Departments, Official Announcements, Faculty Directory)
- Communities Directory & Community Detail pages
- Profile pages with prominent college identity, academic details, talents, projects, and privacy controls (no profile completion % or dating-style mechanics)
- Prototype pages for Events, Opportunities, Messages, Notifications, and Settings

> Any backend-dependent actions (signing in, persisting posts, saving settings) are labeled as **Prototype** in Milestone 1 and will be connected to real Supabase Auth, PostgreSQL, and Row Level Security in Milestone 2.

---

## Getting Started

### Prerequisites
- Node.js 20+ (tested on Node v24)
- npm 10+
- Git (recommended for version control)

### Installation

1. Clone or open the project folder:
   ```bash
   cd commonground
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env.local` (needed starting in Milestone 2):
   ```bash
   cp .env.example .env.local
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Scripts
- `npm run dev` — Start local development server
- `npm run build` — Build production bundle and check TypeScript types
- `npm run start` — Run the production build locally
- `npm run lint` — Run ESLint checks

---

## Security Principles
- Never expose `SUPABASE_SERVICE_ROLE_KEY` or any private keys in browser code (`NEXT_PUBLIC_*`).
- Authorization and role permissions (Student, Faculty, College Admin, Platform Admin) are enforced in PostgreSQL via Row Level Security (Milestone 2+), never just hidden in the UI.
- Optional personal fields (hometown, languages) are hidden unless the user explicitly chooses to make them public.

## Deployment (Milestone 4)
- Frontend: Vercel (Free Hobby tier)
- Backend / Database / Auth / Storage: Supabase (Free tier)
