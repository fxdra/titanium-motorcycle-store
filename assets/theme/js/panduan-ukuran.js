import * as THREE from "three";

import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js";

/* =========================================================
   ELEMENT
========================================================= */

const container = document.getElementById("bolt-3d");

if (!container) {
  throw new Error("Element #bolt-3d tidak ditemukan.");
}

/* =========================================================
   THREE.JS SETUP
========================================================= */

const scene = new THREE.Scene();

scene.background = new THREE.Color(0xf5f5f5);

/* =========================================================
   CAMERA
========================================================= */

const camera = new THREE.PerspectiveCamera(
  35,
  container.clientWidth / container.clientHeight,
  0.1,
  100,
);

camera.position.set(3.5, 2.8, 6);

/* =========================================================
   RENDERER
========================================================= */

const renderer = new THREE.WebGLRenderer({
  antialias: true,
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

renderer.setSize(container.clientWidth, container.clientHeight);

renderer.shadowMap.enabled = true;

renderer.shadowMap.type = THREE.PCFSoftShadowMap;

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.toneMapping = THREE.ACESFilmicToneMapping;

renderer.toneMappingExposure = 1.15;

container.appendChild(renderer.domElement);

/* =========================================================
   ORBIT CONTROLS
========================================================= */

const controls = new OrbitControls(camera, renderer.domElement);

controls.enableDamping = true;

controls.dampingFactor = 0.08;

controls.enablePan = false;

controls.minDistance = 2.5;

controls.maxDistance = 12;

controls.target.set(0, 0.15, 0);

/* =========================================================
   VIEWER HINT
========================================================= */

let hasInteracted = false;

controls.addEventListener("start", () => {
  if (hasInteracted) {
    return;
  }

  hasInteracted = true;

  const hint = document.querySelector(".viewer-hint");

  if (hint) {
    hint.style.transition = "opacity 0.4s ease";

    hint.style.opacity = "0";
  }
});

/* =========================================================
   LIGHTING
========================================================= */

const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);

scene.add(ambientLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 3.5);

keyLight.position.set(4, 7, 5);

keyLight.castShadow = true;

keyLight.shadow.mapSize.width = 2048;

keyLight.shadow.mapSize.height = 2048;

keyLight.shadow.camera.near = 0.1;

keyLight.shadow.camera.far = 30;

scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xffffff, 1.4);

fillLight.position.set(-5, 3, -4);

scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffffff, 1.2);

rimLight.position.set(2, 2, -6);

scene.add(rimLight);

/* =========================================================
   MATERIALS
========================================================= */

const titaniumMaterial = new THREE.MeshStandardMaterial({
  color: 0x9ea4a8,
  metalness: 0.92,
  roughness: 0.24,
});

const threadMaterial = new THREE.MeshStandardMaterial({
  color: 0x777d82,
  metalness: 0.9,
  roughness: 0.32,
});

const socketMaterial = new THREE.MeshStandardMaterial({
  color: 0x181a1c,
  metalness: 0.35,
  roughness: 0.48,
});

/* =========================================================
   BOLT STATE
========================================================= */

let boltGroup = null;

let diameter = 6;

let boltLength = 20;

let transitionFrame = null;

const transitionDuration = 320;

/* =========================================================
   BOLT SPECS
========================================================= */

const boltSpecs = {
  5: {
    headDiameter: 8,
    headHeight: 3.2,
    pitch: 0.8,
  },

  6: {
    headDiameter: 10,
    headHeight: 4,
    pitch: 1.0,
  },

  8: {
    headDiameter: 13,
    headHeight: 5,
    pitch: 1.25,
  },

  10: {
    headDiameter: 16,
    headHeight: 6.4,
    pitch: 1.5,
  },
};

/* =========================================================
   DISPOSE BOLT
========================================================= */

function disposeBolt(group) {
  group.traverse((object) => {
    if (!object.isMesh) {
      return;
    }

    if (object.geometry) {
      object.geometry.dispose();
    }
  });
}

/* =========================================================
   CREATE HEX SOCKET
========================================================= */

