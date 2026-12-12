# Shop

A full-stack e-commerce storefront with customer accounts, guest checkout, persistent carts,
transaction-safe order placement, and a role-based admin panel - a polyglot-persistence architecture with React, Node/Express, PostgreSQL and MongoDB.

**Live demo:** coming soon

## Features

- **Accounts and guests** — register/login
- **Product catalog** — searchable, category-filtered listing
- **Cart** — add/update/remove/quantity controls for both guests and registered users
- **Checkout** — 
- **Payments** — 
- **Transactional email** — order confirmations, welcome mails
- **Admin panel** — dashboard; product, order and user management

## Architecture

| Layer | Technology | Notes |
|---|---|---|
| Frontend | React + Vite | |
| Backend | Node.js + Express |  |
| SQL database | PostgreSQL | users, products, orders, order_items |
| NoSQL database | MongoDB | reviews, cart_sessions |
| Payments | Stripe |  |
| Email | AWS SES |  |

## Project structure

```
backend/
  src/
    config/        database connections, table sync, seeding, admin bootstrap
    controllers/   request handlers per domain (auth, products, cart, orders, admin)
    middleware/    JWT auth, role guards, guest session cookie
    models/sql/    Sequelize models: User, Product, Order, OrderItem
    models/nosql/  Mongoose schemas: Review, CartSession
    routes/       routing
    services/     auth/JWT, Stripe client, SES email service, email templates
frontend/
  src/
    api/           axios client with automatic JWT attachment
    components/    Navbar, AdminGuard
    context/       AuthContext, CartContext
    pages/         
```

## API overview

**Coming soon** 
