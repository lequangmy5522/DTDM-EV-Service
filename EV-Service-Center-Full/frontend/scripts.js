/**
 * EV Service Center - Frontend Scripts
 * Refactored & Optimized
 */

// ========================================================
// 1. GLOBAL CONFIG & STATE
// ========================================================
const API_BASE_URL = "http://13.70.33.44";
const TOKEN_KEY = "jwt_token";
let currentUserId = null;

// Element References
const navAuthLinks = document.getElementById("nav-auth-links");
let currentPageElement = document.getElementById("login-page");

// ========================================================
// 2. UI UTILITIES & FORMATTERS
// ========================================================

function showLoading() {
  document.getElementById("loading-spinner")?.classList.remove("hidden");
}

function hideLoading() {
  document.getElementById("loading-spinner")?.classList.add("hidden");
}

function showToast(message, isError = false) {
  const toast = document.createElement("div");
  toast.textContent = message;
  toast.className = `fixed bottom-5 right-5 p-4 rounded-lg shadow-lg text-white z-50 transition-opacity duration-500 ${isError ? "bg-red-600" : "bg-green-600"
    }`;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("opacity-0");
    setTimeout(() => toast.remove(), 500);
  }, 3000);
}
window.showToast = showToast;

function formatCurrency(amount) {
  return new Intl.NumberFormat("vi-VN").format(amount) + "₫";
}

function formatDateTime(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  if (hours < 24) return `${hours} giờ trước`;
  if (days < 7) return `${days} ngày trước`;

  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Helper: Định dạng trạng thái (Booking, Invoice, Maintenance)
function getStatusBadge(status, type = "default") {
  const styles = {
    pending: { text: "Chờ xử lý", class: "bg-yellow-100 text-yellow-800" },
    confirmed: { text: "Đã xác nhận", class: "bg-green-100 text-green-800" },
    completed: { text: "Hoàn thành", class: "bg-indigo-100 text-indigo-800" },
    canceled: { text: "Đã hủy", class: "bg-red-100 text-red-800" },
    issued: { text: "Đã xuất", class: "bg-blue-100 text-blue-800" },
    paid: { text: "Đã thanh toán", class: "bg-green-100 text-green-800" },
    success: { text: "Thành công", class: "bg-green-100 text-green-800" },
    failed: { text: "Thất bại", class: "bg-red-100 text-red-800" },
    in_progress: { text: "Đang tiến hành", class: "bg-blue-100 text-blue-800" },
  };

  // Mapping riêng cho từng loại nếu cần text khác nhau
  if (type === "booking" && status === "pending")
    styles.pending.text = "Chờ xác nhận";
  if (type === "invoice" && status === "pending")
    styles.pending.text = "Chờ thanh toán";
  if (type === "maintenance" && status === "pending")
    styles.pending.text = "Chờ thực hiện";

  return styles[status] || { text: status, class: "bg-gray-100 text-gray-800" };
}

// ========================================================
// 3. CORE API REQUEST
// ========================================================
async function apiRequestCore(tokenKey, endpoint, method = "GET", body = null) {
  showLoading();
  try {
    const headers = { "Content-Type": "application/json" };
    const token = localStorage.getItem(tokenKey || TOKEN_KEY);
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const options = { method, headers };
    if (body) options.body = JSON.stringify(body);

    const url = endpoint.startsWith("http")
      ? endpoint
      : `${API_BASE_URL}${endpoint}`;
    const response = await fetch(url, options);
    const text = await response.text();

    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }

    if (!response.ok) {
      if (response.status === 401 && (tokenKey || TOKEN_KEY) === TOKEN_KEY) {
        logout();
        throw {
          message: "Phiên làm việc hết hạn. Vui lòng đăng nhập lại.",
          status: 401,
        };
      }
      const errMsg =
        data.error || data.message || `HTTP Error ${response.status}`;
      throw { message: errMsg, status: response.status };
    }
    return data;
  } catch (err) {
    const errMsg = err.message || "Lỗi kết nối máy chủ!";
    console.error("🚨 API Error:", err);
    showToast(errMsg, true);
    throw err;
  } finally {
    hideLoading();
  }
}

// ========================================================
// 4. AUTH & NAVIGATION
// ========================================================

function logout() {
  localStorage.removeItem(TOKEN_KEY);
  showToast("Đã đăng xuất!");
  updateNav();
  navigateTo("login");
}
window.logout = logout;
// update active nav
function updateActiveNav(pageId) {
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.classList.remove("active");
  });

  document.querySelectorAll(`.nav-link[data-page="${pageId}"]`).forEach((link) => {
    link.classList.add("active");
  });
}

function updateNav() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!navAuthLinks) return;

  if (token) {
    navAuthLinks.innerHTML = `
      <a href="#" onclick="navigateTo('booking')" data-page="booking" class="nav-link flex items-center text-gray-300 hover:bg-indigo-600 hover:text-white px-3 py-2 rounded-md text-sm font-medium">Đặt Lịch</a>
      <a href="#" onclick="navigateTo('my-tasks')" data-page="my-tasks" class="nav-link flex items-center text-gray-300 hover:bg-indigo-600 hover:text-white px-3 py-2 rounded-md text-sm font-medium">Tiến Độ</a>
      <a href="#" onclick="navigateTo('invoice-history')" data-page="invoice-history" class="nav-link flex items-center text-gray-300 hover:bg-indigo-600 hover:text-white px-3 py-2 rounded-md text-sm font-medium">Hóa Đơn</a>
      <a href="#" onclick="navigateTo('profile')" data-page="profile" class="nav-link flex items-center text-gray-300 hover:bg-indigo-600 hover:text-white px-3 py-2 rounded-md text-sm font-medium">Hồ Sơ</a>

      <div class="relative ml-4">
        <button onclick="toggleNotificationDropdown()" class="relative text-gray-300 hover:text-indigo-400 focus:outline-none">
          🔔
          <span id="notification-badge" class="hidden absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">0</span>
        </button>
        <div id="notification-dropdown" class="hidden absolute right-0 mt-2 w-80 bg-gray-800 rounded-lg shadow-2xl border border-gray-700 z-50">
          <div class="p-4 border-b border-gray-700"><h3 class="font-semibold text-white">Thông báo</h3></div>
          <div id="notification-list" class="max-h-96 overflow-y-auto text-gray-300 text-sm">
            <div class="p-4 text-center text-gray-400">Đang tải...</div>
          </div>
          <div class="p-2 border-t border-gray-700 text-center">
            <a href="#" onclick="markAllNotificationsAsRead(); return false;" class="text-sm text-indigo-400 hover:text-indigo-300">Đánh dấu tất cả đã đọc</a>
          </div>
        </div>
      </div>

      <a href="#" onclick="logout()" class="ml-4 bg-red-700 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-red-600">Đăng Xuất</a>
    `;
  } else {
    navAuthLinks.innerHTML = `
      <a href="#" onclick="navigateTo('login')" data-page="login" class="nav-link text-gray-300 hover:bg-indigo-600 hover:text-white px-3 py-2 rounded-md text-sm font-medium">Đăng Nhập</a>
      <a href="#" onclick="navigateTo('register')" data-page="register" class="nav-link ml-4 bg-green-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-green-700">Đăng Ký</a>
    `;
  }
}

function navigateTo(pageId) {
  const nextPageElement = document.getElementById(`${pageId}-page`);
  if (!nextPageElement) return;

  document.querySelectorAll(".page").forEach((p) => {
    p.classList.add("hidden");
    p.classList.remove("active");
  });

  nextPageElement.classList.remove("hidden");
  nextPageElement.classList.add("active");
  currentPageElement = nextPageElement;

  updateActiveNav(pageId);

  if (pageId === "home") loadMyBookingsForHome();
  if (pageId === "profile") loadProfileDetails();
  if (pageId === "forget-password") resetForgetForm();
  if (pageId === "inventory-list") loadInventoryList();

  if (pageId === "booking") {
    loadMyBookings();
    loadServiceCentersForBooking();
    loadBookingVehicle();
    setTimeout(updateBookingSummary, 400);
  }

  if (pageId === "invoice-history") {
    showHistory("invoices", document.getElementById("tab-invoices"));
  }

  if (pageId === "my-tasks") {
    loadMyTasks();
  }
}
window.navigateTo = navigateTo;

// ========================================================
// 5. USER PROFILE LOGIC
// ========================================================

function toggleProfileForm(forceShow) {
  const form = document.getElementById("profile-update-form");
  const btnBox = document.getElementById("edit-profile-btn");
  const details = document.getElementById("profile-details");

  if (!form) return;
  const show = forceShow ?? form.classList.contains("hidden");

  if (show) {
    form.classList.remove("hidden");
    btnBox?.classList.add("hidden");
    details?.classList.add("hidden");
  } else {
    form.classList.add("hidden");
    btnBox?.classList.remove("hidden");
    details?.classList.remove("hidden");
  }
}
window.toggleProfileForm = toggleProfileForm;

