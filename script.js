const API_URL = "http://localhost:5000/api/auth"; // adjust if needed

// ---------- AUTH ----------
async function register() {
  const name = document.getElementById("registerName").value;
  const email = document.getElementById("registerEmail").value;
  const password = document.getElementById("registerPassword").value;

  const res = await fetch(`${API_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password })
  });

  const data = await res.json();
  if (res.ok) {
    alert("Registration successful, please login!");
    window.location.href = "login.html";
  } else {
    alert(data.msg || "Registration failed");
  }
}
const amountInput = document.getElementById('amount');

amountInput.addEventListener('input', () => {
  if (amountInput.value < 0) {
    amountInput.value = '';
    alert("Negative numbers are not allowed!");
  }
});


async function login() {
  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;

  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();
  if (res.ok && data.token) {
    localStorage.setItem("token", data.token);
    window.location.href = "dashboard.html";
  } else {
    alert(data.msg || "Login failed");
  }
}

function logout() {
  localStorage.removeItem("user");
  window.location.href = "login.html";
}

function clearForm() {
  document.getElementById("title").value = "";
  document.getElementById("amount").value = "";
  document.getElementById("category").value = "Food"; // default
  document.getElementById("date").value = "";
  document.getElementById("editExpenseId").value = "";
  document.getElementById("editTitle").value = "";
  document.getElementById("editAmount").value = "";
  document.getElementById("editCategory").value = "Food"; // default
  document.getElementById("editDate").value = "";
}

async function loadExpenses() {
  clearForm();
  loadExpenseSummary();
  document.getElementById('category').value = '';

  const user = getLoggedInUser();
  if (!user) {
    alert("Please login first.");
    window.location.href = "login.html";
    throw new Error("Not logged in");
  }
  document.getElementById('welcomenote').innerHTML = "Welcome "+user.name;
  try {
    console.log("user id :",user.id)
    const res = await fetch(`${API_URL}/getExpenses/${user.id}`); 
    const data = await res.json();
    if (!res.ok) {
      console.error("Backend error:", data);
      throw new Error("Request failed");
    }
    console.log("Expenses loaded:", data); 
    const table = document.getElementById("expenseTable");
    table.innerHTML = ""; 

    if (data.length === 0) {
      const row = document.createElement("tr");
      row.innerHTML = `<td colspan="5">No expenses found</td>`;
      table.appendChild(row);
      return;
    }

    data.forEach(expense => {
  const row = document.createElement("tr");
  row.innerHTML = `
    <td>${expense.title}</td>
    <td>₹${expense.amount}</td>
    <td>${expense.category}</td>
    <td>${new Date(expense.date).toLocaleDateString()}</td>
    <td>
      <button class="edit-btn" data-id="${expense._id}" data-title="${expense.title}" data-amount="${expense.amount}" data-category="${expense.category}" data-date="${expense.date}">Edit</button>
      <button class="delete-btn" data-id="${expense._id}">Delete</button>
    </td>
  `;
  table.appendChild(row);
  
});

// Attach event listeners AFTER rendering table
    document.querySelectorAll(".delete-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        deleteExpense(id);
      });
    });

    document.querySelectorAll(".edit-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        startEdit(
          btn.getAttribute("data-id"),
          btn.getAttribute("data-title"),
          btn.getAttribute("data-amount"),
          btn.getAttribute("data-category"),
          btn.getAttribute("data-date")
        );
      });
    });

  } catch (e) {
    console.error("Load expense error:", e);
    alert("Could not load expenses.");
  }
}

function getLoggedInUser() {
  const user = JSON.parse(localStorage.getItem("user"));
  if (!user) {
    alert("Please login first.");
    window.location.href = "login.html";
    throw new Error("Not logged in");
  }
  return user;
}

async function addExpense() {
  const user = getLoggedInUser();

  const title = document.getElementById("title").value.trim();
  const amount = +document.getElementById("amount").value;
  const category = document.getElementById("category").value;
  const date = document.getElementById("date").value;

  if (!title || !amount || !date) {
    alert("Please fill Title, Amount and Date.");
    return;
  }

  const payload = { userId: user.id, title, amount, category, date };
  console.log("Sending payload:", payload);

  try {
    const res = await fetch(`${API_URL}/addExpense`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      console.error("Backend error:", data);
      throw new Error("Request failed");
    }

    alert("Expense added!");
    await loadExpenses();
  } catch (e) {
    console.error(e);
    alert("Could not save expense.");
  }
}

async function deleteExpense(id) {
  const confirmDelete = confirm("Are you sure you want to delete this expense?");
  if (!confirmDelete) return;
  try {
    console.log(`url :${API_URL}/deleteExpense/${id}`)
    const res = await fetch(`${API_URL}/deleteExpense/${id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      console.error("Delete error:", data);
      throw new Error("Request failed");
    }
    alert("Expense deleted!");
    loadExpenses();
  } catch (e) {
    console.error(e);
    alert("Could not delete expense.");
  }
}

