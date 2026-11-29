
"use strict";

/* =========================================================
   COLOR STUDIO
   Classic illustrations + Mystery coloring + Pixel Art
   Free, self-contained, GitHub Pages compatible.
========================================================= */

const $ = (id) => document.getElementById(id);
const STORAGE = "color-studio-v2";

const state = {
  mode: "classic",
  category: "all",
  difficulty: "all",
  favoritesOnly: false,
  search: "",
  artwork: null,
  selectedColor: null,
  tool: "fill",
  zoom: 100,
  showNumbers: true,
  showGrid: true,
  favorites: new Set(),
  progress: {},
  undo: [],
  redo: [],
  theme: "dark",
  toastTimer: null
};

const colors = [
  { id: 1, name: "Rose", hex: "#e89aab" },
  { id: 2, name: "Coral", hex: "#e98a72" },
  { id: 3, name: "Peach", hex: "#f1bd91" },
  { id: 4, name: "Sunshine", hex: "#edce76" },
  { id: 5, name: "Sage", hex: "#9dbd99" },
  { id: 6, name: "Mint", hex: "#9dd7bd" },
  { id: 7, name: "Sky", hex: "#8ebbdc" },
  { id: 8, name: "Blue", hex: "#718fc5" },
  { id: 9, name: "Lavender", hex: "#b3a0dc" },
  { id: 10, name: "Violet", hex: "#8d76c5" },
  { id: 11, name: "Sand", hex: "#d8bc91" },
  { id: 12, name: "Brown", hex: "#a77b60" },
  { id: 13, name: "Charcoal", hex: "#55515e" },
  { id: 14, name: "Cream", hex: "#f2e8d6" }
];

const region = (id, path, color, label) => ({
  id, path, color, label: label || String(color)
});

/*
  Original vector artwork.
  Each region is a real, independently fillable SVG shape.
  Coordinates use a 400 × 400 viewBox.
*/

