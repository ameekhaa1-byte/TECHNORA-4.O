
import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EXRLoader } from "three/addons/loaders/EXRLoader.js";

/* =========================================
   TECHNORA 4.0
   CINEMATIC 3D CAMPUS EXPERIENCE
========================================= */

/* =========================================
   ELEMENTS
========================================= */

const $ = (id) => document.getElementById(id);

const canvas = $("worldCanvas");
const loadingScreen = $("loadingScreen");
const loadingProgress = $("loaderProgress");
const loadingText = $("loadingText");
const worldFallback = $("worldFallback");

const filmIntro = $("filmIntro");
const openingScene = $("openingScene");
const brandReveal = $("brandReveal");
const introLaunch = $("introLaunch");
const introEnter = $("introEnter");

const beginFilm = $("beginFilm");
const skipFilm = $("skipFilm");
const enterWorldButton = $("enterWorldButton");

const worldHeader = $("worldHeader");
const worldUI = $("worldUI");
const driveControls = $("driveControls");

const soundToggle = $("soundToggle");
const soundIcon = $("soundIcon");
const soundState = $("soundState");

const infoPanel = $("infoPanel");
const closePanel = $("closePanel");
const panelEyebrow = $("panelEyebrow");
const panelTitle = $("panelTitle");
const panelContent = $("panelContent");

const introAudio = $("introAudio");
const ambientAudio = $("ambientAudio");
const engineAudio = $("engineAudio");

/* =========================================
   SETTINGS
========================================= */

const SETTINGS = {
  carPath: "./assets/models/jdm-tuner-sports-car.glb",
  environmentPath: "./assets/environment/grasslands_sunset_2k.exr",

  carStart: new THREE.Vector3(0, 0, 17),

  maxPixelRatio: 1.5,
  moveSpeed: 19,
  reverseSpeed: 8,
  steeringSpeed: 1.65
};

let scene;
let camera;
let renderer;
let clock;

let carRoot;
let carModel;
let carReady = false;

let isDriving = false;
let soundEnabled = true;
let enginePlaying = false;

let currentSpeed = 0;
let steering = 0;

const keys = {};
const driveButtons = {
  left: false,
  right: false,
  forward: false,
  back: false
};

const clickableObjects = [];
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

let animationStarted = false;
let worldEntered = false;

/* =========================================
   EVENT CONTENT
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
      </ul>
    `
  },

  about: {
    eyebrow: "THE EXPERIENCE",
    title: "ABOUT TECHNORA",
    content: `
      <p><strong>TECHNORA 4.0</strong> is the National Technology Fest 2027.</p>
      <p>Organised by the Departments of Computer Science and Artificial Intelligence and Computer Applications.</p>
      <h3>THINK BIG. INNOVATE BEYOND.</h3>
      <p>Join us for a celebration of technology, creativity and innovation.</p>
    `
  },

  schedule: {
    eyebrow: "PLAN YOUR VISIT",
    title: "SCHEDULE",
    content: `
      <p><strong>13 January 2027</strong></p>
      <p>Event timings will be announced soon.</p>
      <p>Stay tuned for updates.</p>
    `
  },

  register: {
    eyebrow: "BE PART OF IT",
    title: "REGISTRATION",
    content: `
      <p>Registration details will be announced soon.</p>
      <p>Stay connected for updates about TECHNORA 4.0.</p>
    `
  },

  headquarters: {
    eyebrow: "WELCOME TO TECHNORA",
    title: "TECHNORA 4.0",
    content: `
      <p>Welcome to the world of TECHNORA 4.0 — National Technology Fest 2027.</p>
      <p><strong>13 January 2027</strong></p>
      <p>SAFI Institute of Advanced Study (Autonomous), Vazhayoor, Malappuram, Kerala, India.</p>
      <h3>THINK BIG. INNOVATE BEYOND.</h3>
    `
  },

  innovation: {
    eyebrow: "IDEAS BECOME REALITY",
    title: "INNOVATION CENTRE",
    content: `
      <p>Explore ideas, creativity and emerging technology.</p>
      <p>Discover the spirit of innovation at TECHNORA 4.0.</p>
    `
  },

  arena: {
    eyebrow: "LET THE GAMES BEGIN",
    title: "EVENT ARENA",
    content: `
      <p>Step into the competitive side of TECHNORA.</p>
      <p>Explore gaming experiences and exciting challenges.</p>
    `
  },

  exhibition: {
    eyebrow: "EXPLORE WHAT'S POSSIBLE",
    title: "EXHIBITION",
    content: `
      <p>Discover projects, technology and creative ideas.</p>
      <p>Experience innovation in action.</p>
    `
  }
};

/* =========================================
   LOADING HELPERS
========================================= */

