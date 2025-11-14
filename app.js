/* FIXED VERSION - Luxury Haven App.js
   This version includes better error handling and diagnostics
   
   SETUP INSTRUCTIONS:
   1. Update MEDUSA_BASE below to your backend URL
   2. Update PUBLIC_KEY (or leave empty)
   3. Make sure CORS is configured in medusa-config.js
*/

// ============ CONFIGURATION ============
// const MEDUSA_BASE = "http://localhost:9000";  // ← CHANGE THIS TO YOUR BACKEND URL
const MEDUSA_BASE = "https://medusa-backend-luxury-haven.onrender.com";  // ← CHANGE THIS TO YOUR BACKEND URL
const STORE_BASE = `${MEDUSA_BASE}/store`;

// ← IMPORTANT: Add your publishable API key here!
// Get it from: http://localhost:9000/app → Settings → Publishable API Keys
const PUBLIC_KEY = "pk_b1e55c90533b3f9a7e6f20c58d62144e554fada36e7275a884de909b555c9795";  // ← PASTE YOUR KEY HERE

// If you get "Publishable API key required" error:
// 1. Go to http://localhost:9000/app
// 2. Login to admin
// 3. Settings → Publishable API Keys
// 4. Create new key or copy existing
// 5. Paste above and save this file

// ============ API HELPER WITH ERROR LOGGING ============
async function apiFetch(path, opts = {}) {
  try {
    const headers = {
      "Accept": "application/json",
      "Content-Type": "application/json"
    };
    
    // Only add key if it exists
    if (PUBLIC_KEY && PUBLIC_KEY.trim() !== "") {
      headers["x-publishable-api-key"] = PUBLIC_KEY;
    }
    
    const url = `${STORE_BASE}${path}`;
    console.log('🔍 Fetching:', url);
    
    const res = await fetch(url, { 
      ...opts, 
      headers: { ...headers, ...(opts.headers || {}) } 
    });
    
    console.log('📡 Response status:', res.status);
    
    if (!res.ok) {
      const text = await res.text();
      console.error('❌ API Error:', text);
      throw new Error(`API ${path} failed: ${res.status} - ${text}`);
    }
    
    const data = await res.json();
    console.log('✅ Data received:', data);
    return data;
    
  } catch (error) {
    console.error('❌ Fetch Error:', error);
    throw error;
  }
}

// ============ INITIALIZATION ============
document.addEventListener("DOMContentLoaded", () => {
  console.log('🚀 App Starting...');
  console.log('📍 Medusa Base:', MEDUSA_BASE);
  console.log('🔑 API Key:', PUBLIC_KEY ? 'Set ✅' : 'Not set (optional)');
  
  initYear();
  initTheme();
  initMobileMenu();
  updateCartCount();
  routeInit();
});

// ============ YEAR ============
function initYear() {
  const year = new Date().getFullYear();
  document.querySelectorAll("#year, #year2, #year3").forEach(el => {
    if (el) el.textContent = year;
  });
}

// ============ THEME ============
function initTheme() {
  const themeKey = "lux_theme";
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const stored = localStorage.getItem(themeKey);
  const useDark = stored ? stored === "dark" : prefersDark;
  
  setTheme(useDark ? "dark" : "light");

  const themeToggle = document.getElementById("theme-toggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      const next = current === "dark" ? "light" : "dark";
      setTheme(next);
      localStorage.setItem(themeKey, next);
    });
  }
}

function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
}



// ============ MOBILE MENU ============
function initMobileMenu() {
  const menuBtn = document.getElementById("mobile-menu-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", () => {
      mobileMenu.classList.toggle("active");
    });
  }
}

// ============ ANNOUNCEMENT BAR ============
function closeAnnouncement() {
  const bar = document.getElementById("announcement-bar");
  if (bar) {
    bar.style.display = "none";
    localStorage.setItem("lux_announcement_closed", "true");
  }
}

// Check if announcement was closed
if (localStorage.getItem("lux_announcement_closed") === "true") {
  const bar = document.getElementById("announcement-bar");
  if (bar) bar.style.display = "none";
}

