import { apiRequest } from "./api.js";

let currentPage = 1;
let sortOrder = "desc";
const limit = 20;
const selectedIds = new Set();

const tableBody = document.getElementById("usersTableBody");
const selectAllCheckbox = document.getElementById("selectAllCheckbox");
const btnBlock = document.getElementById("btnBlock");
const btnUnblock = document.getElementById("btnUnblock");
const btnDelete = document.getElementById("btnDelete");
const btnDeleteUnverified = document.getElementById("btnDeleteUnverified");
const logoutBtn = document.getElementById("logoutBtn");
const statusAlert = document.getElementById("statusAlert");
const paginationInfo = document.getElementById("paginationInfo");
const paginationControls = document.getElementById("paginationControls");
const currentUserBadge = document.getElementById("currentUserBadge");
const sortLastLogin = document.getElementById("sortLastLogin");
const lastLoginHeader = document.getElementById("lastLoginHeader");
const sortLastLoginIcon = document.getElementById("sortLastLoginIcon");

function initTooltips(container = document) {
  container.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((el) => {
    const existing = bootstrap.Tooltip.getInstance(el);
    if (existing) {
      existing.dispose();
    }
    new bootstrap.Tooltip(el, { animation: false, trigger: "hover focus" });
  });
}

function showStatus(message, type = "success") {
  if (!statusAlert) {
    return;
  }
  statusAlert.className = `alert alert-${type} mb-3 py-2`;
  statusAlert.textContent = message;
  statusAlert.setAttribute("role", type === "danger" ? "alert" : "status");
}

function formatRelativeTime(dateString) {
  if (!dateString) {
    return "Never";
  }
  const date = new Date(dateString);
  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);

  const rtf = new Intl.RelativeTimeFormat("en", {
    numeric: "auto",
  });

  const units = [
    { unit: "year", seconds: 31536000 },
    { unit: "month", seconds: 2592000 },
    { unit: "week", seconds: 604800 },
    { unit: "day", seconds: 86400 },
    { unit: "hour", seconds: 3600 },
    { unit: "minute", seconds: 60 },
  ];

  for (const { unit, seconds } of units) {
    if (Math.abs(diffSeconds) >= seconds) {
      return rtf.format(Math.round(diffSeconds / seconds), unit);
    }
  }

  return "Just now";
}

function formatExactDate(dateString) {
  if (!dateString) {
    return "No login recorded";
  }
  const date = new Date(dateString);
  const datePart = date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const timePart = date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  return `${datePart} ${timePart}`;
}

