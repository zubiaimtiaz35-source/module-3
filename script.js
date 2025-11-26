// Warehouse Management System - Main JavaScript
class WarehouseManagementSystem {
    constructor() {
        this.currentSection = 'dashboard';
        this.products = JSON.parse(localStorage.getItem('products')) || this.getSampleProducts();
        this.categories = JSON.parse(localStorage.getItem('categories')) || this.getSampleCategories();
        this.transactions = JSON.parse(localStorage.getItem('transactions')) || this.getSampleTransactions();
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.showSection('dashboard');
        this.updateDashboard();
        this.loadProducts();
        this.loadCategories();
        this.loadTransactions();
    }

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const section = item.getAttribute('data-section');
                this.showSection(section);
            });
        });

        // Modal handling
        document.querySelectorAll('[data-modal]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modalId = btn.getAttribute('data-modal');
                this.openModal(modalId);
            });
        });

        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', () => {
                this.closeModals();
            });
        });

        // Form submissions
        document.getElementById('addProductForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.addProduct();
        });

        document.getElementById('addCategoryForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.addCategory();
        });

        document.getElementById('stockInForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.stockIn();
        });

        document.getElementById('stockOutForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.stockOut();
        });

        // Search functionality
        document.getElementById('productSearch')?.addEventListener('input', (e) => {
            this.searchProducts(e.target.value);
        });

        // Quick actions
        document.querySelectorAll('.quick-action').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = btn.getAttribute('data-action');
                this.handleQuickAction(action);
            });
        });
    }

    showSection(sectionName) {
        // Update navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

        // Update sections
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });
        document.getElementById(sectionName).classList.add('active');

        this.currentSection = sectionName;
    }

    // Product Management
    loadProducts() {
        const tbody = document.querySelector('#productsTable tbody');
        if (!tbody) return;

        tbody.innerHTML = '';
        this.products.forEach(product => {
            const row = this.createProductRow(product);
            tbody.appendChild(row);
        });
    }

    createProductRow(product) {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${product.id}</td>
            <td>
                <div class="product-info">
                    <strong>${product.name}</strong>
                    <small>${product.sku}</small>
                </div>
            </td>
            <td>${product.category}</td>
            <td>${product.quantity}</td>
            <td>$${product.price}</td>
            <td>
                <span class="status-badge status-${this.getStockStatus(product.quantity, product.lowStockThreshold)}">
                    ${this.getStockStatusText(product.quantity, product.lowStockThreshold)}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn-icon btn-edit" onclick="wms.editProduct('${product.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon btn-delete" onclick="wms.deleteProduct('${product.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                    <button class="btn-icon btn-primary" onclick="wms.quickStockIn('${product.id}')">
                        <i class="fas fa-arrow-down"></i>
                    </button>
                    <button class="btn-icon btn-warning" onclick="wms.quickStockOut('${product.id}')">
                        <i class="fas fa-arrow-up"></i>
                    </button>
                </div>
            </td>
        `;
        return row;
    }

    addProduct() {
        const form = document.getElementById('addProductForm');
        const formData = new FormData(form);
        
        const product = {
            id: 'PROD' + Date.now(),
            name: formData.get('productName'),
            sku: formData.get('sku'),
            category: formData.get('category'),
            quantity: parseInt(formData.get('quantity')),
            price: parseFloat(formData.get('price')),
            lowStockThreshold: parseInt(formData.get('lowStockThreshold')),
            description: formData.get('description'),
            createdAt: new Date().toISOString()
        };

        this.products.push(product);
        this.saveData();
        this.loadProducts();
        this.updateDashboard();
        this.closeModals();
        form.reset();

        this.showNotification('Product added successfully!', 'success');
    }

    editProduct(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        // Populate form
        document.getElementById('editProductName').value = product.name;
        document.getElementById('editSku').value = product.sku;
        document.getElementById('editCategory').value = product.category;
        document.getElementById('editQuantity').value = product.quantity;
        document.getElementById('editPrice').value = product.price;
        document.getElementById('editLowStockThreshold').value = product.lowStockThreshold;
        document.getElementById('editDescription').value = product.description;

        // Set up update handler
        document.getElementById('editProductForm').onsubmit = (e) => {
            e.preventDefault();
            this.updateProduct(productId);
        };

        this.openModal('editProductModal');
    }

    updateProduct(productId) {
        const form = document.getElementById('editProductForm');
        const formData = new FormData(form);
        
        const productIndex = this.products.findIndex(p => p.id === productId);
        if (productIndex === -1) return;

        this.products[productIndex] = {
            ...this.products[productIndex],
            name: formData.get('productName'),
            sku: formData.get('sku'),
            category: formData.get('category'),
            quantity: parseInt(formData.get('quantity')),
            price: parseFloat(formData.get('price')),
            lowStockThreshold: parseInt(formData.get('lowStockThreshold')),
            description: formData.get('description')
        };

        this.saveData();
        this.loadProducts();
        this.updateDashboard();
        this.closeModals();

        this.showNotification('Product updated successfully!', 'success');
    }

    deleteProduct(productId) {
        if (confirm('Are you sure you want to delete this product?')) {
            this.products = this.products.filter(p => p.id !== productId);
            this.saveData();
            this.loadProducts();
            this.updateDashboard();
            this.showNotification('Product deleted successfully!', 'success');
        }
    }

    // Category Management
    loadCategories() {
        const grid = document.getElementById('categoriesGrid');
        if (!grid) return;

        grid.innerHTML = '';
        this.categories.forEach(category => {
            const categoryProducts = this.products.filter(p => p.category === category.name);
            const totalValue = categoryProducts.reduce((sum, product) => sum + (product.quantity * product.price), 0);
            const lowStockCount = categoryProducts.filter(p => p.quantity <= p.lowStockThreshold && p.quantity > 0).length;
            const outOfStockCount = categoryProducts.filter(p => p.quantity === 0).length;

            const card = document.createElement('div');
            card.className = 'category-card';
            card.innerHTML = `
                <div class="category-header">
                    <span class="category-name">${category.name}</span>
                    <span class="status-badge status-active">${categoryProducts.length} items</span>
                </div>
                <p>${category.description}</p>
                <div class="category-stats">
                    <div class="category-stat">
                        <span class="stat-value">$${totalValue.toLocaleString()}</span>
                        <span class="stat-label">Total Value</span>
                    </div>
                    <div class="category-stat">
                        <span class="stat-value">${lowStockCount}</span>
                        <span class="stat-label">Low Stock</span>
                    </div>
                    <div class="category-stat">
                        <span class="stat-value">${outOfStockCount}</span>
                        <span class="stat-label">Out of Stock</span>
                    </div>
                    <div class="category-stat">
                        <span class="stat-value">${categoryProducts.length}</span>
                        <span class="stat-label">Total Items</span>
                    </div>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    addCategory() {
        const form = document.getElementById('addCategoryForm');
        const formData = new FormData(form);
        
        const category = {
            id: 'CAT' + Date.now(),
            name: formData.get('categoryName'),
            description: formData.get('description'),
            createdAt: new Date().toISOString()
        };

        this.categories.push(category);
        this.saveData();
        this.loadCategories();
        this.updateDashboard();
        this.closeModals();
        form.reset();

        this.showNotification('Category added successfully!', 'success');
    }

    // Stock Management
    stockIn() {
        const form = document.getElementById('stockInForm');
        const formData = new FormData(form);
        
        const productId = formData.get('product');
        const quantity = parseInt(formData.get('quantity'));
        const reason = formData.get('reason');

        const product = this.products.find(p => p.id === productId);
        if (product) {
            product.quantity += quantity;
            
            // Add transaction
            this.transactions.unshift({
                id: 'TXN' + Date.now(),
                productId: productId,
                productName: product.name,
                type: 'in',
                quantity: quantity,
                reason: reason,
                timestamp: new Date().toISOString()
            });

            this.saveData();
            this.loadProducts();
            this.loadTransactions();
            this.updateDashboard();
            this.closeModals();
            form.reset();

            this.showNotification(`Stock added successfully for ${product.name}!`, 'success');
        }
    }

    stockOut() {
        const form = document.getElementById('stockOutForm');
        const formData = new FormData(form);
        
        const productId = formData.get('product');
        const quantity = parseInt(formData.get('quantity'));
        const reason = formData.get('reason');

        const product = this.products.find(p => p.id === productId);
        if (product) {
            if (product.quantity < quantity) {
                this.showNotification('Insufficient stock!', 'error');
                return;
            }

            product.quantity -= quantity;
            
            // Add transaction
            this.transactions.unshift({
                id: 'TXN' + Date.now(),
                productId: productId,
                productName: product.name,
                type: 'out',
                quantity: quantity,
                reason: reason,
                timestamp: new Date().toISOString()
            });

            this.saveData();
            this.loadProducts();
            this.loadTransactions();
            this.updateDashboard();
            this.closeModals();
            form.reset();

            this.showNotification(`Stock removed successfully for ${product.name}!`, 'success');
        }
    }

    quickStockIn(productId) {
        const product = this.products.find(p => p.id === productId);
        if (product) {
            document.getElementById('quickStockProduct').value = productId;
            document.getElementById('quickStockProductName').textContent = product.name;
            this.openModal('quickStockInModal');
        }
    }

    quickStockOut(productId) {
        const product = this.products.find(p => p.id === productId);
        if (product) {
            document.getElementById('quickOutProduct').value = productId;
            document.getElementById('quickOutProductName').textContent = product.name;
            this.openModal('quickStockOutModal');
    }
    }

    // Transactions
    loadTransactions() {
        const container = document.getElementById('transactionList');
        if (!container) return;

        container.innerHTML = '';
        const recentTransactions = this.transactions.slice(0, 10);
        
        recentTransactions.forEach(transaction => {
            const item = document.createElement('div');
            item.className = `transaction-item ${transaction.type}`;
            item.innerHTML = `
                <div class="transaction-info">
                    <div class="transaction-item-name">${transaction.productName}</div>
                    <div class="transaction-details">${transaction.reason}</div>
                </div>
                <div class="transaction-meta">
                    <div class="transaction-quantity ${transaction.type === 'in' ? 'text-success' : 'text-warning'}">
                        ${transaction.type === 'in' ? '+' : '-'}${transaction.quantity}
                    </div>
                    <div class="transaction-date">${this.formatDate(transaction.timestamp)}</div>
                </div>
            `;
            container.appendChild(item);
        });
    }

    // Dashboard
    updateDashboard() {
        this.updateStats();
        this.updateCategoryDistribution();
        this.updateLowStockAlerts();
    }

    updateStats() {
        const totalProducts = this.products.length;
        const totalValue = this.products.reduce((sum, product) => sum + (product.quantity * product.price), 0);
        const lowStockItems = this.products.filter(p => p.quantity <= p.lowStockThreshold && p.quantity > 0).length;
        const outOfStockItems = this.products.filter(p => p.quantity === 0).length;

        document.getElementById('totalProducts').textContent = totalProducts.toLocaleString();
        document.getElementById('totalValue').textContent = '$' + totalValue.toLocaleString();
        document.getElementById('lowStockItems').textContent = lowStockItems.toLocaleString();
        document.getElementById('outOfStockItems').textContent = outOfStockItems.toLocaleString();
    }

    updateCategoryDistribution() {
        const container = document.getElementById('categoryDistribution');
        if (!container) return;

        container.innerHTML = '';
        
        const categoryStats = {};
        this.products.forEach(product => {
            if (!categoryStats[product.category]) {
                categoryStats[product.category] = { count: 0, value: 0 };
            }
            categoryStats[product.category].count++;
            categoryStats[product.category].value += product.quantity * product.price;
        });

        Object.entries(categoryStats).forEach(([category, stats]) => {
            const percentage = (stats.count / this.products.length) * 100;
            
            const item = document.createElement('div');
            item.className = 'distribution-item';
            item.innerHTML = `
                <span>${category}</span>
                <div class="distribution-bar">
                    <div class="distribution-fill" style="width: ${percentage}%"></div>
                </div>
                <span>${stats.count} (${percentage.toFixed(1)}%)</span>
            `;
            container.appendChild(item);
        });
    }

    updateLowStockAlerts() {
        const container = document.getElementById('lowStockAlerts');
        if (!container) return;

        container.innerHTML = '';
        const lowStockProducts = this.products.filter(p => p.quantity <= p.lowStockThreshold).slice(0, 5);

        lowStockProducts.forEach(product => {
            const item = document.createElement('div');
            item.className = 'distribution-item';
            item.innerHTML = `
                <span>${product.name}</span>
                <span class="status-badge status-${this.getStockStatus(product.quantity, product.lowStockThreshold)}">
                    ${product.quantity} left
                </span>
            `;
            container.appendChild(item);
        });
    }

    // Search and Filter
    searchProducts(query) {
        const filteredProducts = this.products.filter(product =>
            product.name.toLowerCase().includes(query.toLowerCase()) ||
            product.sku.toLowerCase().includes(query.toLowerCase()) ||
            product.category.toLowerCase().includes(query.toLowerCase())
        );

        const tbody = document.querySelector('#productsTable tbody');
        tbody.innerHTML = '';
        filteredProducts.forEach(product => {
            const row = this.createProductRow(product);
            tbody.appendChild(row);
        });
    }

    // Utility Methods
    getStockStatus(quantity, threshold) {
        if (quantity === 0) return 'out-of-stock';
        if (quantity <= threshold) return 'low-stock';
        return 'in-stock';
    }

    getStockStatusText(quantity, threshold) {
        if (quantity === 0) return 'Out of Stock';
        if (quantity <= threshold) return 'Low Stock';
        return 'In Stock';
    }

    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    openModal(modalId) {
        document.getElementById(modalId).classList.add('active');
    }

    closeModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('active');
        });
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <span class="notification-message">${message}</span>
                <button class="notification-close" onclick="this.parentElement.parentElement.remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;

        // Add styles if not already added
        if (!document.querySelector('#notification-styles')) {
            const styles = document.createElement('style');
            styles.id = 'notification-styles';
            styles.textContent = `
                .notification {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    background: white;
                    padding: 15px 20px;
                    border-radius: 5px;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                    border-left: 4px solid #3498db;
                    z-index: 10000;
                    max-width: 400px;
                    animation: slideInRight 0.3s ease;
                }
                .notification-success { border-left-color: #27ae60; }
                .notification-error { border-left-color: #e74c3c; }
                .notification-warning { border-left-color: #f39c12; }
                .notification-content {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 15px;
                }
                .notification-close {
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #666;
                }
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `;
            document.head.appendChild(styles);
        }

        document.body.appendChild(notification);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }

    saveData() {
        localStorage.setItem('products', JSON.stringify(this.products));
        localStorage.setItem('categories', JSON.stringify(this.categories));
        localStorage.setItem('transactions', JSON.stringify(this.transactions));
    }

    // Sample Data
    getSampleProducts() {
        return [
            {
                id: 'PROD001',
                name: 'Laptop Dell XPS 13',
                sku: 'DLXPS13-001',
                category: 'Electronics',
                quantity: 15,
                price: 1299.99,
                lowStockThreshold: 5,
                description: 'High-performance laptop for professionals'
            },
            {
                id: 'PROD002',
                name: 'Wireless Mouse',
                sku: 'WM-LG-002',
                category: 'Accessories',
                quantity: 2,
                price: 29.99,
                lowStockThreshold: 10,
                description: 'Ergonomic wireless mouse'
            },
            {
                id: 'PROD003',
                name: 'Mechanical Keyboard',
                sku: 'MK-RGB-003',
                category: 'Accessories',
                quantity: 25,
                price: 89.99,
                lowStockThreshold: 8,
                description: 'RGB mechanical gaming keyboard'
            }
        ];
    }

    getSampleCategories() {
        return [
            {
                id: 'CAT001',
                name: 'Electronics',
                description: 'Computers, laptops, and electronic devices'
            },
            {
                id: 'CAT002',
                name: 'Accessories',
                description: 'Computer accessories and peripherals'
            },
            {
                id: 'CAT003',
                name: 'Furniture',
                description: 'Office furniture and equipment'
            }
        ];
    }

    getSampleTransactions() {
        return [
            {
                id: 'TXN001',
                productId: 'PROD001',
                productName: 'Laptop Dell XPS 13',
                type: 'in',
                quantity: 10,
                reason: 'New stock arrival',
                timestamp: new Date('2024-01-15').toISOString()
            },
            {
                id: 'TXN002',
                productId: 'PROD002',
                productName: 'Wireless Mouse',
                type: 'out',
                quantity: 5,
                reason: 'Customer order #12345',
                timestamp: new Date('2024-01-16').toISOString()
            }
        ];
    }

    handleQuickAction(action) {
        switch(action) {
            case 'quick-stock-in':
                this.openModal('quickStockInModal');
                break;
            case 'quick-stock-out':
                this.openModal('quickStockOutModal');
                break;
            case 'add-product':
                this.openModal('addProductModal');
                break;
            case 'add-category':
                this.openModal('addCategoryModal');
                break;
        }
    }
}

