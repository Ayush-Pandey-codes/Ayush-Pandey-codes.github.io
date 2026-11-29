"use strict";

/*
  COLOR STUDIO
  Three independent coloring experiences:
  - Classic: outlined regions with numbered colors.
  - Mystery: hidden colored artwork revealed region by region.
  - Pixel: square grid coloring.
*/

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const canvas = $("#artworkCanvas");
const ctx = canvas.getContext("2d");

const STORAGE = {
  favorites: "color-studio-favorites",
  progress: "color-studio-progress"
};

const COLORS = [
  { name: "Rose", hex: "#F28BA8" },
  { name: "Coral", hex: "#F47C68" },
  { name: "Orange", hex: "#F5AD63" },
  { name: "Sunshine", hex: "#F6D46B" },
  { name: "Leaf", hex: "#83B98B" },
  { name: "Mint", hex: "#9BD7C0" },
  { name: "Sky", hex: "#83BDE8" },
  { name: "Blue", hex: "#658BCE" },
  { name: "Lavender", hex: "#A994E9" },
  { name: "Violet", hex: "#8065C9" },
  { name: "Brown", hex: "#A77B62" },
  { name: "Dark", hex: "#514B5B" }
];

const ARTWORKS = [
  {
    id: "happy-cat",
    title: "Happy Cat",
    category: "animals",
    difficulty: "easy",
    type: "cat",
    colors: [0, 3, 4, 7, 10, 11]
  },
  {
    id: "pretty-flower",
    title: "Pretty Flower",
    category: "nature",
    difficulty: "easy",
    type: "flower",
    colors: [0, 2, 3, 4, 5, 11]
  },
  {
    id: "butterfly",
    title: "Dreamy Butterfly",
    category: "nature",
    difficulty: "easy",
    type: "butterfly",
    colors: [0, 2, 3, 4, 6, 8]
  },
  {
    id: "little-heart",
    title: "Sweet Hearts",
    category: "patterns",
    difficulty: "easy",
    type: "hearts",
    colors: [0, 1, 3, 6, 8]
  },
  {
    id: "mandala",
    title: "Floral Mandala",
    category: "patterns",
    difficulty: "advanced",
    type: "mandala",
    colors: [0, 2, 3, 4, 6, 8, 9, 11]
  },
  {
    id: "fox",
    title: "Woodland Fox",
    category: "animals",
    difficulty: "advanced",
    type: "fox",
    colors: [0, 2, 3, 4, 6, 10, 11]
  },
  {
    id: "garden",
    title: "Secret Garden",
    category: "nature",
    difficulty: "advanced",
    type: "garden",
    colors: [0, 2, 3, 4, 5, 6, 8, 11]
  },
  {
    id: "castle",
    title: "Fantasy Castle",
    category: "fantasy",
    difficulty: "advanced",
    type: "castle",
    colors: [0, 2, 3, 4, 6, 7, 8, 9, 11]
  }
];

let currentMode = "classic";
let currentArtwork = null;
let currentTool = "fill";
let selectedColor = 0;
let showNumbers = true;
let showGrid = false;
let zoom = 1;
let favorites = loadJSON(STORAGE.favorites, []);
let progressData = loadJSON(STORAGE.progress, {});
let history = [];
let redoStack = [];
let regions = [];
let pixelCells = [];
let activeCategory = "all";
let favoritesOnly = false;
let toastTimer = null;

function loadJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function saveProgress() {
  localStorage.setItem(STORAGE.progress, JSON.stringify(progressData));
}

function saveFavorites() {
  localStorage.setItem(STORAGE.favorites, JSON.stringify(favorites));
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}

function getProgressKey() {
  return `${currentMode}-${currentArtwork.id}`;
}

function getSavedState() {
  return progressData[getProgressKey()] || {};
}

function saveArtworkState() {
  if (!currentArtwork) return;

  progressData[getProgressKey()] = {
    regions: regions.map(region => region.color),
    cells: pixelCells.map(cell => cell.color)
  };

  saveProgress();
}

function setMode(mode) {
  currentMode = mode;

  $$(".mode-card").forEach(button => {
    button.classList.toggle("selected", button.dataset.mode === mode);
  });

  const descriptions = {
    classic: "Fill beautiful outlined illustrations using your color palette.",
    mystery: "Reveal a hidden, full-color illustration one section at a time.",
    pixel: "Create colorful pixel artwork by filling individual squares."
  };

  $("#modeDescription").textContent = descriptions[mode];
  renderGallery();
}

function renderGallery() {
  const search = $("#searchInput").value.trim().toLowerCase();
  const difficulty = $("#difficultyFilter").value;

  let filtered = ARTWORKS.filter(art => {
    const matchesSearch = art.title.toLowerCase().includes(search);
    const matchesCategory = activeCategory === "all" || art.category === activeCategory;
    const matchesDifficulty = difficulty === "all" || art.difficulty === difficulty;
    const matchesFavorite = !favoritesOnly || favorites.includes(art.id);
    return matchesSearch && matchesCategory && matchesDifficulty && matchesFavorite;
  });

  $("#visibleCount").textContent = filtered.length;
  $("#gallery").innerHTML = "";
  $("#emptyState").classList.toggle("hidden", filtered.length > 0);

  filtered.forEach(art => {
    const card = document.createElement("article");
    card.className = "artwork-card";
    card.innerHTML = `
      <button class="artwork-favorite ${favorites.includes(art.id) ? "is-favorite" : ""}"
        type="button" aria-label="Toggle favorite">${favorites.includes(art.id) ? "♥" : "♡"}</button>
      <div class="artwork-thumb"></div>
      <div class="artwork-info">
        <strong>${art.title}</strong>
        <div class="artwork-meta">
          <span class="difficulty-badge ${art.difficulty}">${capitalize(art.difficulty)}</span>
          <span>${art.colors.length} colors</span>
        </div>
      </div>
    `;

    const thumb = document.createElement("canvas");
    thumb.width = 240;
    thumb.height = 240;
    card.querySelector(".artwork-thumb").appendChild(thumb);
    drawArtworkThumbnail(thumb, art);

    card.querySelector(".artwork-favorite").addEventListener("click", event => {
      event.stopPropagation();
      toggleFavorite(art.id);
      renderGallery();
    });

    card.addEventListener("click", () => openArtwork(art));
    $("#gallery").appendChild(card);
  });

  renderContinueSection();
}

