
import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/* =========================================
   TECHNORA 4.0
   CINEMATIC EVENING WORLD
   VERSION 5
   REAR-VIEW CAR + MOBILE OPTIMISATION
========================================= */

/* =========================================
   HTML ELEMENTS
========================================= */

const canvas = document.getElementById("worldCanvas");

const loadingScreen = document.getElementById("loadingScreen");
const loadingProgress = document.getElementById("loadingProgress");
const loadingText = document.getElementById("loadingText");

const introScreen = document.getElementById("introScreen");
const startJourney = document.getElementById("startJourney");
const worldUI = document.getElementById("worldUI");

const infoPanel = document.getElementById("infoPanel");
const closeInfo = document.getElementById("closeInfo");

const soundToggle = document.getElementById("soundToggle");
const soundIcon = document.getElementById("soundIcon");

const ambientAudio = document.getElementById("ambientAudio");
const engineAudio = document.getElementById("engineAudio");

/* =========================================
   PERFORMANCE SETTINGS
========================================= */

const isMobile = window.innerWidth < 800;

const pixelRatio = Math.min(
  window.devicePixelRatio,
  isMobile ? 1.15 : 1.5
);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isMobile,
  powerPreference: "high-performance"
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(pixelRatio);

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

/* =========================================
   SCENE AND CAMERA
========================================= */

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x8e8792);

scene.fog = new THREE.Fog(
  0x968b91,
  145,
  520
);

const camera = new THREE.PerspectiveCamera(
  55,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

/* Intro camera */

camera.position.set(8, 9, 55);

/* =========================================
   CINEMATIC EVENING SKY
========================================= */

const sky = new Sky();

sky.scale.setScalar(450000);

const skyUniforms = sky.material.uniforms;

skyUniforms["turbidity"].value = 10;
skyUniforms["rayleigh"].value = 2.6;
skyUniforms["mieCoefficient"].value = 0.006;
skyUniforms["mieDirectionalG"].value = 0.82;

const sunPosition = new THREE.Vector3();

const phi = THREE.MathUtils.degToRad(88);
const theta = THREE.MathUtils.degToRad(220);

sunPosition.setFromSphericalCoords(
  1,
  phi,
  theta
);

skyUniforms["sunPosition"].value.copy(sunPosition);

scene.add(sky);

/* =========================================
   GOLDEN HOUR LIGHTING
========================================= */

const hemisphereLight = new THREE.HemisphereLight(
  0xd9c7dc,
  0x414b43,
  1.5
);

scene.add(hemisphereLight);

const sunlight = new THREE.DirectionalLight(
  0xffbd86,
  2.5
);

sunlight.position.set(-90, 35, 100);

sunlight.castShadow = true;

sunlight.shadow.mapSize.set(
  isMobile ? 512 : 1024,
  isMobile ? 512 : 1024
);

sunlight.shadow.camera.left = -100;
sunlight.shadow.camera.right = 100;
sunlight.shadow.camera.top = 100;
sunlight.shadow.camera.bottom = -100;

sunlight.shadow.camera.near = 1;
sunlight.shadow.camera.far = 250;

sunlight.shadow.bias = -0.00015;

scene.add(sunlight);
scene.add(sunlight.target);

/* =========================================
   ENVIRONMENT REFLECTIONS
========================================= */

const pmrem = new THREE.PMREMGenerator(renderer);

const environmentTexture = pmrem.fromScene(
  scene,
  0.04
).texture;

scene.environment = environmentTexture;

pmrem.dispose();

/* =========================================
   MATERIAL HELPERS
========================================= */

function makeMaterial(
  color,
  roughness = 0.8,
  metalness = 0
) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness
  });
}

const grassMaterial = makeMaterial(0x536c4b, 1);
const roadMaterial = makeMaterial(0x292e32, 0.95);
const pavementMaterial = makeMaterial(0xa9a59d, 0.9);
const concreteMaterial = makeMaterial(0xc6c0b5, 0.85);
const darkMaterial = makeMaterial(0x30383c, 0.7);

const glassMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x9bbfca,
  roughness: 0.2,
  metalness: 0.12,
  transparent: true,
  opacity: 0.78,
  transmission: 0.04
});

/* =========================================
   OBJECT HELPERS
========================================= */