function setLoading(value, message) {
  if (loadingProgress) {
    loadingProgress.style.width = `${value}%`;
  }

  if (loadingText && message) {
    loadingText.textContent = message;
  }
}

function finishLoading() {
  setLoading(100, "WORLD READY");

  setTimeout(() => {
    loadingScreen?.classList.add("is-hidden");
  }, 700);
}

/* =========================================
   AUDIO
========================================= */

function prepareAudio() {
  [introAudio, ambientAudio, engineAudio].forEach((audio) => {
    if (!audio) return;

    audio.preload = "auto";
    audio.playsInline = true;
  });

  if (ambientAudio) {
    ambientAudio.loop = true;
    ambientAudio.volume = 0.12;
  }

  if (engineAudio) {
    engineAudio.loop = true;
    engineAudio.volume = 0.07;
  }

  if (introAudio) {
    introAudio.volume = 0.45;
  }
}

function safePlay(audio) {
  if (!audio || !soundEnabled) return;

  const result = audio.play();

  if (result && typeof result.catch === "function") {
    result.catch(() => {});
  }
}

function stopAudio(audio) {
  if (!audio) return;

  audio.pause();
  audio.currentTime = 0;
}

function updateAudio() {
  if (!soundEnabled) {
    [introAudio, ambientAudio, engineAudio].forEach(stopAudio);
    enginePlaying = false;
    return;
  }

  if (!worldEntered) return;

  if (ambientAudio && ambientAudio.paused) {
    safePlay(ambientAudio);
  }

  const moving = Math.abs(currentSpeed) > 0.5;

  if (moving && !enginePlaying) {
    safePlay(engineAudio);
    enginePlaying = true;
  }

  if (!moving && enginePlaying) {
    stopAudio(engineAudio);
    enginePlaying = false;
  }
}

function toggleSound() {
  soundEnabled = !soundEnabled;

  if (soundToggle) {
    soundToggle.setAttribute(
      "aria-pressed",
      String(soundEnabled)
    );
  }

  if (soundIcon) {
    soundIcon.textContent = soundEnabled ? "♫" : "♪";
  }

  if (soundState) {
    soundState.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
  }

  if (!soundEnabled) {
    [introAudio, ambientAudio, engineAudio].forEach(stopAudio);
    enginePlaying = false;
  } else if (worldEntered) {
    safePlay(ambientAudio);
  }
}

soundToggle?.addEventListener("click", toggleSound);

/* =========================================
   CINEMATIC INTRO
========================================= */

function revealBrand() {
  openingScene?.classList.add("fade-out");

  setTimeout(() => {
    brandReveal?.classList.add("visible");
    introEnter?.classList.add("visible");
  }, 900);
}

function startFilm() {
  if (animationStarted) return;
  animationStarted = true;

  introLaunch?.classList.add("is-hidden");

  soundEnabled = true;

  if (soundToggle) {
    soundToggle.setAttribute("aria-pressed", "true");
  }

  if (soundIcon) soundIcon.textContent = "♫";
  if (soundState) soundState.textContent = "SOUND ON";

  safePlay(introAudio);

  setTimeout(() => {
    revealBrand();
  }, 4200);
}

function skipFilmSequence() {
  if (animationStarted) {
    stopAudio(introAudio);
  }

  animationStarted = true;
  introLaunch?.classList.add("is-hidden");
  revealBrand();
}