const artworks = [
  {
    id: "flower-garden",
    title: "Flower Garden",
    category: "nature",
    difficulty: "easy",
    modes: ["classic", "mystery"],
    colors: [1, 3, 4, 5, 6, 11, 14],
    icon: "✿",
    regions: [
      region("petal1", "M200 45 C160 45 150 100 200 150 C250 100 240 45 200 45Z", 1),
      region("petal2", "M355 190 C355 150 300 140 250 190 C300 240 355 230 355 190Z", 3),
      region("petal3", "M200 345 C240 345 250 290 200 250 C150 290 160 345 200 345Z", 1),
      region("petal4", "M45 190 C45 230 100 240 150 190 C100 140 45 150 45 190Z", 3),
      region("petal5", "M92 82 C125 55 170 105 190 165 C130 155 75 125 92 82Z", 4),
      region("petal6", "M308 82 C275 55 230 105 210 165 C270 155 325 125 308 82Z", 4),
      region("petal7", "M92 298 C75 255 130 225 190 215 C170 275 125 325 92 298Z", 6),
      region("petal8", "M308 298 C325 255 270 225 210 215 C230 275 275 325 308 298Z", 6),
      region("center", "M235 190 A35 35 0 1 1 165 190 A35 35 0 1 1 235 190Z", 4),
      region("stem", "M190 220 L210 220 L225 375 L205 375Z", 5),
      region("leaf1", "M205 290 C145 245 100 280 125 320 C160 325 190 310 205 290Z", 5),
      region("leaf2", "M210 330 C265 280 315 310 290 350 C255 355 225 345 210 330Z", 6)
    ]
  },
  {
    id: "butterfly",
    title: "Butterfly",
    category: "nature",
    difficulty: "easy",
    modes: ["classic", "mystery"],
    colors: [1, 3, 4, 7, 9, 10, 13],
    icon: "🦋",
    regions: [
      region("wing1", "M185 175 C110 45 25 65 45 170 C60 225 130 225 185 195Z", 9),
      region("wing2", "M215 175 C290 45 375 65 355 170 C340 225 270 225 215 195Z", 7),
      region("wing3", "M180 210 C105 205 55 270 95 330 C130 365 170 300 195 225Z", 1),
      region("wing4", "M220 210 C295 205 345 270 305 330 C270 365 230 300 205 225Z", 10),
      region("spot1", "M95 125 A25 25 0 1 1 45 125 A25 25 0 1 1 95 125Z", 4),
      region("spot2", "M355 125 A25 25 0 1 1 305 125 A25 25 0 1 1 355 125Z", 3),
      region("spot3", "M130 285 A15 15 0 1 1 100 285 A15 15 0 1 1 130 285Z", 7),
      region("spot4", "M300 285 A15 15 0 1 1 270 285 A15 15 0 1 1 300 285Z", 9),
      region("body", "M190 115 Q200 95 210 115 L215 285 Q200 310 185 285Z", 13),
      region("head", "M215 105 A15 15 0 1 1 185 105 A15 15 0 1 1 215 105Z", 4)
    ]
  },
  {
    id: "mountain-sunrise",
    title: "Mountain Sunrise",
    category: "places",
    difficulty: "easy",
    modes: ["classic", "mystery"],
    colors: [3, 4, 5, 7, 8, 9, 11, 14],
    icon: "☀",
    regions: [
      region("sky", "M20 20 H380 V240 H20Z", 7),
      region("sun", "M270 65 A45 45 0 1 1 180 65 A45 45 0 1 1 270 65Z", 4),
      region("cloud1", "M65 105 Q80 70 110 95 Q140 65 160 110Z", 14),
      region("cloud2", "M280 145 Q300 115 320 135 Q345 110 360 150Z", 14),
      region("mountain1", "M20 270 L145 90 L265 270Z", 9),
      region("mountain2", "M155 270 L285 105 L380 270Z", 8),
      region("snow1", "M115 135 L145 90 L178 138 L145 125Z", 14),
      region("snow2", "M255 145 L285 105 L320 150 L285 137Z", 14),
      region("hill1", "M20 260 Q110 205 205 270 L205 380 H20Z", 5),
      region("hill2", "M195 275 Q300 205 380 265 V380 H195Z", 6),
      region("lake", "M115 300 Q200 280 290 305 L350 380 H70Z", 7),
      region("ground", "M20 350 Q80 320 120 350 L170 380 H20Z", 11)
    ]
  },
  {
    id: "sleepy-cat",
    title: "Sleepy Cat",
    category: "animals",
    difficulty: "easy",
    modes: ["classic", "mystery"],
    colors: [1, 3, 11, 12, 13, 14],
    icon: "🐈",
    regions: [
      region("body", "M90 255 Q75 165 160 150 Q255 120 310 200 Q360 280 275 320 Q170 370 90 255Z", 3),
      region("head", "M115 155 L95 55 L170 105 Q205 85 235 105 L305 55 L285 170 Q325 235 245 255 Q155 265 115 155Z", 11),
      region("ear1", "M112 125 L103 70 L151 110Z", 1),
      region("ear2", "M255 110 L295 70 L284 130Z", 1),
      region("face", "M145 145 Q200 105 260 145 Q290 190 250 225 Q190 250 145 210Z", 14),
      region("eye1", "M165 175 Q180 160 190 178 Q180 190 165 175Z", 13),
      region("eye2", "M225 175 Q240 160 250 178 Q240 190 225 175Z", 13),
      region("nose", "M202 190 L188 203 L216 203Z", 1),
      region("tail", "M290 285 Q360 265 350 205 Q385 175 375 240 Q380 325 300 335Z", 12),
      region("paw1", "M115 285 Q105 340 160 345 L185 315Z", 14),
      region("paw2", "M235 315 Q260 350 300 325 L285 290Z", 14),
      region("belly", "M145 270 Q210 230 275 280 Q290 325 220 335 Q155 335 145 270Z", 3)
    ]
  },
  {
    id: "fox-woodland",
    title: "Woodland Fox",
    category: "animals",
    difficulty: "advanced",
    modes: ["classic", "mystery"],
    colors: [1, 2, 3, 5, 6, 11, 12, 13, 14],
    icon: "🦊",
    regions: [
      region("ear1", "M120 145 L95 35 L175 105Z", 2),
      region("ear2", "M255 105 L330 35 L300 155Z", 2),
      region("earinner1", "M125 110 L113 65 L150 108Z", 1),
      region("earinner2", "M280 110 L315 68 L296 125Z", 1),
      region("head", "M100 145 Q200 65 300 145 L285 260 Q200 320 115 255Z", 2),
      region("cheek1", "M110 205 Q145 185 185 225 L165 275 Q115 270 110 205Z", 3),
      region("cheek2", "M290 205 Q255 185 215 225 L235 275 Q285 270 290 205Z", 3),
      region("muzzle", "M150 245 Q200 210 250 245 Q245 300 200 315 Q155 300 150 245Z", 14),
      region("nose", "M211 270 L200 282 L189 270Z", 13),
      region("eye1", "M145 190 Q165 175 178 195 L160 207Z", 13),
      region("eye2", "M255 190 Q235 175 222 195 L240 207Z", 13),
      region("body", "M105 260 Q45 310 90 370 Q200 410 310 370 Q355 310 295 260 Q200 310 105 260Z", 12),
      region("chest", "M160 285 Q200 260 240 285 L255 365 Q200 390 145 365Z", 14),
      region("leaf1", "M45 320 Q55 270 95 285 Q90 320 45 320Z", 5),
      region("leaf2", "M355 320 Q345 270 305 285 Q310 320 355 320Z", 6)
    ]
  },
  {
    id: "mandala-bloom",
    title: "Mandala Bloom",
    category: "patterns",
    difficulty: "advanced",
    modes: ["classic", "mystery"],
    colors: [1, 3, 4, 5, 6, 7, 9, 10, 11],
    icon: "✺",
    regions: [
      region("outer1", "M200 15 Q245 80 200 120 Q155 80 200 15Z", 1),
      region("outer2", "M385 200 Q320 245 280 200 Q320 155 385 200Z", 3),
      region("outer3", "M200 385 Q155 320 200 280 Q245 320 200 385Z", 1),
      region("outer4", "M15 200 Q80 155 120 200 Q80 245 15 200Z", 3),
      region("diag1", "M70 70 Q145 65 175 150 Q90 145 70 70Z", 5),
      region("diag2", "M330 70 Q255 65 225 150 Q310 145 330 70Z", 6),
      region("diag3", "M330 330 Q255 335 225 250 Q310 255 330 330Z", 5),
      region("diag4", "M70 330 Q145 335 175 250 Q90 255 70 330Z", 6),
      region("ring1", "M200 95 A105 105 0 1 1 199.9 95Z M200 120 A80 80 0 1 0 200.1 120Z", 9),
      region("petal1", "M200 120 Q240 150 200 180 Q160 150 200 120Z", 10),
      region("petal2", "M280 200 Q250 240 220 200 Q250 160 280 200Z", 10),
      region("petal3", "M200 280 Q160 250 200 220 Q240 250 200 280Z", 10),
      region("petal4", "M120 200 Q150 160 180 200 Q150 240 120 200Z", 10),
      region("center", "M230 200 A30 30 0 1 1 170 200 A30 30 0 1 1 230 200Z", 4)
    ]
  },
  {
    id: "ocean-turtle",
    title: "Ocean Turtle",
    category: "animals",
    difficulty: "easy",
    modes: ["classic", "mystery"],
    colors: [3, 5, 6, 7, 8, 11, 14],
    icon: "🐢",
    regions: [
      region("shell", "M95 200 Q100 100 200 100 Q300 100 305 200 Q300 300 200 300 Q100 300 95 200Z", 5),
      region("shell1", "M200 105 L250 150 L200 195 L150 150Z", 6),
      region("shell2", "M105 200 L150 150 L200 195 L150 250Z", 7),
      region("shell3", "M295 200 L250 150 L200 195 L250 250Z", 8),
      region("shell4", "M150 250 L200 195 L250 250 L200 295Z", 6),
      region("head", "M285 155 Q365 125 370 190 Q370 255 290 240 L270 205Z", 5),
      region("leg1", "M110 140 Q65 100 45 140 L75 185 L115 180Z", 6),
      region("leg2", "M110 260 Q65 300 45 260 L75 215 L115 220Z", 6),
      region("leg3", "M290 140 Q335 100 355 140 L325 185 L285 180Z", 5),
      region("leg4", "M290 260 Q335 300 355 260 L325 215 L285 220Z", 5),
      region("eye", "M345 175 A8 8 0 1 1 329 175 A8 8 0 1 1 345 175Z", 14),
      region("water", "M20 345 Q100 315 180 345 Q260 315 380 345 V380 H20Z", 7)
    ]
  },
  {
    id: "botanical-study",
    title: "Botanical Study",
    category: "nature",
    difficulty: "advanced",
    modes: ["classic", "mystery"],
    colors: [1, 3, 5, 6, 7, 9, 11, 14],
    icon: "🌿",
    regions: [
      region("stem", "M190 365 Q205 250 200 70 L212 70 Q225 250 210 365Z", 5),
      region("leaf1", "M205 150 Q110 75 65 125 Q95 190 205 165Z", 6),
      region("leaf2", "M210 205 Q300 115 350 160 Q330 230 210 220Z", 5),
      region("leaf3", "M205 260 Q115 190 75 250 Q110 315 205 275Z", 6),
      region("leaf4", "M215 305 Q290 235 335 280 Q320 345 215 320Z", 5),
      region("flower1", "M200 95 Q150 35 185 20 Q220 25 200 95Z", 1),
      region("flower2", "M200 95 Q245 30 270 60 Q275 90 200 95Z", 3),
      region("flower3", "M200 95 Q260 115 245 145 Q220 165 200 95Z", 1),
      region("flower4", "M200 95 Q150 155 125 125 Q120 90 200 95Z", 3),
      region("flower5", "M200 95 Q165 20 195 10 Q230 20 200 95Z", 9),
      region("center", "M220 95 A20 20 0 1 1 180 95 A20 20 0 1 1 220 95Z", 4),
      region("pot", "M135 350 H265 L245 390 H155Z", 11)
    ]
  },
  {
    id: "moonlit-house",
    title: "Moonlit Cottage",
    category: "places",
    difficulty: "advanced",
    modes: ["classic", "mystery"],
    colors: [3, 5, 7, 8, 9, 10, 11, 12, 14],
    icon: "⌂",
    regions: [
      region("sky", "M15 15 H385 V385 H15Z", 8),
      region("moon", "M310 85 A40 40 0 1 1 270 45 A30 30 0 0 0 310 85Z", 4),
      region("roof", "M75 205 L200 95 L325 205 L300 225 L200 140 L100 225Z", 12),
      region("house", "M105 205 H295 V355 H105Z", 11),
      region("door", "M175 265 H225 V355 H175Z", 12),
      region("window1", "M125 235 H165 V275 H125Z", 4),
      region("window2", "M235 235 H275 V275 H235Z", 4),
      region("path", "M180 355 H220 L260 385 H140Z", 14),
      region("tree1", "M55 170 Q20 100 65 75 Q110 100 75 170Z", 5),
      region("tree2", "M345 185 Q300 115 350 85 Q395 115 365 185Z", 6),
      region("hill", "M15 320 Q100 280 170 335 Q260 280 385 320 V385 H15Z", 5),
      region("star1", "M80 60 L85 73 L98 78 L85 83 L80 96 L75 83 L62 78 L75 73Z", 14),
      region("star2", "M200 45 L205 58 L218 63 L205 68 L200 81 L195 68 L182 63 L195 58Z", 14)
    ]
  },
  {
    id: "rainbow-bird",
    title: "Rainbow Bird",
    category: "animals",
    difficulty: "easy",
    modes: ["classic", "mystery"],
    colors: [1, 2, 3, 4, 5, 6, 7, 9, 13, 14],
    icon: "🐦",
    regions: [
      region("body", "M85 210 Q110 100 235 130 Q330 160 290 275 Q230 345 120 295Z", 7),
      region("wing1", "M125 220 Q170 135 255 175 Q250 245 155 270Z", 9),
      region("wing2", "M145 245 Q200 210 260 240 Q220 290 165 280Z", 1),
      region("tail1", "M100 260 L35 310 L125 300Z", 2),
      region("tail2", "M110 270 L55 350 L150 310Z", 3),
      region("tail3", "M120 275 L90 365 L170 315Z", 4),
      region("head", "M220 130 Q260 70 310 110 Q345 160 290 195 L250 185Z", 5),
      region("beak", "M305 145 L365 165 L305 180Z", 4),
      region("eye", "M290 130 A8 8 0 1 1 274 130 A8 8 0 1 1 290 130Z", 13),
      region("belly", "M140 275 Q200 250 250 290 Q215 335 150 310Z", 14),
      region("branch", "M35 360 Q180 335 350 365 L350 380 Q170 360 35 380Z", 12)
    ]
  },
  {
    id: "starry-night",
    title: "Starry Night",
    category: "fantasy",
    difficulty: "advanced",
    modes: ["classic", "mystery"],
    colors: [3, 4, 7, 8, 9, 10, 11, 13, 14],
    icon: "☾",
    regions: [
      region("sky", "M15 15 H385 V385 H15Z", 8),
      region("swirl1", "M35 115 Q100 30 190 80 Q115 75 85 135Z", 9),
      region("swirl2", "M210 70 Q300 20 360 100 Q285 70 250 120Z", 10),
      region("swirl3", "M45 225 Q120 155 180 205 Q105 190 80 255Z", 7),
      region("moon", "M315 175 A40 40 0 1 1 275 135 A30 30 0 0 0 315 175Z", 4),
      region("star1", "M180 110 L190 135 L215 145 L190 155 L180 180 L170 155 L145 145 L170 135Z", 4),
      region("star2", "M90 65 L98 82 L115 90 L98 98 L90 115 L82 98 L65 90 L82 82Z", 14),
      region("star3", "M280 70 L287 85 L302 92 L287 99 L280 114 L273 99 L258 92 L273 85Z", 14),
      region("mountain1", "M15 330 L130 200 L245 330Z", 13),
      region("mountain2", "M165 330 L290 190 L385 330Z", 10),
      region("ground", "M15 325 Q130 295 200 335 Q300 300 385 330 V385 H15Z", 11)
    ]
  },
  {
    id: "rose-study",
    title: "Rose Study",
    category: "nature",
    difficulty: "advanced",
    modes: ["classic", "mystery"],
    colors: [1, 2, 3, 5, 6, 11, 14],
    icon: "🌹",
    regions: [
      region("petal1", "M200 180 Q115 135 150 75 Q190 40 220 110Z", 1),
      region("petal2", "M205 180 Q210 65 280 90 Q325 135 230 195Z", 2),
      region("petal3", "M205 185 Q330 170 310 245 Q275 285 215 220Z", 1),
      region("petal4", "M195 195 Q290 280 220 320 Q160 325 180 230Z", 3),
      region("petal5", "M185 195 Q115 290 80 225 Q75 160 175 175Z", 2),
      region("petal6", "M190 180 Q120 100 180 95 Q220 95 205 170Z", 3),
      region("center", "M220 190 A22 22 0 1 1 176 190 A22 22 0 1 1 220 190Z", 11),
      region("stem", "M190 280 L210 280 L225 390 L205 390Z", 5),
      region("leaf1", "M205 315 Q115 265 95 320 Q130 365 205 330Z", 6),
      region("leaf2", "M210 350 Q295 280 325 330 Q300 380 210 365Z", 5),
      region("thorn1", "M205 300 L175 285 L205 315Z", 5)
    ]
  },
  {
    id: "owl-branch",
    title: "Owl on a Branch",
    category: "animals",
    difficulty: "advanced",
    modes: ["classic", "mystery"],
    colors: [3, 4, 5, 6, 7, 11, 12, 13, 14],
    icon: "🦉",
    regions: [
      region("body", "M100 145 Q200 65 300 145 L285 310 Q200 375 115 310Z", 12),
      region("wing1", "M110 180 Q35 215 95 310 L150 275Z", 11),
      region("wing2", "M290 180 Q365 215 305 310 L250 275Z", 11),
      region("ear1", "M115 150 L90 70 L165 115Z", 12),
      region("ear2", "M285 150 L310 70 L235 115Z", 12),
      region("face1", "M115 175 Q145 120 195 175 Q190 240 150 245Z", 14),
      region("face2", "M285 175 Q255 120 205 175 Q210 240 250 245Z", 14),
      region("eye1", "M180 190 A18 18 0 1 1 144 190 A18 18 0 1 1 180 190Z", 13),
      region("eye2", "M256 190 A18 18 0 1 1 220 190 A18 18 0 1 1 256 190Z", 13),
      region("beak", "M200 215 L185 240 L215 240Z", 4),
      region("belly", "M145 255 Q200 225 255 255 Q250 325 200 335 Q150 325 145 255Z", 3),
      region("branch", "M35 330 Q200 300 365 330 L365 350 Q200 325 35 350Z", 5),
      region("claw", "M155 300 L170 330 L180 300Z", 13),
      region("claw2", "M220 300 L230 330 L245 300Z", 13)
    ]
  },
  {
    id: "desert-arch",
    title: "Desert Arch",
    category: "places",
    difficulty: "advanced",
    modes: ["classic", "mystery"],
    colors: [2, 3, 4, 7, 8, 9, 11, 12, 14],
    icon: "⌑",
    regions: [
      region("sky", "M15 15 H385 V385 H15Z", 7),
      region("sun", "M320 95 A38 38 0 1 1 244 95 A38 38 0 1 1 320 95Z", 4),
      region("archouter", "M90 355 V190 A110 110 0 0 1 310 190 V355Z", 12),
      region("archinner", "M140 355 V190 A60 60 0 0 1 260 190 V355Z", 14),
      region("archshadow", "M140 355 V190 A60 60 0 0 1 260 190 V355Z", 8),
      region("sand1", "M15 310 Q100 270 180 330 L180 385 H15Z", 3),
      region("sand2", "M210 330 Q300 275 385 310 V385 H210Z", 2),
      region("dune", "M15 350 Q160 290 260 350 Q330 315 385 350 V385 H15Z", 11),
      region("star", "M105 70 L112 87 L130 95 L112 103 L105 120 L98 103 L80 95 L98 87Z", 14)
    ]
  },
  {
    id: "dragon-dream",
    title: "Dragon Dream",
    category: "fantasy",
    difficulty: "advanced",
    modes: ["classic", "mystery"],
    colors: [1, 2, 3, 4, 5, 7, 9, 10, 11, 13],
    icon: "🐉",
    regions: [
      region("body", "M105 230 Q140 130 235 145 Q315 160 290 245 Q255 310 160 290Z", 5),
      region("head", "M235 145 Q275 85 335 120 L365 165 L310 205 L270 185Z", 2),
      region("wing", "M185 185 L145 55 L240 115 L275 65 L265 190Z", 10),
      region("wing2", "M185 190 L75 120 L120 230Z", 9),
      region("tail", "M110 250 Q45 240 45 320 Q100 300 145 285Z", 3),
      region("horn1", "M290 125 L275 70 L315 115Z", 4),
      region("horn2", "M325 130 L350 80 L345 145Z", 4),
      region("belly", "M150 245 Q215 210 275 250 Q245 310 175 300Z", 3),
      region("eye", "M330 150 A7 7 0 1 1 316 150 A7 7 0 1 1 330 150Z", 13),
      region("flame", "M370 175 Q395 140 380 115 Q420 155 385 195Z", 1),
      region("claw1", "M155 280 L145 330 L175 295Z", 11),
      region("claw2", "M230 290 L235 335 L255 290Z", 11)
    ]
  },
  {
    id: "heart-pattern",
    title: "Heart Pattern",
    category: "patterns",
    difficulty: "easy",
    modes: ["classic", "mystery"],
    colors: [1, 3, 4, 6, 7, 9, 14],
    icon: "♡",
    regions: [
      region("heart", "M200 335 C170 300 50 215 65 125 C80 45 170 65 200 125 C230 65 320 45 335 125 C350 215 230 300 200 335Z", 1),
      region("heartinner", "M200 280 C160 245 95 195 100 135 C105 95 160 100 200 155 C240 100 295 95 300 135 C305 195 240 245 200 280Z", 3),
      region("flower1", "M200 170 Q180 130 200 110 Q220 130 200 170Z", 4),
      region("flower2", "M200 170 Q240 150 250 170 Q230 190 200 170Z", 6),
      region("flower3", "M200 170 Q220 210 200 230 Q180 210 200 170Z", 7),
      region("flower4", "M200 170 Q160 190 150 170 Q170 150 200 170Z", 9),
      region("center", "M215 170 A15 15 0 1 1 185 170 A15 15 0 1 1 215 170Z", 14)
    ]
  },
  {
    id: "crystal-cave",
    title: "Crystal Cave",
    category: "fantasy",
    difficulty: "advanced",
    modes: ["classic", "mystery"],
    colors: [3, 5, 6, 7, 8, 9, 10, 11, 13],
    icon: "◇",
    regions: [
      region("background", "M15 15 H385 V385 H15Z", 13),
      region("crystal1", "M65 300 L100 130 L145 300 L105 365Z", 9),
      region("crystal2", "M135 320 L175 75 L220 320 L180 370Z", 7),
      region("crystal3", "M220 320 L265 145 L310 320 L265 365Z", 10),
      region("crystal4", "M285 300 L325 200 L360 300 L325 355Z", 8),
      region("floor", "M15 330 Q100 290 200 340 Q300 290 385 330 V385 H15Z", 11),
      region("glow1", "M100 130 L120 240 L100 300 L80 240Z", 6),
      region("glow2", "M175 75 L195 220 L175 320 L155 220Z", 6),
      region("glow3", "M265 145 L285 250 L265 320 L245 250Z", 5)
    ]
  }
];

