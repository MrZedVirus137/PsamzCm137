// masampo.js
// Standalone architectural logic controller script

const preloadedThriftItems = [
    { title: "Apple iPhone 12 Pro Max (128GB)", price: 8500, condition: "Second Hand - Minor Scratches", seller: "LusakaTech", placeholderEmoji: "📱" },
    { title: "Sony PlayStation 4 Slim (500GB)", price: 3400, condition: "Well Used - Working Fine", seller: "GamerZed", placeholderEmoji: "🎮" },
    { title: "HP EliteBook 840 G3 Laptop Core i5", price: 3200, condition: "Second Hand - Like New", seller: "SystemThrift", placeholderEmoji: "💻" },
    { title: "Oraimo FreePods 4 (Active ANC Earbuds)", price: 450, condition: "Second Hand - Like New", seller: "SmartGadgets", placeholderEmoji: "🎧" },
    { title: "Nike Air Force 1 Low Sneaker (Size 42)", price: 650, condition: "Second Hand - Minor Scratches", seller: "KalingalingaThrift", placeholderEmoji: "👟" }
];

function handleThriftUpload() {
    const title = document.getElementById('thriftTitle').value;
    const price = document.getElementById('thriftPrice').value;
    const condition = document.getElementById('thriftCondition').value;
    const filePicker = document.getElementById('thriftImageFilePicker');
    const fileInput = filePicker ? filePicker.files : null;

    if(!title || !price) return alert("Please complete item fields before uploading!");

    if(fileInput && fileInput.length > 0) {
        const reader = new FileReader();
        reader.onloadend = async function() {
            const base64ImageString = reader.result;
            await transmitProductPayload(title, price, condition, base64ImageString);
        }
        reader.readAsDataURL(fileInput[0]);
    } else {
        transmitProductPayload(title, price, condition, '');
    }
}

async function transmitProductPayload(title, price, condition, image_data) {
    const response = await fetch('/api/masapo/list-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, price: parseFloat(price), condition, image_data })
    });
    if(response.ok) {
        alert("Success! Item uploaded. Loaded onto Buyer Storefront and Seller Dashboard instantly.");
        document.getElementById('thriftTitle').value = '';
        document.getElementById('thriftPrice').value = '';
        if(document.getElementById('thriftImageFilePicker')) {
            document.getElementById('thriftImageFilePicker').value = '';
        }
        loadThriftCatalog(); // Dynamically force layout refresh loops
    }
}

function renderThriftItemBox(item, isSellerView) {
    const imgElement = item.image_data
        ? `<img src="${item.image_data}" class="product-preview-img" alt="">`
        : `<div class="product-preview-img">${item.placeholderEmoji || '📦'}</div>`;

    if (isSellerView) {
        return `
            <div class="thrift-item-box" style="border-left-color: #10b981; background: #fafafa;">
                ${imgElement}
                <div class="thrift-details" style="flex-grow:1;">
                    <h4 style="color:#0f172a;">${item.title}</h4>
                    <div class="price-tag" style="color:#16a34a;">💰 Market Value: K${Number(item.price).toLocaleString()}.00</div>
                    <span class="status-badge" style="background-color:#eff6ff; color:#1d4ed8;">⚡ LIVE ON STOREFRONT</span>
                    <small>Grade: ${item.condition} | Target: @YourAccount</small>
                </div>
            </div>
        `;
    }

    return `
        <div class="thrift-item-box">
            ${imgElement}
            <div class="thrift-details" style="flex-grow:1;">
                <h4>${item.title}</h4>
                <div class="price-tag">💵 Retail Price: K${Number(item.price).toLocaleString()}.00 ZMW</div>
                <span class="status-badge">${item.isUserPost ? '📦 Status: ACTIVE USER POST' : '📦 Status: IN STOCK'}</span>
                <small>Condition: ${item.condition} | Merchant: @${item.seller || 'GuestMerchant'}</small>
            </div>
            <button class="btn-amazon btn-add-to-cart" style="width:auto; margin:0; padding:8px 14px; font-size:12px;"
                data-title="${encodeURIComponent(item.title)}"
                data-price="${item.price}"
                data-source="ZedMasampo">🛒 Buy / Add</button>
        </div>
    `;
}

function bindAddToCartButtons(container) {
    container.querySelectorAll('.btn-add-to-cart').forEach(btn => {
        btn.addEventListener('click', () => {
            addItemToGlobalCart(
                decodeURIComponent(btn.dataset.title),
                parseFloat(btn.dataset.price),
                btn.dataset.source
            );
        });
    });
}