function previewAvatar(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const el = document.getElementById("profile-avatar");
    if (el) {
      el.style.backgroundImage = `url(${reader.result})`;
      el.textContent = "";
    }
  };
  reader.readAsDataURL(file);
}
window.previewAvatar = previewAvatar;

async function loadProfileDetails() {
  const bookingListEl = document.getElementById("profile-booking-list");
  if (bookingListEl)
    bookingListEl.innerHTML =
      '<div class="text-center text-gray-400">Đang tải lịch sử...</div>';

  try {
    const profile = await apiRequestCore(TOKEN_KEY, "/api/profile", "GET");

    // 1. Fill Details Display
    document.getElementById("profile-fullname-display").textContent =
      profile.full_name || "Chưa cập nhật";
    document.getElementById("profile-phone-display").textContent =
      profile.phone_number || "Chưa cập nhật";
    document.getElementById("profile-address-display").textContent =
      profile.address || "Chưa cập nhật";
    document.getElementById("profile-vehicle-model-display").textContent =
      profile.vehicle_model || "Chưa cập nhật";
    document.getElementById("profile-vin-number-display").textContent =
      profile.vin_number || "---";

    // 2. Fill Form Inputs
    const fields = {
      "profile-fullname": profile.full_name,
      "profile-phone": profile.phone_number,
      "profile-address": profile.address,
      "profile-vehicle-model": profile.vehicle_model,
      "profile-vin-number": profile.vin_number,
    };
    for (const [id, value] of Object.entries(fields)) {
      const el = document.getElementById(id);
      if (el) el.value = value || "";
    }

    // 3. Avatar initials + sidebar name
    const fullName = profile.full_name || "Khách hàng";
    const avatarEl = document.getElementById("profile-avatar");
    if (avatarEl && !avatarEl.style.backgroundImage) {
      avatarEl.textContent = (fullName.trim()[0] || "K").toUpperCase();
    }
    const nameEl = document.getElementById("profile-avatar-name");
    if (nameEl) nameEl.textContent = fullName;

    // 4. Username from JWT token
    let username = "—";
    try {
      username = JSON.parse(atob(localStorage.getItem(TOKEN_KEY).split(".")[1])).username || "—";
    } catch (e) { }
    ["profile-username-display", "profile-username-display-2"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = username;
    });

    toggleProfileForm(false);
    await loadBookingsForProfile();
  } catch (err) {
    console.error("Profile Load Error:", err);
    if (err.status === 404) toggleProfileForm(true);
  }
}

async function loadBookingsForProfile() {
  const bookingListEl = document.getElementById("profile-booking-list");
  if (!bookingListEl) return;

  try {
    const bookings = await apiRequestCore(
      TOKEN_KEY,
      "/api/bookings/my-bookings",
      "GET"
    );
    if (!bookings || bookings.length === 0) {
      bookingListEl.innerHTML =
        '<div class="text-center text-gray-500">Chưa có lịch hẹn nào.</div>';
      return;
    }

    bookingListEl.innerHTML = bookings
      .map((booking) => {
        const startDate = new Date(booking.start_time).toLocaleString("vi-VN", {
          dateStyle: "short",
          timeStyle: "short",
        });
        const status = getStatusBadge(booking.status, "booking");

        return `
                <div class="bg-slate-900/50 p-4 rounded-xl border border-white/10 hover:border-indigo-400/40 transition">
                    <div class="flex items-center justify-between gap-3">
                        <h4 class="font-semibold text-white flex items-center gap-2">
                          <span class="w-7 h-7 rounded-lg bg-indigo-500/15 text-indigo-300 flex items-center justify-center shrink-0">
                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                          </span>
                          <span class="truncate">${booking.service_type
          }</span>
                        </h4>
                        <span class="px-2 py-1 rounded-md text-xs font-bold shrink-0 ${status.class
          }">${status.text}</span>
                    </div>
                    <p class="text-sm text-slate-300 mt-2.5 flex items-center gap-1.5">
                      <svg class="w-3.5 h-3.5 text-slate-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                      ${startDate}
                    </p>
                    <p class="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                      <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                      ${booking.center_name || "Chưa rõ"
          }</p>
                </div>
            `;
      })
      .join("");
  } catch (error) {
    bookingListEl.innerHTML =
      '<div class="text-red-400">Lỗi tải lịch sử.</div>';
  }
}

// ========================================================
// 6. BOOKING & SERVICE CENTERS
// ========================================================

async function loadServiceCentersForBooking() {
  const select = document.getElementById("center-id");
  const hint = document.getElementById("center-address-hint");
  if (!select) return;

  try {
    const centers = await apiRequestCore(null, "/api/bookings/centers", "GET");
    select.innerHTML = '<option value="">-- Chọn Trung tâm Dịch vụ --</option>';

    if (!centers || centers.length === 0) {
      select.innerHTML =
        '<option value="" disabled>Hiện không có chi nhánh nào hoạt động</option>';
      if (hint) hint.textContent = "Vui lòng liên hệ hotline.";
      return;
    }

    centers.forEach((center) => {
      const option = document.createElement("option");
      option.value = center.id;
      option.textContent = center.name;
      option.dataset.address = center.address;
      select.appendChild(option);
    });

    select.onchange = function () {
      const selected = this.options[this.selectedIndex];
      if (hint && selected.dataset.address) {
        hint.textContent = `📍 Địa chỉ: ${selected.dataset.address}`;
      } else if (hint) {
        hint.textContent = "";
      }
    };
  } catch (error) {
    console.error("Error loading centers:", error);
    select.innerHTML = '<option value="">Lỗi tải dữ liệu</option>';
  }
}

async function loadMyBookings() {
  const list = document.getElementById("booking-list");
  if (!list) return;
  list.innerHTML =
    '<div class="text-center text-slate-500 py-8">Đang tải lịch hẹn...</div>';
  try {
    const bookings = await apiRequestCore(
      TOKEN_KEY,
      "/api/bookings/my-bookings",
      "GET"
    );
    if (!bookings || bookings.length === 0) {
      list.innerHTML = `
        <div class="text-center py-12 text-slate-500 rounded-2xl border border-white/10 bg-white/[0.02]">
          <svg class="w-10 h-10 mx-auto text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
          <p class="mt-3 font-medium text-slate-400">Chưa có lịch hẹn nào.</p>
          <p class="text-xs">Đặt lịch dịch vụ đầu tiên của bạn ở form bên trên.</p>
        </div>`;
      return;
    }
    list.innerHTML = bookings.slice(0, 6).map(renderBookingRow).join("");
  } catch (e) {
    console.error("Error loading bookings:", e);
    list.innerHTML =
      '<div class="text-center text-red-400 py-6">Không thể tải lịch hẹn.</div>';
  }
}
window.loadMyBookings = loadMyBookings;

function renderBookingRow(b) {
  const start = new Date(b.start_time).toLocaleString("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
  });
  const end = new Date(b.end_time).toLocaleString("vi-VN", {
    timeStyle: "short",
  });
  const st = getStatusBadge(b.status, "booking");
  const tech = b.technician_id ? `KTV #${b.technician_id}` : "Tự động phân công";
  return `
    <div class="rounded-2xl border border-white/10 bg-white/[0.04] p-4 hover:border-indigo-400/40 transition">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <h4 class="font-semibold text-white truncate">${b.service_type}</h4>
            <span class="font-mono text-[11px] text-slate-500">#${b.id}</span>
          </div>
          <p class="text-sm text-slate-300 mt-1.5 flex items-center gap-1.5">
            <svg class="w-3.5 h-3.5 text-slate-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            ${start} → ${end}
          </p>
          <p class="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
            <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
            ${tech}
          </p>
        </div>
        <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold ${st.class} rounded-full px-2.5 py-1 whitespace-nowrap">${st.text}</span>
      </div>
      <div class="mt-3 pt-3 border-t border-white/5 flex items-center justify-end">
        <button onclick="navigateTo('my-tasks')" class="text-xs font-semibold text-indigo-300 hover:text-white bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-400/20 rounded-lg px-3 py-1.5 transition">Theo dõi tiến độ</button>
      </div>
    </div>`;
}

function setBookingPriority(v) {
  const el = document.getElementById("booking-priority");
  if (el) el.value = v;
  updateBookingSummary();
}
window.setBookingPriority = setBookingPriority;

function fmtBookingDT(val) {
  if (!val) return "";
  const d = new Date(val);
  if (isNaN(d.getTime())) return val;
  return d.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
}

function setSummaryText(id, text, muted) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  el.className =
    "text-sm font-medium text-right " +
    (muted ? "text-slate-500 italic" : "text-white");
}

