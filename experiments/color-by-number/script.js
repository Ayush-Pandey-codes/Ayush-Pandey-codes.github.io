
"use strict";

/* =========================================================
   COLOR STUDIO — COMPLETE SCRIPT
   Modes: Classic, Mystery, Pixel Art
   Features: Gallery, favorites, filters, coloring,
   hints, undo/redo, saved progress, zoom and PNG export.
========================================================= */

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const canvas = $("#artworkCanvas");

if (!canvas) {
  throw new Error("Color Studio: #artworkCanvas was not found in index.html.");
}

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

/* =========================================================
   STATE
========================================================= */

let currentMode = "classic";
let currentArtwork = null;
let currentTool = "fill";
let selectedColor = 0;

let showNumbers = true;
let showGrid = false;
let zoom = 1;

let favorites = loadJSON(STORAGE.favorites, []);
let progressData = loadJSON(STORAGE.progress, {});

let regions = [];
let pixelCells = [];

let history = [];
let redoStack = [];

let activeCategory = "all";
let favoritesOnly = false;
let toastTimer = null;

/* =========================================================
   HELPERS
========================================================= */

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

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2300);
}

function getProgressKey() {
  return currentArtwork
    ? `${currentMode}-${currentArtwork.id}`
    : "";
}

function getSavedState() {
  return progressData[getProgressKey()] || {};
}

function getArtworkState() {
  return {
    regions: regions.map(region => region.color),
    cells: pixelCells.map(cell => cell.color)
  };
}

function saveArtworkState() {
  if (!currentArtwork) return;

  const previous = getSavedState();

  if (currentMode === "classic") {
    progressData[getProgressKey()] = {
      regions: regions.map(region => region.color),
      cells: previous.cells || []
    };
  }

  if (currentMode === "mystery") {
    progressData[getProgressKey()] = {
      regions: regions.map(region => region.color),
      cells: []
    };
  }

  if (currentMode === "pixel") {
    progressData[getProgressKey()] = {
      regions: [],
      cells: pixelCells.map(cell => cell.color)
    };
  }

  saveProgress();
}

function safeText(selector, value) {
  const element = $(selector);
  if (element) element.textContent = value;
}

function safeClass(selector, className, enabled) {
  const element = $(selector);
  if (element) element.classList.toggle(className, enabled);
}

/* =========================================================
   FAVORITES
========================================================= */

function toggleFavorite(id) {
  if (favorites.includes(id)) {
    favorites = favorites.filter(item => item !== id);
    showToast("Removed from favorites.");
  } else {
    favorites.push(id);
    showToast("Added to favorites.");
  }

  saveFavorites();
  renderGallery();
}

/* =========================================================
   MODES
========================================================= */

function setMode(mode) {
  if (!["classic", "mystery", "pixel"].includes(mode)) return;

  currentMode = mode;

  $$(".mode-card").forEach(button => {
    button.classList.toggle(
      "selected",
      button.dataset.mode === mode
    );
  });

  const descriptions = {
    classic: "Fill beautiful outlined illustrations using your color palette.",
    mystery: "Reveal a hidden, full-color illustration one section at a time.",
    pixel: "Create colorful pixel artwork by filling individual squares."
  };

  safeText("#modeDescription", descriptions[mode]);

  renderGallery();
}

/* =========================================================
   GALLERY
========================================================= */

function renderGallery() {
  const gallery = $("#gallery");
  if (!gallery) return;

  const search = ($("#searchInput")?.value || "")
    .trim()
    .toLowerCase();

  const difficulty = $("#difficultyFilter")?.value || "all";

  const filtered = ARTWORKS.filter(art => {
    const matchesSearch = art.title.toLowerCase().includes(search);
    const matchesCategory =
      activeCategory === "all" ||
      art.category === activeCategory;
    const matchesDifficulty =
      difficulty === "all" ||
      art.difficulty === difficulty;
    const matchesFavorite =
      !favoritesOnly ||
      favorites.includes(art.id);

    return (
      matchesSearch &&
      matchesCategory &&
      matchesDifficulty &&
      matchesFavorite
    );
  });

  safeText("#visibleCount", filtered.length);

  gallery.innerHTML = "";

  safeClass("#emptyState", "hidden", filtered.length > 0);

  filtered.forEach(art => {
    const card = document.createElement("article");
    card.className = "artwork-card";

    const favoriteButton = document.createElement("button");
    favoriteButton.className = "artwork-favorite";
    favoriteButton.type = "button";
    favoriteButton.textContent =
      favorites.includes(art.id) ? "♥" : "♡";

    favoriteButton.classList.toggle(
      "is-favorite",
      favorites.includes(art.id)
    );

    favoriteButton.setAttribute(
      "aria-label",
      "Toggle favorite"
    );

    const thumbnailContainer = document.createElement("div");
    thumbnailContainer.className = "artwork-thumb";

    const info = document.createElement("div");
    info.className = "artwork-info";

    const title = document.createElement("strong");
    title.textContent = art.title;

    const meta = document.createElement("div");
    meta.className = "artwork-meta";

    const badge = document.createElement("span");
    badge.className = `difficulty-badge ${art.difficulty}`;
    badge.textContent = capitalize(art.difficulty);

    const colorCount = document.createElement("span");
    colorCount.textContent = `${art.colors.length} colors`;

    meta.append(badge, colorCount);
    info.append(title, meta);

    const thumbnail = document.createElement("canvas");
    thumbnail.width = 240;
    thumbnail.height = 240;

    thumbnailContainer.appendChild(thumbnail);
    card.append(
      favoriteButton,
      thumbnailContainer,
      info
    );

    drawArtworkThumbnail(thumbnail, art);

    favoriteButton.addEventListener("click", event => {
      event.stopPropagation();
      toggleFavorite(art.id);
    });

    card.addEventListener("click", () => {
      openArtwork(art);
    });

    gallery.appendChild(card);
  });

  renderContinueSection();
}

