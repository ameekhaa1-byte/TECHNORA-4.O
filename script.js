
import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EXRLoader } from "three/addons/loaders/EXRLoader.js";

/* =========================================
   TECHNORA 4.0 — WORLD ENGINE REBUILD
========================================= */

const $ = (id) => document.getElementById(id);

const SETTINGS = {
  car: "./assets/models/jdm-tuner-sports-car.glb",
  environment: "./assets/environment/grasslands_sunset_2k.exr",
  maxPixelRatio: 1.35,
  roadWidth: 16,
  carSpeed: 17
};

let scene, camera, renderer, clock;
let carRoot, carModel, fallbackCar;
let soundEnabled = true;
let worldEntered = false;
let isDriving = false;
let speed = 0;
let steering = 0;
let introStarted = false;

const keys = {};
const controls = { forward: false, back: false, left: false, right: false };
const clickableObjects = [];
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

const cameraPosition = new THREE.Vector3();
const cameraTarget = new THREE.Vector3();

const introAudio = $("introAudio");
const ambientAudio = $("ambientAudio");
const engineAudio = $("engineAudio");

const loadingScreen = $("loadingScreen");
const loadingProgress = $("loaderProgress");
const loadingText = $("loadingText");

const filmIntro = $("filmIntro");
const openingScene = $("openingScene");
const brandReveal = $("brandReveal");
const introLaunch = $("introLaunch");
const introEnter = $("introEnter");

const worldHeader = $("worldHeader");
const worldUI = $("worldUI");
const driveControls = $("driveControls");

const infoPanel = $("infoPanel");
const panelEyebrow = $("panelEyebrow");
const panelTitle = $("panelTitle");
const panelContent = $("panelContent");

/* =========================================
   INFORMATION
========================================= */

const panels = {
  events: {
    eyebrow: "TECHNORA 4.0",
    title: "THE EVENTS",
    content: `
      <p>Twelve exciting experiences. One unforgettable technology fest.</p>
      <ul>
        <li>VR Horror Room</li>
        <li>24-Hour Hackathon</li>
        <li>Game Center</li>
        <li>Paper Presentation</li>
        <li>Exhibition</li>
        <li>Escape Room</li>
        <li>Treasure Hunt</li>
        <li>Reel Making</li>
        <li>Quiz</li>
        <li>FIFA</li>
        <li>E-Football</li>
        <li>PUBG</li>
      </ul>`
  },
  about: {
    eyebrow: "THE EXPERIENCE",
    title: "ABOUT TECHNORA",
    content: `
      <p><strong>TECHNORA 4.0</strong> — National Technology Fest 2027.</p>
      <p>Organised by the Departments of Computer Science and Artificial Intelligence and Computer Applications.</p>
      <h3>THINK BIG. INNOVATE BEYOND.</h3>
      <p>13 January 2027</p>
      <p>SAFI Institute of Advanced Study (Autonomous), Vazhayoor, Malappuram, Kerala, India.</p>`
  },
  schedule: {
    eyebrow: "PLAN YOUR VISIT",
    title: "SCHEDULE",
    content: `
      <p><strong>13 January 2027</strong></p>
      <p>Event timings will be announced soon.</p>`
  },
  register: {
    eyebrow: "BE PART OF IT",
    title: "REGISTRATION",
    content: `<p>Registration details will be announced soon.</p>`
  },
  headquarters: {
    eyebrow: "WELCOME TO TECHNORA",
    title: "TECHNORA 4.0",
    content: `
      <p>Welcome to TECHNORA 4.0 — National Technology Fest 2027.</p>
      <p><strong>13 January 2027</strong></p>
      <p>SAFI Institute of Advanced Study (Autonomous), Vazhayoor, Malappuram, Kerala, India.</p>
      <h3>THINK BIG. INNOVATE BEYOND.</h3>`
  },
  innovation: {
    eyebrow: "IDEAS BECOME REALITY",
    title: "INNOVATION CENTRE",
    content: `<p>Explore creativity, emerging technology and new ideas.</p>`
  },
  arena: {
    eyebrow: "LET THE GAMES BEGIN",
    title: "EVENT ARENA",
    content: `<p>Discover the competitive experiences at TECHNORA 4.0.</p>`
  },
  exhibition: {
    eyebrow: "EXPLORE WHAT'S POSSIBLE",
    title: "EXHIBITION",
    content: `<p>Discover projects, technology and creative ideas.</p>`
  }
};

