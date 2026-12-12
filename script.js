
import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EXRLoader } from "three/addons/loaders/EXRLoader.js";

/* ==========================================
   TECHNORA 4.0
   CINEMATIC 3D WORLD ENGINE
========================================== */

const $ = (id) => document.getElementById(id);

const canvasContainer = $("world");
const loadingScreen = $("loadingScreen");
const loaderProgress = $("loaderProgress");

const filmIntro = $("filmIntro");
const introCopy = document.querySelector(".intro-copy");
const introKicker = $("introKicker");
const introTitle = $("introTitle");
const introSub = $("introSub");
const brandReveal = $("brandReveal");
const introStart = $("introStart");
const beginFilm = $("beginFilm");
const skipFilm = $("skipFilm");

const worldHeader = $("worldHeader");
const worldUI = $("worldUI");
const soundToggle = $("soundToggle");
const soundState = $("soundState");

const infoPanel = $("infoPanel");
const panelEyebrow = $("panelEyebrow");
const panelTitle = $("panelTitle");
const panelContent = $("panelContent");

const introAudio = $("introAudio");
const ambientAudio = $("ambientAudio");
const engineAudio = $("engineAudio");

/* ==========================================
   AUDIO
========================================== */

let soundEnabled = false;

introAudio.volume = 0.65;
ambientAudio.volume = 0.28;
engineAudio.volume = 0.18;

function playAudio(audio) {
  if (!soundEnabled) return;

  audio.play().catch(() => {});
}

function stopAudio(audio) {
  audio.pause();
  audio.currentTime = 0;
}

function updateSoundButton() {
  soundState.textContent = soundEnabled ? "ON" : "OFF";
}

soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  updateSoundButton();

  if (soundEnabled) {
    playAudio(ambientAudio);

    if (isDriving) playAudio(engineAudio);
  } else {
    stopAudio(introAudio);
    stopAudio(ambientAudio);
    stopAudio(engineAudio);
  }
});

/* ==========================================
   CINEMATIC INTRO SEQUENCE
========================================== */

let introPhase = "ready";

function startFilm() {
  if (introPhase !== "ready") return;

  introPhase = "playing";

  soundEnabled = true;
  updateSoundButton();

  playAudio(introAudio);

  introStart.classList.remove("show");

  introKicker.style.opacity = "0";
  introSub.style.opacity = "0";

  introTitle.style.transition = "all 1.5s ease";
  introTitle.style.transform = "scale(1.12)";
  introTitle.style.opacity = "0";

  setTimeout(() => {
    introKicker.textContent = "THE NEXT GENERATION STARTS HERE";
    introTitle.innerHTML = "A NEW<br><em>DIMENSION.</em>";
    introSub.textContent = "THINK BIG. INNOVATE BEYOND.";

    introTitle.style.transform = "scale(1)";
    introTitle.style.opacity = "1";
    introKicker.style.opacity = "1";
    introSub.style.opacity = "1";
  }, 1500);

  setTimeout(() => {
    introCopy.style.transition = "opacity 1.2s ease";
    introCopy.style.opacity = "0";

    brandReveal.classList.add("show");
  }, 4300);

  setTimeout(() => {
    introPhase = "revealed";

    beginFilm.innerHTML =
      'ENTER TECHNORA <span>↗</span>';

    introStart.classList.add("show");
  }, 6000);
}

function enterWorld() {
  if (introPhase === "entered") return;

  introPhase = "entered";

  filmIntro.classList.add("finished");

  worldHeader.classList.remove("is-hidden");
  worldUI.classList.remove("is-hidden");

  if (soundEnabled) {
    playAudio(ambientAudio);
  }

  setTimeout(() => {
    filmIntro.style.display = "none";
  }, 1700);

  setTimeout(() => {
    loadingScreen.classList.add("hidden");
  }, 200);
}

beginFilm.addEventListener("click", () => {
  if (introPhase === "ready") {
    startFilm();
  } else if (introPhase === "revealed") {
    enterWorld();
  }
});

skipFilm.addEventListener("click", enterWorld);

/* ==========================================
   THREE.JS SCENE
========================================== */

const scene = new THREE.Scene();

scene.background = new THREE.Color(0xe6a46f);
scene.fog = new THREE.FogExp2(0xc58e70, 0.0021);

