import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/* =========================================
   TECHNORA 4.0
   3D WORLD ENGINE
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
   SCENE SETUP
========================================= */

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x9fc4dc);
scene.fog = new THREE.FogExp2(0xb5cbd4, 0.0018);

const camera = new THREE.PerspectiveCamera(
  55,
  window.innerWidth / window.innerHeight,
  0.1,
  1500
);

camera.position.set(12, 5, 15);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

/* =========================================
   ENVIRONMENT AND LIGHTING
========================================= */

const pmrem = new THREE.PMREMGenerator(renderer);
const environment = new RoomEnvironment();
scene.environment = pmrem.fromScene(environment).texture;

environment.dispose();
pmrem.dispose();

const hemisphereLight = new THREE.HemisphereLight(
  0xd8edff,
  0x62744e,
  2.1
);

scene.add(hemisphereLight);

const sunlight = new THREE.DirectionalLight(0xffedcf, 3.2);

sunlight.position.set(-80, 110, 65);
sunlight.castShadow = true;

sunlight.shadow.mapSize.set(2048, 2048);
sunlight.shadow.camera.left = -100;
sunlight.shadow.camera.right = 100;
sunlight.shadow.camera.top = 100;
sunlight.shadow.camera.bottom = -100;
sunlight.shadow.bias = -0.00015;

scene.add(sunlight);

/* =========================================
   MATERIALS
========================================= */

function material(color, roughness = 0.8, metalness = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness
  });
}

const grassMaterial = material(0x547b49);
const roadMaterial = material(0x30383b, 0.95);
const concreteMaterial = material(0xc6c5bc);
const glassMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x91bdca,
  roughness: 0.18,
  metalness: 0.25,
  transparent: true,
  opacity: 0.8
});

const whiteMaterial = material(0xe5e5dc);
const darkMaterial = material(0x343b40);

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
  mat,
  parent = scene
) {
  const geometry = new THREE.BoxGeometry(width, height, depth);

  const mesh = new THREE.Mesh(geometry, mat);

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  parent.add(mesh);

  return mesh;
}

function createCylinder(
  radiusTop,
  radiusBottom,
  height,
  x,
  y,
  z,
  mat,
  parent = scene
) {
  const geometry = new THREE.CylinderGeometry(
    radiusTop,
    radiusBottom,
    height,
    12
  );

  const mesh = new THREE.Mesh(geometry, mat);

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  parent.add(mesh);

  return mesh;
}

/* =========================================
   LANDSCAPE
========================================= */

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(1200, 1200),
  grassMaterial
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.12;
ground.receiveShadow = true;

scene.add(ground);

/* Main road */

const road = createBox(
  15,
  0.12,
  400,
  0,
  0,
  -120,
  roadMaterial
);

/* Road markings */

const lineMaterial = new THREE.MeshBasicMaterial({
  color: 0xf2e5bf
});

for (let z = 65; z > -320; z -= 12) {
  const line = createBox(
    0.16,
    0.025,
    5,
    0,
    0.075,
    z,
    lineMaterial
  );

  line.castShadow = false;
}

/* Road edges */

for (const x of [-7.8, 7.8]) {
  createBox(
    0.25,
    0.2,
    400,
    x,
    0.04,
    -120,
    concreteMaterial
  );
}

/* =========================================
   TREES
========================================= */

const trunkMaterial = material(0x65452e);
const leafMaterials = [
  material(0x315d37),
  material(0x456e3c),
  material(0x527d43)
];

function createTree(x, z, scale = 1) {
  const tree = new THREE.Group();

  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);

  const trunk = createCylinder(
    0.22,
    0.32,
    3,
    0,
    1.5,
    0,
    trunkMaterial,
    tree
  );

  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 12, 10),
    leafMaterials[Math.floor(Math.random() * leafMaterials.length)]
  );

  crown.position.y = 3.4;
  crown.scale.set(1.2, 1.15, 1.2);
  crown.castShadow = true;

  tree.add(crown);
  scene.add(tree);

  return tree;
}

for (let i = 0; i < 100; i++) {
  const side = Math.random() > 0.5 ? 1 : -1;

  const x = side * (15 + Math.random() * 55);
  const z = 65 - Math.random() * 360;

  createTree(x, z, 0.8 + Math.random() * 1.3);
}