function renderContinueSection() {
  const recent = ARTWORKS.filter(art =>
    progressData[`${currentMode}-${art.id}`]
  ).slice(0, 4);

  $("#continueSection").classList.toggle("hidden", recent.length === 0);
  $("#continueList").innerHTML = "";

  recent.forEach(art => {
    const button = document.createElement("button");
    button.className = "artwork-card";
    button.type = "button";
    button.innerHTML = `
      <div class="artwork-info">
        <strong>${art.title}</strong>
        <div class="artwork-meta"><span>Continue coloring →</span></div>
      </div>
    `;
    button.addEventListener("click", () => openArtwork(art));
    $("#continueList").appendChild(button);
  });
}

function toggleFavorite(id) {
  if (favorites.includes(id)) {
    favorites = favorites.filter(item => item !== id);
  } else {
    favorites.push(id);
  }

  saveFavorites();
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/* Artwork drawing */

function drawArtworkThumbnail(target, art) {
  const c = target.getContext("2d");
  c.clearRect(0, 0, target.width, target.height);
  c.fillStyle = "#fff";
  c.fillRect(0, 0, target.width, target.height);

  const scale = target.width / 640;
  c.save();
  c.scale(scale, scale);

  drawIllustration(c, art.type, art.colors, false, false);
  c.restore();
}

function drawIllustration(c, type, colorIndexes, filled, mystery) {
  c.lineWidth = 5;
  c.lineJoin = "round";
  c.lineCap = "round";
  c.strokeStyle = "#383440";

  const palette = colorIndexes.map(index => COLORS[index].hex);
  const fill = (index) => filled ? palette[index % palette.length] : "#ffffff";

  if (type === "cat") {
    drawCat(c, fill, mystery);
  } else if (type === "flower") {
    drawFlower(c, fill, mystery);
  } else if (type === "butterfly") {
    drawButterfly(c, fill, mystery);
  } else if (type === "hearts") {
    drawHearts(c, fill, mystery);
  } else if (type === "mandala") {
    drawMandala(c, fill, mystery);
  } else if (type === "fox") {
    drawFox(c, fill, mystery);
  } else if (type === "garden") {
    drawGarden(c, fill, mystery);
  } else if (type === "castle") {
    drawCastle(c, fill, mystery);
  }
}

function shape(c, path, color, stroke = true) {
  c.beginPath();
  path(c);
  c.fillStyle = color;
  c.fill();
  if (stroke) c.stroke();
}

function circle(c, x, y, radius, color) {
  shape(c, p => p.arc(x, y, radius, 0, Math.PI * 2), color);
}

function drawCat(c, fill, mystery) {
  shape(c, p => {
    p.moveTo(190, 250); p.lineTo(185, 115); p.lineTo(290, 190);
    p.quadraticCurveTo(320, 175, 350, 190);
    p.lineTo(455, 115); p.lineTo(450, 250);
    p.quadraticCurveTo(500, 450, 320, 485);
    p.quadraticCurveTo(140, 450, 190, 250);
  }, fill(0));

  shape(c, p => {
    p.moveTo(218, 180); p.lineTo(205, 135); p.lineTo(270, 192);
  }, fill(1));

  shape(c, p => {
    p.moveTo(370, 192); p.lineTo(435, 135); p.lineTo(420, 180);
  }, fill(1));

  circle(c, 260, 310, 12, "#383440");
  circle(c, 380, 310, 12, "#383440");

  shape(c, p => {
    p.moveTo(300, 350); p.lineTo(340, 350); p.lineTo(320, 370);
  }, fill(2));

  c.beginPath();
  c.moveTo(320, 370);
  c.quadraticCurveTo(290, 395, 270, 375);
  c.moveTo(320, 370);
  c.quadraticCurveTo(350, 395, 370, 375);
  c.stroke();

  if (!mystery) {
    c.font = "bold 19px sans-serif";
    c.fillStyle = "#777";
    c.textAlign = "center";
    c.fillText("1", 320, 270);
    c.fillText("2", 240, 180);
  }
}

function drawFlower(c, fill) {
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const x = 320 + Math.cos(angle) * 90;
    const y = 270 + Math.sin(angle) * 90;
    circle(c, x, y, 52, fill(i));
  }
  circle(c, 320, 270, 49, fill(2));

  shape(c, p => {
    p.moveTo(310, 315); p.lineTo(330, 315); p.lineTo(350, 550);
    p.lineTo(290, 550);
  }, fill(3));

  shape(c, p => {
    p.moveTo(300, 430); p.quadraticCurveTo(180, 370, 210, 470);
    p.quadraticCurveTo(250, 500, 300, 430);
  }, fill(4));

  shape(c, p => {
    p.moveTo(335, 475); p.quadraticCurveTo(460, 390, 430, 490);
    p.quadraticCurveTo(390, 525, 335, 475);
  }, fill(5));
}

function drawButterfly(c, fill) {
  shape(c, p => {
    p.moveTo(310, 290);
    p.bezierCurveTo(130, 50, 80, 260, 300, 365);
    p.bezierCurveTo(100, 550, 210, 590, 315, 390);
  }, fill(0));

  shape(c, p => {
    p.moveTo(330, 290);
    p.bezierCurveTo(510, 50, 560, 260, 340, 365);
    p.bezierCurveTo(540, 550, 430, 590, 325, 390);
  }, fill(1));

  shape(c, p => {
    p.moveTo(310, 270); p.quadraticCurveTo(320, 235, 330, 270);
    p.lineTo(340, 445); p.quadraticCurveTo(320, 475, 300, 445);
  }, fill(2));

  c.beginPath();
  c.moveTo(315, 275); c.quadraticCurveTo(255, 170, 220, 180);
  c.moveTo(325, 275); c.quadraticCurveTo(385, 170, 420, 180);
  c.stroke();

  circle(c, 210, 280, 28, fill(3));
  circle(c, 430, 280, 28, fill(4));
}