/* Pixel art templates use numbered cells, not SVG regions. */

const pixelPatterns = {
  "flower-garden": [
    "0000000000000000",
    "0000003300000000",
    "0000033330000000",
    "0000333333000000",
    "0000033330000000",
    "0000003300000000",
    "0000000500000000",
    "0000055500000000",
    "0000555550000000",
    "0000005500000000",
    "0000005500000000",
    "0000055500000000",
    "0000555550000000",
    "0000005500000000",
    "0000000000000000",
    "0000000000000000"
  ],
  "sleepy-cat": [
    "0000000000000000",
    "0000010000001000",
    "0000111000011100",
    "0001111100111110",
    "0011111111111111",
    "0011111111111111",
    "0011111111111111",
    "0011102110211110",
    "0011111111111110",
    "0001111121111100",
    "0000111111111000",
    "0000011111110000",
    "0000111111111000",
    "0000110011001100",
    "0000000000000000",
    "0000000000000000"
  ],
  "butterfly": [
    "0000000000000000",
    "0110000000001100",
    "0111100000011110",
    "0011110000111100",
    "0001111001111000",
    "0000111111110000",
    "0000011111100000",
    "0000000110000000",
    "0000000110000000",
    "0000011111100000",
    "0000111111110000",
    "0001111001111000",
    "0011110000111100",
    "0111100000011110",
    "0110000000001100",
    "0000000000000000"
  ],
  "mountain-sunrise": [
    "0000000000000000",
    "0000000000000000",
    "0000000040000000",
    "0000004444400000",
    "0000004444400000",
    "0000000040000000",
    "0000000000000000",
    "0000000000000000",
    "0000000007000000",
    "0000000700700000",
    "0000007000070000",
    "0000070000007000",
    "0000700000000700",
    "0055555555555500",
    "0055555555555500",
    "0000000000000000"
  ],
  "fox-woodland": [
    "0000000000000000",
    "0000200000002000",
    "0002220000022200",
    "0002222222222200",
    "0000222222222000",
    "0000222222222000",
    "0000111111111000",
    "0000113113111000",
    "0000111111111000",
    "0000011111110000",
    "0000011131110000",
    "0000011111110000",
    "0000001111100000",
    "0000001111100000",
    "0000000000000000",
    "0000000000000000"
  ],
  "mandala-bloom": [
    "0000000000000000",
    "0000000900000000",
    "0000099999000000",
    "0000999999900000",
    "0000994449900000",
    "0000999999900000",
    "0000099999000000",
    "0000009990000000",
    "0000009990000000",
    "0000099999000000",
    "0000999999900000",
    "0000994449900000",
    "0000999999900000",
    "0000099999000000",
    "0000000900000000",
    "0000000000000000"
  ],
  "ocean-turtle": [
    "0000000000000000",
    "0000000000000000",
    "0000000000000000",
    "0000060000000000",
    "0000666666000000",
    "0006655666600000",
    "0006558556600000",
    "0006655666600000",
    "0000666666000000",
    "0000060000000000",
    "0000600000600000",
    "0006000000060000",
    "0000000000000000",
    "0000777777770000",
    "0000000000000000",
    "0000000000000000"
  ],
  "starry-night": [
    "0000000000000000",
    "0000000000000000",
    "0000000090000000",
    "0000000999000000",
    "0000009999900000",
    "0000000999000000",
    "0000000090000000",
    "0000000000000000",
    "0000000000000000",
    "0000088888880000",
    "0000888888888000",
    "0008888888888800",
    "0088888888888880",
    "0000000000000000",
    "0000000000000000",
    "0000000000000000"
  ],
  "heart-pattern": [
    "0000000000000000",
    "0000110000110000",
    "0001111001111000",
    "0011111111111100",
    "0011111111111100",
    "0001111111111000",
    "0000111111110000",
    "0000011111100000",
    "0000001111000000",
    "0000000110000000",
    "0000000000000000",
    "0000000000000000",
    "0000000000000000",
    "0000000000000000",
    "0000000000000000",
    "0000000000000000"
  ]
};