/* =========================================
   CLOUDS
========================================= */

const cloudMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 1
});

function createCloud(x, y, z, scale) {
  const cloud = new THREE.Group();

  for (let i = 0; i < 5; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(1, 12, 10),
      cloudMaterial
    );

    puff.position.set(
      (i - 2) * 1.5,
      Math.random() * 0.6,
      Math.random() * 0.8
    );

    puff.scale.set(
      1.5,
      0.75 + Math.random() * 0.3,
      1
    );

    cloud.add(puff);
  }

  cloud.position.set(x, y, z);
  cloud.scale.setScalar(scale);

  scene.add(cloud);

  return cloud;
}

const clouds = [];

for (let i = 0; i < 16; i++) {
  clouds.push(
    createCloud(
      (Math.random() - 0.5) * 400,
      55 + Math.random() * 35,
      -Math.random() * 400,
      3 + Math.random() * 5
    )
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

  const walls = material(color);
  const roofMaterial = material(0x555c5e);

  createBox(
    width,
    height,
    depth,
    0,
    height / 2,
    0,
    walls,
    building
  );

  createBox(
    width + 0.6,
    0.35,
    depth + 0.6,
    0,
    height + 0.17,
    0,
    roofMaterial,
    building
  );

  /* Glass front */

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

  /* Horizontal facade details */

  for (let y = 1.5; y < height - 0.5; y += 2.5) {
    createBox(
      width * 0.95,
      0.08,
      0.2,
      0,
      y,
      depth / 2 + 0.16,
      concreteMaterial,
      building
    );
  }

  /* Entrance */

  createBox(
    2.2,
    3.2,
    0.3,
    0,
    1.6,
    depth / 2 + 0.25,
    darkMaterial,
    building
  );

  scene.add(building);

  building.userData = {
    name,
    description,
    width,
    height,
    depth
  };

  clickableObjects.push(building);
  buildings.push(building);

  return building;
}

/* Main TECHNORA building */

const mainBuilding = createBuilding({
  name: "TECHNORA HEADQUARTERS",
  x: 0,
  z: -55,
  width: 30,
  height: 15,
  depth: 13,
  color: 0xd7d9d5,
  description: "Welcome to TECHNORA 4.0 — National Technology Fest 2027."
});

/* Additional campus structures */

createBuilding({
  name: "INNOVATION CENTRE",
  x: -35,
  z: -80,
  width: 20,
  height: 11,
  depth: 14,
  color: 0xc9d0ce,
  description: "Discover technology, creativity and innovation."
});

createBuilding({
  name: "EVENT ARENA",
  x: 36,
  z: -90,
  width: 24,
  height: 12,
  depth: 17,
  color: 0xd2d1c8,
  description: "Enter the arena and experience the TECHNORA events."
});

createBuilding({
  name: "EXHIBITION PAVILION",
  x: -38,
  z: -135,
  width: 24,
  height: 9,
  depth: 18,
  color: 0xd8d9d4,
  description: "Explore ideas, projects and exhibitions."
});

/* =========================================
   CAR
========================================= */

const car = new THREE.Group();

const carBodyMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x173e68,
  metalness: 0.72,
  roughness: 0.24,
  clearcoat: 1,
  clearcoatRoughness: 0.15
});

const carGlass = new THREE.MeshPhysicalMaterial({
  color: 0x15252d,
  metalness: 0.5,
  roughness: 0.12
});

const wheelMaterial = material(0x111315, 0.9);
const rimMaterial = material(0xb8c0c4, 0.3, 0.8);

const body = createBox(
  2.1,
  0.65,
  4.6,
  0,
  0.85,
  0,
  carBodyMaterial,
  car
);

const bonnet = createBox(
  1.95,
  0.25,
  1.2,
  0,
  1.25,
  -1.55,
  carBodyMaterial,
  car
);

const cabin = createBox(
  1.65,
  0.85,
  2.05,
  0,
  1.55,
  0.25,
  carGlass,
  car
);