function drawHearts(c, fill) {
  for (let i = 0; i < 7; i++) {
    const x = 170 + (i % 3) * 150;
    const y = 170 + Math.floor(i / 3) * 145;
    const size = i % 2 === 0 ? 55 : 39;
    shape(c, p => {
      p.moveTo(x, y + size);
      p.bezierCurveTo(x - size * 2, y, x - size, y - size, x, y - 10);
      p.bezierCurveTo(x + size, y - size, x + size * 2, y, x, y + size);
    }, fill(i));
  }
}

function drawMandala(c, fill) {
  for (let ring = 0; ring < 4; ring++) {
    const radius = 65 + ring * 48;
    const count = 8 + ring * 4;
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count;
      const x = 320 + Math.cos(angle) * radius;
      const y = 320 + Math.sin(angle) * radius;
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      shape(c, p => {
        p.ellipse(0, 0, 19, 38, 0, 0, Math.PI * 2);
      }, fill((i + ring) % 8));
      c.restore();
    }
  }
  circle(c, 320, 320, 45, fill(0));
  circle(c, 320, 320, 19, fill(3));
}

function drawFox(c, fill) {
  shape(c, p => {
    p.moveTo(145, 210); p.lineTo(180, 65); p.lineTo(290, 150);
    p.quadraticCurveTo(320, 130, 350, 150);
    p.lineTo(460, 65); p.lineTo(495, 210);
    p.quadraticCurveTo(500, 470, 320, 525);
    p.quadraticCurveTo(140, 470, 145, 210);
  }, fill(0));

  shape(c, p => {
    p.moveTo(185, 250); p.quadraticCurveTo(320, 420, 455, 250);
    p.quadraticCurveTo(420, 500, 320, 500);
    p.quadraticCurveTo(220, 500, 185, 250);
  }, fill(1));

  circle(c, 250, 290, 13, "#383440");
  circle(c, 390, 290, 13, "#383440");
  shape(c, p => {
    p.moveTo(300, 365); p.lineTo(340, 365); p.lineTo(320, 390);
  }, fill(2));
}

function drawGarden(c, fill) {
  shape(c, p => {
    p.moveTo(0, 500); p.quadraticCurveTo(320, 400, 640, 500);
    p.lineTo(640, 640); p.lineTo(0, 640);
  }, fill(0));

  for (let i = 0; i < 5; i++) {
    const x = 90 + i * 115;
    const y = 280 + (i % 2) * 50;
    circle(c, x, y, 48, fill(i + 1));
    circle(c, x, y, 16, fill(2));
    c.beginPath();
    c.moveTo(x, y + 45);
    c.lineTo(x, 555);
    c.stroke();
  }

  for (let i = 0; i < 4; i++) {
    circle(c, 120 + i * 140, 130 + (i % 2) * 30, 30, fill(3 + i));
  }
}

function drawCastle(c, fill) {
  shape(c, p => {
    p.moveTo(110, 520); p.lineTo(110, 245); p.lineTo(180, 180);
    p.lineTo(250, 245); p.lineTo(250, 520);
  }, fill(0));

  shape(c, p => {
    p.moveTo(390, 520); p.lineTo(390, 245); p.lineTo(460, 180);
    p.lineTo(530, 245); p.lineTo(530, 520);
  }, fill(1));

  shape(c, p => {
    p.moveTo(210, 520); p.lineTo(210, 190); p.lineTo(320, 70);
    p.lineTo(430, 190); p.lineTo(430, 520);
  }, fill(2));

  shape(c, p => {
    p.moveTo(285, 520); p.lineTo(285, 400);
    p.quadraticCurveTo(320, 340, 355, 400);
    p.lineTo(355, 520);
  }, fill(3));

  for (let x of [150, 320, 490]) {
    shape(c, p => {
      p.moveTo(x - 15, 290); p.lineTo(x - 15, 250);
      p.lineTo(x + 15, 250); p.lineTo(x + 15, 290);
    }, fill(4));
  }
}

/* Region system */

function createRegions(art) {
  const count = art.difficulty === "easy" ? 6 : 12;
  const result = [];

  for (let i = 0; i < count; i++) {
    result.push({
      id: i,
      color: null,
      colorIndex: art.colors[i % art.colors.length],
      x: 90 + (i % 4) * 120,
      y: 100 + Math.floor(i / 4) * 150,
      radius: art.difficulty === "easy" ? 42 : 29
    });
  }

  return result;
}

function drawMysteryArtwork() {
  /*
    Mystery is intentionally different from Classic:
    the full-color illustration stays covered by numbered
    mystery tiles. Correctly colored tiles uncover the image.
  */

  ctx.clearRect(0, 0, 640, 640);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 640, 640);

  const hidden = document.createElement("canvas");
  hidden.width = 640;
  hidden.height = 640;
  const hiddenCtx = hidden.getContext("2d");

  drawIllustration(hiddenCtx, currentArtwork.type, currentArtwork.colors, true, true);

  const size = currentArtwork.difficulty === "easy" ? 4 : 6;
  const cell = 640 / size;
  const saved = getSavedState().regions || [];

  ctx.drawImage(hidden, 0, 0);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = y * size + x;
      if (saved[index] !== undefined && saved[index] !== null) continue;

      ctx.fillStyle = "#29253b";
      ctx.fillRect(x * cell, y * cell, cell, cell);

      ctx.strokeStyle = "#70658e";
      ctx.lineWidth = 2;
      ctx.strokeRect(x * cell, y * cell, cell, cell);

      if (showNumbers) {
        ctx.fillStyle = "#e7dfff";
        ctx.font = "bold 28px Outfit, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String((index % currentArtwork.colors.length) + 1),
          x * cell + cell / 2, y * cell + cell / 2);
      }
    }
  }
}