const camera = new THREE.PerspectiveCamera(
  55,
  window.innerWidth / window.innerHeight,
  0.1,
  1200
);

camera.position.set(0, 7, 25);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setSize(window.innerWidth, window.innerHeight);

renderer.setPixelRatio(
  Math.min(window.devicePixelRatio, 1.5)
);

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

canvasContainer.appendChild(renderer.domElement);

/* ==========================================
   LIGHTING
========================================== */

const hemisphereLight = new THREE.HemisphereLight(
  0xffe4c1,
  0x4b5940,
  2.0
);

scene.add(hemisphereLight);

const sunLight = new THREE.DirectionalLight(
  0xffc18b,
  3.2
);

sunLight.position.set(-100, 100, -80);
sunLight.castShadow = true;

sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -100;
sunLight.shadow.camera.right = 100;
sunLight.shadow.camera.top = 100;
sunLight.shadow.camera.bottom = -100;

scene.add(sunLight);

/* ==========================================
   REALISTIC SUNSET SKY
========================================== */

const sky = new Sky();

sky.scale.setScalar(450000);
scene.add(sky);

const skyUniforms = sky.material.uniforms;

skyUniforms["turbidity"].value = 8;
skyUniforms["rayleigh"].value = 2;
skyUniforms["mieCoefficient"].value = 0.006;
skyUniforms["mieDirectionalG"].value = 0.82;

const sunPosition = new THREE.Vector3();

sunPosition.setFromSphericalCoords(
  1,
  THREE.MathUtils.degToRad(84),
  THREE.MathUtils.degToRad(205)
);

skyUniforms["sunPosition"].value.copy(sunPosition);

/* ==========================================
   ENVIRONMENT MAP
========================================== */

const pmremGenerator = new THREE.PMREMGenerator(renderer);

new EXRLoader().load(
  "./assets/environment/grasslands_sunset_2k.exr",

  (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping;

    const environment = pmremGenerator.fromEquirectangular(
      texture
    );

    scene.environment = environment.texture;

    texture.dispose();
    environmentGeneratorCleanup();
  },

  undefined,

  (error) => {
    console.warn("Environment map could not load:", error);
  }
);

function environmentGeneratorCleanup() {
  pmremGenerator.dispose();
}

/* ==========================================
   TEXTURE LOADER
========================================== */

const textureLoader = new THREE.TextureLoader();

function loadTexture(path, repeatX = 1, repeatY = 1) {
  const texture = textureLoader.load(path);

  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;

  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;

  return texture;
}

const grassTexture = loadTexture(
  "./assets/textures/sparse_grass_diff_2k.jpg",
  40,
  40
);

const asphaltTexture = loadTexture(
  "./assets/textures/asphalt_01_diff_2k.jpg",
  3,
  60
);

const concreteTexture = loadTexture(
  "./assets/textures/concrete_floor_01_diff_2k.jpg",
  3,
  3
);

/* ==========================================
   GROUND
========================================== */

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(1200, 1200),
  new THREE.MeshStandardMaterial({
    map: grassTexture,
    roughness: 1
  })
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.12;
ground.receiveShadow = true;

scene.add(ground);

/* ==========================================
   MAIN ROAD
========================================== */

const road = new THREE.Mesh(
  new THREE.PlaneGeometry(16, 600),
  new THREE.MeshStandardMaterial({
    map: asphaltTexture,
    roughness: 0.95
  })
);

road.rotation.x = -Math.PI / 2;
road.position.set(0, 0, -130);
road.receiveShadow = true;

scene.add(road);

/* ROAD EDGE LINES */

function makeRoadLine(x) {
  const line = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.025, 600),
    new THREE.MeshStandardMaterial({
      color: 0xe9d9b8
    })
  );

  line.position.set(x, 0.035, -130);
  scene.add(line);
}

makeRoadLine(-7.5);
makeRoadLine(7.5);

/* ROAD CENTRE MARKINGS */

for (let z = 160; z > -430; z -= 12) {
  const mark = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.025, 5),
    new THREE.MeshStandardMaterial({
      color: 0xf4e5c7
    })
  );

  mark.position.set(0, 0.04, z);
  scene.add(mark);
}

/* ==========================================
   CAMPUS BUILDINGS
========================================== */

const clickableObjects = [];

