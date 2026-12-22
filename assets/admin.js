const ADMIN_USER = "zeeo";
const ADMIN_PASS = "admin1234"; // Ganti sebelum upload; tetap terlihat di source statis GitHub Pages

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

  const draft = JSON.parse(localStorage.getItem("eduvault_draft_catalog") || "null");
  if (draft && Array.isArray(draft.items)) {
    catalog = draft;
  } else {
    try {
      const res = await fetch(`./data/items.json?v=${Date.now()}`, { cache: "no-store" });
      if (res.ok) catalog = await res.json();
    } catch (_) {}
  }

  document.getElementById("waInput").value = catalog.whatsapp || "6282371729760";
  renderTable();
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
  catalog.whatsapp = document.getElementById("waInput").value.replace(/\D/g, "") || "6282371729760";
  catalog.adminName = catalog.adminName || "Zeeo";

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

  if (editId) {
    catalog.items = catalog.items.map((i) => (i.id === Number(editId) ? row : i));
  } else {
    catalog.items.unshift(row);
  }

  localStorage.setItem("eduvault_draft_catalog", JSON.stringify(catalog));
  resetForm();
  renderTable();
}

function editItem(id) {
  const item = catalog.items.find((i) => i.id === id);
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
  catalog.items = catalog.items.filter((i) => i.id !== id);
  localStorage.setItem("eduvault_draft_catalog", JSON.stringify(catalog));
  renderTable();
}

function resetForm() {
  document.getElementById("itemForm").reset();
  document.getElementById("editId").value = "";
  document.getElementById("saveBtn").textContent = "Simpan Draft";
}

function downloadJson() {
  catalog.whatsapp = document.getElementById("waInput").value.replace(/\D/g, "") || "6282371729760";
  const blob = new Blob([JSON.stringify(catalog, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "items.json";
  a.click();
  URL.revokeObjectURL(url);
}

async function commitToGitHub() {
  catalog.whatsapp = document.getElementById("waInput").value.replace(/\D/g, "") || "6282371729760";
  const owner = document.getElementById("ghOwner").value.trim();
  const repo = document.getElementById("ghRepo").value.trim();
  const branch = document.getElementById("ghBranch").value.trim() || "main";
  const token = document.getElementById("ghToken").value.trim();

  if (!owner || !repo || !token) {
    alert("Lengkapi Owner, Repo, dan Token.");
    return;
  }

  const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/data/items.json`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json"
  };

  const current = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
  const sha = current.ok ? (await current.json()).sha : undefined;

  const jsonBytes = new TextEncoder().encode(JSON.stringify(catalog, null, 2));
  let binary = "";
  jsonBytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  const content = btoa(binary);

  const put = await fetch(apiUrl, {
    method: "PUT",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: "chore: update EduVault catalog",
      content,
      branch,
      sha
    })
  });

  alert(
    put.ok
      ? "Berhasil push data/items.json. Tunggu rebuild GitHub Pages."
      : "Gagal push. Cek izin Contents (Read & write) pada token."
  );
}
