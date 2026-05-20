let profile = null;
let historyData = null;

document.addEventListener("DOMContentLoaded", () => {
  requireRole("Customer");
  
  // Profile menu
  const profileMenuBtn = document.getElementById("profileMenuBtn");
  const profileMenuDropdown = document.getElementById("profileMenuDropdown");
  const editProfileMenuBtn = document.getElementById("editProfileMenuBtn");
  const logoutMenuBtn = document.getElementById("logoutMenuBtn");
  const editProfileModal = document.getElementById("editProfileModal");
  const closeEditModal = document.getElementById("closeEditModal");
  
  // Profile menu toggle
  profileMenuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    profileMenuDropdown.classList.toggle("show");
  });
  
  // Close menu when clicking outside
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".navbar-right")) {
      profileMenuDropdown.classList.remove("show");
    }
  });
  
  // Edit profile
  editProfileMenuBtn.addEventListener("click", () => {
    profileMenuDropdown.classList.remove("show");
    editProfileModal.classList.add("show");
  });
  
  // Close modal
  closeEditModal.addEventListener("click", () => {
    editProfileModal.classList.remove("show");
  });
  
  editProfileModal.addEventListener("click", (e) => {
    if (e.target === editProfileModal) {
      editProfileModal.classList.remove("show");
    }
  });
  
  // Edit tabs
  const editTabBtns = document.querySelectorAll(".edit-tab-btn");
  editTabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const tab = btn.getAttribute("data-tab");
      switchEditTab(tab);
    });
  });
  
  // Logout
  logoutMenuBtn.addEventListener("click", logout);
  
  // Forms
  document.getElementById("editProfileForm").addEventListener("submit", updateProfile);
  document.getElementById("changePasswordForm").addEventListener("submit", changePassword);
  document.getElementById("appointmentForm").addEventListener("submit", submitAppointment);
  document.getElementById("partRequestForm").addEventListener("submit", submitPartRequest);
  document.getElementById("reviewForm").addEventListener("submit", submitReview);
  
  // Sidebar navigation - show only selected section
  const navLinks = document.querySelectorAll(".nav-link");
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
  document.getElementById("dashboardSection").classList.add("active");

  const vehicleModal = document.getElementById("vehicleModal");
  const closeVehicleModal = document.getElementById("closeVehicleModal");
  
  closeVehicleModal.addEventListener("click", () => {
    vehicleModal.classList.remove("show");
  });
  
  vehicleModal.addEventListener("click", (e) => {
    if (e.target === vehicleModal) {
      vehicleModal.classList.remove("show");
    }
  });

  document.getElementById("vehicleForm").addEventListener("submit", submitVehicleForm);

  loadProfile();
  loadHistory();
});

function switchEditTab(tabName) {
  document.querySelectorAll(".edit-tab-content").forEach(tab => {
    tab.classList.remove("active");
  });
  document.querySelectorAll(".edit-tab-btn").forEach(btn => {
    btn.classList.remove("active");
  });
  
  document.getElementById(`${tabName}-tab`).classList.add("active");
  document.querySelector(`[data-tab="${tabName}"]`).classList.add("active");
}

