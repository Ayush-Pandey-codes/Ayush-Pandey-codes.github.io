
const PUZZLES = {
  easy: [
    {
      id: "easy-heart",
      name: "Sweet Heart",
      difficulty: "easy",
      icon: "💖",
      cols: 10,
      rows: 10,
      palette: [
        { name: "White", hex: "#ffffff" },
        { name: "Red", hex: "#e63950" },
        { name: "Pink", hex: "#ffb3c1" },
        { name: "Dark Red", hex: "#a5233a" }
      ],
      cells: [
        "..11..11..",
        ".11111111.",
        "1122222211",
        "1122222211",
        "1122222211",
        ".11222211.",
        "..112211..",
        "...1111...",
        "....11....",
        ".........."
      ]
    },
    {
      id: "easy-star",
      name: "Little Star",
      difficulty: "easy",
      icon: "⭐",
      cols: 10,
      rows: 10,
      palette: [
        { name: "White", hex: "#ffffff" },
        { name: "Yellow", hex: "#ffd23f" },
        { name: "Orange", hex: "#ff9f1c" },
        { name: "Blue", hex: "#4361ee" }
      ],
      cells: [
        "....22....",
        "....22....",
        "...2222...",
        "2222222222",
        ".22222222.",
        "..222222..",
        "..222222..",
        ".22.22.22.",
        "22..22..22",
        ".........."
      ]
    }
  ],

  advanced: [
    {
      id: "advanced-mandala",
      name: "Neon Mandala",
      difficulty: "advanced",
      icon: "🌀",
      cols: 16,
      rows: 16,
      palette: [
        { name: "White", hex: "#ffffff" },
        { name: "Indigo", hex: "#3a0ca3" },
        { name: "Purple", hex: "#7209b7" },
        { name: "Magenta", hex: "#f72585" },
        { name: "Cyan", hex: "#4cc9f0" },
        { name: "Yellow", hex: "#ffd60a" }
      ],
      cells: [
        "......55......",
        ".....5555.....",
        "....522225....",
        "...52222225...",
        "..5223333225..",
        ".522344443225.",
        "52234444443225",
        "52234444443225",
        "52234444443225",
        "52234444443225",
        ".522344443225.",
        "..5223333225..",
        "...52222225...",
        "....522225....",
        ".....5555.....",
        "......55......"
      ]
    },
    {
      id: "advanced-fox",
      name: "Pixel Fox",
      difficulty: "advanced",
      icon: "🦊",
      cols: 16,
      rows: 16,
      palette: [
        { name: "White", hex: "#ffffff" },
        { name: "Orange", hex: "#f77f00" },
        { name: "Dark Orange", hex: "#d16000" },
        { name: "Cream", hex: "#fff3d6" },
        { name: "Black", hex: "#22223b" },
        { name: "Pink", hex: "#ff8fa3" }
      ],
      cells: [
        "22..........22.",
        "2222........2222",
        "2222222222222222",
        "2222222222222222",
        "2233222222223322",
        "2233322222233322",
        "2233322222233322",
        "2222222222222222",
        "2222444444442222",
        "2222444444442222",
        "2222445555442222",
        "2222444444442222",
        ".22244444444222.",
        "..222444444222..",
        "...2222222222...",
        "....22222222...."
      ]
    }
  ],

  classic: [
    {
      id: "classic-flower",
      name: "Garden Flower",
      difficulty: "classic",
      icon: "🌷",
      cols: 14,
      rows: 14,
      palette: [
        { name: "White", hex: "#ffffff" },
        { name: "Green", hex: "#2d6a4f" },
        { name: "Light Green", hex: "#74c69d" },
        { name: "Pink", hex: "#ff85a1" },
        { name: "Rose", hex: "#e05780" },
        { name: "Yellow", hex: "#ffd60a" }
      ],
      cells: [
        "....4444......",
        "...444444.....",
        "..44444444....",
        "..44455444....",
        ".4445555444...",
        ".4445555444...",
        "..44455444....",
        "..44444444....",
        "...444444.....",
        "....4444......",
        ".....22.......",
        "..2..22..2....",
        "..22222222....",
        ".....22......."
      ]
    },
    {
      id: "classic-house",
      name: "Cozy House",
      difficulty: "classic",
      icon: "🏡",
      cols: 14,
      rows: 14,
      palette: [
        { name: "White", hex: "#ffffff" },
        { name: "Roof Red", hex: "#c1443c" },
        { name: "Wall Cream", hex: "#fff1d0" },
        { name: "Wood Brown", hex: "#8d5b3c" },
        { name: "Window Blue", hex: "#7ec8e3" },
        { name: "Grass Green", hex: "#57a773" }
      ],
      cells: [
        "......22......",
        ".....2222.....",
        "....222222....",
        "...22222222...",
        "..2222222222..",
        ".222222222222.",
        "33333333333333",
        "33334444333333",
        "33334444333333",
        "33334444333333",
        "33334444333333",
        "33334444333333",
        "33333333333333",
        "55555555555555"
      ]
    }
  ]
};