function renderContinueSection() {
  const list = $("#continueList");
  const section = $("#continueSection");

  if (!list || !section) return;

  const recent = ARTWORKS.filter(art => {
    const state = progressData[`${currentMode}-${art.id}`];

    return state && (
      (state.regions || []).some(color => color !== null) ||
      (state.cells || []).some(color => color !== null)
    );
  }).slice(0, 4);

  section.classList.toggle("hidden", recent.length === 0);
  list.innerHTML = "";

  recent.forEach(art => {
    const button = document.createElement("button");
    button.className = "artwork-card";
    button.type = "button";

    const info = document.createElement("div");
    info.className = "artwork-info";

    const title = document.createElement("strong");
    title.textContent = art.title;

    const subtitle = document.createElement("div");
    subtitle.className = "artwork-meta";
    subtitle.textContent = "Continue coloring →";

    info.append(title, subtitle);
    button.appendChild(info);

    button.addEventListener("click", () => openArtwork(art));

    list.appendChild(button);
  });
}

/* =========================================================
   ARTWORK DRAWING HELPERS
========================================================= */

function drawArtworkThumbnail(target, art) {
  const c = target.getContext("2d");

  c.clearRect(0, 0, target.width, target.height);
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, target.width, target.height);

  c.save();
  c.scale(target.width / 640, target.height / 640);

  drawIllustration(c, art.type, art.colors, false);

  c.restore();
}

function drawIllustration(c, type, colorIndexes, filled) {
  c.lineWidth = 5;
  c.lineJoin = "round";
  c.lineCap = "round";
  c.strokeStyle = "#383440";

  const palette = colorIndexes.map(index => COLORS[index].hex);

  const fill = index => {
    return filled
      ? palette[index % palette.length]
      : "#ffffff";
  };

  switch (type) {
    case "cat":
      drawCat(c, fill);
      break;
    case "flower":
      drawFlower(c, fill);
      break;
    case "butterfly":
      drawButterfly(c, fill);
      break;
    case "hearts":
      drawHearts(c, fill);
      break;
    case "mandala":
      drawMandala(c, fill);
      break;
    case "fox":
      drawFox(c, fill);
      break;
    case "garden":
      drawGarden(c, fill);
      break;
    case "castle":
      drawCastle(c, fill);
      break;
  }
}

function shape(c, path, color) {
  c.beginPath();
  path(c);
  c.fillStyle = color;
  c.fill();
  c.stroke();
}

function circle(c, x, y, radius, color) {
  shape(c, p => {
    p.arc(x, y, radius, 0, Math.PI * 2);
  }, color);
}

/* =========================================================
   CAT
========================================================= */

function drawCat(c, fill) {
  shape(c, p => {
    p.moveTo(190, 250);
    p.lineTo(185, 115);
    p.lineTo(290, 190);
    p.quadraticCurveTo(320, 175, 350, 190);
    p.lineTo(455, 115);
    p.lineTo(450, 250);
    p.quadraticCurveTo(500, 450, 320, 485);
    p.quadraticCurveTo(140, 450, 190, 250);
  }, fill(0));

  shape(c, p => {
    p.moveTo(218, 180);
    p.lineTo(205, 135);
    p.lineTo(270, 192);
  }, fill(1));

  shape(c, p => {
    p.moveTo(370, 192);
    p.lineTo(435, 135);
    p.lineTo(420, 180);
  }, fill(1));

  circle(c, 260, 310, 12, "#383440");
  circle(c, 380, 310, 12, "#383440");

  shape(c, p => {
    p.moveTo(300, 350);
    p.lineTo(340, 350);
    p.lineTo(320, 370);
  }, fill(2));

  c.beginPath();
  c.moveTo(320, 370);
  c.quadraticCurveTo(290, 395, 270, 375);
  c.moveTo(320, 370);
  c.quadraticCurveTo(350, 395, 370, 375);
  c.stroke();
}

