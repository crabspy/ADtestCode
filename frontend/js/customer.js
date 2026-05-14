let profile = null;

document.addEventListener("DOMContentLoaded", () => {
  requireRole("Customer");
  document.getElementById("logoutBtn").addEventListener("click", logout);
  document.getElementById("customerWelcome").textContent = `Welcome, ${getUsername() || 'Customer'}`;

  document.getElementById("updateProfileForm").addEventListener("submit", updateProfile);
  document.getElementById("appointmentForm").addEventListener("submit", submitAppointment);
  document.getElementById("partRequestForm").addEventListener("submit", submitPartRequest);
  document.getElementById("reviewForm").addEventListener("submit", submitReview);

  loadProfile();
  loadHistory();
});

async function loadProfile() {
  try {
    profile = await request("/customer-profile/profile");
    document.getElementById("profileInfo").innerHTML = `
      <p><strong>Name:</strong> ${profile.fullName}</p>
      <p><strong>Phone:</strong> ${profile.phone}</p>
      <p><strong>Email:</strong> ${profile.email || 'N/A'}</p>
      <p><strong>Address:</strong> ${profile.address || 'N/A'}</p>
      <p><strong>Customer ID:</strong> ${profile.id}</p>
    `;
    const updateForm = document.getElementById("updateProfileForm");
    updateForm.fullName.value = profile.fullName;
    updateForm.phone.value = profile.phone;
    updateForm.address.value = profile.address || "";
  } catch (err) {
    showMessage(err.message, true);
  }
}

async function loadHistory() {
  try {
    const history = await request("/customer-profile/history");
    const container = document.getElementById("historyDetails");
    container.innerHTML = `
      <div>
        <h3>Purchases</h3>
        <ul>${history.purchases.length ? history.purchases.map(p => `<li>${new Date(p.invoiceDate).toLocaleDateString()} - Rs. ${p.totalAmount}</li>`).join("") : '<li>No purchases yet.</li>'}</ul>
      </div>
      <div>
        <h3>Appointments</h3>
        <ul>${history.appointments.length ? history.appointments.map(a => `<li>${new Date(a.appointmentDate).toLocaleString()} - ${a.serviceReason} (${a.status})</li>`).join("") : '<li>No appointments yet.</li>'}</ul>
      </div>
      <div>
        <h3>Reviews</h3>
        <ul>${history.reviews.length ? history.reviews.map(r => `<li>Rating ${r.rating}: ${r.comment}</li>`).join("") : '<li>No reviews yet.</li>'}</ul>
      </div>
    `;
  } catch (err) {
    showMessage(err.message, true);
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
    showMessage("Profile updated successfully.");
    loadProfile();
  } catch (err) {
    showMessage(err.message, true);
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
    showMessage("Appointment booked successfully.");
    form.reset();
    loadHistory();
  } catch (err) {
    showMessage(err.message, true);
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
    showMessage("Part request submitted.");
    form.reset();
    loadHistory();
  } catch (err) {
    showMessage(err.message, true);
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
    showMessage("Review submitted successfully.");
    form.reset();
    loadHistory();
  } catch (err) {
    showMessage(err.message, true);
  }
}
