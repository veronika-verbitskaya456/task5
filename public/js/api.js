export function showAlert(element, message, type = "danger") {
  if (!element) return;
  element.className = `alert alert-${type} py-2 mb-3`;
  element.textContent = message;
  element.classList.remove("d-none");
}

export async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (data.redirect && !options.skipRedirect) {
    window.location.href = data.redirect;
    return null;
  }

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
}