function renderBookingStepper(current) {
  const el = document.getElementById("booking-stepper");
  if (!el) return;
  const labels = ["Trung tâm", "Dịch vụ", "Thời gian", "Xác nhận"];
  el.innerHTML = labels
    .map((label, i) => {
      const n = i + 1;
      const done = n < current;
      const active = n === current;
      const dot = done
        ? "bg-emerald-500 text-white border-emerald-500"
        : active
        ? "bg-indigo-600 text-white border-indigo-500 ring-4 ring-indigo-500/20"
        : "bg-slate-800 text-slate-500 border-white/10";
      const inner = done
        ? '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/></svg>'
        : String(n);
      return `
        <li class="flex flex-col items-center text-center">
          <span class="w-8 h-8 rounded-full border flex items-center justify-center text-sm font-bold transition-all ${dot}">${inner}</span>
          <span class="mt-1.5 text-[11px] font-medium ${n <= current ? "text-slate-200" : "text-slate-500"}">${label}</span>
        </li>`;
    })
    .join("");
}

function updateBookingSummary() {
  const centerSel = document.getElementById("center-id");
  const centerVal = centerSel ? centerSel.value : "";
  const centerOpt =
    centerSel && centerSel.selectedIndex >= 0
      ? centerSel.options[centerSel.selectedIndex]
      : null;
  const centerTxt =
    centerOpt && centerVal ? centerOpt.textContent.replace(/^--.*--$/, "").trim() : "";

  const service = document.getElementById("service-type")?.value || "";
  const tech = document.getElementById("technician-id")?.value;
  const start = document.getElementById("start-time")?.value;
  const end = document.getElementById("end-time")?.value;
  const pri = document.getElementById("booking-priority")?.value || "medium";

  setSummaryText("summary-center", centerTxt || "Chưa chọn", !centerTxt);
  setSummaryText("summary-service", service || "Chưa chọn", !service);
  setSummaryText("summary-tech", tech ? `KTV #${tech}` : "Tự động phân công", false);
  setSummaryText("summary-start", start ? fmtBookingDT(start) : "—", !start);
  setSummaryText("summary-end", end ? fmtBookingDT(end) : "—", !end);

  const priEl = document.getElementById("summary-priority");
  if (priEl) {
    const map = {
      low: { t: "Thấp", c: "bg-slate-500/15 text-slate-300 border-white/10" },
      medium: {
        t: "Trung bình",
        c: "bg-sky-500/15 text-sky-300 border-sky-400/25",
      },
      high: { t: "Cao", c: "bg-red-500/15 text-red-300 border-red-400/25" },
    };
    const p = map[pri] || map.medium;
    priEl.innerHTML = `<span class="inline-flex items-center text-[11px] font-semibold ${p.c} border rounded-full px-2 py-0.5">${p.t}</span>`;
  }

  let current = 1;
  if (centerVal) current = start && end ? 4 : 3;
  renderBookingStepper(current);
}
window.updateBookingSummary = updateBookingSummary;

async function loadBookingVehicle() {
  const el = document.getElementById("booking-vehicle-display");
  if (!el) return;
  try {
    const profile = await apiRequestCore(TOKEN_KEY, "/api/profile", "GET");
    const model = profile.vehicle_model || "Chưa cập nhật";
    const vin = profile.vin_number || "—";
    el.innerHTML = `
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-300 flex items-center justify-center shrink-0">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" d="M9 17a2 2 0 104 0m-7 0h10M5 17h14l-1.5-9h-11L5 17zm3-9V6a4 4 0 018 0v2"/></svg>
        </div>
        <div class="min-w-0">
          <p class="text-sm font-semibold text-white truncate">${model}</p>
          <p class="text-xs text-slate-500 font-mono truncate">VIN: ${vin}</p>
        </div>
      </div>`;
  } catch (e) {
    el.innerHTML = `<p class="text-sm text-slate-500">Vui lòng <a href="#" onclick="navigateTo('login'); return false;" class="text-indigo-300 hover:text-white">đăng nhập</a> để xem thông tin xe.</p>`;
  }
}
window.loadBookingVehicle = loadBookingVehicle;

async function loadMyBookingsForHome() {
  // Load bookings for home page (booking-list container)
  const bookingListEl = document.getElementById("booking-list");
  if (!bookingListEl) return;

  bookingListEl.innerHTML = '<div class="text-center text-gray-400 py-4">Đang tải lịch hẹn...</div>';

  try {
    const bookings = await apiRequestCore(
      TOKEN_KEY,
      "/api/bookings/my-bookings",
      "GET"
    );

    if (!bookings || bookings.length === 0) {
      bookingListEl.innerHTML =
        '<div class="text-center text-gray-500 py-8">Chưa có lịch hẹn nào.</div>';
      return;
    }

    bookingListEl.innerHTML = bookings
      .slice(0, 5) // Chỉ hiển thị 5 lịch hẹn gần đây nhất
      .map((booking) => {
        const startDate = new Date(booking.start_time).toLocaleString("vi-VN", {
          dateStyle: "short",
          timeStyle: "short",
        });
        const endDate = new Date(booking.end_time).toLocaleString("vi-VN", {
          timeStyle: "short",
        });
        const status = getStatusBadge(booking.status, "booking");

        return `
          <div class="bg-gray-800 p-5 rounded-xl border border-gray-700 hover:border-indigo-500 transition">
            <div class="flex justify-between items-start mb-3">
              <div>
                <h4 class="font-bold text-white text-lg">${booking.service_type}</h4>
                <p class="text-gray-400 text-sm mt-1">
                  <span class="mr-3">📅 ${startDate} - ${endDate}</span>
                </p>
              </div>
              <span class="px-3 py-1 rounded-full text-xs font-bold ${status.class}">
                ${status.text}
              </span>
            </div>
            <div class="grid grid-cols-2 gap-2 text-sm">
              <div class="text-gray-400">
                <span class="text-gray-500">Booking ID:</span>
                <span class="text-white font-mono">#${booking.id}</span>
              </div>
              ${booking.technician_id ? `
                <div class="text-gray-400">
                  <span class="text-gray-500">Kỹ thuật viên:</span>
                  <span class="text-indigo-400">#${booking.technician_id}</span>
                </div>
              ` : '<div class="text-gray-500 italic">Chưa có KTV</div>'}
            </div>
          </div>
        `;
      })
      .join("");
  } catch (error) {
    console.error("Error loading bookings:", error);
    bookingListEl.innerHTML =
      '<div class="text-center text-red-400 py-4">Không thể tải lịch hẹn</div>';
  }
}

function setServiceType(itemName) {
  setTimeout(() => {
    const select = document.getElementById("service-type");
    const value = `Thay thế/Lắp đặt: ${itemName}`;

    let exists = Array.from(select.options).some((opt) => opt.value === value);
    if (!exists) {
      const opt = document.createElement("option");
      opt.value = value;
      opt.textContent = value;
      select.appendChild(opt);
    }
    select.value = value;
    document
      .getElementById("booking-form")
      ?.scrollIntoView({ behavior: "smooth" });
  }, 100);
}
window.setServiceType = setServiceType;

function copyBookingDetails(techId, stationId) {
  document.getElementById("technician-id").value = techId;
  // station-id is hidden but we set it anyway
  const stationInput = document.getElementById("station-id");
  if (stationInput) stationInput.value = stationId;

  showToast(`Đã copy KTV #${techId}`);
  window.scrollTo({ top: 0, behavior: "smooth" });
}
window.copyBookingDetails = copyBookingDetails;

// ========================================================
// 7. INVENTORY
// ========================================================

let inventoryItems = [];
let invSearchQuery = "";
let invStockFilter = "all";
let invCategoryFilter = "all";
let invView = "grid";

async function loadInventoryList() {
  const container = document.getElementById("inventory-list-container");
  const tbody = document.getElementById("inventory-table-body");
  if (container)
    container.innerHTML =
      '<div class="col-span-full text-center py-12 text-slate-500"><div class="animate-pulse">Đang tải danh sách vật tư...</div></div>';
  if (tbody) tbody.innerHTML = "";

  try {
    const items = await apiRequestCore(null, "/api/inventory/items");
    inventoryItems = Array.isArray(items) ? items : [];
    renderInventoryKPIs();
    renderCategoryChips();
    setStockFilter(invStockFilter);
    setInventoryView(invView);
  } catch (error) {
    console.error("Inventory load error:", error);
    if (container)
      container.innerHTML =
        '<div class="col-span-full text-center py-12 text-red-400">Lỗi tải danh sách vật tư.</div>';
  }
}
window.loadInventoryList = loadInventoryList;

