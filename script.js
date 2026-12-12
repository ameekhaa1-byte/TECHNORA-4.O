import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EXRLoader } from "three/addons/loaders/EXRLoader.js";

const $ = (id) => document.getElementById(id);
const canvas = $("worldCanvas");
const loadingScreen = $("loadingScreen");
const loadingProgress = $("loadingProgress");
const loadingText = $("loadingText");
const introScreen = $("introScreen");
const startButton = $("startJourney");
const worldUI = $("worldUI");
const infoPanel = $("infoPanel");
const panelExtra = $("panelExtra");
const isMobile = matchMedia("(max-width: 800px)").matches;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

let renderer, scene, camera, clock, car, carReady = false;
let journeyStarted = false, journeyComplete = false, soundEnabled = false;
let ambientAudio = $("ambientAudio"), engineAudio = $("engineAudio");
let currentSpeed = 0;
const move = {forward:false, backward:false, left:false, right:false};
const clickableObjects = [];
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const textureLoader = new THREE.TextureLoader();
const exrLoader = new EXRLoader();
const gltfLoader = new GLTFLoader();

function setProgress(value, message) {
  loadingProgress.style.width = `${value}%`;
  loadingText.textContent = message;
}
function mat(color, roughness=0.85, metalness=0) {
  return new THREE.MeshStandardMaterial({color, roughness, metalness});
}
function box(parent, w,h,d, material, x,y,z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
  mesh.position.set(x,y,z);
  mesh.castShadow = !isMobile;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function loadTexture(path, color=false) {
  return new Promise(resolve => textureLoader.load(path, t => {
    if(color) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = isMobile ? 2 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    resolve(t);
  }, undefined, () => resolve(null)));
}
function loadEXR(path) {
  return new Promise(resolve => exrLoader.load(path, t => resolve(t), undefined, () => resolve(null)));
}

async function init() {
  try {
    renderer = new THREE.WebGLRenderer({
      canvas, antialias: !isMobile, alpha:false,
      powerPreference:"high-performance"
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.25 : 1.7));
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = !isMobile;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xb8a89a);
    scene.fog = new THREE.FogExp2(0xc0aa98, 0.0019);

    camera = new THREE.PerspectiveCamera(55, innerWidth/innerHeight, .1, 1200);
    camera.position.set(8,9,55);
    camera.lookAt(0,5,0);

    const sky = new Sky();
    sky.scale.setScalar(450000);
    sky.material.uniforms.turbidity.value = 8;
    sky.material.uniforms.rayleigh.value = 2.1;
    sky.material.uniforms.mieCoefficient.value = .006;
    sky.material.uniforms.mieDirectionalG.value = .78;
    const sun = new THREE.Vector3();
    sun.setFromSphericalCoords(1, THREE.MathUtils.degToRad(88), THREE.MathUtils.degToRad(215));
    sky.material.uniforms.sunPosition.value.copy(sun);
    scene.add(sky);

    const hemi = new THREE.HemisphereLight(0xe6e9f0, 0x59634d, 1.35);
    scene.add(hemi);
    const sunlight = new THREE.DirectionalLight(0xffd5a0, 3.0);
    sunlight.position.set(-100,130,70);
    sunlight.castShadow = !isMobile;
    sunlight.shadow.mapSize.set(isMobile?512:1024,isMobile?512:1024);
    sunlight.shadow.camera.left=-100; sunlight.shadow.camera.right=100;
    sunlight.shadow.camera.top=100; sunlight.shadow.camera.bottom=-100;
    sunlight.shadow.bias=-0.00025;
    scene.add(sunlight);
    scene.add(sunlight.target);

    // HDR reflection is desktop-only to protect mobile memory and loading time.
    if (!isMobile) {
      const hdr = await loadEXR("./assets/environment/grasslands_sunset_2k.exr");
      if (hdr) {
        hdr.mapping = THREE.EquirectangularReflectionMapping;
        const pmrem = new THREE.PMREMGenerator(renderer);
        const env = pmrem.fromEquirectangular(hdr);
        scene.environment = env.texture;
        hdr.dispose(); pmrem.dispose(); env.dispose();
      }
    }

    await buildWorld();
    buildCar();
    setProgress(100, "WORLD READY");
    setTimeout(() => loadingScreen.classList.add("finished"), 500);
    clock = new THREE.Clock();
    animate();
  } catch (error) {
    console.error(error);
    setProgress(100, "A GRAPHICS ERROR OCCURRED — PLEASE RELOAD");
    setTimeout(() => loadingScreen.classList.add("finished"), 1400);
    startButton.disabled = false;
    startButton.querySelector(".enter-button-text").textContent = "ENTER EXPERIENCE";
  }
}

