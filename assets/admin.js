const ADMIN_USER = "zeeo";
const ADMIN_PASS = "admin1234"; // Ganti sebelum upload; tetap terlihat di source statis GitHub Pages

const STORAGE_KEY = "eduvault_draft_catalog";

let catalog = {
  whatsapp: "6282371729760",
  adminName: "Zeeo",
  items: []
};

if (sessionStorage.getItem("eduvault_admin_auth") === "1") {
  initDashboard();
}

function handleLogin(e) {
  e.preventDefault();
  const u = document.getElementById("loginUser").value.trim();
  const p = document.getElementById("loginPass").value;
  if (u === ADMIN_USER && p === ADMIN_PASS) {
    sessionStorage.setItem("eduvault_admin_auth", "1");
    initDashboard();
  } else {
    const err = document.getElementById("loginErr");
    err.textContent = "Username atau password salah.";
    err.classList.remove("hidden");
  }
}

async function initDashboard() {
  document.getElementById("loginScreen").classList.add("hidden");
  document.getElementById("dashboardScreen").classList.remove("hidden");

  const draft = parseCatalogSafe(localStorage.getItem(STORAGE_KEY));
  if (draft) {
    catalog = draft;
  } else {
    try {
      const res = await fetch(`./data/items.json?v=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        const fetched = parseCatalogSafe(await res.text());
        if (fetched) catalog = fetched;
      }
    } catch (_) {}
  }

  syncInputsFromCatalog();
  renderTable();
  setStatus("Siap. Perubahan tersimpan otomatis di browser (draft lokal).");
}

function parseCatalogSafe(raw) {
  if (!raw) return null;
  try {
    const data = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!data || !Array.isArray(data.items)) return null;
    return {
      whatsapp: String(data.whatsapp || "6282371729760").replace(/\D/g, "") || "6282371729760",
      adminName: String(data.adminName || "Zeeo").trim() || "Zeeo",
      items: data.items.map((item, idx) => ({
        id: Number(item.id) || Date.now() + idx,
        type: item.type === "video" ? "video" : "doc",
        category: String(item.category || "Modul Ajar").trim(),
        title: String(item.title || "").trim(),
        grade: String(item.grade || "").trim(),
        url: String(item.url || "").trim(),
        desc: String(item.desc || "").trim()
      }))
    };
  } catch (_) {
    return null;
  }
}

function syncInputsFromCatalog() {
  const waEl = document.getElementById("waInput");
  const nameEl = document.getElementById("adminNameInput");
  if (waEl) waEl.value = catalog.whatsapp || "6282371729760";
  if (nameEl) nameEl.value = catalog.adminName || "Zeeo";
}

function saveCatalogMeta() {
  const waEl = document.getElementById("waInput");
  const nameEl = document.getElementById("adminNameInput");
  catalog.whatsapp = (waEl ? waEl.value : catalog.whatsapp).replace(/\D/g, "") || "6282371729760";
  catalog.adminName = (nameEl && nameEl.value.trim()) || "Zeeo";
  persistDraft("Pengaturan admin disimpan ke draft lokal.");
}

function persistDraft(message) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(catalog));
  if (message) setStatus(message);
}

function setStatus(msg) {
  const el = document.getElementById("adminStatus");
  if (el) el.textContent = msg;
}

function logout() {
  sessionStorage.removeItem("eduvault_admin_auth");
  location.reload();
}

function escapeText(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderTable() {
  const tbody = document.getElementById("adminTableBody");
  if (!tbody) return;
  tbody.innerHTML = "";

  (catalog.items || []).forEach((item) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="py-3 pr-2">
        <p class="font-bold text-white">${escapeText(item.title)}</p>
        <p class="text-[10px] text-slate-400">${escapeText(item.category)} • ${escapeText(item.grade)}</p>
      </td>
      <td class="py-3">${item.type === "video" ? "Video" : "Perangkat"}</td>
      <td class="py-3 text-right space-x-2">
        <button onclick="editItem(${Number(item.id)})" class="text-sky-400 hover:text-sky-300" title="Edit">
          <i class="fa-solid fa-pen"></i>
        </button>
        <button onclick="deleteItem(${Number(item.id)})" class="text-red-400 hover:text-red-300" title="Hapus">
          <i class="fa-solid fa-trash"></i>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function saveItem(e) {
  e.preventDefault();
  saveCatalogMeta();

  const editId = document.getElementById("editId").value;
  const row = {
    id: editId ? Number(editId) : Date.now(),
    type: document.getElementById("itemType").value,
    category: document.getElementById("itemCategory").value,
    title: document.getElementById("itemTitle").value.trim(),
    grade: document.getElementById("itemGrade").value.trim(),
    url: document.getElementById("itemUrl").value.trim(),
    desc: document.getElementById("itemDesc").value.trim()
  };

  if (!row.title || !row.url) {
    alert("Judul dan URL wajib diisi.");
    return;
  }

  if (editId) {
    catalog.items = catalog.items.map((i) => (Number(i.id) === Number(editId) ? row : i));
  } else {
    catalog.items.unshift(row);
  }

  persistDraft(editId ? "Item diperbarui di draft lokal." : "Item baru ditambahkan ke draft lokal.");
  resetForm();
  renderTable();
}

function editItem(id) {
  const item = catalog.items.find((i) => Number(i.id) === Number(id));
  if (!item) return;
  document.getElementById("editId").value = item.id;
  document.getElementById("itemType").value = item.type;
  document.getElementById("itemCategory").value = item.category;
  document.getElementById("itemTitle").value = item.title;
  document.getElementById("itemGrade").value = item.grade;
  document.getElementById("itemUrl").value = item.url;
  document.getElementById("itemDesc").value = item.desc;
  document.getElementById("saveBtn").textContent = "Update Draft";
}

function deleteItem(id) {
  catalog.items = catalog.items.filter((i) => Number(i.id) !== Number(id));
  persistDraft("Item dihapus dari draft lokal.");
  renderTable();
}

function resetForm() {
  document.getElementById("itemForm").reset();
  document.getElementById("editId").value = "";
  document.getElementById("saveBtn").textContent = "Simpan Draft";
}

function downloadJson() {
  saveCatalogMeta();
  const blob = new Blob([JSON.stringify(catalog, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "items.json";
  a.click();
  URL.revokeObjectURL(url);
  setStatus("File items.json diunduh. Upload ke data/items.json untuk publikasi.");
}

async function importJsonFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const text = await file.text();
  importJsonString(text);
  event.target.value = "";
}

function importJsonTextarea() {
  const area = document.getElementById("bulkJsonInput");
  if (!area || !area.value.trim()) {
    alert("Tempel JSON katalog terlebih dahulu.");
    return;
  }
  importJsonString(area.value);
}

function importJsonString(rawText) {
  const parsed = parseCatalogSafe(rawText);
  if (!parsed) {
    alert("Format JSON tidak valid. Pastikan ada properti items (array).");
    return;
  }
  catalog = parsed;
  syncInputsFromCatalog();
  persistDraft(`Berhasil impor ${catalog.items.length} item ke draft lokal.`);
  renderTable();
}

function clearDraftCatalog() {
  if (!confirm("Hapus draft lokal dan muat ulang data/items.json dari server?")) return;
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
}
