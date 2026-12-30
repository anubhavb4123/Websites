# Reusable Medical Store Website System (UP FSDA Compliance)

A production-ready, mobile-first website and admin panel template built for retail medical stores (pharmacies) in Uttar Pradesh, India. Deploy the **exact same codebase** for every customer — switch only the Firebase project credentials in `.env` and fill in the store's details through `/admin`.

> **Information-Only Compliance Notice:** This website does **not** include a shopping cart, online checkout, payment gateway, or prescription upload. It displays mandatory public information: drug licence details, appointed pharmacist credentials with photo, weekly updated medicine stock, and a printable counter QR poster.

---

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4 (mobile-first, optimized for slow 4G)
- **Hosting:** Firebase Hosting
- **Database:** **Firebase Realtime Database ONLY** (zero Firestore anywhere)
- **Authentication:** Firebase Authentication (Email/Password for `/admin`)
- **Images:** Public image URLs stored in Realtime Database, plus optional client-side compression to small base64 data URLs (capped at ~180 KB)
- **QR Code:** Generated client-side via `qrcode` (no external API calls)

---

## Public & Admin Routes

### Public Website
| Route | Description |
| :--- | :--- |
| `/` | Home: store name, logo, tagline, hero visual, Call / WhatsApp / Directions buttons, live IST Open/Closed status, optional services (Home Delivery, BP Check, Sugar Check). |
| `/compliance` (`/licence`) | Clean, printable UP FSDA disclosure sheet: Form 20 / Form 21 licence details, validity status badge, appointed pharmacist name, registration number, qualification & photo. |
| `/stock` | Searchable, paginated medicine stock list (search by name, generic salt, or brand; filter by category & in-stock only; prominent weekly last-updated date; show/hide MRP controlled from admin). |
| `/about` (`/contact`) | About text, full address, phone, WhatsApp, email, lazy-loaded map embed + directions link, and 7-day opening hours. |
| `/qr` | Printable A4/A5 counter QR code poster with Download PNG and Print buttons. |

### Admin Panel (`/admin`, login required)
| Route | Description |
| :--- | :--- |
| `/admin/login` | Firebase Email/Password sign-in page. |
| `/admin` | Dashboard with inventory counts, last stock update compliance indicator, 90-day expiry alert count, onboarding checklist, and one-click **Load Demo Data** button. |
| `/admin/inventory` | Add / Edit / Delete medicines, inline `−`/`+` quantity controls, low-stock threshold, expiry-within-90-days highlights, **Mark Stock Updated Today**, bulk CSV / Excel TSV paste import (with sample CSV), and CSV export. |
| `/admin/store` | Store name, tagline, about text, logo/hero image, phone, WhatsApp, email, address, Maps link, theme color picker, show/hide prices, delivery & service toggles, and 7-day opening hours. |
| `/admin/licence` | Licensed pharmacy name, Form 20 / Form 21 licence numbers, holder name, premises address, validity dates, and issuing authority. |
| `/admin/pharmacist` | Pharmacist name, registration number, qualification, and photo URL / small compressed upload with live preview card. |
| `/admin/qr` | Printable counter QR code poster inside the admin shell. |

---

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env` from `.env.example`:**
   ```bash
   cp .env.example .env
   ```
   Fill in your Firebase Web App credentials (instructions below).

   > **Preview Mode:** If `.env` is not configured yet, the public website renders realistic sample data (`Arogya Seva Medical Store`, 30 sample medicines) so you can preview the layout immediately. Admin login remains strictly locked until real Firebase credentials are provided.

3. **Run the dev server:**
   ```bash
   npm run dev
   ```

4. **Type-check and build for production:**
   ```bash
   npm run typecheck && npm run build
   ```

---

## `.env` Format

```env
VITE_FIREBASE_API_KEY=your-api-key-here
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://your-project-id-default-rtdb.asia-southeast1.firebasedatabase.app
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project-id.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef1234567890
```

---

## Step-by-Step Firebase Setup (Per Customer)

### 1. Create a Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Click **Create a project** (e.g. `sharma-medical-lucknow`).
3. Register a **Web app** (`</>`) under **Project Settings → General → Your apps**.
4. Copy the config values into your local `.env` file.

### 2. Enable Realtime Database (Do NOT use Firestore)
1. In the left sidebar, go to **Build → Realtime Database**.
2. Click **Create Database**.
3. Choose region **Singapore (`asia-southeast1`)** (closest low-latency region for India).
4. Start in **Locked mode** (we will deploy `database.rules.json` right after).
5. Copy the database URL (e.g. `https://<project-id>-default-rtdb.asia-southeast1.firebasedatabase.app`) into `VITE_FIREBASE_DATABASE_URL` in `.env`.

