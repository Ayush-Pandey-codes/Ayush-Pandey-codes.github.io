
"use strict";

/* =========================================================
   COLOR STUDIO
   Free, browser-based coloring app.
   ========================================================= */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const canvas = $("#artworkCanvas");
const ctx = canvas.getContext("2d");

const STORAGE = {
  progress: "color-studio-progress-v1",
  favorites: "color-studio-favorites-v1",
  recent: "color-studio-recent-v1"
};

const COLORS = [
  { name: "Rose", hex: "#ef7894" },
  { name: "Coral", hex: "#f28b70" },
  { name: "Orange", hex: "#efa34f" },
  { name: "Sunshine", hex: "#f1cf65" },
  { name: "Mint", hex: "#83c9a8" },
  { name: "Green", hex: "#5caa7d" },
  { name: "Sky", hex: "#78b9e8" },
  { name: "Blue", hex: "#638bd8" },
  { name: "Lavender", hex: "#a58bdb" },
  { name: "Violet", hex: "#8564b8" },
  { name: "Brown", hex: "#a7795b" },
  { name: "Charcoal", hex: "#55545d" },
  { name: "Cream", hex: "#f4e7cf" },
  { name: "White", hex: "#ffffff" }
];

const ARTWORKS = [
  { id: "cat", title: "Sleepy Cat", category: "animals", difficulty: "easy", mode: "classic", colors: 8, icon: "🐱", description: "A peaceful little cat." },
  { id: "heart", title: "Lovely Hearts", category: "patterns", difficulty: "easy", mode: "classic", colors: 6, icon: "♡", description: "A collection of sweet hearts." },
  { id: "flower", title: "Garden Flower", category: "nature", difficulty: "easy", mode: "classic", colors: 8, icon: "✿", description: "A flower ready for color." },
  { id: "butterfly", title: "Butterfly Dreams", category: "nature", difficulty: "easy", mode: "classic", colors: 8, icon: "🦋", description: "A butterfly with patterned wings." },
  { id: "fox", title: "Woodland Fox", category: "animals", difficulty: "advanced", mode: "classic", colors: 12, icon: "🦊", description: "A detailed woodland friend." },
  { id: "mandala", title: "Floral Mandala", category: "patterns", difficulty: "advanced", mode: "classic", colors: 12, icon: "❋", description: "A detailed symmetrical pattern." },
  { id: "mountain", title: "Mountain Escape", category: "nature", difficulty: "advanced", mode: "classic", colors: 12, icon: "△", description: "A peaceful mountain landscape." },
  { id: "castle", title: "Fantasy Castle", category: "fantasy", difficulty: "advanced", mode: "classic", colors: 12, icon: "♜", description: "A castle from a storybook." },

  { id: "mystery-cat", title: "Hidden Cat", category: "animals", difficulty: "easy", mode: "mystery", colors: 8, icon: "?", description: "Reveal the hidden cat one piece at a time." },
  { id: "mystery-flower", title: "Secret Bloom", category: "nature", difficulty: "easy", mode: "mystery", colors: 8, icon: "?", description: "A flower is waiting to be discovered." },
  { id: "mystery-fox", title: "Hidden Fox", category: "animals", difficulty: "advanced", mode: "mystery", colors: 12, icon: "?", description: "Reveal a mysterious woodland animal." },
  { id: "mystery-mandala", title: "Secret Mandala", category: "patterns", difficulty: "advanced", mode: "mystery", colors: 12, icon: "?", description: "Uncover a detailed hidden pattern." },

  { id: "pixel-heart", title: "Pixel Heart", category: "patterns", difficulty: "easy", mode: "pixel", colors: 6, icon: "♥", description: "Build a heart one pixel at a time." },
  { id: "pixel-flower", title: "Pixel Flower", category: "nature", difficulty: "easy", mode: "pixel", colors: 8, icon: "✿", description: "A cheerful pixel flower." },
  { id: "pixel-cat", title: "Pixel Kitty", category: "animals", difficulty: "advanced", mode: "pixel", colors: 8, icon: "🐈", description: "A cute cat made from squares." },
  { id: "pixel-mountain", title: "Pixel Mountains", category: "nature", difficulty: "advanced", mode: "pixel", colors: 10, icon: "▥", description: "A tiny pixel landscape." }
];

