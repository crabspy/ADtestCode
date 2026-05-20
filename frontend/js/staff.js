// ─────────────────────────────────────────────
//  No Limits — Staff Dashboard
// ─────────────────────────────────────────────

let selectedCustomer = null;   // customer selected for the active sale
let detailCustomer   = null;   // customer loaded in the detail/lookup panel
let cart             = [];
let allParts         = [];     // cached for client-side filtering

// ─────────────────────────────────────────────
//  INIT
// ─────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", () => {
  requireRole("Staff");

  // Sidebar + logout
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", logout);
  }
  const username = getUsername() || "Staff";
  const staffWelcome = document.getElementById("staffWelcome");
  if (staffWelcome) {
    staffWelcome.textContent = username;
  }
  
  // Profile dropdown menu logic (same as Customer/Admin portal)
  const profileMenuBtn = document.getElementById("profileMenuBtn");
  const profileMenuDropdown = document.getElementById("profileMenuDropdown");
  const logoutMenuBtn = document.getElementById("logoutMenuBtn");
  
  if (profileMenuBtn && profileMenuDropdown) {
    document.getElementById("profileMenuName").textContent = username;
    document.getElementById("profileMenuEmail").textContent = `${username.toLowerCase()}@nolimits.com`;
    
    profileMenuBtn.addEventListener("click", () => {
      profileMenuDropdown.classList.toggle("show");
    });
    
    document.addEventListener("click", (e) => {
      if (!profileMenuBtn.contains(e.target) && !profileMenuDropdown.contains(e.target)) {
        profileMenuDropdown.classList.remove("show");
      }
    });
  }
  
  if (logoutMenuBtn) {
    logoutMenuBtn.addEventListener("click", logout);
  }

  // Nav
  document.querySelectorAll(".nav-link[data-section]").forEach(btn => {
    btn.addEventListener("click", () => showSection(btn.dataset.section));
  });

  // Sale section
  document.getElementById("customerSearchBtn").addEventListener("click", searchCustomers);
  document.getElementById("customerSearch").addEventListener("keydown", e => { if (e.key === "Enter") searchCustomers(); });
  document.getElementById("processSaleBtn").addEventListener("click", processSale);
  document.getElementById("partFilter").addEventListener("input", filterParts);

  // Lookup section
  document.getElementById("lookupSearchBtn").addEventListener("click", lookupCustomer);
  document.getElementById("lookupSearch").addEventListener("keydown", e => { if (e.key === "Enter") lookupCustomer(); });

  // Detail tabs
  document.querySelectorAll(".detail-tab").forEach(tab => {
    tab.addEventListener("click", () => switchTab(tab.dataset.tab));
  });

  // Register
  document.getElementById("registerCustomerBtn").addEventListener("click", registerCustomer);

  // Reports
  document.getElementById("loadSummaryBtn").addEventListener("click", loadCustomerSummary);

  // Boot
  loadParts();
  loadCustomerSummary();
});

// ─────────────────────────────────────────────
//  NAVIGATION
// ─────────────────────────────────────────────

function showSection(id) {
  document.querySelectorAll(".content-section").forEach(s => s.classList.remove("active"));
  document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));
  document.getElementById(id).classList.add("active");
  document.querySelector(`[data-section="${id}"]`)?.classList.add("active");

  const titles = {
    saleSection:      "New Sale",
    customersSection: "Customer Lookup",
    registerSection:  "Register Customer",
    reportsSection:   "Customer Reports"
  };
  document.getElementById("pageTitle").textContent = titles[id] || "";
  clearMessage();
}