function renderClassic() {
  ctx.clearRect(0, 0, 640, 640);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 640, 640);

  drawIllustration(ctx, currentArtwork.type, currentArtwork.colors, false, false);

  const saved = getSavedState().regions || [];

  regions.forEach((region, index) => {
    const colorIndex = region.colorIndex;
    const color = saved[index] ?? region.color;

    ctx.beginPath();
    ctx.arc(region.x, region.y, region.radius, 0, Math.PI * 2);
    ctx.fillStyle = color === null || color === undefined
      ? "#ffffff"
      : COLORS[color].hex;
    ctx.fill();
    ctx.strokeStyle = "#383440";
    ctx.lineWidth = 3;
    ctx.stroke();

    if (showNumbers && color === null) {
      ctx.fillStyle = "#777";
      ctx.font = "bold 17px Outfit, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String((colorIndex % 9) + 1), region.x, region.y);
    }
  });
}

/* Pixel art */

const PIXEL_PATTERNS = {
  "happy-cat": [
    "00011000",
    "00111100",
    "01111110",
    "11111111",
    "11011011",
    "11111111",
    "01100110",
    "00100100"
  ],
  "pretty-flower": [
    "00011000",
    "00111100",
    "01111110",
    "00011000",
    "00111100",
    "00011000",
    "00011000",
    "00011000"
  ],
  "butterfly": [
    "11000011",
    "11100111",
    "01111110",
    "00111100",
    "01111110",
    "11100111",
    "11000011",
    "00011000"
  ],
  "little-heart": [
    "01100110",
    "11111111",
    "11111111",
    "01111110",
    "00111100",
    "00011000",
    "00000000",
    "00000000"
  ],
  "mandala": [
    "00111100",
    "01111110",
    "11111111",
    "11111111",
    "11111111",
    "11111111",
    "01111110",
    "00111100"
  ],
  "fox": [
    "11000011",
    "11100111",
    "11111111",
    "01111110",
    "00111100",
    "01111110",
    "01100110",
    "00111100"
  ],
  "garden": [
    "01000010",
    "11100111",
    "01111110",
    "00011000",
    "00111100",
    "00011000",
    "00111100",
    "00111100"
  ],
  "castle": [
    "10100101",
    "11111111",
    "01111110",
    "01111110",
    "11111111",
    "11111111",
    "11011011",
    "11011011"
  ]
};

function createPixelCells() {
  const pattern = PIXEL_PATTERNS[currentArtwork.id];
  const size = pattern.length;
  const cells = [];

  pattern.forEach((row, y) => {
    [...row].forEach((value, x) => {
      if (value === "1") {
        cells.push({
          x,
          y,
          color: null,
          target: (x + y) % currentArtwork.colors.length
        });
      }
    });
  });

  return cells;
}

function renderPixel() {
  const pattern = PIXEL_PATTERNS[currentArtwork.id];
  const size = pattern.length;
  const cell = 640 / size;
  const saved = getSavedState().cells || [];

  ctx.clearRect(0, 0, 640, 640);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 640, 640);

  let index = 0;

  pattern.forEach((row, y) => {
    [...row].forEach((value, x) => {
      if (value !== "1") return;

      const color = saved[index] ?? pixelCells[index]?.color;
      const target = pixelCells[index]?.target ?? 0;

      ctx.fillStyle = color === null || color === undefined
        ? "#f5f3f8"
        : COLORS[color].hex;

      ctx.fillRect(x * cell, y * cell, cell, cell);

      if (showGrid) {
        ctx.strokeStyle = "#d8d3df";
        ctx.lineWidth = 2;
        ctx.strokeRect(x * cell, y * cell, cell, cell);
      }

      if (color === null || color === undefined) {
        ctx.strokeStyle = "#d8d3df";
        ctx.lineWidth = 2;
        ctx.strokeRect(x * cell, y * cell, cell, cell);

        if (showNumbers) {
          ctx.fillStyle = "#9993a4";
          ctx.font = "bold 22px Outfit, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String((target % 9) + 1),
            x * cell + cell / 2, y * cell + cell / 2);
        }
      }

      index++;
    });
  });
}

function renderArtwork() {
  if (!currentArtwork) return;

  if (currentMode === "classic") {
    renderClassic();
  } else if (currentMode === "mystery") {
    drawMysteryArtwork();
  } else {
    renderPixel();
  }

  updateProgress();
  saveArtworkState();
}

/* Studio */