// ============ CART MANAGEMENT ============
const CART_KEY = "lux_cart_id";

async function ensureCart() {
  let id = localStorage.getItem(CART_KEY);
  if (id) {
    console.log('🛒 Using existing cart:', id);
    return id;
  }
  
  console.log('🛒 Creating new cart...');
  const resp = await apiFetch("/carts", { 
    method: "POST", 
    body: JSON.stringify({}) 
  });
  
  const cartId = resp.cart.id;
  localStorage.setItem(CART_KEY, cartId);
  console.log('🛒 Cart created:', cartId);
  return cartId;
}

async function addToCart(productId, variantId, quantity = 1) {
  try {
    console.log('➕ Adding to cart:', { productId, variantId, quantity });
    const cartId = await ensureCart();
    
    const body = {
      variant_id: variantId,
      quantity: quantity
    };
    
    const res = await apiFetch(`/carts/${cartId}/line-items`, {
      method: "POST",
      body: JSON.stringify(body)
    });
    
    await updateCartCount();
    console.log('✅ Added to cart successfully');
    return res;
  } catch (error) {
    console.error('❌ Add to cart error:', error);
    throw error;
  }
}

async function getCart() {
  const id = localStorage.getItem(CART_KEY);
  if (!id) return null;
  
  try {
    const res = await apiFetch(`/carts/${id}`);
    return res;
  } catch (e) {
    console.error('❌ Get cart error:', e);
    localStorage.removeItem(CART_KEY);
    return null;
  }
}

async function updateCartCount() {
  const countEls = document.querySelectorAll("#cart-count, #mobile-cart-count");
  if (countEls.length === 0) return;
  
  try {
    const cart = await getCart();
    const count = cart ? (cart.cart.line_items?.length || 0) : 0;
    countEls.forEach(el => el.textContent = count);
  } catch (e) {
    console.error('❌ Update cart count error:', e);
  }
}

// ============ ROUTING ============
function routeInit() {
  const path = location.pathname.split("/").pop() || "index.html";
  console.log('📄 Current page:', path);
  
  if (path === "" || path === "index.html" || path === "luxury-index.html" || path === "fixed-index.html") {
    initHomePage();
  } else if (path === "product.html" || path === "luxury-product.html" || path === "fixed-product.html") {
    initProductPage();
  } else if (path === "cart.html" || path === "luxury-cart.html" || path === "fixed-cart.html") {
    initCartPage();
  } else {
    initHomePage();
  }
}

// ============ HOME PAGE ============
async function initHomePage() {
  console.log('🏠 Initializing home page...');
  await loadCategories();
  await loadProducts();
}

async function loadCategories() {
  const categoryList = document.getElementById("category-list");
  if (!categoryList) return;

  try {
    console.log('📂 Loading categories...');
    const collectionsRes = await apiFetch("/collections?limit=100&offset=0");
    const collections = collectionsRes.collections || [];
    console.log('📂 Categories loaded:', collections.length);

    if (collections.length === 0) {
      categoryList.innerHTML = '<div class="no-data">No categories available</div>';
      return;
    }

    categoryList.innerHTML = collections.map(c => `
      <div class="category">
        <h3>${escapeHtml(c.title)}</h3>
        <p class="small">${c.products?.length || 0} products</p>
      </div>
    `).join("");

  } catch (err) {
    console.error('❌ Categories load error:', err);
    categoryList.innerHTML = `
      <div class="no-data">
        <p>Failed to load categories</p>
        <p class="small">Error: ${err.message}</p>
        <p class="small">Check console for details</p>
      </div>
    `;
  }
}

