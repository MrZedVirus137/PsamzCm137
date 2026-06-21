// dealers.js — ZedDealers showroom logic controller

const preloadedDealerAssets = [
    { title: "Toyota Hilux 2022 Double Cab 4x4", price: 485000, condition: "Excellent", asset_type: "Vehicle", location: "Lusaka", year: 2022, mileage: 42000, seller: "CapitalMotors", placeholderEmoji: "🛻", description: "Full service history, leather interior, tow bar fitted." },
    { title: "3-Bedroom House — Kabulonga", price: 2800000, condition: "Excellent", asset_type: "Property", location: "Lusaka", year: 2019, mileage: null, seller: "ZedEstates", placeholderEmoji: "🏠", description: "Swimming pool, borehole, solar backup, gated community." },
    { title: "Mercedes-Benz C200 AMG Line 2020", price: 620000, condition: "Excellent", asset_type: "Vehicle", location: "Ndola", year: 2020, mileage: 58000, seller: "CopperbeltLux", placeholderEmoji: "🚗", description: "Panoramic roof, ambient lighting, dealer maintained." },
    { title: "Commercial Plot — Cairo Road CBD", price: 4500000, condition: "Good", asset_type: "Property", location: "Lusaka", year: null, mileage: null, seller: "PrimeLandZM", placeholderEmoji: "🏢", description: "500 sqm corner plot, ideal for retail or office block." },
    { title: "Caterpillar 320 Excavator", price: 1850000, condition: "Good", asset_type: "Machinery", location: "Kitwe", year: 2017, mileage: 8200, seller: "MiningEquipZM", placeholderEmoji: "🚜", description: "Low hours, recent hydraulic service, ready for site work." },
    { title: "Isuzu D-Max 2021 Single Cab", price: 310000, condition: "Good", asset_type: "Vehicle", location: "Livingstone", year: 2021, mileage: 67000, seller: "SouthernAuto", placeholderEmoji: "🚙", description: "Canopy fitted, fleet maintained, one owner." }
];

let allDealerItems = [];
let filteredDealerItems = [];
let cartItemsTotalCost = 0;

function getWishlist() {
    return JSON.parse(localStorage.getItem('zed_dealers_wishlist')) || [];
}

function saveWishlist(list) {
    localStorage.setItem('zed_dealers_wishlist', JSON.stringify(list));
}

function toggleWishlist(title, price) {
    const list = getWishlist();
    const idx = list.findIndex(w => w.title === title);
    if (idx >= 0) {
        list.splice(idx, 1);
        saveWishlist(list);
        return false;
    }
    list.push({ title, price });
    saveWishlist(list);
    return true;
}

function isInWishlist(title) {
    return getWishlist().some(w => w.title === title);
}

function handleDealerUpload() {
    const title = document.getElementById('postTitle').value.trim();
    const price = document.getElementById('postPrice').value;
    const condition = document.getElementById('postCondition').value;
    const assetType = document.getElementById('postAssetType').value;
    const location = document.getElementById('postLocation').value.trim();
    const year = document.getElementById('postYear').value;
    const mileage = document.getElementById('postMileage').value;
    const description = document.getElementById('postDescription').value.trim();
    const filePicker = document.getElementById('dealerImageFilePicker');
    const fileInput = filePicker ? filePicker.files : null;

    if (!title || !price) return alert("Please fill in title and price before listing.");

    if (fileInput && fileInput.length > 0) {
        const reader = new FileReader();
        reader.onloadend = async function () {
            await transmitDealerPayload(title, price, condition, assetType, location, year, mileage, description, reader.result);
        };
        reader.readAsDataURL(fileInput[0]);
    } else {
        transmitDealerPayload(title, price, condition, assetType, location, year, mileage, description, '');
    }
}