beginFilm?.addEventListener("click", startFilm);
skipFilm?.addEventListener("click", skipFilmSequence);

/* =========================================
   THREE.JS INITIALISATION
========================================= */

function initialiseWorld() {
  try {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xd6b38d);
    scene.fog = new THREE.FogExp2(0xd4b18b, 0.0025);

    camera = new THREE.PerspectiveCamera(
      58,
      window.innerWidth / window.innerHeight,
      0.1,
      1200
    );

    camera.position.set(0, 5.5, 30);

    renderer = new THREE.WebGLRenderer({
      canvas: canvas || undefined,
      antialias: window.devicePixelRatio <= 1.5,
      alpha: false,
      powerPreference: "high-performance"
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, SETTINGS.maxPixelRatio)
    );

    renderer.setSize(window.innerWidth, window.innerHeight);

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    if (!canvas) {
      $("world")?.appendChild(renderer.domElement);
    }

    clock = new THREE.Clock();

    addLighting();
    addSky();
    createGround();
    createRoad();
    createRoadDetails();
    createCampus();
    createTrees();
    createStreetLights();
    createCar();

    loadEnvironment();
    loadCar();

    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    renderer.setAnimationLoop(animate);

    setLoading(35, "BUILDING THE WORLD");
  } catch (error) {
    console.error("TECHNORA world initialisation failed:", error);
    showWorldFallback();
  }
}

/* =========================================
   LIGHTING
========================================= */

function addLighting() {
  const hemisphere = new THREE.HemisphereLight(
    0xffe6c5,
    0x56604c,
    2.0
  );

  scene.add(hemisphere);

  const sun = new THREE.DirectionalLight(0xffd2a0, 3.0);
  sun.position.set(-100, 100, -80);

  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);

  sun.shadow.camera.left = -100;
  sun.shadow.camera.right = 100;
  sun.shadow.camera.top = 100;
  sun.shadow.camera.bottom = -100;

  sun.shadow.bias = -0.0002;

  scene.add(sun);
}

/* =========================================
   SKY
========================================= */

function addSky() {
  const sky = new Sky();
  sky.scale.setScalar(450000);

  const uniforms = sky.material.uniforms;

  uniforms.turbidity.value = 8;
  uniforms.rayleigh.value = 1.6;
  uniforms.mieCoefficient.value = 0.006;
  uniforms.mieDirectionalG.value = 0.82;

  const sunPosition = new THREE.Vector3();

  sunPosition.setFromSphericalCoords(
    1,
    THREE.MathUtils.degToRad(94),
    THREE.MathUtils.degToRad(210)
  );

  uniforms.sunPosition.value.copy(sunPosition);

  scene.add(sky);
}

/* =========================================
   HDR ENVIRONMENT
========================================= */

function loadEnvironment() {
  const pmrem = new THREE.PMREMGenerator(renderer);

  new EXRLoader().load(
    SETTINGS.environmentPath,
    (texture) => {
      try {
        const environment = pmrem.fromEquirectangular(texture).texture;

        scene.environment = environment;
        texture.dispose();

        pmrem.dispose();
      } catch (error) {
        console.warn("Environment processing failed:", error);
        pmrem.dispose();
      }
    },
    undefined,
    (error) => {
      console.warn("HDR environment could not load:", error);
      pmrem.dispose();
    }
  );
}

/* =========================================
   MATERIAL HELPERS
========================================= */

function material(color, roughness = 0.85, metalness = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness
  });
}

function addBox(
  parent,
  width,
  height,
  depth,
  position,
  mat,
  options = {}
) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const mesh = new THREE.Mesh(geometry, mat);

  mesh.position.set(...position);
  mesh.castShadow = options.castShadow !== false;
  mesh.receiveShadow = true;

  parent.add(mesh);

  return mesh;
}

/* =========================================
   GROUND
========================================= */

function createGround() {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1200, 1200),
    material(0x64734d, 1)
  );

  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;

  scene.add(ground);
}

/* =========================================
   ROAD
========================================= */