/* Normalize puzzle rows so every row has the declared width. */
Object.values(PUZZLES).flat().forEach(puzzle => {
  puzzle.cells = puzzle.cells.map(row => {
    if (row.length > puzzle.cols) {
      return row.slice(0, puzzle.cols);
    }

    const missing = puzzle.cols - row.length;
    const left = Math.floor(missing / 2);
    const right = missing - left;

    return ".".repeat(left) + row + ".".repeat(right);
  });

  while (puzzle.cells.length < puzzle.rows) {
    puzzle.cells.push(".".repeat(puzzle.cols));
  }

  puzzle.cells = puzzle.cells.slice(0, puzzle.rows);
});

/* Elements */
const canvas = document.getElementById("pixelCanvas");
const gallery = document.getElementById("gallery");
const palette = document.getElementById("palette");
const studio = document.getElementById("studio");
const artworkTitle = document.getElementById("artworkTitle");
const progressFill = document.getElementById("progressFill");
const progressText = document.getElementById("progressText");
const toast = document.getElementById("toast");
const savedList = document.getElementById("savedList");

/* Application state */
let currentMode = "easy";
let currentPuzzle = null;
let userGrid = [];
let selectedColor = 1;
let selectedTool = "brush";
let zoom = 100;
let history = [];
let redoHistory = [];
let showNumbers = true;
let showGrid = true;
let highlightColor = true;
let toastTimer = null;
let completedToastShown = false;

function getAllPuzzles() {
  return [
    ...PUZZLES.easy,
    ...PUZZLES.advanced,
    ...PUZZLES.classic
  ];
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2000);
}

function saveKey(puzzleId) {
  return `colorStudio_${puzzleId}`;
}

function safeStorageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.warn("Storage read failed:", error);
    return null;
  }
}

function safeStorageSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.warn("Storage save failed:", error);
    showToast("Could not save. Browser storage may be full.");
    return false;
  }
}

function loadSavedGrid(puzzle) {
  const saved = safeStorageGet(saveKey(puzzle.id));
  if (!saved) return null;

  try {
    const data = JSON.parse(saved);

    if (
      Array.isArray(data.grid) &&
      data.grid.length === puzzle.rows * puzzle.cols &&
      data.grid.every(value =>
        Number.isInteger(value) &&
        value >= 0 &&
        value < puzzle.palette.length
      )
    ) {
      return data.grid;
    }
  } catch (error) {
    console.warn("Saved progress could not be loaded:", error);
  }

  return null;
}

function saveCurrentArtwork() {
  if (!currentPuzzle) return;

  safeStorageSet(
    saveKey(currentPuzzle.id),
    JSON.stringify({
      grid: userGrid,
      updated: Date.now()
    })
  );
}