function getStockStatus(item) {
  const q = Number(item.quantity) || 0;
  const min = Number(item.min_quantity) || 0;
  if (q <= 0)
    return {
      key: "out",
      text: "Hết hàng",
      dot: "bg-red-400",
      badge: "bg-red-500/15 text-red-300 border border-red-400/25",
      value: "text-red-300",
    };
  if (min > 0 && q <= min)
    return {
      key: "low",
      text: "Sắp hết",
      dot: "bg-amber-400",
      badge: "bg-amber-500/15 text-amber-300 border border-amber-400/25",
      value: "text-amber-300",
    };
  return {
    key: "in",
    text: "Còn hàng",
    dot: "bg-emerald-400",
    badge: "bg-emerald-500/15 text-emerald-300 border border-emerald-400/25",
    value: "text-emerald-300",
  };
}

function getFilteredInventory() {
  const q = invSearchQuery.trim().toLowerCase();
  return inventoryItems.filter((item) => {
    if (q) {
      const hay = `${item.name || ""} ${item.part_number || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (invStockFilter !== "all" && getStockStatus(item).key !== invStockFilter)
      return false;
    if (
      invCategoryFilter !== "all" &&
      (item.category || "Khác") !== invCategoryFilter
    )
      return false;
    return true;
  });
}

function renderInventoryKPIs() {
  const wrap = document.getElementById("inventory-kpis");
  if (!wrap) return;
  const total = inventoryItems.length;
  const value = inventoryItems.reduce(
    (s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 0),
    0
  );
  const low = inventoryItems.filter(
    (it) => getStockStatus(it).key === "low"
  ).length;
  const out = inventoryItems.filter(
    (it) => getStockStatus(it).key === "out"
  ).length;

  const card = (label, val, bg, txt, icon) => `
    <div class="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-4 md:p-5">
      <div class="flex items-center gap-2 mb-1.5">
        <span class="w-8 h-8 rounded-lg ${bg} ${txt} flex items-center justify-center shrink-0">${icon}</span>
        <span class="text-xl md:text-2xl font-extrabold text-white truncate">${val}</span>
      </div>
      <p class="text-xs md:text-sm text-slate-400">${label}</p>
    </div>`;

  wrap.innerHTML =
    card(
      "Tổng số phụ tùng",
      total,
      "bg-indigo-500/15",
      "text-indigo-300",
      '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/></svg>'
    ) +
    card(
      "Tổng giá trị kho",
      formatCurrency(value),
      "bg-emerald-500/15",
      "text-emerald-300",
      '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"/></svg>'
    ) +
    card(
      "Sắp hết hàng",
      low,
      "bg-amber-500/15",
      "text-amber-300",
      '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 9v2m0 4h.01M5 19h14a2 2 0 001.84-2.75L13.74 4a2 2 0 00-3.48 0L3.16 16.25A2 2 0 005 19z"/></svg>'
    ) +
    card(
      "Hết hàng",
      out,
      "bg-red-500/15",
      "text-red-300",
      '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>'
    );
}

function renderCategoryChips() {
  const wrap = document.getElementById("inventory-category-chips");
  if (!wrap) return;
  const cats = new Set();
  inventoryItems.forEach((it) => {
    if (it.category) cats.add(it.category);
  });
  if (cats.size === 0) {
    wrap.classList.add("hidden");
    wrap.classList.remove("flex");
    return;
  }
  wrap.classList.remove("hidden");
  wrap.classList.add("flex");
  const all = ["all", ...Array.from(cats)];
  wrap.innerHTML = all
    .map((c) => {
      const on = c === invCategoryFilter;
      const label = c === "all" ? "Tất cả loại" : c;
      return `<button onclick="setCategoryFilter('${String(c).replace(/'/g, "\\'")}')" class="px-3 py-1 rounded-full text-xs font-semibold border transition ${on ? "bg-indigo-600 text-white border-indigo-500" : "bg-white/[0.04] text-slate-400 border-white/10 hover:text-white"}">${label}</button>`;
    })
    .join("");
}

function onInventorySearch(v) {
  invSearchQuery = v;
  renderInventory();
}
window.onInventorySearch = onInventorySearch;

function setStockFilter(key) {
  invStockFilter = key;
  document
    .querySelectorAll("#inventory-stock-filter button")
    .forEach((b) => {
      const on = b.dataset.status === key;
      b.className = on
        ? "px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white shadow whitespace-nowrap"
        : "px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white whitespace-nowrap";
    });
  renderInventory();
}
window.setStockFilter = setStockFilter;

function setCategoryFilter(c) {
  invCategoryFilter = c;
  renderCategoryChips();
  renderInventory();
}
window.setCategoryFilter = setCategoryFilter;

function setInventoryView(view) {
  invView = view;
  const grid = document.getElementById("inventory-grid-view");
  const tbl = document.getElementById("inventory-table-view");
  const gBtn = document.getElementById("view-grid-btn");
  const tBtn = document.getElementById("view-table-btn");
  const active = "p-1.5 rounded-lg bg-indigo-600 text-white shadow";
  const idle = "p-1.5 rounded-lg text-slate-400 hover:text-white";
  if (view === "grid") {
    grid?.classList.remove("hidden");
    tbl?.classList.add("hidden");
    if (gBtn) gBtn.className = active;
    if (tBtn) tBtn.className = idle;
  } else {
    grid?.classList.add("hidden");
    tbl?.classList.remove("hidden");
    if (gBtn) gBtn.className = idle;
    if (tBtn) tBtn.className = active;
  }
  renderInventory();
}
window.setInventoryView = setInventoryView;

function renderInventory() {
  const filtered = getFilteredInventory();
  const countEl = document.getElementById("inventory-count");
  if (countEl)
    countEl.textContent = `Hiển thị ${filtered.length} / ${inventoryItems.length} phụ tùng`;
  if (invView === "grid") renderInventoryGrid(filtered);
  else renderInventoryTable(filtered);
}

function renderInventoryGrid(items) {
  const container = document.getElementById("inventory-list-container");
  if (!container) return;
  if (!items.length) {
    container.innerHTML = `
      <div class="col-span-full text-center py-16 text-slate-500">
        <svg class="w-10 h-10 mx-auto text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
        <p class="mt-3 font-medium text-slate-400">Không tìm thấy phụ tùng phù hợp.</p>
        <p class="text-xs">Thử thay đổi từ khóa hoặc bộ lọc.</p>
      </div>`;
    return;
  }
  container.innerHTML = items.map(renderInventoryCard).join("");
}

