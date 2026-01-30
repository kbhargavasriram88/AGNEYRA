/* ================= DOM ELEMENTS ================= */
const monthSelect = document.getElementById("monthSelect");
const incomeInput = document.getElementById("incomeInput");
const expenseInput = document.getElementById("expenseInput");
const categoryInput = document.getElementById("categoryInput");
const budgetInput = document.getElementById("budgetInput");
const dateInput = document.getElementById("dateInput");
const noteInput = document.getElementById("noteInput");
const financeForm = document.getElementById("financeForm");
const darkToggle = document.getElementById("darkToggle");

const incomeAmount = document.getElementById("incomeAmount");
const expenseAmount = document.getElementById("expenseAmount");
const savingsAmount = document.getElementById("savingsAmount");
const expenseItems = document.getElementById("expenseItems");
const budgetWarning = document.getElementById("budgetWarning");

/* ================= CONSTANTS ================= */
const months = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
];

const categoryColors = {
  Rent: "#e74c3c",
  Food: "#f1c40f",
  Travel: "#3498db",
  Shopping: "#9b59b6",
  Other: "#1abc9c"
};

/* ================= MONTH DROPDOWN ================= */
months.forEach(month => {
  const option = document.createElement("option");
  option.value = month;
  option.textContent = month;
  monthSelect.appendChild(option);
});

monthSelect.value = months[new Date().getMonth()];

/* ================= STORAGE ================= */
let financeData = JSON.parse(localStorage.getItem("financeData")) || {};

function getMonthData(month) {
  if (!financeData[month]) {
    financeData[month] = {
      income: 0,
      budget: 0,
      expenses: []
    };
  }
  return financeData[month];
}

function saveData() {
  localStorage.setItem("financeData", JSON.stringify(financeData));
}

/* ================= THEME ================= */
function textColor() {
  return document.body.classList.contains("dark") ? "#fff" : "#333";
}

/* ================= CHART HELPERS ================= */
const barCtx = document.getElementById("barChart").getContext("2d");
const pieCtx = document.getElementById("pieChart").getContext("2d");
const lineCtx = document.getElementById("lineChart").getContext("2d");
const monthlyCtx = document.getElementById("monthlyChart").getContext("2d");

/* ================= CHARTS ================= */
const barChart = new Chart(barCtx, {
  type: "bar",
  data: {
    labels: ["Income", "Expenses", "Savings"],
    datasets: [{
      data: [0, 0, 0],
      backgroundColor: ["#2ecc71", "#e74c3c", "#3498db"]
    }]
  },
  options: { plugins: { legend: { display: false } } }
});

const pieChart = new Chart(pieCtx, {
  type: "pie",
  data: { labels: [], datasets: [{ data: [], backgroundColor: [] }] }
});

const lineChart = new Chart(lineCtx, {
  type: "line",
  data: {
    labels: [],
    datasets: [{
      label: "Savings Trend",
      data: [],
      borderColor: "#2ecc71",
      tension: 0.4
    }]
  }
});

const monthlyChart = new Chart(monthlyCtx, {
  type: "bar",
  data: {
    labels: months.map(m => m.slice(0, 3)),
    datasets: [
      { label: "Income", backgroundColor: "#2ecc71", data: [] },
      { label: "Expenses", backgroundColor: "#e74c3c", data: [] }
    ]
  }
});

/* ================= ADD DATA ================= */
function addData() {
  if (!incomeInput.value && !expenseInput.value && !budgetInput.value) return;

  const monthData = getMonthData(monthSelect.value);

  const income = Number(incomeInput.value);
  const expense = Number(expenseInput.value);
  const budget = Number(budgetInput.value);

  if (income > 0) monthData.income = income;
  if (budget > 0) monthData.budget = budget;

  if (expense > 0) {
    monthData.expenses.push({
      category: categoryInput.value,
      amount: expense,
      date: dateInput.value || new Date().toISOString().split("T")[0],
      note: noteInput.value || ""
    });
  }

  incomeInput.value = "";
  expenseInput.value = "";
  budgetInput.value = "";
  dateInput.value = "";
  noteInput.value = "";

  saveData();
  updateUI();
}

/* ================= FORM SUBMIT ================= */
financeForm.addEventListener("submit", e => {
  e.preventDefault();
  addData();
});