/* =========================================================
   FLOWER
========================================================= */

function drawFlower(c, fill) {
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const x = 320 + Math.cos(angle) * 90;
    const y = 270 + Math.sin(angle) * 90;

    circle(c, x, y, 52, fill(i));
  }

  circle(c, 320, 270, 49, fill(2));

  shape(c, p => {
    p.moveTo(310, 315);
    p.lineTo(330, 315);
    p.lineTo(350, 550);
    p.lineTo(290, 550);
  }, fill(3));

  shape(c, p => {
    p.moveTo(300, 430);
    p.quadraticCurveTo(180, 370, 210, 470);
    p.quadraticCurveTo(250, 500, 300, 430);
  }, fill(4));

  shape(c, p => {
    p.moveTo(335, 475);
    p.quadraticCurveTo(460, 390, 430, 490);
    p.quadraticCurveTo(390, 525, 335, 475);
  }, fill(5));
}

/* =========================================================
   BUTTERFLY
========================================================= */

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
    p.moveTo(310, 270);
    p.quadraticCurveTo(320, 235, 330, 270);
    p.lineTo(340, 445);
    p.quadraticCurveTo(320, 475, 300, 445);
  }, fill(2));

  c.beginPath();
  c.moveTo(315, 275);
  c.quadraticCurveTo(255, 170, 220, 180);
  c.moveTo(325, 275);
  c.quadraticCurveTo(385, 170, 420, 180);
  c.stroke();

  circle(c, 210, 280, 28, fill(3));
  circle(c, 430, 280, 28, fill(4));
}

/* =========================================================
   HEARTS
========================================================= */

function drawHearts(c, fill) {
  for (let i = 0; i < 7; i++) {
    const x = 170 + (i % 3) * 150;
    const y = 170 + Math.floor(i / 3) * 145;
    const size = i % 2 === 0 ? 55 : 39;

    shape(c, p => {
      p.moveTo(x, y + size);
      p.bezierCurveTo(
        x - size * 2, y,
        x - size, y - size,
        x, y - 10
      );
      p.bezierCurveTo(
        x + size, y - size,
        x + size * 2, y,
        x, y + size
      );
    }, fill(i));
  }
}

/* =========================================================
   MANDALA
========================================================= */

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

/* =========================================================
   FOX
========================================================= */

function drawFox(c, fill) {
  shape(c, p => {
    p.moveTo(145, 210);
    p.lineTo(180, 65);
    p.lineTo(290, 150);
    p.quadraticCurveTo(320, 130, 350, 150);
    p.lineTo(460, 65);
    p.lineTo(495, 210);
    p.quadraticCurveTo(500, 470, 320, 525);
    p.quadraticCurveTo(140, 470, 145, 210);
  }, fill(0));

  shape(c, p => {
    p.moveTo(185, 250);
    p.quadraticCurveTo(320, 420, 455, 250);
    p.quadraticCurveTo(420, 500, 320, 500);
    p.quadraticCurveTo(220, 500, 185, 250);
  }, fill(1));

  circle(c, 250, 290, 13, "#383440");
  circle(c, 390, 290, 13, "#383440");

  shape(c, p => {
    p.moveTo(300, 365);
    p.lineTo(340, 365);
    p.lineTo(320, 390);
  }, fill(2));
}

/* =========================================================
   GARDEN
========================================================= */

function drawGarden(c, fill) {
  shape(c, p => {
    p.moveTo(0, 500);
    p.quadraticCurveTo(320, 400, 640, 500);
    p.lineTo(640, 640);
    p.lineTo(0, 640);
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
    circle(
      c,
      120 + i * 140,
      130 + (i % 2) * 30,
      30,
      fill(3 + i)
    );
  }
}

/* =========================================================
   CASTLE
========================================================= */

function drawCastle(c, fill) {
  shape(c, p => {
    p.moveTo(110, 520);
    p.lineTo(110, 245);
    p.lineTo(180, 180);
    p.lineTo(250, 245);
    p.lineTo(250, 520);
  }, fill(0));

  shape(c, p => {
    p.moveTo(390, 520);
    p.lineTo(390, 245);
    p.lineTo(460, 180);
    p.lineTo(530, 245);
    p.lineTo(530, 520);
  }, fill(1));

  shape(c, p => {
    p.moveTo(210, 520);
    p.lineTo(210, 190);
    p.lineTo(320, 70);
    p.lineTo(430, 190);
    p.lineTo(430, 520);
  }, fill(2));

  shape(c, p => {
    p.moveTo(285, 520);
    p.lineTo(285, 400);
    p.quadraticCurveTo(320, 340, 355, 400);
    p.lineTo(355, 520);
  }, fill(3));

  for (const x of [150, 320, 490]) {
    shape(c, p => {
      p.moveTo(x - 15, 290);
      p.lineTo(x - 15, 250);
      p.lineTo(x + 15, 250);
      p.lineTo(x + 15, 290);
    }, fill(4));
  }
}

/* =========================================================
   CLASSIC MODE
========================================================= */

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

function renderClassic() {
  ctx.clearRect(0, 0, 640, 640);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 640, 640);

  drawIllustration(
    ctx,
    currentArtwork.type,
    currentArtwork.colors,
    false
  );

  regions.forEach(region => {
    ctx.beginPath();
    ctx.arc(
      region.x,
      region.y,
      region.radius,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = region.color || "#ffffff";
    ctx.fill();

    ctx.strokeStyle = "#383440";
    ctx.lineWidth = 3;
    ctx.stroke();

    if (showNumbers && !region.color) {
      ctx.fillStyle = "#777777";
      ctx.font = "bold 17px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.fillText(
        String(currentArtwork.colors.indexOf(region.colorIndex) + 1),
        region.x,
        region.y
      );
    }
  });
}

