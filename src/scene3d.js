import * as THREE from 'three';

// 《無盡星港》即時 3D 戰場：寫實軍事科幻艦船、炮塔追蹤、近防曳光、
// 垂直發射追蹤飛彈、磁軌炮、爆炸粒子與可拖曳鏡頭。

function metalTexture(base, plate, accent, label) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${Math.random() > .5 ? '255,255,255' : '0,0,0'},${Math.random() * .07})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  g.strokeStyle = plate; g.lineWidth = 2;
  for (let x = 0; x <= 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  for (let y = 0; y <= 256; y += 52) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,.5)';
  for (let x = 8; x < 256; x += 64) for (let y = 8; y < 256; y += 52) {
    g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill();
    g.beginPath(); g.arc(x + 48, y, 2.2, 0, 7); g.fill();
  }
  g.fillStyle = accent; g.fillRect(0, 196, 256, 12);
  g.fillStyle = 'rgba(0,0,0,.55)';
  for (let x = -20; x < 280; x += 34) { g.save(); g.translate(x, 202); g.rotate(-.6); g.fillRect(0, -9, 15, 18); g.restore(); }
  g.fillStyle = 'rgba(240,238,230,.82)';
  g.font = '900 30px Arial'; g.fillText(label, 16, 44);
  g.font = '700 13px Arial'; g.fillText('NO STEP · 07', 16, 66);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function glowTexture(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(.35, outer); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function planetTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  const bands = ['#5d6d7a', '#7d8b93', '#4a5a66', '#93a0a2', '#66757e', '#87959a', '#55646e', '#7c8a90'];
  let y = 0;
  for (let i = 0; y < 256; i++) {
    const h = 14 + Math.random() * 30;
    g.fillStyle = bands[i % bands.length]; g.fillRect(0, y, 512, h + 2);
    g.fillStyle = 'rgba(255,255,255,.06)';
    for (let x = 0; x < 512; x += 8) g.fillRect(x, y + Math.sin(x * .05 + i) * 3, 8, 2);
    y += h;
  }
  g.fillStyle = 'rgba(198,120,70,.5)';
  g.beginPath(); g.ellipse(340, 150, 58, 20, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(230,170,110,.45)';
  g.beginPath(); g.ellipse(340, 150, 34, 11, 0, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// 艦體：六角截面沿長度收分的稜柱，艦艏在 +X
function hullGeometry(len, wid, hei) {
  const sections = [
    { x: -len / 2, w: wid * .82, h: hei * .9 },
    { x: -len * .18, w: wid, h: hei },
    { x: len * .22, w: wid * .92, h: hei * .94 },
    { x: len * .42, w: wid * .55, h: hei * .72 },
    { x: len / 2, w: wid * .12, h: hei * .34 }
  ];
  const ring = s => [
    [s.x, s.h / 2, -s.w * .32], [s.x, s.h / 2, s.w * .32],
    [s.x, s.h * .08, s.w / 2], [s.x, -s.h / 2, s.w * .3],
    [s.x, -s.h / 2, -s.w * .3], [s.x, s.h * .08, -s.w / 2]
  ];
  const pos = [], uv = [], idx = [];
  sections.forEach((s, si) => ring(s).forEach((p, pi) => {
    pos.push(...p); uv.push(si * .55, pi / 6);
  }));
  for (let s = 0; s < sections.length - 1; s++) for (let p = 0; p < 6; p++) {
    const a = s * 6 + p, b = s * 6 + (p + 1) % 6, c2 = a + 6, d = b + 6;
    idx.push(a, c2, b, b, c2, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

const MAT = {};
function initMats() {
  if (MAT.hull) return;
  const mk = (base, plate, accent, label, rough = .58, metal = .5) => new THREE.MeshStandardMaterial({
    map: metalTexture(base, plate, accent, label), roughness: rough, metalness: metal, flatShading: true
  });
  MAT.hull = mk('#6d767f', 'rgba(20,26,32,.75)', '#c85a1e', 'ES-01');
  MAT.hullDark = mk('#454e57', 'rgba(14,18,22,.8)', '#8a929c', 'ES-02');
  MAT.enemy = mk('#71604f', 'rgba(24,18,14,.8)', '#a83226', 'XV-9');
  MAT.enemyDark = mk('#423a34', 'rgba(16,12,10,.85)', '#7a2a20', 'XV-4');
  MAT.gunmetal = new THREE.MeshStandardMaterial({ color: 0x2c333b, roughness: .42, metalness: .78 });
  MAT.barrel = new THREE.MeshStandardMaterial({ color: 0x1d2229, roughness: .35, metalness: .85 });
  MAT.radiator = new THREE.MeshStandardMaterial({ color: 0x6e3a26, roughness: .6, metalness: .4, emissive: 0x38160a, emissiveIntensity: .7 });
  MAT.window = new THREE.MeshStandardMaterial({ color: 0x0c1418, emissive: 0x9fe4f2, emissiveIntensity: 1.6, roughness: .3 });
  MAT.windowWarm = new THREE.MeshStandardMaterial({ color: 0x181008, emissive: 0xffc37a, emissiveIntensity: 1.5, roughness: .3 });
}

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, mat, seg = 14) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.castShadow = true; return m;
}

// 炮塔：底座 + 炮室 + 雙/三聯裝炮管，炮管組可俯仰
function makeTurret(barrels, scale = 1) {
  const g = new THREE.Group();
  const base = cyl(.34 * scale, .42 * scale, .22 * scale, MAT.gunmetal, 18);
  base.position.y = .1 * scale; g.add(base);
  const housing = box(.78 * scale, .34 * scale, .62 * scale, MAT.gunmetal, -.05 * scale, .36 * scale, 0);
  g.add(housing);
  const pitch = new THREE.Group(); pitch.position.set(.18 * scale, .4 * scale, 0); g.add(pitch);
  const muzzles = [];
  for (let i = 0; i < barrels; i++) {
    const z = (i - (barrels - 1) / 2) * .2 * scale;
    const barrel = cyl(.045 * scale, .06 * scale, 1.25 * scale, MAT.barrel, 10);
    barrel.rotation.z = -Math.PI / 2; barrel.position.set(.62 * scale, 0, z); pitch.add(barrel);
    const brake = cyl(.075 * scale, .075 * scale, .2 * scale, MAT.barrel, 10);
    brake.rotation.z = -Math.PI / 2; brake.position.set(1.16 * scale, 0, z); pitch.add(brake);
    const mz = new THREE.Object3D(); mz.position.set(1.3 * scale, 0, z); pitch.add(mz);
    muzzles.push(mz);
  }
  g.userData = { pitch, muzzles, recoil: 0 };
  return g;
}

function makeShip(opts) {
  initMats();
  const { len = 7, wid = 1.9, hei = 1.5, mat = MAT.hull, mat2 = MAT.hullDark,
    turrets = 2, barrels = 2, carrier = false, drone = false, accent = 0xff7a26 } = opts;
  const ship = new THREE.Group();
  const hull = new THREE.Mesh(hullGeometry(len, wid, hei), mat);
  hull.castShadow = hull.receiveShadow = true; ship.add(hull);

  // 甲板結構與裝甲板
  ship.add(box(len * .5, hei * .22, wid * .62, mat2, -len * .08, hei * .58, 0));
  for (const s of [-1, 1]) {
    ship.add(box(len * .42, hei * .5, .09, mat2, len * .02, hei * .05, s * wid * .5));
    // 散熱片
    for (let i = 0; i < 4; i++)
      ship.add(box(.7, hei * .62, .05, MAT.radiator, -len * .3 + i * .24, hei * .28, s * wid * .56));
    // 舷窗燈帶
    ship.add(box(len * .36, .07, .04, MAT.windowWarm, len * .05, hei * .3, s * (wid * .5 + .03)));
  }
  if (carrier) {
    ship.add(box(len * .78, .16, wid * 1.5, mat2, 0, hei * .72, 0));
    ship.add(box(len * .7, .05, .3, MAT.window, 0, hei * .82, 0));
    for (let i = 0; i < 5; i++) ship.add(box(.5, .14, .34, MAT.gunmetal, -len * .3 + i * len * .15, hei * .86, wid * .45));
  }
  // 艦橋與感測器桅杆
  const bridge = box(len * .16, hei * .62, wid * .5, mat2, -len * .22, hei * .95, 0); ship.add(bridge);
  ship.add(box(len * .17, .13, wid * .52, MAT.window, -len * .22, hei * 1.18, 0));
  const mast = cyl(.035, .05, hei * 1.15, MAT.gunmetal, 8);
  mast.position.set(-len * .3, hei * 1.55, 0); ship.add(mast);
  const radar = box(.62, .34, .06, MAT.gunmetal, -len * .3, hei * 1.95, 0); ship.add(radar);
  ship.userData.radar = radar;
  for (const s of [-1, 1]) {
    const ant = cyl(.012, .012, hei * .8, MAT.barrel, 5);
    ant.position.set(-len * .36, hei * 1.3, s * wid * .3); ant.rotation.x = s * .18; ship.add(ant);
  }
  // 引擎噴口與尾焰
  const flames = [];
  const nozzleZ = drone ? [0] : [-wid * .26, 0, wid * .26];
  for (const z of nozzleZ) {
    const nz = cyl(wid * .13, wid * .19, .55, MAT.barrel, 16);
    nz.rotation.z = Math.PI / 2; nz.position.set(-len / 2 - .18, 0, z); ship.add(nz);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(wid * .13, 1.5, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: .34, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    flame.rotation.z = Math.PI / 2; flame.position.set(-len / 2 - 1.1, 0, z); ship.add(flame);
    flames.push(flame);
  }
  ship.userData.flames = flames;
  // 航行燈
  const mkLight = (color, x, y, z) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture('#ffffff', color), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    s.scale.setScalar(.55); s.position.set(x, y, z); ship.add(s); return s;
  };
  mkLight('rgba(255,60,50,.85)', len * .18, hei * .2, -wid * .56);
  mkLight('rgba(70,255,150,.85)', len * .18, hei * .2, wid * .56);
  mkLight('rgba(255,200,120,.9)', -len * .3, hei * 2.15, 0);

  // 炮塔
  const turretList = [];
  const spots = turrets === 1 ? [[len * .26, hei * .62, 0]]
    : turrets === 2 ? [[len * .28, hei * .62, 0], [-len * .02, hei * .68, 0]]
    : [[len * .3, hei * .62, 0], [len * .02, hei * .7, wid * .3], [len * .02, hei * .7, -wid * .3], [-len * .38, hei * .55, 0]];
  for (const [x, y, z] of spots.slice(0, turrets)) {
    const t = makeTurret(barrels, Math.max(.8, len / 6.8));
    t.position.set(x, y, z); ship.add(t); turretList.push(t);
  }
  ship.userData.turrets = turretList;

  // 垂直發射系統艙蓋
  const vls = [];
  if (!drone) for (let i = 0; i < 8; i++) {
    const cell = box(.3, .07, .3, MAT.gunmetal, -len * .05 + (i % 4) * .36, hei * .72, (i < 4 ? -1 : 1) * wid * .22);
    ship.add(cell);
    const anchor = new THREE.Object3D();
    anchor.position.set(cell.position.x, hei * .8, cell.position.z); ship.add(anchor); vls.push(anchor);
  }
  ship.userData.vls = vls;
  ship.userData.accent = accent;
  return ship;
}

export class BattleScene {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas; this.hooks = hooks;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05070b);
    this.scene.fog = new THREE.FogExp2(0x05070b, 0.0075);
    this.camera = new THREE.PerspectiveCamera(46, 1, .1, 600);

    // 鏡頭軌道
    this.theta = .5; this.phi = 1.12; this.radius = 27;
    this.targetTheta = .5; this.targetPhi = 1.12; this.targetRadius = 27;
    this.shake = 0; this.lastInteract = 0;
    this.bindPointer();

    // 燈光
    this.scene.add(new THREE.HemisphereLight(0xa8c4d8, 0x241a10, 1.0));
    const sun = new THREE.DirectionalLight(0xfff0da, 2.6);
    sun.position.set(24, 30, 14); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -26; sun.shadow.camera.right = 26;
    sun.shadow.camera.top = 20; sun.shadow.camera.bottom = -20;
    this.scene.add(sun);
    const rim = new THREE.PointLight(0xff7a26, 520, 90, 1.9); rim.position.set(20, 4, -18); this.scene.add(rim);
    const fill = new THREE.PointLight(0x9fd4e8, 200, 80, 1.9); fill.position.set(-22, 6, 16); this.scene.add(fill);

    this.buildBackdrop();
    initMats();

    // 我方艦隊：旗艦 / 巡洋艦 / 護衛艦
    this.fleet = new THREE.Group(); this.scene.add(this.fleet);
    this.flagship = makeShip({ len: 9.5, wid: 2.5, hei: 1.9, turrets: 4, barrels: 3 });
    this.flagship.position.set(-7.4, .4, 0); this.flagship.rotation.y = -.12;
    this.cruiser = makeShip({ len: 7.4, wid: 2, hei: 1.6, turrets: 3, barrels: 2, mat: MAT.hullDark, mat2: MAT.hull });
    this.cruiser.position.set(-9.4, 2.7, -5.4); this.cruiser.rotation.y = -.2;
    this.frigate = makeShip({ len: 5.6, wid: 1.5, hei: 1.2, turrets: 2, barrels: 2 });
    this.frigate.position.set(-8.6, -2.3, 4.8); this.frigate.rotation.y = -.05;
    this.fleet.add(this.flagship, this.cruiser, this.frigate);
    this.playerShips = [this.flagship, this.cruiser, this.frigate];
    this.playerBase = this.playerShips.map(ship => ship.position.clone());
    // 手動操控狀態：offset 為旗艦相對基準位置的位移（x 前後、z 左右）
    this.manual = true; this.paused = false;
    this.moveVec = new THREE.Vector2(); this.flagOffset = new THREE.Vector2();
    this.flagVel = new THREE.Vector2(); this.followOffset = new THREE.Vector2();
    this.focusOn = false;
    this.focusRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.7, .06, 8, 42),
      new THREE.MeshBasicMaterial({ color: 0xffb02e, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.focusRing.visible = false; this.scene.add(this.focusRing);

    // 護盾泡
    this.shield = new THREE.Mesh(
      new THREE.SphereGeometry(6.4, 28, 18),
      new THREE.MeshBasicMaterial({ color: 0x57d7e8, transparent: true, opacity: 0, wireframe: true, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.shield.position.set(-9.4, .3, 0); this.shield.scale.set(1.15, .62, 1);
    this.scene.add(this.shield);
    this.shieldOn = false;

    this.enemyGroup = null; this.enemyType = null; this.enemyShips = [];
    this.projectiles = []; this.missiles = []; this.particles = []; this.beams = [];
    this.timers = { volley: .4, missile: 2.2, rail: 6, enemy: 1.1, ciws: 0 };
    this.clock = new THREE.Clock();
    this.time = 0; this.speed = 1; this.running = true;
    this.railCharge = 0;
    this.chargeGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture('#ffffff', 'rgba(87,215,232,.9)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0
    }));
    this.chargeGlow.scale.setScalar(2.2); this.scene.add(this.chargeGlow);

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  buildBackdrop() {
    // 星野
    const n = 1800, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const palette = [[1, 1, 1], [.75, .85, 1], [1, .88, .72], [.65, .95, 1]];
    for (let i = 0; i < n; i++) {
      const r = 190 + Math.random() * 160, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph) * .7;
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const c = palette[(Math.random() * palette.length) | 0], b = .35 + Math.random() * .65;
      col.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.15, vertexColors: true, sizeAttenuation: false, fog: false })));

    // 氣態巨行星
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(34, 48, 32),
      new THREE.MeshStandardMaterial({ map: planetTexture(), roughness: .95, metalness: 0 })
    );
    planet.position.set(-108, -80, -175); this.scene.add(planet);
    this.planet = planet;

    // 星雲微光
    for (const [x, y, z, s, c] of [[-90, 34, -140, 150, 'rgba(70,110,140,.5)'], [70, 44, -160, 170, 'rgba(140,90,60,.42)'], [-30, -50, -150, 130, 'rgba(60,90,120,.4)']]) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture(c, 'rgba(0,0,0,0)'), transparent: true, opacity: .34, depthWrite: false, fog: false
      }));
      sp.position.set(x, y, z); sp.scale.set(s, s * .55, 1); this.scene.add(sp);
    }

    // 遠方星港環站
    const port = new THREE.Group();
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x39434e, roughness: .6, metalness: .6 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(15, 1.1, 10, 48), ringMat); port.add(ring);
    const hub = cyl(2.2, 2.2, 7, ringMat, 18); hub.rotation.x = Math.PI / 2; port.add(hub);
    for (let i = 0; i < 6; i++) {
      const spoke = box(14, .5, .5, ringMat);
      spoke.rotation.z = i * Math.PI / 3; port.add(spoke);
      const a = i * Math.PI / 3;
      const lamp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture('#ffffff', 'rgba(255,190,110,.9)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
      }));
      lamp.scale.setScalar(2.4); lamp.position.set(Math.cos(a) * 15, Math.sin(a) * 15, 0); port.add(lamp);
    }
    port.position.set(-52, 25, -92); port.rotation.set(.5, .7, .2);
    this.scene.add(port); this.port = port;
  }

  bindPointer() {
    const el = this.canvas, pointers = new Map();
    let lastPinch = 0;
    el.addEventListener('pointerdown', e => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      el.setPointerCapture(e.pointerId); this.lastInteract = this.time;
    });
    el.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return;
      const prev = pointers.get(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.lastInteract = this.time;
      if (pointers.size === 1) {
        this.targetTheta -= (e.clientX - prev.x) * .005;
        this.targetPhi = THREE.MathUtils.clamp(this.targetPhi - (e.clientY - prev.y) * .004, .55, 1.45);
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (lastPinch) this.targetRadius = THREE.MathUtils.clamp(this.targetRadius * lastPinch / d, 15, 46);
        lastPinch = d;
      }
    });
    const end = e => { pointers.delete(e.pointerId); lastPinch = 0; };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', e => {
      e.preventDefault(); this.lastInteract = this.time;
      this.targetRadius = THREE.MathUtils.clamp(this.targetRadius + Math.sign(e.deltaY) * 2.2, 15, 46);
    }, { passive: false });
  }

  resetCamera() { this.targetTheta = .5; this.targetPhi = 1.12; this.targetRadius = 27; this.lastInteract = this.time; }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    const mobile = Math.min(w, h) < 720;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.6 : 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  setEnemy(type) {
    if (this.enemyType === type && this.enemyGroup) return;
    this.enemyType = type;
    if (this.enemyGroup) { this.scene.remove(this.enemyGroup); }
    const g = new THREE.Group(); this.enemyShips = [];
    const add = (ship, x, y, z, ry = Math.PI + .14) => {
      ship.position.set(x, y, z); ship.rotation.y = ry; ship.userData.baseY = y;
      g.add(ship); this.enemyShips.push(ship); return ship;
    };
    if (type === 'drone') {
      for (let i = 0; i < 5; i++)
        add(makeShip({ len: 3.1, wid: 1.15, hei: .9, turrets: 1, barrels: 1, drone: true, mat: MAT.enemy, mat2: MAT.enemyDark }),
          8.6 + (i % 2) * 2.6, (i - 2) * 2.05, (i - 2) * 2.4);
    } else if (type === 'raider') {
      add(makeShip({ len: 6.4, wid: 1.7, hei: 1.35, turrets: 2, barrels: 2, mat: MAT.enemy, mat2: MAT.enemyDark }), 9.8, .2, 0);
    } else if (type === 'cruiser') {
      add(makeShip({ len: 8.6, wid: 2.3, hei: 1.8, turrets: 3, barrels: 2, mat: MAT.enemy, mat2: MAT.enemyDark }), 10.2, .3, 0);
    } else if (type === 'carrier') {
      add(makeShip({ len: 10.5, wid: 2.8, hei: 1.9, turrets: 2, barrels: 2, carrier: true, mat: MAT.enemy, mat2: MAT.enemyDark }), 10.8, .4, 0);
    } else { // boss 無畏艦
      add(makeShip({ len: 15, wid: 4.1, hei: 3.1, turrets: 4, barrels: 3, mat: MAT.enemyDark, mat2: MAT.enemy }), 12.5, .8, 0);
      add(makeShip({ len: 4.6, wid: 1.3, hei: 1, turrets: 1, barrels: 2, mat: MAT.enemy, mat2: MAT.enemyDark }), 8.6, 3.4, -4.4);
      add(makeShip({ len: 4.6, wid: 1.3, hei: 1, turrets: 1, barrels: 2, mat: MAT.enemy, mat2: MAT.enemyDark }), 8.6, -2.6, 4.4);
    }
    this.enemyGroup = g; this.scene.add(g);
  }

  enemyCenter() {
    if (!this.enemyShips.length) return new THREE.Vector3(10, 0, 0);
    const v = new THREE.Vector3();
    this.enemyShips.forEach(s => v.add(s.position));
    return v.divideScalar(this.enemyShips.length);
  }

  aimTurrets(ships, target, dt) {
    const wp = new THREE.Vector3(), local = new THREE.Vector3();
    for (const ship of ships) for (const t of ship.userData.turrets || []) {
      t.getWorldPosition(wp);
      local.copy(target); ship.worldToLocal(local);
      const dx = local.x - t.position.x, dy = local.y - t.position.y, dz = local.z - t.position.z;
      const yaw = Math.atan2(-dz, dx);
      let diff = yaw - t.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      t.rotation.y += diff * Math.min(1, dt * 3.2);
      const pitch = Math.atan2(dy, Math.hypot(dx, dz));
      t.userData.pitch.rotation.z += (pitch - t.userData.pitch.rotation.z) * Math.min(1, dt * 3.2);
      t.userData.recoil = Math.max(0, t.userData.recoil - dt * 6);
      t.userData.pitch.position.x = .18 + -t.userData.recoil * .09;
    }
  }

  spawnTracer(from, to, color = 0xffd9a0, speed = 55, size = .05) {
    const dir = to.clone().sub(from), dist = dir.length(); dir.normalize();
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(size, size, 1.15, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mesh.position.copy(from);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    this.scene.add(mesh);
    this.projectiles.push({ mesh, dir, speed, left: dist });
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture('#ffffff', 'rgba(255,170,80,.9)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    flash.scale.setScalar(.85); flash.position.copy(from); this.scene.add(flash);
    this.particles.push({ obj: flash, vel: new THREE.Vector3(), life: .09, max: .09, fade: true });
  }

  burst(pos, { count = 26, color = 0xffa040, speed = 6, life = .8, size = .16, gravity = 0 } = {}) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(size, size, size),
        new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      m.position.copy(pos);
      const vel = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5)
        .normalize().multiplyScalar(speed * (.3 + Math.random()));
      this.scene.add(m);
      this.particles.push({ obj: m, vel, life: life * (.5 + Math.random()), max: life, fade: true, gravity, spin: Math.random() * 9 });
    }
  }

  fireVolley() {
    const target = this.enemyCenter();
    for (const ship of this.playerShips) for (const t of ship.userData.turrets || []) {
      t.userData.recoil = 1;
      for (const mz of t.userData.muzzles) {
        const from = new THREE.Vector3(); mz.getWorldPosition(from);
        const to = target.clone().add(new THREE.Vector3((Math.random() - .5) * 2.4, (Math.random() - .5) * 1.2, (Math.random() - .5) * 2.4));
        this.spawnTracer(from, to, 0xffd9a0, 60);
      }
    }
  }

  enemyFire() {
    const target = this.flagship.position.clone();
    for (const ship of this.enemyShips) for (const t of (ship.userData.turrets || []).slice(0, 2)) {
      t.userData.recoil = 1;
      for (const mz of t.userData.muzzles) {
        const from = new THREE.Vector3(); mz.getWorldPosition(from);
        const to = target.clone().add(new THREE.Vector3((Math.random() - .5) * 3.4, (Math.random() - .5) * 1.6, (Math.random() - .5) * 3.4));
        this.spawnTracer(from, to, 0xff8a5c, 46, .045);
      }
    }
    if (this.shieldOn) this.burst(new THREE.Vector3(-4.6, .6, 0), { count: 12, color: 0x57d7e8, speed: 3.4, life: .45, size: .1 });
  }

  launchMissiles(count = 4, fromEnemy = false) {
    const ships = fromEnemy ? this.enemyShips.slice(0, 1) : [this.cruiser, this.flagship];
    const target = fromEnemy ? this.flagship.position.clone() : this.enemyCenter();
    for (let i = 0; i < count; i++) {
      const ship = ships[i % ships.length];
      const anchors = ship.userData.vls || [];
      if (!anchors.length) continue;
      const from = new THREE.Vector3();
      anchors[(Math.random() * anchors.length) | 0].getWorldPosition(from);
      const missile = new THREE.Group();
      const body = cyl(.09, .11, .85, MAT.gunmetal, 10); missile.add(body);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(.09, .3, 10),
        new THREE.MeshStandardMaterial({ color: 0xb8402e, roughness: .5, metalness: .4 }));
      tip.position.y = .57; missile.add(tip);
      for (let f = 0; f < 4; f++) {
        const fin = box(.03, .3, .24, MAT.barrel, 0, -.34, 0);
        fin.rotation.y = f * Math.PI / 2; missile.add(fin);
      }
      const flame = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture('#ffffff', 'rgba(255,150,60,.95)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
      }));
      flame.scale.setScalar(.9); flame.position.y = -.55; missile.add(flame);
      missile.position.copy(from);
      this.scene.add(missile);
      const mid = from.clone().add(new THREE.Vector3(fromEnemy ? -3 : 3, 5.5 + Math.random() * 2, (Math.random() - .5) * 4));
      const end = target.clone().add(new THREE.Vector3((Math.random() - .5) * 2, (Math.random() - .5) * 1.2, (Math.random() - .5) * 2));
      this.missiles.push({ obj: missile, from, mid, end, t: 0, dur: 1.7 + Math.random() * .4, fromEnemy, smoke: 0 });
    }
  }

  railgun() {
    const from = new THREE.Vector3();
    const t = this.flagship.userData.turrets[0];
    if (t) t.userData.muzzles[1]?.getWorldPosition(from); else from.set(-4, 1, 0);
    const to = this.enemyCenter();
    const dir = to.clone().sub(from), dist = dir.length();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(.13, .2, dist, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xbdf3ff, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    beam.position.copy(from).add(to).multiplyScalar(.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    this.scene.add(beam);
    this.beams.push({ mesh: beam, life: .34, max: .34 });
    this.burst(to, { count: 40, color: 0x9fe4f2, speed: 8, life: .9, size: .15 });
    this.shake = Math.max(this.shake, .35);
    if (this.hooks.onRailgun) this.hooks.onRailgun();
  }

  orbitalStrike() {
    const target = this.enemyCenter();
    for (let i = 0; i < 5; i++) {
      const to = target.clone().add(new THREE.Vector3((Math.random() - .5) * 5, (Math.random() - .5) * 2, (Math.random() - .5) * 5));
      const from = to.clone().add(new THREE.Vector3(-7, 30, -4));
      const dir = to.clone().sub(from), dist = dir.length();
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(.3, .55, dist, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffb02e, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
      );
      beam.position.copy(from).add(to).multiplyScalar(.5);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      this.scene.add(beam);
      this.beams.push({ mesh: beam, life: .55, max: .55, delay: i * .13 });
      beam.visible = false;
    }
    this.burst(target, { count: 90, color: 0xffa040, speed: 11, life: 1.3, size: .22 });
    this.burst(target, { count: 40, color: 0xffe0b0, speed: 6, life: .8, size: .3 });
    this.shake = Math.max(this.shake, .8);
  }

  explodeEnemy(big = false) {
    const c = this.enemyCenter();
    this.burst(c, { count: big ? 150 : 70, color: 0xff8a3c, speed: big ? 13 : 9, life: 1.5, size: .24 });
    this.burst(c, { count: 46, color: 0xffe6bb, speed: 6, life: .9, size: .34 });
    this.burst(c, { count: 34, color: 0x8a929c, speed: 4.5, life: 2.2, size: .3 });
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture('#ffffff', 'rgba(255,140,50,.95)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    flash.position.copy(c); flash.scale.setScalar(big ? 15 : 9); this.scene.add(flash);
    this.particles.push({ obj: flash, vel: new THREE.Vector3(), life: .4, max: .4, fade: true, grow: 14 });
    this.shake = Math.max(this.shake, big ? 1 : .55);
    if (this.enemyGroup) this.enemyGroup.visible = false;
    setTimeout(() => { if (this.enemyGroup) this.enemyGroup.visible = true; }, 650);
  }

  setShield(on) { this.shieldOn = on; }

  setManualControl(on) { this.manual = on; if (!on) this.moveVec.set(0, 0); }
  setPaused(on) { this.paused = on; }
  setMoveVector(forward, lateral) {
    const v = new THREE.Vector2(forward, lateral);
    if (v.length() > 1) v.normalize();
    this.moveVec.copy(v);
  }
  setFocus(on) { this.focusOn = on; this.focusRing.visible = on; }
  resetFlagship() { this.flagOffset.set(0, 0); this.flagVel.set(0, 0); this.followOffset.set(0, 0); }
  salvo() {
    this.fireVolley();
    setTimeout(() => { if (!this.paused) this.fireVolley(); }, 160);
    this.burst(this.enemyCenter(), { count: 34, color: 0xffd9a0, speed: 7, life: .8, size: .16 });
    this.shake = Math.max(this.shake, .42);
  }
  // 移動實際影響戰鬥：越接近敵艦火力加成越高，橫移速度帶來閃避
  getCombatState() {
    const dist = this.flagship.position.distanceTo(this.enemyCenter());
    const speed = this.flagVel.length();
    return {
      distance: dist,
      rangeBonus: THREE.MathUtils.clamp((21 - dist) / 11, 0, 1) * .45,
      evasion: THREE.MathUtils.clamp(speed / 6, 0, 1) * .38,
      speed
    };
  }

  project(v3) {
    const v = v3.clone().project(this.camera);
    return { x: (v.x * .5 + .5) * innerWidth, y: (-v.y * .5 + .5) * innerHeight, behind: v.z > 1 };
  }

  loop() {
    requestAnimationFrame(this.loop);
    const rawDt = Math.min(this.clock.getDelta(), .05);
    const dt = this.paused ? 0 : rawDt * this.speed;
    this.time += dt;
    const t = this.time;

    // 鏡頭
    if (t - this.lastInteract > 4) this.targetTheta += rawDt * .022;
    const k = Math.min(1, rawDt * 5);
    this.theta += (this.targetTheta - this.theta) * k;
    this.phi += (this.targetPhi - this.phi) * k;
    this.radius += (this.targetRadius - this.radius) * k;
    this.shake = Math.max(0, this.shake - rawDt * 2.2);
    const sh = this.shake * .14;
    this.camera.position.set(
      Math.sin(this.phi) * Math.sin(this.theta) * this.radius + (Math.random() - .5) * sh,
      Math.cos(this.phi) * this.radius + 1.6 + (Math.random() - .5) * sh,
      Math.sin(this.phi) * Math.cos(this.theta) * this.radius
    );
    this.camera.lookAt(0, .2, 0);

    // 旗艦移動：手動輸入或 AUTO 自動機動，護航艦延遲跟隨
    if (dt > 0) {
      const desired = new THREE.Vector2();
      if (this.manual) desired.copy(this.moveVec).multiplyScalar(5.6);
      else {
        const tx = Math.sin(t * .32) * 1.7, tz = Math.sin(t * .47 + 1.2) * 2.4;
        desired.set((tx - this.flagOffset.x) * 1.4, (tz - this.flagOffset.y) * 1.4);
        if (desired.length() > 2.6) desired.setLength(2.6);
      }
      this.flagVel.lerp(desired, Math.min(1, dt * 4.2));
      this.flagOffset.addScaledVector(this.flagVel, dt);
      this.flagOffset.x = THREE.MathUtils.clamp(this.flagOffset.x, -2.6, 4.2);
      this.flagOffset.y = THREE.MathUtils.clamp(this.flagOffset.y, -4.6, 4.6);
      this.followOffset.lerp(this.flagOffset, Math.min(1, dt * 1.7));
    }
    const followScale = [1, .48, .62];
    this.playerShips.forEach((ship, i) => {
      const off = i === 0 ? this.flagOffset : this.followOffset;
      ship.position.x = this.playerBase[i].x + off.x * followScale[i];
      ship.position.z = this.playerBase[i].z + off.y * followScale[i];
    });
    this.flagship.rotation.y = -.12 - this.flagVel.y * .045;
    this.flagship.rotation.x = THREE.MathUtils.clamp(this.flagVel.y * .05, -.24, .24);
    this.shield.position.set(-9.4 + this.followOffset.x * .55, .3, this.followOffset.y * .55);
    if (this.focusOn) {
      this.focusRing.position.copy(this.enemyCenter());
      this.focusRing.lookAt(this.camera.position);
      const pulse = 1 + Math.sin(t * 6) * .07;
      this.focusRing.scale.setScalar(pulse);
    }

    // 艦船浮動與雷達
    const bob = (ship, phase, amp = .14, baseY = 0) => {
      ship.position.y = baseY + Math.sin(t * .7 + phase) * amp;
      if (ship !== this.flagship) ship.rotation.z = Math.sin(t * .5 + phase) * .018;
      if (ship.userData.radar) ship.userData.radar.rotation.y = t * 1.4 + phase;
      for (const f of ship.userData.flames || []) f.scale.set(1, .85 + Math.sin(t * 22 + phase) * .22, 1);
    };
    this.playerShips.forEach((s, i) => bob(s, i * 2.1, .14, this.playerBase[i].y));
    this.enemyShips.forEach((s, i) => bob(s, i * 1.7 + 4, .1, s.userData.baseY || 0));
    if (this.port) this.port.rotation.z += dt * .02;
    if (this.planet) this.planet.rotation.y += dt * .004;

    this.aimTurrets(this.playerShips, this.enemyCenter(), dt);
    this.aimTurrets(this.enemyShips, this.flagship.position, dt);

    // 武器節奏
    this.timers.volley -= dt; this.timers.missile -= dt;
    this.timers.rail -= dt; this.timers.enemy -= dt; this.timers.ciws -= dt;
    if (this.timers.volley <= 0) { this.fireVolley(); this.timers.volley = .85; }
    if (this.timers.missile <= 0) { this.launchMissiles(4); this.timers.missile = 4.6; }
    if (this.timers.enemy <= 0) {
      this.enemyFire();
      if (Math.random() < .4) this.launchMissiles(2, true);
      this.timers.enemy = 1.25;
    }
    // 磁軌炮蓄能
    if (this.timers.rail <= 1.1 && this.timers.rail > 0) {
      const from = new THREE.Vector3();
      this.flagship.userData.turrets[0]?.userData.muzzles[1]?.getWorldPosition(from);
      this.chargeGlow.position.copy(from);
      this.chargeGlow.material.opacity = (1.1 - this.timers.rail) * .85;
      this.chargeGlow.scale.setScalar(1.2 + (1.1 - this.timers.rail) * 1.6);
    } else this.chargeGlow.material.opacity = 0;
    if (this.timers.rail <= 0) { this.railgun(); this.timers.rail = 11; }

    // 近防炮攔截來襲飛彈
    const incoming = this.missiles.find(m => m.fromEnemy && m.t > .45);
    if (incoming && this.timers.ciws <= 0) {
      const from = new THREE.Vector3();
      this.frigate.userData.turrets[0]?.userData.muzzles[0]?.getWorldPosition(from);
      for (let i = 0; i < 5; i++)
        this.spawnTracer(from, incoming.obj.position.clone().add(new THREE.Vector3((Math.random() - .5) * 1.6, (Math.random() - .5) * 1.6, (Math.random() - .5) * 1.6)), 0xffe9b0, 85, .03);
      if (Math.random() < .55) {
        this.burst(incoming.obj.position, { count: 26, color: 0xffc37a, speed: 6, life: .7, size: .14 });
        this.scene.remove(incoming.obj);
        this.missiles.splice(this.missiles.indexOf(incoming), 1);
        if (this.hooks.onIntercept) this.hooks.onIntercept();
      }
      this.timers.ciws = .5;
    }

    // 拋射物
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i], step = p.speed * dt;
      p.mesh.position.addScaledVector(p.dir, step); p.left -= step;
      if (p.left <= 0) {
        this.burst(p.mesh.position, { count: 5, color: 0xffc37a, speed: 3.2, life: .4, size: .09 });
        this.scene.remove(p.mesh); this.projectiles.splice(i, 1);
      }
    }
    // 飛彈：貝茲曲線（垂直出艙後轉向追蹤）
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i]; m.t += dt / m.dur;
      const u = Math.min(m.t, 1), a = m.from.clone().lerp(m.mid, u), b = m.mid.clone().lerp(m.end, u);
      const pos = a.lerp(b, u);
      const ahead = m.from.clone().lerp(m.mid, Math.min(u + .02, 1))
        .lerp(m.mid.clone().lerp(m.end, Math.min(u + .02, 1)), Math.min(u + .02, 1));
      m.obj.position.copy(pos);
      if (ahead.distanceTo(pos) > .001) {
        m.obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ahead.sub(pos).normalize());
      }
      m.smoke -= dt;
      if (m.smoke <= 0) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowTexture('rgba(200,205,212,.55)', 'rgba(120,128,138,0)'), transparent: true, opacity: .5, depthWrite: false
        }));
        s.position.copy(pos); s.scale.setScalar(.55); this.scene.add(s);
        this.particles.push({ obj: s, vel: new THREE.Vector3(0, .5, 0), life: .9, max: .9, fade: true, grow: 1.6 });
        m.smoke = .045;
      }
      if (m.t >= 1) {
        this.burst(m.end, { count: 30, color: 0xffa040, speed: 7, life: .9, size: .17 });
        this.shake = Math.max(this.shake, .22);
        this.scene.remove(m.obj); this.missiles.splice(i, 1);
      }
    }
    // 光束
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      if (b.delay > 0) { b.delay -= dt; continue; }
      b.mesh.visible = true; b.life -= dt;
      b.mesh.material.opacity = Math.max(0, b.life / b.max) * .9;
      if (b.life <= 0) { this.scene.remove(b.mesh); this.beams.splice(i, 1); }
    }
    // 粒子
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]; p.life -= dt;
      if (p.vel) p.obj.position.addScaledVector(p.vel, dt);
      if (p.gravity) p.vel.y -= p.gravity * dt;
      if (p.spin) { p.obj.rotation.x += p.spin * dt; p.obj.rotation.y += p.spin * .7 * dt; }
      if (p.grow) p.obj.scale.addScalar(p.grow * dt);
      if (p.fade && p.obj.material) p.obj.material.opacity = Math.max(0, p.life / p.max) * (p.obj.isSprite ? .95 : 1);
      if (p.life <= 0) { this.scene.remove(p.obj); this.particles.splice(i, 1); }
    }
    // 護盾
    const targetOp = this.shieldOn ? .16 + Math.sin(t * 5) * .05 : 0;
    this.shield.material.opacity += (targetOp - this.shield.material.opacity) * Math.min(1, dt * 6);
    this.shield.rotation.y = t * .25;

    if (!this.paused && this.hooks.onFrame) this.hooks.onFrame(dt, rawDt);
    this.renderer.render(this.scene, this.camera);
  }
}