const PIXEL_PATTERNS = {
  "pixel-heart": [
    "001110011100",
    "011111111110",
    "111111111111",
    "111111111111",
    "011111111110",
    "001111111100",
    "000111111000",
    "000011110000",
    "000001100000"
  ],
  "pixel-flower": [
    "000011110000",
    "000111111000",
    "001111111100",
    "000111111000",
    "000011110000",
    "000001100000",
    "001001100100",
    "000111111000",
    "000011110000",
    "000011110000",
    "000110011000"
  ],
  "pixel-cat": [
    "110000000011",
    "111000000111",
    "111100001111",
    "011111111110",
    "001111111100",
    "001101101100",
    "001111111100",
    "000111111000",
    "000011110000",
    "000110011000",
    "001100001100"
  ],
  "pixel-mountain": [
    "000000110000",
    "000001111000",
    "000011111100",
    "000111111110",
    "001111111111",
    "011111111111",
    "111111111111",
    "222222222222",
    "333333333333",
    "333344443333",
    "444444444444"
  ]
};

let currentMode = "classic";
let currentArtwork = null;
let selectedColor = 0;
let selectedTool = "fill";
let showNumbers = true;
let showGrid = false;
let zoom = 1;
let regions = [];
let pixelCells = [];
let history = [];
let historyIndex = -1;
let favorites = loadJSON(STORAGE.favorites, []);
let savedProgress = loadJSON(STORAGE.progress, {});
let recentArtwork = loadJSON(STORAGE.recent, []);
let activeCategory = "all";
let favoritesOnly = false;
let painting = false;

function loadJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    showToast("Browser storage is full.");
  }
}

function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2400);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function artworkById(id) {
  return ARTWORKS.find((art) => art.id === id);
}

function artworkProgress(id) {
  const data = savedProgress[id];
  if (!data) return 0;
  if (data.mode === "pixel") {
    const total = data.cells?.length || 0;
    return total ? Math.round(data.cells.filter(Boolean).length / total * 100) : 0;
  }
  const total = data.regions?.length || 0;
  return total ? Math.round(data.regions.filter((item) => item !== null).length / total * 100) : 0;
}

function renderGallery() {
  const query = ($("#searchInput").value || "").trim().toLowerCase();
  const level = $("#difficultyFilter").value;

  const filtered = ARTWORKS.filter((art) => {
    const matchesMode = art.mode === currentMode;
    const matchesCategory = activeCategory === "all" || art.category === activeCategory;
    const matchesLevel = level === "all" || art.difficulty === level;
    const matchesFavorite = !favoritesOnly || favorites.includes(art.id);
    const matchesSearch = `${art.title} ${art.category} ${art.description}`.toLowerCase().includes(query);
    return matchesMode && matchesCategory && matchesLevel && matchesFavorite && matchesSearch;
  });

  $("#gallery").innerHTML = filtered.map((art) => {
    const progress = artworkProgress(art.id);
    const favorite = favorites.includes(art.id);
    return `
      <article class="artwork-card" data-artwork="${art.id}">
        <button class="artwork-favorite ${favorite ? "is-favorite" : ""}" data-favorite="${art.id}" type="button" aria-label="Toggle favorite">${favorite ? "♥" : "♡"}</button>
        <button class="artwork-open" data-open="${art.id}" type="button">
          <span class="artwork-thumb ${art.mode}-thumb ${art.id}">
            <span class="thumb-icon">${escapeHTML(art.icon)}</span>
            <span class="thumb-decoration"></span>
          </span>
          <span class="artwork-card-info">
            <strong>${escapeHTML(art.title)}</strong>
            <small>${art.difficulty === "easy" ? "Easy" : "Advanced"} · ${art.colors} colors</small>
            <span class="mini-progress"><i style="width:${progress}%"></i></span>
          </span>
        </button>
      </article>`;
  }).join("");

  $("#visibleCount").textContent = filtered.length;
  $("#emptyState").classList.toggle("hidden", filtered.length !== 0);

  $("#continueList").innerHTML = recentArtwork
    .map((id) => artworkById(id))
    .filter((art) => art && art.mode === currentMode)
    .slice(0, 4)
    .map((art) => `
      <button class="continue-card" data-open="${art.id}" type="button">
        <span>${escapeHTML(art.icon)}</span>
        <strong>${escapeHTML(art.title)}</strong>
        <small>${artworkProgress(art.id)}% complete</small>
      </button>`).join("");

  $("#continueSection").classList.toggle("hidden", !$("#continueList").children.length);
}