/* Generate additional grid designs from original patterns. */

const pixelArtworkIds = Object.keys(pixelPatterns);

const categoryNames = {
  animals: "Animals",
  nature: "Nature",
  patterns: "Patterns",
  places: "Places",
  fantasy: "Fantasy"
};

function getArtwork(id) {
  return artworks.find(a => a.id === id);
}

function getPixelData(art) {
  const pattern = pixelPatterns[art.id];
  if (!pattern) return null;

  const height = pattern.length;
  const width = pattern[0].length;

  return {
    width,
    height,
    cells: pattern.join("").split("").map(Number)
  };
}

function getArtworkModes(art) {
  const modes = [...(art.modes || [])];

  if (pixelArtworkIds.includes(art.id)) {
    modes.push("pixel");
  }

  return modes;
}

function getArtworksForMode() {
  return artworks.filter(art => getArtworkModes(art).includes(state.mode));
}

/* =========================================================
   STORAGE
========================================================= */

function loadStorage() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE) || "{}");

    state.favorites = new Set(saved.favorites || []);
    state.progress = saved.progress || {};

    const theme = saved.theme || localStorage.getItem("ayush-theme") || "dark";
    state.theme = theme === "light" ? "light" : "dark";
  } catch {
    state.favorites = new Set();
    state.progress = {};
    state.theme = "dark";
  }

  document.documentElement.dataset.theme = state.theme;
}

