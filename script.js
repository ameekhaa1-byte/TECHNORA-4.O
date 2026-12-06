
import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/* =========================================
   TECHNORA 4.0
   OUTDOOR WORLD ENGINE — VERSION 2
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
   RENDERER
========================================= */

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

/* =========================================
   SCENE AND CAMERA
========================================= */

const scene = new THREE.Scene();

scene.background = new THREE.Color(0xb8d2e2);
scene.fog = new THREE.Fog(0xb8d2e2, 180, 650);

const camera = new THREE.PerspectiveCamera(
  55,
  window.innerWidth / window.innerHeight,
  0.1,
  1200
);

camera.position.set(10, 5, 28);

/* =========================================
   REAL OUTDOOR SKY
========================================= */

const sky = new Sky();
sky.scale.setScalar(450000);

const skyUniforms = sky.material.uniforms;

skyUniforms["turbidity"].value = 7;
skyUniforms["rayleigh"].value = 2.2;
skyUniforms["mieCoefficient"].value = 0.004;
skyUniforms["mieDirectionalG"].value = 0.82;

const sunPosition = new THREE.Vector3();

const phi = THREE.MathUtils.degToRad(88);
const theta = THREE.MathUtils.degToRad(180);

sunPosition.setFromSphericalCoords(1, phi, theta);
skyUniforms["sunPosition"].value.copy(sunPosition);

scene.add(sky);

/* =========================================
   NATURAL LIGHTING
========================================= */

const hemisphereLight = new THREE.HemisphereLight(
  0xd9edff,
  0x65734f,
  1.8
);

scene.add(hemisphereLight);

const sunlight = new THREE.DirectionalLight(0xffedcf, 3.2);

sunlight.position.set(-90, 130, 70);
sunlight.castShadow = true;

sunlight.shadow.mapSize.set(2048, 2048);
sunlight.shadow.camera.left = -110;
sunlight.shadow.camera.right = 110;
sunlight.shadow.camera.top = 110;
sunlight.shadow.camera.bottom = -110;
sunlight.shadow.camera.near = 1;
sunlight.shadow.camera.far = 300;
sunlight.shadow.bias = -0.00015;

scene.add(sunlight);
scene.add(sunlight.target);

/* =========================================
   OUTDOOR ENVIRONMENT REFLECTIONS
========================================= */

const pmrem = new THREE.PMREMGenerator(renderer);
const environmentTexture = pmrem.fromScene(scene, 0.04).texture;

scene.environment = environmentTexture;
pmrem.dispose();

/* =========================================
   MATERIAL HELPERS
========================================= */

function makeMaterial(color, roughness = 0.8, metalness = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness
  });
}

const grassMaterial = makeMaterial(0x64804e, 1);
const roadMaterial = makeMaterial(0x303538, 0.95);
const pavementMaterial = makeMaterial(0xb8b8ad, 0.9);
const concreteMaterial = makeMaterial(0xd4d4cc, 0.85);
const darkMaterial = makeMaterial(0x30383c, 0.7);

const glassMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x9bbfca,
  roughness: 0.16,
  metalness: 0.15,
  transparent: true,
  opacity: 0.76,
  transmission: 0.08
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
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  parent.add(mesh);
  return mesh;
}

/* =========================================
   PROFESSIONAL 3D MODEL LOADER
========================================= */

const gltfLoader = new GLTFLoader();

function loadModel(url, position, scale = 1, parent = scene) {
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => {
        const model = gltf.scene;

        model.position.set(
          position.x,
          position.y,
          position.z
        );

        model.scale.setScalar(scale);

        model.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        parent.add(model);
        resolve(model);
      },
      undefined,
      reject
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
  color: 0xe9e0c8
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
  ).castShadow = false;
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
    new THREE.CylinderGeometry(0.16, 0.28, 3.4, 10),
    trunkMaterial
  );

  trunk.position.y = 1.7;
  trunk.castShadow = true;
  tree.add(trunk);

  const crownMaterial =
    leafMaterials[Math.floor(Math.random() * leafMaterials.length)];

  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 14, 12),
    crownMaterial
  );

  crown.position.y = 3.7;
  crown.scale.set(1.1, 1.25, 1.05);
  crown.castShadow = true;
  crown.receiveShadow = true;

  tree.add(crown);
  scene.add(tree);

  return tree;
}

/* Trees along the approach road */

for (let z = 65; z > -350; z -= 17) {
  for (const side of [-1, 1]) {
    createTree(
      side * (15 + Math.random() * 5),
      z + Math.random() * 5,
      0.85 + Math.random() * 0.55
    );
  }
}

/* Additional landscape trees */

