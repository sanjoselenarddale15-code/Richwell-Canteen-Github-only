# Richwell Canteen (Static / Client-Side Version)

A web-based cafeteria ordering system for Richwell Colleges, Incorporated. Students order from a kiosk-style website, and canteen staff manage orders, stock, the menu, and sales from a staff panel.

This repository is the **static-only** version. Everything runs in the browser. Menu, inventory, orders, students, and staff sessions are stored in the browser’s `localStorage` (no Node.js server or database required).

- **Live website (Vercel):** https://richwellcanteengithubonly.vercel.app/
- **GitHub Pages:** https://sanjoselenarddale15-code.github.io/Richwell-Canteen-Github-only/
- **Source code:** https://github.com/sanjoselenarddale15-code/Richwell-Canteen-Github-only

> This version is ideal for demos, classroom presentation, and static hosting (Vercel, GitHub Pages, Netlify, etc.).  
> Data lives in the visitor’s browser only. Clearing site data, using a different browser, or opening the site on another device starts with a fresh set of default records.

## Purpose

Ordering at a school canteen is usually done in a line, with orders written down by hand. Richwell Canteen replaces that with an online kiosk flow so students can order faster, staff can see every order in one place, and stock is tracked automatically.

## Intended Users

| User | What they do |
|---|---|
| Students | Verify their Student ID, browse the menu, and place an order. |
| Guests / visitors | Order by entering a name, without a Student ID. |
| Staff | Process orders, update stock, and view sales. |
| Manager | Everything staff can do, plus managing the menu and student records and resolving no-show orders. |

## Main Features

### Student kiosk

- Enter a registered Student ID. The system checks it against the school list and accepts only enrolled students.
- Choose Dine-in or Take-out.
- Browse the menu by category: meals, biscuits, drinks, chips, ice cream, school supplies, and bread.
- Add items to a cart and choose Cash or GCash as the payment method.
- Out-of-stock items cannot be ordered, and quantities are limited per item.
- Unpaid orders are cancelled automatically (30 minutes for students, 10 minutes for guests) and the stock is returned.
- A Now Serving display screen shows which orders are preparing and which are ready.

### Staff panel (login required)

- **Orders:** accept, deny, mark as ready, complete, or cancel orders. A kitchen queue shows the cooking order, and any paid order can be marked Rush to move to the front.
- **Inventory:** update stock counts.
- **Menu (manager):** add, edit, or remove products and set prices.
- **Student records (manager):** add, edit, or remove students and their enrollment status.
- **No-show (manager):** refund or re-make paid orders that were never picked up.
- **Sales:** view sales history.
- **Digital Screen:** open the Now Serving display in a separate window.

## Technologies Used

| Technology | Role in the project |
|---|---|
| HTML | Page structure for the kiosk, cart, staff panel, and display screen. |
| CSS (`css/styles.css`) | Styling and the responsive layout for desktop, tablet, and mobile. |
| JavaScript (`js/script.js`, `js/staff.js`, `js/api.js`, `js/students.js`) | Kiosk flow, cart, staff panel behavior, and the in-browser API. |
| Browser `localStorage` | Stores menu, inventory, students, orders, and the staff session. |
| Git and GitHub | Version control and source code hosting. |
| Vercel | Live hosting of the static site (current deployment). |
| GitHub Pages | Free hosting of the complete static site. |

### How the “API” works

There is no real backend. `js/api.js` exposes `window.RichwellLocalApi`, which receives the same kind of requests the full server version uses (`menu`, `verify-student`, `staff/orders`, etc.) and reads/writes data in `localStorage` under the key prefix `richwellCanteen.db.`.

Student records start from the list in `js/students.js`. Staff accounts are defined in `js/staff.js`.

## Project Structure

