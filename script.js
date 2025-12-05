const form = document.getElementById("form")
const tableBody = document.getElementById("tbody")

// Pagination settings
const rowsPerPage = 10
let currentPage = 1
const paginationContainerId = "pagination" // id of container where pagination will be rendered

// Restrict Future Date Selection
const dateInput = document.getElementById("dateInput")
const today = new Date()
const year = today.getFullYear()
const month = String(today.getMonth() + 1).padStart(2, "0")
const day = String(today.getDate()).padStart(2, "0")
const hours = String(today.getHours()).padStart(2, "0")
const minutes = String(today.getMinutes()).padStart(2, "0")
const maxDate = `${year}-${month}-${day}T${hours}:${minutes}`
dateInput.max = maxDate

// Helper: get expense list from localStorage
function getExpenseList() {
  return JSON.parse(localStorage.getItem("expenseList") || "[]")
}

// Helper: save expense list
function saveExpenseList(list) {
  localStorage.setItem("expenseList", JSON.stringify(list))
}

// Helper: ensure entries have isoDate (backwards-compatible)
function normalizeList(list) {
  return list.map((item) => {
    // If item.isoDate exists, keep it. Else try to parse the readable date
    if (!item.isoDate) {
      // If original stored `date` was human-readable (like "2 Dec 2025, 12:33 PM"),
      // try to parse it to ISO. Fallback to current time if parsing fails.
      const parsed = Date.parse(item.date)
      item.isoDate = isNaN(parsed)
        ? new Date().toISOString()
        : new Date(parsed).toISOString()
    }
    return item
  })
}

// Format options for display (kept from your original)
const displayOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
}

// Render a page of the table
function renderTable() {
  let expenseList = getExpenseList()
  if (!expenseList) expenseList = []
  expenseList = normalizeList(expenseList)

  // Sort by isoDate desc
  expenseList.sort((a, b) => new Date(b.isoDate) - new Date(a.isoDate))

  const totalPages = Math.max(1, Math.ceil(expenseList.length / rowsPerPage))
  if (currentPage > totalPages) currentPage = totalPages

  const start = (currentPage - 1) * rowsPerPage
  const end = start + rowsPerPage
  const pageRows = expenseList.slice(start, end)

  // clear tbody
  tableBody.innerHTML = ""

  if (pageRows.length === 0) {
    const tr = document.createElement("tr")
    tr.innerHTML = `<td class="p-4 text-center" colspan="4">No records</td>`
    tableBody.appendChild(tr)
  } else {
    pageRows.forEach((item) => {
      const tableRow = document.createElement("tr")
      tableRow.classList.add(
        "border-b",
        "border-green-900",
        "text-center",
        "text-xs",
        "md:text-sm",
        "hover:bg-green-200",
        "transition-colors",
        "duration-300"
      )
      // display the item.date if present; else create from isoDate
      const displayDate =
        item.date ||
        new Date(item.isoDate).toLocaleDateString("en-IN", displayOptions)
      tableRow.innerHTML = `
        <td class="p-2">${displayDate}</td>
        <td class="p-2">${item.detail}</td>
        <td class="p-2 capitalize">${item.category}</td>
        <td class="py-2 px-8 text-right ${
          item.category === "expense"
            ? "text-red-700"
            : "text-green-700 tracking-tighter"
        }">&#8377;${item.amount}</td>
      `
      tableBody.appendChild(tableRow)
    })
  }

  renderPaginationControls(expenseList.length, totalPages)
}

// Render pagination controls (adds into element with id = paginationContainerId)
// If the container doesn't exist, function will create it after the table.
function renderPaginationControls(totalItems, totalPages) {
  let container = document.getElementById(paginationContainerId)

  if (!container) {
    container = document.createElement("div")
    container.id = paginationContainerId
    container.className = "flex items-center gap-2 mt-4"
    // Insert after table
    const tableWrap = tableBody.closest("div") || tableBody.parentElement
    tableWrap.insertAdjacentElement("afterend", container)
  }

  container.innerHTML = ""

  // Prev button
  const prev = document.createElement("button")
  prev.textContent = "Prev"
  prev.className = `px-3 py-1 rounded border ${
    currentPage === 1 ? "opacity-50 cursor-not-allowed" : ""
  }`
  prev.disabled = currentPage === 1
  prev.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--
      renderTable()
    }
  })
  container.appendChild(prev)

  // Page number buttons (show up to 7 links with ellipsis)
  const maxLinks = 7
  let startPage = Math.max(1, currentPage - Math.floor(maxLinks / 2))
  let endPage = Math.min(totalPages, startPage + maxLinks - 1)
  if (endPage - startPage + 1 < maxLinks) {
    startPage = Math.max(1, endPage - maxLinks + 1)
  }

  if (startPage > 1) {
    container.appendChild(makePageButton(1))
    if (startPage > 2) {
      const dots = document.createElement("span")
      dots.textContent = "..."
      dots.className = "px-2"
      container.appendChild(dots)
    }
  }

  for (let p = startPage; p <= endPage; p++) {
    container.appendChild(makePageButton(p))
  }

  if (endPage < totalPages) {
    if (endPage < totalPages - 1) {
      const dots = document.createElement("span")
      dots.textContent = "..."
      dots.className = "px-2"
      container.appendChild(dots)
    }
    container.appendChild(makePageButton(totalPages))
  }

  // Next button
  const next = document.createElement("button")
  next.textContent = "Next"
  next.className = `px-3 py-1 rounded border ${
    currentPage === totalPages ? "opacity-50 cursor-not-allowed" : ""
  }`
  next.disabled = currentPage === totalPages
  next.addEventListener("click", () => {
    if (currentPage < totalPages) {
      currentPage++
      renderTable()
    }
  })
  container.appendChild(next)

  // Info text
  const info = document.createElement("div")
  info.className = "ml-4 text-sm text-gray-600"
  const showingStart =
    totalItems === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1
  const showingEnd = Math.min(totalItems, currentPage * rowsPerPage)
  info.textContent = `Showing ${showingStart}-${showingEnd} of ${totalItems}`
  container.appendChild(info)
}