for (let i = 0; i < 55; i++) {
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

  /* Horizontal architectural details */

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

/* Main buildings are positioned away from the road */

createBuilding({
  name: "TECHNORA HEADQUARTERS",
  x: 27,
  z: -95,
  width: 25,
  height: 15,
  depth: 16,
  color: 0xd8d9d4,
  description: "Welcome to TECHNORA 4.0 — National Technology Fest 2027."
});

createBuilding({
  name: "INNOVATION CENTRE",
  x: -29,
  z: -95,
  width: 22,
  height: 11,
  depth: 16,
  color: 0xcbd2d0,
  description: "Discover technology, creativity and innovation."
});

createBuilding({
  name: "EVENT ARENA",
  x: 34,
  z: -155,
  width: 27,
  height: 13,
  depth: 20,
  color: 0xd5d3ca,
  description: "Enter the arena and experience the TECHNORA events."
});

createBuilding({
  name: "EXHIBITION PAVILION",
  x: -35,
  z: -155,
  width: 25,
  height: 10,
  depth: 20,
  color: 0xd8d9d4,
  description: "Explore ideas, projects and exhibitions."
});

/* =========================================
   CAR
========================================= */

const car = new THREE.Group();

const carBodyMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x173e68,
  metalness: 0.75,
  roughness: 0.23,
  clearcoat: 1,
  clearcoatRoughness: 0.14
});

const carGlassMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x17252d,
  metalness: 0.45,
  roughness: 0.12
});

const wheelMaterial = makeMaterial(0x101214, 0.9);
const rimMaterial = makeMaterial(0xb7c0c4, 0.3, 0.8);

/* Main body */

createBox(
  2.1, 0.65, 4.6,
  0, 0.85, 0,
  carBodyMaterial,
  car
);

/* Bonnet */

createBox(
  1.95, 0.25, 1.2,
  0, 1.25, -1.55,
  carBodyMaterial,
  car
);

/* Cabin */

createBox(
  1.65, 0.85, 2.05,
  0, 1.55, 0.25,
  carGlassMaterial,
  car
);

/* Roof */

createBox(
  1.7, 0.12, 1.75,
  0, 2, 0.25,
  carBodyMaterial,
  car
);

/* Wheels */

const wheels = [];

for (const x of [-1.05, 1.05]) {
  for (const z of [-1.45, 1.45]) {
    const wheel = new THREE.Group();

    wheel.position.set(x, 0.48, z);

    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.24, 28),
      wheelMaterial
    );

    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;

    wheel.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 0.255, 24),
      rimMaterial
    );

    rim.rotation.z = Math.PI / 2;
    wheel.add(rim);

    car.add(wheel);
    wheels.push(wheel);
  }
}

/* Front headlights */

const headlightMaterial = new THREE.MeshBasicMaterial({
  color: 0xffffff
});

for (const x of [-0.72, 0.72]) {
  createBox(
    0.35, 0.16, 0.08,
    x, 1.02, -2.32,
    headlightMaterial,
    car
  );
}

/* Rear lights */

const rearLightMaterial = new THREE.MeshBasicMaterial({
  color: 0xc21d1d
});

for (const x of [-0.7, 0.7]) {
  createBox(
    0.35, 0.16, 0.08,
    x, 1, 2.32,
    rearLightMaterial,
    car
  );
}

/* Car starts outside the campus */

car.position.set(0, 0, 22);
car.rotation.y = 0;

scene.add(car);

/* =========================================
   CAR HEADLIGHTS
========================================= */

const leftHeadlight = new THREE.SpotLight(
  0xffffff,
  0,
  55,
  Math.PI / 7,
  0.5
);

const rightHeadlight = leftHeadlight.clone();

leftHeadlight.position.set(-0.7, 1, -2.4);
rightHeadlight.position.set(0.7, 1, -2.4);

leftHeadlight.target.position.set(-0.7, 0, -20);
rightHeadlight.target.position.set(0.7, 0, -20);

car.add(leftHeadlight, rightHeadlight);
car.add(leftHeadlight.target, rightHeadlight.target);

/* =========================================
   CAMERA AND JOURNEY
========================================= */

const clock = new THREE.Clock();

let journeyStarted = false;
let journeyComplete = false;
let soundEnabled = false;

const initialCameraPosition = new THREE.Vector3(10, 4, 30);
const drivingCameraPosition = new THREE.Vector3(0, 4.5, 12);

camera.position.copy(initialCameraPosition);
camera.lookAt(car.position);

/* =========================================
   INFORMATION CONTENT
========================================= */