async function transmitDealerPayload(title, price, condition, assetType, location, year, mileage, description, image_data) {
    const response = await fetch('/api/dealers/list-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            title,
            price: parseFloat(price),
            condition,
            asset_type: assetType,
            location: location || 'Lusaka',
            year: year ? parseInt(year) : null,
            mileage: mileage ? parseInt(mileage) : null,
            seller: 'YourDealerAccount',
            image_data,
            description
        })
    });

    if (response.ok) {
        alert("Premium asset published to ZedDealers showroom!");
        document.getElementById('postTitle').value = '';
        document.getElementById('postPrice').value = '';
        document.getElementById('postYear').value = '';
        document.getElementById('postMileage').value = '';
        document.getElementById('postDescription').value = '';
        if (document.getElementById('dealerImageFilePicker')) {
            document.getElementById('dealerImageFilePicker').value = '';
        }
        loadDealerCatalog();
    } else {
        alert("Failed to save asset. Check server connection.");
    }
}

function getAssetEmoji(type) {
    const map = { Vehicle: '🚗', Property: '🏠', Machinery: '🚜' };
    return map[type] || '📦';
}

function formatMileage(mileage) {
    if (mileage == null || mileage === '') return '';
    return `${Number(mileage).toLocaleString()} km`;
}

function renderDealerItemBox(item, isSellerView) {
    const imgElement = item.image_data
        ? `<img src="${item.image_data}" class="dealer-preview-img" alt="">`
        : `<div class="dealer-preview-img">${item.placeholderEmoji || getAssetEmoji(item.asset_type)}</div>`;

    const metaParts = [
        item.asset_type,
        item.location,
        item.year ? `Year ${item.year}` : null,
        formatMileage(item.mileage) || null,
        `Condition: ${item.condition}`
    ].filter(Boolean);

    const wishlisted = isInWishlist(item.title);
    const wishBtn = isSellerView ? '' : `
        <button class="btn-wishlist ${wishlisted ? 'active' : ''}" title="Save to wishlist"
            data-title="${encodeURIComponent(item.title)}" data-price="${item.price}">${wishlisted ? '❤️' : '🤍'}</button>`;

    const detailBtn = isSellerView ? '' : `
        <button class="btn-detail" data-item='${encodeURIComponent(JSON.stringify(item))}'>Details</button>`;

    if (isSellerView) {
        const deleteBtn = item.product_id
            ? `<button class="btn-remove-listing" data-id="${item.product_id}">Remove</button>`
            : '';
        return `
            <div class="dealer-item-box seller-view">
                ${imgElement}
                <div class="dealer-details" style="flex-grow:1;">
                    <span class="asset-type-badge">${item.asset_type}</span>
                    <h4>${item.title}</h4>
                    <div class="price-tag">K${Number(item.price).toLocaleString()}.00</div>
                    <small>${metaParts.join(' | ')}</small>
                    <span class="status-badge">⚡ LIVE IN SHOWROOM</span>
                </div>
                ${deleteBtn}
            </div>`;
    }

    return `
        <div class="dealer-item-box" data-type="${item.asset_type}" data-price="${item.price}">
            ${imgElement}
            <div class="dealer-details" style="flex-grow:1;">
                <span class="asset-type-badge">${item.asset_type}</span>
                <h4>${item.title}</h4>
                <div class="price-tag">K${Number(item.price).toLocaleString()}.00 ZMW</div>
                <small>${metaParts.join(' | ')} | Dealer: @${item.seller || 'GuestDealer'}</small>
            </div>
            <div class="dealer-item-actions">
                ${wishBtn}
                ${detailBtn}
                <button class="btn-amazon btn-add-to-cart" style="width:auto; margin:0; padding:8px 14px; font-size:12px;"
                    data-title="${encodeURIComponent(item.title)}"
                    data-price="${item.price}"
                    data-source="ZedDealers">🛒 Add to Cart</button>
            </div>
        </div>`;
}