function createBox(
  width,
  height,
  depth,
  x,
  y,
  z,
  material,
  parent = scene
) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material
  );

  mesh.position.set(x, y, z);

  /* Only building parts cast shadows.
     This reduces unnecessary shadow calculations. */

  mesh.castShadow = parent !== scene;
  mesh.receiveShadow = true;

  parent.add(mesh);

  return mesh;
}

/* =========================================
   MODEL LOADER
========================================= */

const gltfLoader = new GLTFLoader();

function loadModel(url) {
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      (error) => reject(error)
    );
  });
}

/* =========================================
   LANDSCAPE
========================================= */

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(1000, 1000),
  grassMaterial
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.15;
ground.receiveShadow = true;

scene.add(ground);

/* Main access road */

createBox(
  15,
  0.12,
  500,
  0,
  0,
  -170,
  roadMaterial
);

/* Roadside pavements */

for (const x of [-9, 9]) {
  createBox(
    2,
    0.18,
    500,
    x,
    0.02,
    -170,
    pavementMaterial
  );
}

/* Road centre markings */

const roadLineMaterial = new THREE.MeshBasicMaterial({
  color: 0xe9dfca
});

for (let z = 70; z > -410; z -= 13) {
  createBox(
    0.15,
    0.025,
    5,
    0,
    0.08,
    z,
    roadLineMaterial
  );
}

/* Road edges */

for (const x of [-7.7, 7.7]) {
  createBox(
    0.18,
    0.15,
    500,
    x,
    0.05,
    -170,
    concreteMaterial
  );
}

/* =========================================
   CAMPUS WALKWAYS
========================================= */

createBox(
  42,
  0.12,
  5,
  0,
  0.02,
  -70,
  pavementMaterial
);

/* Entrance plaza */

createBox(
  40,
  0.16,
  25,
  0,
  0.03,
  -88,
  concreteMaterial
);

/* =========================================
   TREES AND LANDSCAPING
========================================= */

const trunkMaterial = makeMaterial(0x61452f);

const leafMaterials = [
  makeMaterial(0x355d39),
  makeMaterial(0x476e40),
  makeMaterial(0x5b7d48),
  makeMaterial(0x416343)
];

function createTree(x, z, scale = 1) {
  const tree = new THREE.Group();

  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.28, 3.4, 8),
    trunkMaterial
  );

  trunk.position.y = 1.7;

  tree.add(trunk);

  const crownMaterial =
    leafMaterials[
      Math.floor(Math.random() * leafMaterials.length)
    ];

  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 10, 8),
    crownMaterial
  );

  crown.position.y = 3.7;
  crown.scale.set(1.1, 1.25, 1.05);

  tree.add(crown);

  scene.add(tree);

  return tree;
}

/* Reduced roadside tree count for mobile performance */

for (let z = 65; z > -350; z -= 23) {
  for (const side of [-1, 1]) {
    createTree(
      side * (15 + Math.random() * 5),
      z + Math.random() * 5,
      0.85 + Math.random() * 0.55
    );
  }
}

/* Additional landscape trees */

for (let i = 0; i < (isMobile ? 18 : 30); i++) {
  const side = Math.random() > 0.5 ? 1 : -1;

  createTree(
    side * (28 + Math.random() * 55),
    55 - Math.random() * 360,
    0.8 + Math.random() * 1.1
  );
}

/* =========================================
   CAMPUS BUILDINGS
========================================= */

const clickableObjects = [];
const buildings = [];

function createBuilding({
  name,
  x,
  z,
  width,
  height,
  depth,
  color = 0xd5d6d0,
  description = ""
}) {
  const building = new THREE.Group();

  building.position.set(x, 0, z);

  const wallMaterial = makeMaterial(color, 0.82);
  const roofMaterial = makeMaterial(0x555d60, 0.8);

  /* Main structure */

  createBox(
    width,
    height,
    depth,
    0,
    height / 2,
    0,
    wallMaterial,
    building
  );

  /* Roof */

  createBox(
    width + 0.7,
    0.4,
    depth + 0.7,
    0,
    height + 0.2,
    0,
    roofMaterial,
    building
  );

  /* Glass front facade */

  createBox(
    width * 0.78,
    height * 0.68,
    0.12,
    0,
    height * 0.53,
    depth / 2 + 0.08,
    glassMaterial,
    building
  );

  /* Horizontal details */

  for (let y = 1.5; y < height - 0.5; y += 2.5) {
    createBox(
      width * 0.96,
      0.09,
      0.22,
      0,
      y,
      depth / 2 + 0.16,
      concreteMaterial,
      building
    );
  }

  /* Entrance */

  createBox(
    2.5,
    3.3,
    0.3,
    0,
    1.65,
    depth / 2 + 0.25,
    darkMaterial,
    building
  );

  /* Side windows */

  for (let y = 2.5; y < height - 1; y += 3.2) {
    for (const side of [-1, 1]) {
      createBox(
        0.12,
        1.5,
        depth * 0.58,
        side * (width / 2 + 0.07),
        y,
        0,
        glassMaterial,
        building
      );
    }
  }

  scene.add(building);

  building.userData = {
    name,
    description
  };

  clickableObjects.push(building);
  buildings.push(building);

  return building;
}

