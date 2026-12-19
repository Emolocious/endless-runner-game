/* ============================================
   CUSTOMIZATION AND ADJUSTMENT — JAVASCRIPT
   Modify the values below to customize
   images, positions, sizes, and gameplay.
   ============================================ */

const CONFIG = {
  // PNG files are optional. Canvas drawings are used when a file is missing.
  assets: {
    runner: "assets/runner.png",
    obstacle1: "assets/obstacle1.png",
    obstacle2: "assets/obstacle2.png",
    background: "assets/background.png",
    doodad1: "assets/doodad1.png",
    doodad2: "assets/doodad2.png"
  },

  // Runner uses a bottom-center anchor; positive yOffset moves it down.
  runner: {
    x: 145,
    yOffset: 0,
    maxWidth: 72,
    maxHeight: 92,
    imageOffsetX: 0,
    imageOffsetY: 0,
    jumpStrength: 690,
    gravity: 1900,
    hitboxPaddingX: 12,
    hitboxPaddingY: 10
  },

  // Obstacle 1 uses a bottom-center anchor.
  obstacle1: {
    maxWidth: 62,
    maxHeight: 66,
    imageOffsetX: 0,
    imageOffsetY: 0,
    groundOffset: 0,
    hitboxPaddingX: 9,
    hitboxPaddingY: 9
  },

  // Obstacle 2 uses a distinct fallback silhouette.
  obstacle2: {
    maxWidth: 66,
    maxHeight: 70,
    imageOffsetX: 0,
    imageOffsetY: 0,
    groundOffset: 0,
    hitboxPaddingX: 10,
    hitboxPaddingY: 9
  },

  // The background is cover-scaled and tiled horizontally while scrolling.
  background: {
    offsetX: 0,
    offsetY: 0,
    scale: 1,
    scrollSpeed: 0.16,
    fallbackColor: "#f6a45f",
    alignment: "center"
  },

  // Doodad 1 repeats as distant scenery and moves slowly.
  doodad1: {
    x: 12,
    y: 245,
    maxWidth: 42,
    maxHeight: 28,
    imageOffsetX: 0,
    imageOffsetY: 0,
    repeat: true,
    spacing: 170,
    scrollSpeed: 0.30
  },

  // Doodad 2 appears less often and moves faster than doodad 1.
  doodad2: {
    x: 80,
    y: 315,
    maxWidth: 44,
    maxHeight: 38,
    imageOffsetX: 0,
    imageOffsetY: 0,
    repeat: true,
    spacing: 245,
    scrollSpeed: 0.62
  },

  // Speed rises gradually; spacing is a safe horizontal gap in pixels.
  gameplay: {
    startingSpeed: 360,
    maxSpeed: 650,
    difficultyIncrease: 7,
    minObstacleSpacing: 280,
    maxObstacleSpacing: 430
  },

  // Turn on to see the exact rectangles used by collision detection.
  debug: {
    showHitboxes: false,
    runnerHitboxColor: "#00FF00",
    obstacleHitboxColor: "#FF0000",
    hitboxLineWidth: 2
  }
};

/* ============================================
   END OF CUSTOMIZATION AND ADJUSTMENT
   GAME LOGIC BELOW
   ============================================ */