function makePageButton(page) {
  const btn = document.createElement("button")
  btn.textContent = String(page)
  const classes = ["px-3", "py-1", "rounded", "border"]
  if (page === currentPage) {
    classes.push("bg-blue-600", "text-white", "border-blue-600")
  }
  btn.className = classes.join(" ")
  btn.addEventListener("click", () => {
    currentPage = page
    renderTable()
  })
  return btn
}

// Form Submit Handler
form.addEventListener("submit", function (e) {
  e.preventDefault()
  const data = {}
  const formData = new FormData(e.target)
  for (const [key, value] of formData.entries()) {
    data[key] = value
  }

  const { date, detail, category, amount } = data

  const dateObject = new Date(date)

  const formattedDate = dateObject.toLocaleDateString("en-IN", displayOptions)
  // To make AM & PM in uppercase
  const finalFormattedDate = formattedDate.replace(/\s(a|p)m/gi, (match) =>
    match.toUpperCase()
  )

  // Persist: save both display date and ISO date for reliable sorting
  const existingArray = normalizeList(
    JSON.parse(localStorage.getItem("expenseList")) || []
  )

  existingArray.push({
    date: finalFormattedDate,
    isoDate: dateObject.toISOString(),
    detail: detail,
    category: category,
    amount: amount,
  })

  // sort by ISO date desc
  existingArray.sort((a, b) => new Date(b.isoDate) - new Date(a.isoDate))

  saveExpenseList(existingArray)

  // Reset to page 1 to show newest entry
  currentPage = 1
  renderTable()
  createExpensePieChart()

  this.reset()
})

// Window onLoad Handler
document.addEventListener("DOMContentLoaded", (e) => {
  // Ensure existing stored entries are normalized (add isoDate if missing)
  const lst = normalizeList(getExpenseList())
  saveExpenseList(lst)

  // initial render
  renderTable()
  createExpensePieChart()
})

// Function to aggregate expenses by detail
function aggregateExpensesByDetail() {
  const expenseList = getExpenseList() || []

  const detailTotals = {}
  expenseList.forEach((expense) => {
    const detail = expense.detail || "Uncategorized"
    const amount = parseFloat(expense.amount) || 0

    if (detailTotals[detail]) {
      detailTotals[detail] += amount
    } else {
      detailTotals[detail] = amount
    }
  })

  return detailTotals
}

// Function to generate colors for the pie chart
function generateColors(count) {
  const colors = [
    "#FF6384",
    "#36A2EB",
    "#FFCE56",
    "#4BC0C0",
    "#9966FF",
    "#FF9F40",
    "#FF6384",
    "#C9CBCF",
    "#4BC0C0",
    "#FF6384",
  ]

  while (colors.length < count) {
    const r = Math.floor(Math.random() * 255)
    const g = Math.floor(Math.random() * 255)
    const b = Math.floor(Math.random() * 255)
    colors.push(`rgb(${r}, ${g}, ${b})`)
  }

  return colors.slice(0, count)
}

// Function to create the pie chart
function createExpensePieChart() {
  const ctx = document.getElementById("expenseChart")

  if (!ctx) {
    console.error('Canvas element with id "expenseChart" not found')
    return
  }

  const detailTotals = aggregateExpensesByDetail()
  const labels = Object.keys(detailTotals)
  const data = Object.values(detailTotals)
  const colors = generateColors(labels.length)

  if (window.expenseChartInstance) {
    window.expenseChartInstance.destroy()
  }

  window.expenseChartInstance = new Chart(ctx, {
    type: "pie",
    data: {
      labels: labels,
      datasets: [
        {
          data: data,
          backgroundColor: colors,
          borderColor: "#ffffff",
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            padding: 15,
            font: {
              size: 12,
            },
          },
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              const label = context.label || ""
              const value = context.parsed || 0
              const total = context.dataset.data.reduce((a, b) => a + b, 0)
              const percentage = ((value / total) * 100).toFixed(1)
              return `${label}: ₹${value.toFixed(2)} (${percentage}%)`
            },
          },
        },
      },
    },
  })
}