async function applyDesktopMaps(material, normalPath, roughPath, repeatX=1, repeatY=1) {
  // Full-resolution EXR detail maps are intentionally desktop-only.
  // Phones use diffuse maps and material roughness values to conserve GPU memory.
  if (isMobile) return;
  const [normalMap, roughMap] = await Promise.all([
    loadEXR(normalPath),
    loadEXR(roughPath)
  ]);
  for (const tex of [normalMap, roughMap]) {
    if (tex) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
    }
  }
  if (normalMap) material.normalMap = normalMap;
  if (roughMap) material.roughnessMap = roughMap;
  material.needsUpdate = true;
}

async function buildWorld() {
  setProgress(18, "SHAPING THE LANDSCAPE");
  const grassDiff = await loadTexture("./assets/textures/sparse_grass_diff_2k.jpg", true);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(1000,1000), mat(0x71815d));
  grass.rotation.x = -Math.PI/2;
  grass.position.y = -0.08;
  if (grassDiff) { grass.material.map=grassDiff; grassDiff.repeat.set(65,65); grass.material.needsUpdate=true; }
  await applyDesktopMaps(grass.material,
    "./assets/textures/sparse_grass_nor_gl_2k.exr",
    "./assets/textures/sparse_grass_rough_2k.exr", 65, 65);
  grass.receiveShadow=true; scene.add(grass);

  setProgress(32, "BUILDING THE ROADS");
  const asphaltDiff = await loadTexture("./assets/textures/asphalt_01_diff_2k.jpg", true);
  const roadMat = mat(0x55514b,.94);
  if(asphaltDiff){roadMat.map=asphaltDiff;asphaltDiff.repeat.set(3,45);}
  await applyDesktopMaps(roadMat,
    "./assets/textures/asphalt_01_nor_gl_2k.exr",
    "./assets/textures/asphalt_01_rough_2k.exr", 3, 45);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(15,520),roadMat);
  road.rotation.x=-Math.PI/2; road.position.set(0,.015,-190); road.receiveShadow=true; scene.add(road);
  const concreteDiff = await loadTexture("./assets/textures/concrete_floor_01_diff_2k.jpg", true);
  const concreteMat = mat(0xaaa49a,.9);
  if(concreteDiff){concreteMat.map=concreteDiff;concreteDiff.repeat.set(8,8);}
  await applyDesktopMaps(concreteMat,
    "./assets/textures/concrete_floor_01_nor_gl_2k.exr",
    "./assets/textures/concrete_floor_01_rough_2k.jpg", 8, 8);
  const pavement = new THREE.Mesh(new THREE.PlaneGeometry(38,34),concreteMat);
  pavement.rotation.x=-Math.PI/2;pavement.position.set(0,.025,-65);scene.add(pavement);
  const lineMat = new THREE.MeshStandardMaterial({color:0xe4d6b8,roughness:.8});
  for(let z=-430;z<70;z+=18){
    const dash=new THREE.Mesh(new THREE.PlaneGeometry(.16,7),lineMat);
    dash.rotation.x=-Math.PI/2;dash.position.set(0,.035,z);scene.add(dash);
  }
  const curbMat=mat(0xb7ad9d);
  for(const x of [-7.8,7.8]){
    const curb=new THREE.Mesh(new THREE.BoxGeometry(.45,.25,520),curbMat);
    curb.position.set(x,.1,-190);scene.add(curb);
  }

  setProgress(50, "GROWING THE CAMPUS");
  createTree(-13,-35,1.4);createTree(14,-45,1.2);createTree(-15,-100,1.5);createTree(15,-115,1.5);
  for(let i=0;i<(isMobile?12:24);i++){
    const z= -25 - i*17;
    createTree((i%2?1:-1)*(12+Math.random()*9),z,.8+Math.random()*.7);
  }
  createBuilding("TECHNORA HEADQUARTERS",27,-95,25,15,16,0xc4b9a7);
  createBuilding("INNOVATION CENTRE",-29,-95,22,11,16,0x9faeae);
  createBuilding("EVENT ARENA",34,-155,27,13,20,0xb9b2a7);
  createBuilding("EXHIBITION PAVILION",-35,-155,25,10,20,0xc9c0b0);
  createBuilding("TECHNORA HUB",0,-225,34,17,22,0x9ba7a5);
  setProgress(72, "FINISHING THE CITY");
}

