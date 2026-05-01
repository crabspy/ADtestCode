const API_BASE = "/api";
const message = document.getElementById("message");

let posCart = [];

function showMessage(text, isError = false) {
  message.textContent = text;
  message.style.background = isError ? "#b42318" : "#172033";
  message.classList.add("show");
  setTimeout(() => message.classList.remove("show"), 3500);
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Request failed: ${response.status}`);
  }
  return response.status === 204 ? null : response.json();
}

function formToObject(form) {
  return Object.fromEntries(new FormData(form).entries());
}

// --- DASHBOARD NAVIGATION ---

function showView(viewId, event) {
  if (event) event.preventDefault();
  
  try {
    // Update nav links
    document.querySelectorAll('.nav-link').forEach(link => {
      const isMatch = link.getAttribute('onclick')?.includes(`'${viewId}'`);
      link.classList.toggle('active', isMatch);
    });

    // Update views
    document.querySelectorAll('.view-section').forEach(section => {
      section.classList.toggle('active', section.id === `view-${viewId}`);
    });

    // Update title
    const titles = {
      overview: 'Dashboard Overview',
      customers: 'Customer Management',
      pos: 'Point of Sale',
      services: 'Service Center',
      reports: 'Financial Reports',
      invoices: 'Invoice History',
      profile: 'My Profile & History'
    };
    const titleEl = document.getElementById('view-title');
    if (titleEl) titleEl.textContent = titles[viewId] || 'Dashboard';

    // Specific view init
    if (viewId === 'overview') updateDashboardStats();
    if (viewId === 'pos') loadPosParts();
    if (viewId === 'invoices') loadAllInvoices();
    if (viewId === 'reports') { refreshOriginalReports(); getFinance('daily'); }

    // Save current view to remember after refresh
    localStorage.setItem('lastView', viewId);
  } catch (err) {
    console.error("Navigation error:", err);
  }
}

async function loadAllInvoices() {
  try {
    const sales = await request("/Sales");
    const tbody = document.getElementById("allInvoicesTable");
    if (!tbody) return;
    
    tbody.innerHTML = sales.map(s => `
      <tr>
        <td>#${s.id}</td>
        <td>${new Date(s.invoiceDate).toLocaleString()}</td>
        <td>${s.customerId}</td>
        <td>Rs. ${s.totalAmount}</td>
        <td>Rs. ${s.paidAmount}</td>
      </tr>
    `).join("") || "<tr><td colspan='5' style='text-align:center;'>No invoices found</td></tr>";
  } catch (err) {
    console.error("Error loading invoices:", err);
  }
}

// --- STATS & DASHBOARD ---

async function updateDashboardStats() {
  try {
    const [customers, reports] = await Promise.all([
        request("/Customers"),
        request("/Reports/financial?type=daily")
    ]);
    
    document.getElementById("stat-cust-count").textContent = customers.length;
    document.getElementById("stat-daily-sales").textContent = `Rs. ${reports[0]?.totalSales || 0}`;
    
    // Recent Sales
    const sales = await request("/Sales");
    document.getElementById("recentSalesList").innerHTML = sales.slice(-5).reverse().map(s => `
      <tr>
        <td>#${s.id}</td>
        <td>Cust #${s.customerId}</td>
        <td>Rs. ${s.totalAmount}</td>
      </tr>
    `).join("") || "<tr><td colspan='3'>No sales today</td></tr>";

    // Recent Appts
    const appts = await request("/customer-services/appointments");
    document.getElementById("stat-appt-count").textContent = appts.filter(a => new Date(a.appointmentDate).toDateString() === new Date().toDateString()).length;
    
    document.getElementById("appointmentsList").innerHTML = appts.slice(-5).reverse().map(a => `<li>${a.customer?.fullName || "Cust#"+a.customerId} - ${new Date(a.appointmentDate).toLocaleDateString()}</li>`).join("");
  } catch (err) {
    console.error(err);
  }
}

// --- ORIGINAL FEATURES ---

async function loadCustomers() {
  const customers = await request("/Customers");
  renderCustomersTable(customers);
}

function renderCustomersTable(customers) {
  const tbody = document.getElementById("customersTable");
  if (!tbody) return;
  tbody.innerHTML = customers.map(c => `
    <tr>
      <td>${c.id}</td>
      <td>${c.fullName}</td>
      <td>${c.phone}</td>
      <td>${c.email || ""}</td>
      <td>${c.vehicles?.[0]?.vehicleNumber || "N/A"}</td>
    </tr>
  `).join("");
}

async function searchAll() {
  const query = document.getElementById("searchInput").value;
  if (!query) return loadCustomers();
  const results = await request(`/Customers/search?query=${encodeURIComponent(query)}`);
  renderCustomersTable(results);
}

async function refreshOriginalReports() {
  const report = await request("/Reports/customer-summary");
  document.getElementById("topSpenders").innerHTML = report.topSpenders?.map(x => `<li>${x.fullName} - Rs. ${x.totalSpent}</li>`).join("") || "<li>No data</li>";
  document.getElementById("regularCustomers").innerHTML = report.regularCustomers?.map(x => `<li>${x.fullName}</li>`).join("") || "<li>No data</li>";
  document.getElementById("pendingCredits").innerHTML = report.pendingCredits?.map(x => `<li>${x.customerName} - Rs. ${x.creditAmount}</li>`).join("") || "<li>No data</li>";
}

// --- NEW FEATURES (POS / FINANCE / PROFILE) ---

async function loadPosParts() {
  try {
    const parts = await request("/Parts");
    const query = document.getElementById("posPartSearch")?.value.toLowerCase() || "";
    const filtered = parts.filter(p => p.name.toLowerCase().includes(query));
    const tbody = document.getElementById("posPartsTable");
    if (!tbody) return;
    
    tbody.innerHTML = filtered.map(p => `
      <tr>
        <td>${p.name}</td>
        <td>Rs. ${p.sellingPrice}</td>
        <td>${p.stockQuantity}</td>
        <td><button onclick="addToPosCart(${p.id}, '${p.name}', ${p.sellingPrice})">Add</button></td>
      </tr>
    `).join("");
  } catch (err) {
    console.error(err);
  }
}

function addToPosCart(id, name, price) {
  const item = posCart.find(i => i.partId === id);
  if (item) {
    item.quantity++;
  } else {
    posCart.push({ partId: id, name: name, price: price, quantity: 1 });
  }
  renderPosCart();
  showMessage(`Added ${name} to cart`);
}

function renderPosCart() {
  const list = document.getElementById("posCartItems");
  if (!list) return;
  
  list.innerHTML = posCart.map(i => `
    <li>
      <span>${i.name} x ${i.quantity}</span> 
      <span>Rs. ${i.price * i.quantity}</span>
    </li>
  `).join("");
  
  const subtotal = posCart.reduce((acc, i) => acc + (i.price * i.quantity), 0);
  const discount = subtotal > 5000 ? subtotal * 0.10 : 0;
  
  const subEl = document.getElementById("posSubtotal");
  const discEl = document.getElementById("posDiscount");
  const totEl = document.getElementById("posTotal");
  
  if (subEl) subEl.textContent = `Rs. ${subtotal}`;
  if (discEl) discEl.textContent = `Rs. ${discount}`;
  if (totEl) totEl.textContent = `Rs. ${subtotal - discount}`;
}

async function submitPosSale() {
  const custId = document.getElementById("posCustomerId").value;
  const paid = document.getElementById("posPaidAmount").value;
  
  if (posCart.length === 0) return showMessage("Please add parts to the cart first!", true);
  if (!custId) return showMessage("Please enter a valid Customer ID!", true);
  
  try {
    const data = { 
      customerId: Number(custId), 
      paidAmount: Number(paid || 0), 
      items: posCart.map(i => ({ partId: i.partId, quantity: i.quantity })) 
    };
    
    await request("/Sales", { method: "POST", body: JSON.stringify(data) });
    showMessage("Invoice Created Successfully!");
    
    // Clear and Refresh
    posCart = []; 
    renderPosCart(); 
    loadPosParts(); 
    updateDashboardStats();
    document.getElementById("posCustomerId").value = "";
    document.getElementById("posPaidAmount").value = "";
  } catch (err) { 
    showMessage("Error: " + err.message, true); 
  }
}

async function getFinance(type) {
  const data = await request(`/Reports/financial?type=${type}`);
  document.getElementById("financeTableBody").innerHTML = data.map(r => `
    <tr>
      <td>${r.date ? new Date(r.date).toLocaleDateString() : (r.month ? r.month + "/" + r.year : r.year)}</td>
      <td>${r.count}</td>
      <td>Rs. ${r.totalSales}</td>
      <td>Rs. ${r.totalPaid}</td>
    </tr>
  `).join("") || "<tr><td colspan='4'>No data for this period</td></tr>";
}

async function viewMyHistory() {
  const id = document.getElementById("myCustId").value;
  if (!id) return;
  try {
    const history = await request(`/Customers/${id}/history`);
    document.getElementById("myHistoryArea").style.display = "grid";
    document.getElementById("myPurchasesList").innerHTML = history.purchases.map(p => `<li>${new Date(p.invoiceDate).toLocaleDateString()} - Rs. ${p.totalAmount}</li>`).join("") || "<li>No purchases</li>";
    document.getElementById("myApptsList").innerHTML = history.appointments.map(a => `<li>${new Date(a.appointmentDate).toLocaleDateString()} - ${a.serviceReason}</li>`).join("") || "<li>No appointments</li>";
  } catch (err) { showMessage("Not found", true); }
}

// --- FORM HANDLERS ---

async function handleForm(e, path) {
  e.preventDefault();
  try {
    const data = formToObject(e.target);
    const numFields = ['year', 'mileage', 'customerId', 'vehicleId', 'rating'];
    numFields.forEach(f => { if(data[f]) data[f] = Number(data[f]); });
    
    await request(path, { method: "POST", body: JSON.stringify(data) });
    showMessage("Success!");
    e.target.reset();
    if (path === "/Customers") loadCustomers();
    updateDashboardStats();
  } catch (err) { showMessage(err.message, true); }
}

// --- EVENTS ---

document.getElementById("customerForm")?.addEventListener("submit", e => handleForm(e, "/Customers"));
document.getElementById("appointmentForm")?.addEventListener("submit", e => handleForm(e, "/customer-services/appointments"));
document.getElementById("partRequestForm")?.addEventListener("submit", e => handleForm(e, "/customer-services/part-requests"));
document.getElementById("reviewForm")?.addEventListener("submit", e => handleForm(e, "/customer-services/reviews"));

document.getElementById("searchBtn")?.addEventListener("click", searchAll);
document.getElementById("reloadBtn")?.addEventListener("click", loadCustomers);
document.getElementById("loadReportsBtn")?.addEventListener("click", refreshOriginalReports);
document.getElementById("posPartSearch")?.addEventListener("input", loadPosParts);

window.onload = () => {
  const lastView = localStorage.getItem('lastView') || 'overview';
  showView(lastView);
  loadCustomers();
};