function createBuilding(
  name,
  x,
  z,
  width,
  height,
  depth,
  color,
  panelKey
) {
  const building = new THREE.Group();

  const main = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.78
    })
  );

  main.position.y = height / 2;
  main.castShadow = true;
  main.receiveShadow = true;

  building.add(main);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1, 0.5, depth + 1),
    new THREE.MeshStandardMaterial({
      color: 0x303334,
      roughness: 0.8
    })
  );

  roof.position.y = height + 0.25;
  roof.castShadow = true;

  building.add(roof);

  /* WINDOWS */

  const windowMaterial = new THREE.MeshStandardMaterial({
    color: 0x304a54,
    metalness: 0.35,
    roughness: 0.22,
    emissive: 0x172b32,
    emissiveIntensity: 0.3
  });

  for (let wx = -width / 2 + 2; wx < width / 2 - 1; wx += 3) {
    for (let wy = 2; wy < height - 1; wy += 3) {
      const windowMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 1.5, 0.12),
        windowMaterial
      );

      windowMesh.position.set(
        wx,
        wy,
        depth / 2 + 0.07
      );

      building.add(windowMesh);
    }
  }

  building.position.set(x, 0, z);
  building.userData.panelKey = panelKey;

  scene.add(building);

  clickableObjects.push(main);

  main.userData.panelKey = panelKey;
  main.userData.building = building;

  /* SIGN BOARD */

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.8, 1.4, 0.3),
    new THREE.MeshStandardMaterial({
      color: 0x151a1c,
      emissive: 0x241c10,
      emissiveIntensity: 0.35
    })
  );

  sign.position.set(
    x,
    height + 1.4,
    z + depth / 2 + 0.3
  );

  scene.add(sign);

  return building;
}

createBuilding(
  "TECHNORA HEADQUARTERS",
  -25, -55,
  25, 13, 17,
  0xaaa49a,
  "about"
);

createBuilding(
  "INNOVATION CENTRE",
  28, -82,
  22, 12, 16,
  0x9caaa9,
  "events"
);

createBuilding(
  "EVENT ARENA",
  -29, -125,
  25, 14, 19,
  0x8c9697,
  "events"
);

createBuilding(
  "EXHIBITION PAVILION",
  30, -165,
  25, 11, 18,
  0xb2a58f,
  "schedule"
);

/* ==========================================
   TREES
========================================== */

function createTree(x, z, scale = 1) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.2 * scale,
      0.35 * scale,
      3 * scale,
      7
    ),
    new THREE.MeshStandardMaterial({
      color: 0x60452d
    })
  );

  trunk.position.y = 1.5 * scale;
  trunk.castShadow = true;

  tree.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(2.2 * scale, 8, 7),
    new THREE.MeshStandardMaterial({
      color: 0x526b43,
      roughness: 1
    })
  );

  leaves.position.y = 4 * scale;
  leaves.scale.set(1, 1.25, 1);
  leaves.castShadow = true;

  tree.add(leaves);

  tree.position.set(x, 0, z);

  scene.add(tree);
}

/* TREE ROWS */

for (let z = 130; z > -300; z -= 16) {
  createTree(-13 - Math.random() * 8, z, 0.8 + Math.random() * 0.5);
  createTree(13 + Math.random() * 8, z, 0.8 + Math.random() * 0.5);
}

/* ==========================================
   CAMPUS LIGHTS
========================================== */

function createLamp(x, z) {
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 6, 8),
    new THREE.MeshStandardMaterial({
      color: 0x34393b,
      metalness: 0.7,
      roughness: 0.4
    })
  );

  pole.position.set(x, 3, z);
  scene.add(pole);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 10, 10),
    new THREE.MeshBasicMaterial({
      color: 0xffd49a
    })
  );

  bulb.position.set(x, 6.1, z);
  scene.add(bulb);
}

for (let z = 120; z > -300; z -= 35) {
  createLamp(-9, z);
  createLamp(9, z);
}

/* ==========================================
   SPORTS CAR
========================================== */

const carRoot = new THREE.Group();

carRoot.position.set(0, 0, 25);
scene.add(carRoot);

let carLoaded = false;

