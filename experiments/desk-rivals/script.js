
(() => {
  "use strict";

  const arena = document.getElementById("arenaSurface");
  const localButton = document.getElementById("localMode");
  const aiButton = document.getElementById("aiMode");
  const onlineButton = document.getElementById("onlineMode");
  const status = document.getElementById("gameStatus");

  if (!arena || !localButton || !status) return;

  const canvas = document.createElement("canvas");
  canvas.id = "gameCanvas";
  canvas.style.cssText = `
    position:absolute;
    inset:0;
    width:100%;
    height:100%;
    z-index:2;
    touch-action:none;
    cursor:crosshair;
  `;

  arena.appendChild(canvas);

  const ctx = canvas.getContext("2d");

  const WIDTH = 900;
  const HEIGHT = 310;
  const PEN_LENGTH = 92;
  const PEN_RADIUS = 12;
  const MAX_POWER = 15;
  const FRICTION = 0.985;
  const STOP_SPEED = 0.12;

  let pens = [];
  let activePlayer = 0;
  let dragging = false;
  let dragPosition = null;
  let gameStarted = false;
  let gameOver = false;
  let moving = false;
  let animationId = null;
  let lastTime = 0;
  let winner = null;

  function createPen(player, x, y, color, name) {
    return {
      player,
      x,
      y,
      vx: 0,
      vy: 0,
      angle: player === 0 ? 0 : Math.PI,
      color,
      name,
      alive: true,
      trail: []
    };
  }

  function resetGame() {
    pens = [
      createPen(0, WIDTH * 0.27, HEIGHT * 0.5, "#248ee8", "PLAYER 1"),
      createPen(1, WIDTH * 0.73, HEIGHT * 0.5, "#e34c4c", "PLAYER 2")
    ];

    activePlayer = 0;
    dragging = false;
    dragPosition = null;
    gameOver = false;
    moving = false;
    winner = null;
    gameStarted = true;

    status.textContent = "PLAYER 1'S TURN";
    status.style.color = "#8bc59b";

    draw();
  }

  function resizeCanvas() {
    const rect = arena.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    ctx.setTransform(
      canvas.width / WIDTH,
      0,
      0,
      canvas.height / HEIGHT,
      0,
      0
    );

    draw();
  }

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();

    return {
      x: (event.clientX - rect.left) / rect.width * WIDTH,
      y: (event.clientY - rect.top) / rect.height * HEIGHT
    };
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function getActivePen() {
    return pens.find(pen => pen.player === activePlayer && pen.alive);
  }

  function startGame() {
    cancelAnimationFrame(animationId);
    resetGame();
    resizeCanvas();
  }

  function showMessage(message) {
    status.textContent = message;
  }

  function pointerDown(event) {
    if (!gameStarted || gameOver || moving) return;

    const pen = getActivePen();
    if (!pen) return;

    const pointer = pointerPosition(event);

    if (distance(pointer, pen) > 65) return;

    dragging = true;
    dragPosition = pointer;
    canvas.setPointerCapture(event.pointerId);
    draw();
  }

  function pointerMove(event) {
    if (!dragging) return;

    dragPosition = pointerPosition(event);
    draw();
  }

  function pointerUp() {
    if (!dragging || !gameStarted || gameOver) return;

    dragging = false;

    const pen = getActivePen();

    if (!pen || !dragPosition) {
      dragPosition = null;
      draw();
      return;
    }

    const dx = pen.x - dragPosition.x;
    const dy = pen.y - dragPosition.y;
    const pullDistance = Math.hypot(dx, dy);

    dragPosition = null;

    if (pullDistance < 8) {
      draw();
      return;
    }

    const power = Math.min(pullDistance / 7, MAX_POWER);
    const angle = Math.atan2(dy, dx);

    pen.vx = Math.cos(angle) * power;
    pen.vy = Math.sin(angle) * power;

    showMessage("PEN FLICKED!");
    moving = true;

    update();
  }

  function drawPen(pen) {
    if (!pen.alive) return;

    ctx.save();
    ctx.translate(pen.x, pen.y);
    ctx.rotate(pen.angle);

    // Pen shadow
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.beginPath();
    ctx.ellipse(2, 5, PEN_LENGTH / 2, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main pen body
    const gradient = ctx.createLinearGradient(
      0, -PEN_RADIUS, 0, PEN_RADIUS
    );

    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.18, pen.color);
    gradient.addColorStop(0.65, pen.color);
    gradient.addColorStop(1, "#171717");

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(
      -PEN_LENGTH / 2,
      -PEN_RADIUS / 2,
      PEN_LENGTH,
      PEN_RADIUS,
      5
    );
    ctx.fill();

    // Metallic tip
    ctx.fillStyle = "#bfc4ca";
    ctx.beginPath();
    ctx.moveTo(-PEN_LENGTH / 2 - 11, 0);
    ctx.lineTo(-PEN_LENGTH / 2 + 5, -4);
    ctx.lineTo(-PEN_LENGTH / 2 + 5, 4);
    ctx.closePath();
    ctx.fill();

    // Pen cap
    ctx.fillStyle = "#d7dce0";
    ctx.fillRect(PEN_LENGTH / 2 - 8, -PEN_RADIUS / 2, 8, PEN_RADIUS);

    // Metallic clip
    ctx.strokeStyle = "#d8d8d8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, -PEN_RADIUS / 2);
    ctx.lineTo(22, -PEN_RADIUS / 2 - 7);
    ctx.lineTo(35, -PEN_RADIUS / 2 - 7);
    ctx.stroke();

    // Body highlight
    ctx.strokeStyle = "rgba(255,255,255,.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-30, -3);
    ctx.lineTo(35, -3);
    ctx.stroke();

    ctx.restore();

    // Player label
    ctx.fillStyle = "rgba(255,255,255,.8)";
    ctx.font = "bold 10px Arial";
    ctx.textAlign = "center";
    ctx.fillText(pen.name, pen.x, pen.y - 27);
  }

  function drawTrajectory() {
    if (!dragging || !dragPosition) return;

    const pen = getActivePen();
    if (!pen) return;

    const dx = pen.x - dragPosition.x;
    const dy = pen.y - dragPosition.y;
    const length = Math.hypot(dx, dy);

    if (length < 5) return;

    const power = Math.min(length / 7, MAX_POWER);
    const angle = Math.atan2(dy, dx);

    const endX = pen.x + Math.cos(angle) * power * 12;
    const endY = pen.y + Math.sin(angle) * power * 12;

    ctx.save();

    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = "rgba(255,235,195,.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pen.x, pen.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = "#ffe1a6";
    ctx.beginPath();
    ctx.arc(endX, endY, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px Arial";
    ctx.textAlign = "left";
    ctx.fillText(
      `POWER ${Math.round(power / MAX_POWER * 100)}%`,
      pen.x + 30,
      pen.y + 35
    );

    ctx.restore();
  }

  function draw() {
    if (!ctx) return;

    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    for (const pen of pens) {
      for (const point of pen.trail) {
        ctx.fillStyle = `rgba(255,255,255,${point.alpha})`;
        ctx.beginPath();
        ctx.arc(point.x, point.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      drawPen(pen);
    }

    if (dragging) drawTrajectory();

    if (gameOver) {
      ctx.fillStyle = "rgba(0,0,0,.48)";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe1a6";
      ctx.font = "bold 32px Arial";
      ctx.fillText(`${winner} WINS!`, WIDTH / 2, HEIGHT / 2 - 5);

      ctx.fillStyle = "#ffffff";
      ctx.font = "14px Arial";
      ctx.fillText("Select Local Battle to play again", WIDTH / 2, HEIGHT / 2 + 27);
    }
  }

  function handleCollisions() {
    if (pens.length < 2) return;

    const a = pens[0];
    const b = pens[1];

    if (!a.alive || !b.alive) return;

    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    const minimumDistance = 35;

    if (dist >= minimumDistance || dist === 0) return;

    const nx = dx / dist;
    const ny = dy / dist;

    const overlap = minimumDistance - dist;

    a.x -= nx * overlap / 2;
    a.y -= ny * overlap / 2;
    b.x += nx * overlap / 2;
    b.y += ny * overlap / 2;

    const relativeVelocity =
      (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;

    if (relativeVelocity < 0) {
      const impulse = relativeVelocity * 1.65;

      a.vx += impulse * nx;
      a.vy += impulse * ny;
      b.vx -= impulse * nx;
      b.vy -= impulse * ny;

      a.vx *= 0.85;
      a.vy *= 0.85;
      b.vx *= 0.85;
      b.vy *= 0.85;
    }
  }

  function eliminatePen(pen) {
    pen.alive = false;
    pen.vx = 0;
    pen.vy = 0;
    pen.trail = [];

    const survivor = pens.find(
      item => item.alive && item.player !== pen.player
    );

    if (survivor) {
      winner = survivor.name;
      gameOver = true;
      moving = false;
      showMessage(`${winner} WINS!`);
    }
  }

  function switchTurn() {
    const nextPlayer = activePlayer === 0 ? 1 : 0;
    const nextPen = pens.find(
      pen => pen.player === nextPlayer && pen.alive
    );

    if (!nextPen) {
      const survivingPen = pens.find(pen => pen.alive);
      if (survivingPen) {
        winner = survivingPen.name;
        gameOver = true;
        showMessage(`${winner} WINS!`);
      }
      return;
    }

    activePlayer = nextPlayer;
    showMessage(`${nextPen.name}'S TURN`);
  }

  function updatePhysics(delta) {
    const step = Math.min(delta / 16.67, 2);

    for (const pen of pens) {
      if (!pen.alive) continue;

      pen.x += pen.vx * step;
      pen.y += pen.vy * step;

      pen.angle += (pen.vx * 0.002 + pen.vy * 0.001) * step;

      pen.vx *= Math.pow(FRICTION, step);
      pen.vy *= Math.pow(FRICTION, step);

      if (Math.hypot(pen.vx, pen.vy) > 0.2) {
        pen.trail.push({
          x: pen.x,
          y: pen.y,
          alpha: 0.35
        });
      }

      pen.trail = pen.trail.slice(-18);

      for (const point of pen.trail) {
        point.alpha *= 0.94;
      }

      const outside =
        pen.x < -PEN_LENGTH / 2 ||
        pen.x > WIDTH + PEN_LENGTH / 2 ||
        pen.y < -PEN_LENGTH / 2 ||
        pen.y > HEIGHT + PEN_LENGTH / 2;

      if (outside) eliminatePen(pen);
    }

    handleCollisions();

    const stillMoving = pens.some(pen =>
      pen.alive && Math.hypot(pen.vx, pen.vy) > STOP_SPEED
    );

    if (!stillMoving && !gameOver) {
      for (const pen of pens) {
        pen.vx = 0;
        pen.vy = 0;
      }

      moving = false;
      switchTurn();
    }
  }

  function update(timestamp) {
    if (!moving || gameOver) {
      draw();
      return;
    }

    const delta = lastTime ? timestamp - lastTime : 16.67;
    lastTime = timestamp;

    updatePhysics(delta);
    draw();

    if (moving && !gameOver) {
      animationId = requestAnimationFrame(update);
    }
  }

  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointermove", pointerMove);
  canvas.addEventListener("pointerup", pointerUp);
  canvas.addEventListener("pointercancel", pointerUp);

  localButton.addEventListener("click", startGame);

  aiButton.addEventListener("click", () => {
    showMessage("AI MODE IS COMING SOON");
  });

  onlineButton.addEventListener("click", () => {
    showMessage("ONLINE MODE IS COMING SOON");
  });

  window.addEventListener("resize", resizeCanvas);

  resizeCanvas();
})();
