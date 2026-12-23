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

Start on the [Bakery home page](http://localhost:2000/) and choose **Menu** to browse the catalog. Use the [admin sign-in](http://localhost:3000/login) page with an existing admin account stored in `Bakery_Admin.User`.

## Build the frontends

```sh
npm --prefix Admin run build
npm --prefix User run build
```

## Deploy to Vercel

Import this repository as three Vercel projects using the root directories below.

| Project root | Framework | Environment variables |
| --- | --- | --- |
| `server` | Express | `MONGO_URL`, `JWT_SECRET`, `CORS_ORIGINS` |
| `User` | Create React App | `REACT_APP_API_URL` |
| `Admin` | Create React App | `REACT_APP_API_URL` |

Set the API project's `MONGO_URL` to your existing Atlas connection string and set a long, random `JWT_SECRET`. Configure Atlas network access for the deployed API. A successful request to `/api/user/shop/catalog` verifies the API can read the catalog.

Set both frontends' `REACT_APP_API_URL` to the deployed API's HTTPS URL. Set the API's `CORS_ORIGINS` to the two frontend HTTPS origins separated by a comma. Redeploy after changing environment variables. Each frontend's `vercel.json` configures its build and supports direct links to React pages.

Sign in with an existing admin account. For a new database, set `ADMIN_SEED_PASSWORD` and optionally `ADMIN_SEED_USERNAME` in your private local server environment, then run `npm --prefix server run seed` against that database. Product image uploads support files up to 3 MB.
