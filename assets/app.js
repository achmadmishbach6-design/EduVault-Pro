const FALLBACK_DATA = {
  whatsapp: "6282371729760",
  adminName: "Zeeo",
  items: [
    {
      id: 1,
      type: "video",
      title: "Story Book Digital: Kejujuran Membawa Berkah",
      category: "Story Book",
      grade: "SD Kelas 1-3",
      url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
      desc: "Media cerita bergambar untuk pendidikan karakter."
    },
    {
      id: 2,
      type: "doc",
      title: "Modul Ajar Ekonomi Lengkap Fase E",
      category: "Modul Ajar",
      grade: "SMA Kelas X",
      url: "https://drive.google.com/",
      desc: "File .docx siap edit lengkap dengan LKPD dan asesmen."
    }
  ]
};

// Catatan: pada situs statis GitHub Pages, kode yang dicek di browser tetap terlihat di DevTools.
const PUBLIC_CODES = ["ZEEO-PRO-2026", "VIP-GURU-2026"];

let state = {
  whatsapp: FALLBACK_DATA.whatsapp,
  adminName: FALLBACK_DATA.adminName,
  items: FALLBACK_DATA.items,
  isSubscribed: localStorage.getItem("eduvault_subscribed") === "true",
  currentTab: "all"
};

document.addEventListener("DOMContentLoaded", async () => {
  await loadCatalog();
  updateSubscriptionUI();
  renderContent();
});

async function loadCatalog() {
  try {
    const res = await fetch(`./data/items.json?v=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    state.whatsapp = (data.whatsapp || FALLBACK_DATA.whatsapp).replace(/\D/g, "");
    state.adminName = data.adminName || FALLBACK_DATA.adminName;
    state.items = Array.isArray(data.items) ? data.items : FALLBACK_DATA.items;
  } catch (_) {
    const draft = JSON.parse(localStorage.getItem("eduvault_draft_catalog") || "null");
    if (draft?.items) {
      state.whatsapp = (draft.whatsapp || FALLBACK_DATA.whatsapp).replace(/\D/g, "");
      state.items = draft.items;
    }
  }
  const footerWa = document.getElementById("footerWaLink");
  if (footerWa) {
    footerWa.href = `https://wa.me/${state.whatsapp}?text=${encodeURIComponent(`Halo Admin ${state.adminName}, saya ingin bertanya tentang EduVault Pro.`)}`;
  }
}

function getYouTubeId(url) {
  const m = String(url || "").match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/);
  return m && m[2].length === 11 ? m[2] : null;
}

function escapeAttr(str) {
  return String(str || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function switchTab(tab) {
  state.currentTab = tab;
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.className = "tab-btn px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-slate-600 hover:text-emerald-900 transition";
  });
  document.getElementById(`tab-${tab}`).className = "tab-btn px-4 py-2 rounded-lg text-xs sm:text-sm font-bold bg-white text-emerald-900 shadow-sm transition";
  renderContent();
}