function updateMode(mode) {
  currentMode = mode;
  $$(".mode-card").forEach((button) => {
    button.classList.toggle("selected", button.dataset.mode === mode);
  });

  const descriptions = {
    classic: "Choose an illustration and fill its outlined sections.",
    mystery: "Color each hidden section to reveal a surprise picture.",
    pixel: "Create artwork one little square at a time."
  };
  $("#modeDescription").textContent = descriptions[mode];
  renderGallery();
}

function makeRegions(art) {
  const count = art.difficulty === "easy" ? 12 : 28;
  const result = [];
  const centerX = 320;
  const centerY = 320;

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const ring = i % 3;
    const radius = ring === 0 ? 105 : ring === 1 ? 185 : 245;
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;
    const size = ring === 0 ? 70 : ring === 1 ? 62 : 52;
    result.push({
      x, y, size,
      color: null,
      shape: i % 4
    });
  }

  result.push({ x: 320, y: 320, size: 95, color: null, shape: 0 });
  return result;
}

function makePixelCells(art) {
  const pattern = PIXEL_PATTERNS[art.id] || PIXEL_PATTERNS["pixel-heart"];
  const rows = pattern.length;
  const cols = Math.max(...pattern.map((row) => row.length));
  const cellSize = Math.min(480 / cols, 480 / rows);
  const startX = (640 - cols * cellSize) / 2;
  const startY = (640 - rows * cellSize) / 2;
  const cells = [];

  pattern.forEach((row, y) => {
    [...row].forEach((value, x) => {
      if (value !== "0") {
        cells.push({
          x: startX + x * cellSize,
          y: startY + y * cellSize,
          size: cellSize,
          color: null,
          target: value === "2" ? 6 : value === "3" ? 4 : value === "4" ? 3 : null
        });
      }
    });
  });

  return cells;
}

function openArtwork(id) {
  const art = artworkById(id);
  if (!art) return;

  currentArtwork = art;
  selectedColor = 0;
  selectedTool = "fill";
  zoom = 1;
  history = [];
  historyIndex = -1;

  regions = art.mode === "pixel" ? [] : makeRegions(art);
  pixelCells = art.mode === "pixel" ? makePixelCells(art) : [];

  const saved = savedProgress[id];
  if (saved) {
    if (art.mode === "pixel" && saved.cells?.length === pixelCells.length) {
      pixelCells.forEach((cell, index) => cell.color = saved.cells[index]);
    } else if (art.mode !== "pixel" && saved.regions?.length === regions.length) {
      regions.forEach((region, index) => region.color = saved.regions[index]);
    }
  }

  recentArtwork = [id, ...recentArtwork.filter((item) => item !== id)].slice(0, 8);
  saveJSON(STORAGE.recent, recentArtwork);

  $("#gallerySection").classList.add("hidden");
  $("#studioSection").classList.remove("hidden");
  $("#artworkTitle").textContent = art.title;
  $("#detailTitle").textContent = art.title;
  $("#studioModeLabel").textContent = art.mode === "pixel" ? "PIXEL ART" : art.mode === "mystery" ? "MYSTERY REVEAL" : "CLASSIC COLORING";
  $("#detailDifficulty").textContent = art.difficulty === "easy" ? "Easy" : "Advanced";
  $("#detailColors").textContent = art.colors;
  $("#paletteTotal").textContent = `${art.colors} colors`;
  $("#stageMessage").textContent = art.description;
  $("#detailPreview").textContent = art.icon;

  renderPalette();
  renderSavedList();
  renderArtwork();
  updateProgress();
  pushHistory();
  $("#studioSection").scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderPalette() {
  const available = COLORS.slice(0, currentArtwork ? currentArtwork.colors : 8);
  $("#palette").innerHTML = available.map((color, index) => `
    <button class="palette-color ${index === selectedColor ? "selected" : ""}"
      data-color="${index}" type="button" title="${color.name}"
      aria-label="${color.name}" style="--swatch:${color.hex}">
      <span></span>
    </button>`).join("");

  const color = available[selectedColor] || available[0];
  $("#selectedColorName").textContent = color.name;
  $("#selectedColorHint").textContent = color.hex.toUpperCase();
  $(".selected-dot").style.background = color.hex;
}

function renderArtwork() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(320, 320);
  ctx.scale(zoom, zoom);
  ctx.translate(-320, -320);

  ctx.fillStyle = "#fffdf9";
  ctx.fillRect(0, 0, 640, 640);

  if (currentMode === "pixel") {
    drawPixelArt();
  } else if (currentMode === "mystery") {
    drawMysteryArtwork();
  } else {
    drawClassicArtwork();
  }

  ctx.restore();
}