// Initialize the application
const wms = new WarehouseManagementSystem();

// Close modal when clicking outside
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        wms.closeModals();
    }
});

// Handle quick action forms
document.getElementById('quickStockInForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const productId = formData.get('product');
    const quantity = parseInt(formData.get('quantity'));
    
    const product = wms.products.find(p => p.id === productId);
    if (product) {
        product.quantity += quantity;
        wms.transactions.unshift({
            id: 'TXN' + Date.now(),
            productId: productId,
            productName: product.name,
            type: 'in',
            quantity: quantity,
            reason: 'Quick stock in',
            timestamp: new Date().toISOString()
        });
        
        wms.saveData();
        wms.loadProducts();
        wms.loadTransactions();
        wms.updateDashboard();
        wms.closeModals();
        wms.showNotification(`Added ${quantity} units to ${product.name}`, 'success');
    }
});

document.getElementById('quickStockOutForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const productId = formData.get('product');
    const quantity = parseInt(formData.get('quantity'));
    
    const product = wms.products.find(p => p.id === productId);
    if (product) {
        if (product.quantity < quantity) {
            wms.showNotification('Insufficient stock!', 'error');
            return;
        }
        
        product.quantity -= quantity;
        wms.transactions.unshift({
            id: 'TXN' + Date.now(),
            productId: productId,
            productName: product.name,
            type: 'out',
            quantity: quantity,
            reason: 'Quick stock out',
            timestamp: new Date().toISOString()
        });
        
        wms.saveData();
        wms.loadProducts();
        wms.loadTransactions();
        wms.updateDashboard();
        wms.closeModals();
        wms.showNotification(`Removed ${quantity} units from ${product.name}`, 'success');
    }
});

// Populate product dropdowns
function populateProductDropdowns() {
    const dropdowns = document.querySelectorAll('select[name="product"]');
    dropdowns.forEach(dropdown => {
        dropdown.innerHTML = '<option value="">Select Product</option>';
        wms.products.forEach(product => {
            const option = document.createElement('option');
            option.value = product.id;
            option.textContent = `${product.name} (${product.sku}) - Stock: ${product.quantity}`;
            dropdown.appendChild(option);
        });
    });
}

// Refresh dropdowns when products change
const originalSaveData = wms.saveData.bind(wms);
wms.saveData = function() {
    originalSaveData();
    populateProductDropdowns();
};

// Initial dropdown population
document.addEventListener('DOMContentLoaded', () => {
    populateProductDropdowns();
});