function createSocket(headRadius, headHeight) {
  const socketRadius = headRadius * 0.55;

  const socketDepth = headHeight * 0.35;

  const socketGeometry = new THREE.CylinderGeometry(
    socketRadius,
    socketRadius,
    socketDepth,
    6,
  );

  const socket = new THREE.Mesh(socketGeometry, socketMaterial);

  socket.position.y = headHeight / 2 - socketDepth / 2 + 0.015;

  return socket;
}

/* =========================================================
   CREATE SPIRAL THREAD
========================================================= */

function createThread(radius, length, pitch) {
  const turns = Math.max(4, Math.floor(length / pitch));

  const pointsPerTurn = 18;

  const totalPoints = turns * pointsPerTurn + 1;

  const points = [];

  const startY = -length / 2;

  for (let i = 0; i < totalPoints; i++) {
    const progress = i / (totalPoints - 1);

    const angle = progress * turns * Math.PI * 2;

    const y = startY + progress * length;

    const threadRadius = radius * 1.035;

    points.push(
      new THREE.Vector3(
        Math.cos(angle) * threadRadius,

        y,

        Math.sin(angle) * threadRadius,
      ),
    );
  }

  const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.05);

  const geometry = new THREE.TubeGeometry(
    curve,
    totalPoints,
    Math.max(radius * 0.055, 0.012),
    8,
    false,
  );

  const thread = new THREE.Mesh(geometry, threadMaterial);

  thread.castShadow = true;

  thread.receiveShadow = true;

  return thread;
}

/* =========================================================
   BUILD BOLT
========================================================= */

function buildBolt() {
  const group = new THREE.Group();

  const spec = boltSpecs[diameter];

  const diameterVisual = diameter / 10;
  const lengthVisual = boltLength / 10;

  const radius = diameterVisual / 2;

  const headRadius = spec.headDiameter / 20;
  const headHeight = spec.headHeight / 10;

  /* =========================
     SHAFT
  ========================= */

  const shaftGeometry = new THREE.CylinderGeometry(
    radius,
    radius,
    lengthVisual,
    48,
  );

  const shaft = new THREE.Mesh(shaftGeometry, titaniumMaterial);

  shaft.castShadow = true;
  shaft.receiveShadow = true;

  group.add(shaft);

  /* =========================
     HEX HEAD
  ========================= */

  const headGeometry = new THREE.CylinderGeometry(
    headRadius,
    headRadius,
    headHeight,
    6,
  );

  const head = new THREE.Mesh(headGeometry, titaniumMaterial);

  head.position.y = lengthVisual / 2 + headHeight / 2;

  head.castShadow = true;
  head.receiveShadow = true;

  group.add(head);

  /* =========================
     SOCKET
  ========================= */

  const socket = createSocket(headRadius, headHeight);

  socket.position.y = lengthVisual / 2 + headHeight;

  group.add(socket);

  /* =========================
     THREAD
  ========================= */

  const thread = createThread(radius, lengthVisual, spec.pitch / 10);

  group.add(thread);

  /* =========================
     ROTATION
  ========================= */

  group.rotation.z = THREE.MathUtils.degToRad(-25);

  return group;
}

/* =========================================================
   CREATE BOLT
========================================================= */