/* Main campus buildings */

createBuilding({
  name: "TECHNORA HEADQUARTERS",
  x: 27,
  z: -95,
  width: 25,
  height: 15,
  depth: 16,
  color: 0xd8d9d4,
  description:
    "Welcome to TECHNORA 4.0 — National Technology Fest 2027."
});

createBuilding({
  name: "INNOVATION CENTRE",
  x: -29,
  z: -95,
  width: 22,
  height: 11,
  depth: 16,
  color: 0xcbd2d0,
  description:
    "Discover technology, creativity and innovation."
});

createBuilding({
  name: "EVENT ARENA",
  x: 34,
  z: -155,
  width: 27,
  height: 13,
  depth: 20,
  color: 0xd5d3ca,
  description:
    "Enter the arena and experience the TECHNORA events."
});

createBuilding({
  name: "EXHIBITION PAVILION",
  x: -35,
  z: -155,
  width: 25,
  height: 10,
  depth: 20,
  color: 0xd8d9d4,
  description:
    "Explore ideas, projects and exhibitions."
});

/* =========================================
   SPORTS CAR
========================================= */

const car = new THREE.Group();

/* The uploaded car appears to face local +Z.
   Rotate it 180 degrees so its front faces world -Z,
   towards the campus buildings. */

car.position.set(0, 0, 32);
car.rotation.y = Math.PI;

scene.add(car);

let carModel = null;
let carModelLoaded = false;

const carModelPath =
  "./assets/models/jdm-tuner-sports-car.glb";

startJourney.disabled = true;
startJourney.textContent = "PREPARING VEHICLE...";

/* Load the actual car model */

async function createSportsCar() {
  try {
    const model = await loadModel(carModelPath);

    const originalBounds = new THREE.Box3().setFromObject(model);

    const originalSize = new THREE.Vector3();
    const originalCenter = new THREE.Vector3();

    originalBounds.getSize(originalSize);
    originalBounds.getCenter(originalCenter);

    if (originalSize.z <= 0) {
      throw new Error("Invalid sports car dimensions.");
    }

    /* Car size */

    const targetLength = 5.6;
    const scale = targetLength / originalSize.z;

    model.scale.setScalar(scale);

    /* Centre model and place wheels on ground */

    model.position.set(
      -originalCenter.x * scale,
      -originalBounds.min.y * scale,
      -originalCenter.z * scale
    );

    /* Car shadows */

    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = !isMobile;

        if (child.material) {
          child.material.needsUpdate = true;
        }
      }
    });

    car.add(model);

    carModel = model;
    carModelLoaded = true;

    startJourney.disabled = false;
    startJourney.textContent = "ENTER THE EXPERIENCE";

    loadingText.textContent = "VEHICLE READY";

    console.log("TECHNORA car loaded.");
    console.log("Car dimensions:", originalSize);

  } catch (error) {
    console.error("Car loading failed:", error);

    startJourney.disabled = true;
    startJourney.textContent = "VEHICLE LOAD FAILED";

    const message = document.getElementById("introMessage");

    if (message) {
      message.textContent =
        "PLEASE CHECK THE SPORTS CAR MODEL FILE.";
    }

    loadingText.textContent = "VEHICLE LOADING ERROR";
  }
}

createSportsCar();

/* =========================================
   CAMERA AND JOURNEY
========================================= */

const clock = new THREE.Clock();

let journeyStarted = false;
let journeyComplete = false;
let soundEnabled = false;

camera.position.set(8, 9, 55);
camera.lookAt(0, 6, 18);

/* =========================================
   INFORMATION CONTENT
========================================= */

