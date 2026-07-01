// ===================================================================
// VIDOX — front-end interaction layer
// NOTE: This is a UI demo. There is no real backend here, so "Fetch"
// simulates finding a video and "Download" simulates saving a file
// (it creates a small placeholder text file client-side). Wire this
// up to your own legitimate extraction/conversion service to make it
// functional for real — see the comment near simulateFetch().
// ===================================================================

const PLATFORMS = [
  { name: "Pinterest",  code: "PIN", color: "#E0472A" },
  { name: "Instagram",  code: "IG",  color: "#D6338C" },
  { name: "TikTok",     code: "TT",  color: "#25F4EE" },
  { name: "Snapchat",   code: "SNP", color: "#F2D51D" },
  { name: "Facebook",   code: "FB",  color: "#3B6BE0" },
  { name: "YouTube",    code: "YT",  color: "#E0332A" },
  { name: "Twitter/X",  code: "X",   color: "#E6E9EF" },
  { name: "Threads",    code: "TH",  color: "#E6E9EF" },
  { name: "LinkedIn",   code: "IN",  color: "#3B87E0" },
  { name: "Vimeo",      code: "VM",  color: "#4FD0E0" },
  { name: "Reddit",     code: "RD",  color: "#F2622E" },
  { name: "Twitch",     code: "TW",  color: "#9B5DE0" },
];

const VIDEO_QUALITIES = [
  { tag: "1080p", size: "45.5MB" },
  { tag: "720p",  size: "25.8MB" },
  { tag: "480p",  size: "15.5MB" },
  { tag: "360p",  size: "10.0MB" },
  { tag: "240p",  size: "6.8MB"  },
  { tag: "144p",  size: "4.8MB"  },
];

const AUDIO_QUALITIES = [
  { tag: "320kbps", size: "9.6MB" },
  { tag: "192kbps", size: "5.8MB" },
  { tag: "128kbps", size: "3.9MB" },
];

const state = { mode: "video", platform: null };