async function loadProducts() {
  const productGrid = document.getElementById("product-grid");
  const noProducts = document.getElementById("no-products");
  
  if (!productGrid) return;

  try {
    console.log('🛍️ Loading products...');
    const productsRes = await apiFetch("/products?limit=100&offset=0");
    const products = productsRes.products || [];
    console.log('🛍️ Products loaded:', products.length);

    if (products.length === 0) {
      if (noProducts) noProducts.hidden = false;
      productGrid.innerHTML = '<div class="no-data">No products found. Please add products in Medusa Admin.</div>';
      return;
    }

    productGrid.innerHTML = products.map(p => {
      const img = p.thumbnail || (p.images && p.images[0] ? p.images[0].url : "");
      const variant = p.variants && p.variants[0] ? p.variants[0] : null;
      const price = variant && variant.prices && variant.prices[0] 
        ? (variant.prices[0].amount / 100).toFixed(2) 
        : "-";
      const currency = variant && variant.prices && variant.prices[0] 
        ? variant.prices[0].currency_code.toUpperCase() 
        : "";

      return `
        <article class="card">
          <a href="product.html?id=${p.id}">
            <img loading="lazy" src="${img || 'https://via.placeholder.com/400x500?text=No+Image'}" alt="${escapeHtml(p.title)}" />
          </a>
          <div class="card-body">
            <div class="card-title">${escapeHtml(p.title)}</div>
            <div class="card-price small">${currency} ${price}</div>
            <div class="card-actions">
              <a class="small" href="product.html?id=${p.id}">View</a>
              <button class="btn" data-variant="${variant ? variant.id : ''}" data-product="${p.id}" onclick="onQuickAdd(event)">Add</button>
            </div>
          </div>
        </article>
      `;
    }).join("");

  } catch (err) {
    console.error('❌ Products load error:', err);
    productGrid.innerHTML = `
      <div class="no-data">
        <p><strong>Failed to load products</strong></p>
        <p class="small">Error: ${err.message}</p>
        <br/>
        <p class="small"><strong>Troubleshooting:</strong></p>
        <p class="small">1. Check if Medusa backend is running at: ${MEDUSA_BASE}</p>
        <p class="small">2. Open browser console (F12) for detailed errors</p>
        <p class="small">3. Check CORS settings in medusa-config.js</p>
        <p class="small">4. Try visiting: <a href="${MEDUSA_BASE}/store/products" target="_blank">${MEDUSA_BASE}/store/products</a></p>
      </div>
    `;
  }
}

// Quick Add to Cart
async function onQuickAdd(e) {
  const btn = e.currentTarget;
  const variantId = btn.getAttribute("data-variant");
  const productId = btn.getAttribute("data-product");
  
  if (!variantId || !productId) {
    alert("Product variant not available");
    return;
  }

  const originalText = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Adding...";

  try {
    await addToCart(productId, variantId, 1);
    btn.textContent = "Added ✓";
    
    setTimeout(() => {
      btn.textContent = originalText;
      btn.disabled = false;
    }, 1500);
  } catch (err) {
    alert("Failed to add to cart: " + err.message);
    console.error(err);
    btn.textContent = originalText;
    btn.disabled = false;
  }
}

// ============ PRODUCT PAGE ============
async function initProductPage() {
  const container = document.getElementById("product-page");
  const loader = document.getElementById("product-loading");
  const params = new URLSearchParams(location.search);
  const productId = params.get("id");

  if (!productId) {
    if (loader) loader.textContent = "No product ID provided";
    return;
  }

  try {
    console.log('📦 Loading product:', productId);
    const res = await apiFetch(`/products/${productId}`);
    const product = res.product;

    if (!product) {
      if (loader) loader.textContent = "Product not found";
      return;
    }

    if (loader) loader.style.display = "none";
    renderProductPage(product, container);

  } catch (err) {
    console.error('❌ Product load error:', err);
    if (loader) {
      loader.innerHTML = `
        <div class="no-data">
          <p><strong>Failed to load product</strong></p>
          <p class="small">Error: ${err.message}</p>
          <p class="small"><a href="index.html">← Back to home</a></p>
        </div>
      `;
    }
  }
}