function switchTab(tabId) {
  document.querySelectorAll(".detail-tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
  document.querySelector(`[data-tab="${tabId}"]`).classList.add("active");
  document.getElementById(tabId).classList.add("active");
}

// ─────────────────────────────────────────────
//  UTILITIES
// ─────────────────────────────────────────────

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmt(n) {
  return "Rs. " + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function clearMessage() {
  const el = document.getElementById("message");
  el.className = "";
  el.style.display = "none";
  el.textContent = "";
}

// Overrides shared.js showMessage so we can auto-hide
function showMessage(text, isError = false) {
  const el = document.getElementById("message");
  el.textContent = text;
  el.className = isError ? "error" : "success";
  el.style.display = "block";
  clearTimeout(el._timer);
  el._timer = setTimeout(() => clearMessage(), 5000);
}

function openModal(id)  { document.getElementById(id).classList.add("show"); }
function closeModal(id) { document.getElementById(id).classList.remove("show"); }

// ─────────────────────────────────────────────
//  PARTS CATALOG
// ─────────────────────────────────────────────

async function loadParts() {
  try {
    allParts = await request("/Parts");
    renderPartsTable(allParts);
  } catch (err) {
    showMessage(err.message, true);
  }
}

function filterParts() {
  const q = document.getElementById("partFilter").value.toLowerCase();
  const filtered = allParts.filter(p => p.name.toLowerCase().includes(q) || (p.partNumber || "").toLowerCase().includes(q));
  renderPartsTable(filtered);
}

function renderPartsTable(parts) {
  const tbody = document.getElementById("partsTable");
  if (!parts.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="empty-state">No parts found</td></tr>`;
    return;
  }
  tbody.innerHTML = parts.map(p => `
    <tr>
      <td>
        <div style="font-weight:500">${escapeHtml(p.name)}</div>
        ${p.partNumber ? `<div class="mono text-muted" style="font-size:11px">${escapeHtml(p.partNumber)}</div>` : ""}
      </td>
      <td class="mono">${fmt(p.sellingPrice)}</td>
      <td>
        <span class="${p.stockQuantity <= 5 ? "text-danger" : "text-success"}">${p.stockQuantity}</span>
      </td>
      <td>
        <button class="btn btn-ghost btn-sm" ${p.stockQuantity === 0 ? "disabled" : ""}
          onclick="addToCart(${p.id}, '${escapeHtml(p.name).replace(/'/g, "\\'")}', ${p.sellingPrice})">
          ${p.stockQuantity === 0 ? "Out" : "Add"}
        </button>
      </td>
    </tr>
  `).join("");
}

// ─────────────────────────────────────────────
//  CUSTOMER SEARCH (for sale)
// ─────────────────────────────────────────────

async function searchCustomers() {
  const query = document.getElementById("customerSearch").value.trim();
  if (!query) return showMessage("Enter a name, phone, or email to search", true);

  const resultsEl = document.getElementById("searchResults");
  resultsEl.style.display = "block";
  resultsEl.innerHTML = `<div style="padding:8px 0;color:var(--muted)"><span class="spinner"></span> Searching…</div>`;

  try {
    const results = await request(`/Customers/search?query=${encodeURIComponent(query)}`);
    if (!results.length) {
      resultsEl.innerHTML = `<div style="padding:8px 0;color:var(--muted)">No customers found. <button class="btn btn-ghost btn-sm" onclick="showSection('registerSection')">Register new?</button></div>`;
      return;
    }
    resultsEl.innerHTML = results.map(c => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border)">
        <div>
          <span style="font-weight:500">${escapeHtml(c.fullName)}</span>
          <span class="text-muted" style="margin-left:10px;font-size:12px">${escapeHtml(c.phone)}</span>
          ${c.email ? `<span class="text-muted" style="margin-left:6px;font-size:12px">${escapeHtml(c.email)}</span>` : ""}
        </div>
        <button class="btn btn-primary btn-sm" onclick="selectCustomer(${c.id}, '${escapeHtml(c.fullName).replace(/'/g, "\\'")}', '${escapeHtml(c.phone)}', '${escapeHtml(c.email || "")}')">
          Select
        </button>
      </div>
    `).join("");
  } catch (err) {
    showMessage(err.message, true);
    resultsEl.innerHTML = "";
  }
}

function selectCustomer(id, fullName, phone, email) {
  selectedCustomer = { id, fullName, phone, email };

  document.getElementById("panelCustomerName").textContent = fullName;
  document.getElementById("panelCustomerInfo").innerHTML = `
    <div><span class="text-muted">Phone: </span>${escapeHtml(phone)}</div>
    <div><span class="text-muted">Email: </span>${escapeHtml(email) || "—"}</div>
    <div><span class="text-muted">ID: </span><span class="mono">${id}</span></div>
  `;

  const panel = document.getElementById("customerPanel");
  panel.style.display = "block";

  document.getElementById("viewDetailsBtn").onclick = () => {
    showSection("customersSection");
    loadCustomerDetails(id);
  };

  // Hide search results
  document.getElementById("searchResults").style.display = "none";
  document.getElementById("customerSearch").value = "";
  showMessage(`Selected: ${fullName}`);
}

function clearSelectedCustomer() {
  selectedCustomer = null;
  document.getElementById("customerPanel").style.display = "none";
}

