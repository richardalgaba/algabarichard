document.addEventListener('DOMContentLoaded', () => {
    
    // --- Login & Registration Logic ---

    // Login
    const loginForm = document.querySelector('#login-form form');
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const emailInput = document.getElementById('login-email').value;
            const passwordInput = document.getElementById('login-password').value;
            const errorMsg = document.getElementById('login-error');
            
            // Check users
            const users = JSON.parse(localStorage.getItem('users')) || {};
            
            if (users[emailInput] && users[emailInput].password === passwordInput) {
                // Success
                localStorage.setItem('currentUser', users[emailInput].name);
                localStorage.setItem('isAdminSession', 'false'); // Normal users are never admin here
                window.location.href = 'dashboard.html';
            } else {
                // Show error
                if (errorMsg) {
                    errorMsg.classList.remove('hidden');
                }
            }
        });
    }

    // Register User
    const registerForm = document.querySelector('#register-form form');
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('reg-email').value;
            const password = document.getElementById('reg-password').value;
            const confirmPassword = document.getElementById('reg-confirm-password').value;
            const successMsg = document.getElementById('reg-success');
            const errorMsg = document.getElementById('reg-error');
            
            if (successMsg) successMsg.classList.add('hidden');
            if (errorMsg) errorMsg.classList.add('hidden');

            if (password !== confirmPassword) {
                if (errorMsg) {
                    errorMsg.textContent = "Passwords do not match!";
                    errorMsg.classList.remove('hidden');
                }
                return;
            }

            // Save user
            const users = JSON.parse(localStorage.getItem('users')) || {};
            if (users[email]) {
                if (errorMsg) {
                    errorMsg.textContent = "Email already registered!";
                    errorMsg.classList.remove('hidden');
                }
                return;
            }

            const username = email.split('@')[0];
            const formattedName = username.charAt(0).toUpperCase() + username.slice(1);
            
            users[email] = {
                name: formattedName,
                password: password,
                isAdmin: false
            };
            localStorage.setItem('users', JSON.stringify(users));

            // Success
            if (successMsg) {
                successMsg.textContent = "Registration Successful! Please login.";
                successMsg.classList.remove('hidden');
            }
            registerForm.reset();
            
            setTimeout(() => {
                const loginSwitchBtn = document.querySelector('.switch-btn[data-target="login-form"]');
                if (loginSwitchBtn) loginSwitchBtn.click();
            }, 2500);
        });
    }

    // Admin Login
    const adminLoginForm = document.querySelector('#admin-login-form form');
    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const userInput = document.getElementById('admin-login-user').value;
            const passwordInput = document.getElementById('admin-login-password').value;
            const errorMsg = document.getElementById('admin-login-error');
            
            if (userInput === 'richard' && passwordInput === 'algaba') {
                localStorage.setItem('currentUser', 'Admin Richard');
                localStorage.setItem('isAdminSession', 'true');
                window.location.href = 'dashboard.html';
            } else {
                if (errorMsg) errorMsg.classList.remove('hidden');
            }
        });
    }

    // Form Switcher (Login/Register/Forgot)
    const switchBtns = document.querySelectorAll('.switch-btn');
    switchBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = btn.getAttribute('data-target');
            document.querySelectorAll('.form-container').forEach(form => form.classList.add('hidden'));
            document.getElementById(targetId).classList.remove('hidden');
        });
    });

    // --- Dashboard & Inventory Logic ---
    const welcomeMessage = document.getElementById('welcome-message');
    const isAdminSession = localStorage.getItem('isAdminSession') === 'true';

    if (welcomeMessage) {
        const currentUser = localStorage.getItem('currentUser');
        if (!currentUser) {
            window.location.href = 'login.html'; // Protect dashboard
        } else {
            welcomeMessage.textContent = `Welcome, ${currentUser}!`;
            if (isAdminSession) {
                document.getElementById('admin-nav-item')?.classList.remove('hidden');
                document.getElementById('market-nav-item')?.classList.add('hidden');
            }
        }
    }

    // Logout
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('currentUser');
            localStorage.removeItem('isAdminSession');
            window.location.href = 'login.html';
        });
    }

    // View Switcher (Dashboard/Profile/Inventory)
    const navLinks = document.querySelectorAll('.nav-btn');
    const viewSections = document.querySelectorAll('.view-section');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('data-view');
            navLinks.forEach(n => n.classList.remove('active'));
            link.classList.add('active');
            
            viewSections.forEach(section => {
                section.classList.remove('active');
                section.classList.add('hidden');
            });
            document.getElementById(targetId).classList.remove('hidden');
            document.getElementById(targetId).classList.add('active');
            
            // if inventory view is opened, render inventory
            if (targetId === 'inventory-view') {
                renderInventory();
            }
            if (targetId === 'market-view') {
                renderMarket();
            }
        });
    });

    // --- Audit Logging Function ---
    function logActivity(action, itemDetails) {
        let logs = JSON.parse(localStorage.getItem('activityLogs')) || [];
        logs.push({
            date: new Date().toISOString(),
            user: localStorage.getItem('currentUser') || 'Unknown',
            action: action,
            itemName: itemDetails.name || 'N/A',
            supplier: itemDetails.supplier || 'N/A',
            amountQty: itemDetails.amountQty || 'N/A'
        });
        localStorage.setItem('activityLogs', JSON.stringify(logs));
        renderAdminLogs();
    }

    // --- Inventory System Data & Functions ---
    let inventory = JSON.parse(localStorage.getItem('inventory')) || [];
    
    // Elements
    const inventoryTbody = document.getElementById('inventory-tbody');
    const productModal = document.getElementById('product-modal');
    const stockModal = document.getElementById('stock-modal');
    const addProductBtn = document.getElementById('add-product-btn');
    const clearInventoryBtn = document.getElementById('clear-inventory-btn');
    const buyModal = document.getElementById('buy-modal');
    const marketTbody = document.getElementById('market-tbody');
    
    // Category Dependent Dropdown Logic
    const mainCategorySelect = document.getElementById('prod-main-category');
    const subCategorySelect = document.getElementById('prod-category');

    const subCategories = {
        'Computer Component': ['CPU', 'Motherboard', 'RAM', 'GPU', 'SSD', 'HDD', 'PSU'],
        'Networking Component': ['Router', 'Switch', 'Modem', 'Access Point', 'Network Cable']
    };

    if (mainCategorySelect && subCategorySelect) {
        mainCategorySelect.addEventListener('change', function() {
            subCategorySelect.innerHTML = '<option value="" disabled selected>Select Specific Part</option>';
            subCategorySelect.disabled = false;
            if (subCategories[this.value]) {
                subCategories[this.value].forEach(item => {
                    subCategorySelect.innerHTML += `<option value="${item}" style="background:#2c3e50;">${item}</option>`;
                });
            }
        });
    }

    // Stats Elements
    const elTotalProducts = document.getElementById('inv-total-products');
    const elTotalValue = document.getElementById('inv-total-value');
    const elTotalKeep = document.getElementById('inv-total-keep');
    const elTotalSale = document.getElementById('inv-total-sale');
    const elOutStock = document.getElementById('inv-out-stock');

    function saveInventory() {
        localStorage.setItem('inventory', JSON.stringify(inventory));
        renderInventory();
    }

    function renderInventory() {
        if (!inventoryTbody) return; // Not on dashboard page
        
        const searchTerm = document.getElementById('inventory-search')?.value.toLowerCase() || '';
        const filterCategory = document.getElementById('inventory-filter')?.value || 'all';
        
        inventoryTbody.innerHTML = '';
        
        let totalValue = 0;
        let totalKeep = 0;
        let totalSale = 0;

        const currentUser = localStorage.getItem('currentUser') || 'Unknown';

        // Render Table Rows
        inventory.forEach((product) => {
            // Only show current user's items in "My Inventory"
            if (product.owner !== currentUser && currentUser !== 'Admin Richard') return;

            totalValue += (product.price * product.quantity);
            
            // Filter logic
            if (filterCategory !== 'all' && product.category !== filterCategory) {
                return;
            }
            if (searchTerm && !product.name.toLowerCase().includes(searchTerm) && !product.category.toLowerCase().includes(searchTerm)) {
                return;
            }

            const tr = document.createElement('tr');
            
            // Highlight low stock / out of stock
            let stockClass = '';
            let stockText = product.quantity;
            if (product.quantity === 0) {
                stockClass = 'text-danger';
                stockText = '0 (Out of Stock)';
            } else if (product.quantity < 10) {
                stockClass = 'text-warning';
            }

            let actionButtons = '';
            if (currentUser === 'Admin Richard') {
                if (product.purpose === 'To Keep') {
                    actionButtons = `
                        <span style="color: #f39c12; font-size: 0.9em; margin-right: 10px; font-weight: bold;">To Keep</span>
                        <button class="action-btn btn-delete" onclick="deleteProduct(${product.id})">Del</button>
                    `;
                } else {
                    actionButtons = `
                        <button class="action-btn" style="background: ${product.approved ? '#96c93d' : '#f39c12'}; color: white;" onclick="approveProduct(${product.id})">${product.approved ? 'Approved' : 'Approve'}</button>
                        <button class="action-btn btn-delete" onclick="deleteProduct(${product.id})">Del</button>
                    `;
                }
            } else {
                actionButtons = `
                    <button class="action-btn btn-edit" onclick="editProduct(${product.id})">Edit</button>
                    <button class="action-btn btn-delete" onclick="deleteProduct(${product.id})">Del</button>
                `;
            }

            tr.innerHTML = `
                <td>#${product.id}</td>
                <td><strong>${product.name}</strong><br><small style="color:rgba(255,255,255,0.5)">${product.supplier}</small></td>
                <td>${product.category}</td>
                <td>$${parseFloat(product.price).toFixed(2)}</td>
                <td class="${stockClass}">${stockText}</td>
                <td>
                    ${actionButtons}
                </td>
            `;
            inventoryTbody.innerHTML += tr.outerHTML;
            
            if (product.purpose === 'To Keep') {
                totalKeep++;
            } else {
                totalSale++;
            }
        });

        if(elTotalProducts) elTotalProducts.textContent = document.querySelectorAll('#inventory-tbody tr').length;
        if(elTotalKeep) elTotalKeep.textContent = totalKeep;
        if(elTotalSale) elTotalSale.textContent = totalSale;
        if(elTotalValue) elTotalValue.textContent = `$${totalValue.toLocaleString('en-US', {minimumFractionDigits: 2})}`;
    }

    // Render Market View
    window.renderMarket = function() {
        if (!marketTbody) return;
        const searchTerm = document.getElementById('market-search')?.value.toLowerCase() || '';
        const currentUser = localStorage.getItem('currentUser') || 'Unknown';
        
        marketTbody.innerHTML = '';
        
        inventory.forEach((product) => {
            // Don't show own items in market, and don't show items with 0 stock
            if (product.owner === currentUser) return;
            if (product.quantity <= 0) return;
            if (!product.approved) return;
            if (product.purpose === 'To Keep') return;

            if (searchTerm && !product.name.toLowerCase().includes(searchTerm) && !product.category.toLowerCase().includes(searchTerm)) {
                return;
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>#${product.id}</td>
                <td><strong>${product.name}</strong><br><small style="color:#ff9f43;">Seller: ${product.owner || 'System'}</small></td>
                <td>${product.category}</td>
                <td>$${parseFloat(product.price).toFixed(2)}</td>
                <td style="color:#00b09b;">${product.quantity} in stock</td>
                <td>
                    <button class="action-btn" style="background: linear-gradient(135deg, #00b09b, #96c93d); color: white;" onclick="openBuyModal(${product.id})">Buy</button>
                </td>
            `;
            marketTbody.appendChild(tr);
        });
    }

    document.getElementById('market-search')?.addEventListener('input', () => {
        renderMarket();
    });

    // Global Functions for inline onclick
    window.openStockModal = function(id) {
        const product = inventory.find(p => p.id == id);
        if(!product) return;
        document.getElementById('stock-prod-id').value = id;
        document.getElementById('stock-prod-name').textContent = product.name;
        document.getElementById('stock-amount').value = '';
        stockModal.classList.remove('hidden');
    };

    window.openBuyModal = function(id) {
        const product = inventory.find(p => p.id == id);
        if(!product) return;
        document.getElementById('buy-prod-id').value = id;
        document.getElementById('buy-prod-name').textContent = product.name;
        document.getElementById('buy-prod-seller').textContent = product.owner || 'System';
        document.getElementById('buy-amount').max = product.quantity;
        document.getElementById('buy-amount').value = 1;
        buyModal.classList.remove('hidden');
    };

    window.editProduct = function(id) {
        const product = inventory.find(p => p.id == id);
        if(!product) return;
        
        document.getElementById('prod-id').value = product.id;
        
        // Find main category based on product.category
        let mainCat = '';
        for (const [key, values] of Object.entries(subCategories)) {
            if (values.includes(product.category)) mainCat = key;
        }
        
        const mainCatSelect = document.getElementById('prod-main-category');
        const subCatSelect = document.getElementById('prod-category');
        
        mainCatSelect.value = mainCat || '';
        
        if (mainCat) {
            subCatSelect.innerHTML = '<option value="" disabled selected>Select Specific Part</option>';
            subCatSelect.disabled = false;
            subCategories[mainCat].forEach(item => {
                subCatSelect.innerHTML += `<option value="${item}" style="background:#2c3e50;">${item}</option>`;
            });
            subCatSelect.value = product.category;
        }
        
        document.getElementById('prod-price').value = product.price;
        document.getElementById('prod-quantity').value = product.quantity;
        document.getElementById('prod-supplier').value = product.supplier;
        
        const purposeRadios = document.querySelectorAll('input[name="prod-purpose"]');
        purposeRadios.forEach(radio => {
            if (radio.value === (product.purpose || 'For Sale')) {
                radio.checked = true;
            }
        });
        
        document.getElementById('modal-title').textContent = 'Edit Product';
        productModal.classList.remove('hidden');
    };

    window.deleteProduct = function(id) {
        if(confirm('Are you sure you want to delete this product?')) {
            const product = inventory.find(p => p.id == id);
            inventory = inventory.filter(p => p.id != id);
            saveInventory();
            if (product) {
                logActivity('Deleted Product', {name: product.name, supplier: product.supplier, amountQty: `Removed`});
            }
        }
    };

    window.approveProduct = function(id) {
        const product = inventory.find(p => p.id == id);
        if(!product) return;
        product.approved = !product.approved;
        saveInventory();
        logActivity(product.approved ? 'Approved Product' : 'Unapproved Product', {name: product.name, supplier: product.supplier, amountQty: `Market Status changed`});
    };

    // Modal Event Listeners
    if (addProductBtn) {
        addProductBtn.addEventListener('click', () => {
            document.getElementById('product-form').reset();
            document.getElementById('prod-id').value = '';
            
            const defaultPurpose = document.querySelector('input[name="prod-purpose"][value="For Sale"]');
            if(defaultPurpose) defaultPurpose.checked = true;
            
            const subCatSelect = document.getElementById('prod-category');
            if (subCatSelect) {
                subCatSelect.innerHTML = '<option value="" disabled selected>Select Specific Part</option>';
                subCatSelect.disabled = true;
            }
            
            document.getElementById('modal-title').textContent = 'Add Product';
            productModal.classList.remove('hidden');
        });
    }

    if (clearInventoryBtn) {
        clearInventoryBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to delete ALL inventory items? This cannot be undone.')) {
                inventory = [];
                saveInventory();
                logActivity('Cleared Entire Inventory', {name: 'ALL ITEMS', supplier: 'N/A', amountQty: 'N/A'});
            }
        });
    }

    document.getElementById('close-modal-btn')?.addEventListener('click', () => {
        productModal.classList.add('hidden');
    });

    document.getElementById('close-stock-btn')?.addEventListener('click', () => {
        stockModal.classList.add('hidden');
    });

    document.getElementById('close-buy-btn')?.addEventListener('click', () => {
        buyModal.classList.add('hidden');
    });

    // Form Submits
    document.getElementById('product-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('prod-id').value;
        const selectedCategory = document.getElementById('prod-category').value;
        const selectedPurpose = document.querySelector('input[name="prod-purpose"]:checked')?.value || 'For Sale';
        const product = {
            id: id ? parseInt(id) : Date.now(), // Generate simple ID
            name: selectedCategory, // Use category as name
            category: selectedCategory,
            price: parseFloat(document.getElementById('prod-price').value),
            quantity: parseInt(document.getElementById('prod-quantity').value),
            supplier: document.getElementById('prod-supplier').value,
            owner: localStorage.getItem('currentUser') || 'Unknown',
            purpose: selectedPurpose,
            approved: false
        };

        if (id) {
            // Edit
            const index = inventory.findIndex(p => p.id == id);
            if(index !== -1) {
                product.approved = inventory[index].approved; // Preserve approval status
                inventory[index] = product;
                logActivity('Edited Product', {name: product.name, supplier: product.supplier, amountQty: `$${product.price} / ${product.quantity} qty`});
            }
        } else {
            // Add
            inventory.push(product);
            logActivity('Added New Product', {name: product.name, supplier: product.supplier, amountQty: `$${product.price} / ${product.quantity} qty`});
        }
        
        productModal.classList.add('hidden');
        saveInventory();
    });

    document.getElementById('stock-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('stock-prod-id').value;
        const amount = parseInt(document.getElementById('stock-amount').value);
        const type = document.querySelector('input[name="stock-type"]:checked').value;
        
        const index = inventory.findIndex(p => p.id == id);
        if (index !== -1) {
            if (type === 'in') {
                inventory[index].quantity += amount;
                logActivity('Stock IN', {name: inventory[index].name, supplier: inventory[index].supplier, amountQty: `+${amount} qty (Total Val: $${(amount * inventory[index].price).toFixed(2)})`});
            } else if (type === 'out') {
                if(inventory[index].quantity >= amount) {
                    inventory[index].quantity -= amount;
                    logActivity('Stock OUT (Used/Sold)', {name: inventory[index].name, supplier: inventory[index].supplier, amountQty: `-${amount} qty (Total Val: $${(amount * inventory[index].price).toFixed(2)})`});
                } else {
                    alert('Not enough stock to remove!');
                    return;
                }
            }
            saveInventory();
            stockModal.classList.add('hidden');
        }
    });

    document.getElementById('buy-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('buy-prod-id').value;
        const amount = parseInt(document.getElementById('buy-amount').value);
        const currentUser = localStorage.getItem('currentUser') || 'Unknown';
        
        const marketIndex = inventory.findIndex(p => p.id == id);
        if (marketIndex !== -1) {
            const marketItem = inventory[marketIndex];
            
            if (amount > marketItem.quantity) {
                alert('Not enough stock available from seller!');
                return;
            }
            
            // Deduct from seller
            marketItem.quantity -= amount;
            
            // Find if current user already has this identical item (same category, price, supplier)
            const myIndex = inventory.findIndex(p => p.owner === currentUser && p.category === marketItem.category && p.price === marketItem.price);
            
            if (myIndex !== -1) {
                // Add to existing
                inventory[myIndex].quantity += amount;
            } else {
                // Create new item in my inventory
                inventory.push({
                    id: Date.now(),
                    name: marketItem.name,
                    category: marketItem.category,
                    price: marketItem.price,
                    quantity: amount,
                    supplier: marketItem.supplier,
                    owner: currentUser
                });
            }
            
            logActivity('Bought from Market', {
                name: marketItem.name, 
                supplier: marketItem.supplier, 
                amountQty: `Bought ${amount} from ${marketItem.owner || 'System'} (Total: $${(amount * marketItem.price).toFixed(2)})`
            });
            
            saveInventory();
            renderMarket();
            buyModal.classList.add('hidden');
            alert(`Successfully bought ${amount} ${marketItem.name} from ${marketItem.owner || 'System'}! Check your inventory.`);
        }
    });

    document.getElementById('inventory-search')?.addEventListener('input', () => {
        renderInventory();
    });

    document.getElementById('inventory-filter')?.addEventListener('change', () => {
        renderInventory();
    });


    // --- Admin Logs Rendering ---
    function renderAdminLogs() {
        const tbody = document.getElementById('admin-logs-tbody');
        if (!tbody) return;
        const logs = JSON.parse(localStorage.getItem('activityLogs')) || [];
        const search = document.getElementById('admin-search')?.value.toLowerCase() || '';
        
        tbody.innerHTML = '';
        [...logs].reverse().forEach(log => {
            if (search && !log.user.toLowerCase().includes(search) && !log.itemName.toLowerCase().includes(search)) return;
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${new Date(log.date).toLocaleString()}</td>
                <td style="color: #ff9f43; font-weight: bold;">${log.user}</td>
                <td><span style="background: rgba(255,255,255,0.1); padding: 5px 10px; border-radius: 5px;">${log.action}</span></td>
                <td>${log.itemName}</td>
                <td>${log.supplier}</td>
                <td>${log.amountQty}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    document.getElementById('admin-search')?.addEventListener('input', renderAdminLogs);
    
    document.getElementById('clear-logs-btn')?.addEventListener('click', () => {
        if(confirm('Are you sure you want to clear ALL audit logs?')) {
            localStorage.removeItem('activityLogs');
            renderAdminLogs();
        }
    });

    // Initial render
    renderInventory();
    renderAdminLogs();
});