function renderContent() {
  const grid = document.getElementById("contentGrid");
  const search = document.getElementById("searchInput").value.toLowerCase().trim();
  const cat = document.getElementById("categoryFilter").value;

  const filtered = state.items.filter((item) => {
    const matchTab = state.currentTab === "all" || item.type === state.currentTab;
    const matchCat = cat === "all" || item.category === cat;
    const matchText =
      String(item.title || "").toLowerCase().includes(search) ||
      String(item.desc || "").toLowerCase().includes(search) ||
      String(item.grade || "").toLowerCase().includes(search);
    return matchTab && matchCat && matchText;
  });

  grid.innerHTML = "";
  document.getElementById("emptyState").classList.toggle("hidden", filtered.length > 0);

  filtered.forEach((item) => {
    const isVideo = item.type === "video";
    const ytId = isVideo ? getYouTubeId(item.url) : null;
    const thumb = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null;
    const safeTitle = escapeAttr(item.title);
    const safeUrl = escapeAttr(item.url);

    const card = document.createElement("div");
    card.className = "bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg transition flex flex-col";
    card.innerHTML = `
      <div class="relative h-44 bg-emerald-950 flex items-center justify-center overflow-hidden">
        ${isVideo && thumb ? `
          <img src="${thumb}" alt="${safeTitle}" class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-black/30 flex items-center justify-center">
            <button data-yt="${ytId}" data-title="${safeTitle}" onclick="playFromBtn(this)" class="w-12 h-12 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg hover:scale-110 transition">
              <i class="fa-solid fa-play ml-0.5"></i>
            </button>
          </div>
        ` : `
          <div class="w-full h-full bg-gradient-to-br from-emerald-800 to-emerald-950 flex flex-col items-center justify-center text-white">
            <i class="fa-solid fa-file-word text-5xl text-amber-400 mb-2"></i>
            <span class="text-xs font-bold uppercase text-emerald-200">${escapeAttr(item.category)}</span>
          </div>
        `}
        <span class="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase ${isVideo ? "bg-red-600 text-white" : (state.isSubscribed ? "bg-emerald-500 text-white" : "bg-amber-400 text-emerald-950")}">
          ${isVideo ? "Gratis" : (state.isSubscribed ? "Terbuka" : "Premium")}
        </span>
      </div>
      <div class="p-5 flex-grow flex flex-col">
        <div class="flex justify-between text-[11px] font-semibold text-slate-500 mb-2">
          <span class="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">${escapeAttr(item.category)}</span>
          <span>${escapeAttr(item.grade)}</span>
        </div>
        <h3 class="font-bold text-slate-800 text-base mb-2 line-clamp-2">${escapeAttr(item.title)}</h3>
        <p class="text-xs text-slate-500 line-clamp-2 mb-5 flex-grow">${escapeAttr(item.desc)}</p>
        ${isVideo ? `
          <button data-yt="${ytId || ""}" data-title="${safeTitle}" data-url="${safeUrl}" onclick="openVideoFromBtn(this)" class="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-700 font-bold text-xs flex items-center justify-center gap-2 border border-slate-200">
            <i class="fa-brands fa-youtube text-red-600"></i> Tonton Video
          </button>
        ` : (state.isSubscribed ? `
          <a href="${safeUrl}" target="_blank" rel="noopener" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2">
            <i class="fa-solid fa-download"></i> Download Perangkat
          </a>
        ` : `
          <button data-title="${safeTitle}" onclick="openSubscribeForItem(this.dataset.title)" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-emerald-950 font-extrabold text-xs flex items-center justify-center gap-2">
            <i class="fa-solid fa-lock"></i> Langganan untuk Download
          </button>
        `)}
      </div>
    `;
    grid.appendChild(card);
  });
}

function playFromBtn(el) { playVideo(el.dataset.yt, el.dataset.title); }
function openVideoFromBtn(el) {
  if (el.dataset.yt) playVideo(el.dataset.yt, el.dataset.title);
  else window.open(el.dataset.url, "_blank", "noopener");
}
function openModal(id) { document.getElementById(id).classList.remove("hidden"); }
function closeModal(id) { document.getElementById(id).classList.add("hidden"); }
function playVideo(ytId, title) {
  document.getElementById("videoModalTitle").textContent = title;
  document.getElementById("youtubePlayer").src = `https://www.youtube.com/embed/${ytId}?autoplay=1`;
  openModal("videoModal");
}
function closeVideoModal() { document.getElementById("youtubePlayer").src = ""; closeModal("videoModal"); }
function openSubscribeForItem(title) {
  const msg = encodeURIComponent(`Halo Admin ${state.adminName} (${state.whatsapp}), saya ingin berlangganan agar bisa download: "${title}" di EduVault Pro.`);
  document.getElementById("waSubscribeLink").href = `https://wa.me/${state.whatsapp}?text=${msg}`;
  openModal("subscribeModal");
}
function activateSubscription() {
  const code = document.getElementById("activationCodeInput").value.trim().toUpperCase();
  const err = document.getElementById("activationError");
  if (PUBLIC_CODES.includes(code)) {
    state.isSubscribed = true;
    localStorage.setItem("eduvault_subscribed", "true");
    err.classList.add("hidden");
    updateSubscriptionUI();
    renderContent();
    closeModal("subscribeModal");
    alert("Aktivasi berhasil! Link perangkat ajar kini terbuka di browser ini.");
  } else {
    err.textContent = "Kode tidak valid. Silakan hubungi Admin Zeeo via WhatsApp.";
    err.classList.remove("hidden");
  }
}
function updateSubscriptionUI() {
  const badge = document.getElementById("subscriptionBadge");
  badge.className = state.isSubscribed
    ? "hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200"
    : "hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200";
  badge.innerHTML = state.isSubscribed
    ? '<i class="fa-solid fa-crown text-amber-500 text-[10px]"></i> Akun Premium'
    : '<i class="fa-solid fa-lock text-[10px]"></i> Akun Gratis';
}