function createRoad() {
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 600),
    material(0x303332, 0.96)
  );

  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -170);
  road.receiveShadow = true;

  scene.add(road);

  const edgeMat = material(0xc0b9a9, 0.9);

  [-9.1, 9.1].forEach((x) => {
    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.04, 600),
      edgeMat
    );

    edge.position.set(x, 0.025, -170);
    scene.add(edge);
  });
}

function createRoadDetails() {
  const lineMat = material(0xe4d7ad, 0.8);

  for (let z = 100; z > -470; z -= 17) {
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.035, 7),
      lineMat
    );

    line.position.set(0, 0.035, z);
    scene.add(line);
  }

  const sideMat = material(0x8c8c7a, 0.9);

  [-10.5, 10.5].forEach((x) => {
    const shoulder = new THREE.Mesh(
      new THREE.BoxGeometry(3, 0.08, 600),
      sideMat
    );

    shoulder.position.set(x, -0.02, -170);
    scene.add(shoulder);
  });
}

/* =========================================
   CAMPUS BUILDINGS
========================================= */

function createBuilding(config) {
  const group = new THREE.Group();

  group.position.set(config.x, 0, config.z);

  const mainMat = material(config.color, 0.78);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x526d78,
    roughness: 0.24,
    metalness: 0.42
  });

  const trimMat = material(0xc1b9aa, 0.48, 0.22);

  addBox(
    group,
    config.width,
    config.height,
    config.depth,
    [0, config.height / 2, 0],
    mainMat
  );

  // Roof edge
  addBox(
    group,
    config.width + 1,
    0.35,
    config.depth + 1,
    [0, config.height + 0.16, 0],
    trimMat
  );

  // Front entrance
  addBox(
    group,
    config.width * 0.25,
    config.height * 0.55,
    0.22,
    [0, config.height * 0.275, config.depth / 2 + 0.13],
    glassMat
  );

  // Window rows
  const windowRows = Math.max(1, Math.floor(config.height / 3.2));
  const windowColumns = Math.max(2, Math.floor(config.width / 4));

  for (let row = 0; row < windowRows; row++) {
    for (let col = 0; col < windowColumns; col++) {
      const x =
        -config.width / 2 +
        ((col + 0.5) * config.width) / windowColumns;

      const y = 1.8 + row * 3.1;

      if (y > config.height - 1.2) continue;

      addBox(
        group,
        1.45,
        1.65,
        0.09,
        [x, y, config.depth / 2 + 0.06],
        glassMat,
        { castShadow: false }
      );
    }
  }

  // Building pillars
  const pillarMat = material(0xd0c9bb, 0.65);

  [-1, 1].forEach((side) => {
    addBox(
      group,
      0.45,
      config.height,
      0.45,
      [side * (config.width / 2 - 0.45), config.height / 2, config.depth / 2 + 0.2],
      pillarMat
    );
  });

  // Building label
  const sign = makeSign(config.label);
  sign.position.set(0, config.height + 1.8, config.depth / 2 + 0.35);
  group.add(sign);

  // Clickable building area
  const hitArea = new THREE.Mesh(
    new THREE.BoxGeometry(
      config.width + 2,
      config.height + 3,
      config.depth + 2
    ),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false
    })
  );

  hitArea.position.set(0, config.height / 2, 0);
  hitArea.userData.panelKey = config.panel;
  group.add(hitArea);

  clickableObjects.push(hitArea);

  scene.add(group);
  return group;
}

function makeSign(label) {
  const canvasElement = document.createElement("canvas");
  const context = canvasElement.getContext("2d");

  canvasElement.width = 1024;
  canvasElement.height = 180;

  context.fillStyle = "#101416";
  context.fillRect(0, 0, 1024, 180);

  context.strokeStyle = "#b9bfc2";
  context.lineWidth = 5;
  context.strokeRect(5, 5, 1014, 170);

  context.fillStyle = "#f2f3f4";
  context.font = "bold 60px Arial";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label.toUpperCase(), 512, 90);

  const texture = new THREE.CanvasTexture(canvasElement);
  texture.colorSpace = THREE.SRGBColorSpace;

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 1.4),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: false
    })
  );

  return sign;
}

