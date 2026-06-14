'use strict';

(async () => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const CONTENT = validateContent(window.BABBLE_BAZAAR_CONTENT);
  const audioManifest = await loadAudioManifest(CONTENT.audio.manifest);
  const AUDIO = buildAudioMap(audioManifest);
  const itemCatalog = Object.fromEntries(CONTENT.items.map((item) => [item.id, item]));
  const orderCatalog = Object.fromEntries(CONTENT.orders.map((order) => [order.id, order]));
  const progress = loadProgress();
  let activeLessonIndex = Math.min(progress.lessonIndex || 0, CONTENT.lessons.length - 1);
  let ACTIVE_LESSON = CONTENT.lessons[activeLessonIndex];
  let activeOrders = lessonOrders();

  const W = CONTENT.world.width;
  const H = CONTENT.world.height;
  canvas.width = W;
  canvas.height = H;
  ctx.imageSmoothingEnabled = false;
  const keys = new Set();
  let interactPressed = false;
  let audioReady = false;
  let lastTime = performance.now();
  let askTimer = 0;
  let nextCustomerTimer = 0;
  let bubblePulse = 0;
  let successPulse = 0;

  const itemHome = Object.fromEntries(
    CONTENT.items.map((item) => [item.id, { ...item.home, shape: item.shape }])
  );

  const items = Object.fromEntries(
    Object.entries(itemHome).map(([id, home]) => [id, { id, ...home, held: false, prepared: null }])
  );

  const obstacles = CONTENT.scene.obstacles.map((o) => ({ ...o }));
  const handoff = { ...CONTENT.scene.handoff };
  const counterFront = { ...CONTENT.scene.counterFront };
  const zones = {
    basket: { x: 662, y: 318, w: 82, h: 66, color: '#b77944' },
    table: { x: 420, y: 350, w: 132, h: 86, color: '#98643f' }
  };
  const stations = {
    sink: { x: 78, y: 454, w: 92, h: 76, color: '#79a9be', audioKey: 'station_wash' },
    cutting_board: { x: 188, y: 454, w: 102, h: 76, color: '#d1a05d', audioKey: 'station_cut' },
    oven: { x: 308, y: 454, w: 96, h: 76, color: '#9a5a42', audioKey: 'station_toast' },
    pot: { x: 798, y: 312, w: 88, h: 72, color: '#9099a6', audioKey: 'station_cook' }
  };
  const customer = { ...CONTENT.scene.customerStart, request: null, order: null, remaining: [], mood: 'wait', phase: 0, greetingAudioKey: null, farewellAudioKey: null, hasGreeted: false };
  const player = { ...CONTENT.scene.playerStart, holding: null, prepared: null };
  const coins = [];
  const motes = [];

  const audio = {
    cache: new Map(),
    queue: Promise.resolve(),
    preload() {
      for (const src of Object.values(AUDIO)) {
        const a = new Audio(src);
        a.preload = 'auto';
        this.cache.set(src, a);
      }
    },
    playKey(key) {
      const src = AUDIO[key];
      if (!src || !audioReady) return Promise.resolve();
      this.queue = this.queue.then(() => this.playSrc(src)).catch(() => {});
      return this.queue;
    },
    playSrc(src) {
      return new Promise((resolve) => {
        const base = this.cache.get(src) || new Audio(src);
        const a = base.cloneNode(true);
        a.volume = 0.92;
        const done = () => resolve();
        a.addEventListener('ended', done, { once: true });
        a.addEventListener('error', done, { once: true });
        const p = a.play();
        if (p && p.catch) p.catch(done);
      });
    }
  };

  function validateContent(data) {
    if (!data || !data.world || !data.scene || !Array.isArray(data.items) || !Array.isArray(data.lessons)) {
      throw new Error('Missing Babble Bazaar content data. Load src/content.js before src/game.js.');
    }
    const ids = new Set();
    for (const item of data.items) {
      if (!item.id || ids.has(item.id)) throw new Error(`Invalid item id: ${item.id}`);
      if (!item.shape || !item.home || !item.audioKey || !item.correctionAudioKey) throw new Error(`Incomplete item: ${item.id}`);
      ids.add(item.id);
    }
    for (const order of data.orders || []) {
      if (!order.id || !order.audioKey || !Array.isArray(order.targetItemIds)) throw new Error(`Invalid order data: ${order && order.id}`);
      for (const id of order.targetItemIds) {
        if (!ids.has(id)) throw new Error(`Order references missing item: ${id}`);
      }
    }
    for (const lesson of data.lessons) {
      if (!lesson.id || !Array.isArray(lesson.requestItemIds) || lesson.requestItemIds.length === 0) throw new Error('Invalid lesson data.');
      for (const id of [...lesson.requestItemIds, ...(lesson.distractorItemIds || [])]) {
        if (!ids.has(id)) throw new Error(`Lesson references missing item: ${id}`);
      }
    }
    return data;
  }

  async function loadAudioManifest(src) {
    const fallback = window.BABBLE_BAZAAR_AUDIO_MANIFEST;
    if (window.location.protocol === 'file:' && fallback) return fallback;
    try {
      const response = await fetch(src, { cache: 'no-store' });
      if (!response.ok) throw new Error(`Could not load audio manifest: ${src}`);
      return response.json();
    } catch (err) {
      if (fallback) return fallback;
      throw err;
    }
  }

  function buildAudioMap(manifest) {
    const clips = manifest && manifest.clips;
    if (!clips) throw new Error('Audio manifest has no clips map.');
    return Object.fromEntries(Object.entries(clips).map(([key, clip]) => [key, clip.file]));
  }

  audio.preload();

  function loadStats() {
    try {
      return JSON.parse(localStorage.getItem('babbleBazaarStats') || '{}');
    } catch (_) {
      return {};
    }
  }

  function loadProgress() {
    try {
      return JSON.parse(localStorage.getItem('babbleBazaarProgress') || '{"lessonIndex":0,"completedToday":0}');
    } catch (_) {
      return { lessonIndex: 0, completedToday: 0 };
    }
  }

  const stats = loadStats();

  function saveStats() {
    localStorage.setItem('babbleBazaarStats', JSON.stringify(stats));
  }

  function saveProgress() {
    localStorage.setItem('babbleBazaarProgress', JSON.stringify(progress));
  }

  function lessonOrders() {
    return ACTIVE_LESSON.orderIds.map((id) => orderCatalog[id]).filter(Boolean);
  }

  function statFor(id) {
    if (!stats[id]) {
      stats[id] = { requested: 0, correct: 0, wrong: 0, streak: 0, lastSeen: 0 };
    }
    return stats[id];
  }

  function chooseOrder() {
    const now = Date.now();
    const weighted = activeOrders.map((order) => {
      const targetIds = order.targetItemIds || [];
      const scores = targetIds.map((id) => {
        const st = statFor(id);
        const minutes = st.lastSeen ? Math.min(12, (now - st.lastSeen) / 60000) : 8;
        const struggle = st.wrong * 0.85;
        const mastery = Math.min(1.4, st.streak * 0.45);
        const novelty = st.requested === 0 ? 1.7 : 0;
        return 1 + minutes * 0.12 + struggle + novelty - mastery;
      });
      const conceptBoost = order.cefr === 'B1-bridge' ? 0.35 : 0;
      const weight = Math.max(0.25, (scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length)) + conceptBoost);
      return { order, weight };
    });
    const total = weighted.reduce((sum, row) => sum + row.weight, 0);
    let roll = Math.random() * total;
    for (const row of weighted) {
      roll -= row.weight;
      if (roll <= 0) return startOrder(row.order);
    }
    return startOrder(weighted[0].order);
  }

  function startOrder(order) {
    return {
      ...order,
      targetItemIds: order.targetItemIds.slice(),
      remaining: order.targetItemIds.slice()
    };
  }

  function setNewCustomer() {
    customer.order = chooseOrder();
    customer.remaining = customer.order.remaining.slice();
    customer.request = customer.remaining[0];
    customer.mood = 'wait';
    customer.phase = 0;
    customer.greetingAudioKey = randomChoice(CONTENT.audio.greetingAudioKeys || []);
    customer.farewellAudioKey = randomChoice(CONTENT.audio.farewellAudioKeys || []);
    customer.hasGreeted = false;
    for (const id of customer.order.targetItemIds) {
      statFor(id).requested += 1;
      statFor(id).lastSeen = Date.now();
    }
    saveStats();
    askTimer = 0.25;
  }

  function askCustomer() {
    if (!customer.order) return;
    customer.mood = 'talk';
    customer.phase = 0.55;
    const keys = [];
    if (!customer.hasGreeted && customer.greetingAudioKey) keys.push(customer.greetingAudioKey);
    keys.push(customer.order.audioKey);
    customer.hasGreeted = true;
    playAudioSequence(keys).then(() => {
      if (customer.mood === 'talk') customer.mood = 'wait';
    });
  }

  function correctionLineKey(id) {
    return itemCatalog[id] && itemCatalog[id].correctionAudioKey;
  }

  function correctHandoff() {
    if (!matchingHeldForOrder()) {
      wrongHandoff();
      return;
    }
    completeHeldItem();
    customer.mood = 'happy';
    customer.phase = 0.85;
    successPulse = 0.55;

    if (customer.remaining.length > 0) {
      audio.playKey(CONTENT.audio.partialAudioKey || CONTENT.audio.positiveAudioKey).then(() => {
        setTimeout(() => audio.playKey(customer.order.audioKey), 220);
      });
      return;
    }

    finishOrder();
  }

  function correctPlacement() {
    if (!matchingHeldForOrder()) {
      wrongHandoff();
      return;
    }
    const zone = inTargetZone();
    if (!zone) return false;
    const center = rectCenter(zone);
    const held = player.holding;
    completeHeldItem();
    items[held].x = center.x + (Math.random() - 0.5) * 18;
    items[held].y = center.y + (Math.random() - 0.5) * 10;
    items[held].held = false;
    items[held].prepared = null;
    customer.mood = 'happy';
    customer.phase = 0.85;
    successPulse = 0.55;
    if (customer.remaining.length > 0) {
      audio.playKey(CONTENT.audio.partialAudioKey || CONTENT.audio.positiveAudioKey).then(() => {
        setTimeout(() => audio.playKey(customer.order.audioKey), 220);
      });
    } else {
      finishOrder();
    }
    return true;
  }

  function finishOrder() {
    progress.completedToday = (progress.completedToday || 0) + 1;
    const shouldAdvance = progress.completedToday >= (ACTIVE_LESSON.successesToAdvance || 5) && activeLessonIndex < CONTENT.lessons.length - 1;
    if (shouldAdvance) {
      activeLessonIndex += 1;
      progress.lessonIndex = activeLessonIndex;
      progress.completedToday = 0;
      ACTIVE_LESSON = CONTENT.lessons[activeLessonIndex];
      activeOrders = lessonOrders();
    }
    saveProgress();
    customer.phase = 1.2;
    successPulse = 1.0;
    spawnCoins();
    playAudioSequence([
      CONTENT.audio.handoffAudioKey,
      CONTENT.audio.positiveAudioKey,
      CONTENT.audio.welcomeAudioKey,
      customer.farewellAudioKey
    ]).then(() => {
      if (shouldAdvance) return audio.playKey(CONTENT.audio.levelUpAudioKey || CONTENT.audio.positiveAudioKey);
    });
    nextCustomerTimer = shouldAdvance ? 2.25 : 1.65;
  }

  function wrongHandoff() {
    const held = player.holding;
    player.holding = null;
    player.prepared = null;
    resetItem(held);
    const missed = customer.remaining[0] || customer.request || held;
    const s = statFor(missed);
    s.wrong += 1;
    s.streak = 0;
    saveStats();
    customer.mood = 'gentle';
    customer.phase = 1.0;
    audio.playKey(correctionLineKey(held)).then(() => {
      setTimeout(() => audio.playKey(customer.order ? customer.order.audioKey : itemCatalog[missed].audioKey), 280);
    });
  }

  function spawnCoins() {
    for (let i = 0; i < CONTENT.economy.rewardCoins; i++) {
      coins.push({
        x: customer.x + (Math.random() - 0.5) * 70,
        y: customer.y + 68 + Math.random() * 18,
        vx: (Math.random() - 0.5) * 74,
        vy: -110 - Math.random() * 82,
        life: 1.2 + Math.random() * 0.45
      });
    }
  }

  function resetItem(id) {
    const home = itemHome[id];
    if (!home) return;
    items[id].x = home.x;
    items[id].y = home.y;
    items[id].held = false;
    items[id].prepared = null;
  }

  function nearestPickup() {
    let best = null;
    let bestD = Infinity;
    for (const item of Object.values(items)) {
      if (item.held) continue;
      const d = dist2(player.x, player.y, item.x, item.y);
      if (d < bestD && d < 58 * 58) {
        best = item;
        bestD = d;
      }
    }
    return best;
  }

  function inRectCircle(rect, x, y, r) {
    const cx = Math.max(rect.x, Math.min(x, rect.x + rect.w));
    const cy = Math.max(rect.y, Math.min(y, rect.y + rect.h));
    return dist2(x, y, cx, cy) < r * r;
  }

  function dist2(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return dx * dx + dy * dy;
  }

  function tryMove(dx, dy, dt) {
    const len = Math.hypot(dx, dy);
    if (len === 0) return;
    dx /= len;
    dy /= len;
    player.face = dx < 0 ? -1 : dx > 0 ? 1 : player.face;
    const step = player.speed * dt;
    moveAxis(dx * step, 0);
    moveAxis(0, dy * step);
  }

  function moveAxis(dx, dy) {
    const nx = player.x + dx;
    const ny = player.y + dy;
    if (!collides(nx, ny)) {
      player.x = nx;
      player.y = ny;
    }
  }

  function collides(x, y) {
    return obstacles.some((o) => inRectCircle(o, x, y, player.r));
  }

  function rectCenter(rect) {
    return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
  }

  function randomChoice(list) {
    if (!Array.isArray(list) || list.length === 0) return null;
    return list[Math.floor(Math.random() * list.length)];
  }

  function playAudioSequence(keys) {
    return keys.filter(Boolean).reduce((chain, key) => chain.then(() => audio.playKey(key)), Promise.resolve());
  }

  function shouldGlowZone(id) {
    return currentOrderType() === 'place' && customer.order && customer.order.targetZone === id && player.holding && customer.remaining.includes(player.holding);
  }

  function shouldGlowStation(id) {
    return currentOrderType() === 'craft' && customer.order && customer.order.station === id && player.holding && customer.remaining.includes(player.holding) && !matchingHeldForOrder();
  }

  function currentOrderType() {
    return (customer.order && customer.order.type) || 'handoff';
  }

  function matchingHeldForOrder() {
    if (!player.holding || !customer.order) return false;
    if (!customer.remaining.includes(player.holding)) return false;
    if (customer.order.requiresPrepared && player.prepared !== customer.order.requiresPrepared) return false;
    return true;
  }

  function completeHeldItem() {
    const held = player.holding;
    const remainingIndex = customer.remaining.indexOf(held);
    if (remainingIndex < 0) return false;
    player.holding = null;
    player.prepared = null;
    resetItem(held);
    const s = statFor(held);
    s.correct += 1;
    s.streak += 1;
    saveStats();
    customer.remaining.splice(remainingIndex, 1);
    customer.request = customer.remaining[0] || held;
    return true;
  }

  function inAnyStation() {
    return Object.entries(stations).find(([, rect]) => inRectCircle(rect, player.x, player.y, player.r + 8));
  }

  function inTargetZone() {
    if (!customer.order || !customer.order.targetZone) return null;
    const zone = zones[customer.order.targetZone];
    if (zone && inRectCircle(zone, player.x, player.y, player.r + 8)) return zone;
    return null;
  }

  function inHandoffZone() {
    // Be generous at the counter so multi-item orders do not feel pixel-perfect,
    // especially after the movement speed increase.
    return inRectCircle(handoff, player.x, player.y, player.r + 14) ||
      inRectCircle(counterFront, player.x, player.y, player.r + 24);
  }

  function tryStationCraft() {
    const hit = inAnyStation();
    if (!hit || !player.holding || !customer.order) return false;
    const [stationId, station] = hit;
    if (currentOrderType() !== 'craft' || customer.order.station !== stationId || !customer.remaining.includes(player.holding)) return false;
    player.prepared = customer.order.requiresPrepared || stationId;
    items[player.holding].prepared = player.prepared;
    customer.mood = 'talk';
    customer.phase = 0.45;
    audio.playKey(station.audioKey || CONTENT.audio.partialAudioKey || CONTENT.audio.positiveAudioKey);
    for (let i = 0; i < 10; i++) motes.push({ x: player.x, y: player.y - 28, life: 0.45 + Math.random() * 0.35, seed: Math.random() * 8 });
    return true;
  }

  function interact() {
    if (player.holding && inAnyStation()) {
      if (tryStationCraft()) return;
      if (currentOrderType() === 'craft') {
        customer.mood = 'gentle';
        customer.phase = 0.8;
        audio.playKey(customer.order.audioKey);
        return;
      }
    }

    if (player.holding && currentOrderType() === 'place' && inTargetZone()) {
      correctPlacement();
      return;
    }

    if (player.holding && inHandoffZone()) {
      if (currentOrderType() === 'place') {
        wrongHandoff();
      } else if (currentOrderType() === 'craft' && !matchingHeldForOrder()) {
        wrongHandoff();
      } else if (customer.remaining.includes(player.holding)) {
        correctHandoff();
      } else wrongHandoff();
      return;
    }

    if (!player.holding) {
      const item = nearestPickup();
      if (item) {
        player.holding = item.id;
        player.prepared = item.prepared || null;
        item.held = true;
        audio.playKey(itemCatalog[item.id].audioKey);
        for (let i = 0; i < 8; i++) motes.push({ x: item.x, y: item.y, life: 0.45 + Math.random() * 0.35, seed: Math.random() * 8 });
      }
    } else if (!inHandoffZone()) {
      resetItem(player.holding);
      player.holding = null;
      player.prepared = null;
    }
  }

  function update(dt) {
    let dx = 0;
    let dy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
    tryMove(dx, dy, dt);

    if (interactPressed) {
      interact();
      interactPressed = false;
    }

    bubblePulse += dt * 4;
    if (successPulse > 0) successPulse -= dt;
    if (customer.phase > 0) customer.phase -= dt;
    if (customer.phase <= 0 && customer.mood !== 'happy') customer.mood = 'wait';

    if (askTimer > 0) {
      askTimer -= dt;
      if (askTimer <= 0) askCustomer();
    }

    if (nextCustomerTimer > 0) {
      nextCustomerTimer -= dt;
      if (nextCustomerTimer <= 0) setNewCustomer();
    }

    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.life -= dt;
      c.vy += 240 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.y > 524) {
        c.y = 524;
        c.vy *= -0.38;
        c.vx *= 0.78;
      }
      if (c.life <= 0) coins.splice(i, 1);
    }

    for (let i = motes.length - 1; i >= 0; i--) {
      motes[i].life -= dt;
      if (motes[i].life <= 0) motes.splice(i, 1);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    drawRoom();
    drawCounter();
    drawCustomer();
    drawItems();
    drawPlayer();
    drawParticles();
    drawBubble();
    drawProgressPips();
    drawVignette();
  }

  function drawRoom() {
    const wallTop = 92;
    const floorTop = 92;
    ctx.fillStyle = '#1f2530';
    ctx.fillRect(0, 0, W, H);

    // Warm plaster wall with subtle tile-like pixels.
    ctx.fillStyle = '#3a4354';
    ctx.fillRect(28, 28, W - 56, wallTop - 28);
    for (let x = 44; x < W - 44; x += 64) {
      ctx.fillStyle = x % 128 === 44 ? '#414b5e' : '#333b4b';
      ctx.fillRect(x, 45, 38, 6);
      ctx.fillRect(x + 12, 68, 32, 5);
    }

    // Wooden floor planks: warmer, more shop-like, less abstract grey-box.
    ctx.fillStyle = '#5b3a2d';
    ctx.fillRect(28, floorTop, W - 56, H - floorTop - 28);
    for (let y = floorTop; y < H - 28; y += 34) {
      const tone = ((y / 34) | 0) % 2;
      ctx.fillStyle = tone ? '#654232' : '#704a36';
      ctx.fillRect(28, y, W - 56, 31);
      ctx.fillStyle = '#3a241d';
      ctx.fillRect(28, y + 31, W - 56, 3);
      for (let x = 44 + (tone * 36); x < W - 44; x += 118) {
        ctx.fillStyle = '#7e543d';
        ctx.fillRect(x, y + 8, 36, 3);
        ctx.fillStyle = '#4b3025';
        ctx.fillRect(x + 58, y + 20, 24, 3);
      }
    }

    // Walls/border.
    ctx.fillStyle = '#121720';
    obstacles.slice(0, 4).forEach((o) => ctx.fillRect(o.x, o.y, o.w, o.h));

    // Decorative back stock and display fixtures.
    drawBackWallShelves();
    drawShelf(116, 116, 350, 54, 3);
    drawShelf(116, 312, 278, 54, 2);
    drawWindow(48, 42);
    drawRug(424, 438, 142, 92);
    drawZonesAndStations();
  }

  function drawBackWallShelves() {
    ctx.fillStyle = '#2b1c17';
    ctx.fillRect(600, 73, 250, 18);
    ctx.fillStyle = '#8a6146';
    ctx.fillRect(608, 58, 45, 29);
    ctx.fillRect(672, 52, 38, 35);
    ctx.fillRect(730, 58, 50, 29);
    ctx.fillRect(801, 48, 35, 39);
    ctx.fillStyle = '#d6a65f';
    ctx.fillRect(614, 64, 33, 5);
    ctx.fillStyle = '#af6f4f';
    ctx.fillRect(678, 59, 25, 6);
    ctx.fillStyle = '#7db779';
    ctx.fillRect(737, 65, 34, 6);
    ctx.fillStyle = '#9ac2d9';
    ctx.fillRect(807, 56, 22, 7);
  }

  function drawWindow(x, y) {
    ctx.fillStyle = '#171d28';
    ctx.fillRect(x - 4, y - 4, 96, 52);
    ctx.fillStyle = '#7898b8';
    ctx.fillRect(x, y, 88, 44);
    ctx.fillStyle = '#b8d8ed';
    ctx.fillRect(x + 6, y + 5, 33, 15);
    ctx.fillRect(x + 49, y + 5, 30, 15);
    ctx.fillStyle = '#4e6f91';
    ctx.fillRect(x + 42, y, 5, 44);
    ctx.fillRect(x, y + 22, 88, 5);
  }

  function drawRug(x, y, w, h) {
    ctx.fillStyle = '#34202a';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#8f4d52';
    ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
    ctx.fillStyle = '#d28a61';
    for (let i = 0; i < 5; i++) ctx.fillRect(x + 19 + i * 23, y + 18, 10, h - 36);
  }

  function drawShelf(x, y, w, h, slots) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(x + 8, y + h + 6, w - 12, 16);
    ctx.fillStyle = '#4c2f22';
    ctx.fillRect(x - 8, y + h - 2, w + 16, 13);
    ctx.fillStyle = '#7a4d35';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#a56f46';
    ctx.fillRect(x, y, w, 12);
    ctx.fillStyle = '#3c241a';
    ctx.fillRect(x + 6, y + h - 9, w - 12, 6);
    const slotW = w / slots;
    for (let i = 1; i < slots; i++) {
      ctx.fillStyle = '#4a2d20';
      ctx.fillRect(x + i * slotW - 3, y + 11, 6, h - 17);
    }
    for (let i = 0; i < slots; i++) drawEmptyCrate(x + i * slotW + 12, y + 17, slotW - 24, h - 16);
  }

  function drawEmptyCrate(x, y, w, h) {
    ctx.fillStyle = '#5d3828';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#8b5a3e';
    ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
    ctx.fillStyle = 'rgba(255, 231, 176, 0.14)';
    ctx.fillRect(x + 9, y + 7, w - 18, 5);
  }

  function drawZonesAndStations() {
    for (const [id, z] of Object.entries(zones)) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(z.x + 6, z.y + z.h - 2, z.w, 14);
      ctx.fillStyle = z.color;
      ctx.fillRect(z.x, z.y, z.w, z.h);
      ctx.fillStyle = id === 'basket' ? '#d3a06b' : '#c08a5f';
      ctx.fillRect(z.x + 8, z.y + 8, z.w - 16, 12);
      if (id === 'basket') {
        ctx.fillStyle = '#6e4228';
        for (let x = z.x + 12; x < z.x + z.w - 8; x += 14) ctx.fillRect(x, z.y + 18, 5, z.h - 24);
      }
      if (shouldGlowZone(id)) drawGlow(z.x + z.w / 2, z.y + z.h / 2, Math.max(z.w, z.h) / 2, '#fff0a6');
    }
    for (const [id, st] of Object.entries(stations)) {
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(st.x + 6, st.y + st.h - 2, st.w, 14);
      ctx.fillStyle = st.color;
      ctx.fillRect(st.x, st.y, st.w, st.h);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(st.x + 9, st.y + 9, st.w - 18, 10);
      ctx.fillStyle = '#26313a';
      if (id === 'sink') {
        ctx.fillRect(st.x + 24, st.y + 27, st.w - 48, 26);
        ctx.fillStyle = '#bde6f2'; ctx.fillRect(st.x + 30, st.y + 32, st.w - 60, 12);
      } else if (id === 'cutting_board') {
        ctx.fillRect(st.x + 20, st.y + 30, st.w - 40, 8);
        ctx.fillRect(st.x + 48, st.y + 20, 7, 34);
      } else if (id === 'oven') {
        ctx.fillRect(st.x + 18, st.y + 22, st.w - 36, 38);
        ctx.fillStyle = '#f0a34b'; ctx.fillRect(st.x + 28, st.y + 34, st.w - 56, 12);
      } else if (id === 'pot') {
        ctx.fillRect(st.x + 20, st.y + 30, st.w - 40, 25);
        ctx.fillStyle = '#dfe6e9'; ctx.fillRect(st.x + 25, st.y + 24, st.w - 50, 8);
      }
      if (shouldGlowStation(id)) drawGlow(st.x + st.w / 2, st.y + st.h / 2, Math.max(st.w, st.h) / 2, '#fff0a6');
    }
  }

  function drawCounter() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.fillRect(counterFront.x + 12, counterFront.y + counterFront.h - 4, counterFront.w - 10, 26);
    ctx.fillStyle = '#37231d';
    ctx.fillRect(counterFront.x - 10, counterFront.y + 72, counterFront.w + 20, 26);
    ctx.fillStyle = '#5f3c2d';
    ctx.fillRect(counterFront.x, counterFront.y, counterFront.w, counterFront.h);
    ctx.fillStyle = '#9b6848';
    ctx.fillRect(counterFront.x + 8, counterFront.y + 8, counterFront.w - 16, counterFront.h - 16);
    ctx.fillStyle = '#c08a5f';
    ctx.fillRect(counterFront.x + 18, counterFront.y + 15, counterFront.w - 36, 18);
    ctx.fillStyle = '#6d4633';
    for (let x = counterFront.x + 28; x < counterFront.x + counterFront.w - 24; x += 42) {
      ctx.fillRect(x, counterFront.y + 43, 4, 74);
    }
    ctx.fillStyle = 'rgba(255, 231, 176, 0.20)';
    ctx.fillRect(handoff.x, handoff.y, handoff.w, handoff.h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.fillRect(handoff.x + 8, handoff.y + 8, handoff.w - 16, 8);
  }

  function drawCustomer() {
    const bob = Math.sin(bubblePulse) * 2;
    const moodLift = customer.mood === 'happy' ? -Math.sin(customer.phase * 10) * 5 : 0;
    drawShadow(customer.x, customer.y + 42, 48, 14);
    ctx.fillStyle = '#4d8ad8';
    ctx.fillRect(customer.x - 22, customer.y + 9 + bob + moodLift, 44, 48);
    ctx.fillStyle = '#f0b58e';
    ctx.fillRect(customer.x - 18, customer.y - 23 + bob + moodLift, 36, 36);
    ctx.fillStyle = '#5f3927';
    ctx.fillRect(customer.x - 20, customer.y - 26 + bob + moodLift, 40, 12);
    ctx.fillStyle = customer.mood === 'gentle' ? '#6f4a37' : '#32201a';
    ctx.fillRect(customer.x - 9, customer.y - 6 + bob + moodLift, 5, 5);
    ctx.fillRect(customer.x + 6, customer.y - 6 + bob + moodLift, 5, 5);
    if (customer.mood === 'happy') {
      ctx.fillStyle = '#f8d058';
      ctx.fillRect(customer.x - 28, customer.y + 12 + bob + moodLift, 9, 9);
      ctx.fillRect(customer.x + 19, customer.y + 12 + bob + moodLift, 9, 9);
    }
  }

  function drawItems() {
    const near = nearestPickup();
    for (const item of Object.values(items)) {
      if (item.held) continue;
      drawItemBase(item);
      if (near && near.id === item.id && !player.holding) drawGlow(item.x, item.y, 42, '#ffe7b0');
      drawItem(item.shape, item.x, item.y, 1.1);
    }
  }

  function drawItemBase(item) {
    const x = item.x;
    const y = item.y;
    if (item.shape === 'rock') {
      ctx.fillStyle = '#3c403f';
      ctx.fillRect(x - 34, y + 20, 68, 14);
      ctx.fillStyle = '#65705c';
      ctx.fillRect(x - 25, y + 10, 50, 16);
      ctx.fillStyle = '#78856f';
      ctx.fillRect(x - 17, y + 6, 34, 7);
      return;
    }
    ctx.fillStyle = '#3c241a';
    ctx.fillRect(x - 45, y + 23, 90, 16);
    ctx.fillStyle = '#765034';
    ctx.fillRect(x - 39, y + 10, 78, 25);
    ctx.fillStyle = '#a36b42';
    ctx.fillRect(x - 34, y + 14, 68, 8);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(x - 28, y + 29, 56, 4);
  }

  function drawPlayer() {
    drawShadow(player.x, player.y + 15, 43, 13);
    ctx.fillStyle = '#315a46';
    ctx.fillRect(player.x - 15, player.y + 13, 30, 15);
    ctx.fillStyle = '#5fb882';
    ctx.fillRect(player.x - 15, player.y - 8, 30, 31);
    ctx.fillStyle = '#78d09c';
    ctx.fillRect(player.x - 9, player.y - 4, 18, 8);
    ctx.fillStyle = '#d99877';
    ctx.fillRect(player.x - 13, player.y - 33, 26, 25);
    ctx.fillStyle = '#493025';
    ctx.fillRect(player.x - 15, player.y - 37, 30, 10);
    ctx.fillRect(player.x - 11, player.y - 42, 22, 7);
    ctx.fillStyle = '#261a17';
    ctx.fillRect(player.x + player.face * 4, player.y - 23, 5, 5);
    ctx.fillStyle = '#3d7356';
    ctx.fillRect(player.x - 17, player.y + 25, 11, 9);
    ctx.fillRect(player.x + 6, player.y + 25, 11, 9);
    if (player.holding) {
      drawItem(items[player.holding].shape, player.x, player.y - 58, 0.82);
      if (player.prepared) drawPreparedSpark(player.x + 24, player.y - 77);
    }
  }

  function drawPreparedSpark(x, y) {
    ctx.fillStyle = '#fff0a6';
    ctx.fillRect(x - 3, y - 11, 6, 22);
    ctx.fillRect(x - 11, y - 3, 22, 6);
    ctx.fillStyle = '#f7cc45';
    ctx.fillRect(x - 2, y - 2, 4, 4);
  }

  function drawItem(shape, x, y, s) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(s, s);
    drawShadow(0, 20, 40, 10);
    if (shape === 'apple') drawApple();
    else if (shape === 'banana') drawBanana();
    else if (shape === 'carrot') drawCarrot();
    else if (shape === 'bread') drawBread();
    else if (shape === 'cup') drawCup();
    else if (shape === 'tomato') drawTomato();
    else if (shape === 'cheese') drawCheese();
    else if (shape === 'milk') drawMilk();
    else if (shape === 'plate') drawPlate();
    else if (shape === 'bowl') drawBowl();
    else if (shape === 'kettle') drawKettle();
    else if (shape === 'knife') drawKnife();
    else drawRock();
    ctx.restore();
  }

  function drawPixelSprite(rows, palette, pixel = 3) {
    const maxW = Math.max(...rows.map((r) => r.length));
    const ox = -Math.floor((maxW * pixel) / 2);
    const oy = -Math.floor((rows.length * pixel) / 2);
    for (let row = 0; row < rows.length; row++) {
      for (let col = 0; col < rows[row].length; col++) {
        const key = rows[row][col];
        const color = palette[key];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(ox + col * pixel, oy + row * pixel, pixel, pixel);
      }
    }
  }

  function drawApple() {
    drawPixelSprite([
      '.......ss.......',
      '......sLLL......',
      '.....kkLLk......',
      '...kkRRRRRkk....',
      '..kRRrrrrRRk....',
      '.kRrrrhrRrrRk...',
      '.kRrrrrrrrrRk...',
      'kRrrrrrrrrrrRk..',
      'kRrrrrrrrrrrRk..',
      'kRrrrrrrrrrrRk..',
      '.kRrrrrrrrrRk...',
      '.kkRrrrrrrRkk...',
      '..kkRRrrRRkk....',
      '....kkkkkk......'
    ], {
      k: '#2a1718', R: '#a62531', r: '#dd3e47', h: '#ff9b8b', s: '#6b3d21', L: '#58a65c'
    }, 3);
  }

  function drawBanana() {
    drawPixelSprite([
      '..............kk..',
      '............kbbk..',
      '..........kkbYYk..',
      '........kkbYYYYk..',
      '......kkbYYYYYk...',
      '....kkbYYYYYkk....',
      '...kbYYYYYkk......',
      '..kbYYYYkk........',
      '..kYYYYk..........',
      '..kYYYk...........',
      '...kkk............'
    ], {
      k: '#3b2414', b: '#c98b24', Y: '#ffd65a'
    }, 3);
  }

  function drawCarrot() {
    drawPixelSprite([
      '.....g...g...g....',
      '...ggg.ggg.ggg....',
      '....ggggggggg.....',
      '.......kkk........',
      '......kOOOk.......',
      '.....kOOOOOk......',
      '.....kOHoOOk......',
      '......kOOOk.......',
      '......kOOOk.......',
      '.......kOk........',
      '.......kOk........',
      '........k.........'
    ], {
      k: '#3b2115', O: '#ef812b', o: '#c95a21', H: '#ffc36a', g: '#4aa45a'
    }, 3);
  }

  function drawBread() {
    drawPixelSprite([
      '.....kkkkkkkk.....',
      '...kkBBBBBBBBkk...',
      '..kBBBBBBBBBBBBk..',
      '.kBBBBBBBBBBBBBBk.',
      '.kBBbbbbbbbbBBbk.',
      'kBBbbCbbCbbCbbBk',
      'kBBbbbbbbbbbbbbk',
      'kBBbbbbbbbbbbbbk',
      '.kBbbbbbbbbbbbBk.',
      '..kkkkkkkkkkkkk..'
    ], {
      k: '#3b2415', B: '#a66535', b: '#d8944f', C: '#f1c57a'
    }, 3);
  }

  function drawCup() {
    drawPixelSprite([
      '.....ssss.........',
      '......ss..ss......',
      '....ssssssss......',
      '..kkkkkkkkkkk.....',
      '..kWWWWWWWWWk.....',
      '..kWcccccccWkkk...',
      '..kWcccccccWcCk...',
      '..kWcccccccWcCk...',
      '..kWcccccccWkk....',
      '..kWcccccccWk.....',
      '...kWWWWWkkk......',
      '....kkkkk.........'
    ], {
      k: '#1e2a33', W: '#e7f8ff', c: '#83c7e7', C: '#bcecff', s: '#d5e9f5'
    }, 3);
  }

  function drawRock() {
    drawPixelSprite([
      '......kkkkk.......',
      '....kkGGGGGkk.....',
      '..kkGGGGgGGGGk....',
      '.kGGGgGGGGGGGGk...',
      'kGGGGGGGGggGGGGk..',
      'kGGGGGGGGGGGGGGk..',
      '.kGGgGGGGGGGGGk...',
      '..kkGGGGGGGGkk....',
      '....kkkkkkkk......'
    ], {
      k: '#282b30', G: '#7c838c', g: '#a4aab1'
    }, 3);
  }

  function drawTomato() {
    drawPixelSprite([
      '......gggg.......',
      '....ggkggkg......',
      '...kkRRRRRkk.....',
      '..kRRrrrrRRk.....',
      '.kRrrrhrRrrRk....',
      '.kRrrrrrrrrRk....',
      '.kRrrrrrrrrRk....',
      '..kRrrrrrrRk.....',
      '...kkRRRRkk......',
      '.....kkkk........'
    ], { k: '#2a1718', R: '#a6222e', r: '#df3f42', h: '#ff9a86', g: '#3f9b4d' }, 3);
  }

  function drawCheese() {
    drawPixelSprite([
      '....kkkkkkkk......',
      '...kYYYYYYYk......',
      '..kYYYYYYkk.......',
      '.kYYYYYkk.........',
      'kYYYYYk...........',
      'kYYoYYkkkkkk......',
      'kYYYYYYYYYYk......',
      'kYoYYYYoYYYk......',
      'kkkkkkkkkkkk......'
    ], { k: '#5a3717', Y: '#f5c94d', o: '#b87a23' }, 3);
  }

  function drawMilk() {
    drawPixelSprite([
      '.....kkkk.........',
      '....kBBBBk........',
      '....kWWWWk........',
      '...kWWWWWWk.......',
      '...kWccccWk.......',
      '...kWccccWk.......',
      '...kWcBBcWk.......',
      '...kWccccWk.......',
      '...kWWWWWWk.......',
      '....kkkkkk........'
    ], { k: '#1e2a33', W: '#f3fbff', c: '#b8ddeb', B: '#6fa9d4' }, 3);
  }

  function drawPlate() {
    drawPixelSprite([
      '.....kkkkkkk......',
      '...kkWWWWWWWkk....',
      '..kWWccccccWWk....',
      '.kWWccccccccWk....',
      '.kWcccccccccWk....',
      '.kWWccccccccWk....',
      '..kWWccccccWWk....',
      '...kkWWWWWWWkk....',
      '.....kkkkkkk......'
    ], { k: '#2c3440', W: '#f2f4ec', c: '#b8cad5' }, 3);
  }

  function drawBowl() {
    drawPixelSprite([
      '....kkkkkkkk......',
      '..kkWWWWWWWWkk....',
      '.kWccccccccWWk....',
      '.kWccccccccWWk....',
      '..kWWWWWWWWk......',
      '...kBBBBBBk.......',
      '....kkkkkk........'
    ], { k: '#26313a', W: '#efe8dd', c: '#86b8d4', B: '#6d8ea7' }, 3);
  }

  function drawKettle() {
    drawPixelSprite([
      '......ssss........',
      '.......ss.........',
      '....kkkkkkkk......',
      '..kkMMMMMMMMkk....',
      '.kMMmmmmmmmmMk....',
      '.kMmmmmmmmmMMkk...',
      '.kMmmmmmmmmMMmkk..',
      '.kMmmmmmmmmMMkk...',
      '..kMMMMMMMMMk.....',
      '...kkkkkkkkk......'
    ], { k: '#20262d', M: '#8fa4ad', m: '#c5d4d8', s: '#dce6e9' }, 3);
  }

  function drawKnife() {
    drawPixelSprite([
      '...........kk.....',
      '.........kkSSk....',
      '.......kkSSSk.....',
      '.....kkSSSk.......',
      '...kkSSSk.........',
      '..kHHHk...........',
      '..kHHk............',
      '..kkk.............'
    ], { k: '#20242c', S: '#d8e2e7', H: '#8a5732' }, 3);
  }

  function drawParticles() {
    for (const c of coins) {
      ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
      ctx.fillStyle = '#f7cc45';
      ctx.fillRect(c.x - 5, c.y - 5, 10, 10);
      ctx.fillStyle = '#fff0a6';
      ctx.fillRect(c.x - 2, c.y - 4, 3, 8);
      ctx.globalAlpha = 1;
    }
    for (const m of motes) {
      const a = Math.max(0, m.life * 1.8);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fff0b8';
      ctx.fillRect(m.x + Math.cos(m.seed + m.life * 8) * 24, m.y + Math.sin(m.seed * 2 + m.life * 8) * 18, 5, 5);
      ctx.globalAlpha = 1;
    }
  }

  function drawBubble() {
    if (!audioReady) return;
    const x = customer.x + 68;
    const y = customer.y - 42 + Math.sin(bubblePulse) * 3;
    const r = 31 + Math.sin(bubblePulse * 1.8) * 1.5;
    ctx.fillStyle = '#fff2c9';
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.fillRect(x - 12, y + r - 3, 15, 18);
    ctx.fillStyle = '#29313d';
    drawSpeakerIcon(x, y, 1);
    drawOrderSlots(x, y + r - 16);
  }

  function drawSpeakerIcon(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillRect(-17, -8, 10, 16);
    ctx.fillRect(-7, -13, 9, 26);
    ctx.fillRect(7, -9, 4, 18);
    ctx.fillRect(15, -14, 4, 28);
    ctx.restore();
  }

  function drawOrderSlots(x, y) {
    if (!customer.order) return;
    const total = customer.order.targetItemIds.length;
    const remaining = customer.remaining.length;
    const size = 11;
    const gap = 5;
    const start = x - ((total * size + (total - 1) * gap) / 2);
    for (let i = 0; i < total; i++) {
      const done = i < total - remaining;
      ctx.fillStyle = done ? '#86d889' : '#d7b96f';
      ctx.fillRect(start + i * (size + gap), y, size, size);
      ctx.fillStyle = done ? '#396b46' : '#8a6532';
      ctx.fillRect(start + i * (size + gap) + 3, y + 3, size - 6, size - 6);
    }
  }

  function drawProgressPips() {
    const x = 42;
    const y = 44;
    for (let i = 0; i < CONTENT.lessons.length; i++) {
      ctx.fillStyle = i < activeLessonIndex ? '#86d889' : i === activeLessonIndex ? '#ffe7b0' : '#4e5665';
      ctx.fillRect(x + i * 20, y, 12, 12);
    }
    const needed = ACTIVE_LESSON.successesToAdvance || 5;
    if (needed < 100) {
      for (let i = 0; i < needed; i++) {
        ctx.fillStyle = i < (progress.completedToday || 0) ? '#f7cc45' : '#3e4654';
        ctx.fillRect(x + i * 15, y + 22, 9, 9);
      }
    }
  }

  function drawGlow(x, y, r, color) {
    ctx.save();
    ctx.globalAlpha = 0.28 + Math.sin(bubblePulse * 2) * 0.08;
    ctx.fillStyle = color;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }

  function drawShadow(x, y, w, h) {
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#05070b';
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.restore();
  }

  function drawVignette() {
    if (successPulse > 0) {
      ctx.save();
      ctx.globalAlpha = successPulse * 0.18;
      ctx.fillStyle = '#fff0a6';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  function loop(now) {
    const dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function bootAudio() {
    audioReady = true;
    document.getElementById('start').hidden = true;
    setNewCustomer();
  }

  document.getElementById('start').addEventListener('click', bootAudio, { once: true });
  if (new URLSearchParams(window.location.search).has('autostart')) bootAudio();
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') interactPressed = true;
    if (e.code === 'KeyR') askTimer = 0.01;
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  requestAnimationFrame(loop);
})();