/* =========================================
   LOADING
========================================= */

function loading(percent, message) {
  if (loadingProgress) loadingProgress.style.width = `${percent}%`;
  if (loadingText) loadingText.textContent = message;
}

function finishLoading() {
  loading(100, "WORLD READY");
  setTimeout(() => loadingScreen?.classList.add("is-hidden"), 600);
}

/* =========================================
   AUDIO
========================================= */

function setupAudio() {
  [introAudio, ambientAudio, engineAudio].forEach((audio) => {
    if (audio) {
      audio.preload = "auto";
      audio.playsInline = true;
    }
  });

  if (ambientAudio) {
    ambientAudio.loop = true;
    ambientAudio.volume = 0.09;
  }

  if (engineAudio) {
    engineAudio.loop = true;
    engineAudio.volume = 0.055;
  }

  if (introAudio) introAudio.volume = 0.42;
}

function playAudio(audio) {
  if (!audio || !soundEnabled) return;
  const result = audio.play();
  if (result?.catch) result.catch(() => {});
}

function stopAudio(audio) {
  if (!audio) return;
  audio.pause();
  audio.currentTime = 0;
}

function toggleSound() {
  soundEnabled = !soundEnabled;

  const icon = $("soundIcon");
  const state = $("soundState");
  const button = $("soundToggle");

  if (icon) icon.textContent = soundEnabled ? "♫" : "♪";
  if (state) state.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
  button?.setAttribute("aria-pressed", String(soundEnabled));

  if (!soundEnabled) {
    stopAudio(introAudio);
    stopAudio(ambientAudio);
    stopAudio(engineAudio);
  } else if (worldEntered) {
    playAudio(ambientAudio);
  }
}

$("soundToggle")?.addEventListener("click", toggleSound);

function updateEngineAudio() {
  if (!worldEntered || !soundEnabled) return;

  if (Math.abs(speed) > 0.8) {
    if (engineAudio?.paused) playAudio(engineAudio);
  } else if (engineAudio && !engineAudio.paused) {
    engineAudio.pause();
    engineAudio.currentTime = 0;
  }
}

/* =========================================
   CINEMATIC INTRO
========================================= */

function showBrand() {
  openingScene?.classList.add("fade-out");

  setTimeout(() => {
    brandReveal?.classList.add("visible");
    introEnter?.classList.add("visible");
  }, 850);
}

function startIntro() {
  if (introStarted) return;
  introStarted = true;

  introLaunch?.classList.add("is-hidden");

  soundEnabled = true;
  $("soundIcon") && ($("soundIcon").textContent = "♫");
  $("soundState") && ($("soundState").textContent = "SOUND ON");

  playAudio(introAudio);

  setTimeout(showBrand, 4200);
}

function skipIntro() {
  introStarted = true;
  stopAudio(introAudio);
  introLaunch?.classList.add("is-hidden");
  showBrand();
}

$("beginFilm")?.addEventListener("click", startIntro);
$("skipFilm")?.addEventListener("click", skipIntro);

/* =========================================
   THREE.JS WORLD
========================================= */

