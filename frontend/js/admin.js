document.addEventListener("DOMContentLoaded", () => {
  requireRole("Admin");

  const username = getUsername() || "Admin";
  const welcomeName = document.getElementById("welcomeName");
  if (welcomeName) {
    welcomeName.textContent = `Welcome Back, ${username}!`;
  }

  // Profile dropdown menu logic (same as Customer/Staff portal)
  const profileMenuBtn = document.getElementById("profileMenuBtn");
  const profileMenuDropdown = document.getElementById("profileMenuDropdown");
  const logoutMenuBtn = document.getElementById("logoutMenuBtn");
  
  if (profileMenuBtn && profileMenuDropdown) {
    const profileMenuName = document.getElementById("profileMenuName");
    if (profileMenuName) profileMenuName.textContent = username;
    const profileMenuEmail = document.getElementById("profileMenuEmail");
    if (profileMenuEmail) profileMenuEmail.textContent = `${username.toLowerCase()}@nolimits.com`;
    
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

  // Sidebar sign out button (if it exists)
  const sidebarLogoutBtn = document.getElementById("logoutBtn");
  if (sidebarLogoutBtn) {
    sidebarLogoutBtn.addEventListener("click", logout);
  }

  // Sidebar navigation - show only selected section
  const navLinks = document.querySelectorAll(".sidebar-nav .nav-link");
  navLinks.forEach(link => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const targetId = link.getAttribute("href").substring(1);
      
      // Hide all sections
      document.querySelectorAll(".content-section").forEach(section => {
        section.classList.remove("active");
      });
      
      // Show selected section
      const targetSection = document.getElementById(targetId);
      if (targetSection) {
        targetSection.classList.add("active");
      }
      
      // Update active link
      navLinks.forEach(l => l.classList.remove("active"));
      link.classList.add("active");
    });
  });
  
  // Show dashboard by default
  const defaultSection = document.getElementById("dashboardSection");
  if (defaultSection) {
    defaultSection.classList.add("active");
  }

  // Financial reports
  const reportForm = document.getElementById("reportForm");
  if (reportForm) {
    reportForm.addEventListener("submit", (e) => {
      e.preventDefault();
      loadFinancialReport(reportForm.reportType.value);
    });
  }
  loadFinancialReport("daily");

  // Low stock
  loadLowStockAlerts();

  // Staff
  const createStaffForm = document.getElementById("createStaffForm");
  if (createStaffForm) {
    createStaffForm.addEventListener("submit", createStaff);
  }
  loadStaff();

  // Parts
  const createPartForm = document.getElementById("createPartForm");
  if (createPartForm) {
    createPartForm.addEventListener("submit", createPart);
  }
  loadParts();

  // Vendors
  const createVendorForm = document.getElementById("createVendorForm");
  if (createVendorForm) {
    createVendorForm.addEventListener("submit", createVendor);
  }
  loadVendors();

  // Purchase invoices
  const purchaseInvoiceForm = document.getElementById("purchaseInvoiceForm");
  if (purchaseInvoiceForm) {
    purchaseInvoiceForm.addEventListener("submit", createPurchaseInvoice);
  }
  const addPurchaseRowBtn = document.getElementById("addPurchaseRowBtn");
  if (addPurchaseRowBtn) {
    addPurchaseRowBtn.addEventListener("click", addPurchaseRow);
  }
  loadPurchaseInvoices();
});

// ─── FINANCIAL REPORTS ────────────────────────────────────────────────────────
async function loadFinancialReport(type) {
  try {
    const data = await request(`/Reports/financial?type=${encodeURIComponent(type)}`);
    renderFinancialReport(data, type);
  } catch (err) {
    showMessage(err.message, true);
  }
}

function renderFinancialReport(data, type) {
  const tbody = document.getElementById("financialTable");
  tbody.innerHTML = data.map(row => {
    const period = type === "daily"
      ? new Date(row.date).toLocaleDateString()
      : type === "monthly"
        ? `${row.month}/${row.year}`
        : row.year;
    return `<tr>
      <td>${period}</td>
      <td>${row.count}</td>
      <td>Rs. ${row.totalSales}</td>
      <td>Rs. ${row.totalPaid}</td>
    </tr>`;
  }).join("");
  const totalSales = data.reduce((sum, item) => sum + Number(item.totalSales || 0), 0);
  const totalPaid  = data.reduce((sum, item) => sum + Number(item.totalPaid  || 0), 0);
  document.getElementById("reportCount").textContent = data.length;
  document.getElementById("reportSales").textContent = `Rs. ${totalSales}`;
  document.getElementById("reportPaid").textContent  = `Rs. ${totalPaid}`;
  
  const dashboardSales = document.getElementById("dashboardSales");
  if (dashboardSales) {
    dashboardSales.textContent = `Rs. ${totalSales.toLocaleString()}`;
  }
}