// Show modal and populate fields
function startEdit(id, title, amount, category, date) {
  document.getElementById("editExpenseId").value = id;
  document.getElementById("editTitle").value = title;
  document.getElementById("editAmount").value = amount;
  document.getElementById("editCategory").value = category;
  document.getElementById("editDate").value = new Date(date).toISOString().split("T")[0];

  document.getElementById("editModal").style.display = "block";
}

// Close modal
function closeEditModal() {
  document.getElementById("editModal").style.display = "none";
}

// Submit edited expense
async function submitEdit() {
  const user = getLoggedInUser();
  const id = document.getElementById("editExpenseId").value;
  const title = document.getElementById("editTitle").value.trim();
  const amount = +document.getElementById("editAmount").value;
  const category = document.getElementById("editCategory").value;
  const date = document.getElementById("editDate").value;

  if (!title || !amount || !date) {
    alert("Please fill Title, Amount and Date.");
    return;
  }

  const payload = { userId: user._id, title, amount, category, date };

  try {
    const res = await fetch(`${API_URL}/updateExpense/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      console.error("Backend error:", data);
      throw new Error("Request failed");
    }

    alert("Expense updated!");
    closeEditModal();
    loadExpenses(); // refresh table
  } catch (e) {
    console.error(e);
    alert("Could not update expense.");
  }
}

// Close modal if user clicks outside content
window.onclick = function(event) {
  const modal = document.getElementById("editModal");
  if (event.target === modal) {
    closeEditModal();
  }
};


// APIs

async function register() {
  // Get input values
  const name = document.getElementById("registerName").value;
  const email = document.getElementById("registerEmail").value;
  const phone = document.getElementById("registerPhone").value;
  const password = document.getElementById("registerPassword").value;
  // Basic validation
  if (!name || !email || !phone || !password) {
    alert("Please fill in all fields");
    return;
  }
  try {
    // Call API
    const res = await fetch(`${API_URL}/createUser`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone, password })
    });

    const data = await res.json();

    if (res.ok) {
      alert(" Registration successful!");
      window.location.href = "login.html"; // redirect to login page
    } else {
      alert(" Registration failed: " + (data.msg || "Unknown error"));
    }
  } catch (error) {
    console.error("Error:", error);
    alert(" Server error, please try again later.");
  }
}

async function login() {
  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;

  if (!email || !password) {
    alert("Please fill in all fields");
    return;
  }

  try {
    const res = await fetch(`${API_URL}/loginUser`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    console.log(data);

    if (res.ok) {
      // Save user info in localStorage (no token needed)
      localStorage.setItem("user", JSON.stringify(data.user));

      alert(data.msg);
      window.location.href = "index.html"; // redirect after login
    } else {
      alert("Login failed: " + (data.msg || "Unknown error"));
    }
  } catch (error) {
    console.error("Error:", error);
    alert("Server error, please try again later.");
  }
}

// Load expense summary (category-wise + monthly-wise)
async function loadExpenseSummary() {
  const user = getLoggedInUser();
  if (!user) return;

  try {
    const res = await fetch(`${API_URL}/getExpenseSummary/${user.id}`);
    const data = await res.json();

    if (!res.ok) {
      console.error("Error fetching summary:", data);
      throw new Error("Request failed");
    }

    // Populate Category-wise summary
    const categoryBody = document.getElementById("categorySummary");
    categoryBody.innerHTML = "";
    if (data.categorySummary && data.categorySummary.length > 0) {
      data.categorySummary.forEach(item => {
        const row = document.createElement("tr");
        row.innerHTML = `
          <td>${item.category}</td>
          <td>₹${item.total.toFixed(2)}</td>
          <td>₹${item.average.toFixed(2)}</td>
        `;
        categoryBody.appendChild(row);
      });
    } else {
      categoryBody.innerHTML = `<tr><td colspan="3">No data found</td></tr>`;
    }

    // Populate Monthly-wise summary
    const monthlyBody = document.getElementById("monthlySummary");
    monthlyBody.innerHTML = "";
    if (data.monthlySummary && data.monthlySummary.length > 0) {
      data.monthlySummary.forEach(item => {
        const row = document.createElement("tr");
        row.innerHTML = `
          <td>${item.month}</td>
          <td>₹${item.total.toFixed(2)}</td>
          <td>₹${item.average.toFixed(2)}</td>
        `;
        monthlyBody.appendChild(row);
      });
    } else {
      monthlyBody.innerHTML = `<tr><td colspan="3">No data found</td></tr>`;
    }

  } catch (error) {
    console.error("Failed to load summary:", error);
    alert("Could not load expense summary.");
  }
}