function openArtwork(art) {
  currentArtwork = art;
  $("#gallerySection").classList.add("hidden");
  $("#modesSection").classList.add("hidden");
  $("#studioSection").classList.remove("hidden");

  $("#artworkTitle").textContent = art.title;
  $("#detailTitle").textContent = art.title;
  $("#studioModeLabel").textContent = {
    classic: "CLASSIC COLORING",
    mystery: "MYSTERY REVEAL",
    pixel: "PIXEL ART"
  }[currentMode];

  $("#detailDifficulty").textContent = capitalize(art.difficulty);
  $("#detailDifficulty").className = `difficulty-badge ${art.difficulty}`;
  $("#detailColors").textContent = art.colors.length;

  selectedColor = art.colors[0];
  currentTool = "fill";
  zoom = 1;
  history = [];
  redoStack = [];

  regions = createRegions(art);
  pixelCells = createPixelCells();

  const saved = getSavedState();

  if (currentMode === "classic" && saved.regions) {
    regions.forEach((region, index) => {
      region.color = saved.regions[index] ?? null;
    });
  }

  if (currentMode === "pixel" && saved.cells) {
    pixelCells.forEach((cell, index) => {
      cell.color = saved.cells[index] ?? null;
    });
  }

  if (currentMode === "mystery" && saved.regions) {
    regions = saved.regions.map((color, index) => ({
      id: index,
      color,
      colorIndex: index % art.colors.length
    }));
  }

  renderPalette();
  renderArtwork();
  renderDetailPreview();
  renderSavedList();

  $("#artworkCanvas").style.transform = "scale(1)";
  $("#zoomLabel").textContent = "100%";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderPalette() {
  const palette = $("#palette");
  palette.innerHTML = "";

  $("#paletteTotal").textContent = `${currentArtwork.colors.length} colors`;

  currentArtwork.colors.forEach((colorIndex, position) => {
    const color = COLORS[colorIndex];
    const button = document.createElement("button");
    button.className = "palette-color";
    button.type = "button";
    button.style.background = color.hex;
    button.title = color.name;
    button.setAttribute("aria-label", color.name);

    if (colorIndex === selectedColor) button.classList.add("selected");

    button.addEventListener("click", () => {
      selectedColor = colorIndex;
      renderPalette();
      $("#selectedColorName").textContent = color.name;
      $("#selectedColorHint").textContent = `Color ${position + 1}`;
      $(".selected-dot").style.background = color.hex;
    });

    palette.appendChild(button);
  });

  const selected = COLORS[selectedColor];
  $("#selectedColorName").textContent = selected.name;
  $("#selectedColorHint").textContent = "Selected color";
  $(".selected-dot").style.background = selected.hex;
}

function renderDetailPreview() {
  const preview = document.createElement("canvas");
  preview.width = 240;
  preview.height = 240;
  drawArtworkThumbnail(preview, currentArtwork);
  $("#detailPreview").innerHTML = "";
  $("#detailPreview").appendChild(preview);
}

function renderSavedList() {
  const list = $("#savedList");
  const completed = ARTWORKS.filter(art => {
    const data = progressData[`${currentMode}-${art.id}`];
    return data && (
      (data.regions && data.regions.every(color => color !== null)) ||
      (data.cells && data.cells.every(color => color !== null))
    );
  });

  list.innerHTML = completed.length
    ? completed.map(art => `<div class="saved-item"><strong>${art.title}</strong><span>✓</span></div>`).join("")
    : '<p class="saved-empty">Your completed artwork will appear here.</p>';
}

function updateProgress() {
  let total = 0;
  let completed = 0;

  if (currentMode === "classic") {
    total = regions.length;
    completed = regions.filter(region => region.color !== null).length;
  } else if (currentMode === "mystery") {
    const size = currentArtwork.difficulty === "easy" ? 4 : 6;
    total = size * size;
    const saved = getSavedState().regions || [];
    completed = saved.filter(color => color !== null).length;
  } else {
    total = pixelCells.length;
    completed = pixelCells.filter(cell => cell.color !== null).length;
  }

  const percent = total ? Math.round(completed / total * 100) : 0;
  $("#progressText").textContent = `${percent}%`;
  $("#progressFill").style.width = `${percent}%`;
  $("#detailCompleted").textContent = `${percent}%`;

  if (percent === 100) {
    $("#stageMessage").textContent = "Beautiful work! Artwork completed.";
  } else {
    $("#stageMessage").textContent = currentMode === "mystery"
      ? "Reveal the hidden picture"
      : "Ready to color";
  }
}

/* Interaction and history */

function takeSnapshot() {
  history.push({
    regions: regions.map(region => region.color),
    cells: pixelCells.map(cell => cell.color)
  });

  if (history.length > 40) history.shift();
  redoStack = [];
}

function restoreSnapshot(snapshot) {
  if (!snapshot) return;

  regions.forEach((region, index) => {
    region.color = snapshot.regions[index] ?? null;
  });

  pixelCells.forEach((cell, index) => {
    cell.color = snapshot.cells[index] ?? null;
  });

  saveArtworkState();
  renderArtwork();
}

function undo() {
  if (!history.length) {
    showToast("Nothing to undo yet.");
    return;
  }

  const current = {
    regions: regions.map(region => region.color),
    cells: pixelCells.map(cell => cell.color)
  };

  redoStack.push(current);
  restoreSnapshot(history.pop());
}

function redo() {
  if (!redoStack.length) {
    showToast("Nothing to redo yet.");
    return;
  }

  const current = {
    regions: regions.map(region => region.color),
    cells: pixelCells.map(cell => cell.color)
  };

  history.push(current);
  restoreSnapshot(redoStack.pop());
}

function canvasPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * 640,
    y: (event.clientY - rect.top) / rect.height * 640
  };
}

