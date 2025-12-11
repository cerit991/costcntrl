// app.js

class CostCalculator {
    constructor() {
        this.products = [];
        this.currentMenu = [];
        this.savedMenus = [];
        this.searchTerm = '';
        this.sortOrder = 'newest';
        this.apiBaseUrl = '';
        this.init();
    }

    async init() {
        await this.loadData();
        this.renderProducts();
        this.updateProductSelect();
        this.renderMenuItems();
        this.renderSavedMenus();
        this.attachEventListeners();
    }

    async loadData() {
        try {
            const [productsResponse, menusResponse] = await Promise.all([
                fetch(`${this.apiBaseUrl}/api/products`),
                fetch(`${this.apiBaseUrl}/api/menus`)
            ]);

            if (!productsResponse.ok) {
                throw new Error('Products request failed.');
            }

            if (!menusResponse.ok) {
                throw new Error('Menus request failed.');
            }

            this.products = await productsResponse.json();
            this.savedMenus = await menusResponse.json();
        } catch (error) {
            console.error('Veri yükleme hatası:', error);
            alert('Sunucuya bağlanılamadı. Lütfen Node sunucusunu kontrol edin.');
            this.products = [];
            this.savedMenus = [];
        }
    }


    attachEventListeners() {
        document.getElementById('addProductBtn').addEventListener('click', () => this.addProduct());
        document.getElementById('addToMenuBtn').addEventListener('click', () => this.addToMenu());
        document.getElementById('saveMenuBtn').addEventListener('click', () => this.saveMenu());

        document.getElementById('searchMenu').addEventListener('input', (event) => {
            this.searchTerm = event.target.value.toLowerCase();
            this.renderSavedMenus();
        });

        document.getElementById('sortMenu').addEventListener('change', (event) => {
            this.sortOrder = event.target.value;
            this.renderSavedMenus();
        });

        document.getElementById('productName').addEventListener('keypress', (event) => {
            if (event.key === 'Enter') {
                this.addProduct();
            }
        });

        document.getElementById('productPrice').addEventListener('keypress', (event) => {
            if (event.key === 'Enter') {
                this.addProduct();
            }
        });

        document.getElementById('productQuantity').addEventListener('keypress', (event) => {
            if (event.key === 'Enter') {
                this.addToMenu();
            }
        });
    }

