/* Authentication System for Luxury Haven - FIXED
   Handles customer login, registration, and session management
*/

const MEDUSA_BASE = "http://localhost:9000";
const STORE_BASE = `${MEDUSA_BASE}/store`;
// Ensure this is your publishable store key (safe to expose in client)
const PUBLIC_KEY = "pk_b1e55c90533b3f9a7e6f20c58d62144e554fada36e7275a884de909b555c9795";

// ============ API HELPER ============
async function authFetch(path, opts = {}) {
  const defaultHeaders = {
    "Accept": "application/json",
    "Content-Type": "application/json",
  };

  const headers = {
    ...defaultHeaders,
    ...(opts.headers || {}),
  };

  // Add publishable API key header for Medusa Store endpoints if available
  if (typeof PUBLIC_KEY !== "undefined" && PUBLIC_KEY) {
    headers["x-publishable-api-key"] = PUBLIC_KEY;
  }

  const url = `${STORE_BASE}${path}`;
  console.log("🔐 Request:", url, opts.method || "GET");

  const res = await fetch(url, {
    ...opts,
    headers,
    credentials: "include",
  });

  // Handle responses with no content safely
  if (res.status === 204) {
    return {};
  }

  // Determine if response is JSON before parsing
  const contentType = res.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");

  if (!res.ok) {
    // Try parsing JSON error body when available
    let errBody = {};
    if (isJson) {
      errBody = await res.json().catch(() => ({}));
    } else {
      // fallback to plain text
      const text = await res.text().catch(() => "");
      if (text) errBody = { message: text };
    }

    // try to get sensible message from common shapes
    const message =
      errBody.message ||
      (errBody.error && errBody.error.message) ||
      (Array.isArray(errBody.errors) && errBody.errors[0] && errBody.errors[0].message) ||
      `Error ${res.status}`;

    throw new Error(message);
  }

  if (!isJson) {
    // Return text fallback if not JSON
    return await res.text().catch(() => ({}));
  }

  return await res.json();
}

// ============ FORM TOGGLE ============
function showRegisterForm() {
  const lf = document.getElementById('login-form');
  const rf = document.getElementById('register-form');
  const re = document.getElementById('register-error');
  const rs = document.getElementById('register-success');

  if (lf) lf.style.display = 'none';
  if (rf) rf.style.display = 'block';
  if (re) re.style.display = 'none';
  if (rs) rs.style.display = 'none';
}

function showLoginForm() {
  const rf = document.getElementById('register-form');
  const lf = document.getElementById('login-form');
  const le = document.getElementById('login-error');

  if (rf) rf.style.display = 'none';
  if (lf) lf.style.display = 'block';
  if (le) le.style.display = 'none';
}

// ============ LOGIN ============
async function handleLogin(event) {
  if (event && event.preventDefault) event.preventDefault();

  const emailEl = document.getElementById('login-email');
  const passEl = document.getElementById('login-password');
  const btn = document.getElementById('login-btn');
  const errorDiv = document.getElementById('login-error');

  const email = emailEl ? emailEl.value.trim() : '';
  const password = passEl ? passEl.value : '';

  btn && (btn.disabled = true);
  if (btn) btn.textContent = 'Signing in...';
  if (errorDiv) errorDiv.style.display = 'none';

  try {
    console.log('🔐 Logging in:', email);

    const response = await authFetch('/auth', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    console.log('✅ Login successful:', response);

    if (response.customer) {
      // store minimal necessary info; adjust as appropriate
      localStorage.setItem('lux_customer', JSON.stringify(response.customer));
      localStorage.setItem('lux_logged_in', 'true');
    }

    alert('Login successful! Welcome back.');
    window.location.href = 'index.html';

  } catch (error) {
    console.error('❌ Login failed:', error);
    let errorMsg = error.message || 'Login failed';

    if (errorMsg.includes('Publishable API key required')) {
      errorMsg = 'API key error! Please check your API key configuration.';
    }

    if (errorDiv) {
      errorDiv.textContent = errorMsg;
      errorDiv.style.display = 'block';
    }

    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  }
}

// ============ REGISTER ============
async function handleRegister(event) {
  if (event && event.preventDefault) event.preventDefault();

  const firstname = document.getElementById('register-firstname')?.value.trim() || '';
  const lastname = document.getElementById('register-lastname')?.value.trim() || '';
  const email = document.getElementById('register-email')?.value.trim() || '';
  const password = document.getElementById('register-password')?.value || '';

  const btn = document.getElementById('register-btn');
  const errorDiv = document.getElementById('register-error');
  const successDiv = document.getElementById('register-success');

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Creating account...';
  }
  if (errorDiv) errorDiv.style.display = 'none';
  if (successDiv) successDiv.style.display = 'none';

  try {
    console.log('📝 Registering:', email);

    const response = await authFetch('/customers', {
      method: 'POST',
      body: JSON.stringify({
        first_name: firstname,
        last_name: lastname,
        email: email,
        password: password,
      }),
    });

    console.log('✅ Registration successful:', response);

    if (successDiv) {
      successDiv.textContent = 'Account created successfully! You can now sign in.';
      successDiv.style.display = 'block';
    }

    // Clear form
    const resetIds = ['register-firstname', 'register-lastname', 'register-email', 'register-password'];
    resetIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });

    // Auto-switch to login after 2 seconds
    setTimeout(() => {
      showLoginForm();
      const loginEmail = document.getElementById('login-email');
      if (loginEmail) loginEmail.value = email;
    }, 2000);

  } catch (error) {
    console.error('❌ Registration failed:', error);
    let errorMsg = error.message || 'Registration failed';

    if (errorMsg.includes('Publishable API key required')) {
      errorMsg = 'API key error! Please check your API key configuration.';
    }

    if (errorDiv) {
      errorDiv.textContent = errorMsg;
      errorDiv.style.display = 'block';
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  }
}

// ============ CHECK LOGIN STATUS ============
function checkLoginStatus() {
  // synchronous check against localStorage
  const isLoggedIn = localStorage.getItem('lux_logged_in');
  const customer = localStorage.getItem('lux_customer');

  if (isLoggedIn && customer) {
    try {
      console.log('✅ User is logged in (local)');
      return JSON.parse(customer);
    } catch (e) {
      // parsing failed: clean up local storage
      localStorage.removeItem('lux_customer');
      localStorage.removeItem('lux_logged_in');
      return null;
    }
  }

  return null;
}

// ============ LOGOUT ============
async function handleLogout() {
  try {
    await authFetch('/auth', { method: 'DELETE' });
  } catch (error) {
    console.error('Logout error (ignored):', error);
  }

  localStorage.removeItem('lux_customer');
  localStorage.removeItem('lux_logged_in');

  alert('Logged out successfully');
  window.location.href = 'index.html';
}

// ============ INITIALIZATION ============
document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const cartCountEl = document.getElementById('cart-count');
  if (cartCountEl) cartCountEl.textContent = '0';

  const customer = checkLoginStatus();
  if (customer && window.location.pathname.includes('login')) {
    console.log('Already logged in');
    // Optionally redirect away from login page:
    // window.location.href = "/account.html";
  }
});

// Make functions globally available
window.handleLogin = handleLogin;
window.handleRegister = handleRegister;
window.handleLogout = handleLogout;
window.showRegisterForm = showRegisterForm;
window.showLoginForm = showLoginForm;
window.checkLoginStatus = checkLoginStatus;

console.log('✅ Auth.js loaded - API key configured');