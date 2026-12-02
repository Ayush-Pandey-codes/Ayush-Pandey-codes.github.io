
(() => {
  "use strict";

  const arena = document.getElementById("arenaSurface");
  const localButton = document.getElementById("localMode");
  const aiButton = document.getElementById("aiMode");
  const onlineButton = document.getElementById("onlineMode");
  const status = document.getElementById("gameStatus");

  if (!arena || !localButton || !status) return;

  // Avoid creating multiple game canvases.
  const existingCanvas = document.getElementById("gameCanvas");
  if (existingCanvas) existingCanvas.remove();

  const canvas = document.createElement("canvas");
  canvas.id = "gameCanvas";
  canvas.style.cssText = `
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 2;
    touch-action: none;
    cursor: crosshair;
  `;

  arena.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // --------------------------------------------------
  // GAME SETTINGS
  // --------------------------------------------------

  const WIDTH = 900;
  const HEIGHT = 310;

  const PEN_LENGTH = 92;
  const PEN_RADIUS = 12;

  const MAX_POWER = 15;
  const MIN_PULL = 8;

  const FRICTION = 0.985;
  const ROTATION_FRICTION = 0.982;
  const STOP_SPEED = 0.12;
  const STOP_ROTATION = 0.002;

  const WIN_SCORE = 3;
  const MAX_ROUNDS = 5;

  const PLAYER_COLORS = ["#248ee8", "#e34c4c"];
  const PLAYER_NAMES = ["PLAYER 1", "PLAYER 2"];

  // --------------------------------------------------
  // GAME STATE
  // --------------------------------------------------

  let pens = [];

  let scores = [0, 0];
  let roundNumber = 1;
  let activePlayer = 0;

  let dragging = false;
  let dragPosition = null;
  let grabOffset = null;

  let gameStarted = false;
  let gameOver = false;
  let roundOver = false;
  let moving = false;

  let winner = null;

  let animationId = null;
  let lastTime = 0;

  let knockoutTimer = 0;
  let knockoutPen = null;

  let slowMotion = 1;
  let roundMessage = "";

  // --------------------------------------------------
  // PEN CREATION
  // --------------------------------------------------

  function createPen(player, x, y) {
    return {
      player,
      name: PLAYER_NAMES[player],
      color: PLAYER_COLORS[player],

      x,
      y,

      vx: 0,
      vy: 0,

      angle: player === 0 ? 0 : Math.PI,
      angularVelocity: 0,

      alive: true,
      trail: [],

      mass: 1,
      inertia: 1
    };
  }

  function createRoundPens() {
    pens = [
      createPen(0, WIDTH * 0.27, HEIGHT * 0.5),
      createPen(1, WIDTH * 0.73, HEIGHT * 0.5)
    ];
  }

  // --------------------------------------------------
  // GAME START AND ROUND MANAGEMENT
  // --------------------------------------------------

  function startGame() {
    cancelAnimationFrame(animationId);

    scores = [0, 0];
    roundNumber = 1;

    // Player 1 starts the first round.
    activePlayer = 0;

    gameOver = false;
    roundOver = false;
    winner = null;

    startRound();
  }

  function startRound() {
    cancelAnimationFrame(animationId);

    createRoundPens();

    dragging = false;
    dragPosition = null;
    grabOffset = null;

    moving = false;
    gameOver = false;
    roundOver = false;

    knockoutTimer = 0;
    knockoutPen = null;
    slowMotion = 1;

    lastTime = 0;

    gameStarted = true;

    roundMessage = `ROUND ${roundNumber}`;

    showMessage(
      `${PLAYER_NAMES[activePlayer]}'S TURN — ROUND ${roundNumber}`
    );

    resizeCanvas();
    draw();
  }

  function finishRound(losingPen) {
    if (roundOver || gameOver) return;

    roundOver = true;
    moving = false;

    losingPen.alive = false;
    losingPen.vx = 0;
    losingPen.vy = 0;
    losingPen.angularVelocity = 0;

    const roundWinner = losingPen.player === 0 ? 1 : 0;

    scores[roundWinner]++;

    roundMessage = `${PLAYER_NAMES[roundWinner]} WINS ROUND ${roundNumber}`;

    if (scores[roundWinner] >= WIN_SCORE) {
      winner = PLAYER_NAMES[roundWinner];
      gameOver = true;

      showMessage(`${winner} WINS THE MATCH!`);
    } else {
      showMessage(
        `${roundMessage} — NEXT ROUND STARTING...`
      );

      // The next round begins after the knockout display.
      window.setTimeout(() => {
        if (!gameStarted || gameOver) return;

        roundNumber++;

        // Alternate the starting player each round.
        activePlayer = roundNumber % 2 === 0 ? 1 : 0;

        startRound();
      }, 1800);
    }

    draw();
  }

  function showMessage(message) {
    status.textContent = message;
  }

  // --------------------------------------------------
  // CANVAS SIZE AND POINTER POSITION
  // --------------------------------------------------

  function resizeCanvas() {
    const rect = arena.getBoundingClientRect();

    if (!rect.width || !rect.height) return;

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
    return pens.find(
      pen => pen.player === activePlayer && pen.alive
    );
  }

  // --------------------------------------------------
  // INPUT: DRAG AND FLICK
  // --------------------------------------------------

  function pointerDown(event) {
    if (
      !gameStarted ||
      gameOver ||
      roundOver ||
      moving ||
      knockoutPen
    ) return;

    const pen = getActivePen();
    if (!pen) return;

    const pointer = pointerPosition(event);

    // Allow grabbing anywhere near the pen body.
    if (distance(pointer, pen) > 65) return;

    dragging = true;
    dragPosition = pointer;

    // Record where the player grabbed the pen.
    // This controls the amount of spin.
    grabOffset = {
      x: pointer.x - pen.x,
      y: pointer.y - pen.y
    };

    canvas.setPointerCapture(event.pointerId);

    draw();
  }

  function pointerMove(event) {
    if (!dragging) return;

    dragPosition = pointerPosition(event);
    draw();
  }

  function pointerUp() {
    if (
      !dragging ||
      !gameStarted ||
      gameOver ||
      roundOver
    ) return;

    dragging = false;

    const pen = getActivePen();

    if (!pen || !dragPosition) {
      dragPosition = null;
      grabOffset = null;
      draw();
      return;
    }

    const dx = pen.x - dragPosition.x;
    const dy = pen.y - dragPosition.y;

    const pullDistance = Math.hypot(dx, dy);

    dragPosition = null;

    if (pullDistance < MIN_PULL) {
      grabOffset = null;
      draw();
      return;
    }

    const power = Math.min(
      pullDistance / 7,
      MAX_POWER
    );

    const angle = Math.atan2(dy, dx);

    // Linear velocity.
    pen.vx = Math.cos(angle) * power;
    pen.vy = Math.sin(angle) * power;

    // Off-centre grabs create more spin.
    if (grabOffset) {
      const offsetX = grabOffset.x;
      const offsetY = grabOffset.y;

      const torque =
        offsetX * Math.sin(angle) -
        offsetY * Math.cos(angle);

      pen.angularVelocity = Math.max(
        -0.18,
        Math.min(0.18, torque * power * 0.0007)
      );
    }

    grabOffset = null;

    showMessage(`${pen.name} FLICKED!`);

    moving = true;
    lastTime = 0;

    cancelAnimationFrame(animationId);
    animationId = requestAnimationFrame(update);
  }

  // --------------------------------------------------
  // PEN DRAWING
  // --------------------------------------------------

  function drawPen(pen) {
    if (!pen.alive) return;

    ctx.save();

    ctx.translate(pen.x, pen.y);
    ctx.rotate(pen.angle);

    // Shadow.
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.beginPath();
    ctx.ellipse(
      2,
      5,
      PEN_LENGTH / 2,
      13,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Main pen body.
    const gradient = ctx.createLinearGradient(
      0,
      -PEN_RADIUS,
      0,
      PEN_RADIUS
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

    // Metallic tip.
    ctx.fillStyle = "#bfc4ca";
    ctx.beginPath();
    ctx.moveTo(-PEN_LENGTH / 2 - 11, 0);
    ctx.lineTo(-PEN_LENGTH / 2 + 5, -4);
    ctx.lineTo(-PEN_LENGTH / 2 + 5, 4);
    ctx.closePath();
    ctx.fill();

    // Pen cap.
    ctx.fillStyle = "#d7dce0";
    ctx.fillRect(
      PEN_LENGTH / 2 - 8,
      -PEN_RADIUS / 2,
      8,
      PEN_RADIUS
    );

    // Metallic clip.
    ctx.strokeStyle = "#d8d8d8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, -PEN_RADIUS / 2);
    ctx.lineTo(22, -PEN_RADIUS / 2 - 7);
    ctx.lineTo(35, -PEN_RADIUS / 2 - 7);
    ctx.stroke();

    // Body highlight.
    ctx.strokeStyle = "rgba(255,255,255,.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-30, -3);
    ctx.lineTo(35, -3);
    ctx.stroke();

    ctx.restore();

    // Player label.
    ctx.fillStyle = "rgba(255,255,255,.85)";
    ctx.font = "bold 10px Arial";
    ctx.textAlign = "center";
    ctx.fillText(pen.name, pen.x, pen.y - 27);
  }

  // --------------------------------------------------
  // TRAJECTORY PREVIEW
  // --------------------------------------------------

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

  // --------------------------------------------------
  // SCOREBOARD
  // --------------------------------------------------

  function drawScoreboard() {
    ctx.save();

    ctx.textAlign = "center";

    ctx.fillStyle = "rgba(0,0,0,.45)";
    ctx.beginPath();
    ctx.roundRect(
      WIDTH / 2 - 125,
      12,
      250,
      42,
      10
    );
    ctx.fill();

    ctx.font = "bold 13px Arial";

    ctx.fillStyle = PLAYER_COLORS[0];
    ctx.fillText(PLAYER_NAMES[0], WIDTH / 2 - 73, 29);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 18px Arial";
    ctx.fillText(
      `${scores[0]}  -  ${scores[1]}`,
      WIDTH / 2,
      44
    );

    ctx.fillStyle = PLAYER_COLORS[1];
    ctx.font = "bold 13px Arial";
    ctx.fillText(PLAYER_NAMES[1], WIDTH / 2 + 73, 29);

    ctx.fillStyle = "rgba(255,255,255,.8)";
    ctx.font = "11px Arial";
    ctx.fillText(
      `ROUND ${roundNumber} / ${MAX_ROUNDS}`,
      WIDTH / 2,
      70
    );

    ctx.restore();
  }

  // --------------------------------------------------
  // MAIN DRAW FUNCTION
  // --------------------------------------------------

  function draw() {
    if (!ctx) return;

    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    // Trails.
    for (const pen of pens) {
      for (const point of pen.trail) {
        ctx.fillStyle = `rgba(255,255,255,${point.alpha})`;

        ctx.beginPath();
        ctx.arc(point.x, point.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      drawPen(pen);
    }

    drawScoreboard();

    if (dragging) {
      drawTrajectory();
    }

    // Round or match overlay.
    if (roundOver || gameOver) {
      ctx.fillStyle = "rgba(0,0,0,.52)";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe1a6";
      ctx.font = "bold 30px Arial";

      ctx.fillText(
        gameOver ? `${winner} WINS!` : roundMessage,
        WIDTH / 2,
        HEIGHT / 2 - 5
      );

      ctx.fillStyle = "#ffffff";
      ctx.font = "14px Arial";

      ctx.fillText(
        gameOver
          ? "Select Local Battle to play again"
          : `SCORE ${scores[0]} - ${scores[1]}`,
        WIDTH / 2,
        HEIGHT / 2 + 27
      );
    }

    ctx.restore();
  }

  // --------------------------------------------------
  // COLLISION PHYSICS
  // --------------------------------------------------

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

    // Separate overlapping pens.
    const overlap = minimumDistance - dist;

    a.x -= nx * overlap / 2;
    a.y -= ny * overlap / 2;

    b.x += nx * overlap / 2;
    b.y += ny * overlap / 2;

    // Relative velocity along collision direction.
    const relativeVelocity =
      (b.vx - a.vx) * nx +
      (b.vy - a.vy) * ny;

    if (relativeVelocity >= 0) return;

    const restitution = 0.72;

    const impulse =
      -(1 + restitution) *
      relativeVelocity /
      (1 / a.mass + 1 / b.mass);

    // Transfer momentum.
    a.vx -= impulse * nx / a.mass;
    a.vy -= impulse * ny / a.mass;

    b.vx += impulse * nx / b.mass;
    b.vy += impulse * ny / b.mass;

    // Add a small amount of rotational response.
    const tangentX = -ny;
    const tangentY = nx;

    const tangentialSpeed =
      (b.vx - a.vx) * tangentX +
      (b.vy - a.vy) * tangentY;

    const spinImpulse = tangentialSpeed * 0.012;

    a.angularVelocity -= spinImpulse;
    b.angularVelocity += spinImpulse;

    // Small energy loss.
    a.vx *= 0.96;
    a.vy *= 0.96;

    b.vx *= 0.96;
    b.vy *= 0.96;
  }

  // --------------------------------------------------
  // ELIMINATION
  // --------------------------------------------------

  function isOutsideDesk(pen) {
    // The pen is eliminated when its CENTER
    // moves beyond the desk edge.
    return (
      pen.x < 0 ||
      pen.x > WIDTH ||
      pen.y < 0 ||
      pen.y > HEIGHT
    );
  }

  function checkElimination() {
    if (knockoutPen || roundOver || gameOver) return;

    const eliminated = pens.find(
      pen => pen.alive && isOutsideDesk(pen)
    );

    if (!eliminated) return;

    // Trigger a short slow-motion knockout.
    knockoutPen = eliminated;
    knockoutTimer = 0.45;
    slowMotion = 0.25;

    showMessage(`${eliminated.name} IS OUT!`);
  }

  // --------------------------------------------------
  // TURN MANAGEMENT
  // --------------------------------------------------

  function switchTurn() {
    if (roundOver || gameOver) return;

    const nextPlayer = activePlayer === 0 ? 1 : 0;

    const nextPen = pens.find(
      pen => pen.player === nextPlayer && pen.alive
    );

    if (!nextPen) {
      const survivingPen = pens.find(pen => pen.alive);

      if (survivingPen) {
        finishRound(
          pens.find(pen => !pen.alive) || nextPen
        );
      }

      return;
    }

    activePlayer = nextPlayer;

    showMessage(`${nextPen.name}'S TURN`);
  }

  // --------------------------------------------------
  // PHYSICS UPDATE
  // --------------------------------------------------

  function updatePhysics(delta) {
    const step = Math.min(delta / 16.67, 2);

    // Slow down the entire simulation during a knockout.
    const timeStep = step * slowMotion;

    for (const pen of pens) {
      if (!pen.alive) continue;

      pen.x += pen.vx * timeStep;
      pen.y += pen.vy * timeStep;

      // Apply rotation.
      pen.angle += pen.angularVelocity * timeStep;

      // Linear friction.
      pen.vx *= Math.pow(FRICTION, timeStep);
      pen.vy *= Math.pow(FRICTION, timeStep);

      // Rotational friction.
      pen.angularVelocity *= Math.pow(
        ROTATION_FRICTION,
        timeStep
      );

      // Movement trail.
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
    }

    handleCollisions();
    checkElimination();

    // Finish the slow-motion knockout.
    if (knockoutPen) {
      knockoutTimer -= delta / 1000;

      if (knockoutTimer <= 0) {
        const eliminated = knockoutPen;

        knockoutPen = null;
        slowMotion = 1;

        finishRound(eliminated);
      }

      return;
    }

    const stillMoving = pens.some(pen =>
      pen.alive &&
      (
        Math.hypot(pen.vx, pen.vy) > STOP_SPEED ||
        Math.abs(pen.angularVelocity) > STOP_ROTATION
      )
    );

    if (!stillMoving && !roundOver && !gameOver) {
      for (const pen of pens) {
        pen.vx = 0;
        pen.vy = 0;
        pen.angularVelocity = 0;
      }

      moving = false;
      switchTurn();
    }
  }

  // --------------------------------------------------
  // ANIMATION LOOP
  // --------------------------------------------------

  function update(timestamp) {
    if (!moving || gameOver || roundOver) {
      draw();
      return;
    }

    const delta = lastTime
      ? Math.min(timestamp - lastTime, 40)
      : 16.67;

    lastTime = timestamp;

    updatePhysics(delta);
    draw();

    if (moving && !gameOver && !roundOver) {
      animationId = requestAnimationFrame(update);
    }
  }

  // --------------------------------------------------
  // BUTTONS AND EVENTS
  // --------------------------------------------------

  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointermove", pointerMove);
  canvas.addEventListener("pointerup", pointerUp);
  canvas.addEventListener("pointercancel", pointerUp);

  localButton.addEventListener("click", startGame);

  if (aiButton) {
    aiButton.addEventListener("click", () => {
      showMessage("AI MODE IS COMING SOON");
    });
  }

  if (onlineButton) {
    onlineButton.addEventListener("click", () => {
      showMessage("ONLINE MODE IS COMING SOON");
    });
  }

  window.addEventListener("resize", resizeCanvas);

  // --------------------------------------------------
  // INITIALISE
  // --------------------------------------------------

  resizeCanvas();
  draw();

})();