function handleCanvasClick(event) {
  if (!currentArtwork) return;

  const pos = canvasPosition(event);
  takeSnapshot();

  if (currentMode === "classic") {
    const region = regions.find(item =>
      Math.hypot(item.x - pos.x,
                 function renderClassic() {
  ctx.clearRect(0, 0, 640, 640);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 640, 640);

  drawIllustration(ctx, currentArtwork.type, currentArtwork.colors, false, false);

  const saved = getSavedState().regions || [];

  regions.forEach((region, index) => {
    const color = saved[index] ?? region.color;

    ctx.beginPath();
    ctx.arc(region.x, region.y, region.radius, 0, Math.PI * 2);
    ctx.fillStyle = color === null ? "#ffffff" : color;
    ctx.fill();
    ctx.strokeStyle = "#383440";
    ctx.lineWidth = 3;
    ctx.stroke();

    if (showNumbers && color === null) {
      ctx.fillStyle = "#625d69";
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(region.colorIndex + 1), region.x, region.y);
    }
  });
}

function renderPixel() {
  const saved = getSavedState().cells || [];
  const gridSize = currentArtwork.difficulty === "easy" ? 12 : 20;
  const cellSize = 640 / gridSize;

  pixelCells = [];

  const pattern = createPixelPattern(currentArtwork.type, gridSize);

  ctx.clearRect(0, 0, 640, 640);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 640, 640);

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const index = y * gridSize + x;
      const colorIndex = pattern[y][x];

      const cell = {
        x,
        y,
        index,
        colorIndex,
        color: saved[index] ?? null
      };

      pixelCells.push(cell);

      ctx.fillStyle = cell.color ?? "#ffffff";
      ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);

      if (showGrid) {
        ctx.strokeStyle = "#d8d5df";
        ctx.lineWidth = 1;
        ctx.strokeRect(x * cellSize, y * cellSize, cellSize, cellSize);
      }

      if (showNumbers && cell.color === null && colorIndex !== null) {
        ctx.fillStyle = "#77717f";
        ctx.font = `${Math.max(9, cellSize * 0.25)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          String((colorIndex % currentArtwork.colors.length) + 1),
          x * cellSize + cellSize / 2,
          y * cellSize + cellSize / 2
        );
      }
    }
  }
}

function createPixelPattern(type, size) {
  const grid = Array.from({ length: size }, () =>
    Array(size).fill(null)
  );

  const middle = Math.floor(size / 2);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - middle;
      const dy = y - middle;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (type === "cat") {
        if (y >= 3 && y <= size - 3 && Math.abs(dx) < 5) {
          grid[y][x] = y < 5 && Math.abs(dx) > 2 ? 10 : 0;
        }
        if (y >= 7 && y <= 9 && (x === middle - 2 || x === middle + 2)) {
          grid[y][x] = 11;
        }
        if (y === 10 && Math.abs(dx) <= 1) grid[y][x] = 3;
      }

      if (type === "flower") {
        if (distance < 3.2) grid[y][x] = 3;
        if (distance >= 3.2 && distance < 6.2) {
          const angle = Math.atan2(dy, dx);
          const petal = Math.round((angle + Math.PI) / (Math.PI / 4));
          if (Math.cos(angle * 4) > 0.15) {
            grid[y][x] = petal % 2 === 0 ? 0 : 2;
          }
        }
        if (x === middle && y > middle + 3) grid[y][x] = 4;
        if (y === middle + 6 && x >= middle - 3 && x <= middle) grid[y][x] = 5;
      }

      if (type === "butterfly") {
        const wing = Math.abs(dx) >= 2 && Math.abs(dx) <= 8 &&
          Math.abs(dy) <= 5 && y >= 3 && y <= size - 4;

        if (wing) grid[y][x] = dx < 0 ? 0 : 6;
        if (Math.abs(dx) <= 1 && y >= 4 && y <= size - 4) grid[y][x] = 3;
        if (wing && (Math.abs(dx) + Math.abs(dy)) % 4 === 0) grid[y][x] = 8;
      }

      if (type === "hearts") {
        const px = dx / (size * 0.3);
        const py = -dy / (size * 0.3);
        const heart = Math.pow(px * px + py * py - 1, 3) -
          px * px * py * py * py;

        if (heart <= 0) grid[y][x] = (x + y) % 2 === 0 ? 0 : 8;
      }

      if (type === "mandala") {
        const angle = Math.atan2(dy, dx);
        const petals = Math.cos(angle * 8);
        if (distance < 2) grid[y][x] = 3;
        else if (distance < 4 && petals > 0) grid[y][x] = 0;
        else if (distance < 6 && petals < 0) grid[y][x] = 8;
        else if (distance < 8) grid[y][x] = 4;
      }

      if (type === "fox") {
        if (distance < 7 && y < size - 3) grid[y][x] = 2;
        if (distance < 4 && y > middle) grid[y][x] = 3;
        if (y === middle && Math.abs(dx) === 2) grid[y][x] = 11;
        if (y < 4 && Math.abs(dx) > 3 && Math.abs(dx) < 7) grid[y][x] = 10;
      }

      if (type === "garden") {
        if (y > size - 5) grid[y][x] = 4;
        if (distance < 3 && y < middle) grid[y][x] = 3;
        if (y < middle && (x === 3 || x === size - 4)) grid[y][x] = 0;
        if (y > 3 && y < middle && x === middle) grid[y][x] = 5;
      }

      if (type === "castle") {
        if (y > middle && x > 3 && x < size - 4) grid[y][x] = 2;
        if (y > 5 && y < middle && (x < 6 || x > size - 7)) grid[y][x] = 0;
        if (y > middle + 2 && Math.abs(dx) < 2) grid[y][x] = 11;
        if (y < 5 && Math.abs(dx) < 3) grid[y][x] = 8;
        if (y === 5 && Math.abs(dx) < 5) grid[y][x] = 3;
      }
    }
  }

  return grid;
}

/* Rendering and progress */

function renderArtwork() {
  if (!currentArtwork) return;

  if (currentMode === "classic") renderClassic();
  if (currentMode === "mystery") drawMysteryArtwork();
  if (currentMode === "pixel") renderPixel();

  updateProgress();
  updateDetails();
}

function getCompletion() {
  if (currentMode === "pixel") {
    const completed = pixelCells.filter(cell => cell.color !== null).length;
    return pixelCells.length ? completed / pixelCells.length : 0;
  }

  if (currentMode === "mystery") {
    const saved = getSavedState().regions || [];
    const size = currentArtwork.difficulty === "easy" ? 4 : 6;
    const total = size * size;
    const completed = saved.filter(color => color !== null && color !== undefined).length;
    return completed / total;
  }

  const saved = getSavedState().regions || [];
  const completed = regions.filter((region, index) =>
    (saved[index] ?? region.color) !== null
  ).length;

  return regions.length ? completed / regions.length : 0;
}

function updateProgress() {
  const percent = Math.round(getCompletion() * 100);
  $("#progressText").textContent = `${percent}%`;
  $("#progressFill").style.width = `${percent}%`;
  $("#detailCompleted").textContent = `${percent}%`;

  if (percent === 100) {
    $("#stageMessage").textContent = "Artwork completed! Beautiful work!";
  } else {
    $("#stageMessage").textContent =
      currentMode === "mystery"
        ? "Reveal the hidden artwork"
        : "Ready to color";
  }
}

function updateDetails() {
  $("#detailTitle").textContent = currentArtwork.title;
  $("#artworkTitle").textContent = currentArtwork.title;
  $("#detailDifficulty").textContent = capitalize(currentArtwork.difficulty);
  $("#detailDifficulty").className =
    `difficulty-badge ${currentArtwork.difficulty}`;
  $("#detailColors").textContent = currentArtwork.colors.length;
  $("#paletteTotal").textContent = `${currentArtwork.colors.length} colors`;

  renderPalette();
  renderSavedList();
  renderDetailPreview();
}

function renderPalette() {
  const palette = $("#palette");
  palette.innerHTML = "";

  currentArtwork.colors.forEach((colorIndex, position) => {
    const color = COLORS[colorIndex];
    const button = document.createElement("button");

    button.type = "button";
    button.className = "palette-color";
    button.style.background = color.hex;
    button.title = `${position + 1}. ${color.name}`;
    button.setAttribute("aria-label", color.name);

    if (selectedColor === colorIndex) button.classList.add("selected");

    button.addEventListener("click", () => {
      selectedColor = colorIndex;
      renderPalette();
      updateSelectedColor();
    });

    palette.appendChild(button);
  });

  updateSelectedColor();
}

function updateSelectedColor() {
  const color = COLORS[selectedColor];

  $(".selected-dot").style.background = color.hex;
  $("#selectedColorName").textContent = color.name;
  $("#selectedColorHint").textContent = `Color ${currentArtwork.colors.indexOf(selectedColor) + 1}`;
}

function renderDetailPreview() {
  const preview = $("#detailPreview");
  preview.innerHTML = "";

  const mini = document.createElement("canvas");
  mini.width = 240;
  mini.height = 240;
  preview.appendChild(mini);
  drawArtworkThumbnail(mini, currentArtwork);
}

function renderSavedList() {
  const list = $("#savedList");
  const entries = ARTWORKS.filter(art => {
    const state = progressData[`${currentMode}-${art.id}`];
    return state && (
      (state.regions && state.regions.some(color => color !== null)) ||
      (state.cells && state.cells.some(color => color !== null))
    );
  }).slice(0, 5);

  list.innerHTML = "";

  if (!entries.length) {
    list.innerHTML = '<p class="saved-empty">Your saved artwork will appear here.</p>';
    return;
  }

  entries.forEach(art => {
    const item = document.createElement("div");
    item.className = "saved-item";
    item.innerHTML = `<strong>${art.title}</strong><span>Saved</span>`;
    list.appendChild(item);
  });
}

/* Open an artwork */

function openArtwork(art) {
  currentArtwork = art;
  selectedColor = art.colors[0];
  currentTool = "fill";
  zoom = 1;
  history = [];
  redoStack = [];

  regions = createRegions(art);
  pixelCells = [];

  $("#gallerySection").classList.add("hidden");
  $(".mode-section").classList.add("hidden");
  $(".hero").classList.add("hidden");
  $("#studioSection").classList.remove("hidden");

  $("#studioModeLabel").textContent =
    currentMode === "classic" ? "CLASSIC COLORING" :
    currentMode === "mystery" ? "MYSTERY REVEAL" :
    "PIXEL ART";

  if (currentMode === "mystery") {
    $("#paletteHelp").textContent =
      "Choose a numbered color to uncover matching hidden sections.";
    $("#nextColorBtn").textContent = "Reveal next section →";
  } else if (currentMode === "pixel") {
    $("#paletteHelp").textContent =
      "Choose a color and fill the matching pixel squares.";
    $("#nextColorBtn").textContent = "Next color →";
  } else {
    $("#paletteHelp").textContent =
      "Choose a color, then tap an area of the artwork.";
    $("#nextColorBtn").textContent = "Next color →";
  }

  $$(".tool-button").forEach(button => {
    button.classList.toggle(button.dataset.tool === "fill", false);
    button.classList.toggle("active", button.dataset.tool === "fill");
  });

  updateZoom();
  renderArtwork();
  showToast(`${art.title} is ready!`);
}

/* Undo and redo */

function snapshot() {
  return {
    regions: regions.map(region => region.color),
    cells: pixelCells.map(cell => cell.color),
    mystery: [...(getSavedState().regions || [])]
  };
}

function restoreSnapshot(state) {
  if (currentMode === "pixel") {
    pixelCells.forEach((cell, index) => {
      cell.color = state.cells[index] ?? null;
    });
    progressData[getProgressKey()] = {
      cells: state.cells,
      regions: []
    };
  } else if (currentMode === "mystery") {
    progressData[getProgressKey()] = {
      regions: state.mystery,
      cells: []
    };
  } else {
    regions.forEach((region, index) => {
      region.color = state.regions[index] ?? null;
    });
    progressData[getProgressKey()] = {
      regions: state.regions,
      cells: []
    };
  }

  saveProgress();
  renderArtwork();
}

function saveHistory() {
  history.push(snapshot());
  if (history.length > 50) history.shift();
  redoStack = [];
}

function undo() {
  if (!history.length) {
    showToast("Nothing to undo yet.");
    return;
  }

  redoStack.push(snapshot());
  restoreSnapshot(history.pop());
}

function redo() {
  if (!redoStack.length) {
    showToast("Nothing to redo.");
    return;
  }

  history.push(snapshot());
  restoreSnapshot(redoStack.pop());
}

/* Coloring actions */

function applyColorAt(x, y) {
  if (!currentArtwork) return;

  if (currentMode === "pixel") {
    colorPixel(x, y);
    return;
  }

  if (currentMode === "mystery") {
    colorMysteryTile(x, y);
    return;
  }

  colorClassicRegion(x, y);
}

function colorClassicRegion(x, y) {
  let nearest = null;
  let nearestDistance = Infinity;

  regions.forEach((region, index) => {
    const dx = x - region.x;
    const dy = y - region.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < region.radius && distance < nearestDistance) {
      nearest = index;
      nearestDistance = distance;
    }
  });

  if (nearest === null) return;

  const region = regions[nearest];
  const saved = getSavedState().regions || [];
  const current = saved[nearest] ?? region.color;

  if (currentTool === "eraser") {
    saveHistory();
    region.color = null;
  } else {
    if (currentTool === "fill" && region.colorIndex !== selectedColor) {
      showToast("Try the matching color for this section.");
      return;
    }

    saveHistory();
    region.color = COLORS[selectedColor].hex;
  }

  saveArtworkState();
  renderArtwork();
}

function colorMysteryTile(x, y) {
  const size = currentArtwork.difficulty === "easy" ? 4 : 6;
  const cellSize = 640 / size;
  const col = Math.floor(x / cellSize);
  const row = Math.floor(y / cellSize);
  const index = row * size + col;

  if (col < 0 || col >= size || row < 0 || row >= size) return;

  const saved = [...(getSavedState().regions || [])];

  if (saved[index] !== undefined && saved[index] !== null) {
    showToast("This part is already revealed.");
    return;
  }

  const expected = currentArtwork.colors[index % currentArtwork.colors.length];

  if (currentTool === "eraser") {
    showToast("Mystery sections cannot be erased.");
    return;
  }

  if (currentTool === "fill" && selectedColor !== expected) {
    showToast("Not quite! Try the number shown in this tile.");
    return;
  }

  saveHistory();
  saved[index] = COLORS[selectedColor].hex;

  progressData[getProgressKey()] = {
    regions: saved,
    cells: []
  };

  saveProgress();
  renderArtwork();

  if (getCompletion() === 1) {
    showToast("Mystery solved! You revealed the artwork!");
  }
}

function colorPixel(x, y) {
  const gridSize = currentArtwork.difficulty === "easy" ? 12 : 20;
  const cellSize = 640 / gridSize;
  const col = Math.floor(x / cellSize);
  const row = Math.floor(y / cellSize);
  const index = row * gridSize + col;

  const cell = pixelCells[index];
  if (!cell) return;

  if (currentTool === "eraser") {
    if (cell.color === null) return;
    saveHistory();
    cell.color = null;
  } else {
    if (currentTool === "fill" && cell.colorIndex !== selectedColor) {
      showToast("Try the matching color for this pixel.");
      return;
    }

    saveHistory();
    cell.color = COLORS[selectedColor].hex;
  }

  saveArtworkState();
  renderArtwork();
}

function handleCanvasClick(event) {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width * 640;
  const y = (event.clientY - rect.top) / rect.height * 640;

  applyColorAt(x, y);
}

/* Controls */

function updateZoom() {
  $("#zoomLabel").textContent = `${Math.round(zoom * 100)}%`;
  canvas.style.transform = `scale(${zoom})`;
}

function nextColor() {
  const index = currentArtwork.colors.indexOf(selectedColor);
  const next = currentArtwork.colors[(index + 1) % currentArtwork.colors.length];
  selectedColor = next;
  renderPalette();
}

function giveHint() {
  if (currentMode === "mystery") {
    const saved = getSavedState().regions || [];
    const size = currentArtwork.difficulty === "easy" ? 4 : 6;
    const index = saved.findIndex(color => color === null || color === undefined);

    if (index === -1) {
      showToast("You have revealed the whole picture!");
      return;
    }

    selectedColor = currentArtwork.colors[index % currentArtwork.colors.length];
    renderPalette();
    showToast(`Hint: choose ${COLORS[selectedColor].name}.`);
    return;
  }

  if (currentMode === "pixel") {
    const cell = pixelCells.find(item => item.color === null);
    if (!cell) {
      showToast("All pixels are colored!");
      return;
    }

    selectedColor = cell.colorIndex;
    renderPalette();
    showToast(`Hint: choose ${COLORS[selectedColor].name}.`);
    return;
  }

  const saved = getSavedState().regions || [];
  const index = regions.findIndex((region, i) =>
    (saved[i] ?? region.color) === null
  );

  if (index === -1) {
    showToast("All sections are colored!");
    return;
  }

  selectedColor = regions[index].colorIndex;
  renderPalette();
  showToast(`Hint: choose ${COLORS[selectedColor].name}.`);
}

function resetArtwork() {
  if (!currentArtwork) return;

  if (!confirm("Reset this artwork and start again?")) return;

  saveHistory();

  progressData[getProgressKey()] = {
    regions: [],
    cells: []
  };

  regions.forEach(region => region.color = null);
  pixelCells.forEach(cell => cell.color = null);

  saveProgress();
  renderArtwork();
  showToast("Artwork reset.");
}

function exportArtwork() {
  if (!currentArtwork) return;

  const link = document.createElement("a");
  link.download = `${currentArtwork.id}-${currentMode}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();

  showToast("Your artwork has been downloaded!");
}

function backToGallery() {
  $("#studioSection").classList.add("hidden");
  $("#gallerySection").classList.remove("hidden");
  $(".mode-section").classList.remove("hidden");
  $(".hero").classList.remove("hidden");

  renderGallery();
  window.scrollTo({ top: $("#gallerySection").offsetTop - 20, behavior: "smooth" });
}

/* Event listeners */

$$(".mode-card").forEach(button => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

$("#searchInput").addEventListener("input", renderGallery);
$("#difficultyFilter").addEventListener("change", renderGallery);

$("#categoryFilters").addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;

  activeCategory = button.dataset.category;

  $$(".filter-chip").forEach(chip => {
    chip.classList.toggle("active", chip === button);
  });

  renderGallery();
});