// ─────────────────────────────────────────────
//  CART
// ─────────────────────────────────────────────

function addToCart(partId, name, price) {
  const part = allParts.find(p => p.id === partId);
  if (!part) return;

  const existing = cart.find(item => item.partId === partId);
  if (existing) {
    if (existing.quantity >= part.stockQuantity) {
      return showMessage(`Cannot add more. Only ${part.stockQuantity} units available in stock.`, true);
    }
    existing.quantity += 1;
  } else {
    if (part.stockQuantity < 1) {
      return showMessage("This item is out of stock.", true);
    }
    cart.push({ partId, name, price, quantity: 1 });
  }
  renderCart();
}

function removeFromCart(partId) {
  cart = cart.filter(item => item.partId !== partId);
  renderCart();
}

function changeQty(partId, delta) {
  const item = cart.find(i => i.partId === partId);
  if (!item) return;

  const part = allParts.find(p => p.id === partId);
  if (part) {
    const newQty = item.quantity + delta;
    if (newQty > part.stockQuantity) {
      return showMessage(`Cannot add more. Only ${part.stockQuantity} units available in stock.`, true);
    }
    item.quantity = Math.max(1, newQty);
  } else {
    item.quantity = Math.max(1, item.quantity + delta);
  }
  renderCart();
}

