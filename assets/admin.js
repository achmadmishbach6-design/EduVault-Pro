const ADMIN_AUTH = {
  user: "zeeo",
  passHash: "admin1234" // ganti hash sesuai password kamu
};

const STORAGE_KEY = "eduvault_draft_catalog";
const SESSION_KEY = "eduvault_admin_logged_in";
const DEFAULT_WHATSAPP = "6282371729760";
const DEFAULT_ADMIN_NAME = "Zeeo";

let catalogData = {
  whatsapp: DEFAULT_WHATSAPP,
  adminName: DEFAULT_ADMIN_NAME,
  items: []
};

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

document.addEventListener("DOMContentLoaded", () => {
  if (sessionStorage.getItem(SESSION_KEY) === "1") {
    showDashboard();
  }
  document.getElementById("loginForm").addEventListener("submit", handleLogin);
  document.getElementById("itemForm").addEventListener("submit", handleSaveItem);
});

async function handleLogin(e) {
  e.preventDefault();
  const user = document.getElementById("adminUser").value.trim();
  const pass = document.getElementById("adminPass").value;
  const errEl = document.getElementById("loginError");
  const hash = await sha256(pass);

  if (user === ADMIN_AUTH.user && hash === ADMIN_AUTH.passHash) {
    errEl.classList.add("hidden");
    sessionStorage.setItem(SESSION_KEY, "1");
    showDashboard();
  } else {
    errEl.textContent = "Username atau password salah.";
    errEl.classList.remove("hidden");
  }
}

function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  location.reload();
}

async function showDashboard() {
  document.getElementById("loginScreen").classList.add("hidden");
  document.getElementById("dashboardScreen").classList.remove("hidden");
  await loadCatalog();
  renderTable();
}

function normalizeCatalog(raw) {
  const items = Array.isArray(raw?.items) ? raw.items : [];
  return {
    whatsapp: String(raw?.whatsapp || DEFAULT_WHATSAPP).replace(/\D/g, "") || DEFAULT_WHATSAPP,
    adminName: String(raw?.adminName || DEFAULT_ADMIN_NAME).trim() || DEFAULT_ADMIN_NAME,
    items: items.map((item, idx) => ({
      id: Number(item.id) || Date.now() + idx,
      type: item.type === "video" ? "video" : "doc",
      category: String(item.category || "Modul Ajar").trim(),
      title: String(item.title || "").trim(),
      grade: String(item.grade || "").trim(),
      url: String(item.url || "").trim(),
      desc: String(item.desc || "").trim()
    }))
  };
}

async function loadCatalog() {
  const savedDraft = localStorage.getItem(STORAGE_KEY);
  if (savedDraft) {
    try {
      catalogData = normalizeCatalog(JSON.parse(savedDraft));
      setStatus("Memakai draf lokal browser");
      return;
    } catch (_) {}
  }
  await resetDraftToFile(false);
}