function initialise() {
  try {
    const world = $("world");

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xd3a77f);
    scene.fog = new THREE.FogExp2(0xbca080, 0.0018);

    camera = new THREE.PerspectiveCamera(
      58,
      innerWidth / innerHeight,
      0.1,
      1000
    );

    camera.position.set(0, 4.2, 30);

    const canvas = $("worldCanvas");

    renderer = new THREE.WebGLRenderer({
      canvas: canvas || undefined,
      antialias: window.devicePixelRatio <= 1.5,
      powerPreference: "high-performance"
    });

    if (!canvas) world?.appendChild(renderer.domElement);

    renderer.setPixelRatio(Math.min(devicePixelRatio, SETTINGS.maxPixelRatio));
    renderer.setSize(innerWidth, innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    clock = new THREE.Clock();

    addLighting();
    addSky();
    addGround();
    addRoad();
    addCampus();
    addLandscape();
    addCar();

    loadEnvironment();
    loadRealCar();

    // Attach the click listener AFTER the renderer exists.
    renderer.domElement.addEventListener("click", onWorldClick);

    addEventListeners();

    renderer.setAnimationLoop(animate);
    loading(45, "CREATING THE CAMPUS");

    setTimeout(finishLoading, 1800);
  } catch (error) {
    console.error("World setup failed:", error);
    showFallback();
  }
}

/* =========================================
   LIGHTING AND SKY
========================================= */

function addLighting() {
  scene.add(new THREE.HemisphereLight(0xffe5c6, 0x59604b, 2.1));

  const sun = new THREE.DirectionalLight(0xffc58e, 3.4);
  sun.position.set(-90, 100, -65);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.left = -100;
  sun.shadow.camera.right = 100;
  sun.shadow.camera.top = 100;
  sun.shadow.camera.bottom = -100;
  sun.shadow.bias = -0.00025;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xa9c5db, 0.65);
  fill.position.set(80, 35, 60);
  scene.add(fill);
}

function addSky() {
  const sky = new Sky();
  sky.scale.setScalar(450000);

  const u = sky.material.uniforms;
  u.turbidity.value = 7;
  u.rayleigh.value = 1.5;
  u.mieCoefficient.value = 0.005;
  u.mieDirectionalG.value = 0.82;

  const sun = new THREE.Vector3();
  sun.setFromSphericalCoords(
    1,
    THREE.MathUtils.degToRad(91),
    THREE.MathUtils.degToRad(215)
  );

  u.sunPosition.value.copy(sun);
  scene.add(sky);
}

function loadEnvironment() {
  const pmrem = new THREE.PMREMGenerator(renderer);

  new EXRLoader().load(
    SETTINGS.environment,
    (texture) => {
      try {
        const env = pmrem.fromEquirectangular(texture).texture;
        scene.environment = env;
        texture.dispose();
      } catch (error) {
        console.warn("Environment map processing failed:", error);
      }
      pmrem.dispose();
    },
    undefined,
    (error) => {
      console.warn("Sunset environment could not load:", error);
      pmrem.dispose();
    }
  );
}

/* =========================================
   MATERIALS AND OBJECTS
========================================= */

function mat(color, roughness = 0.8, metalness = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness
  });
}

function box(parent, w, h, d, x, y, z, material, shadows = true) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    material
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = shadows;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addGround() {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1000, 1000),
    mat(0x66724d, 1)
  );

  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.12;
  ground.receiveShadow = true;
  scene.add(ground);
}

/* =========================================
   ROAD AND CAMPUS DRIVEWAY
========================================= */

function addRoad() {
  const asphalt = mat(0x343635, 0.94);
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(SETTINGS.roadWidth, 520),
    asphalt
  );

  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -0.025, -180);
  road.receiveShadow = true;
  scene.add(road);

  const marking = mat(0xe9d8a9, 0.85);

  for (let z = 95; z > -440; z -= 17) {
    const dash = box(
      scene, 0.15, 0.025, 6,
      0, 0.015, z, marking, false
    );
  }

  const edge = mat(0xb7ae98);

  for (const x of [-8.15, 8.15]) {
    box(scene, 0.18, 0.05, 520, x, 0.015, -180, edge, false);
  }

  // A wider entrance apron at the start of the campus.
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 25),
    mat(0x77766b, 0.92)
  );

  apron.rotation.x = -Math.PI / 2;
  apron.position.set(0, -0.015, -28);
  scene.add(apron);
}