const sections = {
  events: {
    category: "DISCOVER THE EVENTS",
    title: "TECHNORA EVENTS",
    description: "Twelve exciting experiences. One unforgettable technology fest.",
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

function showPanel(data) {
  document.getElementById("panelCategory").textContent = data.category;
  document.getElementById("panelTitle").textContent = data.title;
  document.getElementById("panelDescription").textContent = data.description;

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
   NAVIGATION
========================================= */

document.querySelectorAll(".world-navigation button").forEach((button) => {
  button.addEventListener("click", () => {
    const section = button.dataset.section;

    if (sections[section]) {
      showPanel(sections[section]);
    }
  });
});

/* =========================================
   BUILDING INTERACTION
========================================= */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function selectBuilding(event) {
  if (!journeyComplete) return;

  if (event.target.closest(".world-ui")) return;

  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(clickableObjects, true);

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

renderer.domElement.addEventListener("pointerdown", selectBuilding);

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
   START CINEMATIC JOURNEY
========================================= */

startJourney.addEventListener("click", () => {
  if (journeyStarted) return;

  journeyStarted = true;

  if (soundEnabled) {
    ambientAudio.play().catch(() => {});
    engineAudio.play().catch(() => {});
  }

  startJourney.textContent = "STARTING YOUR JOURNEY...";

  leftHeadlight.intensity = 3;
  rightHeadlight.intensity = 3;

  const beginning = performance.now();
  const duration = 6500;

  function driveAnimation(now) {
    const progress = Math.min((now - beginning) / duration, 1);

    const smooth = progress * progress * (3 - 2 * progress);

    car.position.z = 22 - smooth * 64;

    wheels.forEach((wheel) => {
      wheel.rotation.x -= 0.12;
    });

    camera.position.lerpVectors(
      initialCameraPosition,
      drivingCameraPosition,
      smooth
    );

    camera.lookAt(
      car.position.x,
      car.position.y + 1,
      car.position.z - 7
    );

    if (progress < 1) {
      requestAnimationFrame(driveAnimation);
    } else {
      finishJourney();
    }
  }

  requestAnimationFrame(driveAnimation);
});

function finishJourney() {
  journeyComplete = true;

  introScreen.classList.add("hidden");
  worldUI.classList.remove("hidden");

  camera.position.set(0, 13, -35);
  camera.lookAt(0, 5, -105);

  /* Keep the car at the end of the journey.
     No sudden teleporting. */

  car.position.set(0, 0, -42);

  leftHeadlight.intensity = 0;
  rightHeadlight.intensity = 0;

  document.getElementById("interactionHint").style.display = "block";

  const mobileControls = document.getElementById("mobileControls");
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

  ["pointerup", "pointerleave", "pointercancel"].forEach((type) => {
    button.addEventListener(type, () => {
      movement[direction] = false;
    });
  });
}

connectControl("moveForward", "forward");
connectControl("moveBackward", "backward");
connectControl("moveLeft", "left");
connectControl("moveRight", "right");

window.addEventListener("keydown", (event) => {
  if (event.key === "w" || event.key === "ArrowUp") movement.forward = true;
  if (event.key === "s" || event.key === "ArrowDown") movement.backward = true;
  if (event.key === "a" || event.key === "ArrowLeft") movement.left = true;
  if (event.key === "d" || event.key === "ArrowRight") movement.right = true;
});

window.addEventListener("keyup", (event) => {
  if (event.key === "w" || event.key === "ArrowUp") movement.forward = false;
  if (event.key === "s" || event.key === "ArrowDown") movement.backward = false;
  if (event.key === "a" || event.key === "ArrowLeft") movement.left = false;
  if (event.key === "d" || event.key === "ArrowRight") movement.right = false;
});

/* =========================================
   MAIN ANIMATION LOOP
========================================= */

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  /* Car movement */

  if (journeyComplete) {
    let moving = false;

    if (movement.forward) {
      car.translateZ(-delta * 9);
      moving = true;
    }

    if (movement.backward) {
      car.translateZ(delta * 5);
      moving = true;
    }

    if (movement.left) {
      car.rotation.y += delta * 0.8;
      moving = true;
    }

    if (movement.right) {
      car.rotation.y -= delta * 0.8;
      moving = true;
    }

    if (moving) {
      wheels.forEach((wheel) => {
        wheel.rotation.x -= delta * 5;
      });
    }
  }

  renderer.render(scene, camera);
}

animate();

/* =========================================
   RESIZE
========================================= */

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
});

/* =========================================
   INITIAL LOADING
========================================= */

loadingProgress.style.width = "100%";
loadingText.textContent = "WORLD READY";

setTimeout(() => {
  loadingScreen.classList.add("finished");
}, 900);

console.log("TECHNORA 4.0 — Outdoor World Engine Initialized");
