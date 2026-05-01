const API_BASE = "http://localhost:5000/api";
const message = document.getElementById("message");

let cart = [];
let selectedCustomer = null;

function showMessage(text, isError = false) {
  message.textContent = text;
  message.style.background = isError ? "var(--danger)" : "var(--success)";
  message.classList.add("show");
  setTimeout(() => message.classList.remove("show"), 3500);
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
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

// Tab Switching
function switchTab(role) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.role-nav button').forEach(b => b.classList.remove('active'));
  
  document.getElementById(role).classList.add('active');
  document.getElementById(`tab-${role}`).classList.add('active');

  if (role === 'admin') loadFinancialReport('daily');
  if (role === 'staff') loadParts();
}

// --- STAFF / POS LOGIC ---

async function loadParts() {
  try {
    const parts = await request("/Parts");
    renderParts(parts);
  } catch (err) {
    console.error(err);
  }
}

async function searchParts() {
  const query = document.getElementById("partSearch").value;
  // If no search endpoint, we just filter locally for simplicity in this demo
  const parts = await request("/Parts");
  const filtered = parts.filter(p => p.name.toLowerCase().includes(query.toLowerCase()));
  renderParts(filtered);
}

function renderParts(parts) {
  const tbody = document.getElementById("partsTable");
  tbody.innerHTML = parts.map(p => `
    <tr>
      <td>${p.name}</td>
      <td>Rs. ${p.sellingPrice}</td>
      <td>${p.stockQuantity}</td>
      <td><button onclick="addToCart(${p.id}, '${p.name}', ${p.sellingPrice})" style="padding: 0.3rem 0.6rem;">Add</button></td>
    </tr>
  `).join("");
}

function addToCart(id, name, price) {
  const existing = cart.find(i => i.partId === id);
  if (existing) {
    existing.quantity++;
  } else {
    cart.push({ partId: id, name, price, quantity: 1 });
  }
  updateCart();
}

function removeFromCart(id) {
  cart = cart.filter(i => i.partId !== id);
  updateCart();
}

function updateCart() {
  const list = document.getElementById("cartItems");
  list.innerHTML = cart.map(i => `
    <li class="cart-item">
      <span>${i.name} x ${i.quantity}</span>
      <span>Rs. ${i.price * i.quantity} <button onclick="removeFromCart(${i.partId})" style="background:transparent; color:var(--danger); padding:0;">&times;</button></span>
    </li>
  `).join("");

  const subtotal = cart.reduce((acc, i) => acc + (i.price * i.quantity), 0);
  const discount = subtotal > 5000 ? subtotal * 0.10 : 0;
  const total = subtotal - discount;

  document.getElementById("cartSubtotal").textContent = `Rs. ${subtotal}`;
  document.getElementById("cartDiscount").textContent = `Rs. ${discount}`;
  document.getElementById("cartTotal").textContent = `Rs. ${total}`;
}

async function searchCustomers() {
  const query = document.getElementById("customerSearch").value;
  try {
    const results = await request(`/Customers/search?query=${query}`);
    if (results.length > 0) {
      selectCustomer(results[0]);
    } else {
      showMessage("No customer found", true);
    }
  } catch (err) {
    showMessage(err.message, true);
  }
}

function selectCustomer(customer) {
  selectedCustomer = customer;
  document.getElementById("selectedCustomerName").textContent = customer.fullName;
  document.getElementById("selectedCustomerPhone").textContent = customer.phone;
  document.getElementById("selectedCustomer").style.display = "block";
}

function deselectCustomer() {
  selectedCustomer = null;
  document.getElementById("selectedCustomer").style.display = "none";
}

async function processSale() {
  if (!selectedCustomer) return showMessage("Please select a customer first", true);
  if (cart.length === 0) return showMessage("Cart is empty", true);

  const paid = Number(document.getElementById("paidAmount").value) || 0;

  try {
    const data = {
      customerId: selectedCustomer.id,
      paidAmount: paid,
      items: cart.map(i => ({ partId: i.partId, quantity: i.quantity }))
    };

    const result = await request("/Sales", {
      method: "POST",
      body: JSON.stringify(data)
    });

    showMessage(`Sale successful! Invoice #${result.id} created.`);
    cart = [];
    updateCart();
    loadParts();
    document.getElementById("paidAmount").value = "";
  } catch (err) {
    showMessage(err.message, true);
  }
}