/* =========================================
   ARCHITECTURE
========================================= */

function makeBuildingSign(label) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 180;

  const ctx = c.getContext("2d");
  ctx.fillStyle = "#111719";
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = "#c6c9c8";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, 1014, 170);

  ctx.fillStyle = "#f5f5f3";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 58px Arial";
  ctx.fillText(label.toUpperCase(), 512, 90);

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;

  return new THREE.Mesh(
    new THREE.PlaneGeometry(9, 1.55),
    new THREE.MeshBasicMaterial({ map: texture })
  );
}

function createBuilding(config) {
  const group = new THREE.Group();
  group.position.set(config.x, 0, config.z);

  const wall = mat(config.wall, 0.82);
  const trim = mat(0xd0c6b2, 0.56);
  const dark = mat(0x343d40, 0.65);
  const glass = new THREE.MeshStandardMaterial({
    color: 0x6e8991,
    roughness: 0.2,
    metalness: 0.48
  });

  const w = config.width;
  const h = config.height;
  const d = config.depth;

  // Main building volume.
  box(group, w, h, d, 0, h / 2, 0, wall);

  // Ground floor base and roof cap.
  box(group, w + 0.8, 0.55, d + 0.8, 0, 0.28, 0, trim);
  box(group, w + 1.4, 0.45, d + 1.4, 0, h + 0.22, 0, trim);

  // Front facade columns and recessed windows.
  const floors = Math.max(2, Math.floor(h / 3));
  const columns = Math.max(4, Math.floor(w / 3.5));

  for (let floor = 0; floor < floors; floor++) {
    const y = 1.65 + floor * 2.8;

    for (let col = 0; col < columns; col++) {
      const x = -w / 2 + ((col + 0.5) * w) / columns;

      box(
        group, 1.25, 1.55, 0.08,
        x, y, d / 2 + 0.055,
        glass, false
      );

      // Window frame.
      box(
        group, 1.38, 0.07, 0.11,
        x, y + 0.81, d / 2 + 0.08,
        trim, false
      );
    }
  }

  // Vertical facade fins.
  for (let i = 0; i <= columns; i++) {
    const x = -w / 2 + (i * w) / columns;
    box(
      group, 0.18, h - 0.5, 0.22,
      x, h / 2, d / 2 + 0.12,
      trim, false
    );
  }

  // Entrance glazing and canopy.
  box(
    group, w * 0.27, h * 0.48, 0.14,
    0, h * 0.24, d / 2 + 0.13,
    glass, false
  );

  box(
    group, w * 0.43, 0.35, 3.2,
    0, h * 0.5, d / 2 + 1.5,
    dark
  );

  // Balcony bands.
  for (let floor = 1; floor < floors; floor++) {
    const y = floor * 2.8 + 0.35;
    box(
      group, w + 0.4, 0.13, 0.5,
      0, y, d / 2 + 0.25,
      trim, false
    );
  }

  // Side windows.
  for (const side of [-1, 1]) {
    for (let floor = 0; floor < floors; floor++) {
      for (let i = 0; i < 3; i++) {
        box(
          group, 0.08, 1.4, 1.4,
          side * (w / 2 + 0.05),
          1.7 + floor * 2.8,
          -d / 2 + 2 + i * (d - 4) / 2,
          glass, false
        );
      }
    }
  }

  const sign = makeBuildingSign(config.label);
  sign.position.set(0, h + 1.65, d / 2 + 0.16);
  group.add(sign);

  // Invisible clickable hit volume.
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(w + 2, h + 3, d + 2),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false
    })
  );

  hit.position.y = h / 2;
  hit.userData.panelKey = config.panel;
  group.add(hit);
  clickableObjects.push(hit);

  scene.add(group);
}