function saveStorage() {
  try {
    localStorage.setItem(STORAGE, JSON.stringify({
      favorites: [...state.favorites],
      progress: state.progress,
      theme: state.theme
    }));
  } catch {
    showToast("Browser storage is full. Export your artwork to keep it.");
  }
}

function getSavedProgress(id) {
  return state.progress[id] || {
    filled: {},
    percent: 0,
    updated: Date.now()
  };
}

function saveArtworkProgress() {
  if (!state.artwork) return;

  const progress = getCurrentProgress();
  progress.updated = Date.now();

  state.progress[state.artwork.id] = progress;
  saveStorage();
}

function getCurrentProgress() {
  if (!state.artwork) return null;

  const saved = getSavedProgress(state.artwork.id);

  return {
    ...saved,
    filled: { ...saved.filled }
  };
}

/* =========================================================
   GENERAL UI
========================================================= */

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2400);
}

function setTheme() {
  document.documentElement.dataset.theme = state.theme;

  const button = $("themeToggle");
  if (button) {
    button.textContent = state.theme === "dark" ? "◐" : "◑";
  }

  saveStorage();
}

function updateModeDescription() {
  const descriptions = {
    classic: "Traditional illustrated coloring with beautiful numbered regions.",
    mystery: "Reveal hidden artwork by filling its numbered sections.",
    pixel: "Create crisp little pictures, one numbered grid cell at a time."
  };

  $("modeDescription").textContent = descriptions[state.mode];
  $("studioModeLabel").textContent = {
    classic: "CLASSIC COLORING",
    mystery: "MYSTERY COLORING",
    pixel: "PIXEL ART COLORING"
  }[state.mode];
}

function setMode(mode) {
  if (!["classic", "mystery", "pixel"].includes(mode)) return;

  state.mode = mode;

  document.querySelectorAll(".mode-card").forEach(button => {
    button.classList.toggle("selected", button.dataset.mode === mode);
  });

  state.category = "all";
  state.difficulty = "all";
  state.favoritesOnly = false;

  document.querySelectorAll("[data-category]").forEach(button => {
    button.classList.toggle("active", button.dataset.category === "all");
  });

  document.querySelectorAll("[data-difficulty]").forEach(button => {
    button.classList.toggle("active", button.dataset.difficulty === "all");
  });

  $("favoritesFilter").classList.remove("active");

  updateModeDescription();
  renderGallery();
}

/* =========================================================
   ARTWORK PREVIEWS
========================================================= */

function makeSVG(art, preview = false, filled = {}) {
  const view = document.createElementNS("http://www.w3.org/2000/svg", "svg");

  view.setAttribute("viewBox", "0 0 400 400");
  view.setAttribute("role", "img");
  view.setAttribute("aria-label", art.title);

  const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  bg.setAttribute("width", "400");
  bg.setAttribute("height", "400");
  bg.setAttribute("fill", "#fff");
  view.appendChild(bg);

  const artGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");

  art.regions.forEach((item, index) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");

    path.setAttribute("d", item.path);
    path.setAttribute("class", "art-region");
    path.setAttribute("data-region", item.id);
    path.setAttribute("data-color", item.color);

    const isFilled = filled[item.id] !== undefined;
    const mystery = state.mode === "mystery";

    if (isFilled) {
      path.setAttribute("fill", filled[item.id]);
      path.classList.add("completed");
    } else if (preview) {
      path.setAttribute("fill", colors.find(c => c.id === item.color)?.hex || "#eee");
    } else if (mystery) {
      path.setAttribute("fill", "#d9d5df");
    } else {
      path.setAttribute("fill", "#fff");
    }

    path.setAttribute("stroke", "#292532");
    path.setAttribute("stroke-width", "2.1");
    path.setAttribute("stroke-linejoin", "round");

    artGroup.appendChild(path);

    if (!preview && state.showNumbers && !isFilled) {
      const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.textContent = item.color;
      label.setAttribute("x", "0");
      label.setAttribute("y", "0");
      label.setAttribute("class", "region-label");

      const center = getApproximateCenter(item.path);
      label.setAttribute("x", center.x);
      label.setAttribute("y", center.y);

      artGroup.appendChild(label);
    }
  });

  view.appendChild(artGroup);
  return view;
}

function getApproximateCenter(path) {
  const points = [...path.matchAll(/(-?\d+(?:\.\d+)?)[ ,]+(-?\d+(?:\.\d+)?)/g)]
    .map(match => ({ x: Number(match[1]), y: Number(match[2]) }));

  if (!points.length) return { x: 200, y: 200 };

  return {
    x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
    y: points.reduce((sum, p) => sum + p.y, 0) / points.length
  };
}