function createFallbackCar() {
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0x173e68,
    metalness: 0.8,
    roughness: 0.25
  });

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.65, 4.6),
    bodyMaterial
  );

  body.position.y = 0.85;
  body.castShadow = true;

  carRoot.add(body);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.7, 2.1),
    new THREE.MeshStandardMaterial({
      color: 0x18272f,
      metalness: 0.5,
      roughness: 0.2
    })
  );

  cabin.position.set(0, 1.48, -0.15);
  cabin.castShadow = true;

  carRoot.add(cabin);

  const wheelMaterial = new THREE.MeshStandardMaterial({
    color: 0x111111,
    roughness: 0.85
  });

  for (const x of [-1.1, 1.1]) {
    for (const z of [-1.45, 1.45]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.43, 0.43, 0.3, 16),
        wheelMaterial
      );

      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.48, z);

      carRoot.add(wheel);
    }
  }
}

new GLTFLoader().load(
  "./assets/models/jdm-tuner-sports-car.glb",

  (gltf) => {
    const model = gltf.scene;

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());

    const maxDimension = Math.max(size.x, size.y, size.z);
    const scale = 4.8 / maxDimension;

    model.scale.setScalar(scale);

    const scaledBox = new THREE.Box3().setFromObject(model);

    model.position.y -= scaledBox.min.y;

    model.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    carRoot.add(model);
    carLoaded = true;
  },

  undefined,

  (error) => {
    console.warn("Sports car model could not load:", error);
    createFallbackCar();
  }
);

/* ==========================================
   DRIVING SYSTEM
========================================== */

const keys = {
  forward: false,
  back: false,
  left: false,
  right: false
};

let isDriving = false;
let carSpeed = 0;
let carRotation = 0;

const maxSpeed = 0.48;
const acceleration = 0.012;
const friction = 0.94;

function setKey(key, value) {
  if (key in keys) {
    keys[key] = value;
  }
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  if (key === "w" || key === "arrowup") setKey("forward", true);
  if (key === "s" || key === "arrowdown") setKey("back", true);
  if (key === "a" || key === "arrowleft") setKey("left", true);
  if (key === "d" || key === "arrowright") setKey("right", true);
});

window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();

  if (key === "w" || key === "arrowup") setKey("forward", false);
  if (key === "s" || key === "arrowdown") setKey("back", false);
  if (key === "a" || key === "arrowleft") setKey("left", false);
  if (key === "d" || key === "arrowright") setKey("right", false);
});

/* MOBILE BUTTONS */

document.querySelectorAll("[data-drive]").forEach((button) => {
  const direction = button.dataset.drive;

  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    setKey(direction, true);
  });

  const release = () => setKey(direction, false);

  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
});

/* ==========================================
   CAMERA FOLLOW
========================================== */

const cameraTarget = new THREE.Vector3();
const cameraDesired = new THREE.Vector3();

function updateCamera() {
  const forward = new THREE.Vector3(
    Math.sin(carRotation),
    0,
    -Math.cos(carRotation)
  );

  cameraDesired.copy(carRoot.position);

  cameraDesired.add(
    new THREE.Vector3(
      -forward.x * 10,
      5.2,
      -forward.z * 10
    )
  );

  camera.position.lerp(cameraDesired, 0.055);

  cameraTarget.copy(carRoot.position);
  cameraTarget.add(
    new THREE.Vector3(
      forward.x * 8,
      2.2,
      forward.z * 8
    )
  );

  camera.lookAt(cameraTarget);
}

function updateDriving() {
  if (!isDriving) return;

  if (keys.forward) {
    carSpeed += acceleration;
  } else if (keys.back) {
    carSpeed -= acceleration;
  } else {
    carSpeed *= friction;
  }

  carSpeed = THREE.MathUtils.clamp(
    carSpeed,
    -maxSpeed * 0.45,
    maxSpeed
  );

  if (Math.abs(carSpeed) > 0.01) {
    const steering = keys.left ? 1 : keys.right ? -1 : 0;

    carRotation += steering * 0.026 * Math.sign(carSpeed);
  }

  carRoot.rotation.y = carRotation;

  const forward = new THREE.Vector3(
    Math.sin(carRotation),
    0,
    -Math.cos(carRotation)
  );

  carRoot.position.addScaledVector(forward, carSpeed);

  const moving = Math.abs(carSpeed) > 0.025;

  if (moving && soundEnabled) {
    playAudio(engineAudio);
  } else {
    engineAudio.pause();
  }

  updateCamera();
}

/* ==========================================
   INFORMATION PANELS
========================================== */