```
Richwell-Canteen-Github-only/
├── index.html              Landing page (choose Student or Staff portal)
├── student/
│   ├── menu.html           Kiosk menu
│   └── cart.html           Cart and checkout
├── staff/
│   ├── login.html          Staff login
│   ├── orders.html         Order management
│   ├── inventory.html      Stock management
│   ├── menu.html           Menu management (manager)
│   ├── students.html       Student records (manager)
│   ├── no-show.html        No-show orders (manager)
│   ├── sales.html          Sales history
│   ├── display.html        "Now Serving" screen
│   └── logout.html
├── css/styles.css          Styles
├── js/
│   ├── api.js              In-browser API (localStorage database)
│   ├── script.js           Student kiosk logic and API helper
│   ├── staff.js            Staff panel logic and login accounts
│   └── students.js         Default student list
├── images/                 Logo and product photos
└── README.md
```

All of these files are at the top level of the repository. `index.html` must stay at the root so GitHub Pages can find it.

## Running Locally

No build step and no server are required. You can open the site in two ways:

**Option A – Open the file directly**

1. Download or clone the repository.
2. Open `index.html` in a modern browser (Chrome, Edge, Firefox, or Safari).

**Option B – Simple local web server (recommended)**

Some browsers restrict certain features when pages are opened as `file://`. A tiny local server avoids that:

```bash
# Python 3
python -m http.server 3000

# or Node.js
npx serve .
```

Then open http://localhost:3000.

### Default staff accounts

| Username | Password   | Role    |
|----------|------------|---------|
| manager  | manager123 | Manager |
| staff    | staff123   | Staff   |

Change these values in `js/staff.js` (`STAFF_ACCOUNTS`) if you need different credentials for a demo.

### Default students

The starting student list is in `js/students.js`. You can add more entries there, or use the Staff → Students page (manager) after logging in.

## Publishing

### Vercel (current live site)

1. Push the project to a GitHub repository (or import the folder in the Vercel dashboard).
2. In [Vercel](https://vercel.com), create a new project and import the repository.
3. Leave the framework preset as **Other** (or static). No build command is needed.
4. Deploy. Vercel will serve `index.html` from the root.
5. Your site will be available at a URL like `https://richwellcanteengithubonly.vercel.app/`.

To update the site, push changes to the connected branch. Vercel redeploys automatically.

### GitHub Pages

1. Make sure the repository is **Public** and `index.html` is at the top level (root).
2. Upload the website files to the `main` branch and commit them.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**, **Branch** to `main`, and **Folder** to `/(root)`. Click **Save**.
5. Wait a few minutes for deployment, then open your GitHub Pages URL.
6. Test the home page, the links, the images, and the styles.

To update the site, edit or upload a file and commit it to `main`. GitHub Pages redeploys automatically.

## Important Notes About This Version

- **Data is per browser.** Orders and stock changes stay on the device that made them. They are not shared with other computers or phones.
- **Clearing site data resets everything** to the defaults in `js/api.js` and `js/students.js`.
- **Private / Incognito mode** may block or clear `localStorage`, which can prevent staff login or lose orders when the window is closed.
- This version is excellent for demos and static hosting (Vercel, GitHub Pages, etc.). For a shared live canteen (multiple devices, persistent data, real security), use the full Node.js + SQLite version instead.

## Testing Checklist

- [ ] The website URL opens, and all pages and navigation links work.
- [ ] The menu loads with items and images.
- [ ] A student can verify an ID, add items to the cart, and place an order.
- [ ] Staff can log in, accept or deny an order, and update stock.
- [ ] Manager-only pages are blocked for regular staff and for logged-out visitors.
- [ ] The layout works on desktop and mobile screen sizes.
- [ ] No broken links, missing images, or repeated errors appear.
- [ ] After a hard refresh (Ctrl+Shift+R / Cmd+Shift+R), the site still loads correctly.

## Team

- Lenard Dale San Jose
- Angelo Flores
- Rhaine Crystal Laparan

## Acknowledgements

The Richwell Colleges name and logo belong to Richwell Colleges, Incorporated.

© 2026 Richwell Colleges, Incorporated