function renderStatusBadge(status) {
  if (status === "active") {
    return '<span class="badge text-bg-success">Active</span>';
  }

  if (status === "blocked") {
    return '<span class="badge text-bg-danger">Blocked</span>';
  }

  return '<span class="badge text-bg-secondary">Unverified</span>';
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function updateToolbarState() {
  const hasSelection = selectedIds.size > 0;
  btnBlock.disabled = !hasSelection;
  btnUnblock.disabled = !hasSelection;
  btnDelete.disabled = !hasSelection;
  const rowCheckboxes = document.querySelectorAll(".row-checkbox");
  const checkedCount = document.querySelectorAll(
    ".row-checkbox:checked",
  ).length;

  selectAllCheckbox.checked =
    rowCheckboxes.length > 0 && checkedCount === rowCheckboxes.length;

  selectAllCheckbox.indeterminate =
    checkedCount > 0 && checkedCount < rowCheckboxes.length;
}

function renderTable(users) {
  if (!users.length) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-muted py-4">
          No users found
        </td>
      </tr>
    `;
    return;
  }

  tableBody.innerHTML = users
    .map(
      (user) => `
        <tr class="${
          user.status === "blocked" ? "table-secondary text-muted" : ""
        }">
          <td class="checkbox-col">
            <input
              class="form-check-input m-0 row-checkbox"
              type="checkbox"
              value="${user.id}"
              aria-label="Select user ${escapeHtml(user.name)}"
            />
          </td>

          <td class="fw-medium">
            ${escapeHtml(user.name)}
          </td>

          <td>
            ${escapeHtml(user.email)}
          </td>

          <td class="text-nowrap">
            <span
              class="text-muted"
              data-bs-toggle="tooltip"
              data-bs-placement="bottom"
              data-bs-title="${formatExactDate(user.lastLogin)}"
            >
              ${formatRelativeTime(user.lastLogin)}
            </span>
          </td>

          <td>
            ${renderStatusBadge(user.status)}
          </td>
        </tr>
      `,
    )
    .join("");

  initTooltips(tableBody);
}

function renderPagination({ page, limit: pageLimit, totalCount, totalPages }) {
  const start = totalCount === 0 ? 0 : (page - 1) * pageLimit + 1;
  const end = Math.min(page * pageLimit, totalCount);
  if (paginationInfo) {
    paginationInfo.textContent = `Showing ${start}–${end} of ${totalCount}`;
  }
  if (totalPages <= 1) {
    paginationControls.innerHTML = "";
    return;
  }
  const items = [];
  items.push(`
    <li class="page-item ${page <= 1 ? "disabled" : ""}">
      <button
        class="page-link"
        type="button"
        data-page="${page - 1}"
      >
        Previous
      </button>
    </li>
  `);

  for (let p = 1; p <= totalPages; p++) {
    items.push(`
      <li class="page-item ${p === page ? "active" : ""}">
        <button
          class="page-link"
          type="button"
          data-page="${p}"
        >
          ${p}
        </button>
      </li>
    `);
  }

  items.push(`
    <li class="page-item ${page >= totalPages ? "disabled" : ""}">
      <button
        class="page-link"
        type="button"
        data-page="${page + 1}"
      >
        Next
      </button>
    </li>
  `);
  paginationControls.innerHTML = items.join("");
}

async function loadUsers(page = 1) {
  try {
    const data = await apiRequest(
      `/api/users?page=${page}&limit=${limit}&order=${sortOrder}`,
    );
    if (!data) {
      return;
    }
    const { totalPages } = data.pagination;
    const lastPage = Math.max(1, totalPages);
    if (page > lastPage) {
      return await loadUsers(lastPage);
    }
    currentPage = data.pagination.page;
    selectedIds.clear();
    if (data.currentUser && currentUserBadge) {
      currentUserBadge.textContent = `${data.currentUser.name} (${data.currentUser.email})`;
    }
    renderTable(data.users);
    renderPagination(data.pagination);
    updateToolbarState();
  } catch (error) {
    showStatus(error.message || "Failed to load users", "danger");
  }
}

async function handleAction(url, method, body = null) {
  try {
    const options = { method };
    if (body) {
      options.body = JSON.stringify(body);
    }
    const data = await apiRequest(url, options);
    if (!data) {
      return;
    }
    showStatus(
      data.warning ? `${data.message} ${data.warning}` : data.message,
      data.warning ? "warning" : "success",
    );
    await loadUsers(currentPage);
  } catch (error) {
    showStatus(error.message || "Operation failed", "danger");
  }
}

if (tableBody) {
  tableBody.addEventListener("change", (e) => {
    if (!e.target.classList.contains("row-checkbox")) {
      return;
    }
    const id = Number(e.target.value);
    if (e.target.checked) {
      selectedIds.add(id);
    } else {
      selectedIds.delete(id);
    }
    updateToolbarState();
  });
}

if (paginationControls) {
  paginationControls.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-page]");
    if (!btn) {
      return;
    }
    const targetPage = Number(btn.dataset.page);
    if (targetPage >= 1 && targetPage !== currentPage) {
      loadUsers(targetPage);
    }
  });
}

if (selectAllCheckbox) {
  selectAllCheckbox.addEventListener("change", (e) => {
    const checked = e.target.checked;
    document.querySelectorAll(".row-checkbox").forEach((checkbox) => {
      checkbox.checked = checked;
      const id = Number(checkbox.value);
      if (checked) {
        selectedIds.add(id);
      } else {
        selectedIds.delete(id);
      }
    });
    updateToolbarState();
  });
}

sortLastLogin?.addEventListener("click", () => {
  sortOrder = sortOrder === "desc" ? "asc" : "desc";
  lastLoginHeader.setAttribute(
    "aria-sort",
    sortOrder === "asc" ? "ascending" : "descending",
  );
  sortLastLoginIcon.classList.toggle("bi-arrow-up", sortOrder === "asc");
  sortLastLoginIcon.classList.toggle("bi-arrow-down", sortOrder === "desc");
  loadUsers(1);
});

btnBlock?.addEventListener("click", () => {
  handleAction("/api/users/block", "PATCH", {
    ids: Array.from(selectedIds),
  });
});

btnUnblock?.addEventListener("click", () => {
  handleAction("/api/users/unblock", "PATCH", {
    ids: Array.from(selectedIds),
  });
});

btnDelete?.addEventListener("click", () => {
  handleAction("/api/users", "DELETE", {
    ids: Array.from(selectedIds),
  });
});

btnDeleteUnverified?.addEventListener("click", () => {
  handleAction("/api/users/unverified", "DELETE");
});

logoutBtn?.addEventListener("click", async () => {
  await apiRequest("/api/users/logout", {
    method: "POST",
  });
});

initTooltips(document);
loadUsers(1);