const sections = {
  events: {
    category: "DISCOVER THE EVENTS",
    title: "TECHNORA EVENTS",
    description:
      "Twelve exciting experiences. One unforgettable technology fest.",
    details: [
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
    ]
  },

  about: {
    category: "ABOUT THE FEST",
    title: "TECHNORA 4.0",
    description: "National Technology Fest 2027.",
    details: [
      "13 January 2027",
      "SAFI Institute of Advanced Study (Autonomous)",
      "Vazhayoor, Malappuram, Kerala, India",
      "Organised by the Departments of Computer Science and Artificial Intelligence and Computer Applications."
    ]
  },

  schedule: {
    category: "PLAN YOUR EXPERIENCE",
    title: "FEST SCHEDULE",
    description: "Explore the event schedule.",
    details: [
      "Event timings will be announced soon."
    ]
  },

  registration: {
    category: "JOIN THE EXPERIENCE",
    title: "REGISTRATION",
    description: "Be part of TECHNORA 4.0.",
    details: [
      "Registration details will be announced soon."
    ]
  }
};

/* =========================================
   INFORMATION PANEL
========================================= */

function showPanel(data) {
  document.getElementById("panelCategory").textContent =
    data.category;

  document.getElementById("panelTitle").textContent =
    data.title;

  document.getElementById("panelDescription").textContent =
    data.description;

  const details = document.getElementById("panelDetails");

  details.replaceChildren();

  data.details.forEach((item) => {
    const line = document.createElement("p");
    line.textContent = "• " + item;
    details.appendChild(line);
  });

  infoPanel.classList.remove("hidden");
}

function hidePanel() {
  infoPanel.classList.add("hidden");
}

closeInfo.addEventListener("click", hidePanel);

/* =========================================
   NAVIGATION BUTTONS
========================================= */

document.querySelectorAll(".world-navigation button").forEach(
  (button) => {
    button.addEventListener("click", () => {
      const section = button.dataset.section;

      if (sections[section]) {
        showPanel(sections[section]);
      }
    });
  }
);

/* =========================================
   BUILDING INTERACTION
========================================= */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function selectBuilding(event) {
  if (!journeyComplete) return;

  const target = event.target;

  if (
    target instanceof Element &&
    target.closest(".world-ui")
  ) {
    return;
  }

  pointer.x =
    (event.clientX / window.innerWidth) * 2 - 1;

  pointer.y =
    -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(
    clickableObjects,
    true
  );

  if (!hits.length) return;

  let selected = hits[0].object;

  while (selected.parent && !selected.userData.name) {
    selected = selected.parent;
  }

  if (selected.userData.name) {
    showPanel({
      category: "EXPLORE TECHNORA",
      title: selected.userData.name,
      description: selected.userData.description,
      details: [
        "Discover this location in TECHNORA City.",
        "More information coming soon."
      ]
    });
  }
}

renderer.domElement.addEventListener(
  "pointerdown",
  selectBuilding
);

/* =========================================
   SOUND CONTROLS
========================================= */

function setSound(enabled) {
  soundEnabled = enabled;

  if (soundEnabled) {
    ambientAudio.volume = 0.35;
    engineAudio.volume = 0.55;

    ambientAudio.play().catch(() => {});
    engineAudio.play().catch(() => {});

    soundIcon.textContent = "SOUND ON";

  } else {
    ambientAudio.pause();
    engineAudio.pause();

    soundIcon.textContent = "SOUND OFF";
  }
}

soundToggle.addEventListener("click", () => {
  setSound(!soundEnabled);
});

/* =========================================
   REAR-VIEW CAMERA
========================================= */

function updateDrivingCamera() {
  /* Actual direction in which the car is travelling */

  const forward = new THREE.Vector3(0, 0, -1)
    .applyQuaternion(car.quaternion)
    .normalize();

  /* Camera position behind the car */

  const cameraPosition = car.position.clone()
    .sub(forward.clone().multiplyScalar(16));

  cameraPosition.y += 6;

  /* Smooth camera movement */

  camera.position.lerp(
    cameraPosition,
    0.08
  );

  /* Look towards the campus */

  const lookTarget = car.position.clone()
    .add(forward.clone().multiplyScalar(14));

  lookTarget.y += 2;

  camera.lookAt(lookTarget);
}

/* =========================================
   CINEMATIC JOURNEY
========================================= */