function renderGallery(filter = "all") {
  gallery.innerHTML = "";

  const puzzles = getAllPuzzles().filter(puzzle => {
    return filter === "all" || puzzle.difficulty === filter;
  });

  if (puzzles.length === 0) {
    gallery.innerHTML =
      '<p class="empty-note">No artwork found for this filter.</p>';
    return;
  }

  puzzles.forEach(puzzle => {
    const card = document.createElement("article");
    card.className = "art-card";

    const preview = document.createElement("div");
    preview.className = "art-preview";
    preview.style.background = `${puzzle.palette[1].hex}22`;
    preview.textContent = puzzle.icon;

    const title = document.createElement("h3");
    title.textContent = puzzle.name;

    const dimensions = document.createElement("p");
    dimensions.textContent = `${puzzle.cols} × ${puzzle.rows} pixels`;

    const meta = document.createElement("div");
    meta.className = "art-meta";

    const badge = document.createElement("span");
    badge.className = `badge ${puzzle.difficulty}`;
    badge.textContent = puzzle.difficulty;

    const button = document.createElement("button");
    button.className = "open-btn";
    button.textContent = "Open";
    button.addEventListener("click", () => openPuzzle(puzzle));

    meta.append(badge, button);
    card.append(preview, title, dimensions, meta);
    gallery.appendChild(card);
  });
}

function openPuzzle(puzzle) {
  currentPuzzle = puzzle;
  currentMode = puzzle.difficulty;

  const saved = loadSavedGrid(puzzle);
  userGrid = saved
    ? [...saved]
    : new Array(puzzle.rows * puzzle.cols).fill(0);

  history = [];
  redoHistory = [];
  selectedColor = 1;
  selectedTool = "brush";
  zoom = 100;
  completedToastShown = false;

  document.querySelectorAll(".tool-btn[data-tool]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.tool === "brush"
    );
  });

  document.querySelectorAll(".mode-tab").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.mode === currentMode
    );
  });

  artworkTitle.textContent = puzzle.name;
  studio.classList.remove("hidden");
  gallery.closest(".gallery-section").classList.add("hidden");

  renderPalette();
  renderCanvas();
  updateProgress();
  updateZoomLabel();
  renderSavedArtwork();

  window.scrollTo({ top: 0, behavior: "smooth" });
  showToast(`Opened ${puzzle.name}`);
}