function renderInventoryCard(item) {
  const s = getStockStatus(item);
  const min = Number(item.min_quantity) || 0;
  const safeName = String(item.name || "").replace(/'/g, "\\'");
  return `
    <div class="group flex flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-4 hover:border-indigo-400/40 hover:bg-indigo-500/[0.04] hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-500/10 transition-all duration-200">
      <div class="flex items-start justify-between gap-2">
        <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold ${s.badge} rounded-full px-2.5 py-1">
          <span class="w-1.5 h-1.5 rounded-full ${s.dot}"></span>${s.text}
        </span>
        <span class="font-mono text-[11px] text-slate-500 truncate">#${item.part_number || "—"}</span>
      </div>
      <h3 class="mt-3 font-semibold text-white leading-snug line-clamp-2 min-h-[2.5rem]">${item.name || "Không tên"}</h3>
      <div class="mt-2 flex items-baseline gap-1.5">
        <span class="text-lg font-bold text-white">${formatCurrency(item.price)}</span>
        <span class="text-[11px] text-slate-500">/ đơn vị</span>
      </div>
      <div class="mt-3 pt-3 border-t border-white/5 grid grid-cols-2 gap-2">
        <div>
          <p class="text-[10px] text-slate-500 uppercase tracking-wider">Tồn kho</p>
          <p class="font-bold ${s.value} text-lg leading-tight">${item.quantity ?? 0}</p>
        </div>
        <div>
          <p class="text-[10px] text-slate-500 uppercase tracking-wider">Ngưỡng tối thiểu</p>
          <p class="font-semibold text-slate-300 text-lg leading-tight">${min || "—"}</p>
        </div>
      </div>
      <p class="mt-3 text-[11px] text-slate-500 flex items-center gap-1.5">
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
        Cập nhật ${formatRelativeTime(item.updated_at)}
      </p>
      <button onclick="navigateTo('booking'); setServiceType('${safeName}')"
        class="mt-3 w-full inline-flex items-center justify-center gap-2 bg-white/[0.05] hover:bg-indigo-600 text-slate-300 hover:text-white text-xs font-semibold py-2 rounded-lg border border-white/10 hover:border-indigo-500 transition">
        Đặt lịch với phụ tùng này
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
      </button>
    </div>`;
}

function renderInventoryTable(items) {
  const body = document.getElementById("inventory-table-body");
  if (!body) return;
  if (!items.length) {
    body.innerHTML = `<tr><td colspan="6" class="text-center py-14 text-slate-500">Không tìm thấy phụ tùng phù hợp.</td></tr>`;
    return;
  }
  body.innerHTML = items
    .map((item) => {
      const s = getStockStatus(item);
      const min = Number(item.min_quantity) || 0;
      return `
      <tr class="border-t border-white/5 hover:bg-white/[0.03] transition">
        <td class="px-4 py-3 font-mono text-xs text-slate-400">${item.part_number || "—"}</td>
        <td class="px-4 py-3 font-medium text-white max-w-[16rem] truncate">${item.name || "—"}</td>
        <td class="px-4 py-3 font-semibold text-white">${formatCurrency(item.price)}</td>
        <td class="px-4 py-3"><span class="${s.value} font-bold">${item.quantity ?? 0}</span>${min ? `<span class="text-slate-600"> / ${min}</span>` : ""}</td>
        <td class="px-4 py-3"><span class="inline-flex items-center gap-1.5 text-[11px] font-semibold ${s.badge} rounded-full px-2 py-0.5"><span class="w-1.5 h-1.5 rounded-full ${s.dot}"></span>${s.text}</span></td>
        <td class="px-4 py-3 text-xs text-slate-500">${formatRelativeTime(item.updated_at)}</td>
      </tr>`;
    })
    .join("");
}

function formatRelativeTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  const diff = Date.now() - d.getTime();
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "vừa xong";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} phút trước`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} giờ trước`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day} ngày trước`;
  return d.toLocaleDateString("vi-VN");
}

// ========================================================
// 8. MAINTENANCE (MY TASKS)
// ========================================================

async function loadMyTasks() {
  const container = document.getElementById("my-tasks-list-container");
  if (!container) return;
  container.innerHTML =
    '<div class="col-span-full text-center text-gray-400">Đang tải...</div>';

  try {
    const tasks = await apiRequestCore(
      TOKEN_KEY,
      "/api/maintenance/my-tasks",
      "GET"
    );
    if (!tasks || tasks.length === 0) {
      container.innerHTML =
        '<div class="col-span-full text-center text-gray-500">Bạn chưa có công việc bảo trì nào.</div>';
      return;
    }
    container.innerHTML = tasks.map(renderTaskCard).join("");
  } catch (error) {
    container.innerHTML =
      '<div class="col-span-full text-center text-red-400">Lỗi tải danh sách công việc.</div>';
  }
}

function renderTaskCard(task) {
  const status = getStatusBadge(task.status, "maintenance");
  const date = new Date(task.created_at).toLocaleDateString("vi-VN");

  return `
        <div class="bg-gray-800 p-5 rounded-lg shadow-md border-l-4 ${status.class.includes("green")
      ? "border-green-500"
      : "border-blue-500"
    }">
            <div class="flex justify-between items-start">
                <div>
                    <h3 class="text-xl font-bold text-white">${task.description
    }</h3>
                    <p class="text-sm text-gray-400 mt-1">Booking: #${task.booking_id
    } | Task: #${task.id}</p>
                    <p class="text-sm text-gray-300 mt-1">VIN: <span class="font-mono text-indigo-400">${task.vehicle_vin
    }</span></p>
                    <p class="text-xs text-gray-500 mt-2">Ngày tạo: ${date}</p>
                </div>
                <div class="text-right">
                    <span class="px-3 py-1 rounded-full text-sm font-medium ${status.class
    }">${status.text}</span>
                </div>
            </div>
        </div>
    `;
}

// ========================================================
// 9. FINANCE (INVOICES & PAYMENTS)
// ========================================================

function showHistory(type, element) {
  // Reset tabs
  document
    .querySelectorAll('#invoice-history-page button[id^="tab-"]')
    .forEach((tab) => {
      tab.className =
        "px-4 py-2 rounded-lg text-sm font-semibold text-slate-400 hover:text-white transition";
    });
  // Set active tab
  element.className =
    "px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white shadow transition";

  // Toggle content
  document
    .querySelectorAll(".history-content")
    .forEach((content) => content.classList.add("hidden"));
  document.getElementById(`history-content-${type}`).classList.remove("hidden");

  if (type === "invoices") loadMyInvoicesList();
  if (type === "payments") loadMyPaymentHistoryList();
}
window.showHistory = showHistory;

let financeInvoices = [];
let finSearchQuery = "";
let finStatusFilter = "all";

function finStatusStyle(status) {
  switch ((status || "").toLowerCase()) {
    case "paid":
      return {
        text: "Đã thanh toán",
        dot: "bg-emerald-400",
        badge: "bg-emerald-500/15 text-emerald-300 border border-emerald-400/25",
      };
    case "pending":
      return {
        text: "Chờ thanh toán",
        dot: "bg-amber-400",
        badge: "bg-amber-500/15 text-amber-300 border border-amber-400/25",
      };
    case "canceled":
    case "cancelled":
      return {
        text: "Đã hủy",
        dot: "bg-red-400",
        badge: "bg-red-500/15 text-red-300 border border-red-400/25",
      };
    default:
      return {
        text: status || "—",
        dot: "bg-slate-400",
        badge: "bg-slate-500/15 text-slate-300 border border-white/10",
      };
  }
}

async function loadMyInvoicesList() {
  const container = document.getElementById("invoice-list-container");
  if (container)
    container.innerHTML =
      '<div class="text-center text-slate-500 py-10">Đang tải hóa đơn...</div>';

  try {
    const invoices = await apiRequestCore(TOKEN_KEY, "/api/invoices/my", "GET");
    financeInvoices = Array.isArray(invoices) ? invoices : [];
    renderFinanceKPIs();
    setFinStatusFilter(finStatusFilter);
  } catch (e) {
    if (container)
      container.innerHTML =
        '<div class="text-center text-red-400 py-8">Lỗi tải hóa đơn.</div>';
  }
}

function renderFinanceKPIs() {
  const wrap = document.getElementById("finance-kpis");
  if (!wrap) return;
  const total = financeInvoices.length;
  const paid = financeInvoices.filter((i) => i.status === "paid").length;
  const unpaid = total - paid;
  const sum = financeInvoices.reduce(
    (s, i) => s + (Number(i.total_amount) || 0),
    0
  );
  const card = (label, val, bg, txt, icon) => `
    <div class="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-4 md:p-5">
      <div class="flex items-center gap-2 mb-1.5">
        <span class="w-8 h-8 rounded-lg ${bg} ${txt} flex items-center justify-center shrink-0">${icon}</span>
        <span class="text-lg md:text-2xl font-extrabold text-white truncate">${val}</span>
      </div>
      <p class="text-xs md:text-sm text-slate-400">${label}</p>
    </div>`;
  wrap.innerHTML =
    card(
      "Tổng hóa đơn",
      total,
      "bg-indigo-500/15",
      "text-indigo-300",
      '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>'
    ) +
    card(
      "Đã thanh toán",
      paid,
      "bg-emerald-500/15",
      "text-emerald-300",
      '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M5 13l4 4L19 7"/></svg>'
    ) +
    card(
      "Chưa thanh toán",
      unpaid,
      "bg-amber-500/15",
      "text-amber-300",
      '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>'
    ) +
    card(
      "Tổng giá trị",
      formatCurrency(sum),
      "bg-sky-500/15",
      "text-sky-300",
      '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"/></svg>'
    );
}

function getFilteredInvoices() {
  const q = finSearchQuery.trim().toLowerCase();
  return financeInvoices.filter((inv) => {
    if (q) {
      const hay = `#${inv.id} booking #${inv.booking_id}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (finStatusFilter === "paid" && inv.status !== "paid") return false;
    if (finStatusFilter === "unpaid" && inv.status === "paid") return false;
    return true;
  });
}

function renderFinanceInvoices() {
  const container = document.getElementById("invoice-list-container");
  const countEl = document.getElementById("finance-count");
  const filtered = getFilteredInvoices();
  if (countEl)
    countEl.textContent = `Hiển thị ${filtered.length} / ${financeInvoices.length} hóa đơn`;
  if (!container) return;
  if (!filtered.length) {
    container.innerHTML = `
      <div class="text-center py-14 text-slate-500 rounded-2xl border border-white/10 bg-white/[0.02]">
        <svg class="w-10 h-10 mx-auto text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
        <p class="mt-3 font-medium text-slate-400">Không tìm thấy hóa đơn.</p>
        <p class="text-xs">Thử thay đổi từ khóa hoặc bộ lọc.</p>
      </div>`;
    return;
  }
  container.innerHTML = filtered.map(renderInvoiceCard).join("");
}

function onFinSearch(v) {
  finSearchQuery = v;
  renderFinanceInvoices();
}
window.onFinSearch = onFinSearch;