function renderProductPage(product, container) {
  const img = product.thumbnail || (product.images && product.images[0] ? product.images[0].url : "");
  const variant = product.variants && product.variants[0] ? product.variants[0] : null;
  const price = variant && variant.prices && variant.prices[0] 
    ? (variant.prices[0].amount / 100).toFixed(2) 
    : "-";
  const currency = variant && variant.prices && variant.prices[0] 
    ? variant.prices[0].currency_code.toUpperCase() 
    : "";

  container.innerHTML = `
    <div class="product-media">
      <img src="${img || 'https://via.placeholder.com/600x800?text=No+Image'}" alt="${escapeHtml(product.title)}"/>
    </div>
    <aside class="product-meta">
      <h1>${escapeHtml(product.title)}</h1>
      <div class="small">${currency} ${price}</div>
      <p class="small" style="margin-top:8px">${escapeHtml(product.description || '')}</p>
      <div class="qty">
        <label>Quantity</label>
        <input id="qty" type="number" value="1" min="1" style="width:72px;padding:6px;border-radius:8px;border:1px solid #eee;margin-left:8px"/>
      </div>
      <div style="margin-top:12px">
        <button id="add-to-cart" class="btn btn-primary">Add to Cart</button>
        <a class="btn" href="cart.html" style="margin-left:8px">Go to Cart</a>
      </div>
    </aside>
  `;

  const addBtn = document.getElementById("add-to-cart");
  if (addBtn && variant) {
    addBtn.addEventListener("click", async () => {
      const qty = parseInt(document.getElementById("qty").value || "1", 10);
      const originalText = addBtn.textContent;
      addBtn.disabled = true;
      addBtn.textContent = "Adding...";
      
      try {
        await addToCart(product.id, variant.id, qty);
        addBtn.textContent = "Added to Cart ✓";
        
        setTimeout(() => {
          addBtn.textContent = originalText;
          addBtn.disabled = false;
        }, 2000);
      } catch (err) {
        alert("Failed to add to cart: " + err.message);
        console.error(err);
        addBtn.textContent = originalText;
        addBtn.disabled = false;
      }
    });
  }
}

// ============ CART PAGE ============
async function initCartPage() {
  const container = document.getElementById("cart-contents");
  const empty = document.getElementById("cart-empty");
  const checkoutBtn = document.getElementById("create-checkout");

  try {
    console.log('🛒 Loading cart...');
    const cart = await getCart();

    if (!cart || !cart.cart.line_items || cart.cart.line_items.length === 0) {
      if (empty) empty.hidden = false;
      if (container) container.innerHTML = "";
      if (checkoutBtn) checkoutBtn.disabled = true;
      return;
    }

    if (empty) empty.hidden = true;
    if (checkoutBtn) checkoutBtn.disabled = false;

    const items = cart.cart.line_items || [];
    container.innerHTML = items.map(item => `
      <div class="cart-item">
        <img src="${item.thumbnail || 'https://via.placeholder.com/120'}" alt="${escapeHtml(item.title)}"/>
        <div>
          <div style="font-weight:700">${escapeHtml(item.title)}</div>
          <div class="small">Qty: ${item.quantity}</div>
          <div class="small">${item.unit_price ? (item.unit_price/100).toFixed(2) : ''} ${item.currency_code || ''}</div>
        </div>
        <div style="margin-left:auto">${(item.total/100).toFixed(2)}</div>
      </div>
    `).join("");

    const total = (cart.cart.total / 100).toFixed(2);
    const currency = items[0].currency_code || '';
    container.insertAdjacentHTML("beforeend", `
      <div class="cart-summary">
        <div class="small">Total</div>
        <div style="font-weight:700">${currency.toUpperCase()} ${total}</div>
      </div>
    `);

    if (checkoutBtn) {
      checkoutBtn.addEventListener("click", () => {
        alert("Checkout functionality would redirect to Medusa checkout here.");
      });
    }

  } catch (err) {
    console.error('❌ Cart load error:', err);
    if (container) {
      container.innerHTML = `
        <div class="no-data">
          <p>Failed to load cart</p>
          <p class="small">Error: ${err.message}</p>
        </div>
      `;
    }
  }
}

// ============ UTILITY ============
function escapeHtml(str = "") {
  return String(str).replace(/[&<>"'`=\/]/g, function (s) {
    return {
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', 
      "'": '&#39;', '/': '&#x2F;', '`': '&#x60;', '=': '&#x3D;'
    }[s];
  });
}

// Make functions globally available
window.onQuickAdd = onQuickAdd;
window.closeAnnouncement = closeAnnouncement;

console.log('✅ App.js loaded successfully');