function createCampus() {
  createBuilding({
    x: 0,
    z: -55,
    width: 31,
    height: 13,
    depth: 12,
    color: 0xc1b9a9,
    label: "TECHNORA 4.0",
    panel: "headquarters"
  });

  createBuilding({
    x: -36,
    z: -86,
    width: 22,
    height: 10,
    depth: 13,
    color: 0xb6b7ad,
    label: "INNOVATION CENTRE",
    panel: "innovation"
  });

  createBuilding({
    x: 37,
    z: -92,
    width: 25,
    height: 12,
    depth: 16,
    color: 0xb4a997,
    label: "EVENT ARENA",
    panel: "arena"
  });

  createBuilding({
    x: -40,
    z: -140,
    width: 25,
    height: 9,
    depth: 15,
    color: 0xc3bcae,
    label: "EXHIBITION",
    panel: "exhibition"
  });
}

/* =========================================
   TREES
========================================= */

function createTree(x, z, scale = 1) {
  const group = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.32, 3.4, 7),
    material(0x594333)
  );

  trunk.position.y = 1.7;
  trunk.castShadow = true;
  group.add(trunk);

  const leavesMat = material(0x496341, 1);

  for (let i = 0; i < 3; i++) {
    const leaves = new THREE.Mesh(
      new THREE.SphereGeometry(1.7 - i * 0.22, 9, 8),
      leavesMat
    );

    leaves.position.set(
      (Math.random() - 0.5) * 0.45,
      3.4 + i * 1.1,
      (Math.random() - 0.5) * 0.45
    );

    leaves.scale.set(1, 0.9, 1);
    leaves.castShadow = true;

    group.add(leaves);
  }

  group.position.set(x, 0, z);
  group.scale.setScalar(scale);

  scene.add(group);
}

function createTrees() {
  for (let z = 100; z > -350; z -= 17) {
    createTree(-15 - Math.random() * 12, z, 0.8 + Math.random() * 0.5);
    createTree(15 + Math.random() * 12, z - 5, 0.8 + Math.random() * 0.5);
  }

  for (let i = 0; i < 50; i++) {
    const x = (Math.random() - 0.5) * 150;
    const z = -Math.random() * 350 - 20;

    if (Math.abs(x) > 24) {
      createTree(x, z, 0.7 + Math.random() * 0.6);
    }
  }
}

/* =========================================
   STREET LIGHTS
========================================= */

function createStreetLights() {
  const poleMat = material(0x343a3b, 0.5, 0.5);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffdca5 });

  for (let z = 80; z > -350; z -= 42) {
    [-1, 1].forEach((side) => {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.12, 6.5, 8),
        poleMat
      );

      pole.position.set(side * 12, 3.25, z);
      scene.add(pole);

      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(2, 0.12, 0.12),
        poleMat
      );

      arm.position.set(side * 11, 6.3, z);
      scene.add(arm);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 8, 8),
        bulbMat
      );

      bulb.position.set(side * 10.1, 6.15, z);
      scene.add(bulb);
    });
  }
}

/* =========================================
   CAR
========================================= */

function createCar() {
  carRoot = new THREE.Group();
  carRoot.position.copy(SETTINGS.carStart);

  scene.add(carRoot);

  createFallbackCar();
}

function createFallbackCar() {
  const bodyMat = material(0x183e58, 0.28, 0.72);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x15232b,
    metalness: 0.5,
    roughness: 0.18
  });

  const wheelMat = material(0x101112, 0.9);
  const rimMat = material(0xadb5ba, 0.25, 0.8);

  addBox(
    carRoot,
    2.1,
    0.65,
    4.5,
    [0, 0.75, 0],
    bodyMat
  );

  addBox(
    carRoot,
    1.7,
    0.75,
    2.0,
    [0, 1.35, -0.2],
    glassMat
  );

  addBox(
    carRoot,
    2.0,
    0.15,
    1.0,
    [0, 1.15, -1.45],
    bodyMat
  );

  for (const x of [-1.05, 1.05]) {
    for (const z of [-1.45, 1.45]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.43, 0.43, 0.28, 16),
        wheelMat
      );

      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.45, z);
      wheel.castShadow = true;
      carRoot.add(wheel);

      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.3, 12),
        rimMat
      );

      rim.rotation.z = Math.PI / 2;
      rim.position.set(x * 1.01, 0.45, z);
      carRoot.add(rim);
    }
  }

  const lightMat = new THREE.MeshBasicMaterial({ color: 0xffe5bd });

  [-0.7, 0.7].forEach((x) => {
    addBox(
      carRoot,
      0.35,
      0.16,
      0.06,
      [x, 0.85, -2.28],
      lightMat,
      { castShadow: false }
    );
  });
}

