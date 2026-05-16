document.addEventListener("DOMContentLoaded", () => {
  // --- Login & Registration Logic ---

  // Login
  const loginForm = document.querySelector("#login-form form");
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const emailInput = document.getElementById("login-email").value;
      const passwordInput = document.getElementById("login-password").value;
      const errorMsg = document.getElementById("login-error");

      // Check users
      const users = JSON.parse(localStorage.getItem("users")) || {};

      if (users[emailInput] && users[emailInput].password === passwordInput) {
        // Success
        localStorage.setItem("currentUser", users[emailInput].name);
        localStorage.setItem("isAdminSession", "false"); // Normal users are never admin here
        window.location.href = "dashboard.html";
      } else {
        // Show error
        if (errorMsg) {
          errorMsg.classList.remove("hidden");
        }
      }
    });
  }

  // Register User
  const registerForm = document.querySelector("#register-form form");
  if (registerForm) {
    registerForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = document.getElementById("reg-email").value;
      const password = document.getElementById("reg-password").value;
      const confirmPassword = document.getElementById(
        "reg-confirm-password",
      ).value;
      const successMsg = document.getElementById("reg-success");
      const errorMsg = document.getElementById("reg-error");

      if (successMsg) successMsg.classList.add("hidden");
      if (errorMsg) errorMsg.classList.add("hidden");

      if (password !== confirmPassword) {
        if (errorMsg) {
          errorMsg.textContent = "Passwords do not match!";
          errorMsg.classList.remove("hidden");
        }
        return;
      }

      // Save user
      const users = JSON.parse(localStorage.getItem("users")) || {};
      if (users[email]) {
        if (errorMsg) {
          errorMsg.textContent = "Email already registered!";
          errorMsg.classList.remove("hidden");
        }
        return;
      }

      const username = email.split("@")[0];
      const formattedName =
        username.charAt(0).toUpperCase() + username.slice(1);

      users[email] = {
        name: formattedName,
        password: password,
        isAdmin: false,
      };
      localStorage.setItem("users", JSON.stringify(users));

      // Success
      if (successMsg) {
        successMsg.textContent = "Registration Successful! Please login.";
        successMsg.classList.remove("hidden");
      }
      registerForm.reset();

      setTimeout(() => {
        const loginSwitchBtn = document.querySelector(
          '.switch-btn[data-target="login-form"]',
        );
        if (loginSwitchBtn) loginSwitchBtn.click();
      }, 2500);
    });
  }

  // Admin Login
  const adminLoginForm = document.querySelector("#admin-login-form form");
  if (adminLoginForm) {
    adminLoginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const userInput = document.getElementById("admin-login-user").value;
      const passwordInput = document.getElementById(
        "admin-login-password",
      ).value;
      const errorMsg = document.getElementById("admin-login-error");

      if (userInput === "richard" && passwordInput === "algaba") {
        localStorage.setItem("currentUser", "Admin Richard");
        localStorage.setItem("isAdminSession", "true");
        window.location.href = "dashboard.html";
      } else {
        if (errorMsg) errorMsg.classList.remove("hidden");
      }
    });
  }

  // Form Switcher (Login/Register/Forgot)
  const switchBtns = document.querySelectorAll(".switch-btn");
  switchBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const targetId = btn.getAttribute("data-target");
      document
        .querySelectorAll(".form-container")
        .forEach((form) => form.classList.add("hidden"));
      document.getElementById(targetId).classList.remove("hidden");
    });
  });

  // --- Dashboard & Inventory Logic ---
  const welcomeMessage = document.getElementById("welcome-message");
  const isAdminSession = localStorage.getItem("isAdminSession") === "true";

  if (welcomeMessage) {
    const currentUser = localStorage.getItem("currentUser");
    if (!currentUser) {
      window.location.href = "login.html"; // Protect dashboard
    } else {
      welcomeMessage.textContent = `Welcome, ${currentUser}!`;
      // Assign a public Seller ID if the user doesn't have one yet
      if (!isAdminSession && !localStorage.getItem("userPublicId")) {
        localStorage.setItem(
          "userPublicId",
          String(Math.floor(1000 + Math.random() * 9000)),
        );
      }
      if (isAdminSession) {
        document.getElementById("admin-nav-item")?.classList.remove("hidden");
        document.getElementById("market-nav-item")?.classList.add("hidden");
        // Admin has no need for the "Add Product" button — users submit requests
        const addProdBtn = document.getElementById("add-product-btn");
        if (addProdBtn) addProdBtn.style.display = "none";
        // Relabel the Clear button so its purpose is obvious
        const clearBtn = document.getElementById("clear-inventory-btn");
        if (clearBtn) clearBtn.textContent = "Clear Requests";
        // Relabel the inventory section header for admin context
        const invH1 = document.querySelector("#inventory-view header h1");
        if (invH1) {
          invH1.innerHTML = "📋 User Product Requests";
          invH1.style.fontSize = "1.4rem";
        }
        const invSub = document.querySelector("#inventory-view header p");
        if (invSub)
          invSub.textContent =
            "Review and approve products submitted by users.";
      }
    }
  }

  // Logout
  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem("currentUser");
      localStorage.removeItem("isAdminSession");
      window.location.href = "login.html";
    });
  }

  // View Switcher (Dashboard/Profile/Inventory)
  const navLinks = document.querySelectorAll(".nav-btn");
  const viewSections = document.querySelectorAll(".view-section");
  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const targetId = link.getAttribute("data-view");
      navLinks.forEach((n) => n.classList.remove("active"));
      link.classList.add("active");

      viewSections.forEach((section) => {
        section.classList.remove("active");
        section.classList.add("hidden");
      });
      document.getElementById(targetId).classList.remove("hidden");
      document.getElementById(targetId).classList.add("active");

      // if inventory view is opened, render inventory
      if (targetId === "inventory-view") {
        renderInventory();
      }
      if (targetId === "market-view") {
        renderMarket();
      }
      if (targetId === "profile-view") {
        renderProfile();
      }
    });
  });

  // --- Audit Logging Function ---
  function logActivity(action, itemDetails) {
    let logs = JSON.parse(localStorage.getItem("activityLogs")) || [];
    logs.push({
      date: new Date().toISOString(),
      user: localStorage.getItem("currentUser") || "Unknown",
      action: action,
      itemName: itemDetails.name || "N/A",
      supplier: itemDetails.supplier || "N/A",
      amountQty: itemDetails.amountQty || "N/A",
    });
    localStorage.setItem("activityLogs", JSON.stringify(logs));
    renderAdminLogs();
  }

  // --- Inventory System Data & Functions ---
  let inventory = JSON.parse(localStorage.getItem("inventory")) || [];

  // ── Default Product Catalog ──────────────────────────────────────────────
  const DEFAULT_PRODUCTS = [
    // ── CORE COMPONENTS: CPU ──
    {
      name: "Intel Core i3-12100F",
      description:
        "Budget desktop CPU, 4 cores/8 threads, 3.3GHz base, LGA1700 socket",
      category: "CPU",
      costPrice: 90,
      price: 110,
      quantity: 25,
      supplier: "Intel Philippines",
    },
    {
      name: "Intel Core i5-13600K",
      description:
        "Mid-range desktop CPU, 14 cores (6P+8E), 3.5GHz base, LGA1700",
      category: "CPU",
      costPrice: 250,
      price: 290,
      quantity: 20,
      supplier: "Intel Philippines",
    },
    {
      name: "Intel Core i7-13700K",
      description:
        "High-end desktop CPU, 16 cores (8P+8E), 3.4GHz base, LGA1700",
      category: "CPU",
      costPrice: 370,
      price: 420,
      quantity: 15,
      supplier: "Intel Philippines",
    },
    {
      name: "Intel Core i9-13900K",
      description:
        "Flagship desktop CPU, 24 cores (8P+16E), 3.0GHz base, LGA1700",
      category: "CPU",
      costPrice: 520,
      price: 590,
      quantity: 10,
      supplier: "Intel Philippines",
    },
    {
      name: "AMD Ryzen 3 4100",
      description:
        "Budget desktop CPU, 4 cores/8 threads, 3.8GHz base, AM4 socket",
      category: "CPU",
      costPrice: 75,
      price: 95,
      quantity: 25,
      supplier: "AMD Philippines",
    },
    {
      name: "AMD Ryzen 5 5600X",
      description:
        "Mid-range desktop CPU, 6 cores/12 threads, 3.7GHz base, AM4 socket",
      category: "CPU",
      costPrice: 160,
      price: 195,
      quantity: 20,
      supplier: "AMD Philippines",
    },
    {
      name: "AMD Ryzen 7 5800X",
      description:
        "High-end desktop CPU, 8 cores/16 threads, 3.8GHz base, AM4 socket",
      category: "CPU",
      costPrice: 250,
      price: 295,
      quantity: 15,
      supplier: "AMD Philippines",
    },
    {
      name: "AMD Ryzen 9 5900X",
      description:
        "Flagship desktop CPU, 12 cores/24 threads, 3.7GHz base, AM4 socket",
      category: "CPU",
      costPrice: 340,
      price: 390,
      quantity: 10,
      supplier: "AMD Philippines",
    },
    // ── CORE COMPONENTS: Motherboard ──
    {
      name: "ASUS Prime B660M-A",
      description:
        "LGA1700 Micro-ATX motherboard, DDR4 support, PCIe 4.0, M.2 slots",
      category: "Motherboard",
      costPrice: 110,
      price: 135,
      quantity: 15,
      supplier: "ASUS Philippines",
    },
    {
      name: "MSI PRO Z690-A",
      description: "LGA1700 ATX motherboard, DDR4/DDR5 support, PCIe 5.0, WiFi",
      category: "Motherboard",
      costPrice: 180,
      price: 215,
      quantity: 12,
      supplier: "MSI Philippines",
    },
    {
      name: "ASRock B550M Pro4",
      description:
        "AM4 Micro-ATX motherboard, DDR4 support, PCIe 4.0, dual M.2",
      category: "Motherboard",
      costPrice: 95,
      price: 118,
      quantity: 18,
      supplier: "ASRock Philippines",
    },
    {
      name: "Gigabyte B650 AORUS Elite",
      description:
        "AM5 ATX motherboard, DDR5 support, PCIe 5.0, 2.5G LAN, WiFi 6E",
      category: "Motherboard",
      costPrice: 200,
      price: 240,
      quantity: 10,
      supplier: "Gigabyte Philippines",
    },
    {
      name: "ASUS ROG STRIX X670E-F",
      description: "AM5 ATX premium motherboard, DDR5, PCIe 5.0, WiFi 6E, RGB",
      category: "Motherboard",
      costPrice: 320,
      price: 375,
      quantity: 8,
      supplier: "ASUS Philippines",
    },
    {
      name: "MSI MAG B650M Mortar",
      description: "AM5 Micro-ATX motherboard, DDR5, PCIe 5.0, dual M.2, WiFi",
      category: "Motherboard",
      costPrice: 165,
      price: 195,
      quantity: 14,
      supplier: "MSI Philippines",
    },
    // ── CORE COMPONENTS: RAM ──
    {
      name: "Kingston Fury Beast 8GB DDR4",
      description: "8GB DDR4-3200MHz gaming RAM, CL16, plug-and-play XMP",
      category: "RAM",
      costPrice: 22,
      price: 28,
      quantity: 50,
      supplier: "Kingston Philippines",
    },
    {
      name: "Corsair Vengeance 16GB DDR4",
      description: "16GB DDR4-3600MHz gaming RAM, CL18, aluminum heat spreader",
      category: "RAM",
      costPrice: 40,
      price: 50,
      quantity: 45,
      supplier: "Corsair Philippines",
    },
    {
      name: "Corsair Vengeance 32GB DDR4",
      description: "32GB DDR4-3600MHz high-performance RAM, XMP 2.0 support",
      category: "RAM",
      costPrice: 75,
      price: 90,
      quantity: 30,
      supplier: "Corsair Philippines",
    },
    {
      name: "G.Skill Trident Z5 16GB DDR5",
      description: "16GB DDR5-6000MHz ultra-fast gaming RAM, XMP 3.0, RGB",
      category: "RAM",
      costPrice: 85,
      price: 105,
      quantity: 25,
      supplier: "G.Skill Philippines",
    },
    {
      name: "Corsair Dominator 32GB DDR5",
      description: "32GB DDR5-6400MHz premium RAM, CL32, DHX cooling, iCUE RGB",
      category: "RAM",
      costPrice: 140,
      price: 170,
      quantity: 20,
      supplier: "Corsair Philippines",
    },
    {
      name: "Kingston Fury Beast 64GB DDR5",
      description:
        "64GB DDR5-5200MHz workstation RAM, ECC support, for content creators",
      category: "RAM",
      costPrice: 200,
      price: 240,
      quantity: 10,
      supplier: "Kingston Philippines",
    },
    // ── CORE COMPONENTS: GPU ──
    {
      name: "NVIDIA GeForce GTX 1650",
      description:
        "Entry-level GPU, 4GB GDDR6, excellent 1080p gaming, low power",
      category: "GPU",
      costPrice: 145,
      price: 175,
      quantity: 20,
      supplier: "ASUS Philippines",
    },
    {
      name: "NVIDIA GeForce RTX 3060",
      description:
        "Mid-range GPU, 12GB GDDR6, great 1080p and 1440p gaming, DLSS",
      category: "GPU",
      costPrice: 270,
      price: 320,
      quantity: 15,
      supplier: "MSI Philippines",
    },
    {
      name: "NVIDIA GeForce RTX 3070",
      description: "High-end GPU, 8GB GDDR6, top 1440p and capable 4K gaming",
      category: "GPU",
      costPrice: 380,
      price: 450,
      quantity: 12,
      supplier: "Gigabyte Philippines",
    },
    {
      name: "NVIDIA GeForce RTX 4070",
      description: "Latest gen GPU, 12GB GDDR6X, top 1440p performance, DLSS 3",
      category: "GPU",
      costPrice: 520,
      price: 600,
      quantity: 10,
      supplier: "ASUS Philippines",
    },
    {
      name: "NVIDIA GeForce RTX 4090",
      description:
        "Flagship GPU, 24GB GDDR6X, ultimate 4K gaming, AI rendering",
      category: "GPU",
      costPrice: 1400,
      price: 1600,
      quantity: 5,
      supplier: "MSI Philippines",
    },
    {
      name: "AMD Radeon RX 6600",
      description:
        "Mid-range GPU, 8GB GDDR6, excellent 1080p gaming, FSR support",
      category: "GPU",
      costPrice: 220,
      price: 260,
      quantity: 18,
      supplier: "Sapphire Philippines",
    },
    {
      name: "AMD Radeon RX 6700 XT",
      description:
        "High-end GPU, 12GB GDDR6, excellent 1440p gaming, FSR support",
      category: "GPU",
      costPrice: 330,
      price: 390,
      quantity: 12,
      supplier: "XFX Philippines",
    },
    {
      name: "AMD Radeon RX 7900 XTX",
      description:
        "Flagship AMD GPU, 24GB GDDR6, top 4K gaming, DisplayPort 2.1",
      category: "GPU",
      costPrice: 850,
      price: 980,
      quantity: 6,
      supplier: "Sapphire Philippines",
    },
    // ── CORE COMPONENTS: PSU ──
    {
      name: "Corsair CV450 80+ Bronze",
      description: "450W ATX power supply, 80+ Bronze certified, fixed cables",
      category: "PSU",
      costPrice: 45,
      price: 58,
      quantity: 30,
      supplier: "Corsair Philippines",
    },
    {
      name: "EVGA SuperNOVA 600W Bronze",
      description: "600W ATX PSU, 80+ Bronze certified, fully sleeved cables",
      category: "PSU",
      costPrice: 60,
      price: 75,
      quantity: 25,
      supplier: "EVGA Philippines",
    },
    {
      name: "Seasonic Focus GX-750 Gold",
      description:
        "750W ATX PSU, 80+ Gold certified, fully modular, 10yr warranty",
      category: "PSU",
      costPrice: 100,
      price: 125,
      quantity: 20,
      supplier: "Seasonic Philippines",
    },
    {
      name: "Corsair RM850x 80+ Gold",
      description: "850W ATX PSU, 80+ Gold, fully modular, zero RPM fan mode",
      category: "PSU",
      costPrice: 130,
      price: 160,
      quantity: 15,
      supplier: "Corsair Philippines",
    },
    {
      name: "be quiet! Dark Power 1000W",
      description:
        "1000W ATX PSU, 80+ Gold, fully modular, ultra-quiet operation",
      category: "PSU",
      costPrice: 180,
      price: 220,
      quantity: 10,
      supplier: "be quiet! Philippines",
    },
    // ── CORE COMPONENTS: Computer Case ──
    {
      name: "Cooler Master Q300L",
      description:
        "Mini-Tower Micro-ATX case, acrylic side panel, magnetic dust filter",
      category: "Computer Case",
      costPrice: 40,
      price: 52,
      quantity: 25,
      supplier: "Cooler Master Philippines",
    },
    {
      name: "NZXT H510",
      description:
        "Mid-Tower ATX case, tempered glass, integrated cable management bar",
      category: "Computer Case",
      costPrice: 70,
      price: 88,
      quantity: 20,
      supplier: "NZXT Philippines",
    },
    {
      name: "Lian Li PC-O11 Dynamic",
      description:
        "Mid-Tower ATX case, dual chamber, triple tempered glass panels",
      category: "Computer Case",
      costPrice: 120,
      price: 148,
      quantity: 15,
      supplier: "Lian Li Philippines",
    },
    {
      name: "Corsair 5000D Airflow",
      description:
        "Mid-Tower ATX case, high-airflow mesh front, tempered glass side",
      category: "Computer Case",
      costPrice: 130,
      price: 160,
      quantity: 12,
      supplier: "Corsair Philippines",
    },
    {
      name: "Fractal Design Torrent",
      description:
        "Full-Tower ATX case, front mesh, 3x140mm fans included, airflow",
      category: "Computer Case",
      costPrice: 160,
      price: 195,
      quantity: 10,
      supplier: "Fractal Design PH",
    },
    {
      name: "NZXT H510 Elite RGB",
      description:
        "Mid-Tower ATX case, pre-installed RGB fans, dual tempered glass",
      category: "Computer Case",
      costPrice: 155,
      price: 185,
      quantity: 12,
      supplier: "NZXT Philippines",
    },
    // ── STORAGE: SATA SSD ──
    {
      name: "Samsung 870 EVO 250GB",
      description:
        "2.5-inch SATA SSD, 550MB/s read, 520MB/s write, 3D MLC NAND",
      category: "SATA SSD",
      costPrice: 38,
      price: 48,
      quantity: 40,
      supplier: "Samsung Philippines",
    },
    {
      name: "Samsung 870 EVO 500GB",
      description:
        "2.5-inch SATA SSD, 560MB/s read, 530MB/s write, 3D MLC NAND",
      category: "SATA SSD",
      costPrice: 58,
      price: 72,
      quantity: 35,
      supplier: "Samsung Philippines",
    },
    {
      name: "Crucial MX500 1TB",
      description:
        "2.5-inch SATA SSD, 560MB/s read, AES-256 hardware encryption",
      category: "SATA SSD",
      costPrice: 75,
      price: 92,
      quantity: 30,
      supplier: "Crucial Philippines",
    },
    {
      name: "WD Blue 2TB SATA SSD",
      description:
        "2.5-inch SATA SSD, 560MB/s read, for large capacity storage needs",
      category: "SATA SSD",
      costPrice: 130,
      price: 160,
      quantity: 20,
      supplier: "WD Philippines",
    },
    // ── STORAGE: M.2 NVMe SSD ──
    {
      name: "WD Blue SN570 500GB NVMe",
      description:
        "M.2 NVMe PCIe 3.0 SSD, 3500MB/s read, mainstream performance",
      category: "M.2 NVMe SSD",
      costPrice: 45,
      price: 58,
      quantity: 40,
      supplier: "WD Philippines",
    },
    {
      name: "Samsung 980 Pro 1TB NVMe",
      description:
        "M.2 NVMe PCIe 4.0 SSD, 7000MB/s read, 5100MB/s write, gaming",
      category: "M.2 NVMe SSD",
      costPrice: 90,
      price: 115,
      quantity: 30,
      supplier: "Samsung Philippines",
    },
    {
      name: "Seagate FireCuda 530 2TB NVMe",
      description: "M.2 NVMe PCIe 4.0 SSD, 7300MB/s read, PS5 compatible",
      category: "M.2 NVMe SSD",
      costPrice: 160,
      price: 195,
      quantity: 20,
      supplier: "Seagate Philippines",
    },
    {
      name: "WD Black SN850X 4TB NVMe",
      description:
        "M.2 NVMe PCIe 4.0 SSD, 7300MB/s read, maximum capacity gaming",
      category: "M.2 NVMe SSD",
      costPrice: 290,
      price: 350,
      quantity: 10,
      supplier: "WD Philippines",
    },
    // ── STORAGE: HDD ──
    {
      name: "Seagate Barracuda 500GB HDD",
      description:
        "3.5-inch HDD, 7200RPM, 32MB cache, reliable desktop storage",
      category: "HDD",
      costPrice: 30,
      price: 40,
      quantity: 30,
      supplier: "Seagate Philippines",
    },
    {
      name: "WD Blue 1TB HDD",
      description:
        "3.5-inch HDD, 7200RPM, 64MB cache, dependable everyday storage",
      category: "HDD",
      costPrice: 38,
      price: 48,
      quantity: 35,
      supplier: "WD Philippines",
    },
    {
      name: "Seagate Barracuda 2TB HDD",
      description: "3.5-inch HDD, 7200RPM, 256MB cache, large desktop storage",
      category: "HDD",
      costPrice: 50,
      price: 65,
      quantity: 30,
      supplier: "Seagate Philippines",
    },
    {
      name: "WD Red Plus 4TB NAS HDD",
      description:
        "3.5-inch HDD, 7200RPM, NASware 3.0, optimized for NAS systems",
      category: "HDD",
      costPrice: 85,
      price: 105,
      quantity: 20,
      supplier: "WD Philippines",
    },
    {
      name: "Seagate IronWolf 8TB NAS HDD",
      description: "3.5-inch HDD, 7200RPM, NAS/server storage, IronWolf Health",
      category: "HDD",
      costPrice: 155,
      price: 190,
      quantity: 10,
      supplier: "Seagate Philippines",
    },
    // ── STORAGE: External Storage ──
    {
      name: "SanDisk Ultra 64GB USB 3.0",
      description:
        "USB Flash Drive, 130MB/s read, compact design, 5-year warranty",
      category: "External Storage",
      costPrice: 8,
      price: 12,
      quantity: 60,
      supplier: "SanDisk Philippines",
    },
    {
      name: "Samsung BAR Plus 128GB USB",
      description: "USB 3.1 Flash Drive, 300MB/s read, durable metal housing",
      category: "External Storage",
      costPrice: 14,
      price: 20,
      quantity: 50,
      supplier: "Samsung Philippines",
    },
    {
      name: "WD Elements 1TB External HDD",
      description:
        "USB 3.0 external HDD, plug-and-play, compatible with PC and Mac",
      category: "External Storage",
      costPrice: 45,
      price: 58,
      quantity: 30,
      supplier: "WD Philippines",
    },
    {
      name: "Seagate Backup Plus 2TB External",
      description:
        "USB 3.0 external HDD, 200GB OneDrive, automatic backup software",
      category: "External Storage",
      costPrice: 60,
      price: 75,
      quantity: 25,
      supplier: "Seagate Philippines",
    },
    {
      name: "Samsung T7 500GB External SSD",
      description:
        "USB 3.2 Gen 2 portable SSD, 1050MB/s read, compact metal design",
      category: "External Storage",
      costPrice: 65,
      price: 82,
      quantity: 20,
      supplier: "Samsung Philippines",
    },
    {
      name: "WD My Passport 4TB External HDD",
      description:
        "USB 3.0 external HDD, hardware AES-256 encryption, auto backup",
      category: "External Storage",
      costPrice: 95,
      price: 118,
      quantity: 15,
      supplier: "WD Philippines",
    },
    // ── PERIPHERALS: Monitor ──
    {
      name: 'LG 24" FHD IPS Monitor',
      description:
        "24-inch 1920x1080 IPS, 75Hz, AMD FreeSync, sRGB 99%, HDMI+VGA",
      category: "Monitor",
      costPrice: 115,
      price: 142,
      quantity: 18,
      supplier: "LG Philippines",
    },
    {
      name: 'ASUS 27" FHD IPS Monitor',
      description: "27-inch 1920x1080 IPS, 75Hz, EyeCare flicker-free, HDMI+DP",
      category: "Monitor",
      costPrice: 130,
      price: 160,
      quantity: 15,
      supplier: "ASUS Philippines",
    },
    {
      name: 'BenQ 27" QHD 165Hz Gaming',
      description:
        "27-inch 2560x1440 IPS, 165Hz, HDR400, 1ms MPRT, gaming panel",
      category: "Monitor",
      costPrice: 280,
      price: 340,
      quantity: 12,
      supplier: "BenQ Philippines",
    },
    {
      name: 'Samsung 27" Curved QHD 165Hz',
      description: "27-inch 2560x1440 VA Curved, 165Hz, AMD FreeSync, gaming",
      category: "Monitor",
      costPrice: 240,
      price: 290,
      quantity: 14,
      supplier: "Samsung Philippines",
    },
    {
      name: 'ASUS TUF 27" QHD 165Hz',
      description: "27-inch 1440p IPS, 165Hz, G-Sync Compatible, HDR, gaming",
      category: "Monitor",
      costPrice: 290,
      price: 350,
      quantity: 10,
      supplier: "ASUS Philippines",
    },
    {
      name: 'Dell 27" 4K USB-C Monitor',
      description:
        "27-inch 3840x2160 IPS, USB-C 65W charging, productivity monitor",
      category: "Monitor",
      costPrice: 330,
      price: 395,
      quantity: 10,
      supplier: "Dell Philippines",
    },
    {
      name: 'LG 32" 4K Ergo IPS Monitor',
      description:
        "32-inch 4K IPS Ergo stand, USB-C, HDR, for work and creation",
      category: "Monitor",
      costPrice: 650,
      price: 780,
      quantity: 8,
      supplier: "LG Philippines",
    },
    {
      name: 'Samsung 32" Curved 4K Monitor',
      description:
        "32-inch 3840x2160 VA Curved, ultra-wide view, home office use",
      category: "Monitor",
      costPrice: 380,
      price: 450,
      quantity: 8,
      supplier: "Samsung Philippines",
    },
    // ── PERIPHERALS: Keyboard ──
    {
      name: "Logitech K120 Wired Membrane",
      description:
        "Full-size wired membrane keyboard, spill-resistant, quiet typing",
      category: "Keyboard",
      costPrice: 12,
      price: 18,
      quantity: 60,
      supplier: "Logitech Philippines",
    },
    {
      name: "Redragon K552 Mechanical RGB",
      description:
        "Wired mechanical keyboard, red switches, RGB backlit, compact",
      category: "Keyboard",
      costPrice: 35,
      price: 48,
      quantity: 40,
      supplier: "Redragon Philippines",
    },
    {
      name: "Keychron K2 Wireless Mechanical",
      description:
        "Wireless/BT mechanical keyboard, hot-swap, RGB, compact 75%",
      category: "Keyboard",
      costPrice: 70,
      price: 90,
      quantity: 25,
      supplier: "Keychron Philippines",
    },
    {
      name: "SteelSeries Apex Pro Mechanical",
      description:
        "Wired mech keyboard, adjustable actuation OmniPoint, OLED display",
      category: "Keyboard",
      costPrice: 155,
      price: 190,
      quantity: 15,
      supplier: "SteelSeries Philippines",
    },
    {
      name: "Logitech MX Keys Wireless",
      description:
        "Wireless membrane keyboard, smart backlit, multi-device pairing",
      category: "Keyboard",
      costPrice: 80,
      price: 100,
      quantity: 20,
      supplier: "Logitech Philippines",
    },
    {
      name: "ASUS ROG Strix Scope RGB",
      description: "Wired mechanical gaming keyboard, Cherry MX switches, RGB",
      category: "Keyboard",
      costPrice: 90,
      price: 115,
      quantity: 18,
      supplier: "ASUS Philippines",
    },
    // ── PERIPHERALS: Mouse ──
    {
      name: "Logitech B100 Wired Mouse",
      description:
        "Basic wired optical mouse, 800 DPI, 3 buttons, plug-and-play",
      category: "Mouse",
      costPrice: 8,
      price: 12,
      quantity: 70,
      supplier: "Logitech Philippines",
    },
    {
      name: "Logitech M185 Wireless Mouse",
      description: "2.4GHz wireless mouse, 1000 DPI, 12-month battery life",
      category: "Mouse",
      costPrice: 18,
      price: 25,
      quantity: 55,
      supplier: "Logitech Philippines",
    },
    {
      name: "Razer DeathAdder V2 Gaming",
      description:
        "Wired gaming mouse, 20000 DPI optical, 8 buttons, Chroma RGB",
      category: "Mouse",
      costPrice: 45,
      price: 58,
      quantity: 30,
      supplier: "Razer Philippines",
    },
    {
      name: "Logitech G502 HERO Gaming",
      description:
        "Wired gaming mouse, 25600 DPI HERO sensor, 11 programmable btns",
      category: "Mouse",
      costPrice: 55,
      price: 70,
      quantity: 25,
      supplier: "Logitech Philippines",
    },
    {
      name: "Logitech MX Master 3 Wireless",
      description:
        "Wireless productivity mouse, MagSpeed scroll, ergonomic, USB-C",
      category: "Mouse",
      costPrice: 85,
      price: 108,
      quantity: 20,
      supplier: "Logitech Philippines",
    },
    {
      name: "Razer Viper Ultimate Wireless",
      description:
        "Wireless gaming mouse, 20000 DPI, 70-hour battery, charging dock",
      category: "Mouse",
      costPrice: 110,
      price: 138,
      quantity: 15,
      supplier: "Razer Philippines",
    },
    // ── PERIPHERALS: Headset ──
    {
      name: "Mpow PC Wired Headset",
      description:
        "Wired PC headset with noise-cancelling mic, office use, foldable",
      category: "Headset",
      costPrice: 18,
      price: 25,
      quantity: 45,
      supplier: "Mpow Philippines",
    },
    {
      name: "HyperX Cloud Stinger 2",
      description: "Wired gaming headset, 50mm drivers, mic with hardware mute",
      category: "Headset",
      costPrice: 35,
      price: 46,
      quantity: 35,
      supplier: "HyperX Philippines",
    },
    {
      name: "Logitech G Pro X Wired Gaming",
      description:
        "Wired gaming headset, Blue Voice mic technology, DTS 2.0 surround",
      category: "Headset",
      costPrice: 90,
      price: 115,
      quantity: 22,
      supplier: "Logitech Philippines",
    },
    {
      name: "SteelSeries Arctis 7 Wireless",
      description:
        "Wireless gaming headset, 30-hour battery, ClearCast bidirectional mic",
      category: "Headset",
      costPrice: 120,
      price: 150,
      quantity: 20,
      supplier: "SteelSeries Philippines",
    },
    {
      name: "Sony WH-1000XM5 Wireless ANC",
      description:
        "Wireless noise-cancelling headphones, 30-hour battery, premium audio",
      category: "Headset",
      costPrice: 280,
      price: 340,
      quantity: 12,
      supplier: "Sony Philippines",
    },
    {
      name: "Jabra Evolve2 55 Office Wireless",
      description:
        "Wireless office headset, ANC, Microsoft Teams certified, USB-C",
      category: "Headset",
      costPrice: 240,
      price: 295,
      quantity: 10,
      supplier: "Jabra Philippines",
    },
    // ── PERIPHERALS: Speakers ──
    {
      name: "Logitech S120 2.0 Speakers",
      description: "Stereo 2.0 PC speakers, 2.3W RMS, 3.5mm aux input",
      category: "Speakers",
      costPrice: 15,
      price: 22,
      quantity: 50,
      supplier: "Logitech Philippines",
    },
    {
      name: "Edifier R1280T 2.0 Bookshelf",
      description:
        "Powered 2.0 bookshelf speakers, 42W RMS, dual RCA input, wood",
      category: "Speakers",
      costPrice: 75,
      price: 95,
      quantity: 25,
      supplier: "Edifier Philippines",
    },
    {
      name: "Logitech Z313 2.1 Speaker System",
      description:
        "2.1 speaker system, 25W RMS, dedicated subwoofer, bass control",
      category: "Speakers",
      costPrice: 48,
      price: 62,
      quantity: 30,
      supplier: "Logitech Philippines",
    },
    {
      name: "Edifier S350DB 2.1 Bluetooth",
      description:
        "2.1 Bluetooth speaker system, 150W RMS, remote, optical/coaxial",
      category: "Speakers",
      costPrice: 155,
      price: 190,
      quantity: 15,
      supplier: "Edifier Philippines",
    },
    {
      name: "Logitech Z906 5.1 Surround Sound",
      description:
        "5.1 surround sound system, 500W peak, Dolby Digital, DTS decode",
      category: "Speakers",
      costPrice: 290,
      price: 350,
      quantity: 8,
      supplier: "Logitech Philippines",
    },
    // ── ACCESSORIES: CPU Cooler ──
    {
      name: "Cooler Master Hyper 212",
      description:
        "Air CPU cooler, 120mm fan, universal LGA1700/AM5/AM4 support",
      category: "CPU Cooler",
      costPrice: 35,
      price: 46,
      quantity: 35,
      supplier: "Cooler Master Philippines",
    },
    {
      name: "be quiet! Pure Rock 2",
      description:
        "Air CPU cooler, 120mm silent fan, compatible with LGA1700 and AM5",
      category: "CPU Cooler",
      costPrice: 30,
      price: 40,
      quantity: 30,
      supplier: "be quiet! Philippines",
    },
    {
      name: "Noctua NH-D15 Air Cooler",
      description:
        "Dual tower air cooler, 2x140mm fans, ultra-quiet, top TDP rating",
      category: "CPU Cooler",
      costPrice: 85,
      price: 108,
      quantity: 20,
      supplier: "Noctua Philippines",
    },
    {
      name: "NZXT Kraken X63 280mm AIO",
      description: "280mm AIO liquid cooler, dual 140mm fans, RGB pump head",
      category: "CPU Cooler",
      costPrice: 130,
      price: 165,
      quantity: 15,
      supplier: "NZXT Philippines",
    },
    {
      name: "Corsair H150i Elite 360mm AIO",
      description: "360mm AIO liquid cooler, 3x120mm fans, LCD display, iCUE",
      category: "CPU Cooler",
      costPrice: 200,
      price: 248,
      quantity: 10,
      supplier: "Corsair Philippines",
    },
    // ── ACCESSORIES: Case Fan ──
    {
      name: "be quiet! Silent Wings 3 120mm",
      description: "Ultra-silent 120mm case fan, 1450 RPM, 3-pin connector",
      category: "Case Fan",
      costPrice: 15,
      price: 22,
      quantity: 55,
      supplier: "be quiet! Philippines",
    },
    {
      name: "Corsair LL120 RGB 120mm Fan",
      description:
        "RGB 120mm case fan, 16 individual LEDs, 1500 RPM, iCUE support",
      category: "Case Fan",
      costPrice: 18,
      price: 25,
      quantity: 60,
      supplier: "Corsair Philippines",
    },
    {
      name: "NZXT Aer RGB 140mm Fan",
      description: "RGB 140mm case fan, Fluid Dynamic Bearing, 1500 RPM max",
      category: "Case Fan",
      costPrice: 22,
      price: 30,
      quantity: 50,
      supplier: "NZXT Philippines",
    },
    {
      name: "Lian Li Uni Fan SL140 ARGB",
      description: "140mm ARGB case fan, daisy-chain system, low-noise profile",
      category: "Case Fan",
      costPrice: 28,
      price: 38,
      quantity: 40,
      supplier: "Lian Li Philippines",
    },
    // ── ACCESSORIES: Cable & Adapter ──
    {
      name: "HDMI 2.1 Cable 2m",
      description: "High-speed HDMI 2.1 cable, supports 8K and 4K 120Hz gaming",
      category: "Cable & Adapter",
      costPrice: 8,
      price: 14,
      quantity: 80,
      supplier: "Generic Supplier PH",
    },
    {
      name: "DisplayPort 1.4 Cable 1.8m",
      description: "DP 1.4 cable, 8K/4K 144Hz support, 32.4Gbps bandwidth",
      category: "Cable & Adapter",
      costPrice: 10,
      price: 16,
      quantity: 70,
      supplier: "Generic Supplier PH",
    },
    {
      name: "USB-C to USB-A Cable 1m",
      description:
        "USB 3.1 Gen 2 cable, 10Gbps data transfer, 3A charging support",
      category: "Cable & Adapter",
      costPrice: 5,
      price: 9,
      quantity: 100,
      supplier: "Generic Supplier PH",
    },
    {
      name: "SATA III Data Cable 0.5m",
      description:
        "6Gbps SATA data cable for HDD/SSD, L-shape connector included",
      category: "Cable & Adapter",
      costPrice: 3,
      price: 6,
      quantity: 120,
      supplier: "Generic Supplier PH",
    },
    {
      name: "PCIe 4.0 x16 Riser Cable 200mm",
      description:
        "PCIe 4.0 vertical GPU riser cable, 200mm length, for case mods",
      category: "Cable & Adapter",
      costPrice: 22,
      price: 32,
      quantity: 25,
      supplier: "Generic Supplier PH",
    },
    // ── ACCESSORIES: Thermal Paste ──
    {
      name: "Arctic MX-4 Thermal Paste 4g",
      description:
        "High-performance thermal compound, 8.5 W/mK conductivity, non-conductive",
      category: "Thermal Paste",
      costPrice: 7,
      price: 12,
      quantity: 80,
      supplier: "Arctic Philippines",
    },
    {
      name: "Noctua NT-H1 Thermal Paste 3.5g",
      description:
        "Premium thermal paste, excellent stability, 5-year durability",
      category: "Thermal Paste",
      costPrice: 8,
      price: 14,
      quantity: 70,
      supplier: "Noctua Philippines",
    },
    {
      name: "Thermal Grizzly Kryonaut 1g",
      description:
        "Ultra-premium thermal compound, 12.5 W/mK, for extreme OC use",
      category: "Thermal Paste",
      costPrice: 9,
      price: 16,
      quantity: 60,
      supplier: "Thermal Grizzly PH",
    },
    // ── ACCESSORIES: Network Device ──
    {
      name: "TP-Link TL-WN823N USB WiFi",
      description: "300Mbps 2.4GHz USB WiFi adapter, mini size, plug-and-play",
      category: "Network Device",
      costPrice: 12,
      price: 18,
      quantity: 50,
      supplier: "TP-Link Philippines",
    },
    {
      name: "TP-Link Archer T3U Plus USB WiFi",
      description:
        "1300Mbps dual-band USB WiFi adapter, high-gain external antenna",
      category: "Network Device",
      costPrice: 22,
      price: 32,
      quantity: 40,
      supplier: "TP-Link Philippines",
    },
    {
      name: "TP-Link TG-3468 PCIe NIC",
      description:
        "Gigabit Ethernet PCIe network card, desktop upgrade, Wake-on-LAN",
      category: "Network Device",
      costPrice: 18,
      price: 26,
      quantity: 35,
      supplier: "TP-Link Philippines",
    },
    {
      name: "Intel AX200 WiFi 6 PCIe Card",
      description: "WiFi 6 + Bluetooth 5.2 PCIe card, 2400Mbps, MU-MIMO, OFDMA",
      category: "Network Device",
      costPrice: 28,
      price: 40,
      quantity: 30,
      supplier: "Intel Philippines",
    },
    {
      name: "TP-Link Archer AX21 WiFi 6 Router",
      description: "WiFi 6 AX1800 router, dual-band, MU-MIMO, OFDMA, OneMesh",
      category: "Network Device",
      costPrice: 60,
      price: 78,
      quantity: 20,
      supplier: "TP-Link Philippines",
    },
  ];

  // Initialize inventory with default products if empty
  if (inventory.length === 0) {
    inventory = DEFAULT_PRODUCTS.map((p, i) => ({
      id: 1000 + i,
      name: p.name,
      description: p.description,
      category: p.category,
      costPrice: p.costPrice,
      price: p.price,
      quantity: p.quantity,
      supplier: p.supplier,
      owner: "Admin Richard",
      purpose: "For Sale",
      approved: true,
      condition: "New",
      listedDate: new Date(
        Date.now() - Math.random() * 15 * 86400000,
      ).toISOString(),
    }));
    localStorage.setItem("inventory", JSON.stringify(inventory));
  }

  // ── Market seed sellers (random demo listings) ──────────────────────
  const MARKET_SEEDS_DATA = [
    {
      name: "Intel Core i5-13600K",
      category: "CPU",
      price: 285,
      qty: 8,
      cond: "New",
      owner: "TechDealerPH",
      sid: "1847",
      desc: "Mid-range desktop CPU, 14 cores LGA1700, sealed box",
    },
    {
      name: "AMD Ryzen 7 5800X",
      category: "CPU",
      price: 278,
      qty: 5,
      cond: "Like New",
      owner: "TechDealerPH",
      sid: "1847",
      desc: "High-end AM4 CPU, lightly used, excellent condition",
    },
    {
      name: "NVIDIA GeForce RTX 3070",
      category: "GPU",
      price: 435,
      qty: 3,
      cond: "New",
      owner: "TechDealerPH",
      sid: "1847",
      desc: "High-end 8GB GDDR6 GPU, sealed box",
    },
    {
      name: "AMD Radeon RX 6600",
      category: "GPU",
      price: 248,
      qty: 6,
      cond: "Good",
      owner: "TechDealerPH",
      sid: "1847",
      desc: "Mid-range 8GB GPU, tested and fully working",
    },
    {
      name: "Corsair Vengeance 16GB DDR4",
      category: "RAM",
      price: 48,
      qty: 15,
      cond: "New",
      owner: "GadgetHubPH",
      sid: "2391",
      desc: "DDR4-3600MHz gaming RAM, brand new sealed",
    },
    {
      name: "G.Skill Trident Z5 16GB DDR5",
      category: "RAM",
      price: 99,
      qty: 10,
      cond: "New",
      owner: "GadgetHubPH",
      sid: "2391",
      desc: "DDR5-6000MHz ultra-fast gaming RAM, RGB",
    },
    {
      name: "Samsung 980 Pro 1TB NVMe",
      category: "M.2 NVMe SSD",
      price: 109,
      qty: 12,
      cond: "New",
      owner: "GadgetHubPH",
      sid: "2391",
      desc: "PCIe 4.0 NVMe SSD, 7000MB/s read, sealed",
    },
    {
      name: "WD Blue SN570 500GB NVMe",
      category: "M.2 NVMe SSD",
      price: 53,
      qty: 18,
      cond: "New",
      owner: "GadgetHubPH",
      sid: "2391",
      desc: "PCIe 3.0 NVMe, 3500MB/s, great budget upgrade",
    },
    {
      name: 'ASUS 27" FHD IPS Monitor',
      category: "Monitor",
      price: 148,
      qty: 4,
      cond: "New",
      owner: "PCWorldMNL",
      sid: "3052",
      desc: "27-inch 1080p IPS, 75Hz, EyeCare, HDMI+DP",
    },
    {
      name: 'BenQ 27" QHD 165Hz Gaming',
      category: "Monitor",
      price: 332,
      qty: 3,
      cond: "New",
      owner: "PCWorldMNL",
      sid: "3052",
      desc: "27-inch 1440p IPS gaming monitor, HDR400",
    },
    {
      name: "Logitech G502 HERO Gaming",
      category: "Mouse",
      price: 65,
      qty: 9,
      cond: "New",
      owner: "PCWorldMNL",
      sid: "3052",
      desc: "25600 DPI wired gaming mouse, 11 buttons",
    },
    {
      name: "Redragon K552 Mechanical RGB",
      category: "Keyboard",
      price: 45,
      qty: 11,
      cond: "New",
      owner: "PCWorldMNL",
      sid: "3052",
      desc: "Wired mech keyboard, red switches, RGB backlit",
    },
    {
      name: "HyperX Cloud Stinger 2",
      category: "Headset",
      price: 43,
      qty: 7,
      cond: "New",
      owner: "PCWorldMNL",
      sid: "3052",
      desc: "Wired gaming headset, 50mm drivers, mute button",
    },
    {
      name: "Seagate Barracuda 2TB HDD",
      category: "HDD",
      price: 61,
      qty: 14,
      cond: "New",
      owner: "ByteStorePH",
      sid: "4178",
      desc: "3.5-inch 7200RPM HDD, ideal for bulk storage",
    },
    {
      name: "WD My Passport 4TB External HDD",
      category: "External Storage",
      price: 113,
      qty: 6,
      cond: "Like New",
      owner: "ByteStorePH",
      sid: "4178",
      desc: "USB 3.0 portable HDD, AES-256 encryption",
    },
    {
      name: "Samsung T7 500GB External SSD",
      category: "External Storage",
      price: 79,
      qty: 8,
      cond: "New",
      owner: "ByteStorePH",
      sid: "4178",
      desc: "USB 3.2 Gen 2 SSD, 1050MB/s, compact metal",
    },
    {
      name: "Crucial MX500 1TB",
      category: "SATA SSD",
      price: 88,
      qty: 10,
      cond: "Good",
      owner: "ByteStorePH",
      sid: "4178",
      desc: "2.5-inch SATA SSD, 560MB/s, lightly used",
    },
    {
      name: "NVIDIA GeForce RTX 4070",
      category: "GPU",
      price: 575,
      qty: 2,
      cond: "New",
      owner: "GameSetupPH",
      sid: "5634",
      desc: "Latest-gen GPU, 12GB GDDR6X, DLSS 3, sealed",
    },
    {
      name: "SteelSeries Arctis 7 Wireless",
      category: "Headset",
      price: 143,
      qty: 4,
      cond: "Good",
      owner: "GameSetupPH",
      sid: "5634",
      desc: "Wireless gaming headset, 30hr battery, used",
    },
    {
      name: "Logitech MX Master 3 Wireless",
      category: "Mouse",
      price: 102,
      qty: 5,
      cond: "Like New",
      owner: "GameSetupPH",
      sid: "5634",
      desc: "Premium wireless mouse, MagSpeed scroll",
    },
    {
      name: "Keychron K2 Wireless Mechanical",
      category: "Keyboard",
      price: 87,
      qty: 6,
      cond: "New",
      owner: "GameSetupPH",
      sid: "5634",
      desc: "Wireless/BT mech keyboard, hot-swap, RGB",
    },
    {
      name: "Corsair 5000D Airflow",
      category: "Computer Case",
      price: 153,
      qty: 3,
      cond: "New",
      owner: "PCBuilderPro",
      sid: "6829",
      desc: "Mid-tower ATX, mesh front, high airflow",
    },
    {
      name: "Seasonic Focus GX-750 Gold",
      category: "PSU",
      price: 119,
      qty: 5,
      cond: "New",
      owner: "PCBuilderPro",
      sid: "6829",
      desc: "750W 80+ Gold fully modular PSU, 10-yr warranty",
    },
    {
      name: "NZXT Kraken X63 280mm AIO",
      category: "CPU Cooler",
      price: 158,
      qty: 4,
      cond: "New",
      owner: "PCBuilderPro",
      sid: "6829",
      desc: "280mm AIO liquid cooler, dual 140mm RGB fans",
    },
    {
      name: "be quiet! Pure Rock 2",
      category: "CPU Cooler",
      price: 37,
      qty: 8,
      cond: "Good",
      owner: "PCBuilderPro",
      sid: "6829",
      desc: "Silent air cooler, 120mm fan, LGA1700/AM5/AM4",
    },
  ];

  // Seed market items into localStorage once (separate from main inventory)
  if (!localStorage.getItem("marketSeeded")) {
    const seeds = MARKET_SEEDS_DATA.map((s, i) => ({
      id: 9000000 + i,
      name: s.name,
      description: s.desc,
      category: s.category,
      price: s.price,
      costPrice: parseFloat((s.price * 0.8).toFixed(2)),
      quantity: s.qty,
      supplier: s.owner,
      owner: s.owner,
      sellerId: s.sid,
      purpose: "For Sale",
      approved: true,
      isSeed: true,
      condition: s.cond,
      listedDate: new Date(
        Date.now() - Math.random() * 25 * 86400000,
      ).toISOString(),
    }));
    localStorage.setItem("marketSeedItems", JSON.stringify(seeds));
    localStorage.setItem("marketSeeded", "true");
  }

  // Merge seeds into in-memory inventory (never written back to storage)
  {
    const seeds = JSON.parse(localStorage.getItem("marketSeedItems") || "[]");
    seeds.forEach((s) => {
      if (!inventory.some((p) => p.id === s.id)) inventory.push(s);
    });
  }

  // Elements
  const inventoryTbody = document.getElementById("inventory-tbody");
  const productModal = document.getElementById("product-modal");
  const stockModal = document.getElementById("stock-modal");
  const addProductBtn = document.getElementById("add-product-btn");
  const clearInventoryBtn = document.getElementById("clear-inventory-btn");
  const buyModal = document.getElementById("buy-modal");
  const marketTbody = document.getElementById("market-tbody");

  // Category Dependent Dropdown Logic
  const mainCategorySelect = document.getElementById("prod-main-category");
  const subCategorySelect = document.getElementById("prod-category");

  const subCategories = {
    "Core Components": [
      "CPU",
      "Motherboard",
      "RAM",
      "GPU",
      "PSU",
      "Computer Case",
    ],
    "Storage Devices": ["SATA SSD", "M.2 NVMe SSD", "HDD", "External Storage"],
    Peripherals: ["Monitor", "Keyboard", "Mouse", "Headset", "Speakers"],
    Accessories: [
      "CPU Cooler",
      "Case Fan",
      "Cable & Adapter",
      "Thermal Paste",
      "Network Device",
    ],
  };

  if (mainCategorySelect && subCategorySelect) {
    mainCategorySelect.addEventListener("change", function () {
      subCategorySelect.innerHTML =
        '<option value="" disabled selected>Select Specific Part</option>';
      subCategorySelect.disabled = false;
      if (subCategories[this.value]) {
        subCategories[this.value].forEach((item) => {
          subCategorySelect.innerHTML += `<option value="${item}" style="background:#2c3e50;">${item}</option>`;
        });
      }
    });
  }

  // Stats Elements
  const elTotalProducts = document.getElementById("inv-total-products");
  const elTotalValue = document.getElementById("inv-total-value");
  const elTotalKeep = document.getElementById("inv-total-keep");
  const elTotalSale = document.getElementById("inv-total-sale");
  const elOutStock = document.getElementById("inv-out-stock");

  function saveInventory() {
    // Never persist seed items — they live only in memory
    const toSave = inventory.filter((p) => !p.isSeed);
    localStorage.setItem("inventory", JSON.stringify(toSave));
    renderInventory();
  }

  function renderInventory() {
    if (!inventoryTbody) return; // Not on dashboard page

    // Always pull the freshest data so admin approvals show instantly
    inventory = JSON.parse(localStorage.getItem("inventory")) || [];

    const searchTerm =
      document.getElementById("inventory-search")?.value.toLowerCase() || "";
    const filterCategory =
      document.getElementById("inventory-filter")?.value || "all";

    inventoryTbody.innerHTML = "";

    let totalValue = 0;
    let totalKeep = 0;
    let totalSale = 0;

    const currentUser = localStorage.getItem("currentUser") || "Unknown";

    // Render Table Rows
    inventory.forEach((product) => {
      if (product.isSeed) return; // never show market seeds in inventory view
      if (currentUser === "Admin Richard") {
        // Admin sees ONLY user-submitted requests, never their own catalog items
        if (product.owner === "Admin Richard") return;
      } else {
        // Regular users see only their own items
        if (product.owner !== currentUser) return;
      }

      totalValue += product.price * product.quantity;

      // Filter logic
      if (filterCategory !== "all" && product.category !== filterCategory) {
        return;
      }
      if (
        searchTerm &&
        !product.name.toLowerCase().includes(searchTerm) &&
        !product.category.toLowerCase().includes(searchTerm) &&
        !(product.description || "").toLowerCase().includes(searchTerm)
      ) {
        return;
      }

      const tr = document.createElement("tr");

      // Highlight low stock / out of stock
      let stockClass = "";
      let stockText = product.quantity;
      if (product.quantity === 0) {
        stockClass = "text-danger";
        stockText = "0 (Out of Stock)";
      } else if (product.quantity < 10) {
        stockClass = "text-warning";
      }

      let actionButtons = "";
      if (currentUser === "Admin Richard") {
        if (product.purpose === "To Keep") {
          actionButtons = `
                        <span style="color: #f39c12; font-size: 0.9em; margin-right: 10px; font-weight: bold;">To Keep</span>
                        <button class="action-btn btn-delete" onclick="deleteProduct(${product.id})">Del</button>
                    `;
        } else {
          actionButtons = `
                        <button class="action-btn" style="background: ${product.approved ? "#96c93d" : "#f39c12"}; color: white;" onclick="approveProduct(${product.id})">${product.approved ? "Approved" : "Approve"}</button>
                        <button class="action-btn btn-delete" onclick="deleteProduct(${product.id})">Del</button>
                    `;
        }
      } else {
        const statusBadge = `<div style="margin-bottom:6px;"><span style="background:${product.approved ? "rgba(150,201,61,0.15)" : "rgba(255,159,67,0.12)"};color:${product.approved ? "#96c93d" : "#ff9f43"};padding:3px 10px;border-radius:20px;font-size:0.73rem;font-weight:700;border:1px solid ${product.approved ? "rgba(150,201,61,0.35)" : "rgba(255,159,67,0.3)"};transition:all .3s;">${product.approved ? "✅ Approved" : "⏳ Pending"}</span></div>`;
        actionButtons = `
          ${statusBadge}
          <button class="action-btn btn-edit" onclick="editProduct(${product.id})">Edit</button>
          <button class="action-btn btn-delete" onclick="deleteProduct(${product.id})">Del</button>
        `;
      }

      tr.innerHTML = `
                <td style="font-size:.8rem;">
                  <span style="color:rgba(255,255,255,0.5);">#${product.id}</span>
                </td>
                <td>
                  <span style="color:#4facfe;font-weight:600;font-size:.85rem;">${product.owner || "Unknown"}</span>
                </td>
                <td>
                  <strong>${product.name}</strong>
                  ${product.description ? `<br><small style="color:rgba(255,255,255,0.45);font-size:0.75rem;">${product.description.length > 60 ? product.description.substring(0, 60) + "\u2026" : product.description}</small>` : ""}
                  <br><small style="color:rgba(255,255,255,0.35)">📦 ${product.supplier}</small>
                </td>
                <td><span style="background:rgba(79,172,254,.1);color:#4facfe;padding:2px 8px;border-radius:6px;font-size:.78rem;">${product.category}</span></td>
                <td style="color:rgba(255,200,100,0.85);">$${parseFloat(product.costPrice || 0).toFixed(2)}</td>
                <td style="color:#96c93d;font-weight:700;">$${parseFloat(product.price).toFixed(2)}</td>
                <td class="${stockClass}">${stockText}</td>
                <td>
                    ${actionButtons}
                </td>
            `;
      inventoryTbody.innerHTML += tr.outerHTML;

      if (product.purpose === "To Keep") {
        totalKeep++;
      } else {
        totalSale++;
      }
    });

    // Show empty state for admin when no user requests exist
    if (currentUser === "Admin Richard" && inventoryTbody.innerHTML === "") {
      inventoryTbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:50px 20px;opacity:.45;font-size:.9rem;">
        📥 No user requests yet.<br><small>When users add products, they will appear here for your approval.</small>
      </td></tr>`;
    }

    if (elTotalProducts)
      elTotalProducts.textContent = document.querySelectorAll(
        "#inventory-tbody tr",
      ).length;
    if (elTotalKeep) elTotalKeep.textContent = totalKeep;
    if (elTotalSale) elTotalSale.textContent = totalSale;
    if (elTotalValue)
      elTotalValue.textContent = `$${totalValue.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
  }

  // ── Market helpers ──────────────────────────────────────────────
  const CONDITIONS = ["New", "Like New", "Good", "Fair"];
  const COND_CLASS = {
    New: "cond-new",
    "Like New": "cond-likenew",
    Good: "cond-good",
    Fair: "cond-fair",
  };
  const COND_EMOJI = { New: "✨", "Like New": "👌", Good: "👍", Fair: "🔄" };

  // Build sales map from audit logs: { itemName -> totalQtySold }
  function buildSalesMap() {
    const logs = JSON.parse(localStorage.getItem("activityLogs") || "[]");
    const map = {};
    logs.forEach((log) => {
      if (!log.action.includes("Sold")) return;
      const key = log.itemName;
      // Parse qty from amountQty string e.g. "Qty Sold: 3 | ..."
      const match = log.amountQty.match(/Qty(?:\s*Sold)?:\s*(\d+)/i);
      const qty = match ? parseInt(match[1]) : 1;
      map[key] = (map[key] || 0) + qty;
    });
    return map;
  }

  // Compute star rating from total units sold:
  // 0 sold = 3.0, 1-4 = 3.5, 5-9 = 4.0, 10-19 = 4.5, 20+ = 5.0
  function salesToRating(totalSold) {
    if (totalSold >= 20) return "5.0";
    if (totalSold >= 10) return "4.5";
    if (totalSold >= 5) return "4.0";
    if (totalSold >= 1) return "3.5";
    return "3.0";
  }

  // Enrich each product with extra market fields if missing
  function enrichProduct(p) {
    if (!p.condition)
      p.condition = CONDITIONS[Math.floor(Math.random() * CONDITIONS.length)];
    if (!p.listedDate)
      p.listedDate = new Date(
        Date.now() - Math.random() * 30 * 86400000,
      ).toISOString();
    // Rating is always recomputed from sales
    const salesMap = buildSalesMap();
    p.rating = salesToRating(salesMap[p.name] || 0);
    p.totalSold = salesMap[p.name] || 0;
    return p;
  }

  function starsHtml(rating, totalSold) {
    const r = parseFloat(rating);
    const full = Math.floor(r);
    const half = r - full >= 0.5 ? 1 : 0;
    const empty = 5 - full - half;
    const soldTxt =
      totalSold > 0
        ? `<br><small style="color:#f39c12;opacity:.8;">${totalSold} sold</small>`
        : `<br><small style="opacity:.35;">No sales</small>`;
    return `<span class="star-rating">${"★".repeat(full)}${half ? "½" : ""}${"☆".repeat(empty)}</span> <small style="opacity:.6;">${rating}</small>${soldTxt}`;
  }

  function statusBadge(qty) {
    if (qty === 0)
      return `<span class="status-badge status-out">🔴 Out of Stock</span>`;
    if (qty < 10)
      return `<span class="status-badge status-low">🟡 Low Stock</span>`;
    return `<span class="status-badge status-high">🟢 In Stock</span>`;
  }

  function relativeDate(iso) {
    const diff = Math.floor((Date.now() - new Date(iso)) / 86400000);
    if (diff === 0) return "Today";
    if (diff === 1) return "Yesterday";
    return diff + "d ago";
  }

  // Cart state
  let cart = JSON.parse(localStorage.getItem("myapp_cart") || "[]");
  function saveCart() {
    localStorage.setItem("myapp_cart", JSON.stringify(cart));
    updateCartBadge();
  }

  function updateCartBadge() {
    const total = cart.reduce((s, c) => s + c.qty, 0);
    const badge = document.getElementById("cart-float-badge");
    const btn = document.getElementById("cart-float-btn");
    if (!btn) return;
    btn.style.display = total > 0 ? "flex" : "none";
    if (badge) badge.textContent = total;
  }

  // Favorites state
  let favorites = JSON.parse(localStorage.getItem("myapp_favs") || "[]");
  function saveFavs() {
    localStorage.setItem("myapp_favs", JSON.stringify(favorites));
  }

  // Render Market View
  window.renderMarket = function () {
    const marketTbody2 = document.getElementById("market-tbody");
    if (!marketTbody2) return;

    const searchTerm =
      document.getElementById("market-search")?.value.toLowerCase() || "";
    const filterCat =
      document.getElementById("market-filter-cat")?.value || "all";
    const sortBy =
      document.getElementById("market-filter-sort")?.value || "default";
    const filterCond =
      document.getElementById("market-filter-cond")?.value || "all";
    const currentUser = localStorage.getItem("currentUser") || "Unknown";

    // Seller search (supports "name", "#id", or "name #id")
    const sellerRaw =
      document.getElementById("market-seller-search")?.value.trim() || "";
    const sellerQ = sellerRaw.toLowerCase();

    // Enrich & filter — own items are INCLUDED (shown as My Listing)
    let items = inventory.map(enrichProduct).filter((p) => {
      if (p.quantity <= 0) return false;
      if (!p.approved) return false;
      if (p.purpose === "To Keep") return false;
      if (filterCat !== "all" && p.category !== filterCat) return false;
      if (filterCond !== "all" && p.condition !== filterCond) return false;
      if (
        searchTerm &&
        !p.name.toLowerCase().includes(searchTerm) &&
        !p.category.toLowerCase().includes(searchTerm) &&
        !(p.owner || "").toLowerCase().includes(searchTerm)
      )
        return false;
      // Seller search
      if (sellerQ) {
        const ownerL = (p.owner || "").toLowerCase();
        const sid = String(p.sellerId || "");
        if (sellerQ.includes("#")) {
          const parts = sellerQ.split("#");
          const namePart = parts[0].trim();
          const idPart = parts[1]?.trim() || "";
          if (namePart && !ownerL.includes(namePart)) return false;
          if (idPart && !sid.includes(idPart)) return false;
        } else {
          if (!ownerL.includes(sellerQ) && !sid.includes(sellerQ)) return false;
        }
      }
      return true;
    });

    // Sort
    if (sortBy === "price-asc") items.sort((a, b) => a.price - b.price);
    else if (sortBy === "price-desc") items.sort((a, b) => b.price - a.price);
    else if (sortBy === "stock-asc")
      items.sort((a, b) => a.quantity - b.quantity);
    else if (sortBy === "stock-desc")
      items.sort((a, b) => b.quantity - a.quantity);
    else if (sortBy === "newest")
      items.sort((a, b) => new Date(b.listedDate) - new Date(a.listedDate));

    // Market Stats
    const allMarket = inventory.filter(
      (p) =>
        p.owner !== currentUser &&
        p.approved &&
        p.purpose !== "To Keep" &&
        p.quantity > 0,
    );
    const sellers = [...new Set(allMarket.map((p) => p.owner))].length;

    // Total sales revenue from activity logs
    const allLogs = JSON.parse(localStorage.getItem("activityLogs") || "[]");
    let totalRevenue = 0;
    allLogs.forEach((l) => {
      if (!l.action.includes("Bought from Market")) return;
      const m = l.amountQty.match(/Total:\s*\$([0-9.]+)/i);
      if (m) totalRevenue += parseFloat(m[1]);
    });

    const totalEl = document.getElementById("mstat-total");
    if (totalEl) totalEl.textContent = allMarket.length;
    const sellersEl = document.getElementById("mstat-sellers");
    if (sellersEl) sellersEl.textContent = sellers;
    const salesEl = document.getElementById("mstat-sales");
    if (salesEl)
      salesEl.textContent =
        "$" +
        totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 2 });

    // Featured — sorted by most total units sold (from Admin Logs), then by stock
    const salesMap = buildSalesMap();
    const featuredEl = document.getElementById("market-featured");
    if (featuredEl) {
      const featured = [...allMarket]
        .map((p) => ({ ...p, totalSold: salesMap[p.name] || 0 }))
        .sort((a, b) => b.totalSold - a.totalSold || b.quantity - a.quantity)
        .slice(0, 5);

      featuredEl.innerHTML = featured.length
        ? featured
            .map((p, i) => {
              const rank = ["🥇", "🥈", "🥉", "4️⃣", "5️⃣"][i];
              const rating = salesToRating(p.totalSold);
              const soldLabel =
                p.totalSold > 0
                  ? `<div style="font-size:.7rem;color:#f39c12;margin-top:3px;">${p.totalSold} sold</div>`
                  : `<div style="font-size:.7rem;color:rgba(255,255,255,.35);margin-top:3px;">No sales yet</div>`;
              return `
              <div class="featured-card" onclick="openMarketDetail(${p.id})">
                <span class="featured-badge">${rank} Top Seller</span>
                <div class="featured-name">${p.name}</div>
                <div class="featured-price">$${parseFloat(p.price).toFixed(2)}</div>
                <div style="font-size:.72rem;color:rgba(255,255,255,.45);">by ${p.owner || "System"}</div>
                ${soldLabel}
                <div style="margin-top:4px;font-size:.75rem;color:#f39c12;">${"★".repeat(Math.floor(parseFloat(rating)))}${parseFloat(rating) % 1 >= 0.5 ? "½" : ""} ${rating}</div>
              </div>`;
            })
            .join("")
        : `<p style="opacity:.4;font-size:.85rem;">No featured items yet.</p>`;
    }

    // Table rows
    marketTbody2.innerHTML = "";
    if (items.length === 0) {
      marketTbody2.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:40px;opacity:.45;">No items found. Try adjusting your filters.</td></tr>`;
      return;
    }

    items.forEach((p) => {
      const isFav = favorites.includes(p.id);
      const isOwn = p.owner === currentUser;
      const sellerId = p.sellerId
        ? ` <span style="color:rgba(255,159,67,.6);font-size:.72rem;">#${p.sellerId}</span>`
        : "";
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>
          <strong style="font-size:.92rem;">${p.name}</strong>
          ${isOwn ? `<span style="margin-left:6px;background:rgba(150,201,61,.15);color:#96c93d;padding:1px 7px;border-radius:10px;font-size:.7rem;font-weight:700;">My Listing</span>` : ""}
          <br><small style="color:#ff9f43;">🧑‍💼 ${p.owner || "System"}${sellerId}</small>
        </td>
        <td><span style="background:rgba(79,172,254,.1);color:#4facfe;padding:3px 9px;border-radius:6px;font-size:.78rem;font-weight:600;">${p.category}</span></td>
        <td><span class="cond-badge ${COND_CLASS[p.condition] || "cond-good"}">${COND_EMOJI[p.condition] || ""} ${p.condition}</span></td>
        <td style="color:#96c93d;font-weight:700;">$${parseFloat(p.price).toFixed(2)}</td>
        <td>${statusBadge(p.quantity)}</td>
        <td>${starsHtml(p.rating, p.totalSold)}</td>
        <td style="font-size:.8rem;opacity:.65;">${relativeDate(p.listedDate)}</td>
        <td>
          <div class="market-actions">
            <button class="mkt-btn mkt-btn-view" onclick="openMarketDetail(${p.id})">🔍 View</button>
            ${
              isOwn || p.isSeed
                ? `<span style="opacity:.35;font-size:.75rem;padding:0 4px;">${isOwn ? "Your item" : ""}</span>`
                : `<button class="mkt-btn mkt-btn-buy" onclick="openBuyModal(${p.id})">🛒 Buy</button>
                 <button class="mkt-btn mkt-btn-cart" onclick="addToCart(${p.id})">＋ Cart</button>`
            }
            <button class="mkt-btn mkt-btn-fav ${isFav ? "favorited" : ""}" onclick="toggleFav(${p.id}, this)">${isFav ? "❤️" : "🤍"}</button>
          </div>
        </td>
      `;
      marketTbody2.appendChild(tr);
    });

    saveInventory();
    updateCartBadge();
  };

  // Market filter/search listeners
  [
    "market-search",
    "market-filter-cat",
    "market-filter-sort",
    "market-filter-cond",
    "market-seller-search",
  ].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", renderMarket);
    document.getElementById(id)?.addEventListener("change", renderMarket);
  });

  // ── Profile Renderer ──────────────────────────────────────────────
  function renderProfile() {
    const container = document.getElementById("profile-content");
    if (!container) return;
    const currentUser = localStorage.getItem("currentUser") || "Unknown";
    const sellerId = localStorage.getItem("userPublicId") || "----";
    const inv = JSON.parse(localStorage.getItem("inventory") || "[]");
    const myItems = inv.filter((p) => p.owner === currentUser);
    const approved = myItems.filter((p) => p.approved).length;
    const pending = myItems.filter((p) => !p.approved).length;
    const forSale = myItems.filter((p) => p.purpose === "For Sale").length;
    const toKeep = myItems.filter((p) => p.purpose === "To Keep").length;

    container.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;max-width:680px;">

        <!-- Identity card (full width) -->
        <div class="dashboard-card" style="grid-column:1/-1;display:flex;align-items:center;gap:20px;padding:24px;">
          <div style="width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,#4facfe,#00f2fe);display:flex;align-items:center;justify-content:center;font-size:2rem;font-weight:800;color:white;flex-shrink:0;">
            ${currentUser.charAt(0).toUpperCase()}
          </div>
          <div style="flex:1;">
            <div style="font-size:1.25rem;font-weight:700;color:white;">${currentUser}</div>
            <div style="color:rgba(255,255,255,.45);font-size:.82rem;margin-top:3px;">👤 Registered Seller</div>
          </div>
          <div style="text-align:center;padding:14px 20px;background:rgba(255,159,67,.1);border:1px solid rgba(255,159,67,.3);border-radius:14px;flex-shrink:0;">
            <div style="color:#ff9f43;font-size:1.6rem;font-weight:900;letter-spacing:2px;">#${sellerId}</div>
            <div style="color:rgba(255,255,255,.5);font-size:.72rem;margin-top:4px;">Your Seller ID</div>
            <div style="color:rgba(255,255,255,.28);font-size:.65rem;margin-top:5px;">Share this so others can find your listings</div>
          </div>
        </div>

        <!-- Stat cards -->
        <div class="dashboard-card" style="text-align:center;">
          <h3 style="color:#4facfe;">Total Listed</h3>
          <p class="stat-num">${myItems.length}</p>
        </div>
        <div class="dashboard-card" style="text-align:center;">
          <h3 style="color:#96c93d;">✅ Approved</h3>
          <p class="stat-num" style="color:#96c93d;">${approved}</p>
        </div>
        <div class="dashboard-card" style="text-align:center;">
          <h3 style="color:#ff9f43;">⏳ Pending</h3>
          <p class="stat-num" style="color:#ff9f43;">${pending}</p>
        </div>
        <div class="dashboard-card" style="text-align:center;">
          <h3 style="color:#f39c12;">📦 To Keep</h3>
          <p class="stat-num" style="color:#f39c12;">${toKeep}</p>
        </div>

      </div>

      <!-- How to search tip -->
      <div style="max-width:680px;margin-top:18px;background:rgba(79,172,254,.07);border:1px solid rgba(79,172,254,.2);border-radius:12px;padding:14px 18px;">
        <div style="color:#4facfe;font-weight:700;font-size:.85rem;margin-bottom:5px;">🔍 How to find your listings in Global Market</div>
        <div style="color:rgba(255,255,255,.5);font-size:.8rem;line-height:1.7;">
          In the <strong style="color:white;">Global Market</strong>, use the 🧑‍💼 Seller search bar.<br>
          Type your name: <code style="background:rgba(255,255,255,.1);padding:1px 6px;border-radius:4px;">${currentUser}</code>&nbsp;&nbsp;
          or your ID: <code style="background:rgba(255,255,255,.1);padding:1px 6px;border-radius:4px;">#${sellerId}</code>&nbsp;&nbsp;
          or both: <code style="background:rgba(255,255,255,.1);padding:1px 6px;border-radius:4px;">${currentUser} #${sellerId}</code>
        </div>
      </div>
    `;
  }

  // View Details
  window.openMarketDetail = function (id) {
    const p = inventory.find((p) => p.id == id);
    if (!p) return;
    enrichProduct(p);
    document.getElementById("detail-title").textContent = p.name;
    document.getElementById("detail-name").textContent = p.name;
    document.getElementById("detail-category").textContent = p.category;
    document.getElementById("detail-seller").textContent = p.owner || "System";
    document.getElementById("detail-condition").innerHTML =
      `<span class="cond-badge ${COND_CLASS[p.condition] || "cond-good"}">${COND_EMOJI[p.condition] || ""} ${p.condition}</span>`;
    document.getElementById("detail-price").textContent =
      "$" + parseFloat(p.price).toFixed(2);
    document.getElementById("detail-stock").innerHTML = statusBadge(p.quantity);
    document.getElementById("detail-supplier").textContent =
      p.supplier || "N/A";
    if (document.getElementById("detail-description")) {
      document.getElementById("detail-description").textContent =
        p.description || "No description available.";
    }
    document.getElementById("detail-listed").textContent = new Date(
      p.listedDate,
    ).toLocaleDateString();
    document.getElementById("detail-rating").innerHTML = starsHtml(
      p.rating,
      p.totalSold || 0,
    );
    document.getElementById("detail-buy-btn").onclick = () => {
      document.getElementById("market-detail-modal").classList.add("hidden");
      openBuyModal(id);
    };
    document.getElementById("market-detail-modal").classList.remove("hidden");
  };

  // ── Sales History Modal ─────────────────────────────────────────
  window.openSalesHistoryModal = function () {
    const allLogs = JSON.parse(localStorage.getItem("activityLogs") || "[]");
    // Use "Bought from Market" entries — they have Seller info
    const saleLogs = allLogs
      .filter((l) => l.action.includes("Bought from Market"))
      .reverse();

    const tbody = document.getElementById("sales-history-tbody");
    const summaryEl = document.getElementById("sales-summary");
    if (!tbody || !summaryEl) return;

    let totalRevenue = 0;
    let totalQty = 0;

    tbody.innerHTML = "";

    if (saleLogs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:40px;opacity:.4;font-size:.9rem;">No sales recorded yet.</td></tr>`;
    } else {
      saleLogs.forEach((log) => {
        const qtyMatch = log.amountQty.match(/Qty:\s*(\d+)/i);
        const totalMatch = log.amountQty.match(/Total:\s*\$([0-9.]+)/i);
        const sellerMatch = log.amountQty.match(/Seller:\s*([^|]+)/i);

        const qty = qtyMatch ? parseInt(qtyMatch[1]) : 1;
        const total = totalMatch ? parseFloat(totalMatch[1]) : 0;
        const seller = sellerMatch ? sellerMatch[1].trim() : "System";
        const buyer = log.user || "Unknown";
        const date = new Date(log.date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        });

        totalRevenue += total;
        totalQty += qty;

        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td style="font-size:.78rem;opacity:.65;">${date}</td>
          <td><strong style="font-size:.88rem;">${log.itemName || "N/A"}</strong></td>
          <td style="color:#ff9f43;font-weight:600;">${seller}</td>
          <td style="color:#4facfe;">${buyer}</td>
          <td style="text-align:center;font-weight:600;">${qty}</td>
          <td style="color:#96c93d;font-weight:700;">$${total.toFixed(2)}</td>
        `;
        tbody.appendChild(tr);
      });
    }

    summaryEl.innerHTML = `
      <div style="background:rgba(150,201,61,.12);border:1px solid rgba(150,201,61,.3);border-radius:10px;padding:10px 18px;text-align:center;min-width:120px;">
        <div style="color:#96c93d;font-size:1.15rem;font-weight:800;">$${totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 2 })}</div>
        <div style="color:rgba(255,255,255,.45);font-size:.73rem;margin-top:2px;">Total Revenue</div>
      </div>
      <div style="background:rgba(79,172,254,.12);border:1px solid rgba(79,172,254,.3);border-radius:10px;padding:10px 18px;text-align:center;min-width:120px;">
        <div style="color:#4facfe;font-size:1.15rem;font-weight:800;">${saleLogs.length}</div>
        <div style="color:rgba(255,255,255,.45);font-size:.73rem;margin-top:2px;">Transactions</div>
      </div>
      <div style="background:rgba(255,159,67,.12);border:1px solid rgba(255,159,67,.3);border-radius:10px;padding:10px 18px;text-align:center;min-width:120px;">
        <div style="color:#ff9f43;font-size:1.15rem;font-weight:800;">${totalQty}</div>
        <div style="color:rgba(255,255,255,.45);font-size:.73rem;margin-top:2px;">Units Sold</div>
      </div>
    `;

    document.getElementById("sales-history-modal").classList.remove("hidden");
  };

  // Close sales history on backdrop
  document
    .getElementById("sales-history-modal")
    ?.addEventListener("click", function (e) {
      if (e.target === this) this.classList.add("hidden");
    });

  // Favorites
  window.toggleFav = function (id, btn) {
    if (favorites.includes(id)) {
      favorites = favorites.filter((f) => f !== id);
      btn.textContent = "🤍";
      btn.classList.remove("favorited");
    } else {
      favorites.push(id);
      btn.textContent = "❤️";
      btn.classList.add("favorited");
    }
    saveFavs();
  };

  // Cart
  window.addToCart = function (id) {
    const p = inventory.find((p) => p.id == id);
    if (!p) return;
    const existing = cart.find((c) => c.id == id);
    if (existing) {
      existing.qty = Math.min(existing.qty + 1, p.quantity);
    } else {
      cart.push({
        id: p.id,
        name: p.name,
        price: p.price,
        seller: p.owner || "System",
        category: p.category,
        qty: 1,
        maxQty: p.quantity,
      });
    }
    saveCart();
    // Mini flash feedback
    const btn = document.querySelector(
      `.mkt-btn-cart[onclick="addToCart(${id})"]`,
    );
    if (btn) {
      btn.textContent = "✅ Added";
      setTimeout(() => {
        btn.textContent = "＋ Cart";
      }, 1200);
    }
  };

  window.openCartModal = function () {
    renderCartModal();
    document.getElementById("cart-modal").classList.remove("hidden");
  };

  function renderCartModal() {
    const wrap = document.getElementById("cart-items-wrap");
    const totalEl = document.getElementById("cart-total");
    const emptyMsg = document.getElementById("cart-empty-msg");
    if (!wrap) return;

    if (cart.length === 0) {
      wrap.innerHTML = "";
      if (emptyMsg) {
        emptyMsg.style.display = "block";
        wrap.appendChild(emptyMsg);
      }
      if (totalEl) totalEl.textContent = "$0.00";
      return;
    }
    if (emptyMsg) emptyMsg.style.display = "none";

    wrap.innerHTML = cart
      .map(
        (c, i) => `
      <div class="cart-item-row">
        <div class="cart-item-info">
          <div class="cart-item-name">${c.name}</div>
          <div class="cart-item-sub">${c.category} • Seller: ${c.seller}</div>
        </div>
        <div class="cart-qty-ctrl">
          <button class="cart-qty-btn" onclick="cartQtyChange(${i}, -1)">−</button>
          <span style="min-width:24px;text-align:center;font-weight:700;">${c.qty}</span>
          <button class="cart-qty-btn" onclick="cartQtyChange(${i}, 1)">+</button>
        </div>
        <div class="cart-item-price">$${(c.price * c.qty).toFixed(2)}</div>
        <button onclick="removeFromCart(${i})" style="background:rgba(231,76,60,.2);border:1px solid rgba(231,76,60,.3);border-radius:7px;color:#e74c3c;padding:4px 9px;cursor:pointer;font-size:.85rem;">🗑</button>
      </div>`,
      )
      .join("");

    const total = cart.reduce((s, c) => s + c.price * c.qty, 0);
    if (totalEl) totalEl.textContent = "$" + total.toFixed(2);
  }

  window.cartQtyChange = function (i, delta) {
    cart[i].qty = Math.max(1, Math.min(cart[i].qty + delta, cart[i].maxQty));
    saveCart();
    renderCartModal();
  };

  window.removeFromCart = function (i) {
    cart.splice(i, 1);
    saveCart();
    renderCartModal();
  };

  window.checkoutCart = function () {
    if (cart.length === 0) return alert("Your cart is empty!");
    if (
      !confirm(
        `Checkout ${cart.reduce((s, c) => s + c.qty, 0)} item(s) for $${cart.reduce((s, c) => s + c.price * c.qty, 0).toFixed(2)}?`,
      )
    )
      return;

    const currentUser = localStorage.getItem("currentUser") || "Unknown";
    let success = true;

    cart.forEach((cartItem) => {
      const idx = inventory.findIndex((p) => p.id == cartItem.id);
      if (idx === -1 || inventory[idx].quantity < cartItem.qty) {
        success = false;
        return;
      }
      const total = (cartItem.qty * cartItem.price).toFixed(2);
      const receiptNo = "RCP-" + Date.now().toString().slice(-8);
      inventory[idx].quantity -= cartItem.qty;

      const myIdx = inventory.findIndex(
        (p) =>
          p.owner === currentUser &&
          p.category === cartItem.category &&
          p.price === cartItem.price,
      );
      if (myIdx !== -1) inventory[myIdx].quantity += cartItem.qty;
      else
        inventory.push({
          id: Date.now() + Math.random(),
          name: cartItem.name,
          category: cartItem.category,
          price: cartItem.price,
          quantity: cartItem.qty,
          supplier: inventory[idx]?.supplier || "N/A",
          owner: currentUser,
        });

      logActivity("🛒 Bought from Market", {
        name: cartItem.name,
        supplier: inventory[idx]?.supplier || "N/A",
        amountQty: `Qty: ${cartItem.qty} | Total: $${total} | Seller: ${cartItem.seller} | Ref: ${receiptNo}`,
      });
      logActivity("💰 Item Sold (Market)", {
        name: cartItem.name,
        supplier: inventory[idx]?.supplier || "N/A",
        amountQty: `Qty Sold: ${cartItem.qty} | Total: $${total} | Buyer: ${currentUser} | Ref: ${receiptNo}`,
      });
    });

    if (!success) {
      alert("Some items could not be checked out (insufficient stock).");
      return;
    }
    cart = [];
    saveCart();
    saveInventory();
    renderMarket();
    document.getElementById("cart-modal").classList.add("hidden");
    alert("✅ Checkout successful! Check your inventory.");
  };

  // Global Functions for inline onclick
  window.openStockModal = function (id) {
    const product = inventory.find((p) => p.id == id);
    if (!product) return;
    document.getElementById("stock-prod-id").value = id;
    document.getElementById("stock-prod-name").textContent = product.name;
    document.getElementById("stock-amount").value = "";
    stockModal.classList.remove("hidden");
  };

  window.openBuyModal = function (id) {
    const product = inventory.find((p) => p.id == id);
    if (!product) return;
    document.getElementById("buy-prod-id").value = id;
    document.getElementById("buy-prod-name").textContent = product.name;
    document.getElementById("buy-prod-seller").textContent =
      product.owner || "System";
    document.getElementById("buy-amount").max = product.quantity;
    document.getElementById("buy-amount").value = 1;
    buyModal.classList.remove("hidden");
  };

  window.editProduct = function (id) {
    const product = inventory.find((p) => p.id == id);
    if (!product) return;

    document.getElementById("prod-id").value = product.id;

    // Find main category based on product.category
    let mainCat = "";
    for (const [key, values] of Object.entries(subCategories)) {
      if (values.includes(product.category)) mainCat = key;
    }

    const mainCatSelect = document.getElementById("prod-main-category");
    const subCatSelect = document.getElementById("prod-category");

    mainCatSelect.value = mainCat || "";

    if (mainCat) {
      subCatSelect.innerHTML =
        '<option value="" disabled selected>Select Specific Part</option>';
      subCatSelect.disabled = false;
      subCategories[mainCat].forEach((item) => {
        subCatSelect.innerHTML += `<option value="${item}" style="background:#2c3e50;">${item}</option>`;
      });
      subCatSelect.value = product.category;
    }

    document.getElementById("prod-name").value = product.name || "";
    document.getElementById("prod-description").value =
      product.description || "";
    document.getElementById("prod-cost-price").value = product.costPrice || "";
    document.getElementById("prod-price").value = product.price;
    document.getElementById("prod-quantity").value = product.quantity;
    document.getElementById("prod-supplier").value = product.supplier;

    const purposeRadios = document.querySelectorAll(
      'input[name="prod-purpose"]',
    );
    purposeRadios.forEach((radio) => {
      if (radio.value === (product.purpose || "For Sale")) {
        radio.checked = true;
      }
    });

    document.getElementById("modal-title").textContent = "Edit Product";
    productModal.classList.remove("hidden");
  };

  window.deleteProduct = function (id) {
    if (confirm("Are you sure you want to delete this product?")) {
      const product = inventory.find((p) => p.id == id);
      inventory = inventory.filter((p) => p.id != id);
      saveInventory();
      if (product) {
        logActivity("Deleted Product", {
          name: product.name,
          supplier: product.supplier,
          amountQty: `Removed`,
        });
      }
    }
  };

  window.approveProduct = function (id) {
    const product = inventory.find((p) => p.id == id);
    if (!product) return;
    product.approved = !product.approved;
    saveInventory();
    logActivity(product.approved ? "Approved Product" : "Unapproved Product", {
      name: product.name,
      supplier: product.supplier,
      amountQty: `Market Status changed`,
    });
  };

  // Modal Event Listeners
  // ── Populate user catalog selector ─────────────────────────────
  function populateUserProductSelect(searchTerm = "") {
    const sel = document.getElementById("user-prod-select");
    if (!sel) return;

    // Read fresh from localStorage
    let freshInv = JSON.parse(localStorage.getItem("inventory")) || [];

    // If admin catalog is missing or wiped, silently restore from DEFAULT_PRODUCTS
    const hasAdminItems = freshInv.some(
      (p) => p.owner === "Admin Richard" && p.quantity > 0,
    );
    if (!hasAdminItems) {
      const adminDefaults = DEFAULT_PRODUCTS.map((p, i) => ({
        id: 1000 + i,
        name: p.name,
        description: p.description,
        category: p.category,
        costPrice: p.costPrice,
        price: p.price,
        quantity: p.quantity,
        supplier: p.supplier,
        owner: "Admin Richard",
        purpose: "For Sale",
        approved: true,
        condition: "New",
        listedDate: new Date(
          Date.now() - Math.random() * 15 * 86400000,
        ).toISOString(),
      }));
      // Preserve any existing user items
      const userItems = freshInv.filter((p) => p.owner !== "Admin Richard");
      freshInv = [...adminDefaults, ...userItems];
      inventory = freshInv;
      localStorage.setItem("inventory", JSON.stringify(inventory));
    }

    const lower = searchTerm.toLowerCase();
    const catalogItems = freshInv.filter(
      (p) => p.owner === "Admin Richard" && p.quantity > 0,
    );
    const filtered = lower
      ? catalogItems.filter(
          (p) =>
            p.name.toLowerCase().includes(lower) ||
            p.category.toLowerCase().includes(lower),
        )
      : catalogItems;

    sel.innerHTML =
      '<option value="" disabled selected>— Select a product —</option>';

    const byCategory = {};
    filtered.forEach((p) => {
      if (!byCategory[p.category]) byCategory[p.category] = [];
      byCategory[p.category].push(p);
    });

    Object.entries(byCategory).forEach(([cat, items]) => {
      const grp = document.createElement("optgroup");
      grp.label = cat;
      items.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = `${p.name}  —  $${parseFloat(p.price).toFixed(2)}`;
        opt.style.background = "#1e2840";
        grp.appendChild(opt);
      });
      sel.appendChild(grp);
    });
  }

  if (addProductBtn) {
    addProductBtn.addEventListener("click", () => {
      const isAdmin = localStorage.getItem("isAdminSession") === "true";

      if (isAdmin) {
        // Admin: open full product form
        document.getElementById("product-form").reset();
        document.getElementById("prod-id").value = "";
        const defaultPurpose = document.querySelector(
          'input[name="prod-purpose"][value="For Sale"]',
        );
        if (defaultPurpose) defaultPurpose.checked = true;
        const subCatSelect = document.getElementById("prod-category");
        if (subCatSelect) {
          subCatSelect.innerHTML =
            '<option value="" disabled selected>Select Specific Part</option>';
          subCatSelect.disabled = true;
        }
        document.getElementById("modal-title").textContent = "Add Product";
        productModal.classList.remove("hidden");
      } else {
        // Regular user: open catalog-picker modal
        const form = document.getElementById("user-product-form");
        if (form) form.reset();
        const preview = document.getElementById("user-prod-preview");
        const profitRow = document.getElementById("upv-profit-row");
        if (preview) preview.style.display = "none";
        if (profitRow) profitRow.style.display = "none";
        const qtyEl = document.getElementById("user-prod-qty");
        if (qtyEl) qtyEl.value = 1;
        populateUserProductSelect();
        document
          .getElementById("user-product-modal")
          .classList.remove("hidden");
      }
    });
  }

  // ── User product modal — catalog select change ──────────────────
  // ── Condition price multipliers & colors ───────────────────────
  const COND_MULT = { New: 1.2, "Like New": 1.1, Good: 0.9, Fair: 0.75 };
  const COND_COLOR = {
    New: "#96c93d",
    "Like New": "#4facfe",
    Good: "#f39c12",
    Fair: "#e74c3c",
  };
  const COND_LABEL = {
    New: "+20% markup",
    "Like New": "+10% markup",
    Good: "\u221210% discount",
    Fair: "\u221225% discount",
  };

  // Shared helper — updates price input, profit row, and card highlights
  function refreshPriceUI(sysPrice, cond) {
    const mult = COND_MULT[cond] || 1.2;
    const color = COND_COLOR[cond] || "#96c93d";
    const sellPrice = parseFloat((sysPrice * mult).toFixed(2));
    const diff = parseFloat((sellPrice - sysPrice).toFixed(2));
    const isPositive = diff >= 0;

    // Price input
    const priceInput = document.getElementById("user-prod-price");
    if (priceInput) priceInput.value = sellPrice.toFixed(2);

    // Preview top-right price badge
    const priceEl = document.getElementById("upv-price");
    if (priceEl) {
      priceEl.textContent = "$" + sellPrice.toFixed(2);
      priceEl.style.color = color;
    }

    // Profit breakdown row
    const sysEl = document.getElementById("upv-sys-price");
    const sellEl = document.getElementById("upv-sell-price");
    const profitEl = document.getElementById("upv-profit");
    const pctEl = document.getElementById("upv-markup-pct");
    const rowEl = document.getElementById("upv-profit-row");
    if (sysEl) sysEl.textContent = "$" + sysPrice.toFixed(2);
    if (sellEl) {
      sellEl.textContent = "$" + sellPrice.toFixed(2);
      sellEl.style.color = color;
    }
    if (profitEl) {
      profitEl.textContent =
        (isPositive ? "+$" : "-$") + Math.abs(diff).toFixed(2);
      profitEl.style.color = isPositive ? "#f39c12" : "#e74c3c";
    }
    if (pctEl) {
      pctEl.textContent = isPositive
        ? "(" + Math.round((mult - 1) * 100) + "% up)"
        : "(" + Math.round((1 - mult) * 100) + "% off)";
      pctEl.style.color = color;
    }
    if (rowEl) rowEl.style.display = "block";

    // Update card borders & pct labels
    document.querySelectorAll(".user-cond-card").forEach((card) => {
      const c = card.dataset.cond;
      const lbl = card.querySelector(".cond-pct-label");
      if (c === cond) {
        card.style.borderColor = COND_COLOR[c] || "#96c93d";
        if (lbl) lbl.style.color = COND_COLOR[c] || "#96c93d";
      } else {
        card.style.borderColor = "rgba(255,255,255,0.12)";
        if (lbl) lbl.style.color = "rgba(255,255,255,0.35)";
      }
    });
  }

  // Product catalog select — populate preview & run default condition (New)
  document
    .getElementById("user-prod-select")
    ?.addEventListener("change", function () {
      const freshInv = JSON.parse(localStorage.getItem("inventory")) || [];
      const product = freshInv.find((p) => p.id == this.value);
      if (!product) return;
      const sysPrice = parseFloat(product.price);

      // Store sys price for condition-change calculations
      const hiddenSys = document.getElementById("user-prod-sys-price");
      if (hiddenSys) hiddenSys.value = sysPrice;

      // Fill static preview fields
      const nameEl = document.getElementById("upv-name");
      const catEl = document.getElementById("upv-category");
      const descEl = document.getElementById("upv-desc");
      const suppEl = document.getElementById("upv-supplier");
      const preview = document.getElementById("user-prod-preview");
      if (nameEl) nameEl.textContent = product.name;
      if (catEl) catEl.textContent = "📁 " + product.category;
      if (descEl) descEl.textContent = product.description || "";
      if (suppEl)
        suppEl.textContent = product.supplier ? "📦 " + product.supplier : "";
      if (preview) preview.style.display = "block";

      // Apply currently-selected condition
      const cond =
        document.querySelector('input[name="user-prod-condition"]:checked')
          ?.value || "New";
      refreshPriceUI(sysPrice, cond);
    });

  // Condition radios — update price live when changed
  document
    .querySelectorAll('input[name="user-prod-condition"]')
    .forEach((radio) => {
      radio.addEventListener("change", function () {
        const hiddenSys = document.getElementById("user-prod-sys-price");
        const sysPrice = hiddenSys ? parseFloat(hiddenSys.value) : 0;
        if (sysPrice > 0) refreshPriceUI(sysPrice, this.value);
      });
    });

  // Close buttons
  document
    .getElementById("close-user-product-btn")
    ?.addEventListener("click", () => {
      document.getElementById("user-product-modal").classList.add("hidden");
    });
  document
    .getElementById("close-user-product-btn2")
    ?.addEventListener("click", () => {
      document.getElementById("user-product-modal").classList.add("hidden");
    });

  // Close on backdrop click
  document
    .getElementById("user-product-modal")
    ?.addEventListener("click", function (e) {
      if (e.target === this) this.classList.add("hidden");
    });

  // ── User product form submit ─────────────────────────────────────
  document
    .getElementById("user-product-form")
    ?.addEventListener("submit", (e) => {
      e.preventDefault();
      const selectedId = document.getElementById("user-prod-select")?.value;
      if (!selectedId) {
        alert("Please select a product from the catalog.");
        return;
      }
      // Always look up catalog item fresh from localStorage
      const lsInv = JSON.parse(localStorage.getItem("inventory")) || [];
      const catalogItem =
        lsInv.find((p) => p.id == selectedId) ||
        DEFAULT_PRODUCTS.find((_, i) => 1000 + i == selectedId);
      if (!catalogItem) {
        alert("Product not found. Please reopen the modal and try again.");
        return;
      }

      const condition =
        document.querySelector('input[name="user-prod-condition"]:checked')
          ?.value || "New";
      const purpose =
        document.querySelector('input[name="user-prod-purpose"]:checked')
          ?.value || "For Sale";

      const catalogSysPrice = parseFloat(catalogItem.price);
      const price = parseFloat(
        document.getElementById("user-prod-price").value,
      );
      const qty = parseInt(document.getElementById("user-prod-qty").value);
      const currentUser = localStorage.getItem("currentUser") || "Unknown";
      const profitPer = parseFloat((price - catalogSysPrice).toFixed(2));

      if (isNaN(price) || price <= 0) {
        alert("Please enter a valid selling price.");
        return;
      }
      if (isNaN(qty) || qty < 1) {
        alert("Please enter a valid quantity.");
        return;
      }

      const newProduct = {
        id: Date.now(),
        name: catalogItem.name,
        description: catalogItem.description || "",
        category: catalogItem.category,
        costPrice: catalogSysPrice,
        price: price,
        quantity: qty,
        supplier: catalogItem.supplier || "N/A",
        owner: currentUser,
        purpose: purpose,
        approved: false,
        condition: condition,
        listedDate: new Date().toISOString(),
      };

      // Save directly to localStorage so admin sees it immediately
      const savedInv = JSON.parse(localStorage.getItem("inventory")) || [];
      savedInv.push(newProduct);
      inventory = savedInv; // keep module-level in sync
      localStorage.setItem("inventory", JSON.stringify(inventory));

      const signedProfit =
        profitPer >= 0
          ? `+$${profitPer.toFixed(2)}`
          : `-$${Math.abs(profitPer).toFixed(2)}`;
      logActivity("Added New Product", {
        name: newProduct.name,
        supplier: newProduct.supplier,
        amountQty: `Condition: ${condition} | Sell: $${price.toFixed(2)} | Cost: $${catalogSysPrice.toFixed(2)} | Margin: ${signedProfit}/item | Qty: ${qty} | ${purpose}`,
      });

      renderInventory(); // refresh the table so badge is visible right away
      document.getElementById("user-product-modal").classList.add("hidden");
      alert(
        `✅ "${newProduct.name}" added! [${condition}]\nSelling at $${price.toFixed(2)} (System: $${catalogSysPrice.toFixed(2)}) — Margin: ${signedProfit}/item\nAwaiting admin approval to list on market.`,
      );
    });

  if (clearInventoryBtn) {
    clearInventoryBtn.addEventListener("click", () => {
      const isAdmin = localStorage.getItem("isAdminSession") === "true";
      const cu = localStorage.getItem("currentUser") || "Unknown";
      const msg = isAdmin
        ? "Remove ALL user requests? (Your product catalog is preserved.)"
        : "Remove all YOUR submitted products?";
      if (confirm(msg)) {
        if (isAdmin) {
          // Admin clear = remove only user-submitted requests, keep catalog
          inventory = inventory.filter((p) => p.owner === "Admin Richard");
        } else {
          // User clear = remove only their own items
          inventory = inventory.filter((p) => p.owner !== cu);
        }
        localStorage.setItem("inventory", JSON.stringify(inventory));
        renderInventory();
        logActivity("Cleared Requests", {
          name: isAdmin ? "All user requests" : `${cu}'s items`,
          supplier: "N/A",
          amountQty: "N/A",
        });
      }
    });
  }

  document.getElementById("close-modal-btn")?.addEventListener("click", () => {
    productModal.classList.add("hidden");
  });

  document.getElementById("close-stock-btn")?.addEventListener("click", () => {
    stockModal.classList.add("hidden");
  });

  document.getElementById("close-buy-btn")?.addEventListener("click", () => {
    buyModal.classList.add("hidden");
  });

  // Form Submits
  document.getElementById("product-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("prod-id").value;
    const selectedCategory = document.getElementById("prod-category").value;
    const selectedPurpose =
      document.querySelector('input[name="prod-purpose"]:checked')?.value ||
      "For Sale";
    const product = {
      id: id ? parseInt(id) : Date.now(),
      name:
        document.getElementById("prod-name").value.trim() || selectedCategory,
      description:
        document.getElementById("prod-description").value.trim() || "",
      category: selectedCategory,
      costPrice:
        parseFloat(document.getElementById("prod-cost-price").value) || 0,
      price: parseFloat(document.getElementById("prod-price").value),
      quantity: parseInt(document.getElementById("prod-quantity").value),
      supplier: document.getElementById("prod-supplier").value,
      owner: localStorage.getItem("currentUser") || "Unknown",
      purpose: selectedPurpose,
      approved: false,
    };

    if (id) {
      // Edit
      const index = inventory.findIndex((p) => p.id == id);
      if (index !== -1) {
        product.approved = inventory[index].approved; // Preserve approval status
        inventory[index] = product;
        logActivity("Edited Product", {
          name: product.name,
          supplier: product.supplier,
          amountQty: `$${product.price} / ${product.quantity} qty`,
        });
      }
    } else {
      // Add
      inventory.push(product);
      logActivity("Added New Product", {
        name: product.name,
        supplier: product.supplier,
        amountQty: `$${product.price} / ${product.quantity} qty`,
      });
    }

    productModal.classList.add("hidden");
    saveInventory();
  });

  document.getElementById("stock-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("stock-prod-id").value;
    const amount = parseInt(document.getElementById("stock-amount").value);
    const type = document.querySelector(
      'input[name="stock-type"]:checked',
    ).value;

    const index = inventory.findIndex((p) => p.id == id);
    if (index !== -1) {
      if (type === "in") {
        inventory[index].quantity += amount;
        logActivity("Stock IN", {
          name: inventory[index].name,
          supplier: inventory[index].supplier,
          amountQty: `+${amount} qty (Total Val: $${(amount * inventory[index].price).toFixed(2)})`,
        });
      } else if (type === "out") {
        if (inventory[index].quantity >= amount) {
          inventory[index].quantity -= amount;
          logActivity("Stock OUT (Used/Sold)", {
            name: inventory[index].name,
            supplier: inventory[index].supplier,
            amountQty: `-${amount} qty (Total Val: $${(amount * inventory[index].price).toFixed(2)})`,
          });
        } else {
          alert("Not enough stock to remove!");
          return;
        }
      }
      saveInventory();
      stockModal.classList.add("hidden");
    }
  });

  document.getElementById("buy-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("buy-prod-id").value;
    const amount = parseInt(document.getElementById("buy-amount").value);
    const currentUser = localStorage.getItem("currentUser") || "Unknown";

    const marketIndex = inventory.findIndex((p) => p.id == id);
    if (marketIndex !== -1) {
      const marketItem = inventory[marketIndex];

      if (amount > marketItem.quantity) {
        alert("Not enough stock available from seller!");
        return;
      }

      // Deduct from seller
      marketItem.quantity -= amount;

      // Find if current user already has this identical item (same category, price, supplier)
      const myIndex = inventory.findIndex(
        (p) =>
          p.owner === currentUser &&
          p.category === marketItem.category &&
          p.price === marketItem.price,
      );

      if (myIndex !== -1) {
        inventory[myIndex].quantity += amount;
      } else {
        inventory.push({
          id: Date.now(),
          name: marketItem.name,
          category: marketItem.category,
          price: marketItem.price,
          quantity: amount,
          supplier: marketItem.supplier,
          owner: currentUser,
        });
      }

      const total = (amount * marketItem.price).toFixed(2);
      const receiptNo = "RCP-" + Date.now().toString().slice(-8);
      const now = new Date();

      // Log buy transaction (buyer side)
      logActivity("🛒 Bought from Market", {
        name: marketItem.name,
        supplier: marketItem.supplier,
        amountQty: `Qty: ${amount} | Unit: $${parseFloat(marketItem.price).toFixed(2)} | Total: $${total} | Seller: ${marketItem.owner || "System"} | Ref: ${receiptNo}`,
      });

      // Log sale transaction (seller side) — separate entry
      logActivity("💰 Item Sold (Market)", {
        name: marketItem.name,
        supplier: marketItem.supplier,
        amountQty: `Qty Sold: ${amount} | Unit: $${parseFloat(marketItem.price).toFixed(2)} | Total: $${total} | Buyer: ${currentUser} | Ref: ${receiptNo}`,
      });

      saveInventory();
      renderMarket();
      buyModal.classList.add("hidden");

      // Show receipt
      showReceipt({
        receiptNo,
        date: now.toLocaleString(),
        buyer: currentUser,
        seller: marketItem.owner || "System",
        item: marketItem.name,
        category: marketItem.category,
        unitPrice: parseFloat(marketItem.price).toFixed(2),
        qty: amount,
        total,
      });
    }
  });

  // --- Receipt Functions ---
  window.showReceipt = function (data) {
    document.getElementById("rcpt-no").textContent = data.receiptNo;
    document.getElementById("rcpt-date").textContent = data.date;
    document.getElementById("rcpt-buyer").textContent = data.buyer;
    document.getElementById("rcpt-seller").textContent = data.seller;
    document.getElementById("rcpt-item").textContent = data.item;
    document.getElementById("rcpt-category").textContent = data.category;
    document.getElementById("rcpt-unit-price").textContent =
      "$" + data.unitPrice;
    document.getElementById("rcpt-qty").textContent = data.qty;
    document.getElementById("rcpt-total").textContent = "$" + data.total;
    document.getElementById("receipt-modal").classList.remove("hidden");
  };

  window.closeReceipt = function () {
    document.getElementById("receipt-modal").classList.add("hidden");
  };

  window.printReceipt = function () {
    const content = document.getElementById("receipt-content").innerHTML;
    const win = window.open("", "_blank", "width=420,height=600");
    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Purchase Receipt</title>
        <style>
          body { font-family: 'Courier New', monospace; background: #1a1a2e; color: white; padding: 30px; max-width: 380px; margin: 0 auto; }
          * { box-sizing: border-box; }
        </style>
      </head>
      <body>${content}</body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
      win.close();
    }, 400);
  };

  // Close receipt on background click
  document
    .getElementById("receipt-modal")
    ?.addEventListener("click", function (e) {
      if (e.target === this) closeReceipt();
    });

  document.getElementById("inventory-search")?.addEventListener("input", () => {
    renderInventory();
  });

  document
    .getElementById("inventory-filter")
    ?.addEventListener("change", () => {
      renderInventory();
    });

  // --- Admin Logs Rendering ---
  function renderAdminLogs() {
    const tbody = document.getElementById("admin-logs-tbody");
    if (!tbody) return;
    const logs = JSON.parse(localStorage.getItem("activityLogs")) || [];
    const search =
      document.getElementById("admin-search")?.value.toLowerCase() || "";

    tbody.innerHTML = "";
    [...logs].reverse().forEach((log) => {
      if (
        search &&
        !log.user.toLowerCase().includes(search) &&
        !log.itemName.toLowerCase().includes(search)
      )
        return;

      const tr = document.createElement("tr");

      // Color-code action badges
      let actionColor = "rgba(255,255,255,0.1)";
      let actionTextColor = "white";
      if (log.action.includes("Bought")) {
        actionColor = "rgba(0,176,155,0.25)";
        actionTextColor = "#00b09b";
      } else if (log.action.includes("Sold")) {
        actionColor = "rgba(150,201,61,0.25)";
        actionTextColor = "#96c93d";
      } else if (log.action.includes("Added")) {
        actionColor = "rgba(79,172,254,0.2)";
        actionTextColor = "#4facfe";
      } else if (
        log.action.includes("Deleted") ||
        log.action.includes("Cleared")
      ) {
        actionColor = "rgba(231,76,60,0.2)";
        actionTextColor = "#e74c3c";
      } else if (log.action.includes("Stock IN")) {
        actionColor = "rgba(46,204,113,0.2)";
        actionTextColor = "#2ecc71";
      } else if (log.action.includes("Stock OUT")) {
        actionColor = "rgba(243,156,18,0.2)";
        actionTextColor = "#f39c12";
      }

      tr.innerHTML = `
                <td style="font-size:0.85rem;">${new Date(log.date).toLocaleString()}</td>
                <td style="color: #ff9f43; font-weight: bold;">${log.user}</td>
                <td><span style="background: ${actionColor}; color: ${actionTextColor}; padding: 5px 10px; border-radius: 5px; font-weight:600; font-size:0.85rem; white-space:nowrap;">${log.action}</span></td>
                <td><strong>${log.itemName}</strong></td>
                <td style="opacity:0.8;">${log.supplier}</td>
                <td style="font-size:0.82rem; color:rgba(255,255,255,0.85);">${log.amountQty}</td>
            `;
      tbody.appendChild(tr);
    });
  }

  document
    .getElementById("admin-search")
    ?.addEventListener("input", renderAdminLogs);

  document.getElementById("clear-logs-btn")?.addEventListener("click", () => {
    if (confirm("Are you sure you want to clear ALL audit logs?")) {
      localStorage.removeItem("activityLogs");
      renderAdminLogs();
    }
  });

  // Initial render
  renderInventory();
  renderAdminLogs();

  // --- Purpose Modal (Items to Keep / For Sale) ---
  window.openPurposeModal = function (purpose) {
    const inventory = JSON.parse(localStorage.getItem("inventory")) || [];
    const currentUser = localStorage.getItem("currentUser") || "Unknown";
    const isAdmin = localStorage.getItem("isAdminSession") === "true";
    const tbody = document.getElementById("purpose-modal-tbody");
    const title = document.getElementById("purpose-modal-title");
    const modal = document.getElementById("purpose-modal");

    const isKeep = purpose === "To Keep";
    title.textContent = isKeep ? "🗂️ Items to Keep" : "🏷️ Items for Sale";
    title.style.color = isKeep ? "#f39c12" : "#96c93d";

    const filtered = inventory.filter((p) => {
      if (currentUser !== "Admin Richard" && p.owner !== currentUser)
        return false;
      return p.purpose === purpose;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; opacity:0.5; padding: 30px;">No items found.</td></tr>`;
    } else {
      tbody.innerHTML = filtered
        .map((p) => {
          let stockColor = "";
          let stockText = p.quantity;
          if (p.quantity === 0) {
            stockColor = "color:#e74c3c;";
            stockText = "0 (Out)";
          } else if (p.quantity < 10) {
            stockColor = "color:#f1c40f;";
          }

          // Show edit/delete only to the owner or admin
          const canEdit = isAdmin || p.owner === currentUser;
          const actions = canEdit
            ? `<button class="action-btn btn-edit"
                 onclick="editFromPurpose(${p.id}, '${purpose}')"
                 style="margin-right:4px;">Edit</button>
               <button class="action-btn btn-delete"
                 onclick="deleteFromPurpose(${p.id}, '${purpose}')">Del</button>`
            : `<span style="opacity:.35;font-size:.75rem;">—</span>`;

          return `<tr>
                    <td style="font-size:.8rem;color:rgba(255,255,255,0.5);">#${p.id}</td>
                    <td><span style="color:#4facfe;font-weight:600;font-size:.85rem;">${p.owner || "Unknown"}</span></td>
                    <td><strong>${p.name}</strong><br><small style="color:rgba(255,255,255,0.5)">${p.supplier}</small></td>
                    <td>${p.category}</td>
                    <td>$${parseFloat(p.price).toFixed(2)}</td>
                    <td style="${stockColor}">${stockText}</td>
                    <td>${actions}</td>
                </tr>`;
        })
        .join("");
    }

    modal.classList.remove("hidden");
  };

  // Open edit modal from purpose modal
  window.editFromPurpose = function (id, purpose) {
    closePurposeModal();
    editProduct(id);
  };

  // Delete from purpose modal then refresh it
  window.deleteFromPurpose = function (id, purpose) {
    if (!confirm("Delete this item?")) return;
    const inv = JSON.parse(localStorage.getItem("inventory")) || [];
    const updated = inv.filter((p) => p.id != id);
    inventory = updated;
    localStorage.setItem("inventory", JSON.stringify(inventory));
    renderInventory();
    openPurposeModal(purpose); // refresh the modal in place
  };

  window.closePurposeModal = function () {
    document.getElementById("purpose-modal").classList.add("hidden");
  };

  // Close purpose modal on background click
  document
    .getElementById("purpose-modal")
    ?.addEventListener("click", function (e) {
      if (e.target === this) closePurposeModal();
    });

  // =============================================
  //  SETTINGS PAGE LOGIC
  // =============================================

  const SETTINGS_KEY = "myapp_settings";

  const defaultSettings = {
    appName: "MyApp",
    language: "en",
    timezone: "Asia/Manila",
    dateFormat: "MM/DD/YYYY",
    theme: "dark",
    accentColor: "#4facfe",
    blur: 20,
    opacity: 10,
  };

  function loadSettings() {
    return Object.assign(
      {},
      defaultSettings,
      JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}"),
    );
  }

  window.saveSettings = function () {
    const s = {
      appName:
        document.getElementById("setting-app-name")?.value ||
        defaultSettings.appName,
      language: document.getElementById("lang-en")?.classList.contains("active")
        ? "en"
        : "fil",
      timezone:
        document.getElementById("setting-timezone")?.value ||
        defaultSettings.timezone,
      dateFormat:
        document.getElementById("setting-dateformat")?.value ||
        defaultSettings.dateFormat,
      theme: localStorage.getItem("_tempTheme") || defaultSettings.theme,
      accentColor:
        localStorage.getItem("_tempAccent") || defaultSettings.accentColor,
      blur: parseInt(document.getElementById("blur-slider")?.value ?? 20),
      opacity: parseInt(document.getElementById("opacity-slider")?.value ?? 10),
    };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  };

  window.showSettingsSaved = function () {
    const msg = document.getElementById("settings-saved-msg");
    if (!msg) return;
    msg.style.display = "block";
    setTimeout(() => {
      msg.style.display = "none";
    }, 2500);
  };

  window.resetSettings = function () {
    if (!confirm("Reset all settings to default?")) return;
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem("_tempTheme");
    localStorage.removeItem("_tempAccent");
    applySettingsToPage(defaultSettings);
    populateSettingsUI(defaultSettings);
    showSettingsSaved();
  };

  // --- App Name ---
  window.applyAppName = function () {
    const val = document.getElementById("setting-app-name")?.value.trim();
    if (val) {
      document.querySelector(".sidebar h2").textContent = val;
      document.title = val;
      saveSettings();
    }
  };

  // --- Language ---
  const translations = {
    en: {
      dashboard: "Dashboard",
      profile: "Profile",
      settings: "Settings",
      inventory: "🖥️ PC Parts",
      market: "Global Market",
      logout: "Logout",
      welcome: "Welcome",
      overview: "Here is your overview for today.",
    },
    fil: {
      dashboard: "Dashboard",
      profile: "Profil",
      settings: "Mga Setting",
      inventory: "🖥️ PC Parts",
      market: "Pandaigdigang Palengke",
      logout: "Mag-logout",
      welcome: "Maligayang pagdating",
      overview: "Narito ang iyong pangkalahatang-ideya ngayon.",
    },
  };

  window.setLanguage = function (lang) {
    document
      .getElementById("lang-en")
      ?.classList.toggle("active", lang === "en");
    document
      .getElementById("lang-fil")
      ?.classList.toggle("active", lang === "fil");
    localStorage.setItem(
      "_tempTheme",
      localStorage.getItem("_tempTheme") || defaultSettings.theme,
    );

    const t = translations[lang] || translations.en;
    const navBtns = document.querySelectorAll(".nav-btn");
    navBtns.forEach((btn) => {
      const view = btn.getAttribute("data-view");
      if (view === "dashboard-view") btn.textContent = t.dashboard;
      else if (view === "profile-view") btn.textContent = t.profile;
      else if (view === "settings-view") btn.textContent = t.settings;
      else if (view === "inventory-view") btn.textContent = t.inventory;
      else if (view === "market-view") btn.textContent = t.market;
    });
    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) logoutBtn.textContent = t.logout;

    const overviewP = document.querySelector("#dashboard-view header p");
    if (overviewP) overviewP.textContent = t.overview;

    saveSettings();
  };

  // --- Date/Time Preview ---
  window.previewDateTime = function () {
    const fmt = document.getElementById("setting-dateformat")?.value;
    const tz =
      document.getElementById("setting-timezone")?.value || "Asia/Manila";
    const now = new Date();
    let preview = "";
    try {
      if (fmt === "long") {
        preview =
          now.toLocaleDateString("en-US", {
            timeZone: tz,
            year: "numeric",
            month: "long",
            day: "numeric",
          }) +
          " " +
          now.toLocaleTimeString("en-US", {
            timeZone: tz,
            hour: "2-digit",
            minute: "2-digit",
          });
      } else if (fmt === "YYYY-MM-DD") {
        const d = new Date(now.toLocaleString("en-US", { timeZone: tz }));
        preview =
          `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` +
          " " +
          d.toLocaleTimeString("en-US", {
            hour12: false,
            hour: "2-digit",
            minute: "2-digit",
          });
      } else if (fmt === "DD/MM/YYYY") {
        const d = new Date(now.toLocaleString("en-US", { timeZone: tz }));
        preview =
          `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}` +
          " " +
          d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
      } else {
        const d = new Date(now.toLocaleString("en-US", { timeZone: tz }));
        preview =
          `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()}` +
          " " +
          d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
      }
    } catch (e) {
      preview = now.toLocaleString();
    }
    const el = document.getElementById("datetime-preview");
    if (el) el.textContent = "Preview: " + preview;
  };

  // --- Theme ---
  window.setTheme = function (theme) {
    localStorage.setItem("_tempTheme", theme);
    document
      .querySelectorAll(".theme-card")
      .forEach((c) => c.classList.remove("active-theme"));
    document.getElementById("theme-" + theme)?.classList.add("active-theme");
    document.body.classList.remove("theme-light", "theme-dark", "theme-custom");
    document.body.classList.add("theme-" + theme);
    const customRow = document.getElementById("custom-color-row");
    if (customRow)
      customRow.style.display = theme === "custom" ? "flex" : "none";
    saveSettings();
  };

  // --- Accent Color ---
  window.setAccent = function (color) {
    localStorage.setItem("_tempAccent", color);
    document.documentElement.style.setProperty("--accent", color);
    // Apply to primary-btn, links, sidebar title, stat labels
    document.querySelectorAll(".primary-btn").forEach((el) => {
      el.style.background = `linear-gradient(135deg, ${color}, ${color}cc)`;
    });
    document
      .querySelectorAll(".sidebar h2, .settings-section-title, th")
      .forEach((el) => {
        el.style.color = color;
      });
    document.querySelectorAll(".color-preset").forEach((el) => {
      el.classList.remove("selected");
      if (
        el.style.background === color ||
        (el.title && color.toLowerCase().includes(el.title.toLowerCase()))
      ) {
        el.classList.add("selected");
      }
    });
    // Update color picker
    const picker = document.getElementById("custom-color-picker");
    if (picker) picker.value = color;
    saveSettings();
  };

  // --- Blur ---
  window.applyBlur = function (val) {
    document.getElementById("blur-value").textContent = val + "px";
    document
      .querySelectorAll(".dashboard-container, .form-container, .modal-content")
      .forEach((el) => {
        el.style.backdropFilter = `blur(${val}px)`;
        el.style.webkitBackdropFilter = `blur(${val}px)`;
      });
    saveSettings();
  };

  // --- Opacity ---
  window.applyOpacity = function (val) {
    document.getElementById("opacity-value").textContent = val + "%";
    const alpha = (val / 100).toFixed(2);
    document
      .querySelectorAll(".dashboard-container, .form-container")
      .forEach((el) => {
        el.style.background = `rgba(255,255,255,${alpha})`;
      });
    saveSettings();
  };

  // --- Apply all settings to page ---
  function applySettingsToPage(s) {
    // App name
    if (s.appName) {
      const sidebarTitle = document.querySelector(".sidebar h2");
      if (sidebarTitle) sidebarTitle.textContent = s.appName;
      document.title = s.appName;
    }
    // Language
    setLanguage(s.language || "en");
    // Theme
    setTheme(s.theme || "dark");
    // Accent
    if (s.accentColor) setAccent(s.accentColor);
    // Blur
    applyBlur(s.blur ?? 20);
    // Opacity
    applyOpacity(s.opacity ?? 10);
  }

  function populateSettingsUI(s) {
    const appNameEl = document.getElementById("setting-app-name");
    if (appNameEl) appNameEl.value = s.appName || "";

    const tzEl = document.getElementById("setting-timezone");
    if (tzEl) tzEl.value = s.timezone || "Asia/Manila";

    const dfEl = document.getElementById("setting-dateformat");
    if (dfEl) {
      dfEl.value = s.dateFormat || "MM/DD/YYYY";
      previewDateTime();
    }

    const blurEl = document.getElementById("blur-slider");
    if (blurEl) {
      blurEl.value = s.blur ?? 20;
      document.getElementById("blur-value").textContent = (s.blur ?? 20) + "px";
    }

    const opEl = document.getElementById("opacity-slider");
    if (opEl) {
      opEl.value = s.opacity ?? 10;
      document.getElementById("opacity-value").textContent =
        (s.opacity ?? 10) + "%";
    }

    document
      .querySelectorAll(".theme-card")
      .forEach((c) => c.classList.remove("active-theme"));
    document
      .getElementById("theme-" + (s.theme || "dark"))
      ?.classList.add("active-theme");

    const customRow = document.getElementById("custom-color-row");
    if (customRow)
      customRow.style.display = s.theme === "custom" ? "flex" : "none";

    const picker = document.getElementById("custom-color-picker");
    if (picker && s.accentColor) picker.value = s.accentColor;
  }

  // --- Initialize settings on page load ---
  if (document.getElementById("settings-view")) {
    const s = loadSettings();
    applySettingsToPage(s);
    populateSettingsUI(s);
    previewDateTime();
    // Update preview when timezone changes
    document
      .getElementById("setting-timezone")
      ?.addEventListener("change", previewDateTime);
  }
});