function iconDownload(){
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>`;
}
function iconCheck(){
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m20 6-11 11-5-5"/></svg>`;
}
function iconClip(){
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/></svg>`;
}

function renderPlatforms(){
  const grid = document.getElementById("platformGrid");
  grid.innerHTML = PLATFORMS.map((p, i) => `
    <button class="platform-card" style="--brand-c:${p.color}" data-i="${i}" aria-pressed="false">
      <span class="platform-badge">${p.code}</span>
      <span>${p.name}</span>
    </button>
  `).join("");

  grid.querySelectorAll(".platform-card").forEach(btn => {
    btn.addEventListener("click", () => {
      grid.querySelectorAll(".platform-card").forEach(b => b.setAttribute("aria-pressed", "false"));
      btn.setAttribute("aria-pressed", "true");
      state.platform = PLATFORMS[Number(btn.dataset.i)];
      document.getElementById("linkInput").placeholder = `Paste a ${state.platform.name} link here…`;
      document.getElementById("linkInput").focus();
    });
  });
}

function setMode(mode){
  state.mode = mode;
  document.getElementById("tabVideo").setAttribute("aria-selected", String(mode === "video"));
  document.getElementById("tabAudio").setAttribute("aria-selected", String(mode === "audio"));
  document.getElementById("heroTitle").innerHTML = mode === "video"
    ? `Download any video, <em>clean and full quality</em>`
    : `Turn any video into <em>a clean MP3</em>`;
  document.getElementById("fetchBtnLabel").textContent = mode === "video" ? "Fetch video" : "Fetch audio";
  hideResult();
}

function hideResult(){
  document.getElementById("result").classList.remove("is-visible");
  document.getElementById("statusLine").classList.remove("is-visible");
}

// --- Simulated backend call -------------------------------------------
// Replace this function with a real fetch() to your own API, e.g.:
//   const res = await fetch("/api/resolve", { method:"POST", body: JSON.stringify({ url }) });
//   const data = await res.json();
// Your API would be responsible for legally resolving a downloadable
// stream from the source platform. Until that's wired up, every quality
// row below points at a small self-generated sample file (sample-video.mp4
// / sample-audio.mp3) so the actual save-to-device / save-to-album
// mechanics can be tested end to end right now.
function simulateFetch(url){
  return new Promise(resolve => setTimeout(() => resolve({ title: guessTitle(url) }), 900));
}

function sourceFileFor(){
  return state.mode === "video"
    ? { url: "sample-video.mp4", mime: "video/mp4", ext: "mp4" }
    : { url: "sample-audio.mp3", mime: "audio/mpeg", ext: "mp3" };
}

function guessTitle(url){
  if (!url) return "Untitled clip";
  try {
    const u = new URL(url);
    return `Video from ${u.hostname.replace("www.", "")}`;
  } catch {
    return "Untitled clip";
  }
}

function renderResult(title){
  const list = state.mode === "video" ? VIDEO_QUALITIES : AUDIO_QUALITIES;
  document.getElementById("resultTitle").textContent = title;
  document.getElementById("resultSub").textContent = state.platform
    ? `Detected · ${state.platform.name} · no watermark · captions included`
    : "Detected · no watermark · captions included";

  document.getElementById("qualityList").innerHTML = list.map(q => `
    <div class="quality-row">
      <div class="quality-left">
        <span class="quality-tag">${q.tag}</span>
        <span class="quality-size">${q.size}</span>
      </div>
      <button class="dl-btn" data-tag="${q.tag}">${iconDownload()} Download</button>
    </div>
  `).join("");

  document.getElementById("result").classList.add("is-visible");

  document.querySelectorAll(".dl-btn").forEach(btn => {
    btn.addEventListener("click", () => triggerDownload(btn.dataset.tag, btn));
  });
}

async function triggerDownload(tag, btn){
  const status = document.getElementById("statusLine");
  const { url, mime, ext } = sourceFileFor();
  const filename = `vidox-${tag}.${ext}`;

  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = "Saving…";

  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const file = new File([blob], filename, { type: mime });

    // The ONLY way a website can place a file straight into a phone's
    // photo/video gallery is by handing it to the OS's native share sheet
    // and letting the person tap "Save Video" / "Save to Photos" there —
    // no browser lets a site write into the gallery silently, on any
    // platform. This is that real, working path (Web Share API, Level 2).
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: filename });
      status.innerHTML = `${iconCheck()} Sent to your share sheet — choose "Save Video" / "Save to Photos" to drop it in your album.`;
      status.classList.add("is-visible");
      return;
    }

    // Desktop / browsers without file-sharing support: normal file save.
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    status.innerHTML = `${iconCheck()} Saved as ${filename} to your downloads folder.`;
    status.classList.add("is-visible");
  } catch (err) {
    if (err && err.name === "AbortError") {
      // person cancelled the native share sheet — not an error worth showing
    } else {
      status.innerHTML = `Couldn't complete the save. Try again.`;
      status.classList.add("is-visible");
    }
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
  }
}

function initFetchForm(){
  document.getElementById("fetchForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("linkInput");
    const btn = document.getElementById("fetchBtn");
    if (!input.value.trim()) { input.focus(); return; }

    btn.disabled = true;
    btn.style.opacity = "0.7";
    const originalLabel = document.getElementById("fetchBtnLabel").textContent;
    document.getElementById("fetchBtnLabel").textContent = "Fetching…";

    const data = await simulateFetch(input.value.trim());

    document.getElementById("fetchBtnLabel").textContent = originalLabel;
    btn.disabled = false;
    btn.style.opacity = "1";

    renderResult(data.title);
    document.getElementById("result").scrollIntoView({ behavior: "smooth", block: "center" });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  renderPlatforms();
  initFetchForm();
  document.getElementById("tabVideo").addEventListener("click", () => setMode("video"));
  document.getElementById("tabAudio").addEventListener("click", () => setMode("audio"));

  // Register the PWA service worker (offline shell only)
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
});