async function loadThriftCatalog() {
    const buyerContainer = document.getElementById('cleanMasampoCatalogFeed');
    const sellerContainer = document.getElementById('sellerDashboardLiveFeed');

    if (!buyerContainer || !sellerContainer) return;

    buyerContainer.innerHTML = '';
    sellerContainer.innerHTML = '';

    preloadedThriftItems.forEach(item => {
        buyerContainer.insertAdjacentHTML('beforeend', renderThriftItemBox(item, false));
    });

    let sellerItemCount = 0;

    try {
        const response = await fetch('/api/masapo/catalog');
        if (!response.ok) throw new Error('Catalog unavailable');
        const databaseItems = await response.json();

        databaseItems.forEach(item => {
            if (item.title === 'HP EliteBook Laptop (Used)') return;

            buyerContainer.insertAdjacentHTML('beforeend', renderThriftItemBox({ ...item, isUserPost: true }, false));
            sellerContainer.insertAdjacentHTML('beforeend', renderThriftItemBox(item, true));
            sellerItemCount++;
        });
    } catch (err) {
        console.log('Database link unavailable — showing preloaded items only.');
    }

    if (sellerItemCount === 0) {
        sellerContainer.innerHTML = '<p id="emptySellerMsg" style="color:#666; font-size:13px; text-align:center; padding:15px;">You haven\'t listed any items for sale yet.</p>';
    }

    bindAddToCartButtons(buyerContainer);
    updateSidebarCartUI();
}

let cartItemsTotalCost = 0;

function addItemToGlobalCart(title, price, source) {
    const cart = JSON.parse(localStorage.getItem('zed_cart')) || [];
    cart.push({ title, price, source });
    localStorage.setItem('zed_cart', JSON.stringify(cart));
    updateSidebarCartUI();
    alert(`"${title}" added to selling cart ledger!`);
}

function updateSidebarCartUI() {
    const cart = JSON.parse(localStorage.getItem('zed_cart')) || [];
    const box = document.getElementById('sidebarCartItems');
    const totalLabel = document.getElementById('sidebarCartTotal');
    
    if(!box || !totalLabel) return;
    document.getElementById('sidebarCartCount').innerText = cart.length;
    
    if(cart.length === 0) { 
        box.innerHTML = "<p style='text-align:center;padding:10px;font-size:12px;color:#777;'>Your cart is currently empty.</p>"; 
        totalLabel.innerText = "K0.00 ZMW";
        cartItemsTotalCost = 0;
        recalculateProvincialShippingFare();
        return; 
    }
    
    box.innerHTML = '';
    cartItemsTotalCost = 0;
    cart.forEach(i => {
        cartItemsTotalCost += i.price;
        box.insertAdjacentHTML('beforeend', `<div class="cart-item-row"><span><b>${i.title}</b></span><b>K${i.price}</b></div>`);
    });
    totalLabel.innerText = `K${cartItemsTotalCost.toLocaleString()}.00 ZMW`;
    recalculateProvincialShippingFare();
}

function recalculateProvincialShippingFare() {
    const select = document.getElementById('shippingDestinationSelect');
    if(!select) return;
    const selectedOption = select.options[select.selectedIndex];
    
    const shippingFare = parseFloat(selectedOption.value);
    const deliveryHours = selectedOption.getAttribute('data-hours');

    document.getElementById('shippingPriceValueLabel').innerText = `K${shippingFare.toFixed(2)}`;
    
    const grandTotal = cartItemsTotalCost > 0 ? (cartItemsTotalCost + shippingFare) : 0;
    document.getElementById('grandTotalValueLabel').innerText = `K${grandTotal.toLocaleString()}.00 ZMW`;
    
    document.getElementById('modalDeliveryHoursCountdownLabel').innerText = deliveryHours;
}

async function executeMomoCheckout() {
    const cart = JSON.parse(localStorage.getItem('zed_cart')) || [];
    const selectedNetwork = document.getElementById('cartMomoNetwork').value;
    const phoneNumber = document.getElementById('momoPhoneNumberField').value.trim();
    
    if (cart.length === 0) return alert("Your shopping cart is empty!");
    if (!phoneNumber || phoneNumber.length < 9) return alert("Please enter a phone number!");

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
        alert("Fulfillment communication channel failure.");
    }
}

function clearSidebarCart() { localStorage.removeItem('zed_cart'); updateSidebarCartUI(); }

loadThriftCatalog();