function drawClassicArtwork() {
  drawDecorativeOutline();

  regions.forEach((region, index) => {
    ctx.beginPath();
    drawRegionShape(region, index);
    ctx.fillStyle = region.color === null ? "#fffdf9" : COLORS[region.color % COLORS.length].hex;
    ctx.fill();
    ctx.strokeStyle = "#45434b";
    ctx.lineWidth = 3;
    ctx.stroke();

    if (showNumbers && region.color === null) {
      ctx.fillStyle = "#77727b";
      ctx.font = "bold 17px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String((index % currentArtwork.colors) + 1), region.x, region.y);
    }
  });
}

function drawMysteryArtwork() {
  // The picture starts hidden. Each filled tile reveals a piece of it.
  drawMysteryBackground();

  regions.forEach((region, index) => {
    ctx.save();
    ctx.beginPath();
    drawRegionShape(region, index);
    ctx.clip();

    if (region.color !== null) {
      drawMysteryPicture();
      ctx.fillStyle = COLORS[region.color % COLORS.length].hex;
      ctx.globalAlpha = 0.22;
      ctx.fillRect(region.x - region.size, region.y - region.size, region.size * 2, region.size * 2);
    } else {
      ctx.fillStyle = "#e9e5ed";
      ctx.fill();
    }

    ctx.restore();
    ctx.beginPath();
    drawRegionShape(region, index);
    ctx.strokeStyle = "#77717e";
    ctx.lineWidth = 2;
    ctx.stroke();

    if (showNumbers && region.color === null) {
      ctx.fillStyle = "#625b69";
      ctx.font = "bold 17px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String((index % currentArtwork.colors) + 1), region.x, region.y);
    }
  });
}

function drawMysteryBackground() {
  ctx.fillStyle = "#f0edf4";
  ctx.fillRect(0, 0, 640, 640);
  ctx.fillStyle = "#ded8e8";
  ctx.font = "bold 25px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("A surprise is hiding here", 320, 48);
}