function addCampus() {
  // Buildings are placed to either side of the driving route.
  createBuilding({
    x: -31, z: -68,
    width: 26, height: 12, depth: 15,
    wall: 0xc5bba6,
    label: "INNOVATION CENTRE",
    panel: "innovation"
  });

  createBuilding({
    x: 32, z: -78,
    width: 29, height: 14, depth: 17,
    wall: 0xb9ad98,
    label: "TECHNORA 4.0",
    panel: "headquarters"
  });

  createBuilding({
    x: -34, z: -132,
    width: 27, height: 10, depth: 16,
    wall: 0xc8c1b2,
    label: "EXHIBITION",
    panel: "exhibition"
  });

  createBuilding({
    x: 36, z: -145,
    width: 29, height: 13, depth: 19,
    wall: 0xb8b4a9,
    label: "EVENT ARENA",
    panel: "arena"
  });
}

/* =========================================
   LANDSCAPING
========================================= */

function createTree(x, z, scale = 1) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.3, 3.1, 9),
    mat(0x624b36)
  );

  trunk.position.y = 1.55;
  trunk.castShadow = true;
  tree.add(trunk);

  const leaves = mat(0x3f603d, 1);

  for (let i = 0; i < 3; i++) {
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(1.5 - i * 0.15, 12, 10),
      leaves
    );

    crown.position.set(
      (Math.random() - 0.5) * 0.35,
      3.1 + i * 0.85,
      (Math.random() - 0.5) * 0.35
    );

    crown.scale.set(1, 1.15, 1);
    crown.castShadow = true;
    tree.add(crown);
  }

  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);
  scene.add(tree);
}

function createStreetLight(x, z) {
  const poleMat = mat(0x333a3b, 0.45, 0.5);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.12, 6.2, 8),
    poleMat
  );

  pole.position.set(x, 3.1, z);
  scene.add(pole);

  box(scene, 1.7, 0.12, 0.12, x + (x > 0 ? -0.7 : 0.7), 6.1, z, poleMat);

  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffdfb0 })
  );

  lamp.position.set(x + (x > 0 ? -1.4 : 1.4), 5.95, z);
  scene.add(lamp);
}

function addLandscape() {
  for (let z = 95; z > -350; z -= 23) {
    createTree(-14 - Math.random() * 8, z, 0.8 + Math.random() * 0.35);
    createTree(14 + Math.random() * 8, z - 7, 0.8 + Math.random() * 0.35);
  }

  for (let i = 0; i < 45; i++) {
    const x = (Math.random() - 0.5) * 150;
    const z = -Math.random() * 300 - 20;

    if (Math.abs(x) > 48) {
      createTree(x, z, 0.75 + Math.random() * 0.5);
    }
  }

  for (let z = 75; z > -300; z -= 45) {
    createStreetLight(-10.8, z);
    createStreetLight(10.8, z - 10);
  }
}

/* =========================================
   CAR
========================================= */