function bindDealerItemEvents(container) {
    container.querySelectorAll('.btn-add-to-cart').forEach(btn => {
        btn.addEventListener('click', () => {
            addItemToGlobalCart(
                decodeURIComponent(btn.dataset.title),
                parseFloat(btn.dataset.price),
                btn.dataset.source
            );
        });
    });

    container.querySelectorAll('.btn-wishlist').forEach(btn => {
        btn.addEventListener('click', () => {
            const title = decodeURIComponent(btn.dataset.title);
            const price = parseFloat(btn.dataset.price);
            const added = toggleWishlist(title, price);
            btn.textContent = added ? '❤️' : '🤍';
            btn.classList.toggle('active', added);
            renderWishlistPanel();
        });
    });

    container.querySelectorAll('.btn-detail').forEach(btn => {
        btn.addEventListener('click', () => {
            const item = JSON.parse(decodeURIComponent(btn.dataset.item));
            openItemDetailModal(item);
        });
    });

    container.querySelectorAll('.btn-remove-listing').forEach(btn => {
        btn.addEventListener('click', async () => {
            if (!confirm('Remove this listing from the showroom?')) return;
            await fetch(`/api/dealers/item/${btn.dataset.id}`, { method: 'DELETE' });
            loadDealerCatalog();
        });
    });
}

function openItemDetailModal(item) {
    const modal = document.getElementById('dealerDetailModal');
    const imgBox = document.getElementById('modalItemImage');
    const titleEl = document.getElementById('modalItemTitle');
    const priceEl = document.getElementById('modalItemPrice');
    const metaEl = document.getElementById('modalItemMeta');
    const descEl = document.getElementById('modalItemDescription');

    if (item.image_data) {
        imgBox.innerHTML = `<img src="${item.image_data}" alt="">`;
    } else {
        imgBox.innerHTML = `<div class="modal-img-placeholder">${item.placeholderEmoji || getAssetEmoji(item.asset_type)}</div>`;
    }

    titleEl.textContent = item.title;
    priceEl.textContent = `K${Number(item.price).toLocaleString()}.00 ZMW`;
    metaEl.innerHTML = [
        `<b>Type:</b> ${item.asset_type}`,
        `<b>Location:</b> ${item.location || 'N/A'}`,
        item.year ? `<b>Year:</b> ${item.year}` : '',
        item.mileage ? `<b>Mileage:</b> ${formatMileage(item.mileage)}` : '',
        `<b>Condition:</b> ${item.condition}`,
        `<b>Dealer:</b> @${item.seller || 'GuestDealer'}`
    ].filter(Boolean).join(' &nbsp;|&nbsp; ');

    descEl.textContent = item.description || 'No additional description provided.';

    document.getElementById('modalAddToCartBtn').onclick = () => {
        addItemToGlobalCart(item.title, item.price, 'ZedDealers');
        modal.style.display = 'none';
    };

    modal.style.display = 'flex';
}

function applyFiltersAndSort() {
    const search = (document.getElementById('dealerSearchInput')?.value || '').toLowerCase();
    const typeFilter = document.getElementById('filterAssetType')?.value || 'All';
    const maxPrice = parseFloat(document.getElementById('filterMaxPrice')?.value) || Infinity;
    const sortBy = document.getElementById('sortDealerItems')?.value || 'newest';

    filteredDealerItems = allDealerItems.filter(item => {
        const matchesSearch = !search || item.title.toLowerCase().includes(search) || (item.location || '').toLowerCase().includes(search);
        const matchesType = typeFilter === 'All' || item.asset_type === typeFilter;
        const matchesPrice = item.price <= maxPrice;
        return matchesSearch && matchesType && matchesPrice;
    });

    if (sortBy === 'price-asc') filteredDealerItems.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') filteredDealerItems.sort((a, b) => b.price - a.price);
    else if (sortBy === 'year-desc') filteredDealerItems.sort((a, b) => (b.year || 0) - (a.year || 0));

    renderShowroomFeed();
    updateShowroomStats();
}

function renderShowroomFeed() {
    const container = document.getElementById('dealerShowroomFeed');
    if (!container) return;

    container.innerHTML = '';

    if (filteredDealerItems.length === 0) {
        container.innerHTML = '<p class="empty-feed-msg">No assets match your filters. Try adjusting search or price range.</p>';
        return;
    }

    filteredDealerItems.forEach(item => {
        container.insertAdjacentHTML('beforeend', renderDealerItemBox(item, false));
    });

    bindDealerItemEvents(container);
}