/* =========================================
   LOAD REAL SPORTS CAR
========================================= */

function loadCar() {
  const loader = new GLTFLoader();

  loader.load(
    SETTINGS.carPath,
    (gltf) => {
      if (!carRoot) return;

      if (carModel) {
        carRoot.remove(carModel);
      }

      const model = gltf.scene;

      model.rotation.y = Math.PI;

      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();

      box.getSize(size);
      box.getCenter(center);

      const targetLength = 4.8;
      const largest = Math.max(size.x, size.z);

      if (largest > 0) {
        model.scale.setScalar(targetLength / largest);
      }

      model.position.sub(center);
      model.position.y += 0.55;

      model.traverse((object) => {
        if (object.isMesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });

      carRoot.add(model);

      carModel = model;
      carReady = true;

      setLoading(85, "SPORTS CAR READY");
    },
    (event) => {
      if (event.total > 0) {
        const percent = Math.round(
          (event.loaded / event.total) * 100
        );

        setLoading(
          Math.min(80, 45 + percent * 0.35),
          "LOADING SPORTS CAR"
        );
      }
    },
    (error) => {
      console.warn(
        "Sports car model could not load. Showing fallback car.",
        error
      );
    }
  );
}

/* =========================================
   ENTER THE WORLD
========================================= */

function enterWorld() {
  if (worldEntered) return;
  worldEntered = true;

  stopAudio(introAudio);

  filmIntro?.classList.add("is-hidden");

  worldHeader?.classList.add("visible");
  worldUI?.classList.add("visible");
  driveControls?.classList.add("visible");

  isDriving = true;

  if (soundEnabled) {
    safePlay(ambientAudio);
  }

  updateAudio();
}

enterWorldButton?.addEventListener("click", enterWorld);

/* =========================================
   INFORMATION PANELS
========================================= */

function openPanel(key) {
  const data = panels[key];

  if (!data || !infoPanel) return;

  if (panelEyebrow) panelEyebrow.textContent = data.eyebrow;
  if (panelTitle) panelTitle.textContent = data.title;
  if (panelContent) panelContent.innerHTML = data.content;

  infoPanel.classList.add("visible");
}

function closeInfoPanel() {
  infoPanel?.classList.remove("visible");
}

closePanel?.addEventListener("click", closeInfoPanel);

document.querySelectorAll("[data-panel]").forEach((button) => {
  button.addEventListener("click", () => {
    openPanel(button.dataset.panel);
  });
});

/* =========================================
   CLICK BUILDINGS
========================================= */

function onWorldClick(event) {
  if (!worldEntered || !renderer || !camera) return;

  if (
    event.target.closest("button") ||
    event.target.closest(".info-panel")
  ) {
    return;
  }

  const rect = renderer.domElement.getBoundingClientRect();

  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(clickableObjects, false);

  if (hits.length > 0) {
    openPanel(hits[0].object.userData.panelKey);
  }
}

renderer?.domElement?.addEventListener("click", onWorldClick);

/* =========================================
   DRIVING CONTROLS
========================================= */

function setDriveButton(button, pressed) {
  const action = button.dataset.drive;
  if (!action) return;

  driveButtons[action] = pressed;
  button.classList.toggle("active", pressed);
}

document.querySelectorAll("[data-drive]").forEach((button) => {
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();

    button.setPointerCapture?.(event.pointerId);
    setDriveButton(button, true);
  });

  const release = (event) => {
    event.preventDefault();
    setDriveButton(button, false);
  };

  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", () => {
    setDriveButton(button, false);
  });
});