function addCar() {
  carRoot = new THREE.Group();
  carRoot.position.set(0, 0, 22);
  scene.add(carRoot);

  // Temporary visible car until the real GLB arrives.
  fallbackCar = new THREE.Group();
  carRoot.add(fallbackCar);

  const body = mat(0x31556b, 0.24, 0.68);
  const glass = new THREE.MeshStandardMaterial({
    color: 0x172c36,
    roughness: 0.16,
    metalness: 0.55
  });
  const tyre = mat(0x111315, 0.95);
  const chrome = mat(0xc2c8ca, 0.22, 0.85);

  box(fallbackCar, 2.05, 0.62, 4.5, 0, 0.78, 0, body);
  box(fallbackCar, 1.65, 0.78, 2.2, 0, 1.42, -0.15, glass);

  // Front and rear detailing.
  box(fallbackCar, 1.7, 0.12, 0.12, 0, 0.85, -2.3, chrome);
  box(fallbackCar, 1.8, 0.12, 0.12, 0, 0.82, 2.3, chrome);

  for (const x of [-1.04, 1.04]) {
    for (const z of [-1.48, 1.48]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.28, 18),
        tyre
      );

      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.45, z);
      wheel.castShadow = true;
      fallbackCar.add(wheel);

      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.3, 16),
        chrome
      );

      rim.rotation.z = Math.PI / 2;
      rim.position.set(x, 0.45, z);
      fallbackCar.add(rim);
    }
  }

  const headlamp = new THREE.MeshBasicMaterial({ color: 0xffe7bf });
  const rearLamp = new THREE.MeshBasicMaterial({ color: 0xc91e20 });

  for (const x of [-0.7, 0.7]) {
    box(fallbackCar, 0.34, 0.14, 0.06, x, 0.88, -2.28, headlamp, false);
    box(fallbackCar, 0.38, 0.15, 0.06, x, 0.9, 2.28, rearLamp, false);
  }
}

function loadRealCar() {
  new GLTFLoader().load(
    SETTINGS.car,
    (gltf) => {
      if (!carRoot) return;

      const model = gltf.scene;

      const bounds = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();

      bounds.getSize(size);
      bounds.getCenter(center);

      const length = Math.max(size.x, size.z);

      if (length > 0) {
        model.scale.setScalar(4.8 / length);
      }

      model.position.sub(center);
      model.position.y += 0.45;

      // Keep the model's rear toward the chase camera.
      model.rotation.y = Math.PI;

      model.traverse((object) => {
        if (!object.isMesh) return;

        object.castShadow = true;
        object.receiveShadow = true;

        if (object.material) {
          object.material.needsUpdate = true;
        }
      });

      carRoot.add(model);
      carModel = model;

      // Remove the temporary car after the real model is ready.
      if (fallbackCar) {
        carRoot.remove(fallbackCar);
        fallbackCar = null;
      }

      loading(90, "SPORTS CAR READY");
    },
    undefined,
    (error) => {
      console.warn("Could not load sports car. Using fallback model.", error);
    }
  );
}

/* =========================================
   ENTER THE WORLD
========================================= */

function enterWorld() {
  if (worldEntered) return;
  worldEntered = true;
  isDriving = true;

  stopAudio(introAudio);
  filmIntro?.classList.add("is-hidden");

  worldHeader?.classList.add("visible");
  worldUI?.classList.add("visible");
  driveControls?.classList.add("visible");

  if (soundEnabled) playAudio(ambientAudio);
}

$("enterWorldButton")?.addEventListener("click", enterWorld);

/* =========================================
   PANELS
========================================= */

function openPanel(key) {
  const data = panels[key];
  if (!data || !infoPanel) return;

  if (panelEyebrow) panelEyebrow.textContent = data.eyebrow;
  if (panelTitle) panelTitle.textContent = data.title;
  if (panelContent) panelContent.innerHTML = data.content;

  infoPanel.classList.add("visible");
}

function closePanel() {
  infoPanel?.classList.remove("visible");
}

$("closePanel")?.addEventListener("click", closePanel);

document.querySelectorAll("[data-panel]").forEach((button) => {
  button.addEventListener("click", () => openPanel(button.dataset.panel));
});

function onWorldClick(event) {
  if (!worldEntered || !renderer || !camera) return;

  if (
    event.target.closest("button") ||
    event.target.closest(".info-panel")
  ) return;

  const rect = renderer.domElement.getBoundingClientRect();

  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(clickableObjects, false);

  if (hits.length) {
    openPanel(hits[0].object.userData.panelKey);
  }
}

/* =========================================
   CONTROLS
========================================= */