function makePixelCanvas(art, preview = false) {
  const data = getPixelData(art);
  if (!data) return document.createElement("canvas");

  const canvas = document.createElement("canvas");
  const scale = 20;

  canvas.width = data.width * scale;
  canvas.height = data.height * scale;

  const ctx = canvas.getContext("2d");
  const saved = getSavedProgress(art.id).filled || {};

  data.cells.forEach((colorId, index) => {
    const x = index % data.width;
    const y = Math.floor(index / data.width);

    if (colorId === 0) {
      ctx.fillStyle = "#fff";
    } else if (preview || saved[index] !== undefined) {
      ctx.fillStyle = saved[index] || colors.find(c => c.id === colorId)?.hex || "#fff";
    } else {
      ctx.fillStyle = state.mode === "mystery" ? "#d9d5df" : "#fff";
    }

    ctx.fillRect(x * scale, y * scale, scale, scale);

    if (!preview && state.showNumbers && colorId !== 0 && saved[index] === undefined) {
      ctx.fillStyle = "#292532";
      ctx.font = "10px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(colorId, x * scale + scale / 2, y * scale + scale / 2);
    }

    if (state.showGrid || preview) {
      ctx.strokeStyle = "#d5d0dc";
      ctx.lineWidth = .7;
      ctx.strokeRect(x * scale, y * scale, scale, scale);
    }
  });

  return canvas;
}

function getPreviewElement(art) {
  if (state.mode === "pixel") {
    return makePixelCanvas(art, true);
  }

  return makeSVG(art, true);
}

/* =========================================================
   GALLERY
========================================================= */

function renderGallery() {
  const gallery = $("gallery");
  gallery.replaceChildren();

  const results = getArtworksForMode().filter(art => {
    const matchesSearch = art.title.toLowerCase().includes(state.search.toLowerCase());
    const matchesCategory = state.category === "all" || art.category === state.category;
    const matchesDifficulty = state.difficulty === "all" || art.difficulty === state.difficulty;
    const matchesFavorite = !state.favoritesOnly || state.favorites.has(art.id);

    return matchesSearch && matchesCategory && matchesDifficulty && matchesFavorite;
  });

  $("visibleCount").textContent = results.length;
  $("artCount").textContent = `${artworks.length}+`;

  $("emptyState").classList.toggle("hidden", results.length > 0);

  results.forEach(art => {
    const card = document.createElement("article");
    card.className = "art-card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `Open ${art.title}`);

    const preview = document.createElement("div");
    preview.className = "art-card-preview";

    preview.appendChild(getPreviewElement(art));

    const tag = document.createElement("span");
    tag.className = "art-card-tag";
    tag.textContent = art.difficulty.toUpperCase();
    preview.appendChild(tag);

    const favorite = document.createElement("button");
    favorite.className = "favorite-button";
    favorite.textContent = state.favorites.has(art.id) ? "♥" : "♡";
    favorite.classList.toggle("is-favorite", state.favorites.has(art.id));
    favorite.setAttribute("aria-label", "Toggle favorite");

    favorite.addEventListener("click", event => {
      event.stopPropagation();
      toggleFavorite(art.id);
    });

    preview.appendChild(favorite);

    const info = document.createElement("div");
    info.className = "art-card-info";

    const title = document.createElement("h3");
    title.textContent = art.title;

    const meta = document.createElement("div");
    meta.className = "art-card-meta";

    const category = document.createElement("span");
    category.textContent = categoryNames[art.category] || art.category;

    const level = document.createElement("span");
    level.textContent = art.difficulty;

    meta.append(category, level);
    info.append(title, meta);
    card.append(preview, info);

    card.addEventListener("click", () => openArtwork(art.id));
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openArtwork(art.id);
      }
    });

    gallery.appendChild(card);
  });

  renderContinue();
}

function toggleFavorite(id) {
  if (state.favorites.has(id)) {
    state.favorites.delete(id);
    showToast("Removed from favorites");
  } else {
    state.favorites.add(id);
    showToast("Added to favorites");
  }

  saveStorage();
  renderGallery();
}

function renderContinue() {
  const list = $("continueList");
  const section = $("continueSection");

  list.replaceChildren();

  const items = Object.entries(state.progress)
    .filter(([id, progress]) => {
      return progress.percent > 0 && progress.percent < 100 && getArtwork(id);
    })
    .sort((a, b) => b[1].updated - a[1].updated)
    .slice(0, 5);

  section.classList.toggle("hidden", items.length === 0);

  items.forEach(([id, progress]) => {
    const art = getArtwork(id);
    const button = document.createElement("button");
    button.className = "continue-item";

    const thumb = document.createElement("div");
    thumb.className = "continue-thumb";

    const preview = makeSVG(art, true, progress.filled || {});
    thumb.appendChild(preview);

    const copy = document.createElement("span");
    copy.className = "continue-copy";

    const title = document.createElement("strong");
    title.textContent = art.title;

    const detail = document.createElement("small");
    detail.textContent = `${progress.percent || 0}% COMPLETE`;

    copy.append(title, detail);
    button.append(thumb, copy);
    button.addEventListener("click", () => openArtwork(id));

    list.appendChild(button);
  });
}

/* =========================================================
   OPEN ARTWORK
========================================================= */