function onKeyDown(event) {
  keys[event.code] = true;
}

function onKeyUp(event) {
  keys[event.code] = false;
}

function controlPressed(action) {
  if (action === "forward") {
    return driveButtons.forward || keys.ArrowUp || keys.KeyW;
  }

  if (action === "back") {
    return driveButtons.back || keys.ArrowDown || keys.KeyS;
  }

  if (action === "left") {
    return driveButtons.left || keys.ArrowLeft || keys.KeyA;
  }

  if (action === "right") {
    return driveButtons.right || keys.ArrowRight || keys.KeyD;
  }

  return false;
}

/* =========================================
   CAR MOVEMENT
========================================= */

function updateDriving(delta) {
  if (!isDriving || !carRoot) return;

  const accelerating = controlPressed("forward");
  const reversing = controlPressed("back");
  const turningLeft = controlPressed("left");
  const turningRight = controlPressed("right");

  const targetSpeed = accelerating
    ? SETTINGS.moveSpeed
    : reversing
      ? -SETTINGS.reverseSpeed
      : 0;

  currentSpeed = THREE.MathUtils.damp(
    currentSpeed,
    targetSpeed,
    2.2,
    delta
  );

  const steeringInput =
    (turningLeft ? 1 : 0) - (turningRight ? 1 : 0);

  steering = THREE.MathUtils.damp(
    steering,
    steeringInput,
    5,
    delta
  );

  if (Math.abs(currentSpeed) > 0.2) {
    carRoot.rotation.y +=
      steering *
      SETTINGS.steeringSpeed *
      delta *
      Math.sign(currentSpeed);
  }

  const forward = new THREE.Vector3(
    Math.sin(carRoot.rotation.y),
    0,
    -Math.cos(carRoot.rotation.y)
  );

  carRoot.position.addScaledVector(
    forward,
    currentSpeed * delta
  );

  // Keep the car within the road area.
  carRoot.position.x = THREE.MathUtils.clamp(
    carRoot.position.x,
    -7.2,
    7.2
  );

  updateAudio();
}

/* =========================================
   CHASE CAMERA
========================================= */

const cameraTarget = new THREE.Vector3();
const desiredCameraPosition = new THREE.Vector3();

function updateCamera(delta) {
  if (!carRoot || !camera) return;

  const forward = new THREE.Vector3(
    Math.sin(carRoot.rotation.y),
    0,
    -Math.cos(carRoot.rotation.y)
  );

  desiredCameraPosition.copy(carRoot.position);
  desiredCameraPosition.addScaledVector(forward, -10);
  desiredCameraPosition.y += 5.2;

  cameraTarget.copy(carRoot.position);
  cameraTarget.addScaledVector(forward, 5);
  cameraTarget.y += 1.5;

  const smoothing = 1 - Math.exp(-4 * delta);

  camera.position.lerp(desiredCameraPosition, smoothing);
  camera.lookAt(cameraTarget);
}

/* =========================================
   ANIMATION LOOP
========================================= */

function animate() {
  if (!renderer || !scene || !camera) return;

  const delta = Math.min(clock.getDelta(), 0.05);

  updateDriving(delta);

  if (worldEntered) {
    updateCamera(delta);
  }

  renderer.render(scene, camera);
}

/* =========================================
   RESIZE
========================================= */

function onResize() {
  if (!camera || !renderer) return;

  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, SETTINGS.maxPixelRatio)
  );

  renderer.setSize(window.innerWidth, window.innerHeight);
}

/* =========================================
   FALLBACK
========================================= */

function showWorldFallback() {
  if (worldFallback) {
    worldFallback.classList.add("visible");
    worldFallback.textContent =
      "This 3D experience could not start on this browser. Please try the latest version of Chrome.";
  }

  finishLoading();
}

/* =========================================
   START
========================================= */

prepareAudio();
initialiseWorld();

setTimeout(() => {
  finishLoading();
}, 1800);