// ─── LOW STOCK ────────────────────────────────────────────────────────────────
async function loadLowStockAlerts() {
  try {
    const alerts = await request("/Notifications/low-stock");
    
    // Update overview card
    const dashLowStock = document.getElementById("dashboardLowStock");
    if (dashLowStock) {
      dashLowStock.textContent = `${alerts.length} items flagged`;
      if (alerts.length > 0) {
        dashLowStock.style.color = "#d32f2f";
        dashLowStock.style.fontWeight = "600";
      } else {
        dashLowStock.style.color = "";
        dashLowStock.style.fontWeight = "";
      }
    }

    const container = document.getElementById("lowStockAlerts");
    if (container) {
      container.innerHTML = alerts.length
        ? `<ul style="padding-left: 20px; color: #1a1a1a;">${alerts.map(item => `<li style="margin-bottom: 8px; font-size: 14px;">${item}</li>`).join("")}</ul>`
        : "<p class=\"no-data\">No low stock items right now.</p>";
    }
  } catch (err) {
    showMessage(err.message, true);
  }
}

// ─── STAFF MANAGEMENT ─────────────────────────────────────────────────────────
async function loadStaff() {
  try {
    const staff = await request("/Admin/staff");
    const tbody = document.getElementById("staffTable");
    tbody.innerHTML = staff.map(u => `
      <tr>
        <td>${u.fullName}</td>
        <td>${u.userName}</td>
        <td>${u.email}</td>
        <td>
          <select onchange="updateStaffRole('${u.id}', this.value)" style="width: auto; padding: 2px 5px; margin: 0; background: var(--surface2); border: 1px solid var(--border); color: var(--text); border-radius: 4px;">
            <option value="Staff" ${u.role === 'Staff' ? 'selected' : ''}>Staff</option>
            <option value="Admin" ${u.role === 'Admin' ? 'selected' : ''}>Admin</option>
          </select>
        </td>
        <td><button type="button" onclick="deleteStaff('${u.id}')">Delete</button></td>
      </tr>
    `).join("");

    // Update stats
    const staffCount = staff.length;
    const sidebarStaff = document.getElementById("sidebarStaffCount");
    if (sidebarStaff) sidebarStaff.textContent = staffCount;
    const dashStaff = document.getElementById("dashboardStaff");
    if (dashStaff) dashStaff.textContent = `${staffCount} active`;
  } catch (err) {
    showMessage(err.message, true);
  }
}

async function createStaff(event) {
  event.preventDefault();
  const form = event.target;
  try {
    await request("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        fullName: form.fullName.value,
        username: form.username.value,
        email: form.email.value,
        password: form.password.value,
        role: form.role.value
      })
    });
    showMessage("Staff account created.");
    form.reset();
    loadStaff();
  } catch (err) {
    showMessage(err.message, true);
  }
}

async function deleteStaff(id) {
  if (!confirm("Delete this staff account?")) return;
  try {
    await request(`/Admin/staff/${id}`, { method: "DELETE" });
    showMessage("Staff account deleted.");
    loadStaff();
  } catch (err) {
    showMessage(err.message, true);
  }
}

// ─── PARTS MANAGEMENT ─────────────────────────────────────────────────────────
let allParts = [];

async function loadParts() {
  try {
    allParts = await request("/Parts");
    renderPartsTable();
    populatePartSelects();

    // Update stats
    const partsCount = allParts.length;
    const sidebarParts = document.getElementById("sidebarPartsCount");
    if (sidebarParts) sidebarParts.textContent = partsCount;
    const dashParts = document.getElementById("dashboardParts");
    if (dashParts) dashParts.textContent = `${partsCount} in stock`;

    // Sync low stock alerts
    loadLowStockAlerts();
  } catch (err) {
    showMessage(err.message, true);
  }
}

