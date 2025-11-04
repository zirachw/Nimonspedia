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
[![PHP](https://img.shields.io/badge/php-%23777BB4.svg?style=for-the-badge&logo=php&logoColor=white)][php-url]
[![Docker](https://img.shields.io/badge/docker-%230db7ed.svg?style=for-the-badge&logo=docker&logoColor=white)][docker-url]
[![PostgreSQL](https://img.shields.io/badge/postgres-%23316192.svg?style=for-the-badge&logo=postgresql&logoColor=white)][pg-url]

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
         <td>13523002</td>
         <td>Aramazaya</td>
         <td align="center" >
           <div style="margin-right: 20px;">
           <a href="https://github.com/Aramazaya" ><img src="https://avatars.githubusercontent.com/u/166960944?v=4" width="48px;" alt=""/> 
             <br/> <sub><b> @Aramazaya </b></sub></a><br/>
           </div>
         </td>
       </tr>
       <tr align="center">
         <td>13523028</td>
         <td>Muhammad Salman Hanif</td>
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

This repository is the 1st milestone of final project IF3110 Web Based Development 2025/2026 course at [Institut Teknologi Bandung](https://itb.ac.id) prepared by the Programming Lab Assistants. Basically, we made our own E-Commerce Platform from stratch, without using any available framework in HTML, CSS, JS, and PHP

<p align="center">
    <img width="300px" src="https://github.com/user-attachments/assets/f3befa2e-3d68-4a0c-a0a0-69c8bda0ca05">
</p>

**What is Nimonspedia?**

An E-Commerce Platform built as all-in-one online shopping system. It works like a smooth digital store where sellers and buyers connect and do business, all through a website you can open in any browser.

**Features Implemented**

- Auth System (Login, Register, and Logout)
- Product Discovery (Homepage), Product Detail, and Store Detail
- Profile, Top-Up, Cart, Checkout, Orders, and Order Detail for Buyer
- Profile, Dashboard, Product Management (Add, Edit, Delete), Orders, and Order Detail for Seller
- **Bonus:** All Repsonive Page
- **Bonus:** Tokopedia look-alike
- **Bonus:** Data Export, outputs `.xlsx` file
- **Bonus:** Advanced Search
- **Bonus:** Google Lighthouse

**Fundamentals and Knowledge required**

- Basic Validation in client-side and Logic Validation in server-side
- Minimal 3 usage of each Basic Form Handling and AJAX
- Rich Text Editor
- Database Transactions
- Docker Container, Image, and Volume

---

### How to Run? <a name="run"></a>

> [!NOTE]  
> Before you start, install these dependencies first with links given :D
>
> __(_Don't worry, some dependencies will automatically installed by the Docker)_
> - [**Git**](git-url) - 2.47.0 or later
> - [**Docker**](docker-url) - 4.41.2 or later

**Initialization**

- **Install the Docker Engine or Docker Desktop by this follwing [Official Docker Docs](https://docs.docker.com/engine/install/) corresponding to your OS.**

- **Clone the repository**

  ```bash
  git clone https://github.com/Labpro-22/milestone-1-tugas-besar-if-3110-web-based-development-k02-07
  ```

- **Copy the environment file**

  ```bash
  cp .env.example .env
  ```

- Start Docker containers

  ```bash
  docker-compose up --build
  ```

- Open browser

  ```bash
  http://localhost:8080
  ```

- Stop Docker containers (Keep Database State)

  ```bash
  docker-compose down
  ```

> [!WARNING]  
>
> If you want to reset the Database State after run and stop (Run only). Use `docker-compose down -v` to delete the volume too :)

> [!TIP]  
>
> If you want to check the Database State. Use pgAdmin in `http://localhost:5050` and insert the credentials as Admin.
---

### The Application <a name="app"></a>

Here are the screenshots of the application pages:

#### A. Public View

**1. Login Page**

<img src="docs/lighthouse/login.jpg">

**2. Register Page**

<img src="docs/lighthouse/register.jpg">

**3. Homepage**
<img src="docs/lighthouse/home.jpg">

**4. Product Detail**
<img src="docs/lighthouse/product-detail.jpg">

**5. Store Detail**
<img src="docs/lighthouse/store-detail.jpg">

#### B. Buyer

**1. Profile**
<img src="docs/lighthouse/buyer/profile.jpg">

**2. Top-up**
<img src="docs/pages/buyer/topup.png">

**3. Cart**
<img src="docs/lighthouse/buyer/cart.jpg">

**4. Checkout**
<img src="docs/lighthouse/buyer/checkout.jpg">

**5. Order History**
<img src="docs/lighthouse/buyer/orders.jpg">

**6. Order Detail**
<img src="docs/lighthouse/buyer/order-detail.jpg">

#### C. Seller

**1. Profile**
<img src="docs/lighthouse/seller/profile.jpg">

**2. Dashboard**
<img src="docs/lighthouse/seller/dashboard.jpg">

**3. Product Management**
<img src="docs/lighthouse/seller/product-management.jpg">

**4. Add New Product**
<img src="docs/lighthouse/seller/add.jpg">

**5. Edit Product**
<img src="docs/lighthouse/seller/edit.jpg">

**6. Order Management**
<img src="docs/lighthouse/seller/orders.jpg">

**7. Order Detail**
<img src="docs/lighthouse/seller/order-detail.jpg">

---

### Project Structure <a name="structure"></a>

```txt
📂 milestone-1-tugas-besar-if-3110-web-based-development-k02-07/
├── .env.example                   # Environment configuration template
├── docker-compose.yml             # Docker compose configuration
├── Dockerfile                     # Docker image setup
├── README.md                      # Project documentation
├── 📂 docs/                       # Documentation and screenshots
│   ├── 📂 lighthouse/             # Lighthouse performance screenshots
│   └── 📂 pages/                  # Application page screenshots
└── 📂 php/                        # PHP application
    ├── php.ini                    # PHP configuration
    └── 📂 src/                    # Source code
        ├── .htaccess              # Apache URL rewriting rules
        ├── index.php              # Application entry point
        ├── 📂 app/                # Application logic (server-side)
        │   ├── 📂 controllers/    # Request handlers
        │   │   ├── 📂 buyer/      # Buyer-specific controllers
        │   │   ├── 📂 seller/     # Seller-specific controllers
        │   │   └── 📂 guest/      # Guest/auth controllers
        │   ├── 📂 core/           # Core framework components
        │   ├── 📂 models/         # Database models
        │   ├── 📂 utils/          # Utility functions
        │   ├── 📂 database/       # Database schema and seed files
        │   └── 📂 storage/        # Application storage (logs, etc.)
        ├── 📂 public/             # Public web assets
        │   ├── 📂 assets/         # Images and static files
        │   ├── 📂 css/            # Stylesheets
        │   │   ├── 📂 base/       # Base styles (reset, variables, typography)
        │   │   ├── 📂 components/ # Component styles
        │   │   ├── 📂 layouts/    # Layout styles
        │   │   ├── 📂 pages/      # Page-specific styles
        │   │   └── 📂 utilities/  # Utility classes
        │   ├── 📂 fonts/          # Custom fonts
        │   ├── 📂 js/             # JavaScript files
        │   └── 📂 uploads/        # User-uploaded files
        │       ├── 📂 logos/      # Store logos
        │       └── 📂 products/   # Product images
        └── 📂 views/              # View templates (client-side)
            ├── 📂 auth/           # Authentication views
            ├── 📂 buyer/          # Buyer-specific views
            ├── 📂 seller/         # Seller-specific views
            ├── 📂 components/     # Reusable components
            └── 📂 errors/         # Error pages
```

---

### Workload <a name="workload"></a>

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
[php-url]: https://www.php.net/docs.php
[git-url]: https://git-scm.com/
[docker-url]: https://docs.docker.com/
[pg-url]: https://www.postgresql.org/