(() => {
  "use strict";

  // --------------------------------------------------
  // 1. BASIC GAME SETTINGS
  // --------------------------------------------------

  const WIDTH = 960;
  const HEIGHT = 450;
  const GROUND_Y = 382;

  const STORAGE_KEY = "runLikeTheresNoTomorrowHighScore";

  const ASSET_KEYS = [
    "runner",
    "obstacle1",
    "obstacle2",
    "background",
    "doodad1",
    "doodad2"
  ];

  // --------------------------------------------------
  // 2. CONNECT TO HTML ELEMENTS
  // --------------------------------------------------

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas && canvas.getContext
    ? canvas.getContext("2d")
    : null;

  const elements = {
    gameTitle: document.getElementById("gameTitle"),
    gameDescription: document.getElementById("gameDescription"),
    gameInstructions: document.getElementById("gameInstructions"),
    scoreDisplay: document.getElementById("scoreDisplay"),
    highScoreDisplay: document.getElementById("highScoreDisplay"),
    gameOverlay: document.getElementById("gameOverlay"),
    overlayTitle: document.getElementById("overlayTitle"),
    overlayMessage: document.getElementById("overlayMessage"),
    startButton: document.getElementById("startButton"),
    assetStatus: document.getElementById("assetStatus")
  };

  // Stop safely if the expected HTML elements are missing.
  if (
    !canvas ||
    !ctx ||
    Object.values(elements).some((element) => !element)
  ) {
    console.error(
      "The game could not start: check that all required HTML IDs exist."
    );
    return;
  }

  // Keep the Canvas game coordinates at 960 x 450.
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  // --------------------------------------------------
  // 3. GAME STATE
  // --------------------------------------------------

  const state = {
    mode: "ready",

    score: 0,
    highScore: readHighScore(),

    speed: CONFIG.gameplay.startingSpeed,
    elapsed: 0,

    lastTime: 0,
    animationFrameId: null,

    backgroundScroll: 0,
    doodadScroll1: 0,
    doodadScroll2: 0,

    obstacles: [],

    runner: {
      y: GROUND_Y + CONFIG.runner.yOffset,
      velocityY: 0,
      onGround: true,
      runTime: 0
    },

    assets: {},
    fallbacks: {},

    loadedCount: 0,
    failedCount: 0
  };

  // --------------------------------------------------
  // 4. HIGH SCORE STORAGE
  // --------------------------------------------------

  function readHighScore() {
    try {
      const saved = Number(
        window.localStorage.getItem(STORAGE_KEY)
      );

      return Number.isFinite(saved) && saved > 0
        ? saved
        : 0;

    } catch (error) {
      return 0;
    }
  }

  function saveHighScore() {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        String(state.highScore)
      );

    } catch (error) {
      // The game remains playable if browser storage is unavailable.
    }
  }

  // --------------------------------------------------
  // 5. FALLBACK GRAPHICS
  // --------------------------------------------------

  function createCanvasAsset(width, height, draw) {
    const offscreen = document.createElement("canvas");

    offscreen.width = width;
    offscreen.height = height;

    const drawingContext = offscreen.getContext("2d");

    draw(drawingContext, width, height);

    return offscreen;
  }

  function createFallbackAssets() {

    // RUNNER
    // A simple young adult character.
    const runner = createCanvasAsset(120, 140, (c) => {

      // Hair
      c.fillStyle = "#26352b";
      c.beginPath();
      c.arc(62, 25, 17, 0, Math.PI * 2);
      c.fill();

      // Face
      c.fillStyle = "#f2bd91";
      c.beginPath();
      c.arc(62, 31, 14, 0, Math.PI * 2);
      c.fill();

      // Hair detail
      c.fillStyle = "#4b3025";
      c.beginPath();
      c.arc(59, 19, 14, Math.PI, Math.PI * 2);
      c.fill();

      // Eyes
      c.fillStyle = "#26352b";
      c.beginPath();
      c.arc(57, 31, 1.8, 0, Math.PI * 2);
      c.arc(68, 31, 1.8, 0, Math.PI * 2);
      c.fill();

      // Smile
      c.strokeStyle = "#9b4b3b";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(63, 35, 5, 0.15, Math.PI - 0.15);
      c.stroke();

      // Shirt
      c.fillStyle = "#238b45";
      c.beginPath();
      c.roundRect(43, 49, 39, 43, 10);
      c.fill();

      // Arms
      c.fillStyle = "#f2bd91";
      c.beginPath();
      c.roundRect(31, 54, 13, 34, 6);
      c.fill();

      c.beginPath();
      c.roundRect(81, 55, 13, 31, 6);
      c.fill();

      // Pants
      c.fillStyle = "#334b83";
      c.beginPath();
      c.moveTo(46, 89);
      c.lineTo(79, 89);
      c.lineTo(76, 119);
      c.lineTo(60, 119);
      c.lineTo(57, 103);
      c.lineTo(51, 120);
      c.lineTo(37, 120);
      c.closePath();
      c.fill();

      // Legs
      c.fillStyle = "#f2bd91";
      c.beginPath();
      c.roundRect(39, 115, 13, 15, 5);
      c.roundRect(69, 114, 13, 15, 5);
      c.fill();

      // Shoes
      c.fillStyle = "#ff9233";
      c.beginPath();
      c.ellipse(43, 132, 16, 6, -0.12, 0, Math.PI * 2);
      c.ellipse(79, 132, 16, 6, 0.12, 0, Math.PI * 2);
      c.fill();

      // Shirt detail
      c.fillStyle = "#ffffff";
      c.fillRect(59, 54, 7, 18);
    });

    // OBSTACLE 1
    // A round face with a smiling expression.
    const obstacle1 = createCanvasAsset(120, 120, (c) => {

      c.fillStyle = "#ffd34e";

      c.beginPath();
      c.arc(60, 60, 43, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = "#d98224";
      c.lineWidth = 5;
      c.stroke();

      // Eyes
      c.fillStyle = "#493b2b";
      c.beginPath();
      c.arc(45, 49, 4, 0, Math.PI * 2);
      c.arc(75, 49, 4, 0, Math.PI * 2);
      c.fill();

      // Smile
      c.strokeStyle = "#493b2b";
      c.lineWidth = 5;
      c.beginPath();
      c.arc(60, 53, 22, 0.18, Math.PI - 0.18);
      c.stroke();

      // Cheeks
      c.fillStyle = "#ffad72";
      c.beginPath();
      c.arc(32, 66, 7, 0, Math.PI * 2);
      c.arc(88, 66, 7, 0, Math.PI * 2);
      c.fill();
    });

    // OBSTACLE 2
    // A blue face with a different shape and expression.
    const obstacle2 = createCanvasAsset(120, 120, (c) => {

      c.fillStyle = "#79b8e8";

      c.beginPath();
      c.moveTo(60, 14);
      c.lineTo(99, 37);
      c.lineTo(91, 88);
      c.lineTo(60, 106);
      c.lineTo(29, 88);
      c.lineTo(21, 37);
      c.closePath();
      c.fill();

      c.strokeStyle = "#326b9a";
      c.lineWidth = 5;
      c.stroke();

      // Eyes
      c.fillStyle = "#24384b";
      c.beginPath();
      c.arc(46, 50, 4, 0, Math.PI * 2);
      c.arc(74, 50, 4, 0, Math.PI * 2);
      c.fill();

      // Frown
      c.strokeStyle = "#24384b";
      c.lineWidth = 5;
      c.beginPath();
      c.arc(
        60,
        91,
        21,
        Math.PI + 0.18,
        Math.PI * 2 - 0.18
      );
      c.stroke();

      // Cheeks
      c.fillStyle = "#9ed5f4";
      c.beginPath();
      c.arc(33, 70, 6, 0, Math.PI * 2);
      c.arc(87, 70, 6, 0, Math.PI * 2);
      c.fill();
    });

    // BACKGROUND
    // A simple sunset landscape.
    const background = createCanvasAsset(960, 450, (c) => {

      // Sky
      c.fillStyle = "#f6a45f";
      c.fillRect(0, 0, 960, 450);

      // Sun
      c.fillStyle = "#ffd58a";
      c.beginPath();
      c.arc(760, 155, 72, 0, Math.PI * 2);
      c.fill();

      // Distant hills
      c.fillStyle = "#ed8b62";
      c.beginPath();
      c.moveTo(0, 285);
      c.lineTo(120, 205);
      c.lineTo(250, 285);
      c.lineTo(390, 210);
      c.lineTo(540, 290);
      c.lineTo(690, 220);
      c.lineTo(850, 290);
      c.lineTo(960, 285);
      c.lineTo(960, 390);
      c.lineTo(0, 390);
      c.closePath();
      c.fill();

      // Foreground hills
      c.fillStyle = "#d97855";
      c.beginPath();
      c.moveTo(0, 325);
      c.lineTo(160, 260);
      c.lineTo(310, 330);
      c.lineTo(500, 260);
      c.lineTo(700, 330);
      c.lineTo(850, 270);
      c.lineTo(960, 325);
      c.lineTo(960, 390);
      c.lineTo(0, 390);
      c.closePath();
      c.fill();

      // Clouds
      c.fillStyle = "#fff0d0";

      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.ellipse(
          130 + i * 165,
          105 + (i % 2) * 28,
          35,
          9,
          0,
          0,
          Math.PI * 2
        );
        c.fill();
      }

      // Ground
      c.fillStyle = "#238b45";
      c.fillRect(0, 390, 960, 60);

      c.fillStyle = "#68ad57";
      c.fillRect(0, 390, 960, 7);

      c.fillStyle = "#f7d58b";
      c.fillRect(0, 420, 960, 3);
    });

    // DOODAD 1
    // A green banknote with a coin emblem.
    const doodad1 = createCanvasAsset(100, 70, (c) => {

      c.fillStyle = "#238b45";
      c.fillRect(2, 12, 96, 48);

      c.strokeStyle = "#d9f1c7";
      c.lineWidth = 3;
      c.strokeRect(5, 15, 90, 42);

      c.fillStyle = "#b9e4a4";
      c.beginPath();
      c.arc(50, 36, 15, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = "#238b45";
      c.font = "bold 20px Arial";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("$", 50, 37);

      c.fillStyle = "#d9f1c7";
      c.font = "bold 10px Arial";
      c.fillText("MONEY", 50, 9);
    });

    // DOODAD 2
    // A simple sandwich illustration.
    const doodad2 = createCanvasAsset(100, 90, (c) => {

      // Bread
      c.fillStyle = "#b96c35";
      c.beginPath();
      c.roundRect(12, 20, 76, 52, 18);
      c.fill();

      c.fillStyle = "#f5d28b";
      c.beginPath();
      c.roundRect(16, 16, 68, 45, 17);
      c.fill();

      // Lettuce
      c.fillStyle = "#238b45";
      c.beginPath();
      c.moveTo(17, 43);
      c.lineTo(28, 35);
      c.lineTo(40, 44);
      c.lineTo(52, 35);
      c.lineTo(65, 44);
      c.lineTo(82, 36);
      c.lineTo(82, 54);
      c.lineTo(17, 54);
      c.closePath();
      c.fill();

      // Tomato
      c.fillStyle = "#e85b45";
      c.beginPath();
      c.arc(38, 48, 8, 0, Math.PI * 2);
      c.arc(62, 47, 8, 0, Math.PI * 2);
      c.fill();

      // Bottom bread
      c.fillStyle = "#fff0c8";
      c.beginPath();
      c.roundRect(18, 54, 64, 9, 4);
      c.fill();

      // Small bread details
      c.fillStyle = "#d99a54";
      c.beginPath();
      c.arc(30, 27, 2, 0, Math.PI * 2);
      c.arc(55, 23, 2, 0, Math.PI * 2);
      c.arc(70, 31, 2, 0, Math.PI * 2);
      c.fill();
    });

    return {
      runner,
      obstacle1,
      obstacle2,
      background,
      doodad1,
      doodad2
    };
  }

  // --------------------------------------------------
  // 6. LOAD PNG IMAGES
  // --------------------------------------------------

  function loadAssets() {

    // Create fallback drawings before attempting to load PNG files.
    state.fallbacks = createFallbackAssets();

    ASSET_KEYS.forEach((key) => {

      const image = new Image();

      image.onload = () => {
        state.loadedCount++;
        updateAssetStatus();
      };

      image.onerror = () => {
        state.failedCount++;
        updateAssetStatus();
      };

      image.src = CONFIG.assets[key];

      state.assets[key] = image;
    });

    updateAssetStatus();
  }

  function getAsset(key) {

    const image = state.assets[key];

    if (
      image &&
      image.complete &&
      image.naturalWidth > 0
    ) {
      return image;
    }

    return state.fallbacks[key];
  }

  function updateAssetStatus() {

    const finished = state.loadedCount + state.failedCount;

    if (finished < ASSET_KEYS.length) {

      elements.assetStatus.textContent =
        "Loading game images… Canvas drawings are ready if files are missing.";

    } else if (state.failedCount === 0) {

      elements.assetStatus.textContent =
        "All six game images loaded.";

    } else {

      elements.assetStatus.textContent =
        `${state.failedCount} image(s) using built-in Canvas drawings.`;
    }
  }

  // --------------------------------------------------
  // 7. IMAGE SIZING
  // --------------------------------------------------

  function getDisplaySize(asset, maxWidth, maxHeight) {

    const sourceWidth = asset.naturalWidth || asset.width;
    const sourceHeight = asset.naturalHeight || asset.height;

    const scale = Math.min(
      maxWidth / sourceWidth,
      maxHeight / sourceHeight
    );

    return {
      width: sourceWidth * scale,
      height: sourceHeight * scale
    };
  }

  // --------------------------------------------------
  // 8. RUNNER POSITION AND HITBOX
  // --------------------------------------------------

  function getRunnerDrawPosition(size) {

    const runningBob =
      state.mode === "playing" && state.runner.onGround
        ? Math.abs(Math.sin(state.runner.runTime * 13)) * 2
        : 0;

    return {
      x: CONFIG.runner.x +
        CONFIG.runner.imageOffsetX -
        size.width / 2,

      y: state.runner.y +
        CONFIG.runner.imageOffsetY -
        size.height +
        runningBob
    };
  }

  function getRunnerHitbox() {

    const asset = getAsset("runner");

    const size = getDisplaySize(
      asset,
      CONFIG.runner.maxWidth,
      CONFIG.runner.maxHeight
    );

    const position = getRunnerDrawPosition(size);

    const padX = Math.max(0, CONFIG.runner.hitboxPaddingX);
    const padY = Math.max(0, CONFIG.runner.hitboxPaddingY);

    return {
      x: position.x + padX,
      y: position.y + padY,
      width: Math.max(1, size.width - padX * 2),
      height: Math.max(1, size.height - padY * 2)
    };
  }

  // --------------------------------------------------
  // 9. OBSTACLE POSITION AND HITBOX
  // --------------------------------------------------

  function getObstacleSize(obstacle) {

    const asset = getAsset(obstacle.type);
    const settings = CONFIG[obstacle.type];

    return getDisplaySize(
      asset,
      settings.maxWidth,
      settings.maxHeight
    );
  }

  function getObstacleDrawPosition(obstacle, size) {

    const settings = CONFIG[obstacle.type];

    return {
      x: obstacle.x +
        settings.imageOffsetX -
        size.width / 2,

      y: GROUND_Y +
        settings.groundOffset +
        settings.imageOffsetY -
        size.height
    };
  }

  function getObstacleHitbox(obstacle) {

    const settings = CONFIG[obstacle.type];

    const size = getObstacleSize(obstacle);
    const position = getObstacleDrawPosition(obstacle, size);

    const padX = Math.max(0, settings.hitboxPaddingX);
    const padY = Math.max(0, settings.hitboxPaddingY);

    return {
      x: position.x + padX,
      y: position.y + padY,
      width: Math.max(1, size.width - padX * 2),
      height: Math.max(1, size.height - padY * 2)
    };
  }

  // --------------------------------------------------
  // 10. BACKGROUND RENDERING
  // --------------------------------------------------

  function drawCoverImage(asset, scrollOffset) {

    const sourceWidth = asset.naturalWidth || asset.width;
    const sourceHeight = asset.naturalHeight || asset.height;

    const scale =
      Math.max(
        WIDTH / sourceWidth,
        HEIGHT / sourceHeight
      ) * CONFIG.background.scale;

    const drawWidth = sourceWidth * scale;
    const drawHeight = sourceHeight * scale;

    let drawY = (HEIGHT - drawHeight) / 2;

    if (CONFIG.background.alignment === "top") {
      drawY = 0;
    }

    if (CONFIG.background.alignment === "bottom") {
      drawY = HEIGHT - drawHeight;
    }

    drawY += CONFIG.background.offsetY;

    const travel = drawWidth > 0
      ? (
          (scrollOffset + CONFIG.background.offsetX) % drawWidth
          + drawWidth
        ) % drawWidth
      : 0;

    const firstX = -travel;

    // Adjacent copies cover the viewport without leaving empty gaps.
    for (let x = firstX; x < WIDTH; x += drawWidth) {
      ctx.drawImage(
        asset,
        x,
        drawY,
        drawWidth,
        drawHeight
      );
    }

    if (firstX + drawWidth < 0) {
      ctx.drawImage(
        asset,
        firstX + drawWidth,
        drawY,
        drawWidth,
        drawHeight
      );
    }
  }

  function drawBackground() {

    const asset = getAsset("background");

    ctx.fillStyle = CONFIG.background.fallbackColor;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    drawCoverImage(asset, state.backgroundScroll);

    // Stable ground layer.
    ctx.fillStyle = "#238b45";
    ctx.fillRect(
      0,
      GROUND_Y,
      WIDTH,
      HEIGHT - GROUND_Y
    );

    ctx.fillStyle = "#75bd5a";
    ctx.fillRect(0, GROUND_Y, WIDTH, 7);

    ctx.fillStyle = "#f8d58c";
    ctx.fillRect(0, GROUND_Y + 28, WIDTH, 3);
  }

  // --------------------------------------------------
  // 11. DOODAD RENDERING
  // --------------------------------------------------

  function drawDoodad(key, scrollOffset) {

    const settings = CONFIG[key];
    const asset = getAsset(key);

    const size = getDisplaySize(
      asset,
      settings.maxWidth,
      settings.maxHeight
    );

    const baseY = settings.y + settings.imageOffsetY;
    const baseX = settings.x + settings.imageOffsetX;

    // Draw only one instance when repetition is disabled.
    if (!settings.repeat) {

      const x = baseX - scrollOffset;

      ctx.drawImage(
        asset,
        x,
        baseY,
        size.width,
        size.height
      );

      return;
    }

    // A zero spacing value makes adjacent images touch.
    const step = Math.max(
      1,
      size.width + Math.max(0, settings.spacing)
    );

    const shift =
      ((scrollOffset - baseX) % step + step) % step;

    let x = -shift;

    // Draw enough instances to cover the visible Canvas.
    while (x < WIDTH) {

      ctx.drawImage(
        asset,
        x,
        baseY,
        size.width,
        size.height
      );

      x += step;
    }
  }

  // --------------------------------------------------
  // 12. DRAW RUNNER AND OBSTACLES
  // --------------------------------------------------

  function drawRunner() {

    const asset = getAsset("runner");

    const size = getDisplaySize(
      asset,
      CONFIG.runner.maxWidth,
      CONFIG.runner.maxHeight
    );

    const position = getRunnerDrawPosition(size);

    ctx.drawImage(
      asset,
      position.x,
      position.y,
      size.width,
      size.height
    );
  }

  function drawObstacles() {

    state.obstacles.forEach((obstacle) => {

      const asset = getAsset(obstacle.type);
      const size = getObstacleSize(obstacle);

      const position = getObstacleDrawPosition(
        obstacle,
        size
      );

      ctx.drawImage(
        asset,
        position.x,
        position.y,
        size.width,
        size.height
      );
    });
  }

  // --------------------------------------------------
  // 13. COLLISION DETECTION
  // --------------------------------------------------

  function intersects(a, b) {

    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  // --------------------------------------------------
  // 14. DEBUG HITBOX VISUALIZATION
  // --------------------------------------------------

  function drawHitboxes() {

    if (!CONFIG.debug.showHitboxes) {
      return;
    }

    ctx.save();

    ctx.lineWidth = CONFIG.debug.hitboxLineWidth;

    // Runner hitbox.
    ctx.strokeStyle = CONFIG.debug.runnerHitboxColor;

    const runnerBox = getRunnerHitbox();

    ctx.strokeRect(
      runnerBox.x,
      runnerBox.y,
      runnerBox.width,
      runnerBox.height
    );

    // Obstacle hitboxes.
    ctx.strokeStyle = CONFIG.debug.obstacleHitboxColor;

    state.obstacles.forEach((obstacle) => {

      const box = getObstacleHitbox(obstacle);

      ctx.strokeRect(
        box.x,
        box.y,
        box.width,
        box.height
      );
    });

    ctx.restore();
  }

  // --------------------------------------------------
  // 15. COMPLETE GAME RENDERING
  // --------------------------------------------------

  function render() {

    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    // Background and decorative layers.
    drawBackground();

    drawDoodad("doodad1", state.doodadScroll1);
    drawDoodad("doodad2", state.doodadScroll2);

    // Gameplay objects.
    drawObstacles();
    drawRunner();

    // Debug outlines are drawn last.
    drawHitboxes();
  }

  // --------------------------------------------------
  // 16. OBSTACLE GENERATION
  // --------------------------------------------------

  function randomSpacing() {

    const min = Math.max(
      120,
      CONFIG.gameplay.minObstacleSpacing
    );

    const max = Math.max(
      min,
      CONFIG.gameplay.maxObstacleSpacing
    );

    return min + Math.random() * (max - min);
  }

  function spawnObstacle(forcedType) {

    const type = forcedType ||
      (Math.random() < 0.5 ? "obstacle1" : "obstacle2");

    const settings = CONFIG[type];

    const asset = getAsset(type);

    const size = getDisplaySize(
      asset,
      settings.maxWidth,
      settings.maxHeight
    );

    state.obstacles.push({
      type,
      x: WIDTH + size.width / 2 + 4,
      requiredGap: randomSpacing()
    });
  }

  function updateObstacleSpawning() {

    if (state.obstacles.length === 0) {
      spawnObstacle();
      return;
    }

    const last = state.obstacles[state.obstacles.length - 1];

    // Alternate obstacle types so both are encountered.
    const nextType =
      last.type === "obstacle1"
        ? "obstacle2"
        : "obstacle1";

    const nextSettings = CONFIG[nextType];

    const nextSize = getDisplaySize(
      getAsset(nextType),
      nextSettings.maxWidth,
      nextSettings.maxHeight
    );

    const lastSize = getObstacleSize(last);

    // Maintain the selected gap between the obstacles.
    if (
      last.x - lastSize.width / 2 <=
      WIDTH - last.requiredGap - nextSize.width
    ) {
      spawnObstacle(nextType);
    }
  }

  // --------------------------------------------------
  // 17. GAME UPDATE
  // --------------------------------------------------

  function update(deltaTime) {

    if (state.mode !== "playing") {
      return;
    }

    // Prevent unusually large time steps after a tab is inactive.
    const dt = Math.min(deltaTime, 0.04);

    state.elapsed += dt;

    // Gradually increase speed.
    state.speed = Math.min(
      CONFIG.gameplay.maxSpeed,
      CONFIG.gameplay.startingSpeed +
        state.elapsed * CONFIG.gameplay.difficultyIncrease
    );

    // Score retains decimal precision internally.
    state.score += dt * state.speed / 10;

    // Move background and decorative layers independently.
    state.backgroundScroll +=
      state.speed * CONFIG.background.scrollSpeed * dt;

    state.doodadScroll1 +=
      state.speed * CONFIG.doodad1.scrollSpeed * dt;

    state.doodadScroll2 +=
      state.speed * CONFIG.doodad2.scrollSpeed * dt;

    state.runner.runTime += dt;

    // Runner jumping physics.
    if (!state.runner.onGround) {

      state.runner.velocityY +=
        CONFIG.runner.gravity * dt;

      state.runner.y +=
        state.runner.velocityY * dt;

      const groundPosition =
        GROUND_Y + CONFIG.runner.yOffset;

      if (state.runner.y >= groundPosition) {

        state.runner.y = groundPosition;
        state.runner.velocityY = 0;
        state.runner.onGround = true;
      }
    }

    // Move obstacles from right to left.
    state.obstacles.forEach((obstacle) => {
      obstacle.x -= state.speed * dt;
    });

    // Remove obstacles after they leave the screen.
    state.obstacles = state.obstacles.filter((obstacle) => {

      const size = getObstacleSize(obstacle);

      return obstacle.x + size.width / 2 > -10;
    });

    updateObstacleSpawning();

    updateScoreDisplays();

    // Use the same hitboxes as the debug outlines.
    const runnerBox = getRunnerHitbox();

    for (const obstacle of state.obstacles) {

      const obstacleBox = getObstacleHitbox(obstacle);

      if (intersects(runnerBox, obstacleBox)) {
        endGame();
        break;
      }
    }
  }

  // --------------------------------------------------
  // 18. SCORE DISPLAY
  // --------------------------------------------------

  function updateScoreDisplays() {

    elements.scoreDisplay.textContent =
      String(Math.floor(state.score));

    elements.highScoreDisplay.textContent =
      String(Math.floor(state.highScore));
  }

  // --------------------------------------------------
  // 19. GAME OVERLAY
  // --------------------------------------------------

  function showOverlay(title, message, buttonText) {

    elements.overlayTitle.textContent = title;
    elements.overlayMessage.textContent = message;
    elements.startButton.textContent = buttonText;

    elements.gameOverlay.style.display = "flex";

    elements.gameOverlay.setAttribute(
      "aria-hidden",
      "false"
    );
  }

  function hideOverlay() {

    elements.gameOverlay.style.display = "none";

    elements.gameOverlay.setAttribute(
      "aria-hidden",
      "true"
    );
  }

  // --------------------------------------------------
  // 20. GAME OVER
  // --------------------------------------------------

  function endGame() {

    if (state.mode !== "playing") {
      return;
    }

    state.mode = "gameover";

    // Save a new high score.
    if (state.score > state.highScore) {

      state.highScore = state.score;

      saveHighScore();
    }

    updateScoreDisplays();

    const restartText =
      elements.startButton.dataset.restartText ||
      "Restart Game";

    showOverlay(
      "Game Over!",
      `Final score: ${Math.floor(state.score)}. Keep going and try again!`,
      restartText
    );
  }

  // --------------------------------------------------
  // 21. START AND RESTART
  // --------------------------------------------------

  function startGame() {

    state.mode = "playing";

    state.score = 0;
    state.speed = CONFIG.gameplay.startingSpeed;
    state.elapsed = 0;

    state.backgroundScroll = 0;
    state.doodadScroll1 = 0;
    state.doodadScroll2 = 0;

    state.obstacles = [];

    // Reset runner position and jumping physics.
    state.runner.y =
      GROUND_Y + CONFIG.runner.yOffset;

    state.runner.velocityY = 0;
    state.runner.onGround = true;
    state.runner.runTime = 0;

    // Create the first obstacle.
    spawnObstacle();

    updateScoreDisplays();

    hideOverlay();

    // Start only one animation loop.
    if (state.animationFrameId === null) {

      state.lastTime = 0;

      state.animationFrameId =
        requestAnimationFrame(gameLoop);
    }
  }

  // --------------------------------------------------
  // 22. JUMPING
  // --------------------------------------------------

  function jump() {

    // Allow the first jump to begin the game.
    if (state.mode === "ready") {
      startGame();
    }

    // Prevent jumping during Game Over or while airborne.
    if (
      state.mode !== "playing" ||
      !state.runner.onGround
    ) {
      return;
    }

    state.runner.velocityY =
      -CONFIG.runner.jumpStrength;

    state.runner.onGround = false;
  }

  // --------------------------------------------------
  // 23. MAIN ANIMATION LOOP
  // --------------------------------------------------

  function gameLoop(timestamp) {

    if (state.mode !== "playing") {

      state.animationFrameId = null;

      render();

      return;
    }

    const deltaTime = state.lastTime === 0
      ? 0
      : (timestamp - state.lastTime) / 1000;

    state.lastTime = timestamp;

    update(deltaTime);

    render();

    if (state.mode === "playing") {

      state.animationFrameId =
        requestAnimationFrame(gameLoop);

    } else {

      state.animationFrameId = null;
    }
  }

  // --------------------------------------------------
  // 24. PLAYER INPUT
  // --------------------------------------------------

  function handleKeyDown(event) {

    if (
      event.code === "Space" ||
      event.code === "ArrowUp"
    ) {

      event.preventDefault();

      if (!event.repeat) {
        jump();
      }
    }
  }

  function handlePointerDown(event) {

    if (event.target === elements.startButton) {
      return;
    }

    event.preventDefault();

    jump();
  }

  // --------------------------------------------------
  // 25. EVENT LISTENERS
  // --------------------------------------------------

  elements.startButton.addEventListener(
    "click",
    startGame
  );

  window.addEventListener(
    "keydown",
    handleKeyDown
  );

  canvas.addEventListener(
    "pointerdown",
    handlePointerDown
  );

  canvas.addEventListener(
    "contextmenu",
    (event) => event.preventDefault()
  );

  // --------------------------------------------------
  // 26. INITIALIZE GAME
  // --------------------------------------------------

  elements.highScoreDisplay.textContent =
    String(Math.floor(state.highScore));

  elements.scoreDisplay.textContent = "0";

  showOverlay(
    "Ready?",
    "Jump over the happy and sad faces. How far can you go?",
    elements.startButton.dataset.startText || "Start Game"
  );

  loadAssets();

  render();

})();