startJourney.addEventListener("click", () => {
  if (journeyStarted || !carModelLoaded) return;

  journeyStarted = true;

  if (soundEnabled) {
    ambientAudio.play().catch(() => {});
    engineAudio.play().catch(() => {});
  }

  startJourney.textContent = "STARTING YOUR JOURNEY...";

  const beginning = performance.now();
  const duration = 7000;

  function driveAnimation(now) {
    const progress = Math.min(
      (now - beginning) / duration,
      1
    );

    const smooth =
      progress * progress * (3 - 2 * progress);

    /* Drive towards the campus buildings */

    car.position.z = 32 - smooth * 64;

    /* Camera follows from behind */

    const desiredCameraPosition = new THREE.Vector3(
      car.position.x,
      car.position.y + 6,
      car.position.z + 16
    );

    camera.position.lerp(
      desiredCameraPosition,
      0.1
    );

    camera.lookAt(
      car.position.x,
      car.position.y + 2,
      car.position.z - 14
    );

    if (progress < 1) {
      requestAnimationFrame(driveAnimation);
    } else {
      finishJourney();
    }
  }

  requestAnimationFrame(driveAnimation);
});

/* =========================================
   JOURNEY COMPLETE
========================================= */

function finishJourney() {
  journeyComplete = true;

  introScreen.classList.add("hidden");
  worldUI.classList.remove("hidden");

  document.getElementById("worldTitle").textContent =
    "TECHNORA CITY";

  document.getElementById("worldEyebrow").textContent =
    "WELCOME TO";

  document.getElementById("locationName").textContent =
    "TECHNORA WORLD";

  updateDrivingCamera();

  document.getElementById("interactionHint").style.display =
    "block";

  const mobileControls =
    document.getElementById("mobileControls");

  mobileControls.classList.remove("hidden");
}

/* =========================================
   MOBILE AND KEYBOARD CONTROLS
========================================= */

const movement = {
  forward: false,
  backward: false,
  left: false,
  right: false
};

function connectControl(id, direction) {
  const button = document.getElementById(id);

  if (!button) return;

  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    movement[direction] = true;
  });

  [
    "pointerup",
    "pointerleave",
    "pointercancel"
  ].forEach((type) => {
    button.addEventListener(type, () => {
      movement[direction] = false;
    });
  });
}

connectControl("moveForward", "forward");
connectControl("moveBackward", "backward");
connectControl("moveLeft", "left");
connectControl("moveRight", "right");

/* Keyboard controls */

window.addEventListener("keydown", (event) => {
  if (event.key === "w" || event.key === "ArrowUp") {
    movement.forward = true;
  }

  if (event.key === "s" || event.key === "ArrowDown") {
    movement.backward = true;
  }

  if (event.key === "a" || event.key === "ArrowLeft") {
    movement.left = true;
  }

  if (event.key === "d" || event.key === "ArrowRight") {
    movement.right = true;
  }
});

window.addEventListener("keyup", (event) => {
  if (event.key === "w" || event.key === "ArrowUp") {
    movement.forward = false;
  }

  if (event.key === "s" || event.key === "ArrowDown") {
    movement.backward = false;
  }

  if (event.key === "a" || event.key === "ArrowLeft") {
    movement.left = false;
  }

  if (event.key === "d" || event.key === "ArrowRight") {
    movement.right = false;
  }
});

/* Stop movement when browser loses focus */

window.addEventListener("blur", () => {
  movement.forward = false;
  movement.backward = false;
  movement.left = false;
  movement.right = false;
});

/* =========================================
   MAIN ANIMATION LOOP
========================================= */

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  if (journeyComplete && carModelLoaded) {
    if (movement.forward) {
      /* Local +Z becomes world -Z at rotation PI */
      car.translateZ(delta * 9);
    }

    if (movement.backward) {
      car.translateZ(-delta * 5);
    }

    if (movement.left) {
      car.rotation.y += delta * 0.8;
    }

    if (movement.right) {
      car.rotation.y -= delta * 0.8;
    }

    updateDrivingCamera();
  }

  renderer.render(scene, camera);
}

animate();

/* =========================================
   RESPONSIVE RESIZE
========================================= */

window.addEventListener("resize", () => {
  camera.aspect =
    window.innerWidth / window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.setPixelRatio(
    Math.min(
      window.devicePixelRatio,
      window.innerWidth < 800 ? 1.15 : 1.5
    )
  );
});

/* =========================================
   INITIAL LOADING
========================================= */

loadingProgress.style.width = "100%";
loadingText.textContent = "BUILDING THE WORLD...";

setTimeout(() => {
  loadingScreen.classList.add("finished");
}, 900);

console.log(
  "TECHNORA 4.0 — Cinematic Evening World Initialized"
);