function setFinStatusFilter(k) {
  finStatusFilter = k;
  document
    .querySelectorAll("#finance-status-filter button")
    .forEach((b) => {
      const on = b.dataset.status === k;
      b.className = on
        ? "px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white shadow whitespace-nowrap"
        : "px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white whitespace-nowrap";
    });
  renderFinanceInvoices();
}
window.setFinStatusFilter = setFinStatusFilter;

function renderInvoiceCard(inv) {
  const s = finStatusStyle(inv.status);
  const isPaid = inv.status === "paid";
  const date = new Date(inv.created_at).toLocaleDateString("vi-VN");
  const action = isPaid
    ? `<span class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-400/20 rounded-lg px-3 py-2">
         <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" d="M5 13l4 4L19 7"/></svg> Đã thanh toán
       </span>`
    : `<button onclick="showPaymentModal(${inv.id}, ${inv.total_amount}, '${inv.status}')"
         class="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-2 rounded-lg shadow-lg shadow-emerald-600/20 transition">
         <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg> Thanh toán
       </button>`;
  return `
    <div class="rounded-2xl border border-white/10 bg-white/[0.04] p-4 md:p-5 hover:border-indigo-400/40 transition">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-4 min-w-0">
          <div class="w-12 h-12 rounded-xl ${isPaid ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"} flex items-center justify-center shrink-0">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h4 class="font-bold text-white">Hóa đơn #${inv.id}</h4>
              <span class="font-mono text-[11px] text-slate-500">Booking #${inv.booking_id}</span>
            </div>
            <p class="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg> ${date}
            </p>
          </div>
        </div>
        <div class="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
          <p class="text-xl font-extrabold text-white">${formatCurrency(inv.total_amount)}</p>
          <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold ${s.badge} rounded-full px-2.5 py-1 whitespace-nowrap"><span class="w-1.5 h-1.5 rounded-full ${s.dot}"></span>${s.text}</span>
        </div>
      </div>
      <div class="mt-4 pt-4 border-t border-white/5 flex items-center justify-end gap-2">
        <button onclick="showInvoiceDetails(${inv.id})" class="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 hover:text-white bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-400/20 rounded-lg px-3 py-2 transition">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg> Chi tiết
        </button>
        ${action}
      </div>
    </div>`;
}

async function loadMyPaymentHistoryList() {
  const container = document.getElementById("payment-history-list-container");
  if (!container) return;
  container.innerHTML =
    '<div class="text-center text-slate-500 py-10">Đang tải giao dịch...</div>';
  try {
    const history = await apiRequestCore(
      TOKEN_KEY,
      "/api/payments/history/my",
      "GET"
    );
    if (!history || !history.length) {
      container.innerHTML = `
        <div class="text-center py-14 text-slate-500 rounded-2xl border border-white/10 bg-white/[0.02]">
          <svg class="w-10 h-10 mx-auto text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
          <p class="mt-3 font-medium text-slate-400">Chưa có giao dịch nào.</p>
        </div>`;
      return;
    }
    container.innerHTML = history.map(renderPaymentRow).join("");
  } catch (e) {
    container.innerHTML =
      '<div class="text-center text-red-400 py-8">Lỗi tải lịch sử giao dịch.</div>';
  }
}

function renderPaymentRow(t) {
  const s = finStatusStyle(t.status);
  const dt = new Date(t.created_at).toLocaleString("vi-VN");
  return `
    <div class="rounded-2xl border border-white/10 bg-white/[0.04] p-4 hover:border-indigo-400/40 transition flex items-center justify-between gap-4">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-11 h-11 rounded-xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center shrink-0">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
        </div>
        <div class="min-w-0">
          <p class="font-semibold text-white">Giao dịch #${t.id}</p>
          <p class="text-xs text-slate-500 mt-0.5">${t.method ? t.method.toUpperCase() : "—"} · ${dt}</p>
        </div>
      </div>
      <div class="text-right shrink-0">
        <p class="font-bold text-white">${formatCurrency(t.amount)}</p>
        <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold ${s.badge} rounded-full px-2 py-0.5 mt-1 whitespace-nowrap"><span class="w-1.5 h-1.5 rounded-full ${s.dot}"></span>${s.text}</span>
      </div>
    </div>`;
}

// --- Invoice Details Modal ---
const invoiceDetailModal = document.getElementById("invoice-detail-modal");
function closeInvoiceDetailModal() {
  invoiceDetailModal?.classList.add("hidden");
}
window.closeInvoiceDetailModal = closeInvoiceDetailModal;

async function showInvoiceDetails(invoiceId) {
  try {
    const detail = await apiRequestCore(
      TOKEN_KEY,
      `/api/invoices/${invoiceId}`,
      "GET"
    );

    const status = getStatusBadge(detail.status, "invoice");
    document.getElementById("invoice-detail-id").textContent = detail.id;
    document.getElementById("invoice-detail-date").textContent = new Date(
      detail.created_at
    ).toLocaleString("vi-VN");
    document.getElementById("invoice-detail-status").textContent = status.text;
    document.getElementById(
      "invoice-detail-status"
    ).className = `px-3 py-1 rounded text-sm font-bold ${status.class}`;
    document.getElementById("invoice-detail-total").textContent =
      formatCurrency(detail.total_amount);

    const tbody = document.getElementById("invoice-items-table-body");
    tbody.innerHTML = detail.items
      .map(
        (item) => `
            <tr class="text-gray-300">
                <td class="px-4 py-3">${item.description}</td>
                <td class="px-4 py-3 text-right">${item.quantity}</td>
                <td class="px-4 py-3 text-right">${formatCurrency(
          item.unit_price
        )}</td>
                <td class="px-4 py-3 text-right font-medium text-white">${formatCurrency(
          item.sub_total
        )}</td>
            </tr>
        `
      )
      .join("");

    invoiceDetailModal?.classList.remove("hidden");
  } catch (e) {
    console.error(e);
    showToast("Lỗi tải chi tiết", true);
  }
}
window.showInvoiceDetails = showInvoiceDetails;

// --- Payment Modal & Process ---
const paymentModal = document.getElementById("payment-modal");
window.currentTransaction = null;

function showPaymentModal(invoiceId, amount, status) {
  if (status === "paid") return showToast("Đã thanh toán rồi.", true);

  paymentModal.classList.remove("hidden");
  paymentModal.dataset.invoiceId = invoiceId;
  paymentModal.dataset.amount = amount;

  document.getElementById("payment-invoice-id").textContent = invoiceId;
  document.getElementById("payment-amount").textContent =
    formatCurrency(amount);

  // Reset view
  document
    .getElementById("payment-method-selection")
    .classList.remove("hidden");
  document.getElementById("payment-details-container").classList.add("hidden");
  document.getElementById("qr-code-display").classList.add("hidden");
  document.getElementById("bank-info-display").classList.add("hidden");
}
window.showPaymentModal = showPaymentModal;

function closePaymentModal() {
  paymentModal.classList.add("hidden");
  window.currentTransaction = null;
  // Refresh list
  loadMyInvoicesList();
}
window.closePaymentModal = closePaymentModal;

async function processPayment(method) {
  const invoiceId = paymentModal.dataset.invoiceId;
  const amount = parseFloat(paymentModal.dataset.amount);

  try {
    const res = await apiRequestCore(
      TOKEN_KEY,
      `/api/invoices/${invoiceId}/pay`,
      "POST",
      { method, amount }
    );
    window.currentTransaction = res.transaction;
    const details = JSON.parse(res.transaction.payment_data);

    // UI Update
    document.getElementById("payment-method-selection").classList.add("hidden");
    document
      .getElementById("payment-details-container")
      .classList.remove("hidden");

    document.getElementById("test-code-display").textContent =
      details.test_code || res.transaction.pg_transaction_id;

    if (method === "momo_qr") {
      document.getElementById("qr-code-display").classList.remove("hidden");
      document.getElementById("qr-image").src = details.qr_code_url;
      document.getElementById("payment-note-qr").textContent =
        details.payment_text;
    } else {
      document.getElementById("bank-info-display").classList.remove("hidden");
      document.getElementById("bank-name").textContent = details.bank_name;
      document.getElementById("account-name").textContent =
        details.account_name;
      document.getElementById("account-number").textContent =
        details.account_number;
      document.getElementById("amount-bank").textContent = formatCurrency(
        details.amount
      );
      document.getElementById("payment-note-bank").textContent = details.note;
    }
  } catch (e) {
    console.error(e);
  }
}
window.processPayment = processPayment;

async function simulatePaymentSuccess() {
  if (!window.currentTransaction) return showToast("Chưa có giao dịch.", true);

  if (!confirm("Xác nhận mô phỏng thanh toán thành công?")) return;

  try {
    await apiRequestCore(null, "/api/payments/webhook", "POST", {
      pg_transaction_id: window.currentTransaction.pg_transaction_id,
      status: "success",
    });
    showToast("✅ Thanh toán thành công!");
    closePaymentModal();
  } catch (e) {
    console.error(e);
  }
}
window.simulatePaymentSuccess = simulatePaymentSuccess;