function renderCart() {
  const container = document.getElementById("cartItems");
  const totalsEl  = document.getElementById("cartTotals");

  if (!cart.length) {
    container.innerHTML = `<div class="empty-state">No items in cart</div>`;
    totalsEl.style.display = "none";
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div>
        <div style="font-weight:500;font-size:13px">${escapeHtml(item.name)}</div>
        <div style="display:flex;align-items:center;gap:6px;margin-top:4px">
          <button class="btn btn-ghost btn-sm" style="padding:2px 8px" onclick="changeQty(${item.partId}, -1)">−</button>
          <span class="mono" style="font-size:13px">${item.quantity}</span>
          <button class="btn btn-ghost btn-sm" style="padding:2px 8px" onclick="changeQty(${item.partId}, 1)">+</button>
        </div>
      </div>
      <div style="text-align:right">
        <div class="mono" style="font-size:13px">${fmt(item.price * item.quantity)}</div>
        <button class="cart-remove" onclick="removeFromCart(${item.partId})">×</button>
      </div>
    </div>
  `).join("");

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const discount = subtotal > 5000 ? subtotal * 0.10 : 0;
  const total    = subtotal - discount;

  document.getElementById("cartSubtotal").textContent = fmt(subtotal);
  document.getElementById("cartDiscount").textContent = fmt(discount);
  document.getElementById("cartTotal").textContent    = fmt(total);

  const discountRow = document.getElementById("discountRow");
  discountRow.style.display = discount > 0 ? "flex" : "none";

  totalsEl.style.display = "block";
}

// ─────────────────────────────────────────────
//  PROCESS SALE
// ─────────────────────────────────────────────

async function processSale() {
  if (!selectedCustomer) return showMessage("Select a customer first", true);
  if (!cart.length)       return showMessage("Add parts to the cart first", true);

  const paidAmount = Number(document.getElementById("paidAmount").value || 0);
  const btn = document.getElementById("processSaleBtn");
  btn.disabled = true;
  btn.textContent = "Processing…";

  try {
    const result = await request("/Sales", {
      method: "POST",
      body: JSON.stringify({
        customerId: selectedCustomer.id,
        paidAmount,
        items: cart.map(i => ({ partId: i.partId, quantity: i.quantity }))
      })
    });

    showMessage(`✓ Invoice #${result.id} created successfully`);

    // Offer to email the invoice
    openEmailModal(result.id, selectedCustomer.email);

    cart = [];
    renderCart();
    document.getElementById("paidAmount").value = "";
    loadParts(); // refresh stock counts
  } catch (err) {
    showMessage(err.message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = "Process Sale";
  }
}

// ─────────────────────────────────────────────
//  CUSTOMER LOOKUP & DETAILS
// ─────────────────────────────────────────────

async function lookupCustomer() {
  const query = document.getElementById("lookupSearch").value.trim();
  if (!query) return showMessage("Enter a search term", true);

  const resultsEl = document.getElementById("lookupResults");
  resultsEl.innerHTML = `<div style="padding:10px 0;color:var(--muted)"><span class="spinner"></span> Searching…</div>`;

  try {
    const results = await request(`/Customers/search?query=${encodeURIComponent(query)}`);
    if (!results.length) {
      resultsEl.innerHTML = `<div class="empty-state">No customers found</div>`;
      return;
    }
    resultsEl.innerHTML = `
      <table style="margin-top:12px">
        <thead>
          <tr><th>Name</th><th>Phone</th><th>Email</th><th></th></tr>
        </thead>
        <tbody>
          ${results.map(c => `
            <tr>
              <td>${escapeHtml(c.fullName)}</td>
              <td class="mono">${escapeHtml(c.phone)}</td>
              <td>${escapeHtml(c.email || "—")}</td>
              <td><button class="btn btn-ghost btn-sm" onclick="loadCustomerDetails(${c.id})">View</button></td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  } catch (err) {
    showMessage(err.message, true);
  }
}

async function loadCustomerDetails(customerId) {
  const panel = document.getElementById("detailPanel");
  panel.style.display = "block";
  document.getElementById("detailName").textContent  = "Loading…";
  document.getElementById("detailInfo").innerHTML    = "";
  document.getElementById("vehiclesList").innerHTML  = `<div class="empty-state">Loading…</div>`;
  document.getElementById("purchasesList").innerHTML = `<div class="empty-state">Loading…</div>`;
  document.getElementById("appointmentsList").innerHTML = `<div class="empty-state">Loading…</div>`;

  // Scroll to panel
  panel.scrollIntoView({ behavior: "smooth", block: "start" });

  try {
    // Try full-details endpoint first; fall back to profile history
    let customer;
    try {
      customer = await request(`/Customers/${customerId}/full-details`);
    } catch {
      // Fallback: assemble from search result + profile history if full-details isn't implemented yet
      customer = null;
    }

    if (customer) {
      detailCustomer = customer;
      renderCustomerDetail(customer);
    } else {
      // Minimal fallback using search result already in the DOM
      showMessage("Full details endpoint not available — showing basic info", true);
    }
  } catch (err) {
    showMessage(err.message, true);
  }
}

function renderCustomerDetail(c) {
  document.getElementById("detailName").textContent  = c.fullName;
  document.getElementById("detailSince").textContent = `Customer since ${new Date(c.createdAt || Date.now()).toLocaleDateString()}`;

  const stats = c.statistics || {};
  document.getElementById("detailInfo").innerHTML = `
    <div class="card" style="padding:12px">
      <div class="stat-label">Total Spent</div>
      <div style="font-family:'DM Mono',monospace;font-size:16px;color:var(--accent);margin-top:2px">${fmt(stats.totalSpent || 0)}</div>
    </div>
    <div class="card" style="padding:12px">
      <div class="stat-label">Outstanding</div>
      <div style="font-family:'DM Mono',monospace;font-size:16px;color:var(--danger);margin-top:2px">${fmt(stats.outstandingBalance || 0)}</div>
    </div>
    <div class="card" style="padding:12px">
      <div class="stat-label">Total Invoices</div>
      <div style="font-family:'DM Mono',monospace;font-size:16px;color:var(--info);margin-top:2px">${stats.totalInvoices || 0}</div>
    </div>
  `;

  renderVehicles(c.vehicles || []);
  renderPurchaseHistory(c.salesHistory || []);
  renderAppointments(c.appointments || []);
}

function renderVehicles(vehicles) {
  const el = document.getElementById("vehiclesList");
  if (!vehicles.length) { el.innerHTML = `<div class="empty-state">No vehicles registered</div>`; return; }
  el.innerHTML = vehicles.map(v => `
    <div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border)">
      <span style="font-size:20px">🚗</span>
      <div>
        <div style="font-weight:500">${escapeHtml(v.make)} ${escapeHtml(v.model)} (${v.year})</div>
        <div class="mono text-muted" style="font-size:12px">${escapeHtml(v.vehicleNumber)} · ${Number(v.mileage).toLocaleString()} km</div>
      </div>
    </div>
  `).join("");
}

function renderPurchaseHistory(invoices) {
  const el = document.getElementById("purchasesList");
  if (!invoices.length) { el.innerHTML = `<div class="empty-state">No purchases found</div>`; return; }
  el.innerHTML = `
    <table>
      <thead><tr><th>Date</th><th>Subtotal</th><th>Discount</th><th>Total</th><th>Paid</th><th>Balance</th><th></th></tr></thead>
      <tbody>
        ${invoices.map(inv => {
          const balance = (inv.totalAmount - inv.paidAmount);
          return `
            <tr>
              <td>${new Date(inv.invoiceDate).toLocaleDateString()}</td>
              <td class="mono">${fmt(inv.subtotal)}</td>
              <td class="mono ${inv.discountAmount > 0 ? "text-success" : "text-muted"}">${inv.discountAmount > 0 ? "-" + fmt(inv.discountAmount) : "—"}</td>
              <td class="mono font-weight-bold">${fmt(inv.totalAmount)}</td>
              <td class="mono text-success">${fmt(inv.paidAmount)}</td>
              <td class="mono ${balance > 0 ? "text-danger" : "text-success"}">${fmt(balance)}</td>
              <td>
                <button class="btn btn-info btn-sm" onclick="openEmailModal(${inv.id}, '')">
                  📧 Email
                </button>
              </td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
  `;
}

function renderAppointments(appointments) {
  const el = document.getElementById("appointmentsList");
  if (!appointments.length) { el.innerHTML = `<div class="empty-state">No appointments</div>`; return; }
  el.innerHTML = appointments.map(a => {
    const statusClass = { Completed: "badge-success", Cancelled: "badge-danger", Pending: "badge-warning" }[a.status] || "badge-info";
    return `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border)">
        <div>
          <div style="font-weight:500;font-size:13px">${escapeHtml(a.serviceReason)}</div>
          <div class="text-muted" style="font-size:12px;margin-top:2px">${new Date(a.appointmentDate).toLocaleDateString()}</div>
        </div>
        <span class="badge ${statusClass}">${escapeHtml(a.status)}</span>
      </div>
    `;
  }).join("");
}

// ─────────────────────────────────────────────
//  SELECT CUSTOMER FROM DETAILS FOR SALE
// ─────────────────────────────────────────────

function selectCustomerForSale() {
  if (!detailCustomer) return;
  selectCustomer(
    detailCustomer.id,
    detailCustomer.fullName,
    detailCustomer.phone,
    detailCustomer.email || ""
  );
  showSection("saleSection");
}

// ─────────────────────────────────────────────
//  REGISTER CUSTOMER
// ─────────────────────────────────────────────

async function registerCustomer() {
  const form = document.getElementById("registerForm");
  const fd   = new FormData(form);

  const password        = fd.get("password");
  const confirmPassword = fd.get("confirmPassword");
  if (password !== confirmPassword) return showMessage("Passwords do not match", true);
  if (password.length < 6)          return showMessage("Password must be at least 6 characters", true);

  const required = ["fullName", "username", "email", "phone", "address"];
  for (const field of required) {
    if (!fd.get(field)?.trim()) return showMessage(`${field} is required`, true);
  }

  const vehicleNumber = document.getElementById("reg_vehicleNumber").value.trim();
  const make  = document.getElementById("reg_make").value.trim();
  const model = document.getElementById("reg_model").value.trim();
  const year  = document.getElementById("reg_year").value;
  if (!vehicleNumber || !make || !model || !year) return showMessage("All vehicle fields are required", true);

  const btn = document.getElementById("registerCustomerBtn");
  btn.disabled = true;
  btn.textContent = "Registering…";

  const data = {
    fullName:  fd.get("fullName"),
    username:  fd.get("username"),
    email:     fd.get("email"),
    phone:     fd.get("phone"),
    address:   fd.get("address"),
    password,
    role:      "Customer",
    vehicle: {
      vehicleNumber,
      make,
      model,
      year:    parseInt(year),
      mileage: parseInt(document.getElementById("reg_mileage").value || 0)
    }
  };

  try {
    await request("/Customers/register-with-vehicle", {
      method: "POST",
      body: JSON.stringify(data)
    });

    showMessage(`✓ Customer "${data.fullName}" registered successfully`);
    form.reset();
    ["reg_vehicleNumber","reg_make","reg_model","reg_year","reg_mileage"].forEach(id => {
      document.getElementById(id).value = id === "reg_mileage" ? "0" : "";
    });
  } catch (err) {
    showMessage(err.message || "Registration failed", true);
  } finally {
    btn.disabled = false;
    btn.textContent = "Register Customer";
  }
}

// ─────────────────────────────────────────────
//  ADD VEHICLE MODAL
// ─────────────────────────────────────────────

function showAddVehicleModal() {
  if (!detailCustomer) return showMessage("Load a customer first", true);
  ["av_vehicleNumber","av_make","av_model","av_year"].forEach(id => document.getElementById(id).value = "");
  document.getElementById("av_mileage").value = "0";
  openModal("addVehicleModal");
}

async function submitAddVehicle() {
  const vehicleNumber = document.getElementById("av_vehicleNumber").value.trim();
  const make  = document.getElementById("av_make").value.trim();
  const model = document.getElementById("av_model").value.trim();
  const year  = document.getElementById("av_year").value;
  if (!vehicleNumber || !make || !model || !year) return showMessage("All vehicle fields are required", true);

  try {
    await request("/Customers/add-vehicle", {
      method: "POST",
      body: JSON.stringify({
        customerId:    detailCustomer.id,
        vehicleNumber, make, model,
        year:    parseInt(year),
        mileage: parseInt(document.getElementById("av_mileage").value || 0)
      })
    });
    showMessage("✓ Vehicle added");
    closeModal("addVehicleModal");
    loadCustomerDetails(detailCustomer.id); // reload
  } catch (err) {
    showMessage(err.message || "Error adding vehicle", true);
  }
}

// ─────────────────────────────────────────────
//  EMAIL INVOICE
// ─────────────────────────────────────────────

function openEmailModal(invoiceId, prefillEmail = "") {
  document.getElementById("emailInvoiceId").value = invoiceId;
  document.getElementById("emailAddress").value   = prefillEmail || "";
  document.getElementById("emailNote").value      = "";
  openModal("emailModal");
}

async function submitSendEmail() {
  const invoiceId = document.getElementById("emailInvoiceId").value;
  const email     = document.getElementById("emailAddress").value.trim();
  const note      = document.getElementById("emailNote").value.trim();

  if (!email) return showMessage("Enter a recipient email", true);

  const btn = document.querySelector("#emailModal .btn-success");
  btn.disabled = true;
  btn.textContent = "Sending…";

  try {
    await request(`/Sales/${invoiceId}/email`, {
      method: "POST",
      body: JSON.stringify({ email, note })
    });
    showMessage("✓ Invoice emailed successfully");
    closeModal("emailModal");
  } catch (err) {
    showMessage(err.message || "Failed to send email", true);
  } finally {
    btn.disabled = false;
    btn.textContent = "Send Invoice";
  }
}

// ─────────────────────────────────────────────
//  CUSTOMER SUMMARY REPORT
// ─────────────────────────────────────────────

async function loadCustomerSummary() {
  const btn = document.getElementById("loadSummaryBtn");
  if (btn) { btn.disabled = true; btn.textContent = "Loading…"; }

  try {
    const summary = await request("/Reports/customer-summary");

    // Populate stats strip (if the endpoint returns aggregate fields)
    if (summary.totalCustomers !== undefined) {
      document.getElementById("statTotal").textContent       = summary.totalCustomers;
      document.getElementById("statRevenue").textContent     = fmt(summary.totalRevenue || 0);
      document.getElementById("statOutstanding").textContent = fmt(summary.totalOutstanding || 0);
      document.getElementById("statRegular").textContent     = summary.regularCustomers?.length ?? 0;
    }

    // Top spenders
    const spenders = summary.topSpenders || [];
    document.getElementById("topSpenders").innerHTML = spenders.length
      ? spenders.slice(0, 8).map(i => `
          <li>
            <span class="name">${escapeHtml(i.fullName)}</span>
            <span class="val">${fmt(i.totalSpent)}</span>
          </li>
        `).join("")
      : `<li><span class="text-muted">No data</span></li>`;

    // Regular customers
    const regulars = summary.regularCustomers || [];
    document.getElementById("regularCustomers").innerHTML = regulars.length
      ? regulars.slice(0, 8).map(i => `
          <li>
            <span class="name">${escapeHtml(i.fullName)}</span>
            <span class="val">${(i.invoiceCount || 0) + (i.appointmentCount || 0)} visits</span>
          </li>
        `).join("")
      : `<li><span class="text-muted">No data</span></li>`;

    // Pending credits
    const credits = summary.pendingCredits || [];
    document.getElementById("pendingCredits").innerHTML = credits.length
      ? credits.slice(0, 8).map(i => `
          <li>
            <span class="name">${escapeHtml(i.customerName || i.fullName)}</span>
            <span class="val" style="color:var(--danger)">${fmt(i.creditAmount || i.outstandingBalance || 0)}</span>
          </li>
        `).join("")
      : `<li><span class="text-muted">No pending credits</span></li>`;

  } catch (err) {
    showMessage(err.message, true);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "↻ Refresh"; }
  }
}
