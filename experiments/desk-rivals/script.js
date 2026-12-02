
(() => {
  "use strict";

  const arena = document.getElementById("arenaSurface");
  const localButton = document.getElementById("localMode");
  const aiButton = document.getElementById("aiMode");
  const onlineButton = document.getElementById("onlineMode");
  const status = document.getElementById("gameStatus");

  if (!arena || !localButton || !status) return;

  const oldCanvas = document.getElementById("gameCanvas");
  if (oldCanvas) oldCanvas.remove();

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
  // SETTINGS
  // --------------------------------------------------

  const WIDTH = 900;
  const HEIGHT = 310;

  const PEN_LENGTH = 92;
  const PEN_WIDTH = 12;
  const HALF_LENGTH = PEN_LENGTH / 2;
  const HALF_WIDTH = PEN_WIDTH / 2;

  const MAX_POWER = 15;
  const MIN_PULL = 8;

  const FRICTION = 0.985;
  const ROTATION_FRICTION = 0.982;

  const STOP_SPEED = 0.12;
  const STOP_ROTATION = 0.002;

  const RESTITUTION = 0.78;
  const SURFACE_FRICTION = 0.24;
  const POSITION_CORRECTION = 0.78;

  const WIN_SCORE = 3;
  const MAX_ROUNDS = 5;

  const PLAYER_COLORS = ["#248ee8", "#e34c4c"];
  const PLAYER_NAMES = ["PLAYER 1", "PLAYER 2"];

  // --------------------------------------------------
  // STATE
  // --------------------------------------------------

  let pens = [];
  let scores = [0, 0];

  let roundNumber = 1;
  let activePlayer = 0;

  let dragging = false;
  let dragPosition = null;
  let grabOffset = null;
  let activePointerId = null;

  let gameStarted = false;
  let gameOver = false;
  let roundOver = false;
  let moving = false;

  let winner = null;

  let animationId = null;
  let lastTime = 0;
  let roundTransitionTimer = null;

  let knockoutTimer = 0;
  let knockoutPen = null;
  let slowMotion = 1;

  let roundMessage = "";

  // --------------------------------------------------
  // PEN CREATION
  // --------------------------------------------------

  function createPen(player, x, y) {
    const mass = 1;

    // Approximate moment of inertia of a rectangular pen.
    const inertia =
      mass * (PEN_LENGTH ** 2 + PEN_WIDTH ** 2) / 12;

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

      mass,
      inertia
    };
  }

  function createRoundPens() {
    pens = [
      createPen(0, WIDTH * 0.27, HEIGHT * 0.5),
      createPen(1, WIDTH * 0.73, HEIGHT * 0.5)
    ];
  }

  // --------------------------------------------------
  // GAME AND ROUND MANAGEMENT
  // --------------------------------------------------

  function showMessage(message) {
    status.textContent = message;
  }

  function startGame() {
    cancelAnimationFrame(animationId);
    window.clearTimeout(roundTransitionTimer);

    scores = [0, 0];
    roundNumber = 1;
    activePlayer = 0;

    gameStarted = true;
    gameOver = false;
    roundOver = false;
    winner = null;

    startRound();
  }

  function startRound() {
    cancelAnimationFrame(animationId);
    window.clearTimeout(roundTransitionTimer);

    createRoundPens();

    dragging = false;
    dragPosition = null;
    grabOffset = null;
    activePointerId = null;

    moving = false;
    gameOver = false;
    roundOver = false;

    knockoutTimer = 0;
    knockoutPen = null;
    slowMotion = 1;

    lastTime = 0;

    roundMessage = `ROUND ${roundNumber}`;

    showMessage(
      `${PLAYER_NAMES[activePlayer]}'S TURN — ROUND ${roundNumber}`
    );

    resizeCanvas();
    draw();
  }

  function finishRound(losingPen) {
    if (roundOver || gameOver || !losingPen) return;

    roundOver = true;
    moving = false;
    dragging = false;

    losingPen.alive = false;
    losingPen.vx = 0;
    losingPen.vy = 0;
    losingPen.angularVelocity = 0;

    const roundWinner = losingPen.player === 0 ? 1 : 0;

    scores[roundWinner]++;

    roundMessage =
      `${PLAYER_NAMES[roundWinner]} WINS ROUND ${roundNumber}`;

    if (scores[roundWinner] >= WIN_SCORE) {
      winner = PLAYER_NAMES[roundWinner];
      gameOver = true;

      showMessage(`${winner} WINS THE MATCH!`);
    } else {
      showMessage(`${roundMessage} — NEXT ROUND SOON`);

      roundTransitionTimer = window.setTimeout(() => {
        if (!gameStarted || gameOver) return;

        roundNumber++;

        // Alternate the first player in each round.
        activePlayer = roundNumber % 2 === 0 ? 1 : 0;

        startRound();
      }, 1800);
    }

    draw();
  }

  // --------------------------------------------------
  // CANVAS AND POINTER HELPERS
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

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function dot(ax, ay, bx, by) {
    return ax * bx + ay * by;
  }

  function cross(ax, ay, bx, by) {
    return ax * by - ay * bx;
  }

  // --------------------------------------------------
  // FLICK INPUT
  // --------------------------------------------------

  function pointerDown(event) {
    if (
      !gameStarted ||
      gameOver ||
      roundOver ||
      moving ||
      knockoutPen ||
      dragging
    ) return;

    const pen = getActivePen();
    if (!pen) return;

    const pointer = pointerPosition(event);

    if (distance(pointer, pen) > 65) return;

    dragging = true;
    dragPosition = pointer;
    activePointerId = event.pointerId;

    grabOffset = {
      x: pointer.x - pen.x,
      y: pointer.y - pen.y
    };

    canvas.setPointerCapture(event.pointerId);
    draw();
  }

  function pointerMove(event) {
    if (!dragging || event.pointerId !== activePointerId) return;

    dragPosition = pointerPosition(event);
    draw();
  }

  function pointerUp(event) {
    if (!dragging || event.pointerId !== activePointerId) return;

    dragging = false;
    activePointerId = null;

    if (
      !gameStarted ||
      gameOver ||
      roundOver
    ) {
      dragPosition = null;
      grabOffset = null;
      draw();
      return;
    }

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

    pen.vx = Math.cos(angle) * power;
    pen.vy = Math.sin(angle) * power;

    // Off-centre flicks create rotation.
    if (grabOffset) {
      const angularImpulse = cross(
        grabOffset.x,
        grabOffset.y,
        pen.vx * pen.mass,
        pen.vy * pen.mass
      );

      pen.angularVelocity = clamp(
        angularImpulse / pen.inertia * 9,
        -0.24,
        0.24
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
  // PEN GEOMETRY
  // --------------------------------------------------

  function getPenAxes(pen) {
    const cos = Math.cos(pen.angle);
    const sin = Math.sin(pen.angle);

    return [
      { x: cos, y: sin },
      { x: -sin, y: cos }
    ];
  }

  function getProjectionRadius(pen, axis) {
    const axes = getPenAxes(pen);

    return (
      HALF_LENGTH * Math.abs(dot(
        axes[0].x,
        axes[0].y,
        axis.x,
        axis.y
      )) +
      HALF_WIDTH * Math.abs(dot(
        axes[1].x,
        axes[1].y,
        axis.x,
        axis.y
      ))
    );
  }

  function supportPoint(pen, direction) {
    const axes = getPenAxes(pen);

    const alongLength =
      dot(axes[0].x, axes[0].y, direction.x, direction.y);

    const alongWidth =
      dot(axes[1].x, axes[1].y, direction.x, direction.y);

    return {
      x:
        pen.x +
        axes[0].x * (alongLength >= 0 ? HALF_LENGTH : -HALF_LENGTH) +
        axes[1].x * (alongWidth >= 0 ? HALF_WIDTH : -HALF_WIDTH),

      y:
        pen.y +
        axes[0].y * (alongLength >= 0 ? HALF_LENGTH : -HALF_LENGTH) +
        axes[1].y * (alongWidth >= 0 ? HALF_WIDTH : -HALF_WIDTH)
    };
  }

  // --------------------------------------------------
  // ROTATED RECTANGLE COLLISION
  // --------------------------------------------------

  function getCollision(a, b) {
    const axes = [
      ...getPenAxes(a),
      ...getPenAxes(b)
    ];

    const centerX = b.x - a.x;
    const centerY = b.y - a.y;

    let smallestOverlap = Infinity;
    let smallestAxis = null;

    for (const axis of axes) {
      const distanceOnAxis = Math.abs(
        dot(centerX, centerY, axis.x, axis.y)
      );

      const radiusA = getProjectionRadius(a, axis);
      const radiusB = getProjectionRadius(b, axis);

      const overlap = radiusA + radiusB - distanceOnAxis;

      if (overlap <= 0) return null;

      if (overlap < smallestOverlap) {
        smallestOverlap = overlap;

        const direction =
          dot(centerX, centerY, axis.x, axis.y) >= 0 ? 1 : -1;

        smallestAxis = {
          x: axis.x * direction,
          y: axis.y * direction
        };
      }
    }

    return {
      normal: smallestAxis,
      depth: smallestOverlap
    };
  }

  function velocityAtPoint(pen, rx, ry) {
    return {
      x: pen.vx - pen.angularVelocity * ry,
      y: pen.vy + pen.angularVelocity * rx
    };
  }

  function applyImpulse(pen, impulseX, impulseY, rx, ry, direction) {
    pen.vx += impulseX / pen.mass * direction;
    pen.vy += impulseY / pen.mass * direction;

    const angularImpulse = cross(
      rx,
      ry,
      impulseX,
      impulseY
    );

    pen.angularVelocity +=
      angularImpulse / pen.inertia * direction;
  }

  function resolveCollision(a, b, collision) {
    const normal = collision.normal;

    // Separate the overlapping pen bodies.
    const correction =
      Math.max(collision.depth - 0.01, 0) *
      POSITION_CORRECTION /
      2;

    a.x -= normal.x * correction;
    a.y -= normal.y * correction;

    b.x += normal.x * correction;
    b.y += normal.y * correction;

    // Approximate the contact point using support points.
    const pointA = supportPoint(a, normal);
    const pointB = supportPoint(b, {
      x: -normal.x,
      y: -normal.y
    });

    const contactX = (pointA.x + pointB.x) / 2;
    const contactY = (pointA.y + pointB.y) / 2;

    const rAx = contactX - a.x;
    const rAy = contactY - a.y;

    const rBx = contactX - b.x;
    const rBy = contactY - b.y;

    const velocityA = velocityAtPoint(a, rAx, rAy);
    const velocityB = velocityAtPoint(b, rBx, rBy);

    const relativeX = velocityB.x - velocityA.x;
    const relativeY = velocityB.y - velocityA.y;

    const velocityAlongNormal = dot(
      relativeX,
      relativeY,
      normal.x,
      normal.y
    );

    if (velocityAlongNormal >= 0) return;

    const crossA = cross(rAx, rAy, normal.x, normal.y);
    const crossB = cross(rBx, rBy, normal.x, normal.y);

    const inverseMassA = 1 / a.mass;
    const inverseMassB = 1 / b.mass;

    const denominator =
      inverseMassA +
      inverseMassB +
      (crossA * crossA) / a.inertia +
      (crossB * crossB) / b.inertia;

    if (denominator <= 0) return;

    const impulseMagnitude =
      -(1 + RESTITUTION) *
      velocityAlongNormal /
      denominator;

    const impulseX = normal.x * impulseMagnitude;
    const impulseY = normal.y * impulseMagnitude;

    applyImpulse(a, impulseX, impulseY, rAx, rAy, -1);
    applyImpulse(b, impulseX, impulseY, rBx, rBy, 1);

    // Tangential friction transfers additional spin.
    const updatedA = velocityAtPoint(a, rAx, rAy);
    const updatedB = velocityAtPoint(b, rBx, rBy);

    const tangentVelocityX = updatedB.x - updatedA.x;
    const tangentVelocityY = updatedB.y - updatedA.y;

    const tangentLength = Math.hypot(
      tangentVelocityX,
      tangentVelocityY
    );

    if (tangentLength < 0.0001) return;

    const tangent = {
      x: tangentVelocityX / tangentLength,
      y: tangentVelocityY / tangentLength
    };

    const tangentCrossA = cross(rAx, rAy, tangent.x, tangent.y);
    const tangentCrossB = cross(rBx, rBy, tangent.x, tangent.y);

    const tangentDenominator =
      inverseMassA +
      inverseMassB +
      (tangentCrossA * tangentCrossA) / a.inertia +
      (tangentCrossB * tangentCrossB) / b.inertia;

    if (tangentDenominator <= 0) return;

    let frictionImpulse =
      -dot(
        tangentVelocityX,
        tangentVelocityY,
        tangent.x,
        tangent.y
      ) / tangentDenominator;

    const maximumFriction =
      impulseMagnitude * SURFACE_FRICTION;

    frictionImpulse = clamp(
      frictionImpulse,
      -maximumFriction,
      maximumFriction
    );

    const frictionX = tangent.x * frictionImpulse;
    const frictionY = tangent.y * frictionImpulse;

    applyImpulse(a, frictionX, frictionY, rAx, rAy, -1);
    applyImpulse(b, frictionX, frictionY, rBx, rBy, 1);
  }

  function handleCollisions() {
    if (pens.length < 2) return;

    const a = pens[0];
    const b = pens[1];

    if (!a.alive || !b.alive) return;

    const collision = getCollision(a, b);

    if (!collision) return;

    resolveCollision(a, b, collision);
  }

  // --------------------------------------------------
  // ELIMINATION
  // --------------------------------------------------

  function isOutsideDesk(pen) {
    const axes = getPenAxes(pen);

    const extentX =
      HALF_LENGTH * Math.abs(axes[0].x) +
      HALF_WIDTH * Math.abs(axes[1].x);

    const extentY =
      HALF_LENGTH * Math.abs(axes[0].y) +
      HALF_WIDTH * Math.abs(axes[1].y);

    // The entire pen must leave the desk.
    return (
      pen.x + extentX < 0 ||
      pen.x - extentX > WIDTH ||
      pen.y + extentY < 0 ||
      pen.y - extentY > HEIGHT
    );
  }

  function checkElimination() {
    if (knockoutPen || roundOver || gameOver) return;

    const eliminated = pens.find(
      pen => pen.alive && isOutsideDesk(pen)
    );

    if (!eliminated) return;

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
      const losingPen = pens.find(pen => !pen.alive);

      if (losingPen) finishRound(losingPen);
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
    const timeStep = step * slowMotion;

    for (const pen of pens) {
      if (!pen.alive) continue;

      pen.x += pen.vx * timeStep;
      pen.y += pen.vy * timeStep;

      pen.angle += pen.angularVelocity * timeStep;

      pen.vx *= Math.pow(FRICTION, timeStep);
      pen.vy *= Math.pow(FRICTION, timeStep);

      pen.angularVelocity *= Math.pow(
        ROTATION_FRICTION,
        timeStep
      );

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
  // DRAWING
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
      HALF_LENGTH,
      13,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Pen body.
    const gradient = ctx.createLinearGradient(
      0,
      -PEN_WIDTH,
      0,
      PEN_WIDTH
    );

    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.18, pen.color);
    gradient.addColorStop(0.65, pen.color);
    gradient.addColorStop(1, "#171717");

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(
      -HALF_LENGTH,
      -HALF_WIDTH,
      PEN_LENGTH,
      PEN_WIDTH,
      5
    );
    ctx.fill();

    // Metallic tip.
    ctx.fillStyle = "#bfc4ca";
    ctx.beginPath();
    ctx.moveTo(-HALF_LENGTH - 11, 0);
    ctx.lineTo(-HALF_LENGTH + 5, -4);
    ctx.lineTo(-HALF_LENGTH + 5, 4);
    ctx.closePath();
    ctx.fill();

    // Pen cap.
    ctx.fillStyle = "#d7dce0";
    ctx.fillRect(
      HALF_LENGTH - 8,
      -HALF_WIDTH,
      8,
      PEN_WIDTH
    );

    // Metallic clip.
    ctx.strokeStyle = "#d8d8d8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, -HALF_WIDTH);
    ctx.lineTo(22, -HALF_WIDTH - 7);
    ctx.lineTo(35, -HALF_WIDTH - 7);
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

    for (const pen of pens) {
      for (const point of pen.trail) {
        ctx.fillStyle =
          `rgba(255,255,255,${point.alpha})`;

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
  // EVENTS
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