async function resetDraftToFile(notify = true) {
  try {
    const res = await fetch(`./data/items.json?v=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    catalogData = normalizeCatalog(await res.json());
    localStorage.setItem(STORAGE_KEY, JSON.stringify(catalogData));
    renderTable();
    if (notify) setStatus("Dimuat ulang dari data/items.json");
  } catch (err) {
    setStatus("Gagal memuat items.json: " + err.message, true);
  }
}

function saveDraft() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(catalogData));
  setStatus("Tersimpan di draf browser");
}

function showFormError(msg) {
  const el = document.getElementById("formFeedback");
  el.textContent = msg;
  el.classList.remove("hidden");
  setStatus(msg, true);
}

function clearFormError() {
  const el = document.getElementById("formFeedback");
  el.textContent = "";
  el.classList.add("hidden");
}

function handleSaveItem(e) {
  e.preventDefault();
  clearFormError();

  const idVal = document.getElementById("itemId").value;
  const type = document.getElementById("itemType").value;
  const category = document.getElementById("itemCategory").value;
  const title = document.getElementById("itemTitle").value.trim();
  const grade = document.getElementById("itemGrade").value.trim();
  const url = document.getElementById("itemUrl").value.trim();
  const desc = document.getElementById("itemDesc").value.trim();

  if (!title) return showFormError("Judul wajib diisi.");
  if (!grade) return showFormError("Jenjang / Kelas wajib diisi.");
  if (!desc) return showFormError("Deskripsi singkat wajib diisi.");
  if (type === "video" && !/^https?:\/\//i.test(url)) {
    return showFormError("URL YouTube wajib diisi dan diawali http:// atau https://.");
  }

  const payload = {
    id: idVal ? Number(idVal) : Date.now(),
    type,
    category,
    title,
    grade,
    url: type === "video" ? url : "",
    desc
  };

  const idx = catalogData.items.findIndex((i) => Number(i.id) === payload.id);
  if (idx >= 0) catalogData.items[idx] = payload;
  else catalogData.items.unshift(payload);

  saveDraft();
  resetForm();
  renderTable();
}

function editItem(id) {
  clearFormError();
  const item = catalogData.items.find((i) => Number(i.id) === Number(id));
  if (!item) return;
  document.getElementById("itemId").value = item.id;
  document.getElementById("itemType").value = item.type;
  document.getElementById("itemCategory").value = item.category;
  document.getElementById("itemTitle").value = item.title;
  document.getElementById("itemGrade").value = item.grade;
  document.getElementById("itemUrl").value = item.url || "";
  document.getElementById("itemDesc").value = item.desc;
  document.getElementById("formTitle").textContent = "Edit Konten #" + item.id;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteItem(id) {
  catalogData.items = catalogData.items.filter((i) => Number(i.id) !== Number(id));
  saveDraft();
  renderTable();
}

function resetForm() {
  document.getElementById("itemForm").reset();
  document.getElementById("itemId").value = "";
  document.getElementById("formTitle").textContent = "Tambah Konten";
  clearFormError();
}

function updateStats() {
  const total = catalogData.items.length;
  const videoCount = catalogData.items.filter((i) => i.type === "video").length;
  const docCount = total - videoCount;
  document.getElementById("statTotal").textContent = total;
  document.getElementById("statVideo").textContent = videoCount;
  document.getElementById("statDoc").textContent = docCount;
  document.getElementById("itemCount").textContent = total;
}

function renderTable() {
  updateStats();
  const tbody = document.getElementById("itemsTableBody");
  const q = (document.getElementById("adminSearch")?.value || "").toLowerCase().trim();

  const filtered = catalogData.items.filter((item) => {
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.grade.toLowerCase().includes(q)
    );
  });

  tbody.innerHTML = "";
  document.getElementById("tableEmpty").classList.toggle("hidden", filtered.length > 0);

  filtered.forEach((item) => {
    const isVideo = item.type === "video";
    const tr = document.createElement("tr");
    tr.className = "hover:bg-slate-800/40 transition";
    tr.innerHTML = `
      <td class="py-3.5 pr-3">
        <div class="font-bold text-white leading-snug">${escapeHtml(item.title)}</div>
        <div class="text-[11px] text-slate-400 mt-0.5">${escapeHtml(item.grade)}</div>
      </td>
      <td class="py-3.5 px-3">
        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
          isVideo
            ? "bg-rose-500/15 text-rose-300 border-rose-500/20"
            : "bg-amber-500/15 text-amber-300 border-amber-500/20"
        }">
          <i class="${isVideo ? "fa-brands fa-youtube" : "fa-brands fa-whatsapp"}"></i>
          ${isVideo ? "Video" : "Premium WA"}
        </span>
      </td>
      <td class="py-3.5 px-3 text-slate-300">${escapeHtml(item.category)}</td>
      <td class="py-3.5 pl-3 text-right whitespace-nowrap">
        <button onclick="editItem(${item.id})" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 mr-1 transition">
          <i class="fa-solid fa-pen"></i>
        </button>
        <button onclick="deleteItem(${item.id})" class="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/20 transition">
          <i class="fa-solid fa-trash"></i>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function downloadJson() {
  const blob = new Blob([JSON.stringify(catalogData, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "items.json";
  a.click();
  URL.revokeObjectURL(url);
  setStatus("items.json berhasil diunduh");
}

function importJsonFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      catalogData = normalizeCatalog(JSON.parse(String(reader.result || "{}")));
      saveDraft();
      renderTable();
      setStatus("Berhasil impor " + file.name);
    } catch (_) {
      setStatus("File JSON tidak valid.", true);
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

function setStatus(msg, isError = false) {
  const el = document.getElementById("saveStatus");
  el.textContent = msg;
  el.className = isError ? "text-[11px] text-rose-400" : "text-[11px] text-emerald-400";
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