function createBolt(animate = true) {
  const oldBolt = boltGroup;

  /* =========================
   TANPA TRANSITION
   Digunakan oleh slider
========================= */

  if (!animate) {
    /* Batalkan transition yang masih berjalan */
    if (transitionFrame) {
      cancelAnimationFrame(transitionFrame);
      transitionFrame = null;
    }

    /* Hapus model lama */
    if (oldBolt) {
      scene.remove(oldBolt);
      disposeBolt(oldBolt);
    }

    /* Buat model baru */
    const newBolt = buildBolt();

    boltGroup = newBolt;

    scene.add(newBolt);

    updateCamera(boltLength / 10);

    return;
  }

  /* =========================
     BUILD MODEL BARU
  ========================= */

  const newBolt = buildBolt();

  boltGroup = newBolt;

  scene.add(newBolt);

  /* =========================
     PREPARE MODEL BARU
  ========================= */

  newBolt.scale.setScalar(0.88);

  const newMaterials = [];

  newBolt.traverse((object) => {
    if (!object.isMesh || !object.material) {
      return;
    }

    object.material = object.material.clone();

    object.material.transparent = true;
    object.material.opacity = 0;

    newMaterials.push(object.material);
  });

  /* =========================
     PREPARE MODEL LAMA
  ========================= */

  if (oldBolt) {
    oldBolt.traverse((object) => {
      if (!object.isMesh || !object.material) {
        return;
      }

      object.material = object.material.clone();

      object.material.transparent = true;
      object.material.opacity = 1;
    });
  }

  /* =========================
     CANCEL TRANSITION LAMA
  ========================= */

  if (transitionFrame) {
    cancelAnimationFrame(transitionFrame);
  }

  const startTime = performance.now();

  /* =========================
     TRANSITION
  ========================= */

  function animateTransition(now) {
    const progress = Math.min((now - startTime) / transitionDuration, 1);

    const eased = 1 - Math.pow(1 - progress, 3);

    /* =========================
       MODEL BARU
    ========================= */

    newBolt.scale.setScalar(0.88 + eased * 0.12);

    newMaterials.forEach((material) => {
      material.opacity = eased;
    });

    /* =========================
       MODEL LAMA
    ========================= */

    if (oldBolt) {
      oldBolt.scale.setScalar(1 - eased * 0.12);

      oldBolt.traverse((object) => {
        if (!object.isMesh || !object.material) {
          return;
        }

        object.material.opacity = 1 - eased;
      });
    }

    /* =========================
       LANJUTKAN
    ========================= */

    if (progress < 1) {
      transitionFrame = requestAnimationFrame(animateTransition);

      return;
    }

    /* =========================
       CLEANUP
    ========================= */

    if (oldBolt) {
      scene.remove(oldBolt);

      disposeBolt(oldBolt);
    }

    newBolt.traverse((object) => {
      if (!object.isMesh || !object.material) {
        return;
      }

      object.material.transparent = false;
      object.material.opacity = 1;
    });

    transitionFrame = null;
  }

  transitionFrame = requestAnimationFrame(animateTransition);

  /* =========================
     CAMERA
  ========================= */

  updateCamera(boltLength / 10);
}

/* =========================================================
   CAMERA FIT
========================================================= */

function updateCamera(lengthVisual) {
  const distance = Math.max(5.5, lengthVisual * 1.15);

  camera.position.set(distance * 0.55, distance * 0.42, distance);

  controls.maxDistance = Math.max(10, distance * 1.6);

  controls.update();
}

/* =========================================================
   UPDATE UI
========================================================= */

function updateUI() {
  const lengthValue = document.getElementById("length-value");

  const specSize = document.getElementById("spec-size");

  const boltResult = document.getElementById("bolt-result");

  const boltDetail = document.getElementById("bolt-detail");

  const size = `M${diameter} × ${boltLength} mm`;

  if (lengthValue) {
    lengthValue.textContent = boltLength;
  }

  if (specSize) {
    specSize.textContent = size;
  }

  if (boltResult) {
    boltResult.textContent = size;
  }

  if (boltDetail) {
    boltDetail.textContent = `Diameter ${diameter} mm · Panjang ${boltLength} mm`;
  }
}

/* =========================================================
   DIAMETER BUTTONS
========================================================= */

const diameterButtons = document.querySelectorAll("[data-diameter]");

diameterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    diameter = Number(button.dataset.diameter);

    diameterButtons.forEach((item) => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    createBolt();

    updateUI();
  });
});

/* =========================================================
   LENGTH SLIDER
========================================================= */

const lengthInput = document.getElementById("bolt-length");

if (lengthInput) {
  lengthInput.addEventListener("input", () => {
    boltLength = Number(lengthInput.value);

    createBolt(false);

    updateUI();
  });
}

/* =========================================================
   RESIZE
========================================================= */

function resizeRenderer() {
  const width = container.clientWidth;

  const height = container.clientHeight;

  if (!width || !height) {
    return;
  }

  camera.aspect = width / height;

  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
}

window.addEventListener("resize", resizeRenderer);

/* =========================================================
   INITIAL
========================================================= */

createBolt();

updateUI();

resizeRenderer();

/* =========================================================
   ANIMATION
========================================================= */

function animate() {
  requestAnimationFrame(animate);

  controls.update();

  renderer.render(scene, camera);
}

animate();
