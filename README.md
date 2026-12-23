# Bakery Shop Management System

A full-stack bakery management and ordering system with a customer storefront, an admin dashboard, and a shared Express API backed by MongoDB Atlas.

## Features

- Customers can register, sign in, browse the menu, filter products by category, manage their cart, and track their orders.
- Staff can manage products, categories, customers, orders, and invoices in the admin dashboard.
- The storefront loads product names and prices first and fetches photos as they come into view.

## Project structure

| Directory | Application | Local URL |
| --- | --- | --- |
| `User/` | React customer storefront | [http://localhost:2000](http://localhost:2000) |
| `Admin/` | React admin dashboard | [http://localhost:3000](http://localhost:3000) |
| `server/` | Node.js and Express API | `http://localhost:5000` |

## Set up locally

Install Node.js and npm, and have a MongoDB Atlas cluster available. Then clone the repository and install the dependencies from the repository root.

```sh
git clone https://github.com/SANYAMNAIK/Bakery.git
cd Bakery
npm --prefix server install
npm --prefix Admin install
npm --prefix User install
```

Copy each `.env.example` to `.env` in the same directory.

```sh
cp server/.env.example server/.env
cp Admin/.env.example Admin/.env
cp User/.env.example User/.env
```

In `server/.env`, set `MONGO_URL` to your Atlas connection string and `JWT_SECRET` to a long, randomly generated secret. The frontend examples point `REACT_APP_API_URL` to `http://localhost:5000`. Keep real `.env` files and database backups private.

The backend uses these database and collection names. Use the exact capitalization when restoring existing data.

| Database | Collections |
| --- | --- |
| `Bakery_Admin` | `User`, `product`, `productcategory`, `orders`, `bill` |
| `Bakery_User` | `customer`, `cart` |

## Run the project

From the repository root, run each command in a separate terminal. Start the API first.

```sh
npm --prefix server start
npm --prefix Admin start
npm --prefix User start
```

Visit the [storefront menu](http://localhost:2000/shop-sidebar) to browse the catalog. Use the [admin sign-in](http://localhost:3000/login) page with an existing admin account stored in `Bakery_Admin.User`.

## Build the frontends

```sh
npm --prefix Admin run build
npm --prefix User run build
```