function updateShowroomStats() {
    const countEl = document.getElementById('showroomItemCount');
    const valueEl = document.getElementById('showroomTotalValue');
    if (!countEl || !valueEl) return;

    const totalValue = allDealerItems.reduce((sum, i) => sum + i.price, 0);
    countEl.textContent = allDealerItems.length;
    valueEl.textContent = `K${totalValue.toLocaleString()}.00`;
}

async function loadDealerCatalog() {
    const sellerContainer = document.getElementById('dealerSellerFeed');
    allDealerItems = [...preloadedDealerAssets];
    let sellerCount = 0;

    if (sellerContainer) sellerContainer.innerHTML = '';

    try {
        const response = await fetch('/api/dealers/catalog');
        if (!response.ok) throw new Error('Catalog unavailable');
        const dbItems = await response.json();

        dbItems.forEach(item => {
            allDealerItems.unshift({ ...item, isUserPost: true });
            if (sellerContainer) {
                sellerContainer.insertAdjacentHTML('beforeend', renderDealerItemBox(item, true));
                sellerCount++;
            }
        });
    } catch (err) {
        console.log('Database link unavailable — showing preloaded assets only.');
    }

    if (sellerContainer) {
        if (sellerCount === 0) {
            sellerContainer.innerHTML = '<p class="empty-feed-msg">You haven\'t listed any premium assets yet.</p>';
        } else {
            bindDealerItemEvents(sellerContainer);
        }
    }

    applyFiltersAndSort();
    renderWishlistPanel();
    updateSidebarCartUI();
}

function renderWishlistPanel() {
    const box = document.getElementById('dealerWishlistItems');
    const countEl = document.getElementById('wishlistCount');
    if (!box) return;

    const list = getWishlist();
    if (countEl) countEl.textContent = list.length;

    if (list.length === 0) {
        box.innerHTML = '<p class="empty-feed-msg" style="padding:8px;">No saved assets yet. Tap 🤍 on any listing.</p>';
        return;
    }

    box.innerHTML = '';
    list.forEach(w => {
        box.insertAdjacentHTML('beforeend', `
            <div class="wishlist-row">
                <span>${w.title}</span>
                <div>
                    <b>K${Number(w.price).toLocaleString()}</b>
                    <button class="btn-wishlist-add" data-title="${encodeURIComponent(w.title)}" data-price="${w.price}">+ Cart</button>
                </div>
            </div>`);
    });

    box.querySelectorAll('.btn-wishlist-add').forEach(btn => {
        btn.addEventListener('click', () => {
            addItemToGlobalCart(decodeURIComponent(btn.dataset.title), parseFloat(btn.dataset.price), 'ZedDealers');
        });
    });
}

function calculateFinance() {
    const price = parseFloat(document.getElementById('financeAssetPrice')?.value);
    const deposit = parseFloat(document.getElementById('financeDeposit')?.value) || 0;
    const months = parseInt(document.getElementById('financeMonths')?.value) || 48;
    const rate = parseFloat(document.getElementById('financeRate')?.value) || 18;

    const resultEl = document.getElementById('financeResultLabel');
    if (!resultEl || !price || price <= deposit) {
        if (resultEl) resultEl.textContent = 'Enter valid price and deposit.';
        return;
    }

    const principal = price - deposit;
    const monthlyRate = (rate / 100) / 12;
    const payment = monthlyRate === 0
        ? principal / months
        : (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);

    resultEl.innerHTML = `Estimated monthly: <strong style="color:#10b981;">K${Math.round(payment).toLocaleString()}.00</strong> over ${months} months at ${rate}% APR`;
}

function addItemToGlobalCart(title, price, source) {
    const cart = JSON.parse(localStorage.getItem('zed_cart')) || [];
    cart.push({ title, price, source });
    localStorage.setItem('zed_cart', JSON.stringify(cart));
    updateSidebarCartUI();
    showToast(`"${title}" added to cart`);
}