function addEventListeners() {
  window.addEventListener("resize", resize);
  window.addEventListener("keydown", (event) => {
    keys[event.code] = true;
  });

  window.addEventListener("keyup", (event) => {
    keys[event.code] = false;
  });

  document.querySelectorAll("[data-drive]").forEach((button) => {
    const action = button.dataset.drive;

    const press = (event) => {
      event.preventDefault();
      controls[action] = true;
      button.classList.add("active");
      button.setPointerCapture?.(event.pointerId);
    };

    const release = (event) => {
      event.preventDefault();
      controls[action] = false;
      button.classList.remove("active");
    };

    button.addEventListener("pointerdown", press);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", () => {
      controls[action] = false;
      button.classList.remove("active");
    });
  });
}

function pressed(action) {
  if (action === "forward") return controls.forward || keys.KeyW || keys.ArrowUp;
  if (action === "back") return controls.back || keys.KeyS || keys.ArrowDown;
  if (action === "left") return controls.left || keys.KeyA || keys.ArrowLeft;
  if (action === "right") return controls.right || keys.KeyD || keys.ArrowRight;
  return false;
}

/* =========================================
   DRIVING
========================================= */

function updateDriving(delta) {
  if (!isDriving || !carRoot) return;

  const targetSpeed = pressed("forward")
    ? SETTINGS.carSpeed
    : pressed("back")
      ? -7
      : 0;

  speed = THREE.MathUtils.damp(speed, targetSpeed, 2.4, delta);

  const steerInput = (pressed("left") ? 1 : 0) - (pressed("right") ? 1 : 0);

  steering = THREE.MathUtils.damp(steering, steerInput, 5, delta);

  if (Math.abs(speed) > 0.2) {
    carRoot.rotation.y += steering * 1.35 * delta * Math.sign(speed);
  }

  const direction = new THREE.Vector3(
    Math.sin(carRoot.rotation.y),
    0,
    -Math.cos(carRoot.rotation.y)
  );

  carRoot.position.addScaledVector(direction, speed * delta);

  // Keep the car within the road and entrance area.
  carRoot.position.x = THREE.MathUtils.clamp(
    carRoot.position.x,
    -7,
    7
  );

  updateEngineAudio();
}

/* =========================================
   CHASE CAMERA
========================================= */

function updateCamera(delta) {
  if (!carRoot || !camera) return;

  const forward = new THREE.Vector3(
    Math.sin(carRoot.rotation.y),
    0,
    -Math.cos(carRoot.rotation.y)
  );

  cameraPosition.copy(carRoot.position);
  cameraPosition.addScaledVector(forward, -8.5);
  cameraPosition.y += 3.8;

  cameraTarget.copy(carRoot.position);
  cameraTarget.addScaledVector(forward, 5);
  cameraTarget.y += 1.2;

  const blend = 1 - Math.exp(-4.5 * delta);

  camera.position.lerp(cameraPosition, blend);
  camera.lookAt(cameraTarget);
}

/* =========================================
   RENDER LOOP
========================================= */

function animate() {
  if (!renderer || !scene || !camera) return;

  const delta = Math.min(clock.getDelta(), 0.05);

  updateDriving(delta);

  if (worldEntered) updateCamera(delta);

  renderer.render(scene, camera);
}

/* =========================================
   RESIZE AND FALLBACK
========================================= */

function resize() {
  if (!camera || !renderer) return;

  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();

  renderer.setPixelRatio(Math.min(devicePixelRatio, SETTINGS.maxPixelRatio));
  renderer.setSize(innerWidth, innerHeight);
}

function showFallback() {
  const fallback = $("worldFallback");

  if (fallback) {
    fallback.classList.add("visible");
    fallback.textContent =
      "The 3D world could not start. Please open this experience in an updated browser.";
  }

  finishLoading();
}

/* =========================================
   START
========================================= */

setupAudio();
initialise();