function renderPartsTable() {
  const tbody = document.getElementById("partsTable");
  tbody.innerHTML = allParts.map(p => `
    <tr>
      <td>${p.name}</td>
      <td>${p.partNumber}</td>
      <td>Rs. ${p.purchasePrice}</td>
      <td>Rs. ${p.sellingPrice}</td>
      <td>${p.stockQuantity}</td>
      <td>
        <button type="button" onclick="editPart(${p.id}, '${p.name}', '${p.partNumber}', ${p.purchasePrice}, ${p.sellingPrice}, ${p.stockQuantity})">Edit</button>
        <button type="button" onclick="deletePart(${p.id})">Delete</button>
      </td>
    </tr>
  `).join("");
}

async function createPart(event) {
  event.preventDefault();
  const form = event.target;
  try {
    await request("/Parts", {
      method: "POST",
      body: JSON.stringify({
        name: form.name.value,
        partNumber: form.partNumber.value,
        purchasePrice: Number(form.purchasePrice.value),
        sellingPrice: Number(form.sellingPrice.value),
        stockQuantity: Number(form.stockQuantity.value)
      })
    });
    showMessage("Part added.");
    form.reset();
    loadParts();
  } catch (err) {
    showMessage(err.message, true);
  }
}

async function deletePart(id) {
  if (!confirm("Delete this part?")) return;
  try {
    await request(`/Parts/${id}`, { method: "DELETE" });
    showMessage("Part deleted.");
    loadParts();
  } catch (err) {
    showMessage(err.message, true);
  }
}