function createTree(x,z,s=1){
  const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.22,.32,3.4,7),mat(0x66503b));trunk.position.y=1.7;g.add(trunk);
  const leavesMat=mat(0x526b4c,.95);
  for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.65-i*.2,1),leavesMat);crown.position.set((Math.random()-.5)*.5,3.3+i*.75,(Math.random()-.5)*.4);crown.scale.set(1,.9,1);g.add(crown);}
  scene.add(g);
}
function createBuilding(name,x,z,w,h,d,color){
  const group=new THREE.Group();group.position.set(x,0,z);
  const bodyMat=new THREE.MeshStandardMaterial({color,roughness:.48,metalness:.12});
  const body=box(group,w,h,d,bodyMat,0,h/2,0);
  const roof=box(group,w+1,.55,d+1,mat(0x514d46,.7),0,h+.27,0);
  const glassMat=new THREE.MeshStandardMaterial({color:0x49636b,metalness:.55,roughness:.22,emissive:0x101c20});
  for(let y=2.1;y<h-1;y+=2.5){
    const win=box(group,w*.78,.95,.08,glassMat,0,y,d/2+.05);
    win.userData.buildingName=name;
  }
  const sign=box(group,Math.min(w*.75,18),.8,.12,mat(0xd8c39e,.5,.2),0,h-1.5,d/2+.12);
  sign.userData.buildingName=name;
  scene.add(group);
  body.userData.buildingName=name;
  clickableObjects.push(body,sign);
}

function buildCar(){
  car=new THREE.Group();car.position.set(0,0,32);car.rotation.y=Math.PI;scene.add(car);
  const path="./assets/models/jdm-tuner-sports-car.glb";
  gltfLoader.load(path,(gltf)=>{
    const model=gltf.scene;
    const bounds=new THREE.Box3().setFromObject(model);
    const size=bounds.getSize(new THREE.Vector3());
    if(size.z>0) model.scale.setScalar(5.6/size.z);
    const scaled=new THREE.Box3().setFromObject(model);
    const center=scaled.getCenter(new THREE.Vector3());
    model.position.x-=center.x;model.position.y-=scaled.min.y;model.position.z-=center.z;
    model.traverse(o=>{if(o.isMesh){o.castShadow=!isMobile;o.receiveShadow=true;if(o.material){o.material.envMapIntensity=isMobile?.65:1.2;}}});
    car.add(model);carReady=true;
    startButton.disabled=false;
    startButton.querySelector(".enter-button-text").textContent="ENTER THE EXPERIENCE";
    $("introMessage").textContent="YOUR JOURNEY INTO TECHNORA BEGINS HERE.";
  },xhr=>{
    if(xhr.total) setProgress(80+Math.round(xhr.loaded/xhr.total*15),"LOADING VEHICLE");
  },err=>{
    console.error("Car model could not be loaded:",err);
    startButton.disabled=false;
    startButton.querySelector(".enter-button-text").textContent="ENTER CAMPUS";
    $("introMessage").textContent="CAMPUS EXPERIENCE READY · VEHICLE MODEL UNAVAILABLE";
  });
}