function drawMysteryPicture() {
  ctx.save();
  ctx.translate(320, 320);
  ctx.fillStyle = "#d98a70";
  ctx.beginPath();
  ctx.ellipse(0, 35, 155, 175, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f2c5a5";
  ctx.beginPath();
  ctx.ellipse(-75, -100, 55, 85, -0.5, 0, Math.PI * 2);
  ctx.ellipse(75, -100, 55, 85, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#42333a";
  ctx.beginPath();
  ctx.arc(-55, 5, 11, 0, Math.PI * 2);
  ctx.arc(55, 5, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 42, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDecorativeOutline() {
  ctx.save();
  ctx.strokeStyle = "#b8aeb9";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(320, 320, 280, 0, Math.PI * 2);
  ctx.stroke();

  if (currentArtwork.id.includes("flower") || currentArtwork.id === "mandala") {
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      ctx.beginPath();
      ctx.ellipse(320 + Math.cos(angle) * 170, 320 + Math.sin(angle) * 170, 48, 85, angle, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (currentArtwork.id.includes("mountain")) {
    ctx.beginPath();
    ctx.moveTo(60, 470);
    ctx.lineTo(220, 180);
    ctx.lineTo(320, 330);
    ctx.lineTo(430, 150);
    ctx.lineTo(585, 470);
    ctx.stroke();
  } else if (currentArtwork.id.includes("castle")) {
    ctx.strokeRect(180, 230, 280, 250);
    ctx.strokeRect(130, 170, 85, 310);
    ctx.strokeRect(425, 170, 85, 310);
    ctx.beginPath();
    ctx.moveTo(130, 170); ctx.lineTo(172, 100); ctx.lineTo(215, 170);
    ctx.moveTo(425, 170); ctx.lineTo(467, 100); ctx.lineTo(510, 170);
    ctx.stroke();
  } else if (currentArtwork.id.includes("butterfly")) {
    ctx.beginPath();
    ctx.ellipse(230, 280, 100, 145, -0.5, 0, Math.PI * 2);
    ctx.ellipse(410, 280, 100, 145, 0.5, 0, Math.PI * 2);
    ctx.ellipse(250, 430, 70, 90, 0.5, 0, Math.PI * 2);
    ctx.ellipse(390, 430, 70, 90, -0.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (currentArtwork.id.includes("heart")) {
    ctx.beginPath();
    ctx.moveTo(320, 475);
    ctx.bezierCurveTo(40, 280, 180, 110, 320, 235);
    ctx.bezierCurveTo(460, 110, 600, 280, 320, 475);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(320, 320, 110, 0, Math.PI * 2);
    ctx.arc(320, 320, 185, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRegionShape(region, index) {
  const { x, y, size, shape } = region;
  if (shape === 0) {
    ctx.arc(x, y, size * 0.55, 0, Math.PI * 2);
  } else if (shape === 1) {
    ctx.ellipse(x, y, size * 0.65, size * 0.42, index * 0.2, 0, Math.PI * 2);
  } else if (shape === 2) {
    ctx.roundRect(x - size / 2, y - size / 2, size, size, 12);
  } else {
    ctx.moveTo(x, y - size * 0.6);
    ctx.lineTo(x + size * 0.58, y + size * 0.45);
    ctx.lineTo(x - size * 0.58, y + size * 0.45);
    ctx.closePath();
  }
}

function drawPixelArt() {
  const colors = ["#fffdf9", "#d98a70", "#78b9e8", "#83c9a8", "#f1cf65"];
  pixelCells.forEach((cell, index) => {
    ctx.fillStyle = cell.color === null ? "#fffdf9" : COLORS[cell.color % COLORS.length].hex;
    ctx.fillRect(cell.x, cell.y, cell.size, cell.size);
    ctx.strokeStyle = showGrid ? "#77717e" : "#c8c1c9";
    ctx.lineWidth = showGrid ? 2 : 1;
    ctx.strokeRect(cell.x, cell.y, cell.size, cell.size);

    if (showNumbers && cell.color === null) {
      ctx.fillStyle = "#77717e";
      ctx.font = `${Math.max(9, cell.size * 0.25)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String((index % currentArtwork.colors) + 1), cell.x + cell.size / 2, cell.y + cell.size / 2);
    }
  });
}

function canvasPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height
  };
}

function findTarget(position) {
  if (currentMode === "pixel") {
    return pixelCells.findIndex((cell) =>
      position.x >= cell.x && position.x <= cell.x + cell.size &&
      position.y >= cell.y && position.y <= cell.y + cell.size
    );
  }

  let closest = -1;
  let closestDistance = Infinity;
  regions.forEach((region, index) => {
    const distance = Math.hypot(region.x - position.x, region.y - position.y);
    if (distance < region.size * 0.75 && distance < closestDistance) {
      closest = index;
      closestDistance = distance;
    }
  });
  return closest;
}

function colorAt(position) {
  const index = findTarget(position);
  if (index < 0) return;

  const collection = currentMode === "pixel" ? pixelCells : regions;
  const item = collection[index];
  const nextColor = selectedTool === "eraser" ? null : selectedColor;

  if (item.color === nextColor) return;
  if (!painting) pushHistory();
  item.color = nextColor;

  renderArtwork();
  updateProgress();
  saveProgress();
  painting = true;
}

function pushHistory() {
  const snapshot = {
    regions: regions.map((item) => item.color),
    cells: pixelCells.map((item) => item.color)
  };
  history = history.slice(0, historyIndex + 1);
  history.push(snapshot);
  if (history.length > 40) history.shift();
  historyIndex = history.length - 1;
  updateHistoryButtons();
}

function restoreSnapshot(snapshot) {
  if (!snapshot) return;
  regions.forEach((item, index) => item.color = snapshot.regions[index] ?? null);
  pixelCells.forEach((item, index) => item.color = snapshot.cells[index] ?? null);
  renderArtwork();
  updateProgress();
  saveProgress();
}

function undo() {
  if (historyIndex <= 0) return;
  historyIndex--;
  restoreSnapshot(history[historyIndex]);
  updateHistoryButtons();
}

function redo() {
  if (historyIndex >= history.length - 1) return;
  historyIndex++;
  restoreSnapshot(history[historyIndex]);
  updateHistoryButtons();
}

function updateHistoryButtons() {
  $("#undoBtn").disabled = historyIndex <= 0;
  $("#redoBtn").disabled = historyIndex >= history.length - 1;
}

function updateProgress() {
  const collection = currentMode === "pixel" ? pixelCells : regions;
  const completed = collection.filter((item) => item.color !== null).length;
  const total = collection.length;
  const percent = total ? Math.round(completed / total * 100) : 0;

  $("#progressText").textContent = `${percent}%`;
  $("#progressFill").style.width = `${percent}%`;
  $("#detailCompleted").textContent = `${percent}%`;
  $("#stageMessage").textContent = percent === 100 ? "Beautiful work — artwork completed!" : `${completed} of ${total} sections colored`;
  $("#paletteHelp").textContent = percent === 100 ? "You did it! Download your artwork." : "Choose a color, then tap an area of the artwork.";
}

function saveProgress() {
  if (!currentArtwork) return;
  savedProgress[currentArtwork.id] = currentMode === "pixel"
    ? { mode: "pixel", cells: pixelCells.map((item) => item.color) }
    : { mode: currentMode, regions: regions.map((item) => item.color) };
  saveJSON(STORAGE.progress, savedProgress);
}

function renderSavedList() {
  const list = recentArtwork.map((id) => artworkById(id)).filter(Boolean);
  $("#savedList").innerHTML = list.length
    ? list.slice(0, 5).map((art) => `
      <button class="saved-item" data-open="${art.id}" type="button">
        <span>${escapeHTML(art.icon)}</span>
        <span><strong>${escapeHTML(art.title)}</strong><small>${artworkProgress(art.id)}% complete</small></span>
      </button>`).join("")
    : '<p class="saved-empty">Your saved artwork will appear here.</p>';
}

function giveHint() {
  const collection = currentMode === "pixel" ? pixelCells : regions;
  const index = collection.findIndex((item) => item.color === null);
  if (index === -1) {
    showToast("Everything is colored. Wonderful!");
    return;
  }
  const targetColor = index % currentArtwork.colors;
  selectedColor = targetColor;
  renderPalette();
  showToast(`Try ${COLORS[targetColor].name} for the next section.`);
}

function nextColor() {
  if (!currentArtwork) return;
  selectedColor = (selectedColor + 1) % currentArtwork.colors;
  renderPalette();
}

function resetArtwork() {
  if (!currentArtwork) return;
  if (!confirm("Reset this artwork and clear its coloring progress?")) return;

  regions.forEach((item) => item.color = null);
  pixelCells.forEach((item) => item.color = null);
  history = [];
  historyIndex = -1;
  pushHistory();
  renderArtwork();
  updateProgress();
  saveProgress();
  showToast("Artwork reset.");
}

function exportArtwork() {
  if (!currentArtwork) return;
  const link = document.createElement("a");
  link.download = `color-studio-${currentArtwork.id}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  showToast("Your artwork is ready to save!");
}

function setZoom(amount) {
  zoom = Math.max(0.7, Math.min(1.5, zoom + amount));
  $("#zoomLabel").textContent = `${Math.round(zoom * 100)}%`;
  renderArtwork();
}

function toggleFavorite(id) {
  if (favorites.includes(id)) {
    favorites = favorites.filter((item) => item !== id);
  } else {
    favorites.push(id);
  }
  saveJSON(STORAGE.favorites, favorites);
  renderGallery();
}

function clearFilters() {
  $("#searchInput").value = "";
  $("#difficultyFilter").value = "all";
  activeCategory = "all";
  favoritesOnly = false;
  $$(".filter-chip").forEach((button) => button.classList.toggle("active", button.dataset.category === "all"));
  $("#favoritesFilter").classList.remove("active");
  renderGallery();
}

/* =========================================================
   EVENT LISTENERS
   ========================================================= */

$$(".mode-card").forEach((button) => {
  button.addEventListener("click", () => updateMode(button.dataset.mode));
});

$("#gallery").addEventListener("click", (event) => {
  const favoriteButton = event.target.closest("[data-favorite]");
  const openButton = event.target.closest("[data-open]");
  if (favoriteButton) {
    event.stopPropagation();
    toggleFavorite(favoriteButton.dataset.favorite);
  } else if (openButton) {
    openArtwork(openButton.dataset.open);
  }
});

$("#continueList").addEventListener("click", (event) => {
  const button = event.target.closest("[data-open]");
  if (button) openArtwork(button.dataset.open);
});

$("#savedList").addEventListener("click", (event) => {
  const button = event.target.closest("[data-open]");
  if (button) openArtwork(button.dataset.open);
});

$("#searchInput").addEventListener("input", renderGallery);
$("#difficultyFilter").addEventListener("change", renderGallery);

$("#categoryFilters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  $$(".filter-chip").forEach((item) => item.classList.toggle("active", item === button));
  renderGallery();
});

$("#favoritesFilter").addEventListener("click", () => {
  favoritesOnly = !favoritesOnly;
  $("#favoritesFilter").classList.toggle("active", favoritesOnly);
  renderGallery();
});

$("#clearFiltersBtn").addEventListener("click", clearFilters);

function returnToGallery() {
  saveProgress();
  $("#studioSection").classList.add("hidden");
  $("#gallerySection").classList.remove("hidden");
  renderGallery();
  $("#gallerySection").scrollIntoView({ behavior: "smooth", block: "start" });
}

$("#backBtn").addEventListener("click", returnToGallery);
$("#backToGalleryBtn").addEventListener("click", returnToGallery);

$("#palette").addEventListener("click", (event) => {
  const button = event.target.closest("[data-color]");
  if (!button) return;
  selectedColor = Number(button.dataset.color);
  renderPalette();
});

$$(".tool-button").forEach((button) => {
  button.addEventListener("click", () => {
    selectedTool = button.dataset.tool;
    $$(".tool-button").forEach((item) => item.classList.toggle("active", item === button));
  });
});

$("#nextColorBtn").addEventListener("click", nextColor);
$("#undoBtn").addEventListener("click", undo);
$("#redoBtn").addEventListener("click", redo);
$("#hintBtn").addEventListener("click", giveHint);
$("#resetBtn").addEventListener("click", resetArtwork);
$("#exportBtn").addEventListener("click", exportArtwork);

$("#zoomInBtn").addEventListener("click", () => setZoom(0.1));
$("#zoomOutBtn").addEventListener("click", () => setZoom(-0.1));

$("#showNumbers").addEventListener("click", () => {
  showNumbers = !showNumbers;
  $("#showNumbers").classList.toggle("active", showNumbers);
  renderArtwork();
});

$("#showGrid").addEventListener("click", () => {
  showGrid = !showGrid;
  $("#showGrid").classList.toggle("active", showGrid);
  renderArtwork();
});

canvas.addEventListener("pointerdown", (event) => {
  if (!currentArtwork) return;
  painting = false;
  colorAt(canvasPosition(event));
  if (selectedTool === "brush") canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  if (selectedTool !== "brush" || !event.buttons || !currentArtwork) return;
  colorAt(canvasPosition(event));
});

canvas.addEventListener("pointerup", () => {
  painting = false;
});

canvas.addEventListener("pointercancel", () => {
  painting = false;
});

/* =========================================================
   STARTUP
   ========================================================= */

updateMode("classic");
renderGallery();