function showToast(message) {
    let toast = document.getElementById('dealerToast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    setTimeout(() => toast.classList.remove('visible'), 2500);
}

function updateSidebarCartUI() {
    const cart = JSON.parse(localStorage.getItem('zed_cart')) || [];
    const box = document.getElementById('sidebarCartItems');
    const totalLabel = document.getElementById('sidebarCartTotal');
    const countEl = document.getElementById('sidebarCartCount');

    if (!box || !totalLabel) return;
    if (countEl) countEl.innerText = cart.length;

    if (cart.length === 0) {
        box.innerHTML = "<p style='text-align:center;padding:10px;font-size:12px;color:#777;'>Your cart is currently empty.</p>";
        totalLabel.innerText = "K0.00 ZMW";
        cartItemsTotalCost = 0;
        recalculateProvincialShippingFare();
        return;
    }

    box.innerHTML = '';
    cartItemsTotalCost = 0;
    cart.forEach((i, idx) => {
        cartItemsTotalCost += i.price;
        box.insertAdjacentHTML('beforeend', `
            <div class="cart-item-row">
                <span><b>${i.title}</b><br><small style="color:#888;">${i.source}</small></span>
                <span><b>K${Number(i.price).toLocaleString()}</b>
                <button class="btn-remove-cart-item" data-index="${idx}" title="Remove">✕</button></span>
            </div>`);
    });

    box.querySelectorAll('.btn-remove-cart-item').forEach(btn => {
        btn.addEventListener('click', () => {
            const c = JSON.parse(localStorage.getItem('zed_cart')) || [];
            c.splice(parseInt(btn.dataset.index), 1);
            localStorage.setItem('zed_cart', JSON.stringify(c));
            updateSidebarCartUI();
        });
    });

    totalLabel.innerText = `K${cartItemsTotalCost.toLocaleString()}.00 ZMW`;
    recalculateProvincialShippingFare();
}

function recalculateProvincialShippingFare() {
    const select = document.getElementById('shippingDestinationSelect');
    if (!select) return;
    const selectedOption = select.options[select.selectedIndex];

    const shippingFare = parseFloat(selectedOption.value);
    const deliveryHours = selectedOption.getAttribute('data-hours');

    const shipLabel = document.getElementById('shippingPriceValueLabel');
    const grandLabel = document.getElementById('grandTotalValueLabel');
    const modalHours = document.getElementById('modalDeliveryHoursCountdownLabel');

    if (shipLabel) shipLabel.innerText = `K${shippingFare.toFixed(2)}`;
    const grandTotal = cartItemsTotalCost > 0 ? (cartItemsTotalCost + shippingFare) : 0;
    if (grandLabel) grandLabel.innerText = `K${grandTotal.toLocaleString()}.00 ZMW`;
    if (modalHours) modalHours.innerText = deliveryHours;
}

async function executeMomoCheckout() {
    const cart = JSON.parse(localStorage.getItem('zed_cart')) || [];
    const selectedNetwork = document.getElementById('cartMomoNetwork').value;
    const phoneNumber = document.getElementById('momoPhoneNumberField').value.trim();

    if (cart.length === 0) return alert("Your shopping cart is empty!");
    if (!phoneNumber || phoneNumber.length < 9) return alert("Please enter a valid MoMo phone number!");

    const response = await fetch('/api/pay/bulk-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cartItems: cart, network: selectedNetwork, phone: phoneNumber })
    });

    if (response.ok) {
        document.getElementById('postPurchaseModalOverlay').style.display = 'flex';
        localStorage.removeItem('zed_cart');
        updateSidebarCartUI();
    } else {
        alert("Payment gateway communication failure.");
    }
}

function clearSidebarCart() {
    localStorage.removeItem('zed_cart');
    updateSidebarCartUI();
}

function initDealerPage() {
    loadDealerCatalog();

    ['dealerSearchInput', 'filterAssetType', 'filterMaxPrice', 'sortDealerItems'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', applyFiltersAndSort);
        if (el) el.addEventListener('change', applyFiltersAndSort);
    });

    const financeBtn = document.getElementById('runFinanceCalcBtn');
    if (financeBtn) financeBtn.addEventListener('click', calculateFinance);

    const detailModal = document.getElementById('dealerDetailModal');
    if (detailModal) {
        detailModal.addEventListener('click', (e) => {
            if (e.target === detailModal) detailModal.style.display = 'none';
        });
    }
}

document.addEventListener('DOMContentLoaded', initDealerPage);