function openPanel(section, buildingName){
  infoPanel.classList.remove("hidden");
  panelExtra.innerHTML="";
  const details=$("panelDetails");
  const title=$("panelTitle"), desc=$("panelDescription"), cat=$("panelCategory");
  const events=["VR Horror Room","24-Hour Hackathon","Game Center","Paper Presentation","Exhibition","Escape Room","Treasure Hunt","Reel Making","Quiz","FIFA","E-Football","PUBG"];
  if(buildingName){
    cat.textContent="CAMPUS LOCATION";title.textContent=buildingName;
    desc.textContent=`Explore ${buildingName}, part of the TECHNORA 4.0 campus experience.`;
    details.textContent="Select another campus building or use the navigation to discover the fest.";
  }else if(section==="events"){
    cat.textContent="WHAT'S HAPPENING";title.textContent="THE EVENTS";
    desc.textContent="Discover the competitions, experiences and creative showcases at TECHNORA 4.0.";
    details.textContent="Explore the event lineup:";
    const list=document.createElement("div");list.className="event-list";
    events.forEach(e=>{const chip=document.createElement("div");chip.className="event-chip";chip.textContent=e;list.appendChild(chip);});
    panelExtra.appendChild(list);
  }else if(section==="about"){
    cat.textContent="THE STORY";title.textContent="ABOUT TECHNORA";
    desc.textContent="TECHNORA 4.0 is a National Technology Fest hosted by SAFI Institute of Advanced Study (Autonomous), Vazhayoor, Malappuram, Kerala.";
    details.textContent="Organised by the Departments of Computer Science and Artificial Intelligence, and Computer Applications. 13 January 2027.";
  }else if(section==="schedule"){
    cat.textContent="PLAN YOUR DAY";title.textContent="SCHEDULE";
    desc.textContent="The event-wise timings and detailed programme will be announced soon.";
    details.textContent="Fest date: 13 January 2027 · Venue: SAFI Institute of Advanced Study.";
  }else if(section==="registration"){
    cat.textContent="JOIN THE EXPERIENCE";title.textContent="REGISTRATION";
    desc.textContent="Enter your details to prepare a registration. Online submission will be enabled after the registration database is connected.";
    details.textContent="";
    const form=document.createElement("form");form.className="register-form";
    form.innerHTML=`
      <label>FULL NAME<input name="name" required maxlength="80" autocomplete="name" placeholder="Your full name"></label>
      <label>EMAIL ADDRESS<input name="email" type="email" required autocomplete="email" placeholder="you@example.com"></label>
      <label>COLLEGE / INSTITUTION<input name="college" required maxlength="120" placeholder="Your institution"></label>
      <label>PHONE NUMBER<input name="phone" type="tel" required pattern="[0-9+() -]{7,18}" placeholder="Contact number"></label>
      <label>SELECT EVENT<select name="event" required><option value="">Choose an event</option>${events.map(e=>`<option>${e}</option>`).join("")}<option>Multiple events / General entry</option></select></label>
      <button type="submit">PREVIEW REGISTRATION</button>
      <p class="form-note">This is a frontend preview only. Your details are not sent or stored. Database submission will be added in the next stage.</p>
      <p class="form-status" aria-live="polite"></p>`;
    form.addEventListener("submit",e=>{
      e.preventDefault();
      if(!form.reportValidity())return;
      form.querySelector(".form-status").textContent="Your details passed the form checks. Online registration will be activated when the database is connected.";
    });
    panelExtra.appendChild(form);
  }
}
function hidePanel(){infoPanel.classList.add("hidden");}

