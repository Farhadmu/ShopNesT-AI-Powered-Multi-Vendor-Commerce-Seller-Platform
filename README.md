# ShopNest — AI-Powered Multi-Vendor Commerce Platform

A full-stack MVP scaffold implementing the core customer, seller, and admin
workflows from the ShopNest SRS, plus a working AI layer (shopping assistant,
product content generator, review summarizer, product comparison, pricing
assistant, and a visual-search stub).

This is a **working starting point**, not the full 60-section spec —
building every feature in the SRS (fraud detection, live delivery tracking,
Stripe webhooks, real image-embedding visual search, etc.) is genuinely a
multi-sprint team effort. What's here is a real, runnable app you can extend
sprint by sprint using the plan in the SRS.

---

## What's included

**Backend** (Node.js + Express + MongoDB/Mongoose, JWT auth, role-based access)
- Auth: register/login/logout, Google-auth endpoint, JWT in httpOnly cookies
- Products: CRUD, search/filter/sort, moderation workflow
- Categories, Stores (seller storefronts + follow system)
- Cart, Checkout, Orders (full lifecycle + tracking + cancel)
- Reviews (with verified-purchase badge), Coupons
- Seller analytics (revenue, top products, daily sales)
- Admin: dashboard stats, user management, seller verification,
  product moderation, order monitoring, review moderation
- Support tickets, Return/Refund requests, Notifications
- **AI routes**: `/api/ai/chat`, `/recommend`, `/product-description`,
  `/review-summary`, `/compare`, `/pricing`, `/visual-search` — all wired to
  call Claude via the Anthropic API when `ANTHROPIC_API_KEY` is set, and fall
  back to clearly-labeled demo responses when it isn't (so the app runs
  out of the box without any API key).

**Frontend** (React + Vite + Tailwind + React Router + Recharts)
- Public: Home, Product listing/search/filter, Product detail (with AI
  review summary), Store pages, AI Assistant chat page
- Customer: Cart, Checkout, Order history & tracking
- Seller dashboard: Overview, Store settings, Product management (with AI
  content generator built into the "Add Product" form), Orders, Coupons,
  Analytics (charts)
- Admin dashboard: Platform stats, Users, Seller verification, Product
  moderation, Orders, Categories
- Polished UI: gradient branding, animated transitions, hover states,
  responsive layout

---

## Quick Start

### 1. Backend

```bash
cd backend
cp .env.example .env
# edit .env: set MONGO_URI (local Mongo or MongoDB Atlas) and JWT_SECRET
npm install
npm run seed     # loads demo admin/seller/customer + sample products
npm run dev       # starts on http://localhost:5000
```

Demo accounts created by the seed script:
| Role | Email | Password |
|---|---|---|
| Admin | admin@shopnest.com | Admin@1234 |
| Seller | seller@shopnest.com | Seller@1234 |
| Customer | customer@shopnest.com | Customer@1234 |

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev       # starts on http://localhost:5173
```

Open http://localhost:5173 — you should see the homepage with seeded
products (electronics, fashion, home goods).

### 3. (Optional) Enable real AI responses

By default, `/api/ai/*` routes run in **demo mode** — they return clearly
labeled placeholder content so the app is fully runnable with zero setup.
To get real Claude-generated responses:

1. Get an API key from https://console.anthropic.com
2. Set `ANTHROPIC_API_KEY=sk-ant-...` in `backend/.env`
3. Restart the backend

---

## Project Structure

```
shopnest/
├── backend/
│   ├── src/
│   │   ├── config/        # DB connection
│   │   ├── controllers/   # Route handlers (business logic)
│   │   ├── middleware/    # Auth (JWT), error handling
│   │   ├── models/        # Mongoose schemas
│   │   ├── routes/        # Express routers
│   │   ├── utils/         # JWT helpers, AI service wrapper, seed script
│   │   └── server.js      # App entry point
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api/            # Axios client
    │   ├── components/     # Navbar, Footer, ProductCard, layouts, etc.
    │   ├── context/        # Auth + Cart React context
    │   ├── pages/           # Public, customer, seller, admin pages
    │   ├── App.jsx          # All routes
    │   └── main.jsx
    ├── .env.example
    └── package.json
```

---

## API Overview

All endpoints are under `/api`. Key modules:

```
/api/auth          register, login, logout, google, me
/api/products       list/search, get by slug, seller CRUD
/api/categories     list, admin create/delete
/api/stores         seller storefront CRUD, public store page, follow
/api/cart           get/add/update/remove items, apply coupon
/api/orders         checkout, my orders, seller orders, status updates, cancel
/api/reviews        create, list by product, helpful/report
/api/coupons        create/validate/list/delete
/api/sellers        analytics
/api/admin          dashboard, users, sellers, products, orders, reviews
/api/ai             chat, recommend, product-description, review-summary,
                     compare, pricing, visual-search
/api/notifications  list, mark read
/api/tickets        support tickets
/api/returns        return/refund requests
```

Full request/response shapes are visible directly in each controller file
under `backend/src/controllers/`.

---

## What's a scaffold vs. production-ready

This build focuses on **correct, working end-to-end flows** for the MVP
feature set (SRS §6). A few things are intentionally simplified and flagged
in code comments so you know where to invest sprint time:

- **Payments**: order/checkout logic is complete, but Stripe/local-gateway
  charge creation and webhooks aren't wired — currently orders record a
  payment method and status only.
- **Visual search** (§11): endpoint is wired end-to-end but matches by
  category/tags rather than real image embeddings — swap in a CLIP-style
  embedding + vector DB pipeline for true visual similarity.
- **Image uploads**: product/store images are plain URL strings; Cloudinary/S3
  upload isn't wired but the schema is ready for it.
- **Notifications**: in-app model + API exist; nothing currently triggers
  them automatically (e.g. on order status change) — hook that up per §35.
- **Flash sales, seller-follow notifications, AI demand forecasting** and
  other §56/§57 "Future Scope" items aren't built — they're genuinely
  post-MVP per your own SRS.

Everything else in the MVP/§6 feature list is implemented and functional.