const roof = createBox(
  1.7,
  0.12,
  1.75,
  0,
  2,
  0.25,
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
      new THREE.CylinderGeometry(0.46, 0.46, 0.24, 24),
      wheelMaterial
    );

    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;

    wheel.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 0.255, 20),
      rimMaterial
    );

    rim.rotation.z = Math.PI / 2;

    wheel.add(rim);
    car.add(wheel);
    wheels.push(wheel);
  }
}

/* Headlights */

const headlightMaterial = new THREE.MeshBasicMaterial({
  color: 0xffffff
});

for (const x of [-0.72, 0.72]) {
  const light = createBox(
    0.35,
    0.16,
    0.08,
    x,
    1.02,
    -2.32,
    headlightMaterial,
    car
  );

  light.castShadow = false;
}

/* Rear lights */

const rearLightMaterial = new THREE.MeshBasicMaterial({
  color: 0xb51616
});

for (const x of [-0.7, 0.7]) {
  createBox(
    0.35,
    0.16,
    0.08,
    x,
    1,
    2.32,
    rearLightMaterial,
    car
  );
}

/* Car position — safely on the road */

car.position.set(0, 0, 20);
car.rotation.y = Math.PI;

scene.add(car);

/* =========================================
   CAR LIGHTS
========================================= */

const leftHeadlight = new THREE.SpotLight(
  0xffffff,
  0,
  45,
  Math.PI / 7,
  0.5
);

const rightHeadlight = leftHeadlight.clone();

leftHeadlight.position.set(-0.7, 1, -2.4);
rightHeadlight.position.set(0.7, 1, -2.4);

leftHeadlight.target.position.set(-0.7, 0, -18);
rightHeadlight.target.position.set(0.7, 0, -18);

car.add(leftHeadlight, rightHeadlight);
car.add(leftHeadlight.target, rightHeadlight.target);

/* =========================================
   CAMERA AND CINEMATIC JOURNEY
========================================= */

const clock = new THREE.Clock();

let journeyStarted = false;
let journeyComplete = false;
let soundEnabled = false;

let journeyProgress = 0;

const initialCameraPosition = new THREE.Vector3(10, 4, 28);
const drivingCameraPosition = new THREE.Vector3(0, 4.2, 12);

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

/* Navigation buttons */

document.querySelectorAll(".world-navigation button").forEach((button) => {
  button.addEventListener("click", () => {
    const section = button.dataset.section;

    if (sections[section]) {
      showPanel(sections[section]);
    }
  });
});

/* Building selection */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function selectBuilding(event) {
  if (!journeyComplete) return;

  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(clickableObjects, true);

  if (hits.length > 0) {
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
   START JOURNEY
========================================= */

startJourney.addEventListener("click", async () => {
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

    car.position.z = 20 - smooth * 55;
    car.rotation.y = Math.PI;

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

    journeyProgress = progress;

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

  document.getElementById("worldTitle").textContent = "TECHNORA CITY";
  document.getElementById("worldEyebrow").textContent = "WELCOME TO";
  document.getElementById("locationName").textContent = "TECHNORA WORLD";

  camera.position.set(0, 13, 28);
  camera.lookAt(0, 5, -65);

  car.position.set(0, 0, -10);
  leftHeadlight.intensity = 0;
  rightHeadlight.intensity = 0;

  document.getElementById("interactionHint").style.display = "block";
}

/* =========================================
   MOBILE CONTROLS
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

/* =========================================
   ANIMATION LOOP
========================================= */

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  /* Cloud movement */

  clouds.forEach((cloud) => {
    cloud.position.x += delta * 0.7;

    if (cloud.position.x > 230) {
      cloud.position.x = -230;
    }
  });

  /* Wheel rotation while moving */

  if (journeyComplete) {
    let moving = false;

    if (movement.forward) {
      car.translateZ(-delta * 8);
      moving = true;
    }

    if (movement.backward) {
      car.translateZ(delta * 5);
      moving = true;
    }

    if (movement.left) {
      car.rotation.y += delta * 0.9;
      moving = true;
    }

    if (movement.right) {
      car.rotation.y -= delta * 0.9;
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
});

/* =========================================
   INITIAL LOADING
========================================= */

loadingProgress.style.width = "100%";
loadingText.textContent = "WORLD READY";

setTimeout(() => {
  loadingScreen.classList.add("finished");
}, 900);

console.log("TECHNORA 4.0 — World Engine Initialized");
