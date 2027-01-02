# GymFlow — Gym Management System

A responsive, local-first Gym Management System built from the requirements in the supplied Gym Management System SRS.

## Features

- Overview dashboard with live member, Paid, Pending and paid-plan-value KPIs.
- Member directory with add, view, edit, delete, search and fee-status filters.
- Membership plan management (create, edit and delete unused plans).
- Fee tracking with manual Paid/Pending status updates.
- Admin and Front Desk demo views with different visible permissions.
- Form validation, delete confirmations and safe text rendering.
- Browser `localStorage` persistence, sample data on first launch and JSON backup download.
- Responsive dark interface for desktop, tablet and mobile.

## Run locally

No Node.js packages, database or build step are required.

### Option 1 — Python

1. Extract the project folder.
2. Open a terminal inside `gym-management-system`.
3. Run:

   ```bash
   python -m http.server 5173
   ```

4. Open <http://localhost:5173> in Chrome, Edge or Firefox.

### Option 2 — VS Code Live Server

1. Open the `gym-management-system` folder in VS Code.
2. Install the **Live Server** extension if it is not already installed.
3. Right-click `index.html` and choose **Open with Live Server**.

The app loads sample members and plans the first time it runs. Changes are saved in the browser automatically.

## Deploy

This is a static website. Upload the contents of this folder (not the parent folder) to any static hosting provider:

- **Netlify:** use *Add new site → Deploy manually* and drag the project folder into the deploy area.
- **Vercel:** import the repository or deploy the folder as a static project; no build command is needed and the output directory is the project root (`.`).
- **GitHub Pages:** push these files to a repository, then enable Pages for the branch and root folder.

The entry point is `index.html`. There is no build command or server runtime.

## Demo roles

The role selector in the top-right corner switches between:

- **Admin:** can manage member records, plans, and fee statuses.
- **Front desk:** can review dashboard metrics, search and view members, and audit fee statuses.

This is a UI-level demonstration only. It is not a secure login system: anyone with access to the page can switch the demo role or inspect browser storage. Do not use it to protect real customer information.

## Data and project scope

- Data lives in `localStorage` for the current browser and website origin. It does not sync between devices or browsers.
- Clearing browser site data can remove the saved records. Use **Settings & data → Download a backup** to save a JSON copy.
- Fee status is manually recorded; no payment is processed.
- There is no backend, cloud database, biometric integration, payment gateway or multi-user synchronization. These are outside the supplied SRS scope.
- Starter, Pro and Elite prices and the initial member records are editable sample values for demonstration; replace them with your own data.

## Project files

```text
gym-management-system/
├── index.html     # App shell and navigation
├── styles.css     # Responsive dark-theme interface
├── app.js         # UI, validation, business logic and localStorage
└── README.md      # Run and deployment guide
```


## Major-project upgrade: Member & Fitness modules

The updated build adds a Member demo role with:
- Member home dashboard and membership summary.
- Daily workout checklist (warm-up, strength, core, cardio and cool-down).
- Daily completion percentage and workout history.
- Optional body-weight check-ins.
- Membership and payment history screen with a clearly labelled simulated UPI checkout.

### Demonstrating the new modules
1. Open the app and use the top-right **View As** selector.
2. Select **Member** to open the member dashboard (sample member: Aarav Sharma / GYM-1001).
3. Open **Daily workouts**, tick exercises and show the completion progress.
4. Open **My progress** to show workout history and save a sample weight check-in.
5. Open **Membership & payment** to demonstrate the simulated checkout for a Pending member (switch back to Admin and select Rahul Verma / GYM-1003 if needed; member selector is currently the first sample profile by default).
6. Switch back to **Admin** to show that existing member, plan and fee management screens remain available.

### Important academic-demo limitations
- The role selector is a demonstration switch, not secure authentication.
- Data is stored in the current browser's localStorage; it is not shared across different devices or users.
- The payment flow is simulated only. It does not connect to UPI, cards, a bank or a payment gateway and never charges money.
- Do not enter real customer, health or payment data. For production, add secure authentication, server-side authorization, a shared database, and verified payment-gateway webhooks.