$("closeInfo").addEventListener("click",hidePanel);
document.querySelectorAll(".world-navigation button").forEach(btn=>btn.addEventListener("click",()=>openPanel(btn.dataset.section)));
$("brandHome").addEventListener("click",()=>{hidePanel();if(car){camera.position.set(car.position.x+9,9,car.position.z+24);}});
startButton.addEventListener("click",()=>{
  if(journeyStarted)return;
  journeyStarted=true;
  startButton.disabled=true;
  startButton.querySelector(".enter-button-text").textContent="ENTERING TECHNORA";
  const start=performance.now(), duration=reduceMotion?500:6500;
  function cinematic(now){
    const t=Math.min(1,(now-start)/duration),smooth=t*t*(3-2*t);
    if(carReady)car.position.z=32-64*smooth;
    camera.position.lerp(new THREE.Vector3(0,7.5,54-32*smooth),.055);
    camera.lookAt(0,4,-18*smooth);
    if(t<1)requestAnimationFrame(cinematic);
    else{
      journeyComplete=true;
      introScreen.classList.add("leaving");
      worldUI.classList.remove("hidden");
      $("mobileControls").classList.toggle("hidden",!isMobile);
      $("interactionHint").textContent="EXPLORE THE CAMPUS · SELECT A BUILDING OR OPEN A SECTION";
      camera.position.set(0,8,carReady?car.position.z+17:5);
    }
  }
  requestAnimationFrame(cinematic);
});

$("soundToggle").addEventListener("click",async()=>{
  soundEnabled=!soundEnabled;
  $("soundLabel").textContent=soundEnabled?"SOUND ON":"SOUND OFF";
  $("soundIcon").textContent=soundEnabled?"♫":"♪";
  if(soundEnabled){
    try{ambientAudio.volume=.22;engineAudio.volume=.28;await ambientAudio.play();if(journeyComplete)await engineAudio.play();}
    catch(e){console.warn("Audio playback unavailable until a supported audio file is added.",e);}
  }else{ambientAudio.pause();engineAudio.pause();}
});

function setControl(name,on){move[name]=on;}
document.querySelectorAll("[data-control]").forEach(btn=>{
  const name=btn.dataset.control;
  btn.addEventListener("pointerdown",e=>{e.preventDefault();btn.setPointerCapture?.(e.pointerId);setControl(name,true);});
  ["pointerup","pointercancel","pointerleave","lostpointercapture"].forEach(ev=>btn.addEventListener(ev,()=>setControl(name,false)));
});
const keyMap={ArrowUp:"forward",w:"forward",ArrowDown:"backward",s:"backward",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
addEventListener("keydown",e=>{const k=keyMap[e.key];if(k){move[k]=true;e.preventDefault();}});
addEventListener("keyup",e=>{const k=keyMap[e.key];if(k)move[k]=false;});
addEventListener("blur",()=>Object.keys(move).forEach(k=>move[k]=false));

canvas.addEventListener("pointerdown",e=>{
  if (!journeyComplete || e.target !== canvas) return;
  pointer.x=(e.clientX/innerWidth)*2-1;pointer.y=-(e.clientY/innerHeight)*2+1;
  raycaster.setFromCamera(pointer,camera);
  const hits=raycaster.intersectObjects(clickableObjects,false);
  if(hits.length)openPanel(null,hits[0].object.userData.buildingName);
});

function updateDrive(dt){
  if(!journeyComplete||!carReady)return;
  const forward=move.forward?1:0,back=move.backward?1:0;
  const throttle=forward-back;
  currentSpeed=THREE.MathUtils.damp(currentSpeed,throttle>0?10:throttle<0?-5:0,2.5,dt);
  if(move.left)car.rotation.y+=dt*1.15;
  if(move.right)car.rotation.y-=dt*1.15;
  car.translateZ(dt*currentSpeed);
  // Rear chase camera follows the car with damping; no expensive camera effects.
  const behind=new THREE.Vector3(0,0,1).applyQuaternion(car.quaternion);
  const desired=car.position.clone().add(behind.multiplyScalar(15));
  desired.y+=5.5;
  camera.position.lerp(desired,1-Math.exp(-3.2*dt));
  const look=car.position.clone().add(new THREE.Vector3(0,1.7,-8).applyQuaternion(car.quaternion));
  camera.lookAt(look);
  if(soundEnabled && !engineAudio.paused && Math.abs(currentSpeed)>0.3)engineAudio.playbackRate=THREE.MathUtils.clamp(.8+Math.abs(currentSpeed)/14,.8,1.5);
}

function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05);
  updateDrive(dt);
  renderer.render(scene,camera);
}
addEventListener("resize",()=>{
  if(!renderer||!camera)return;
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio,isMobile?1.25:1.7));
  renderer.setSize(innerWidth,innerHeight);
});
init();