// ========================================================
// 10. NOTIFICATIONS
// ========================================================

function toggleNotificationDropdown() {
  const dropdown = document.getElementById("notification-dropdown");
  dropdown?.classList.toggle("hidden");
  if (!dropdown?.classList.contains("hidden")) loadUserNotifications();
}
window.toggleNotificationDropdown = toggleNotificationDropdown;

// Close dropdown when clicking outside
document.addEventListener("click", (e) => {
  const dropdown = document.getElementById("notification-dropdown");
  const btn = e.target.closest("button");
  if (
    dropdown &&
    !dropdown.contains(e.target) &&
    !btn?.onclick?.toString().includes("toggleNotificationDropdown")
  ) {
    dropdown.classList.add("hidden");
  }
});

async function loadUserNotifications() {
  const list = document.getElementById("notification-list");
  const badge = document.getElementById("notification-badge");
  if (!list) return;

  try {
    const notifs = await apiRequestCore(
      TOKEN_KEY,
      "/api/notifications/my-notifications",
      "GET"
    );
    const unread = notifs.filter((n) => n.status !== "read").length;

    if (badge) {
      badge.textContent = unread > 99 ? "99+" : unread;
      badge.classList.toggle("hidden", unread === 0);
    }

    if (notifs.length === 0) {
      list.innerHTML =
        '<div class="p-4 text-center text-gray-500">Không có thông báo.</div>';
      return;
    }

    list.innerHTML = notifs
      .map((n) => {
        const isUnread = n.status !== "read";
        return `
            <div onclick="markNotificationAsRead(${n.id})" 
                 class="p-3 border-b border-gray-700 hover:bg-gray-700 cursor-pointer ${isUnread ? "bg-blue-900/30" : ""
          }">
                <div class="flex justify-between items-start">
                    <h4 class="font-semibold text-indigo-400 text-sm">${n.title
          }</h4>
                    ${isUnread
            ? '<span class="w-2 h-2 bg-blue-500 rounded-full"></span>'
            : ""
          }
                </div>
                <p class="text-sm text-gray-300 mt-1">${n.message}</p>
                <p class="text-xs text-gray-500 mt-1">${formatDateTime(
            n.created_at
          )}</p>
            </div>`;
      })
      .join("");
  } catch (e) {
    console.error(e);
  }
}
window.loadUserNotifications = loadUserNotifications;

async function markNotificationAsRead(id) {
  try {
    await apiRequestCore(TOKEN_KEY, `/api/notifications/${id}/read`, "PUT");
    loadUserNotifications();
  } catch (e) {
    console.error(e);
  }
}
window.markNotificationAsRead = markNotificationAsRead;

async function markAllNotificationsAsRead() {
  try {
    await apiRequestCore(TOKEN_KEY, "/api/notifications/read-all", "PUT");
    loadUserNotifications();
  } catch (e) {
    console.error(e);
  }
}
window.markAllNotificationsAsRead = markAllNotificationsAsRead;

// ========================================================
// 11. INITIALIZATION & EVENT LISTENERS
// ========================================================

// Helper reset form
function resetForgetForm() {
  document.getElementById("forget-password-form")?.classList.remove("hidden");
  document.getElementById("reset-password-form")?.classList.add("hidden");
  document.getElementById("forget-email").value = "";
  document.getElementById("otp-code").value = "";
  document.getElementById("new-password").value = "";
}

document.addEventListener("DOMContentLoaded", () => {
  updateNav();

  // Check Auth on Init
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) logout();
      else {
        currentUserId = payload.sub;
        navigateTo("home");
      }
    } catch {
      logout();
    }
  } else {
    navigateTo("login");
  }

  // --- Login Form ---
  document
    .getElementById("login-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email_username = document.getElementById(
        "login-email-username"
      ).value;
      const password = document.getElementById("login-password").value;

      try {
        const data = await apiRequestCore(null, "/api/login", "POST", {
          email_username,
          password,
        });
        if (data?.access_token) {
          localStorage.setItem(TOKEN_KEY, data.access_token);
          showToast("Đăng nhập thành công!");

          const payload = JSON.parse(atob(data.access_token.split(".")[1]));
          currentUserId = payload.sub;

          if (payload.role === "admin") window.location.href = "/admin.html";
          else if (payload.role === "technician") {
            localStorage.setItem("tech_access_token", data.access_token);
            window.location.href = "/technician.html";
          } else {
            updateNav();
            navigateTo("home");
            // Initialize chat after login
            initializeChat();
          }
        }
      } catch (e) {
        console.error(e);
      }
    });

  // --- Register Form ---
  document
    .getElementById("register-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await apiRequestCore(null, "/api/register", "POST", {
          username: document.getElementById("register-username").value,
          email: document.getElementById("register-email").value,
          password: document.getElementById("register-password").value,
        });
        showToast("Đăng ký thành công! Vui lòng đăng nhập.");
        e.target.reset();
        navigateTo("login");
      } catch (e) {
        console.error(e);
      }
    });

  // --- Profile Update ---
  document
    .getElementById("profile-update-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = {
        full_name: document.getElementById("profile-fullname").value,
        phone_number: document.getElementById("profile-phone").value,
        address: document.getElementById("profile-address").value,
        vehicle_model: document.getElementById("profile-vehicle-model").value,
        vin_number: document.getElementById("profile-vin-number").value,
      };
      try {
        await apiRequestCore(TOKEN_KEY, "/api/profile", "PUT", data);
        showToast("Cập nhật hồ sơ thành công!");
        loadProfileDetails();
      } catch (e) {
        console.error(e);
      }
    });

  // --- Booking Submit ---
  document
    .getElementById("booking-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const centerId = document.getElementById("center-id").value;

      if (!centerId) {
        showToast("Vui lòng chọn Chi Nhánh!", true);
        return;
      }

      const data = {
        service_type: document.getElementById("service-type").value,
        technician_id: parseInt(document.getElementById("technician-id").value),
        station_id: parseInt(document.getElementById("station-id")?.value || 1),
        center_id: parseInt(centerId),
        start_time: document.getElementById("start-time").value + ":00",
        end_time: document.getElementById("end-time").value + ":00",
        priority: document.getElementById("booking-priority")?.value || "medium",
        notes: document.getElementById("booking-notes")?.value || "",
      };

      try {
        await apiRequestCore(TOKEN_KEY, "/api/bookings/items", "POST", data);
        showToast("Đặt lịch thành công!");
        e.target.reset();
        navigateTo("profile"); // Chuyển về profile để xem lịch sử
      } catch (e) {
        console.error(e);
      }
    });

  // --- Forgot Password Flow ---
  const forgetForm = document.getElementById("forget-password-form");
  if (forgetForm) {
    forgetForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("forget-email").value;
      try {
        await apiRequestCore(null, "/api/send-otp", "POST", { email });
        showToast("Đã gửi mã OTP!");
        document.getElementById("reset-email-hidden").value = email;
        forgetForm.classList.add("hidden");
        document
          .getElementById("reset-password-form")
          .classList.remove("hidden");
      } catch (e) {
        console.error(e);
      }
    });
  }

  const resetForm = document.getElementById("reset-password-form");
  if (resetForm) {
    resetForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await apiRequestCore(null, "/api/reset-password", "POST", {
          email: document.getElementById("reset-email-hidden").value,
          otp: document.getElementById("otp-code").value,
          new_password: document.getElementById("new-password").value,
        });
        showToast("Đổi mật khẩu thành công!");
        navigateTo("login");
      } catch (e) {
        console.error(e);
      }
    });
  }

  // Initialize chat after DOM loaded
  initializeChat();
});

// ========================
// CHAT FUNCTIONALITY
// ========================

const CHAT_API_URL = `${API_BASE_URL}/api/chat`;
let chatSocket = null;
let currentChatRoom = null;
let chatOpen = false;
let typingTimeout = null;

function getChatUserInfo() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return {
      id: payload.sub,
      username: payload.username || "User",
      fullname: payload.fullname || payload.username || "User",
      role: payload.role
    };
  } catch (e) {
    return null;
  }
}

function initializeChat() {
  const chatBtn = document.getElementById("chat-toggle-btn");
  if (!chatBtn) return;

  const user = getChatUserInfo();
  if (!user) {
    chatBtn.style.display = "none";
    return;
  }

  // Only show for regular users, not admin/technician
  if (user.role !== "admin" && user.role !== "technician") {
    chatBtn.style.display = "block";

    // Connect to Socket.IO
    connectChatSocket();

    // Load existing chat room or create new one
    loadOrCreateChatRoom();
  } else {
    chatBtn.style.display = "none";
  }
}