const events = [
  "VR Horror Room",
  "24-Hour Hackathon",
  "Game Center",
  "Paper Presentation",
  "Exhibition",
  "Escape Room",
  "Treasure Hunt",
  "Reel Making",
  "Quiz",
  "FIFA",
  "E-Football",
  "PUBG"
];

const panels = {
  events: {
    eyebrow: "EXPLORE THE EXPERIENCES",
    title: "THE EVENTS",

    content: `
      <p>Twelve exciting experiences. One unforgettable technology fest.</p>

      <ul class="event-list">
        ${events.map((event, index) => `
          <li>
            <span>${String(index + 1).padStart(2, "0")}</span>
            ${event}
          </li>
        `).join("")}
      </ul>
    `
  },

  about: {
    eyebrow: "THE STORY",
    title: "ABOUT US",

    content: `
      <p>
        TECHNORA 4.0 is the National Technology Fest 2027
        hosted at SAFI Institute of Advanced Study (Autonomous).
      </p>

      <div class="panel-info-line">
        <strong>DATE</strong>
        13 January 2027
      </div>

      <div class="panel-info-line">
        <strong>VENUE</strong>
        SAFI Institute of Advanced Study (Autonomous),
        Vazhayoor, Malappuram, Kerala, India.
      </div>

      <div class="panel-info-line">
        <strong>ORGANISED BY</strong>
        Department of Computer Science and Artificial Intelligence
        and Department of Computer Applications.
      </div>

      <p class="panel-note">THINK BIG. INNOVATE BEYOND.</p>
    `
  },

  schedule: {
    eyebrow: "PLAN YOUR EXPERIENCE",
    title: "SCHEDULE",

    content: `
      <p>Get ready for a day of technology, creativity and discovery.</p>
      <p class="panel-note">Event timings will be announced soon.</p>
    `
  },

  register: {
    eyebrow: "YOUR JOURNEY STARTS HERE",
    title: "REGISTER",

    content: `
      <p>
        Be part of TECHNORA 4.0 — National Technology Fest 2027.
      </p>
      <p class="panel-note">
        Registration details will be announced soon.
      </p>
    `
  }
};

function openPanel(key) {
  const data = panels[key];

  if (!data) return;

  panelEyebrow.textContent = data.eyebrow;
  panelTitle.textContent = data.title;
  panelContent.innerHTML = data.content;

  infoPanel.classList.add("open");
}

function closePanel() {
  infoPanel.classList.remove("open");
}

$("closePanel").addEventListener("click", closePanel);

document.querySelectorAll("[data-panel]").forEach((button) => {
  button.addEventListener("click", () => {
    openPanel(button.dataset.panel);
  });
});

/* ==========================================
   CLICKABLE BUILDINGS
========================================== */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

renderer.domElement.addEventListener("click", (event) => {
  if (introPhase !== "entered") return;

  if (infoPanel.classList.contains("open")) return;

  const rect = renderer.domElement.getBoundingClientRect();

  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(
    clickableObjects,
    true
  );

  if (hits.length > 0) {
    const key = hits[0].object.userData.panelKey;

    if (key) openPanel(key);
  }
});

/* ==========================================
   INITIAL CAMERA
========================================== */

camera.position.set(0, 8, 32);
camera.lookAt(0, 4, -35);

/* ==========================================
   LOADING AND STARTUP
========================================== */

let assetsReady = false;

function finishLoading() {
  if (assetsReady) return;

  assetsReady = true;

  loaderProgress.style.width = "100%";

  setTimeout(() => {
    loadingScreen.classList.add("hidden");
    introStart.classList.add("show");
  }, 500);
}

const loadSafetyTimer = setTimeout(finishLoading, 9000);

function markLoaded() {
  clearTimeout(loadSafetyTimer);
  finishLoading();
}

/* ==========================================
   RESIZE
========================================== */

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.5)
  );
});

/* ==========================================
   ANIMATION LOOP
========================================== */

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  if (introPhase === "entered") {
    updateDriving();
  }

  renderer.render(scene, camera);
}

animate();

/* ==========================================
   INITIAL STATE
========================================== */

introStart.classList.remove("show");

setTimeout(() => {
  markLoaded();
}, 1200);

/* Start driving after entering the world */

const originalEnterWorld = enterWorld;

function enableDriving() {
  isDriving = true;
  updateCamera();
}