// --- ADMIN / REPORTS LOGIC ---

async function loadFinancialReport(type) {
  try {
    const data = await request(`/Reports/financial?type=${type}`);
    const tbody = document.getElementById("financialTable");
    
    tbody.innerHTML = data.map(r => `
      <tr>
        <td>${r.date ? new Date(r.date).toLocaleDateString() : (r.month ? `${r.month}/${r.year}` : r.year)}</td>
        <td>${r.count}</td>
        <td>Rs. ${r.totalSales}</td>
        <td>Rs. ${r.totalPaid}</td>
      </tr>
    `).join("");

    if (type === 'daily' && data.length > 0) {
        document.getElementById("dailyTotal").textContent = `Rs. ${data[0].totalSales}`;
    }
    if (type === 'monthly' && data.length > 0) {
        document.getElementById("monthlyTotal").textContent = `Rs. ${data[0].totalSales}`;
    }
  } catch (err) {
    console.error(err);
  }
}

async function loadLowStock() {
    const alerts = await request("/Notifications/low-stock");
    document.getElementById("lowStockCount").textContent = alerts.length;
    if (alerts.length > 0) showMessage(`Low Stock Alert: ${alerts[0]}`);
}

// --- CUSTOMER LOGIC ---

document.getElementById("customerForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    const data = formToObject(e.target);
    data.year = Number(data.year);
    data.mileage = Number(data.mileage);
    
    const result = await request("/Customers", {
      method: "POST",
      body: JSON.stringify(data)
    });
    
    showMessage("Registered successfully! Your ID is " + result.id);
    e.target.reset();
  } catch (err) {
    showMessage(err.message, true);
  }
});

let currentUserId = null;

async function loadMyProfile() {
    const query = document.getElementById("myIdInput").value;
    try {
        const results = await request(`/Customers/search?query=${query}`);
        if (results.length > 0) {
            const user = results[0];
            currentUserId = user.id;
            document.getElementById("myDashboardContent").style.display = "block";
            document.getElementById("myProfileSummary").innerHTML = `
                <p><strong>Name:</strong> ${user.fullName}</p>
                <p><strong>Phone:</strong> ${user.phone}</p>
                <p><strong>Address:</strong> ${user.address || 'N/A'}</p>
            `;
            loadMyHistory();
        } else {
            showMessage("Customer not found", true);
        }
    } catch (err) {
        showMessage(err.message, true);
    }
}

async function loadMyHistory() {
    try {
        const history = await request(`/Customers/${currentUserId}/history`);
        const list = document.getElementById("myHistoryList");
        
        let html = "<h4>Recent Purchases</h4>";
        html += history.purchases.length ? history.purchases.map(p => `
            <li style="margin-bottom:0.5rem; font-size:0.9rem;">
                ${new Date(p.invoiceDate).toLocaleDateString()} - Rs. ${p.totalAmount}
                <div style="color:var(--text-muted); font-size:0.8rem;">${p.items.map(i => i.partName).join(", ")}</div>
            </li>
        `).join("") : "<li>No purchases yet</li>";

        html += "<h4 style='margin-top:1rem;'>Appointments</h4>";
        html += history.appointments.length ? history.appointments.map(a => `
            <li style="font-size:0.9rem;">${new Date(a.appointmentDate).toLocaleString()} - ${a.serviceReason}</li>
        `).join("") : "<li>No appointments yet</li>";

        list.innerHTML = html;
    } catch (err) {
        console.error(err);
    }
}

document.getElementById("appointmentForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (!currentUserId) return showMessage("Please login first", true);

    try {
        const data = formToObject(e.target);
        data.customerId = currentUserId;
        data.appointmentDate = new Date(data.appointmentDate).toISOString();

        await request("/customer-services/appointments", {
            method: "POST",
            body: JSON.stringify(data)
        });

        showMessage("Appointment booked!");
        e.target.reset();
        loadMyHistory();
    } catch (err) {
        showMessage(err.message, true);
    }
});

// Init
loadLowStock();
loadParts();