function editPart(id, name, partNumber, purchasePrice, sellingPrice, stockQuantity) {
  const form = document.getElementById("createPartForm");
  form.name.value = name;
  form.partNumber.value = partNumber;
  form.purchasePrice.value = purchasePrice;
  form.sellingPrice.value = sellingPrice;
  form.stockQuantity.value = stockQuantity;

  // Change submit to update
  form.onsubmit = async (e) => {
    e.preventDefault();
    try {
      await request(`/Parts/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          id,
          name: form.name.value,
          partNumber: form.partNumber.value,
          purchasePrice: Number(form.purchasePrice.value),
          sellingPrice: Number(form.sellingPrice.value),
          stockQuantity: Number(form.stockQuantity.value)
        })
      });
      showMessage("Part updated.");
      form.onsubmit = createPart;
      form.querySelector("button[type=submit]").textContent = "Add Part";
      form.reset();
      loadParts();
    } catch (err) {
      showMessage(err.message, true);
    }
  };
  form.querySelector("button[type=submit]").textContent = "Update Part";
  document.getElementById("partsSection").scrollIntoView({ behavior: "smooth" });
}

// ─── VENDORS ──────────────────────────────────────────────────────────────────
let allVendors = [];

async function loadVendors() {
  try {
    allVendors = await request("/Vendors");
    renderVendorsTable();
    populateVendorSelect();

    // Update stats
    const vendorsCount = allVendors.length;
    const sidebarVendors = document.getElementById("sidebarVendorsCount");
    if (sidebarVendors) sidebarVendors.textContent = vendorsCount;
    const dashVendors = document.getElementById("dashboardVendors");
    if (dashVendors) dashVendors.textContent = `${vendorsCount} active`;
  } catch (err) {
    showMessage(err.message, true);
  }
}

function renderVendorsTable() {
  const tbody = document.getElementById("vendorsTable");
  tbody.innerHTML = allVendors.map(v => `
    <tr>
      <td>${v.name}</td>
      <td>${v.contact}</td>
      <td>${v.address}</td>
      <td>
        <button type="button" onclick="editVendor(${v.id}, '${v.name}', '${v.contact}', '${v.address}')">Edit</button>
        <button type="button" onclick="deleteVendor(${v.id})">Delete</button>
      </td>
    </tr>
  `).join("");
}

function populateVendorSelect() {
  const select = document.getElementById("vendorSelect");
  const current = select.value;
  select.innerHTML = `<option value="">Select vendor...</option>` +
    allVendors.map(v => `<option value="${v.id}" ${v.id == current ? 'selected' : ''}>${v.name}</option>`).join("");
}

async function createVendor(event) {
  event.preventDefault();
  const form = event.target;
  try {
    await request("/Vendors", {
      method: "POST",
      body: JSON.stringify({
        name: form.name.value,
        contact: form.contact.value,
        address: form.address.value
      })
    });
    showMessage("Vendor added.");
    form.reset();
    loadVendors();
  } catch (err) {
    showMessage(err.message, true);
  }
}

async function deleteVendor(id) {
  if (!confirm("Delete this vendor?")) return;
  try {
    await request(`/Vendors/${id}`, { method: "DELETE" });
    showMessage("Vendor deleted.");
    loadVendors();
  } catch (err) {
    showMessage(err.message, true);
  }
}

function editVendor(id, name, contact, address) {
  const form = document.getElementById("createVendorForm");
  form.name.value = name;
  form.contact.value = contact;
  form.address.value = address;

  form.onsubmit = async (e) => {
    e.preventDefault();
    try {
      await request(`/Vendors/${id}`, {
        method: "PUT",
        body: JSON.stringify({ id, name: form.name.value, contact: form.contact.value, address: form.address.value })
      });
      showMessage("Vendor updated.");
      form.onsubmit = createVendor;
      form.querySelector("button[type=submit]").textContent = "Add Vendor";
      form.reset();
      loadVendors();
    } catch (err) {
      showMessage(err.message, true);
    }
  };
  form.querySelector("button[type=submit]").textContent = "Update Vendor";
}

// ─── PURCHASE INVOICES ────────────────────────────────────────────────────────
function populatePartSelects() {
  document.querySelectorAll(".part-select").forEach(select => {
    const current = select.value;
    select.innerHTML = `<option value="">Select part...</option>` +
      allParts.map(p => `<option value="${p.id}" ${p.id == current ? 'selected' : ''}>${p.name} (Stock: ${p.stockQuantity})</option>`).join("");
  });
}

function addPurchaseRow() {
  const row = document.createElement("div");
  row.className = "purchase-item-row";
  row.style = "display:grid;grid-template-columns:2fr 1fr auto;gap:10px;margin-bottom:8px;";
  row.innerHTML = `
    <select class="part-select">
      <option value="">Select part...</option>
      ${allParts.map(p => `<option value="${p.id}">${p.name} (Stock: ${p.stockQuantity})</option>`).join("")}
    </select>
    <input type="number" class="item-qty" placeholder="Quantity" min="1" value="1" />
    <button type="button" onclick="removePurchaseRow(this)">×</button>
  `;
  document.getElementById("purchaseItems").appendChild(row);
}

function removePurchaseRow(btn) {
  const rows = document.querySelectorAll(".purchase-item-row");
  if (rows.length > 1) btn.parentElement.remove();
}

async function createPurchaseInvoice(event) {
  event.preventDefault();
  const vendorId = document.getElementById("vendorSelect").value;
  if (!vendorId) return showMessage("Select a vendor", true);

  const rows = document.querySelectorAll(".purchase-item-row");
  const items = [];
  for (const row of rows) {
    const partId = row.querySelector(".part-select").value;
    const quantity = Number(row.querySelector(".item-qty").value);
    if (!partId || quantity < 1) return showMessage("Fill all purchase item fields", true);
    items.push({ partId: Number(partId), quantity });
  }

  try {
    await request("/Purchases", {
      method: "POST",
      body: JSON.stringify({ vendorId: Number(vendorId), items })
    });
    showMessage("Purchase invoice created. Stock updated.");
    document.getElementById("purchaseInvoiceForm").reset();
    populateVendorSelect();
    loadParts();
    loadPurchaseInvoices();
    loadLowStockAlerts();
  } catch (err) {
    showMessage(err.message, true);
  }
}

async function loadPurchaseInvoices() {
  try {
    const invoices = await request("/Purchases");
    const tbody = document.getElementById("purchaseTable");
    tbody.innerHTML = invoices.map(inv => `
      <tr>
        <td>${inv.id}</td>
        <td>${inv.vendor?.name || 'N/A'}</td>
        <td>${new Date(inv.date).toLocaleDateString()}</td>
        <td>${inv.items?.map(i => `${i.part?.name || 'Part'} x${i.quantity}`).join(", ") || ''}</td>
      </tr>
    `).join("");
  } catch (err) {
    showMessage(err.message, true);
  }
}

async function updateStaffRole(id, role) {
  try {
    await request(`/Admin/staff/${id}/role`, {
      method: "PUT",
      body: JSON.stringify({ role })
    });
    showMessage("Staff role updated.");
    loadStaff();
  } catch (err) {
    showMessage(err.message, true);
  }
}
window.updateStaffRole = updateStaffRole;