function openArtwork(id) {
  const art = getArtwork(id);
  if (!art) return;

  if (!getArtworkModes(art).includes(state.mode)) {
    showToast("This artwork is not available in this mode.");
    return;
  }

  state.artwork = art;
  state.selectedColor = art.colors[0];
  state.zoom = 100;
  state.undo = [];
  state.redo = [];
  state.tool = "fill";

  $("gallerySection").classList.add("hidden");
  $("introSection").classList.add("hidden");
  $("mode-section")?.classList.add("hidden");
  document.querySelector(".mode-section").classList.add("hidden");
  $("studioSection").classList.remove("hidden");

  $("artworkTitle").textContent = art.title;
  $("detailDifficulty").textContent = art.difficulty;
  $("detailColors").textContent = art.colors.length;

  updateModeDescription();
  updateTools();
  renderStudio();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function closeArtwork() {
  saveArtworkProgress();

  state.artwork = null;

  $("studioSection").classList.add("hidden");
  $("gallerySection").classList.remove("hidden");
  $("introSection").classList.remove("hidden");
  document.querySelector(".mode-section").classList.remove("hidden");

  renderGallery();
  window.scrollTo({ top: $("gallerySection").offsetTop - 25, behavior: "smooth" });
}

/* =========================================================
   PALETTE AND PROGRESS
========================================================= */

function countUnfilled(colorId) {
  if (!state.artwork) return 0;

  const progress = getCurrentProgress();

  if (state.mode === "pixel") {
    const data = getPixelData(state.artwork);

    return data.cells.filter((value, index) =>
      value === colorId && progress.filled[index] === undefined
    ).length;
  }

  return state.artwork.regions.filter(item =>
    item.color === colorId && progress.filled[item.id] === undefined
  ).length;
}

function getTotalRegions() {
  if (state.mode === "pixel") {
    return getPixelData(state.artwork).cells.filter(value => value > 0).length;
  }

  return state.artwork.regions.length;
}

function getCompletedRegions() {
  return Object.keys(getCurrentProgress().filled).length;
}

function getProgressPercent() {
  const total = getTotalRegions();
  return total ? Math.round(getCompletedRegions() / total * 100) : 0;
}

function renderPalette() {
  const palette = $("palette");
  palette.replaceChildren();

  const art = state.artwork;

  $("paletteTotal").textContent = `${art.colors.length} COLORS`;

  art.colors.forEach(id => {
    const color = colors.find(item => item.id === id);
    if (!color) return;

    const remaining = countUnfilled(id);

    const button = document.createElement("button");
    button.className = "palette-item";
    button.classList.toggle("active", state.selectedColor === id);
    button.classList.toggle("done", remaining === 0);
    button.disabled = remaining === 0;

    const swatch = document.createElement("span");
    swatch.className = "palette-swatch";
    swatch.style.background = color.hex;

    const copy = document.createElement("span");
    copy.className = "palette-item-copy";

    const name = document.createElement("strong");
    name.textContent = color.name;

    const number = document.createElement("small");
    number.textContent = `COLOR ${String(id).padStart(2, "0")}`;

    const count = document.createElement("span");
    count.className = "palette-item-count";
    count.textContent = remaining === 0 ? "✓" : remaining;

    copy.append(name, number);
    button.append(swatch, copy, count);

    button.addEventListener("click", () => {
      state.selectedColor = id;
      renderPalette();
      updateSelectedColor();
    });

    palette.appendChild(button);
  });

  updateSelectedColor();
}

function updateSelectedColor() {
  const color = colors.find(c => c.id === state.selectedColor);

  if (!color) return;

  $("selectedColorName").textContent = color.name;
  $("selectedColorHint").textContent = `Color number ${color.id}`;
  $("selectedColor").querySelector(".selected-dot").style.background = color.hex;
}

function renderProgress() {
  const percent = getProgressPercent();
  const completed = getCompletedRegions();
  const total = getTotalRegions();

  $("progressText").textContent = `${percent}%`;
  $("progressFill").style.width = `${percent}%`;
  $("detailCompleted").textContent = `${completed} / ${total}`;

  const progress = getCurrentProgress();
  progress.percent = percent;

  if (percent === 100) {
    $("stageMessage").textContent = "✧ Beautiful work! Artwork completed.";
    $("stageMessage").classList.remove("hidden");
  } else {
    $("stageMessage").classList.add("hidden");
  }

  saveArtworkProgress();
}

function renderDetails() {
  const preview = $("detailPreview");
  preview.replaceChildren();

  if (state.mode === "pixel") {
    preview.appendChild(makePixelCanvas(state.artwork, true));
  } else {
    preview.appendChild(makeSVG(state.artwork, true, getCurrentProgress().filled));
  }

  const saved = $("savedList");
  saved.replaceChildren();

  const completed = getCompletedRegions();
  const total = getTotalRegions();

  const row = document.createElement("div");
  row.className = "saved-row";

  const name = document.createElement("span");
  name.textContent = "Current artwork";

  const value = document.createElement("small");
  value.textContent = `${completed}/${total}`;

  row.append(name, value);
  saved.appendChild(row);
}

/* =========================================================
   RENDER STUDIO
========================================================= */

function renderStudio() {
  renderPalette();
  renderProgress();
  renderDetails();
  renderArtwork();
  updateZoom();
}

function renderArtwork() {
  const canvas = $("artworkCanvas");
  canvas.replaceChildren();

  if (state.mode === "pixel") {
    canvas.appendChild(makePixelCanvas(state.artwork));
    attachPixelEvents();
  } else {
    const svg = makeSVG(
      state.artwork,
      false,
      getCurrentProgress().filled
    );

    canvas.appendChild(svg);
    attachRegionEvents();
  }

  $("showGrid").checked = state.showGrid;
  $("showNumbers").checked = state.showNumbers;

  $("gridToggle").classList.toggle("hidden", state.mode !== "pixel");
  $("paletteHelp").textContent = state.mode === "mystery"
    ? "Choose a colour number and reveal the hidden illustration by filling its matching regions."
    : state.mode === "pixel"
      ? "Select a number, then fill matching squares in the pixel grid."
      : "Choose a colour number and fill matching numbered areas in the illustration.";
}

/* =========================================================
   CLASSIC AND MYSTERY COLORING
========================================================= */

function attachRegionEvents() {
  const svg = $("artworkCanvas").querySelector("svg");
  if (!svg) return;

  svg.querySelectorAll("[data-region]").forEach(path => {
    path.addEventListener("click", () => {
      const id = path.dataset.region;
      const item = state.artwork.regions.find(region => region.id === id);

      if (!item) return;

      if (state.tool === "eraser") {
        eraseRegion(id);
        return;
      }

      if (state.selectedColor === null) return;

      if (item.color !== state.selectedColor) {
        showToast(`This area needs color ${item.color}.`);
        path.classList.add("region-selected");
        setTimeout(() => path.classList.remove("region-selected"), 350);
        return;
      }

      fillRegion(id, item);
    });
  });
}

function fillRegion(id, item) {
  const progress = getCurrentProgress();

  if (progress.filled[id] !== undefined) return;

  const color = colors.find(c => c.id === item.color);
  if (!color) return;

  recordUndo();

  progress.filled[id] = color.hex;
  state.progress[state.artwork.id] = progress;

  renderStudio();

  if (getProgressPercent() === 100) {
    showToast("Artwork completed! Beautiful work.");
  } else {
    showToast("Lovely! Keep going.");
  }
}

function eraseRegion(id) {
  const progress = getCurrentProgress();

  if (progress.filled[id] === undefined) return;

  recordUndo();
  delete progress.filled[id];

  state.progress[state.artwork.id] = progress;
  renderStudio();
}

/* =========================================================
   PIXEL COLORING
========================================================= */

function attachPixelEvents() {
  const canvas = $("artworkCanvas").querySelector("canvas");
  if (!canvas) return;

  const data = getPixelData(state.artwork);
  const ctx = canvas.getContext("2d");
  const saved = getCurrentProgress().filled;

  canvas.addEventListener("click", event => {
    const rect = canvas.getBoundingClientRect();

    const x = Math.floor((event.clientX - rect.left) / rect.width * data.width);
    const y = Math.floor((event.clientY - rect.top) / rect.height * data.height);

    if (x < 0 || y < 0 || x >= data.width || y >= data.height) return;

    const index = y * data.width + x;
    const target = data.cells[index];

    if (target === 0) return;

    if (state.tool === "eraser") {
      if (saved[index] === undefined) return;

      recordUndo();
      delete saved[index];
      state.progress[state.artwork.id].filled = saved;
      renderStudio();
      return;
    }

    if (target !== state.selectedColor) {
      showToast(`This square needs color ${target}.`);
      return;
    }

    if (saved[index] !== undefined) return;

    const color = colors.find(c => c.id === target);
    if (!color) return;

    recordUndo();
    saved[index] = color.hex;

    state.progress[state.artwork.id].filled = saved;
    renderStudio();
  });
}

/* =========================================================
   UNDO / REDO
========================================================= */

function recordUndo() {
  state.undo.push(JSON.stringify(getCurrentProgress().filled));

  if (state.undo.length > 50) state.undo.shift();

  state.redo = [];
  updateHistoryButtons();
}

function restoreHistory(source, destination) {
  if (!state.artwork || !source.length) return;

  destination.push(JSON.stringify(getCurrentProgress().filled));

  const previous = source.pop();

  state.progress[state.artwork.id].filled = JSON.parse(previous);
  renderStudio();
  updateHistoryButtons();
}

function undo() {
  restoreHistory(state.undo, state.redo);
}

function redo() {
  restoreHistory(state.redo, state.undo);
}

function updateHistoryButtons() {
  $("undoBtn").disabled = state.undo.length === 0;
  $("redoBtn").disabled = state.redo.length === 0;
}

/* =========================================================
   HINTS AND NEXT COLOR
========================================================= */

function hint() {
  if (!state.artwork) return;

  const colorId = state.selectedColor;

  if (countUnfilled(colorId) === 0) {
    showToast("This color is already complete.");
    return;
  }

  if (state.mode === "pixel") {
    const data = getPixelData(state.artwork);
    const progress = getCurrentProgress();

    const index = data.cells.findIndex((value, i) =>
      value === colorId && progress.filled[i] === undefined
    );

    if (index >= 0) {
      const canvas = $("artworkCanvas").querySelector("canvas");
      const x = index % data.width;
      const y = Math.floor(index / data.width);

      canvas.style.outline = "3px solid var(--accent)";
      canvas.style.outlineOffset = "3px";

      setTimeout(() => {
        canvas.style.outline = "";
        canvas.style.outlineOffset = "";
      }, 1200);

      showToast(`Look near column ${x + 1}, row ${y + 1}.`);
    }
  } else {
    const progress = getCurrentProgress();
    const item = state.artwork.regions.find(region =>
      region.color === colorId && progress.filled[region.id] === undefined
    );

    if (!item) return;

    const path = $("artworkCanvas").querySelector(
      `[data-region="${CSS.escape(item.id)}"]`
    );

    if (path) {
      path.classList.add("region-selected");
      path.scrollIntoView({ block: "nearest", behavior: "smooth" });

      setTimeout(() => path.classList.remove("region-selected"), 1400);
    }

    showToast("Highlighted a matching area.");
  }
}

function nextColor() {
  if (!state.artwork) return;

  const unfinished = state.artwork.colors.find(id => countUnfilled(id) > 0);

  if (unfinished === undefined) {
    showToast("All colors are complete!");
    return;
  }

  state.selectedColor = unfinished;
  renderPalette();
}

/* =========================================================
   TOOLS AND ZOOM
========================================================= */

function updateTools() {
  document.querySelectorAll("[data-tool]").forEach(button => {
    button.classList.toggle("active", button.dataset.tool === state.tool);
  });
}

function updateZoom() {
  $("artworkCanvas").style.transform = `scale(${state.zoom / 100})`;
  $("zoomLabel").textContent = `${state.zoom}%`;
}

function setZoom(amount) {
  state.zoom = Math.max(60, Math.min(160, amount));
  updateZoom();
}

function resetArtwork() {
  if (!state.artwork) return;

  if (!confirm("Reset this artwork? Your coloring progress will be erased.")) {
    return;
  }

  recordUndo();

  state.progress[state.artwork.id] = {
    filled: {},
    percent: 0,
    updated: Date.now()
  };

  renderStudio();
  showToast("Artwork reset.");
}

/* =========================================================
   EXPORT PNG
========================================================= */

function exportArtwork() {
  if (!state.artwork) return;

  if (state.mode === "pixel") {
    const source = makePixelCanvas(state.artwork);
    downloadCanvas(source, state.artwork.id);
    return;
  }

  const svg = makeSVG(
    state.artwork,
    false,
    getCurrentProgress().filled
  );

  const clone = svg.cloneNode(true);

  clone.querySelectorAll(".region-label").forEach(label => label.remove());

  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", "1200");
  clone.setAttribute("height", "1200");

  const serialized = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([serialized], {
    type: "image/svg+xml;charset=utf-8"
  });

  const url = URL.createObjectURL(blob);
  const image = new Image();

  image.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 1200;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, 1200, 1200);

    URL.revokeObjectURL(url);
    downloadCanvas(canvas, state.artwork.id);
  };

  image.onerror = () => {
    URL.revokeObjectURL(url);
    showToast("Export failed. Please try again.");
  };

  image.src = url;
}