/* ================= EXPENSE LIST ================= */
function updateExpenseList(monthData) {
  expenseItems.innerHTML = "";

  monthData.expenses.forEach((e, index) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <div>
        <strong>${e.category}</strong> - ₹${e.amount}<br/>
        <small>${e.date}${e.note ? " • " + e.note : ""}</small>
      </div>
      <span class="expense-actions">
        <button class="edit-btn" onclick="editExpense(${index})">✏️</button>
        <button class="delete-btn" onclick="deleteExpense(${index})">🗑</button>
      </span>
    `;
    expenseItems.appendChild(li);
  });
}

function deleteExpense(index) {
  const monthData = getMonthData(monthSelect.value);
  monthData.expenses.splice(index, 1);
  saveData();
  updateUI();
}

function editExpense(index) {
  const monthData = getMonthData(monthSelect.value);
  const e = monthData.expenses[index];

  categoryInput.value = e.category;
  expenseInput.value = e.amount;
  dateInput.value = e.date;
  noteInput.value = e.note;

  deleteExpense(index);
}

/* ================= UPDATE UI ================= */
function updateUI() {
  const monthData = getMonthData(monthSelect.value);

  const totalExpenses = monthData.expenses.reduce((s, e) => s + e.amount, 0);
  const savings = monthData.income - totalExpenses;

  incomeAmount.textContent = `₹${monthData.income}`;
  expenseAmount.textContent = `₹${totalExpenses}`;
  savingsAmount.textContent = `₹${savings}`;

  // Budget warning
  if (monthData.budget > 0) {
    const used = (totalExpenses / monthData.budget) * 100;
    if (used >= 100) {
      budgetWarning.textContent = "🚨 Budget exceeded!";
    } else if (used >= 80) {
      budgetWarning.textContent = "⚠ You have used 80% of your budget";
    } else {
      budgetWarning.textContent = "";
    }
  } else {
    budgetWarning.textContent = "";
  }

  updateExpenseList(monthData);
  updateCharts();
}

/* ================= UPDATE CHARTS ================= */
function updateCharts() {
  const monthData = getMonthData(monthSelect.value);
  const totalExpenses = monthData.expenses.reduce((s, e) => s + e.amount, 0);

  // Bar
  barChart.data.datasets[0].data = [
    monthData.income,
    totalExpenses,
    monthData.income - totalExpenses
  ];
  barChart.update();

  // Pie
  const categoryMap = {};
  monthData.expenses.forEach(e => {
    categoryMap[e.category] = (categoryMap[e.category] || 0) + e.amount;
  });

  pieChart.data.labels = Object.keys(categoryMap);
  pieChart.data.datasets[0].data = Object.values(categoryMap);
  pieChart.data.datasets[0].backgroundColor =
    pieChart.data.labels.map(l => categoryColors[l] || "#95a5a6");
  pieChart.update();

  // Line (Savings Trend)
  lineChart.data.labels = months.filter(m => financeData[m]);
  lineChart.data.datasets[0].data = lineChart.data.labels.map(m => {
    const d = getMonthData(m);
    return d.income - d.expenses.reduce((s, e) => s + e.amount, 0);
  });
  lineChart.update();

  // Monthly Comparison
  monthlyChart.data.datasets[0].data = months.map(m => getMonthData(m).income);
  monthlyChart.data.datasets[1].data = months.map(
    m => getMonthData(m).expenses.reduce((s, e) => s + e.amount, 0)
  );
  monthlyChart.update();
}

/* ================= DARK MODE ================= */
function applyChartTheme() {
  const color = textColor();

  [barChart, lineChart, monthlyChart].forEach(chart => {
    chart.options.scales.x.ticks.color = color;
    chart.options.scales.y.ticks.color = color;
    if (chart.options.plugins?.legend) {
      chart.options.plugins.legend.labels.color = color;
    }
  });

  pieChart.options.plugins.legend.labels.color = color;

  barChart.update();
  pieChart.update();
  lineChart.update();
  monthlyChart.update();
}

darkToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  applyChartTheme();
});

/* ================= CSV EXPORT ================= */
function exportCSV() {
  const monthData = getMonthData(monthSelect.value);
  if (!monthData.expenses.length) {
    alert("No expenses to export");
    return;
  }

  let csv = "Category,Amount,Date,Note\n";
  monthData.expenses.forEach(e => {
    csv += `${e.category},${e.amount},${e.date},"${e.note}"\n`;
  });

  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `${monthSelect.value}_expenses.csv`;
  a.click();

  URL.revokeObjectURL(url);
}

/* ================= INIT ================= */
applyChartTheme();
updateUI();

monthSelect.addEventListener("change", updateUI);

/* ================= PDF EXPORT ================= */
function exportPDF() {
  const month = monthSelect.value;
  const data = getMonthData(month);

  if (!data.expenses.length) {
    alert("No expenses to export");
    return;
  }

  const totalExpenses = data.expenses.reduce((s, e) => s + e.amount, 0);
  const savings = data.income - totalExpenses;

  let rows = "";
  data.expenses.forEach(e => {
    rows += `
      <tr>
        <td>${e.category}</td>
        <td>₹${e.amount}</td>
        <td>${e.date}</td>
        <td>${e.note || "-"}</td>
      </tr>
    `;
  });

  const html = `
    <html>
    <head>
      <title>${month} Finance Report</title>
      <style>
        body { font-family: Arial; padding: 20px; }
        h1 { text-align: center; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #333; padding: 8px; text-align: left; }
        th { background: #f0f0f0; }
      </style>
    </head>
    <body>
      <h1>Personal Finance Report</h1>
      <p><strong>Month:</strong> ${month}</p>
      <p><strong>Income:</strong> ₹${data.income}</p>
      <p><strong>Expenses:</strong> ₹${totalExpenses}</p>
      <p><strong>Savings:</strong> ₹${savings}</p>
      ${data.budget ? `<p><strong>Budget:</strong> ₹${data.budget}</p>` : ""}

      <table>
        <tr>
          <th>Category</th>
          <th>Amount</th>
          <th>Date</th>
          <th>Note</th>
        </tr>
        ${rows}
      </table>

      <script>
        window.print();
      </script>
    </body>
    </html>
  `;

  const win = window.open("", "_blank");
  win.document.write(html);
  win.document.close();
}
