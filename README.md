# Nimonspedia <a name="nimonspedia"></a>
> Web-based E-Commerce Platform using Vanilla HTML, CSS, JS, and PHP without any framework.

<br>
<p align="center">
    <img width="150px" src="https://github.com/user-attachments/assets/b71da907-c243-42ad-9171-06595b31dd94">
</p>

<div align="center">
  <h3 align="center"> Tech Stacks </h3>

  <p align="center">
    
[![HTML](https://img.shields.io/badge/html5-%23E34F26.svg?style=for-the-badge&logo=html5&logoColor=white)][html-url]
[![CSS](https://img.shields.io/badge/css3-%231572B6.svg?style=for-the-badge&logo=css3&logoColor=white)][css-url]
[![JS](https://img.shields.io/badge/javascript-%23323330.svg?style=for-the-badge&logo=javascript&logoColor=%23F7DF1E)][js-url]
[![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)][ts-url]
[![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)][react-url]
[![PHP](https://img.shields.io/badge/php-%23777BB4.svg?style=for-the-badge&logo=php&logoColor=white)][php-url]
[![Node.js](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)][node-url]
[![Nginx](https://img.shields.io/badge/nginx-%23009639.svg?style=for-the-badge&logo=nginx&logoColor=white)][nginx-url]
[![Docker](https://img.shields.io/badge/docker-%230db7ed.svg?style=for-the-badge&logo=docker&logoColor=white)][docker-url]
[![PostgreSQL](https://img.shields.io/badge/postgres-%23316192.svg?style=for-the-badge&logo=postgresql&logoColor=white)][pg-url]
[![Redis](https://img.shields.io/badge/redis-%23DD0031.svg?style=for-the-badge&logo=redis&logoColor=white)][redis-url]

  </p>
</div>

---

### Table of Contents <a name="table-of-contents"></a>

- [Contributors](#contributors)
- [About](#about)
- [How to Run?](#run)
- [The Application](#app)
- [Workload](#workload)
- [Project Structure](#structure)
- [Acknowledgements](#acknowledgements)
---

### Contributors <a name="contributors"></a>

 <div align="center" id="contributor">
   <strong>
     <h3> K02 - 07 Team </h3>
     <table align="center">
       <tr align="center">
         <td>NIM</td>
         <td>Name</td>
         <td>GitHub</td>
       </tr>
       <tr align="center">
         <td>13523004</td>
         <td>Razi Rachman Widyadhana</td>
         <td align="center" >
           <div style="margin-right: 20px;">
           <a href="https://github.com/zirachw" ><img src="https://avatars.githubusercontent.com/u/148220821?v=4" width="48px;" alt=""/> 
             <br/> <sub><b> @zirachw </b></sub></a><br/>
           </div>
         </td>
       </tr>
       <tr align="center">
         <td>13523082</td>
         <td>Aramazaya</td>
         <td align="center" >
           <div style="margin-right: 20px;">
           <a href="https://github.com/Aramazaya" ><img src="https://avatars.githubusercontent.com/u/166960944?v=4" width="48px;" alt=""/> 
             <br/> <sub><b> @Aramazaya </b></sub></a><br/>
           </div>
         </td>
       </tr>
       <tr align="center">
         <td>13523056</td>
         <td>Salman Hanif</td>
         <td align="center" >
           <div style="margin-right: 20px;">
           <a href="https://github.com/salmaanhaniif" ><img src="https://avatars.githubusercontent.com/u/165023067?v=4" width="48px;" alt=""/> 
             <br/> <sub><b> @salmaanhaniif </b></sub></a><br/>
           </div>
         </td>
       </tr>
     </table>
   </strong>
 </div>

<br>

---

<!-- ABOUT -->
### About <a name="about"></a>

This repository is the 2nd milestone of final project IF3110 Web Based Development 2025/2026 course at [Institut Teknologi Bandung](https://itb.ac.id) prepared by the Programming Lab Assistants. We built a full-stack E-Commerce Platform with real-time features using modern web technologies.

<p align="center">
    <img width="300px" src="https://github.com/user-attachments/assets/f3befa2e-3d68-4a0c-a0a0-69c8bda0ca05">
</p>

**What is Nimonspedia?**

An E-Commerce Platform built as all-in-one online shopping system with real-time capabilities. It features a modern React SPA frontend, PHP backend for legacy features, and Node.js microservices for real-time auctions and chat.

**Features Implemented**

**Milestone 1 (Legacy PHP/Vanilla):**
- Auth System (Login, Register, and Logout)
- Product Discovery (Homepage), Product Detail, and Store Detail
- Profile, Top-Up, Cart, Checkout, Orders, and Order Detail for Buyer
- Profile, Dashboard, Product Management (Add, Edit, Delete), Orders, and Order Detail for Seller

**Milestone 2 (React + Node.js):**
- **Real-time Auction System** with WebSocket bidding
- **Real-time Chat** between buyers and sellers
- **Web Push Notifications** for auction and chat updates
- **Feature Flags** for admin control
- **Admin Dashboard** with JWT authentication
- **Responsive SPA** with React, TypeScript, and Vite

**Bonus Features:**
- All Responsive Pages
- Tokopedia look-alike Design
- Data Export (`.xlsx` files)
- Advanced Search
- Google Lighthouse Optimization

**Tech Stack Architecture**

- **Frontend:** React 18, TypeScript, Vite, TailwindCSS
- **Backend (M1):** PHP 8.3, Vanilla JavaScript
- **Backend (M2):** Node.js 20, Fastify, Socket.IO, Bun
- **Database:** PostgreSQL 16
- **Cache/Session:** Redis 7
- **Reverse Proxy:** Nginx
- **Containerization:** Docker with multi-container architecture

---

### How to Run? <a name="run"></a>

> [!NOTE]  
> Before you start, install these dependencies first:
>
> - [**Git**](git-url) - 2.47.0 or later
> - [**Docker Desktop**](docker-url) - 4.41.2 or later (includes Docker Compose)
>
> All other dependencies (Node.js, PHP, PostgreSQL, Redis, Nginx) will be automatically installed inside Docker containers.

**Quick Start**

1. **Install Docker Desktop**
   
   Follow the [Official Docker Docs](https://docs.docker.com/engine/install/) corresponding to your OS.

2. **Clone the repository**

   ```bash
   git clone https://github.com/Labpro-22/milestone-1-tugas-besar-if-3110-web-based-development-k02-07
   cd milestone-1-tugas-besar-if-3110-web-based-development-k02-07
   ```

3. **Configure environment variables**

   ```bash
   cp .env.example .env
   ```
   
   > [!IMPORTANT]
   > Make sure the `.env` file has these settings for Docker:
   > - `DB_HOST=db`
   > - `REDIS_HOST=redis`
   > - `NODE_ENV=production`

4. **Build and start all services**

   ```bash
   docker-compose up -d --build
   ```
   
   This will start:
   - **Nginx** (port 80) - Reverse proxy
   - **PHP-FPM** (port 9000) - PHP backend
   - **Node.js** (port 3000) - Real-time services
   - **PostgreSQL** (port 5432) - Database
   - **Redis** (port 6379) - Cache/Session
   - **pgAdmin** (port 5050) - Database management UI

5. **Access the application**

   - **Main Application:** [http://localhost](http://localhost)
   - **pgAdmin (Database UI):** [http://localhost:5050](http://localhost:5050)
     - Email: `admin@admin.com`
     - Password: `admin`

6. **Check container status**

   ```bash
   docker-compose ps
   ```

**Common Commands**

```bash
# View logs from all services
docker-compose logs -f

# View logs from specific service
docker-compose logs -f node
docker-compose logs -f php

# Restart specific service
docker-compose restart nginx

# Stop all containers (keeps data)
docker-compose down

# Stop and remove all data (reset database)
docker-compose down -v

# Rebuild after code changes
docker-compose up -d --build
```


> [!WARNING]
> Using `docker-compose down -v` will **permanently delete** all database data, uploaded files, and Redis cache.
---

### The Application <a name="app"></a>

Here are the screenshots of the application pages:

### Milestone 1

#### A. Public View

**1. Login Page**

<img src="docs/m1/lighthouse/login.jpg">

**2. Register Page**

<img src="docs/m1/lighthouse/register.jpg">

**3. Homepage**
<img src="docs/m1/lighthouse/home.jpg">

**4. Product Detail**
<img src="docs/m1/lighthouse/product-detail.jpg">

**5. Store Detail**
<img src="docs/m1/lighthouse/store-detail.jpg">

#### B. Buyer

**1. Profile**
<img src="docs/m1/lighthouse/buyer/profile.jpg">

**2. Top-up**
<img src="docs/m1/pages/buyer/topup.png">

**3. Cart**
<img src="docs/m1/lighthouse/buyer/cart.jpg">

**4. Checkout**
<img src="docs/m1/lighthouse/buyer/checkout.jpg">

**5. Order History**
<img src="docs/m1/lighthouse/buyer/orders.jpg">

**6. Order Detail**
<img src="docs/m1/lighthouse/buyer/order-detail.jpg">

#### C. Seller

**1. Profile**
<img src="docs/m1/lighthouse/seller/profile.jpg">

**2. Dashboard**
<img src="docs/m1/lighthouse/seller/dashboard.jpg">

**3. Product Management**
<img src="docs/m1/lighthouse/seller/product-management.jpg">

**4. Add New Product**
<img src="docs/m1/lighthouse/seller/add.jpg">

**5. Edit Product**
<img src="docs/m1/lighthouse/seller/edit.jpg">

**6. Order Management**
<img src="docs/m1/lighthouse/seller/orders.jpg">

**7. Order Detail**
<img src="docs/m1/lighthouse/seller/order-detail.jpg">

### Milestone 2

#### Public View
**1. Profile Notif Setting**
<img src="docs/m2/lighthouse/profile-notif-setting.png">

**2. Product Detail**
<img src="docs/m2/lighthouse/product-detail.png">

**3. Auction List**
<img src="docs/m2/lighthouse/auction-list.png">

#### Admin View

**1. Dashboard**
<img src="docs/m2/lighthouse/admin/dashboard.png">

**2. Admin Login**
<img src="docs/m2/lighthouse/admin/login-admin.png">

**3. Review Management**
<img src="docs/m2/lighthouse/admin/review-management.png">

#### Buyer View

**1. Auction Detail**
<img src="docs/m2/lighthouse/buyer/auction-detail.png">

**2. Buyer chat**
<img src="docs/m2/lighthouse/buyer/chat.png">

#### Seller View

**1. Add New Auction**
<img src="docs/m2/lighthouse/seller/add-new-auction.png">

**2. Auction Detail**
<img src="docs/m2/lighthouse/seller/auction-detail.png">

**3. Chat**
<img src="docs/m2/lighthouse/seller/chat.png">


---

### Project Structure <a name="structure"></a>

```txt
📂 milestone-1-tugas-besar-if-3110-web-based-development-k02-07/
├── .env.example                   # Environment configuration template
├── .env                           # Environment variables (create from .env.example)
├── docker-compose.yml             # Docker multi-container orchestration
├── README.md                      # Project documentation
│
├── 📂 docs/                       # Documentation and screenshots
│   ├── 📂 m1/                     # Milestone 1 documentation
│   │   ├── 📂 lighthouse/         # M1 Lighthouse performance screenshots
│   │   └── 📂 pages/              # M1 application page screenshots
│   └── 📂 m2/                     # Milestone 2 documentation
│       └── 📂 lighthouse/         # M2 Lighthouse performance screenshots
│
├── 📂 nginx/                      # Nginx reverse proxy
│   ├── Dockerfile                 # Nginx container setup
│   ├── nginx.conf                 # Main Nginx configuration
│   └── 📂 conf.d/
│       └── default.conf           # Virtual host configuration & routing
│
├── 📂 php/                        # PHP backend (Milestone 1 - Legacy)
│   ├── Dockerfile                 # PHP-FPM container setup
│   ├── php.ini                    # PHP configuration
│   └── 📂 src/                    # PHP source code
│       ├── routes.php             # API routes definition
│       ├── 📂 app/                # Application logic (server-side)
│       │   ├── 📂 controllers/    # Request handlers
│       │   │   ├── 📂 buyer/      # Buyer-specific controllers
│       │   │   ├── 📂 seller/     # Seller-specific controllers
│       │   │   └── 📂 guest/      # Guest/auth controllers
│       │   ├── 📂 core/           # Core framework (Router, Database, etc.)
│       │   ├── 📂 models/         # Database models & ORM
│       │   ├── 📂 middleware/     # Middleware (auth, validation, etc.)
│       │   ├── 📂 utils/          # Utility functions
│       │   ├── 📂 database/       # Database schema and seed files
│       │   └── 📂 storage/        # Application storage (logs, cache)
│       ├── 📂 public/             # Public web assets
│       │   ├── index.php          # Application entry point
│       │   ├── 📂 assets/         # Images and static files
│       │   ├── 📂 css/            # Stylesheets
│       │   │   ├── 📂 base/       # Base styles (reset, variables, typography)
│       │   │   ├── 📂 components/ # Component styles
│       │   │   ├── 📂 layouts/    # Layout styles
│       │   │   ├── 📂 pages/      # Page-specific styles
│       │   │   └── 📂 utilities/  # Utility classes
│       │   ├── 📂 fonts/          # Custom fonts
│       │   ├── 📂 js/             # Vanilla JavaScript files
│       │   └── 📂 uploads/        # User-uploaded files (PHP)
│       │       ├── 📂 logos/      # Store logos
│       │       ├── 📂 products/   # Product images
│       │       └── 📂 reviews/    # Review images
│       └── 📂 views/              # View templates (server-side rendered)
│           ├── 📂 auth/           # Authentication views
│           ├── 📂 buyer/          # Buyer-specific views
│           ├── 📂 seller/         # Seller-specific views
│           ├── 📂 components/     # Reusable components
│           └── 📂 errors/         # Error pages
│
├── 📂 node/                       # Node.js backend (Milestone 2 - Real-time)
│   ├── Dockerfile                 # Node.js container setup
│   ├── package.json               # Node.js dependencies
│   ├── bun.lock                   # Bun lockfile
│   ├── tsconfig.json              # TypeScript configuration
│   ├── index.ts                   # Application entry point
│   ├── 📂 src/                    # TypeScript source code
│   │   ├── server.ts              # Fastify server setup
│   │   ├── websocket.ts           # Socket.IO WebSocket setup
│   │   ├── 📂 controllers/        # API controllers
│   │   │   ├── AuctionController.ts    # Auction management
│   │   │   ├── BidController.ts        # Bid processing
│   │   │   ├── ChatController.ts       # Chat API
│   │   │   ├── AuthController.ts       # JWT authentication
│   │   │   ├── FlagController.ts       # Feature flags
│   │   │   └── UploadController.ts     # File uploads
│   │   ├── 📂 middleware/         # Middleware
│   │   │   ├── auth.ts            # JWT authentication
│   │   │   └── session.ts         # Session validation
│   │   ├── 📂 models/             # Database models (TypeScript)
│   │   │   ├── Auction.ts
│   │   │   ├── Bid.ts
│   │   │   ├── ChatMessage.ts
│   │   │   ├── ChatRoom.ts
│   │   │   ├── FeatureFlag.ts
│   │   │   ├── Review.ts
│   │   │   ├── User.ts
│   │   │   └── Admin.ts
│   │   ├── 📂 routes/             # API routes
│   │   │   ├── 📂 api/            # Public API routes
│   │   │   │   ├── auctions.ts
│   │   │   │   ├── chat.ts
│   │   │   │   ├── flags.ts
│   │   │   │   ├── push.ts
│   │   │   │   └── upload.ts
│   │   │   └── 📂 admin/          # Admin routes (JWT protected)
│   │   │       ├── auth.ts
│   │   │       ├── flags.ts
│   │   │       └── reviews.ts
│   │   ├── 📂 services/           # Business logic services
│   │   │   ├── DatabaseService.ts # PostgreSQL queries
│   │   │   ├── RedisService.ts    # Redis cache/session
│   │   │   └── PushService.ts     # Web push notifications
│   │   ├── 📂 websocket/          # WebSocket handlers
│   │   │   ├── auction.ts         # Real-time auction bidding
│   │   │   └── chat.ts            # Real-time chat messaging
│   │   ├── 📂 utils/              # Utility functions
│   │   │   ├── errors.ts          # Custom error classes
│   │   │   └── jwt.ts             # JWT token management
│   │   └── 📂 plugins/            # Fastify plugins
│   │       └── errorHandler.ts    # Global error handler
│   ├── 📂 test/                   # Unit & integration tests
│   │   ├── 📂 middleware/
│   │   ├── 📂 routes/
│   │   ├── 📂 services/
│   │   └── 📂 websocket/
│   └── 📂 public/                 # Static files served by Node.js
│       └── 📂 uploads/
│           └── 📂 chat/           # Chat image uploads
│
└── 📂 react/                      # React frontend (Milestone 2 - SPA)
    ├── package.json               # React dependencies
    ├── vite.config.ts             # Vite build configuration
    ├── tsconfig.json              # TypeScript configuration
    ├── eslint.config.js           # ESLint rules
    ├── index.html                 # HTML entry point
    ├── 📂 public/                 # Public static assets
    │   ├── manifest.json          # PWA manifest
    │   ├── sw.js                  # Service worker
    │   ├── 📂 assets/             # Static images
    │   ├── 📂 fonts/              # Web fonts
    │   └── 📂 uploads/            # React static uploads
    │       └── 📂 chat/           # Chat images (shared with Node.js)
    └── 📂 src/                    # React source code
        ├── main.tsx               # React app entry point
        ├── App.tsx                # Root component
        ├── App.css                # Global styles
        ├── index.css              # Base CSS
        ├── 📂 assets/             # Images and icons
        ├── 📂 components/         # Reusable React components
        │   ├── Layout.tsx         # Main layout wrapper
        │   ├── Navbar.tsx         # Navigation bar
        │   ├── Footer.tsx         # Footer
        │   ├── LoadingState.tsx   # Loading indicators
        │   ├── 📂 auction/        # Auction components
        │   ├── 📂 chat/           # Chat components
        │   ├── 📂 common/         # Common UI components
        │   ├── 📂 layout/         # Layout components
        │   └── 📂 ui/             # UI primitives (buttons, inputs, etc.)
        ├── 📂 pages/              # Page components
        │   ├── 📂 auction/        # Auction pages
        │   ├── 📂 chat/           # Chat pages
        │   └── 📂 admin/          # Admin dashboard
        ├── 📂 context/            # React Context providers
        │   └── AuthContext.tsx    # Authentication state
        ├── 📂 hooks/              # Custom React hooks
        │   ├── useAuctionSocket.ts   # Auction WebSocket hook
        │   ├── useChatSocket.ts      # Chat WebSocket hook
        │   ├── useChatRooms.ts       # Chat rooms management
        │   ├── useDebounce.ts        # Debounce utility
        │   └── useMessageHandlers.ts # Message handling
        ├── 📂 services/           # API services
        │   └── api.ts             # Axios HTTP client
        ├── 📂 types/              # TypeScript type definitions
        │   ├── auction.ts
        │   ├── chat.ts
        │   └── admin.ts
        └── 📂 config/             # Configuration
            └── index.ts           # App configuration
```

**Architecture Overview:**

- **Nginx** acts as reverse proxy routing requests to PHP or Node.js
- **PHP** handles M1 legacy features (authentication, cart, checkout, product management)
- **Node.js** handles M2 real-time features (auctions, chat, WebSocket, push notifications)
- **React SPA** provides modern UI for auctions, chat, and admin dashboard
- **PostgreSQL** stores all persistent data
- **Redis** manages sessions and caching
- **Docker volumes** persist database, Redis data, and user uploads

---

### Workload <a name="workload"></a>

#### Milestone 1
|  Specification                   | Name                                             | NIM                          |
|----------------------------------|--------------------------------------------------|------------------------------|
| Project Initiation               | Razi Rachman Widyadhana                          | 13523004                     |
| Authentication                   | Razi Rachman Widyadhana                          | 13523004                     |
| Navbar                           | Razi Rachman Widyadhana, Aramazaya, Salman Hanif | 13523004, 13523056, 13523082 |
| Penyimpanan Binary               | Razi Rachman Widyadhana                          | 13523004                     |
| Pagination                       | Razi Rachman Widyadhana, Salman Hanif            | 13523004                     |
| Rich Text Editor                 | Razi Rachman Widyadhana                          | 13523004                     |
| Validation & Security            | Razi Rachman Widyadhana, Aramazaya, Salman Hanif | 13523004, 13523056, 13523082 |
| Error Handling & State Indicator | Razi Rachman Widyadhana, Aramazaya, Salman Hanif | 13523004, 13523056, 13523082 |
| Responsivity                     | Razi Rachman Widyadhana, Aramazaya, Salman Hanif | 13523004, 13523056, 13523082 |
| Docker                           | Razi Rachman Widyadhana                          | 13523004                     |
| Home Page Buyer                  | Razi Rachman Widyadhana                          | 13523004                     |
| Product Detail Page              | Razi Rachman Widyadhana                          | 13523004                     |
| Store Detail Page                | Razi Rachman Widyadhana                          | 13523004                     |
| Shopping Cart                    | Aramazaya                                        | 13523082                     |
| Checkout Page                    | Aramazaya                                        | 13523082                     |
| Order Detail                     | Aramazaya                                        | 13523082                     |
| Order History                    | Aramazaya                                        | 13523082                     |
| Buyer Profile                    | Aramazaya                                        | 13523082                     |
| Dashboard Seller                 | Salman Hanif                                     | 13523056                     |
| Product Management               | Salman Hanif                                     | 13523056                     |
| Add Product                      | Salman Hanif                                     | 13523056                     |
| Edit Product                     | Salman Hanif                                     | 13523056                     |
| Order Management                 | Salman Hanif                                     | 13523056                     |
| Seller Profile                   | Salman Hanif                                     | 13523056                     |
| Data Export                      | Razi Rachman Widyadhana                          | 13523004                     |
| Integration                      | Razi Rachman Widyadhana                          | 13523004                     |

#### Milestone 2
|  Specification                          | Name                                             | NIM                          |
|-----------------------------------------|--------------------------------------------------|------------------------------|
| Project Initiation & Setup              | Razi Rachman Widyadhana                          | 13523004                     |
| Docker Multi-Container Architecture     | Razi Rachman Widyadhana                          | 13523004                     |
| Nginx Reverse Proxy Configuration       | Razi Rachman Widyadhana                          | 13523004                     |
| React SPA Setup (Vite + TypeScript)     | Razi Rachman Widyadhana                          | 13523004                     |
| Node.js Backend Setup (Fastify + Bun)   | Razi Rachman Widyadhana                          | 13523004                     |
| Redis Integration (Session & Cache)     | Razi Rachman Widyadhana                          | 13523004                     |
| WebSocket Setup (Socket.IO)             | Razi Rachman Widyadhana                          | 13523004                     |
| **Authentication & Authorization**      | Salman Hanif                                     | 13523056                     |
| JWT Authentication System               | Salman Hanif                                     | 13523056                     |
| Admin Login & Dashboard                 | Salman Hanif                                     | 13523056                     |
| Session Middleware                      | Salman Hanif                                     | 13523056                     |
| Auth Context (React)                    | Salman Hanif                                     | 13523056                     |
| **Auction System**                      | Razi Rachman Widyadhana                          | 13523004                     |
| Auction Model & Database Schema         | Razi Rachman Widyadhana                          | 13523004                     |
| Auction API (CRUD)                      | Razi Rachman Widyadhana                          | 13523004                     |
| Real-time Bidding (WebSocket)           | Razi Rachman Widyadhana                          | 13523004                     |
| Auction List Page (React)               | Razi Rachman Widyadhana                          | 13523004                     |
| Auction Detail Page (React)             | Razi Rachman Widyadhana                          | 13523004                     |
| Add New Auction (Seller)                | Razi Rachman Widyadhana                          | 13523004                     |
| Bid History & Winner Determination      | Razi Rachman Widyadhana                          | 13523004                     |
| Auction Timer & Auto-close              | Razi Rachman Widyadhana                          | 13523004                     |
| **Chat System**                         | Aramazaya                                        | 13523082                     |
| Chat Model & Database Schema            | Aramazaya                                        | 13523082                     |
| Chat Room Management                    | Aramazaya                                        | 13523082                     |
| Real-time Messaging (WebSocket)         | Aramazaya                                        | 13523082                     |
| Chat UI (React)                         | Aramazaya                                        | 13523082                     |
| Image Upload in Chat                    | Aramazaya                                        | 13523082                     |
| Product Sharing in Chat                 | Aramazaya                                        | 13523082                     |
| Typing Indicators                       | Aramazaya                                        | 13523082                     |
| Message History & Pagination            | Aramazaya                                        | 13523082                     |
| Unread Message Count                    | Aramazaya                                        | 13523082                     |
| **Review System**                       | Aramazaya                                        | 13523082                     |
| Review Model & Database Schema          | Aramazaya                                        | 13523082                     |
| Review API (CRUD)                       | Aramazaya                                        | 13523082                     |
| Review Management (Admin)               | Aramazaya                                        | 13523082                     |
| Review Approval/Rejection               | Aramazaya                                        | 13523082                     |
| **Feature Flags**                       | Salman Hanif                                     | 13523056                     |
| Feature Flag Model & API                | Salman Hanif                                     | 13523056                     |
| Feature Flag Management (Admin)         | Salman Hanif                                     | 13523056                     |
| Dynamic Feature Toggle                  | Salman Hanif                                     | 13523056                     |
| **Web Push Notifications**              | Salman Hanif                                     | 13523056                     |
| VAPID Keys & Service Worker             | Salman Hanif                                     | 13523056                     |
| Push Notification Service               | Salman Hanif                                     | 13523056                     |
| Notification Subscription (React)       | Salman Hanif                                     | 13523056                     |
| Auction Notifications                   | Salman Hanif                                     | 13523056                     |
| Chat Notifications                      | Salman Hanif                                     | 13523056                     |
---

### Acknowledgements <a name="acknowledgements"></a>

We gratefully acknowledge:

- **Ir. Yudistira Dwi Wardhana Asnar, S.T, Ph.D.**, for expert guidance and deep dives into principal theory.
- **Muhamad Koyimatu, S.Si., M.Si., M.Sc., Ph.D.**, for the materials explanation
- Our **Course Assistants**, for preparing the milestone and answering questions
- **Friends & Classmates**, whose spirited “just one more feature” environment kept us motivated.

---

<h3 align="center">
K02 - 07 • © 2025 • 13523004 - 13523056 - 13523082
</h3>

<!-- MARKDOWN LINKS & IMAGES -->
[html-url]: https://developer.mozilla.org/en-US/docs/Glossary/HTML5
[css-url]: https://developer.mozilla.org/en-US/docs/Web/CSS
[js-url]: https://devdocs.io/javascript/
[ts-url]: https://www.typescriptlang.org/docs/
[react-url]: https://react.dev/
[php-url]: https://www.php.net/docs.php
[node-url]: https://nodejs.org/docs/
[nginx-url]: https://nginx.org/en/docs/
[git-url]: https://git-scm.com/
[docker-url]: https://docs.docker.com/
[pg-url]: https://www.postgresql.org/
[redis-url]: https://redis.io/docs/