/* =========================================================
   PIXEL ART PATTERN GENERATOR
========================================================= */

function createPixelPattern(type, size) {
  const grid = Array.from(
    { length: size },
    () => Array(size).fill(null)
  );

  const middle = Math.floor(size / 2);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - middle;
      const dy = y - middle;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (type === "cat") {
        if (y >= 3 && y <= size - 3 && Math.abs(dx) < 5) {
          grid[y][x] =
            y < 5 && Math.abs(dx) > 2 ? 10 : 0;
        }

        if (
          y >= 7 &&
          y <= 9 &&
          (x === middle - 2 || x === middle + 2)
        ) {
          grid[y][x] = 11;
        }

        if (y === 10 && Math.abs(dx) <= 1) {
          grid[y][x] = 3;
        }
      }

      if (type === "flower") {
        if (distance < 3.2) {
          grid[y][x] = 3;
        }

        if (distance >= 3.2 && distance < 6.2) {
          const angle = Math.atan2(dy, dx);
          const petal = Math.round(
            (angle + Math.PI) / (Math.PI / 4)
          );

          if (Math.cos(angle * 4) > 0.15) {
            grid[y][x] = petal % 2 === 0 ? 0 : 2;
          }
        }

        if (x === middle && y > middle + 3) {
          grid[y][x] = 4;
        }

        if (
          y === middle + 6 &&
          x >= middle - 3 &&
          x <= middle
        ) {
          grid[y][x] = 5;
        }
      }

      if (type === "butterfly") {
        const wing =
          Math.abs(dx) >= 2 &&
          Math.abs(dx) <= 8 &&
          Math.abs(dy) <= 5 &&
          y >= 3 &&
          y <= size - 4;

        if (wing) {
          grid[y][x] = dx < 0 ? 0 : 6;
        }

        if (
          Math.abs(dx) <= 1 &&
          y >= 4 &&
          y <= size - 4
        ) {
          grid[y][x] = 3;
        }

        if (wing && (Math.abs(dx) + Math.abs(dy)) % 4 === 0) {
          grid[y][x] = 8;
        }
      }

      if (type === "hearts") {
        const px = dx / (size * 0.3);
        const py = -dy / (size * 0.3);

        const heart =
          Math.pow(px * px + py * py - 1, 3) -
          px * px * py * py * py;

        if (heart <= 0) {
          grid[y][x] = (x + y) % 2 === 0 ? 0 : 8;
        }
      }

      if (type === "mandala") {
        const angle = Math.atan2(dy, dx);
        const petals = Math.cos(angle * 8);

        if (distance < 2) {
          grid[y][x] = 3;
        } else if (distance < 4 && petals > 0) {
          grid[y][x] = 0;
        } else if (distance < 6 && petals < 0) {
          grid[y][x] = 8;
        } else if (distance < 8) {
          grid[y][x] = 4;
        }
      }

      if (type === "fox") {
        if (distance < 7 && y < size - 3) {
          grid[y][x] = 2;
        }

        if (distance < 4 && y > middle) {
          grid[y][x] = 3;
        }

        if (y === middle && Math.abs(dx) === 2) {
          grid[y][x] = 11;
        }

        if (
          y < 4 &&
          Math.abs(dx) > 3 &&
          Math.abs(dx) < 7
        ) {
          grid[y][x] = 10;
        }
      }

      if (type === "garden") {
        if (y > size - 5) {
          grid[y][x] = 4;
        }

        if (distance < 3 && y < middle) {
          grid[y][x] = 3;
        }

        if (y < middle && (x === 3 || x === size - 4)) {
          grid[y][x] = 0;
        }

        if (y > 3 && y < middle && x === middle) {
          grid[y][x] = 5;
        }
      }

      if (type === "castle") {
        if (y > middle && x > 3 && x < size - 4) {
          grid[y][x] = 2;
        }

        if (
          y > 5 &&
          y < middle &&
          (x < 6 || x > size - 7)
        ) {
          grid[y][x] = 0;
        }

        if (y > middle + 2 && Math.abs(dx) < 2) {
          grid[y][x] = 11;
        }

        if (y < 5 && Math.abs(dx) < 3) {
          grid[y][x] = 8;
        }

        if (y === 5 && Math.abs(dx) < 5) {
          grid[y][x] = 3;
        }
      }
    }
  }

  return grid;
}