### 3. Enable Email/Password Auth & Create the Admin User
1. Go to **Build → Authentication → Sign-in method**.
2. Enable **Email/Password** and click **Save**.
3. Go to **Authentication → Users → Add user**.
4. Add the store owner's email address and a strong password.
5. *(Recommended)* Under **Authentication → Settings → User actions**, disable **Enable create (sign-up)** so only accounts you manually create in the console can authenticate.

### 4. Configure Security Rules (`database.rules.json`)
`database.rules.json` is already included in the project root:
- **Public read** for `/store` and `/inventory`
- **Write restricted** to authenticated admin (`auth != null`)
- Root default: `.read: false`, `.write: false`
- Field validation & `.indexOn` indexes for `name`, `genericName`, `category`, and `updatedAt`

> **Optional Hardening:** If you want to restrict writes to a single specific admin UID instead of any authenticated user, replace `"auth != null"` in `database.rules.json` with `"auth != null && auth.uid == '<OWNER_UID>'"`.

### 5. Deploy Hosting & Database Rules
1. Install Firebase CLI (once per machine):
   ```bash
   npm install -g firebase-tools
   firebase login
   ```
2. Copy `.firebaserc.example` to `.firebaserc` and replace `your-firebase-project-id` with this customer's project ID:
   ```json
   {
     "projects": {
       "default": "sharma-medical-lucknow"
     }
   }
   ```
3. Build and deploy both **Hosting** and **Realtime Database rules**:
   ```bash
   npm run build
   firebase deploy --only hosting,database
   ```
   To deploy **only** the database rules:
   ```bash
   firebase deploy --only database
   ```

---

## Loading Sample / Demo Data

You have two options:
1. **From Admin Panel (easiest):** Sign in at `/admin`, open **Dashboard**, and click **Load Demo Data**. Choose whether to also populate sample store/licence/pharmacist details along with the 30 sample medicines.
2. **Direct JSON Import:** In Firebase Console → **Realtime Database → Data**, click the three-dot menu (`⋮`) → **Import JSON**, and select `seed-data.json` from the project root.

> **Important:** The demo data uses clearly marked `DEMO` licence and registration numbers (`UP-LKO-20-DEMO-1042`, `UPPC-DEMO-48219`). Always replace these with the customer's real documents before handing over the website.

---

## Onboarding a New Medical Store Customer (Checklist)

1. Create a **new Firebase project** for the customer.
2. Enable **Realtime Database** (`asia-southeast1`) + **Authentication (Email/Password)**.
3. Create the store owner's admin user in Authentication.
4. Update `.env` and `.firebaserc` with the new project's credentials and ID.
5. Run `npm run build && firebase deploy --only hosting,database`.
6. Open `https://<project-id>.web.app/admin` and sign in.
7. Fill in **Store Settings**, **Licence Settings**, and **Pharmacist Settings** (including photo).
8. Import the store's medicines via **Inventory → Import CSV** (download the sample CSV inside the modal for exact columns, or paste directly from Excel).
9. Click **Mark Stock Updated Today**.
10. Open **QR Counter Poster**, verify the live website URL, print in **A4** or **A5**, and place it at the store counter.

---

## Weekly Maintenance (For Store Staff)

1. Sign in at `/admin`.
2. Go to **Inventory**, update quantities using `−`/`+` buttons or upload a refreshed CSV.
3. Review any items highlighted amber (low stock) or orange/red (expiring within 90 days / expired).
4. Click **Mark Updated Today** so the public `"Stock last updated on:"` date stays current.