function downloadCanvas(canvas, name) {
  canvas.toBlob(blob => {
    if (!blob) {
      showToast("Could not export this artwork.");
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `color-studio-${name}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    showToast("Your PNG is ready!");
  }, "image/png");
}

/* =========================================================
   FILTERS
========================================================= */

function setCategory(category) {
  state.category = category;

  document.querySelectorAll("[data-category]").forEach(button => {
    button.classList.toggle("active", button.dataset.category === category);
  });

  renderGallery();
}

function setDifficulty(difficulty) {
  state.difficulty = difficulty;

  document.querySelectorAll("[data-difficulty]").forEach(button => {
    button.classList.toggle("active", button.dataset.difficulty === difficulty);
  });

  renderGallery();
}

function clearFilters() {
  state.search = "";
  state.category = "all";
  state.difficulty = "all";
  state.favoritesOnly = false;

  $("searchInput").value = "";
  $("favoritesFilter").classList.remove("active");

  setCategory("all");
  setDifficulty("all");
  renderGallery();
}

/* =========================================================
   EVENTS
========================================================= */

function bindEvents() {
  document.querySelectorAll(".mode-card").forEach(button => {
    button.addEventListener("click", () => setMode(button.dataset.mode));
  });

  document.querySelectorAll("[data-category]").forEach(button => {
    button.addEventListener("click", () => setCategory(button.dataset.category));
  });

  document.querySelectorAll("[data-difficulty]").forEach(button => {
    button.addEventListener("click", () => setDifficulty(button.dataset.difficulty));
  });

  $("searchInput").addEventListener("input", event => {
    state.search = event.target.value.trim();
    renderGallery();
  });

  $("favoritesFilter").addEventListener("click", () => {
    state.favoritesOnly = !state.favoritesOnly;
    $("favoritesFilter").classList.toggle("active", state.favoritesOnly);
    renderGallery();
  });

  $("clearFiltersBtn").addEventListener("click", clearFilters);

  $("themeToggle").addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    setTheme();
  });

  $("backBtn").addEventListener("click", closeArtwork);
  $("backToGalleryBtn").addEventListener("click", closeArtwork);

  $("undoBtn").addEventListener("click", undo);
  $("redoBtn").addEventListener("click", redo);
  $("hintBtn").addEventListener("click", hint);
  $("nextColorBtn").addEventListener("click", nextColor);

  $("zoomInBtn").addEventListener("click", () => setZoom(state.zoom + 10));
  $("zoomOutBtn").addEventListener("click", () => setZoom(state.zoom - 10));

  $("resetBtn").addEventListener("click", resetArtwork);
  $("exportBtn").addEventListener("click", exportArtwork);

  $("showNumbers").addEventListener("change", event => {
    state.showNumbers = event.target.checked;
    renderArtwork();
  });

  $("showGrid").addEventListener("change", event => {
    state.showGrid = event.target.checked;
    renderArtwork();
  });

  document.querySelectorAll("[data-tool]").forEach(button => {
    button.addEventListener("click", () => {
      state.tool = button.dataset.tool;
      updateTools();
    });
  });

  document.addEventListener("keydown", event => {
    if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
      event.preventDefault();
      $("searchInput").focus();
    }

    if (event.key === "Escape" && state.artwork) {
      closeArtwork();
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
      event.preventDefault();
      redo();
    }
  });

  window.addEventListener("beforeunload", saveArtworkProgress);
}

/* =========================================================
   STARTUP
========================================================= */

function initialize() {
  loadStorage();
  setTheme();
  bindEvents();

  state.showNumbers = true;
  state.showGrid = true;

  setMode("classic");
  renderGallery();
  updateHistoryButtons();
}

initialize();