function createPixelCells() {
  const size = currentArtwork.difficulty === "easy" ? 12 : 20;
  const pattern = createPixelPattern(currentArtwork.type, size);
  const saved = getSavedState().cells || [];

  const cells = [];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = y * size + x;

      cells.push({
        x,
        y,
        index,
        colorIndex: pattern[y][x],
        color: saved[index] ?? null
      });
    }
  }

  return cells;
}

function renderPixel() {
  const size = currentArtwork.difficulty === "easy" ? 12 : 20;
  const cellSize = 640 / size;

  ctx.clearRect(0, 0, 640, 640);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 640, 640);

  pixelCells.forEach(cell => {
    const x = cell.x * cellSize;
    const y = cell.y * cellSize;

    if (cell.colorIndex === null) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x, y, cellSize, cellSize);
    } else {
      ctx.fillStyle = cell.color || "#f5f3f8";
      ctx.fillRect(x, y, cellSize, cellSize);

      if (showNumbers && !cell.color) {
        const number =
          currentArtwork.colors.indexOf(cell.colorIndex) + 1;

        ctx.fillStyle = "#77717f";
        ctx.font = `${Math.max(9, cellSize * 0.25)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillText(
          String(number),
          x + cellSize / 2,
          y + cellSize / 2
        );
      }
    }

    if (showGrid) {
      ctx.strokeStyle = "#d8d5df";
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, cellSize, cellSize);
    }
  });
}

/* =========================================================
   MYSTERY MODE
========================================================= */

function getMysterySize() {
  return currentArtwork.difficulty === "easy" ? 4 : 6;
}

function drawMysteryArtwork() {
  const size = getMysterySize();
  const cellSize = 640 / size;

  const hidden = document.createElement("canvas");
  hidden.width = 640;
  hidden.height = 640;

  const hiddenCtx = hidden.getContext("2d");

  hiddenCtx.fillStyle = "#ffffff";
  hiddenCtx.fillRect(0, 0, 640, 640);

  drawIllustration(
    hiddenCtx,
    currentArtwork.type,
    currentArtwork.colors,
    true
  );

  ctx.clearRect(0, 0, 640, 640);
  ctx.drawImage(hidden, 0, 0);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = y * size + x;
      const revealed = regions[index]?.color;

      if (revealed) continue;

      const px = x * cellSize;
      const py = y * cellSize;

      ctx.fillStyle = "#29253b";
      ctx.fillRect(px, py, cellSize, cellSize);

      ctx.strokeStyle = "#70658e";
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, cellSize, cellSize);

      if (showNumbers) {
        const colorIndex =
          currentArtwork.colors[
            index % currentArtwork.colors.length
          ];

        const number =
          currentArtwork.colors.indexOf(colorIndex) + 1;

        ctx.fillStyle = "#e7dfff";
        ctx.font = "bold 28px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillText(
          String(number),
          px + cellSize / 2,
          py + cellSize / 2
        );
      }
    }
  }
}

function createMysteryRegions() {
  const size = getMysterySize();
  const saved = getSavedState().regions || [];

  regions = [];

  for (let i = 0; i < size * size; i++) {
    regions.push({
      id: i,
      color: saved[i] ?? null,
      colorIndex:
        currentArtwork.colors[
          i % currentArtwork.colors.length
        ]
    });
  }
}

/* =========================================================
   RENDERING
========================================================= */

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

function getCompletion() {
  if (!currentArtwork) return 0;

  let total = 0;
  let completed = 0;

  if (currentMode === "classic") {
    total = regions.length;
    completed = regions.filter(region => region.color !== null).length;
  }

  if (currentMode === "mystery") {
    total = regions.length;
    completed = regions.filter(region => region.color !== null).length;
  }

  if (currentMode === "pixel") {
    const active = pixelCells.filter(
      cell => cell.colorIndex !== null
    );

    total = active.length;
    completed = active.filter(
      cell => cell.color !== null
    ).length;
  }

  return total ? completed / total : 0;
}

function updateProgress() {
  const percent = Math.round(getCompletion() * 100);

  safeText("#progressText", `${percent}%`);
  safeText("#detailCompleted", `${percent}%`);

  const progressFill = $("#progressFill");
  if (progressFill) {
    progressFill.style.width = `${percent}%`;
  }

  if (percent === 100) {
    safeText(
      "#stageMessage",
      "Artwork completed! Beautiful work!"
    );
  } else {
    safeText(
      "#stageMessage",
      currentMode === "mystery"
        ? "Reveal the hidden artwork"
        : "Ready to color"
    );
  }
}

/* =========================================================
   PALETTE
========================================================= */

function renderPalette() {
  if (!currentArtwork) return;

  const palette = $("#palette");
  if (!palette) return;

  palette.innerHTML = "";

  safeText(
    "#paletteTotal",
    `${currentArtwork.colors.length} colors`
  );

  currentArtwork.colors.forEach((colorIndex, position) => {
    const color = COLORS[colorIndex];

    const button = document.createElement("button");
    button.type = "button";
    button.className = "palette-color";
    button.style.background = color.hex;
    button.title = `${position + 1}. ${color.name}`;
    button.setAttribute("aria-label", color.name);

    button.classList.toggle(
      "selected",
      selectedColor === colorIndex
    );

    button.addEventListener("click", () => {
      selectedColor = colorIndex;
      renderPalette();
    });

    palette.appendChild(button);
  });

  updateSelectedColor();
}

function updateSelectedColor() {
  const color = COLORS[selectedColor];

  const dot = $(".selected-dot");
  if (dot) dot.style.background = color.hex;

  safeText("#selectedColorName", color.name);

  const position =
    currentArtwork.colors.indexOf(selectedColor) + 1;

  safeText(
    "#selectedColorHint",
    `Color ${position}`
  );
}

/* =========================================================
   PREVIEW AND SAVED LIST
========================================================= */

function renderDetailPreview() {
  const preview = $("#detailPreview");
  if (!preview || !currentArtwork) return;

  preview.innerHTML = "";

  const mini = document.createElement("canvas");
  mini.width = 240;
  mini.height = 240;

  preview.appendChild(mini);
  drawArtworkThumbnail(mini, currentArtwork);
}

function renderSavedList() {
  const list = $("#savedList");
  if (!list) return;

  const entries = ARTWORKS.filter(art => {
    const state = progressData[`${currentMode}-${art.id}`];

    if (!state) return false;

    return (
      (state.regions || []).some(color => color !== null) ||
      (state.cells || []).some(color => color !== null)
    );
  }).slice(0, 5);

  list.innerHTML = "";

  if (!entries.length) {
    list.innerHTML =
      '<p class="saved-empty">Your saved artwork will appear here.</p>';
    return;
  }

  entries.forEach(art => {
    const item = document.createElement("div");
    item.className = "saved-item";

    const title = document.createElement("strong");
    title.textContent = art.title;

    const status = document.createElement("span");
    status.textContent = "Saved";

    item.append(title, status);
    list.appendChild(item);
  });
}

/* =========================================================
   OPEN ARTWORK
========================================================= */

function openArtwork(art) {
  currentArtwork = art;

  selectedColor = art.colors[0];
  currentTool = "fill";
  zoom = 1;

  history = [];
  redoStack = [];

  regions = [];
  pixelCells = [];

  if (currentMode === "classic") {
    regions = createRegions(art);

    const saved = getSavedState().regions || [];

    regions.forEach((region, index) => {
      region.color = saved[index] ?? null;
    });
  }

  if (currentMode === "mystery") {
    createMysteryRegions();
  }

  if (currentMode === "pixel") {
    pixelCells = createPixelCells();
  }

  safeClass("#gallerySection", "hidden", true);
  safeClass("#modesSection", "hidden", true);
  safeClass("#studioSection", "hidden", false);

  $$(".mode-section").forEach(section => {
    section.classList.add("hidden");
  });

  $$(".hero").forEach(section => {
    section.classList.add("hidden");
  });

  safeText("#artworkTitle", art.title);
  safeText("#detailTitle", art.title);

  const modeLabels = {
    classic: "CLASSIC COLORING",
    mystery: "MYSTERY REVEAL",
    pixel: "PIXEL ART"
  };

  safeText("#studioModeLabel", modeLabels[currentMode]);
  safeText("#detailDifficulty", capitalize(art.difficulty));
  safeText("#detailColors", art.colors.length);

  const badge = $("#detailDifficulty");
  if (badge) {
    badge.className = `difficulty-badge ${art.difficulty}`;
  }

  if (currentMode === "mystery") {
    safeText(
      "#paletteHelp",
      "Choose the numbered color to uncover matching hidden sections."
    );
    safeText("#nextColorBtn", "Reveal next section →");
  } else if (currentMode === "pixel") {
    safeText(
      "#paletteHelp",
      "Choose a color and fill the matching pixel squares."
    );
    safeText("#nextColorBtn", "Next color →");
  } else {
    safeText(
      "#paletteHelp",
      "Choose a color, then tap a matching section."
    );
    safeText("#nextColorBtn", "Next color →");
  }

  $$(".tool-button").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.tool === "fill"
    );
  });

  renderPalette();
  renderDetailPreview();
  renderSavedList();
  updateZoom();
  renderArtwork();

  showToast(`${art.title} is ready!`);

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

/* =========================================================
   UNDO AND REDO
========================================================= */

function snapshot() {
  return {
    regions: regions.map(region => region.color),
    cells: pixelCells.map(cell => cell.color)
  };
}

function saveHistory() {
  history.push(snapshot());

  if (history.length > 50) {
    history.shift();
  }

  redoStack = [];
}

function restoreSnapshot(state) {
  if (!state) return;

  regions.forEach((region, index) => {
    region.color = state.regions[index] ?? null;
  });

  pixelCells.forEach((cell, index) => {
    cell.color = state.cells[index] ?? null;
  });

  saveArtworkState();
  renderArtwork();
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

/* =========================================================
   CANVAS POSITION
========================================================= */

function canvasPosition(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: (event.clientX - rect.left) / rect.width * 640,
    y: (event.clientY - rect.top) / rect.height * 640
  };
}

/* =========================================================
   CLASSIC COLORING
========================================================= */

function colorClassicRegion(x, y) {
  let nearest = null;
  let nearestDistance = Infinity;

  regions.forEach((region, index) => {
    const dx = x - region.x;
    const dy = y - region.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (
      distance < region.radius &&
      distance < nearestDistance
    ) {
      nearest = index;
      nearestDistance = distance;
    }
  });

  if (nearest === null) return;

  const region = regions[nearest];

  if (currentTool === "eraser") {
    if (!region.color) return;

    saveHistory();
    region.color = null;
  } else {
    if (region.colorIndex !== selectedColor) {
      showToast("Try the matching color for this section.");
      return;
    }

    if (region.color === COLORS[selectedColor].hex) {
      return;
    }

    saveHistory();
    region.color = COLORS[selectedColor].hex;
  }

  renderArtwork();
}

/* =========================================================
   MYSTERY COLORING
========================================================= */

function colorMysteryTile(x, y) {
  const size = getMysterySize();
  const cellSize = 640 / size;

  const col = Math.floor(x / cellSize);
  const row = Math.floor(y / cellSize);

  if (
    col < 0 || col >= size ||
    row < 0 || row >= size
  ) {
    return;
  }

  const index = row * size + col;
  const region = regions[index];

  if (!region) return;

  if (region.color) {
    showToast("This part is already revealed.");
    return;
  }

  if (currentTool === "eraser") {
    showToast("Mystery sections cannot be erased.");
    return;
  }

  if (selectedColor !== region.colorIndex) {
    showToast("Not quite! Try the number shown in this tile.");
    return;
  }

  saveHistory();

  region.color = COLORS[selectedColor].hex;

  renderArtwork();

  if (getCompletion() === 1) {
    showToast("Mystery solved! You revealed the artwork!");
  }
}

/* =========================================================
   PIXEL COLORING
========================================================= */

function colorPixel(x, y) {
  const size = currentArtwork.difficulty === "easy" ? 12 : 20;
  const cellSize = 640 / size;

  const col = Math.floor(x / cellSize);
  const row = Math.floor(y / cellSize);

  if (
    col < 0 || col >= size ||
    row < 0 || row >= size
  ) {
    return;
  }

  const index = row * size + col;
  const cell = pixelCells[index];

  if (!cell || cell.colorIndex === null) return;

  if (currentTool === "eraser") {
    if (!cell.color) return;

    saveHistory();
    cell.color = null;
  } else {
    if (cell.colorIndex !== selectedColor) {
      showToast("Try the matching color for this pixel.");
      return;
    }

    if (cell.color === COLORS[selectedColor].hex) {
      return;
    }

    saveHistory();
    cell.color = COLORS[selectedColor].hex;
  }

  renderArtwork();
}

/* =========================================================
   CANVAS CLICK
========================================================= */

function handleCanvasClick(event) {
  if (!currentArtwork) return;

  const position = canvasPosition(event);

  if (currentMode === "classic") {
    colorClassicRegion(position.x, position.y);
  } else if (currentMode === "mystery") {
    colorMysteryTile(position.x, position.y);
  } else {
    colorPixel(position.x, position.y);
  }
}

/* =========================================================
   HINTS
========================================================= */

function giveHint() {
  if (!currentArtwork) return;

  if (currentMode === "classic") {
    const region = regions.find(item => !item.color);

    if (!region) {
      showToast("All sections are colored!");
      return;
    }

    selectedColor = region.colorIndex;
  }

  if (currentMode === "mystery") {
    const region = regions.find(item => !item.color);

    if (!region) {
      showToast("You have revealed the whole picture!");
      return;
    }

    selectedColor = region.colorIndex;
  }

  if (currentMode === "pixel") {
    const cell = pixelCells.find(
      item => item.colorIndex !== null && !item.color
    );

    if (!cell) {
      showToast("All pixels are colored!");
      return;
    }

    selectedColor = cell.colorIndex;
  }

  renderPalette();

  showToast(
    `Hint: choose ${COLORS[selectedColor].name}.`
  );
}

/* =========================================================
   NEXT COLOR
========================================================= */

function nextColor() {
  if (!currentArtwork) return;

  const index = currentArtwork.colors.indexOf(selectedColor);

  selectedColor = currentArtwork.colors[
    (index + 1) % currentArtwork.colors.length
  ];

  renderPalette();
}

/* =========================================================
   RESET
========================================================= */

function resetArtwork() {
  if (!currentArtwork) return;

  if (!confirm("Reset this artwork and start again?")) {
    return;
  }

  saveHistory();

  regions.forEach(region => {
    region.color = null;
  });

  pixelCells.forEach(cell => {
    cell.color = null;
  });

  saveArtworkState();
  renderArtwork();

  showToast("Artwork reset.");
}

/* =========================================================
   EXPORT PNG
========================================================= */

function exportArtwork() {
  if (!currentArtwork) return;

  const link = document.createElement("a");

  link.download = `${currentArtwork.id}-${currentMode}.png`;
  link.href = canvas.toDataURL("image/png");

  link.click();

  showToast("Your artwork has been downloaded!");
}

/* =========================================================
   ZOOM
========================================================= */

function updateZoom() {
  canvas.style.transform = `scale(${zoom})`;

  safeText(
    "#zoomLabel",
    `${Math.round(zoom * 100)}%`
  );
}

/* =========================================================
   BACK TO GALLERY
========================================================= */

function backToGallery() {
  safeClass("#studioSection", "hidden", true);
  safeClass("#gallerySection", "hidden", false);
  safeClass("#modesSection", "hidden", false);

  $$(".mode-section").forEach(section => {
    section.classList.remove("hidden");
  });

  $$(".hero").forEach(section => {
    section.classList.remove("hidden");
  });

  renderGallery();

  const gallery = $("#gallerySection");

  if (gallery) {
    window.scrollTo({
      top: gallery.offsetTop - 20,
      behavior: "smooth"
    });
  }
}

/* =========================================================
   EVENT LISTENERS
========================================================= */

function listen(selector, eventName, callback) {
  const element = $(selector);

  if (element) {
    element.addEventListener(eventName, callback);
  }
}

$$(".mode-card").forEach(button => {
  button.addEventListener("click", () => {
    setMode(button.dataset.mode);
  });
});

listen("#searchInput", "input", renderGallery);
listen("#difficultyFilter", "change", renderGallery);

listen("#categoryFilters", "click", event => {
  const button = event.target.closest("[data-category]");

  if (!button) return;

  activeCategory = button.dataset.category;

  $$(".filter-chip").forEach(chip => {
    chip.classList.toggle("active", chip === button);
  });

  renderGallery();
});

listen("#favoritesFilter", "click", () => {
  favoritesOnly = !favoritesOnly;

  safeClass(
    "#favoritesFilter",
    "active",
    favoritesOnly
  );

  renderGallery();
});

listen("#clearFiltersBtn", "click", () => {
  const search = $("#searchInput");
  const difficulty = $("#difficultyFilter");

  if (search) search.value = "";
  if (difficulty) difficulty.value = "all";

  activeCategory = "all";
  favoritesOnly = false;

  safeClass("#favoritesFilter", "active", false);

  $$(".filter-chip").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.category === "all"
    );
  });

  renderGallery();
});

listen("#backBtn", "click", backToGallery);
listen("#backToGalleryBtn", "click", backToGallery);

canvas.addEventListener("click", handleCanvasClick);

$$(".tool-button").forEach(button => {
  button.addEventListener("click", () => {
    currentTool = button.dataset.tool;

    $$(".tool-button").forEach(item => {
      item.classList.toggle("active", item === button);
    });
  });
});

listen("#undoBtn", "click", undo);
listen("#redoBtn", "click", redo);
listen("#hintBtn", "click", giveHint);
listen("#nextColorBtn", "click", nextColor);
listen("#resetBtn", "click", resetArtwork);
listen("#exportBtn", "click", exportArtwork);

listen("#zoomInBtn", "click", () => {
  zoom = Math.min(zoom + 0.1, 1.5);
  updateZoom();
});

listen("#zoomOutBtn", "click", () => {
  zoom = Math.max(zoom - 0.1, 0.6);
  updateZoom();
});

listen("#showNumbers", "click", () => {
  showNumbers = !showNumbers;

  safeClass("#showNumbers", "active", showNumbers);

  renderArtwork();
});

listen("#showGrid", "click", () => {
  showGrid = !showGrid;

  safeClass("#showGrid", "active", showGrid);

  renderArtwork();
});

/* =========================================================
   START
========================================================= */

setMode("classic");
renderGallery();
