# Bazaarly — Interactive Mini E-Commerce Store (INR)

A responsive, beginner capstone mini e-commerce web app built with HTML, CSS (Tailwind CSS), and vanilla JavaScript.

## Features
- **Dynamic Catalog Rendering:** Products are stored in a JavaScript array (`PRODUCTS` in `app.js`) and rendered dynamically into the DOM.
- **Indian Rupee (INR) Formatting:** Prices, discounts, shipping thresholds, and GST estimates use `Intl.NumberFormat('en-IN')`.
- **Interactive Cart Drawer:** Add/remove items, adjust quantities, track free delivery progress (₹2,500+), apply promo codes (`WELCOME10` or `BAZAAR500`), and persist state via `localStorage`.
- **Search, Filter, Sort & Saved Items:** Filter by category or wishlist, search by keyword, sort by price/rating, and inspect specs in a Quick View modal.
- **Modal Checkout Preview:** Responsive checkout form with validation, payment method selection (UPI, Card, COD), live order summary, and order confirmation receipt.

## Project Structure
```
bazaarly-ecommerce/
├── index.html
├── styles.css
├── app.js
├── images/
│   ├── headphones.jpg
│   ├── watch.jpg
│   ├── coffee-set.jpg
│   ├── backpack.jpg
│   ├── keyboard.jpg
│   └── desk-lamp.jpg
├── .gitignore
└── README.md
```

## Run Locally on Your PC
1. Unzip the folder and open `bazaarly-ecommerce/`.
2. Double-click `index.html` to open it in any browser, **or** run a quick local server:
   - **VS Code:** Install the *Live Server* extension, right-click `index.html`, and select **Open with Live Server**.
   - **Python:** Run `python -m http.server 8000` inside the folder and open `http://localhost:8000`.

## Push to GitHub
```bash
cd bazaarly-ecommerce
git init
git add .
git commit -m "Initial commit: Bazaarly mini e-commerce app"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```

## Deploy on Vercel
1. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
2. Click **Add New → Project** and import your GitHub repository.
3. Keep the default settings (**Framework Preset:** Other, **Root Directory:** `./`, **Build Command:** empty, **Output Directory:** empty).
4. Click **Deploy** — your live URL will be ready in seconds!