function backToGallery() {
  studio.classList.add("hidden");
  gallery.closest(".gallery-section").classList.remove("hidden");
  currentPuzzle = null;

  renderSavedArtwork();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderPalette() {
  palette.innerHTML = "";

  if (!currentPuzzle) return;

  currentPuzzle.palette.forEach((color, index) => {
    if (index === 0) return;

    const button = document.createElement("button");
    button.className = "color-swatch";
    button.dataset.color = index;

    if (index === selectedColor) {
      button.classList.add("active");
    }

    const dot = document.createElement("div");
    dot.className = "color-dot";
    dot.style.background = color.hex;

    const name = document.createElement("div");
    name.className = "color-name";
    name.textContent = color.name;

    const number = document.createElement("div");
    number.className = "color-number";
    number.textContent = `Color ${index}`;

    button.append(dot, name, number);

    button.addEventListener("click", () => {
      selectedColor = index;
      renderPalette();
      renderCanvas();
    });

    palette.appendChild(button);
  });
}

function createCell(index) {
  const cell = document.createElement("div");
  cell.className = "pixel";
  cell.dataset.index = index;

  cell.addEventListener("click", () => applyTool(index));

  return cell;
}

function getTargetColor(index) {
  const row = Math.floor(index / currentPuzzle.cols);
  const col = index % currentPuzzle.cols;
  const character = currentPuzzle.cells[row][col];

  return character === "." ? 0 : Number(character);
}

function renderCanvas() {
  if (!currentPuzzle) return;

  canvas.innerHTML = "";
  canvas.style.gridTemplateColumns =
    `repeat(${currentPuzzle.cols}, 1fr)`;

  const baseSize = 30;
  const cellSize = Math.max(
    12,
    Math.round(baseSize * zoom / 100)
  );

  canvas.style.width = `${currentPuzzle.cols * cellSize}px`;
  canvas.style.height = `${currentPuzzle.rows * cellSize}px`;

  for (let index = 0; index < userGrid.length; index++) {
    const cell = createCell(index);
    const target = getTargetColor(index);
    const userColor = userGrid[index];

    cell.style.width = `${cellSize}px`;
    cell.style.height = `${cellSize}px`;
    cell.style.backgroundColor =
      currentPuzzle.palette[userColor].hex;

    if (!showGrid) {
      cell.classList.add("no-grid");
    }

    if (
      showNumbers &&
      target !== 0 &&
      userColor !== target
    ) {
      cell.textContent = target;
    }

    if (
      highlightColor &&
      selectedColor === target &&
      target !== 0 &&
      userColor !== target
    ) {
      cell.classList.add("highlight");
    }

    canvas.appendChild(cell);
  }
}

function pushHistory() {
  history.push([...userGrid]);

  if (history.length > 60) {
    history.shift();
  }

  redoHistory = [];
}

function applyTool(index) {
  if (!currentPuzzle) return;
  if (index < 0 || index >= userGrid.length) return;

  let changed = false;

  if (selectedTool === "brush") {
    if (userGrid[index] === selectedColor) return;

    pushHistory();
    userGrid[index] = selectedColor;
    changed = true;
  }

  if (selectedTool === "eraser") {
    if (userGrid[index] === 0) return;

    pushHistory();
    userGrid[index] = 0;
    changed = true;
  }

  if (selectedTool === "fill") {
    const originalColor = userGrid[index];

    if (originalColor === selectedColor) return;

    pushHistory();
    floodFill(index, originalColor, selectedColor);
    changed = true;
  }

  if (!changed) return;

  renderCanvas();
  updateProgress();
  saveCurrentArtwork();
}

function floodFill(startIndex, fromColor, toColor) {
  if (fromColor === toColor) return;

  const stack = [startIndex];
  const visited = new Set();

  while (stack.length > 0) {
    const index = stack.pop();

    if (visited.has(index)) continue;
    visited.add(index);

    if (userGrid[index] !== fromColor) continue;

    userGrid[index] = toColor;

    const row = Math.floor(index / currentPuzzle.cols);
    const col = index % currentPuzzle.cols;

    if (row > 0) stack.push(index - currentPuzzle.cols);
    if (row < currentPuzzle.rows - 1) {
      stack.push(index + currentPuzzle.cols);
    }
    if (col > 0) stack.push(index - 1);
    if (col < currentPuzzle.cols - 1) {
      stack.push(index + 1);
    }
  }
}

function updateProgress() {
  if (!currentPuzzle) return;

  let correct = 0;
  let total = 0;

  for (let index = 0; index < userGrid.length; index++) {
    const target = getTargetColor(index);

    if (target !== 0) {
      total++;

      if (userGrid[index] === target) {
        correct++;
      }
    }
  }

  const percent = total === 0
    ? 0
    : Math.round((correct / total) * 100);

  progressFill.style.width = `${percent}%`;
  progressText.textContent = `${percent}% complete`;

  if (percent === 100) {
    saveCompletedArtwork();

    if (!completedToastShown) {
      showToast("Artwork completed! 🎉");
      completedToastShown = true;
    }
  } else {
    completedToastShown = false;
  }
}

function exportCanvas(returnDataUrl = false) {
  if (!currentPuzzle) return null;

  const output = document.createElement("canvas");
  const scale = 25;

  output.width = currentPuzzle.cols * scale;
  output.height = currentPuzzle.rows * scale;

  const context = output.getContext("2d");

  for (let index = 0; index < userGrid.length; index++) {
    const row = Math.floor(index / currentPuzzle.cols);
    const col = index % currentPuzzle.cols;
    const colorIndex = userGrid[index];

    context.fillStyle =
      currentPuzzle.palette[colorIndex].hex;

    context.fillRect(
      col * scale,
      row * scale,
      scale,
      scale
    );
  }

  const dataUrl = output.toDataURL("image/png");

  if (returnDataUrl) {
    return dataUrl;
  }

  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `${currentPuzzle.id}-color-studio.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  showToast("PNG exported");
  return dataUrl;
}

function saveCompletedArtwork() {
  if (!currentPuzzle) return;

  const key = `colorStudioCompleted_${currentPuzzle.id}`;
  const dataUrl = exportCanvas(true);

  if (!dataUrl) return;

  const data = {
    name: currentPuzzle.name,
    difficulty: currentPuzzle.difficulty,
    image: dataUrl,
    date: Date.now()
  };

  safeStorageSet(key, JSON.stringify(data));
  renderSavedArtwork();
}

function renderSavedArtwork() {
  savedList.innerHTML = "";

  const completed = getAllPuzzles()
    .map(puzzle => {
      const raw = safeStorageGet(
        `colorStudioCompleted_${puzzle.id}`
      );

      if (!raw) return null;

      try {
        const item = JSON.parse(raw);

        if (
          item &&
          typeof item.image === "string" &&
          typeof item.name === "string"
        ) {
          return item;
        }
      } catch (error) {
        console.warn("Invalid saved artwork:", error);
      }

      return null;
    })
    .filter(Boolean);

  if (completed.length === 0) {
    savedList.innerHTML =
      '<p class="empty-note">Complete an artwork to save it here.</p>';
    return;
  }

  completed.sort((a, b) => (b.date || 0) - (a.date || 0));

  completed.forEach(item => {
    const div = document.createElement("div");
    div.className = "saved-item";

    const image = document.createElement("img");
    image.src = item.image;
    image.alt = item.name;

    const info = document.createElement("div");
    info.className = "saved-info";

    const name = document.createElement("strong");
    name.textContent = item.name;

    const difficulty = document.createElement("span");
    difficulty.textContent = item.difficulty || "Artwork";

    info.append(name, difficulty);
    div.append(image, info);
    savedList.appendChild(div);
  });
}

function undo() {
  if (!currentPuzzle) return;

  if (history.length === 0) {
    showToast("Nothing to undo");
    return;
  }

  redoHistory.push([...userGrid]);
  userGrid = history.pop();

  renderCanvas();
  updateProgress();
  saveCurrentArtwork();
}

function redo() {
  if (!currentPuzzle) return;

  if (redoHistory.length === 0) {
    showToast("Nothing to redo");
    return;
  }

  history.push([...userGrid]);
  userGrid = redoHistory.pop();

  renderCanvas();
  updateProgress();
  saveCurrentArtwork();
}

function useHint() {
  if (!currentPuzzle) return;

  const unfinished = [];

  for (let index = 0; index < userGrid.length; index++) {
    const target = getTargetColor(index);

    if (target !== 0 && userGrid[index] !== target) {
      unfinished.push({ index, target });
    }
  }

  if (unfinished.length === 0) {
    showToast("No hints needed!");
    return;
  }

  const hint = unfinished[
    Math.floor(Math.random() * unfinished.length)
  ];

  pushHistory();
  userGrid[hint.index] = hint.target;
  selectedColor = hint.target;

  renderPalette();
  renderCanvas();
  updateProgress();
  saveCurrentArtwork();

  showToast("Hint used: one cell revealed");
}

function findNextUnfinished(autoSelect = false) {
  if (!currentPuzzle) return;

  const unfinishedColors = [];

  for (let index = 0; index < userGrid.length; index++) {
    const target = getTargetColor(index);

    if (
      target !== 0 &&
      userGrid[index] !== target &&
      !unfinishedColors.includes(target)
    ) {
      unfinishedColors.push(target);
    }
  }

  if (unfinishedColors.length === 0) {
    showToast("All colors are complete!");
    return;
  }

  const nextColor = unfinishedColors[0];

  if (autoSelect) {
    selectedColor = nextColor;
    selectedTool = "brush";

    document.querySelectorAll(".tool-btn[data-tool]").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.tool === "brush"
      );
    });

    renderPalette();
    renderCanvas();
    showToast(`Auto-selected Color ${nextColor}`);
  } else {
    showToast(`Next unfinished color: ${nextColor}`);
  }
}

function resetArtwork() {
  if (!currentPuzzle) return;

  const confirmed = confirm(
    "Reset this artwork? Your current progress will be cleared."
  );

  if (!confirmed) return;

  pushHistory();
  userGrid = new Array(
    currentPuzzle.rows * currentPuzzle.cols
  ).fill(0);

  renderCanvas();
  updateProgress();
  saveCurrentArtwork();

  showToast("Artwork reset");
}

function updateZoomLabel() {
  document.getElementById("zoomLabel").textContent = `${zoom}%`;
}

/* Mode tabs */
document.querySelectorAll(".mode-tab").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".mode-tab").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    currentMode = button.dataset.mode;
    renderGallery(currentMode);

    document.querySelectorAll(".filter-btn").forEach(filterButton => {
      filterButton.classList.toggle(
        "active",
        filterButton.dataset.filter === currentMode
      );
    });
  });
});

/* Gallery filters */
document.querySelectorAll(".filter-btn").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");
    renderGallery(button.dataset.filter);

    if (button.dataset.filter !== "all") {
      currentMode = button.dataset.filter;
    }
  });
});

/* Drawing tools */
document.querySelectorAll(".tool-btn[data-tool]").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tool-btn[data-tool]").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");
    selectedTool = button.dataset.tool;
  });
});

/* Main buttons */
document.getElementById("backBtn").addEventListener("click", backToGallery);
document.getElementById("undoBtn").addEventListener("click", undo);
document.getElementById("redoBtn").addEventListener("click", redo);
document.getElementById("hintBtn").addEventListener("click", useHint);
document.getElementById("resetBtn").addEventListener("click", resetArtwork);

document.getElementById("exportBtn").addEventListener("click", () => {
  exportCanvas(false);
});

document.getElementById("printBtn").addEventListener("click", () => {
  if (currentPuzzle) window.print();
});

/* Zoom controls */
document.getElementById("zoomInBtn").addEventListener("click", () => {
  if (!currentPuzzle) return;

  zoom = Math.min(200, zoom + 10);
  updateZoomLabel();
  renderCanvas();
});

document.getElementById("zoomOutBtn").addEventListener("click", () => {
  if (!currentPuzzle) return;

  zoom = Math.max(50, zoom - 10);
  updateZoomLabel();
  renderCanvas();
});

/* Display settings */
document.getElementById("showNumbers").addEventListener("change", event => {
  showNumbers = event.target.checked;
  renderCanvas();
});

document.getElementById("showGrid").addEventListener("change", event => {
  showGrid = event.target.checked;
  renderCanvas();
});

document.getElementById("highlightColor").addEventListener("change", event => {
  highlightColor = event.target.checked;
  renderCanvas();
});

/* Advanced palette controls */
document.getElementById("autoNextBtn").addEventListener("click", () => {
  findNextUnfinished(true);
});

document.getElementById("nextUnfinishedBtn").addEventListener("click", () => {
  findNextUnfinished(false);
});

document.getElementById("clearSelectionBtn").addEventListener("click", () => {
  if (!currentPuzzle) return;

  selectedColor = 1;
  renderPalette();
  renderCanvas();
  showToast("Selection cleared");
});

/* Start the application */
renderGallery("all");
renderSavedArtwork();
