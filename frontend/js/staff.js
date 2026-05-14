let selectedCustomer = null;
let cart = [];

document.addEventListener("DOMContentLoaded", () => {
  requireRole("Staff");
  document.getElementById("logoutBtn").addEventListener("click", logout);
  document.getElementById("staffWelcome").textContent = `Welcome, ${getUsername() || 'Staff'}`;
  document.getElementById("customerSearchBtn").addEventListener("click", searchCustomers);
  document.getElementById("processSaleBtn").addEventListener("click", processSale);
  document.getElementById("loadSummaryBtn").addEventListener("click", loadCustomerSummary);

  loadParts();
  loadCustomerSummary();
});

async function loadParts() {
  try {
    const parts = await request("/Parts");
    const tbody = document.getElementById("partsTable");
    tbody.innerHTML = parts.map(part => `
      <tr>
        <td>${part.name}</td>
        <td>Rs. ${part.sellingPrice}</td>
        <td>${part.stockQuantity}</td>
        <td><button type="button" onclick="addToCart(${part.id}, '${part.name}', ${part.sellingPrice})">Add</button></td>
      </tr>
    `).join("");
  } catch (err) {
    showMessage(err.message, true);
  }
}

async function searchCustomers() {
  const query = document.getElementById("customerSearch").value.trim();
  if (!query) return showMessage("Enter a search term first", true);

  try {
    const results = await request(`/Customers/search?query=${encodeURIComponent(query)}`);
    if (!results.length) {
      return showMessage("Customer not found", true);
    }

    selectedCustomer = results[0];
    document.getElementById("customerInfo").innerHTML = `
      <p><strong>Name:</strong> ${selectedCustomer.fullName}</p>
      <p><strong>Phone:</strong> ${selectedCustomer.phone}</p>
      <p><strong>Email:</strong> ${selectedCustomer.email || 'N/A'}</p>
      <p><strong>Customer ID:</strong> ${selectedCustomer.id}</p>
    `;
    document.getElementById("selectedCustomer").style.display = "block";
    document.getElementById("selectedCustomer").innerHTML = `<strong>Selected:</strong> ${selectedCustomer.fullName} (ID: ${selectedCustomer.id})`;
  } catch (err) {
    showMessage(err.message, true);
  }
}

function addToCart(partId, name, price) {
  const existing = cart.find(item => item.partId === partId);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ partId, name, price, quantity: 1 });
  }
  renderCart();
}

function renderCart() {
  const list = document.getElementById("cartItems");
  list.innerHTML = cart.map(item => `
    <li class="cart-item">
      <span>${item.name} x ${item.quantity}</span>
      <span>Rs. ${item.price * item.quantity} <button type="button" onclick="removeFromCart(${item.partId})">×</button></span>
    </li>
  `).join("");

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = subtotal > 5000 ? subtotal * 0.10 : 0;
  const total = subtotal - discount;

  document.getElementById("cartSubtotal").textContent = `Rs. ${subtotal}`;
  document.getElementById("cartDiscount").textContent = `Rs. ${discount}`;
  document.getElementById("cartTotal").textContent = `Rs. ${total}`;
}

function removeFromCart(partId) {
  cart = cart.filter(item => item.partId !== partId);
  renderCart();
}

async function processSale() {
  if (!selectedCustomer) return showMessage("Select a customer first", true);
  if (!cart.length) return showMessage("Add parts to the cart", true);

  const paidAmount = Number(document.getElementById("paidAmount").value || 0);

  try {
    const payload = {
      customerId: selectedCustomer.id,
      paidAmount,
      items: cart.map(item => ({ partId: item.partId, quantity: item.quantity }))
    };

    const result = await request("/Sales", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    showMessage(`Invoice created with ID ${result.id}`);
    cart = [];
    renderCart();
    document.getElementById("paidAmount").value = "";
    loadParts();
  } catch (err) {
    showMessage(err.message, true);
  }
}

async function loadCustomerSummary() {
  try {
    const summary = await request("/Reports/customer-summary");
    document.getElementById("topSpenders").innerHTML = summary.topSpenders.slice(0, 5).map(item => `
      <li>${item.fullName} - Rs. ${item.totalSpent}</li>
    `).join("");
    document.getElementById("regularCustomers").innerHTML = summary.regularCustomers.slice(0, 5).map(item => `
      <li>${item.fullName} - ${item.invoiceCount + item.appointmentCount} interactions</li>
    `).join("");
    document.getElementById("pendingCredits").innerHTML = summary.pendingCredits.slice(0, 5).map(item => `
      <li>${item.customerName} - Rs. ${item.creditAmount}</li>
    `).join("");
  } catch (err) {
    showMessage(err.message, true);
  }
}