async function loadProfile() {
  try {
    profile = await request("/customer-profile/profile");
    
    // Update menu
    document.getElementById("profileMenuName").textContent = profile.fullName;
    document.getElementById("profileMenuEmail").textContent = profile.email || "N/A";
    
    // Update welcome name
    document.getElementById("welcomeName").textContent = `Welcome Back, ${profile.fullName}!`;
    
    // Fill form
    document.getElementById("editProfileForm").fullName.value = profile.fullName;
    document.getElementById("editProfileForm").phone.value = profile.phone;
    document.getElementById("editProfileForm").address.value = profile.address || "";
    document.getElementById("editProfileForm").email.value = profile.email || "";

    // Render vehicles (Feature 12)
    renderVehiclesTable(profile.vehicles || []);
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function loadHistory() {
  try {
    historyData = await request("/customer-profile/history");
    
    // Update sidebar stats
    document.getElementById("sidebarAppointments").textContent = historyData.appointments?.length || 0;
    document.getElementById("sidebarPurchases").textContent = historyData.purchases?.length || 0;
    
    // Update dashboard counts
    document.getElementById("appointmentCountDisplay").textContent = `${historyData.appointments?.length || 0} booked`;
    document.getElementById("purchaseCountDisplay").textContent = `${historyData.purchases?.length || 0} transactions`;
    document.getElementById("reviewCountDisplay").textContent = `${historyData.reviews?.length || 0} submitted`;
    
    // History details
    const container = document.getElementById("historyDetails");
    container.innerHTML = `
      <div class="history-section">
        <h3>📊 Purchases (${historyData.purchases?.length || 0})</h3>
        <div class="history-list">
          ${historyData.purchases && historyData.purchases.length ? historyData.purchases.map(p => `
            <div class="history-item" style="grid-template-columns: 100px 1fr auto;">
              <span class="history-date">${new Date(p.invoiceDate).toLocaleDateString()}</span>
              <span class="history-desc">
                Invoice #${p.id}
                ${p.discountAmount > 0 ? `<span class="badge-success" style="font-size: 11px; padding: 3px 8px; border-radius: 4px; color: white; background: #48a868; margin-left: 10px; display: inline-block; font-weight: 600;">10% Loyalty Discount Applied (-Rs. ${p.discountAmount.toFixed(2)})</span>` : ''}
              </span>
              <span class="history-amount">Rs. ${p.totalAmount}</span>
            </div>
          `).join("") : '<p class="no-data">No purchases yet.</p>'}
        </div>
      </div>
      <div class="history-section">
        <h3>📅 Appointments (${historyData.appointments?.length || 0})</h3>
        <div class="history-list">
          ${historyData.appointments && historyData.appointments.length ? historyData.appointments.map(a => `
            <div class="history-item">
              <span class="history-date">${new Date(a.appointmentDate).toLocaleString()}</span>
              <span class="history-desc">${a.serviceReason}</span>
              <span class="history-status">${a.status}</span>
            </div>
          `).join("") : '<p class="no-data">No appointments yet.</p>'}
        </div>
      </div>
      <div class="history-section">
        <h3>⭐ Reviews (${historyData.reviews?.length || 0})</h3>
        <div class="history-list">
          ${historyData.reviews && historyData.reviews.length ? historyData.reviews.map(r => `
            <div class="history-item">
              <span class="history-rating">Rating: ${r.rating}/5</span>
              <span class="history-comment">${r.comment}</span>
            </div>
          `).join("") : '<p class="no-data">No reviews yet.</p>'}
        </div>
      </div>
    `;
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function updateProfile(event) {
  event.preventDefault();
  try {
    const form = event.target;
    await request("/customer-profile/profile", {
      method: "PUT",
      body: JSON.stringify({
        fullName: form.fullName.value,
        phone: form.phone.value,
        address: form.address.value
      })
    });
    showToast("✅ Profile updated successfully!", "success");
    document.getElementById("editProfileModal").classList.remove("show");
    loadProfile();
    loadHistory();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function changePassword(event) {
  event.preventDefault();
  try {
    const form = event.target;
    const newPassword = form.newPassword.value;
    const confirmPassword = form.confirmPassword.value;
    
    if (newPassword !== confirmPassword) {
      showToast("❌ Passwords do not match!", "error");
      return;
    }
    
    if (newPassword.length < 6) {
      showToast("❌ Password must be at least 6 characters long", "error");
      return;
    }
    
    await request("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({
        currentPassword: form.currentPassword.value,
        newPassword: newPassword
      })
    });
    
    showToast("✅ Password changed successfully!", "success");
    form.reset();
    document.getElementById("editProfileModal").classList.remove("show");
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function submitAppointment(event) {
  event.preventDefault();
  try {
    const form = event.target;
    await request("/customer-services/appointments", {
      method: "POST",
      body: JSON.stringify({
        customerId: profile.id,
        vehicleId: Number(form.vehicleId.value) || null,
        appointmentDate: new Date(form.appointmentDate.value).toISOString(),
        serviceReason: form.serviceReason.value
      })
    });
    showToast("✅ Appointment booked successfully!", "success");
    form.reset();
    loadHistory();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function submitPartRequest(event) {
  event.preventDefault();
  try {
    const form = event.target;
    await request("/customer-services/part-requests", {
      method: "POST",
      body: JSON.stringify({
        customerId: profile.id,
        partName: form.partName.value,
        notes: form.notes.value
      })
    });
    showToast("✅ Part request submitted successfully!", "success");
    form.reset();
    loadHistory();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function submitReview(event) {
  event.preventDefault();
  try {
    const form = event.target;
    await request("/customer-services/reviews", {
      method: "POST",
      body: JSON.stringify({
        customerId: profile.id,
        rating: Number(form.rating.value),
        comment: form.comment.value
      })
    });
    showToast("✅ Review submitted successfully!", "success");
    form.reset();
    loadHistory();
  } catch (err) {
    showToast(err.message, "error");
  }
}

function showToast(message, type = "info") {
  const toastContainer = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  
  toastContainer.appendChild(toast);
  
  setTimeout(() => toast.classList.add("show"), 10);
  
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderVehiclesTable(vehicles) {
  const tbody = document.getElementById("myVehiclesTable");
  if (!vehicles || !vehicles.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state" style="padding: 20px; text-align: center; color: #888;">No vehicles registered yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = vehicles.map(v => `
    <tr style="border-bottom: 1px solid #333;">
      <td style="padding: 10px;">${escapeHtml(v.vehicleNumber)}</td>
      <td style="padding: 10px;">${escapeHtml(v.make)}</td>
      <td style="padding: 10px;">${escapeHtml(v.model)}</td>
      <td style="padding: 10px;">${v.year}</td>
      <td style="padding: 10px;">${v.mileage.toLocaleString()} km</td>
      <td style="padding: 10px;">
        <button class="btn btn-ghost btn-sm" onclick="showEditVehicleModal(${v.id}, '${escapeHtml(v.vehicleNumber).replace(/'/g, "\\'")}', '${escapeHtml(v.make).replace(/'/g, "\\'")}', '${escapeHtml(v.model).replace(/'/g, "\\'")}', ${v.year}, ${v.mileage})" style="padding: 4px 8px; font-size: 11px; margin-right: 4px; background: var(--surface2); color: var(--text); border: 1px solid var(--border);">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteVehicle(${v.id})" style="padding: 4px 8px; font-size: 11px; background: #d32f2f; color: white; border: none; border-radius: 4px; cursor: pointer;">Delete</button>
      </td>
    </tr>
  `).join("");
}

function showAddVehicleModal() {
  const form = document.getElementById("vehicleForm");
  form.reset();
  document.getElementById("vehicleIdInput").value = "";
  document.getElementById("vehicleModalTitle").textContent = "Add Vehicle";
  document.getElementById("vehicleModal").classList.add("show");
}

function showEditVehicleModal(id, vehicleNumber, make, model, year, mileage) {
  const form = document.getElementById("vehicleForm");
  document.getElementById("vehicleIdInput").value = id;
  form.vehicleNumber.value = vehicleNumber;
  form.make.value = make;
  form.model.value = model;
  form.year.value = year;
  form.mileage.value = mileage;
  document.getElementById("vehicleModalTitle").textContent = "Edit Vehicle";
  document.getElementById("vehicleModal").classList.add("show");
}

async function submitVehicleForm(event) {
  event.preventDefault();
  const form = event.target;
  const id = document.getElementById("vehicleIdInput").value;
  const isEdit = !!id;

  const data = {
    vehicleNumber: form.vehicleNumber.value,
    make: form.make.value,
    model: form.model.value,
    year: parseInt(form.year.value),
    mileage: parseInt(form.mileage.value)
  };

  try {
    if (isEdit) {
      data.id = parseInt(id);
      data.customerId = profile.id;
      await request(`/customer-profile/vehicles/${id}`, {
        method: "PUT",
        body: JSON.stringify(data)
      });
      showToast("✅ Vehicle updated successfully!", "success");
    } else {
      data.customerId = profile.id;
      await request("/customer-profile/vehicles", {
        method: "POST",
        body: JSON.stringify(data)
      });
      showToast("✅ Vehicle added successfully!", "success");
    }
    document.getElementById("vehicleModal").classList.remove("show");
    loadProfile();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function deleteVehicle(id) {
  if (!confirm("Are you sure you want to delete this vehicle?")) return;
  try {
    await request(`/customer-profile/vehicles/${id}`, {
      method: "DELETE"
    });
    showToast("✅ Vehicle deleted successfully!", "success");
    loadProfile();
  } catch (err) {
    showToast(err.message, "error");
  }
}

window.showAddVehicleModal = showAddVehicleModal;
window.showEditVehicleModal = showEditVehicleModal;
window.deleteVehicle = deleteVehicle;