$("#favoritesFilter").addEventListener("click", () => {
  favoritesOnly = !favoritesOnly;
  $("#favoritesFilter").classList.toggle("active", favoritesOnly);
  renderGallery();
});

$("#clearFiltersBtn").addEventListener("click", () => {
  $("#searchInput").value = "";
  $("#difficultyFilter").value = "all";
  activeCategory = "all";
  favoritesOnly = false;

  $("#favoritesFilter").classList.remove("active");

  $$(".filter-chip").forEach(button => {
    button.classList.toggle("active", button.dataset.category === "all");
  });

  renderGallery();
});

$("#backBtn").addEventListener("click", backToGallery);
$("#backToGalleryBtn").addEventListener("click", backToGallery);

canvas.addEventListener("click", handleCanvasClick);

$$(".tool-button").forEach(button => {
  button.addEventListener("click", () => {
    currentTool = button.dataset.tool;

    $$(".tool-button").forEach(item => {
      item.classList.toggle("active", item === button);
    });
  });
});

$("#undoBtn").addEventListener("click", undo);
$("#redoBtn").addEventListener("click", redo);
$("#hintBtn").addEventListener("click", giveHint);
$("#nextColorBtn").addEventListener("click", nextColor);
$("#resetBtn").addEventListener("click", resetArtwork);
$("#exportBtn").addEventListener("click", exportArtwork);

$("#zoomInBtn").addEventListener("click", () => {
  zoom = Math.min(zoom + 0.1, 1.5);
  updateZoom();
});

$("#zoomOutBtn").addEventListener("click", () => {
  zoom = Math.max(zoom - 0.1, 0.6);
  updateZoom();
});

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

/* Start */

setMode("classic");
renderGallery();