    async addProduct() {
        const name = document.getElementById('productName').value.trim();
        const price = parseFloat(document.getElementById('productPrice').value);
        const unit = document.getElementById('productUnit').value;

        if (!name || !price || price <= 0) {
            alert('Lütfen geçerli ürün bilgileri girin.');
            return;
        }

        try {
            const response = await fetch(`${this.apiBaseUrl}/api/products`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name, price, unit })
            });

            if (!response.ok) {
                const message = await response.text();
                throw new Error(message || 'Ürün kaydetme isteği başarısız oldu.');
            }

            const createdProduct = await response.json();
            this.products.push(createdProduct);
            this.renderProducts();
            this.updateProductSelect();

            document.getElementById('productName').value = '';
            document.getElementById('productPrice').value = '';
            document.getElementById('productUnit').value = 'adet';
        } catch (error) {
            console.error('Product add failed:', error);
            alert('Ürün kaydedilemedi. Lütfen sunucuyu kontrol edin.');
        }
    }

    async deleteProduct(id) {
        if (!confirm('Bu ürünü silmek istediğinizden emin misiniz?')) {
            return;
        }

        try {
            const response = await fetch(`${this.apiBaseUrl}/api/products/${id}`, {
                method: 'DELETE'
            });

            if (!response.ok && response.status !== 204) {
                const message = await response.text();
                throw new Error(message || 'Ürün silme isteği başarısız oldu.');
            }

            this.products = this.products.filter(product => product.id !== id);
            this.renderProducts();
            this.updateProductSelect();
        } catch (error) {
            console.error('Product delete failed:', error);
            alert('Ürün silinemedi. Lütfen sunucuyu kontrol edin.');
        }
    }

    renderProducts() {
        const container = document.getElementById('productList');
        
        if (this.products.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-4">Henüz ürün eklenmedi</p>';
            return;
        }

        container.innerHTML = this.products.map(product => `
            <div class="flex justify-between items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
                <div>
                    <span class="font-medium text-gray-800">${product.name}</span>
                    <span class="text-sm text-gray-600 ml-2">(${product.price.toFixed(2)} ₺/${product.unit})</span>
                </div>
                <button onclick="calculator.deleteProduct(${product.id})" 
                    class="text-red-600 hover:text-red-800 font-medium">
                    Sil
                </button>
            </div>
        `).join('');
    }

    updateProductSelect() {
        const select = document.getElementById('selectedProduct');
        select.innerHTML = '<option value="">Ürün Seçin</option>';
        
        this.products.forEach(product => {
            const option = document.createElement('option');
            option.value = product.id;
            option.textContent = `${product.name} (${product.price.toFixed(2)} ₺/${product.unit})`;
            select.appendChild(option);
        });
    }

    addToMenu() {
        const productId = parseInt(document.getElementById('selectedProduct').value, 10);
        const quantity = parseFloat(document.getElementById('productQuantity').value);

        if (!productId || !quantity || quantity <= 0) {
            alert('Lütfen ürün ve miktar seçin!');
            return;
        }

        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        const existingItem = this.currentMenu.find(item => item.productId === productId);
        
        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            this.currentMenu.push({
                productId: product.id,
                name: product.name,
                price: product.price,
                unit: product.unit,
                quantity: quantity
            });
        }

        this.renderMenuItems();
        document.getElementById('productQuantity').value = '';
    }

    removeFromMenu(productId) {
        this.currentMenu = this.currentMenu.filter(item => item.productId !== productId);
        this.renderMenuItems();
    }

    calculateCost(item) {
        let cost = 0;
        
        if (item.unit === 'kg' && item.quantity) {
            cost = (item.price / 1000) * item.quantity;
        } else if (item.unit === 'lt' && item.quantity) {
            cost = (item.price / 1000) * item.quantity;
        } else {
            cost = item.price * item.quantity;
        }
        
        return cost;
    }

    getTotalCost() {
        return this.currentMenu.reduce((total, item) => total + this.calculateCost(item), 0);
    }

    renderMenuItems() {
        const container = document.getElementById('menuItems');
        const totalCostElement = document.getElementById('totalCost');

        if (this.currentMenu.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-4">Menüye ürün eklenmedi</p>';
            totalCostElement.textContent = '0.00 ₺';
            return;
        }

        container.innerHTML = this.currentMenu.map(item => {
            const cost = this.calculateCost(item);
            const displayUnit = item.unit === 'kg' ? 'gr' : item.unit === 'lt' ? 'ml' : item.unit;
            
            return `
                <div class="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <div class="flex-1">
                        <span class="font-medium text-gray-800">${item.name}</span>
                        <div class="text-sm text-gray-600">
                            ${item.quantity} ${displayUnit} × ${item.price.toFixed(2)} ₺/${item.unit} = ${cost.toFixed(2)} ₺
                        </div>
                    </div>
                    <button onclick="calculator.removeFromMenu(${item.productId})" 
                        class="text-red-600 hover:text-red-800 ml-2">
                        ×
                    </button>
                </div>
            `;
        }).join('');

        totalCostElement.textContent = this.getTotalCost().toFixed(2) + ' ₺';
    }

    async saveMenu() {
        const menuName = document.getElementById('menuName').value.trim();

        if (!menuName) {
            alert('Lütfen menü adı girin.');
            return;
        }

        if (this.currentMenu.length === 0) {
            alert('Menüye en az bir ürün ekleyin.');
            return;
        }

        try {
            const response = await fetch(`${this.apiBaseUrl}/api/menus`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: menuName,
                    items: this.currentMenu.map(item => ({
                        productId: item.productId,
                        name: item.name,
                        price: item.price,
                        unit: item.unit,
                        quantity: item.quantity
                    }))
                })
            });

            if (!response.ok) {
                const message = await response.text();
                throw new Error(message || 'Menü kaydetme isteği başarısız oldu.');
            }

            const createdMenu = await response.json();
            this.savedMenus.push(createdMenu);

            document.getElementById('menuName').value = '';
            this.currentMenu = [];
            this.renderMenuItems();
            this.renderSavedMenus();

            alert('Menü başarıyla kaydedildi ve sunucuya yazıldı.');
        } catch (error) {
            console.error('Menu save failed:', error);
            alert('Menü kaydedilemedi. Lütfen sunucuyu kontrol edin.');
        }
    }

    async deleteMenu(id) {
        if (!confirm('Bu menüyü silmek istediğinizden emin misiniz?')) {
            return;
        }

        try {
            const response = await fetch(`${this.apiBaseUrl}/api/menus/${id}`, {
                method: 'DELETE'
            });

            if (!response.ok && response.status !== 204) {
                const message = await response.text();
                throw new Error(message || 'Menü silme isteği başarısız oldu.');
            }

            this.savedMenus = this.savedMenus.filter(menu => menu.id !== id);
            this.renderSavedMenus();
        } catch (error) {
            console.error('Menu delete failed:', error);
            alert('Menü silinemedi. Lütfen sunucuyu kontrol edin.');
        }
    }

    filterAndSortMenus() {
        let filteredMenus = [...this.savedMenus];

        if (this.searchTerm) {
            filteredMenus = filteredMenus.filter(menu => {
                const nameMatch = menu.name.toLowerCase().includes(this.searchTerm);
                const itemsMatch = menu.items.some(item => 
                    item.name.toLowerCase().includes(this.searchTerm)
                );
                const costMatch = menu.totalCost.toFixed(2).includes(this.searchTerm);
                
                return nameMatch || itemsMatch || costMatch;
            });
        }

        switch (this.sortOrder) {
            case 'newest':
                filteredMenus.sort((a, b) => b.timestamp - a.timestamp);
                break;
            case 'oldest':
                filteredMenus.sort((a, b) => a.timestamp - b.timestamp);
                break;
            case 'name-asc':
                filteredMenus.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
                break;
            case 'name-desc':
                filteredMenus.sort((a, b) => b.name.localeCompare(a.name, 'tr'));
                break;
            case 'cost-asc':
                filteredMenus.sort((a, b) => a.totalCost - b.totalCost);
                break;
            case 'cost-desc':
                filteredMenus.sort((a, b) => b.totalCost - a.totalCost);
                break;
        }

        return filteredMenus;
    }

    highlightText(text, search) {
        if (!search) return text;
        
        const regex = new RegExp(`(${search})`, 'gi');
        return text.replace(regex, '<mark class="bg-yellow-200">$1</mark>');
    }

    renderSavedMenus() {
        const container = document.getElementById('savedMenus');
        const searchInfo = document.getElementById('searchInfo');
        const searchResultText = document.getElementById('searchResultText');

        const filteredMenus = this.filterAndSortMenus();

        if (this.searchTerm) {
            searchInfo.classList.remove('hidden');
            searchResultText.textContent = `"${this.searchTerm}" için ${filteredMenus.length} sonuç bulundu`;
        } else {
            searchInfo.classList.add('hidden');
        }

        if (this.savedMenus.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-4 col-span-full">Henüz kaydedilmiş menü yok</p>';
            return;
        }

        if (filteredMenus.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-4 col-span-full">Aramanızla eşleşen menü bulunamadı</p>';
            return;
        }

        container.innerHTML = filteredMenus.map(menu => `
            <div class="bg-gray-50 rounded-lg p-4 hover:shadow-md transition border-2 border-transparent hover:border-purple-300">
                <div class="flex justify-between items-start mb-3">
                    <h3 class="font-semibold text-gray-800 text-lg">${this.highlightText(menu.name, this.searchTerm)}</h3>
                    <button onclick="calculator.deleteMenu(${menu.id})" 
                        class="text-red-600 hover:text-red-800">
                        ×
                    </button>
                </div>
                <div class="space-y-1 mb-3 max-h-32 overflow-y-auto">
                    ${menu.items.map(item => {
                        const displayUnit = item.unit === 'kg' ? 'gr' : item.unit === 'lt' ? 'ml' : item.unit;
                        return `<div class="text-sm text-gray-600">• ${this.highlightText(item.name, this.searchTerm)} (${item.quantity} ${displayUnit})</div>`;
                    }).join('')}
                </div>
                <div class="border-t pt-2 flex justify-between items-center">
                    <span class="text-xs text-gray-500">${menu.createdAt}</span>
                    <span class="font-bold text-green-600">${this.highlightText(menu.totalCost.toFixed(2), this.searchTerm)} ₺</span>
                </div>
            </div>
        `).join('');
    }
}

// Uygulamayı başlat
const calculator = new CostCalculator();