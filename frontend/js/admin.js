document.addEventListener("DOMContentLoaded", () => {
  requireRole("Admin");
  document.getElementById("logoutBtn").addEventListener("click", logout);
  document.getElementById("adminWelcome").textContent = `Welcome, ${getUsername() || 'Admin'}`;
  document.getElementById("loadReportBtn").addEventListener("click", () => loadFinancialReport(document.getElementById("reportType").value));

  loadFinancialReport("daily");
  loadLowStockAlerts();
});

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
    const period = type === "daily" ? new Date(row.date).toLocaleDateString() : type === "monthly" ? `${row.month}/${row.year}` : row.year;
    return `
      <tr>
        <td>${period}</td>
        <td>${row.count}</td>
        <td>Rs. ${row.totalSales}</td>
        <td>Rs. ${row.totalPaid}</td>
      </tr>
    `;
  }).join("");

  const totalSales = data.reduce((sum, item) => sum + Number(item.totalSales || 0), 0);
  const totalPaid = data.reduce((sum, item) => sum + Number(item.totalPaid || 0), 0);
  document.getElementById("reportCount").textContent = data.length;
  document.getElementById("reportSales").textContent = `Rs. ${totalSales}`;
  document.getElementById("reportPaid").textContent = `Rs. ${totalPaid}`;
}

async function loadLowStockAlerts() {
  try {
    const alerts = await request("/Notifications/low-stock");
    const container = document.getElementById("lowStockAlerts");
    if (!alerts.length) {
      container.innerHTML = "<p>No low stock items right now.</p>";
      return;
    }
    container.innerHTML = `<ul>${alerts.map(item => `<li>${item}</li>`).join("")}</ul>`;
  } catch (err) {
    showMessage(err.message, true);
  }
}