function connectChatSocket() {
  if (chatSocket) return;

  chatSocket = io("/", {
    path: "/socket.io",
    transports: ["websocket", "polling"]
  });

  chatSocket.on("connect", () => {
    console.log("✅ Connected to chat server");
    updateChatStatus("Đã kết nối");
  });

  chatSocket.on("disconnect", () => {
    console.log("❌ Disconnected from chat server");
    updateChatStatus("Mất kết nối");
  });

  chatSocket.on("new_message", (message) => {
    appendChatMessage(message);

    // Show notification if chat is closed
    if (!chatOpen && message.sender_role !== "user") {
      showChatNotification();
    }
  });

  chatSocket.on("user_typing", (data) => {
    document.getElementById("typing-indicator").classList.remove("hidden");
  });

  chatSocket.on("user_stop_typing", (data) => {
    document.getElementById("typing-indicator").classList.add("hidden");
  });

  chatSocket.on("room_status_changed", (room) => {
    currentChatRoom = room;
    updateChatStatus(room.status === "active" ? "Đang hỗ trợ" : "Đang chờ");
  });
}

async function loadOrCreateChatRoom() {
  const user = getChatUserInfo();
  if (!user) return;

  try {
    // Get user's chat rooms
    const response = await fetch(`${CHAT_API_URL}/rooms/user/${user.id}`);
    const data = await response.json();

    if (data.rooms && data.rooms.length > 0) {
      // Use the most recent room that's not closed
      const activeRoom = data.rooms.find(r => r.status !== "closed");
      if (activeRoom) {
        currentChatRoom = activeRoom;
        joinChatRoom(activeRoom.id);
        loadChatMessages(activeRoom.id);
        updateChatStatus(activeRoom.status === "active" ? "Đang hỗ trợ" : "Đang chờ");
        return;
      }
    }

    // Create new room if no active room exists
    await createNewChatRoom();
  } catch (error) {
    console.error("Error loading chat room:", error);
  }
}

async function createNewChatRoom() {
  const user = getChatUserInfo();
  if (!user) return;

  try {
    const response = await fetch(`${CHAT_API_URL}/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: user.id,
        user_name: user.fullname,
        subject: "Hỗ trợ khách hàng"
      })
    });

    const data = await response.json();
    if (data.success) {
      currentChatRoom = data.room;
      joinChatRoom(data.room.id);
      loadChatMessages(data.room.id);
      updateChatStatus("Đang chờ");
    }
  } catch (error) {
    console.error("Error creating chat room:", error);
  }
}

function joinChatRoom(roomId) {
  if (chatSocket) {
    chatSocket.emit("join_room", { room_id: roomId });
  }
}

async function loadChatMessages(roomId) {
  try {
    const response = await fetch(`${CHAT_API_URL}/rooms/${roomId}/messages`);
    const data = await response.json();

    const messagesContainer = document.getElementById("chat-messages");
    messagesContainer.innerHTML = "";

    if (data.messages && data.messages.length > 0) {
      data.messages.forEach(msg => appendChatMessage(msg, false));
    } else {
      messagesContainer.innerHTML = `
        <div class="text-center text-gray-500 text-sm py-8">
          Chào mừng! Hãy gửi tin nhắn để bắt đầu trò chuyện.
        </div>
      `;
    }

    scrollChatToBottom();
  } catch (error) {
    console.error("Error loading messages:", error);
  }
}

function toggleChat() {
  chatOpen = !chatOpen;
  const widget = document.getElementById("chat-widget");
  const iconOpen = document.getElementById("chat-icon-open");
  const iconClose = document.getElementById("chat-icon-close");

  if (chatOpen) {
    widget.classList.remove("hidden");
    iconOpen.classList.add("hidden");
    iconClose.classList.remove("hidden");
    document.getElementById("chat-input").focus();
    clearChatNotification();

    // Mark messages as read
    if (currentChatRoom) {
      markMessagesAsRead(currentChatRoom.id);
    }
  } else {
    widget.classList.add("hidden");
    iconOpen.classList.remove("hidden");
    iconClose.classList.add("hidden");
  }
}

function handleChatKeyPress(event) {
  if (event.key === "Enter") {
    sendChatMessage();
  } else {
    // Send typing indicator
    if (chatSocket && currentChatRoom) {
      const user = getChatUserInfo();
      if (!user) return;

      chatSocket.emit("typing", {
        room_id: currentChatRoom.id,
        user_name: user.fullname
      });

      // Clear previous timeout
      if (typingTimeout) clearTimeout(typingTimeout);

      // Stop typing after 2 seconds
      typingTimeout = setTimeout(() => {
        const u = getChatUserInfo();
        if (u) {
          chatSocket.emit("stop_typing", {
            room_id: currentChatRoom.id,
            user_name: u.fullname
          });
        }
      }, 2000);
    }
  }
}

async function sendChatMessage() {
  const input = document.getElementById("chat-input");
  const message = input.value.trim();

  if (!message || !currentChatRoom) return;

  const user = getChatUserInfo();
  if (!user) return;

  const messageData = {
    room_id: currentChatRoom.id,
    sender_id: user.id,
    sender_name: user.fullname,
    sender_role: "user",
    message: message,
    message_type: "text"
  };

  // Send via Socket.IO
  if (chatSocket) {
    chatSocket.emit("send_message", messageData);
    chatSocket.emit("stop_typing", {
      room_id: currentChatRoom.id,
      user_name: user.fullname
    });
  }

  input.value = "";
}

function appendChatMessage(message, scroll = true) {
  const messagesContainer = document.getElementById("chat-messages");
  const user = getChatUserInfo();
  if (!user) return;

  // Remove welcome message if exists
  const welcomeMsg = messagesContainer.querySelector(".text-center");
  if (welcomeMsg) welcomeMsg.remove();

  const isOwnMessage = message.sender_id === user.id;
  const isSystem = message.message_type === "system";

  const messageDiv = document.createElement("div");

  if (isSystem) {
    messageDiv.className = "text-center text-gray-500 text-xs py-2";
    messageDiv.innerHTML = `<span class="bg-gray-800 px-3 py-1 rounded-full">${message.message}</span>`;
  } else {
    messageDiv.className = `flex ${isOwnMessage ? "justify-end" : "justify-start"}`;
    messageDiv.innerHTML = `
      <div class="max-w-[70%]">
        <div class="text-xs ${isOwnMessage ? "text-right" : "text-left"} mb-1 text-gray-400">
          ${message.sender_name}
        </div>
        <div class="${isOwnMessage ? "bg-indigo-600" : "bg-gray-700"} text-white px-4 py-2 rounded-lg">
          ${escapeHtml(message.message)}
        </div>
        <div class="text-xs ${isOwnMessage ? "text-right" : "text-left"} mt-1 text-gray-500">
          ${formatChatTime(message.created_at)}
        </div>
      </div>
    `;
  }

  messagesContainer.appendChild(messageDiv);

  if (scroll) {
    scrollChatToBottom();
  }
}

function scrollChatToBottom() {
  const messagesContainer = document.getElementById("chat-messages");
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function updateChatStatus(status) {
  document.getElementById("chat-status-indicator").textContent = `(${status})`;
}

function showChatNotification() {
  const badge = document.getElementById("chat-unread-badge");
  badge.classList.remove("hidden");

  // Get current count and increment
  let count = parseInt(badge.textContent || "0") + 1;
  badge.textContent = count > 9 ? "9+" : count;
}

function clearChatNotification() {
  const badge = document.getElementById("chat-unread-badge");
  badge.classList.add("hidden");
  badge.textContent = "";
}

async function markMessagesAsRead(roomId) {
  const user = getChatUserInfo();
  if (!user) return;

  try {
    await fetch(`${CHAT_API_URL}/rooms/${roomId}/read`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: user.id })
    });
  } catch (error) {
    console.error("Error marking messages as read:", error);
  }
}

function formatChatTime(timestamp) {
  if (!timestamp) return "";

  // Parse timestamp - handle both ISO string and Python datetime string
  let date;
  if (typeof timestamp === 'string') {
    // If timestamp doesn't end with 'Z', it's likely server local time, treat as UTC
    if (!timestamp.endsWith('Z') && !timestamp.includes('+')) {
      date = new Date(timestamp + 'Z');
    } else {
      date = new Date(timestamp);
    }
  } else {
    date = new Date(timestamp);
  }

  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);

  // Handle negative differences (future dates due to timezone issues)
  if (diffMins < 0) return "Vừa xong";
  if (diffMins < 1) return "Vừa xong";
  if (diffMins < 60) return `${diffMins} phút trước`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;

  return date.toLocaleDateString("vi-VN", {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
