import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { STLExporter } from "three/addons/exporters/STLExporter.js";
import "./style.css";

type PrinterProfile = {
  label: string;
  x: number;
  y: number;
  z: number;
};

const standardPrinter: PrinterProfile = {
  label: "Standard · 220 × 220 × 250 mm",
  x: 220,
  y: 250,
  z: 220,
};

const printers: Record<string, PrinterProfile> = {
  standard: standardPrinter,
  compact: { label: "Compact · 180 × 180 × 180 mm", x: 180, y: 180, z: 180 },
  large: { label: "Large · 300 × 300 × 400 mm", x: 300, y: 400, z: 300 },
};

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("App mount point #app was not found.");

app.innerHTML = `
  <div class="app-shell">
    <header class="topbar">
      <a class="brand" href="#" aria-label="Formprint Studio home">
        <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="brand-name">formprint<span>studio</span></span>
      </a>
      <div class="topbar-center"><span class="live-dot"></span> Local workspace <span class="topbar-divider">/</span> <span id="header-model-name">Untitled project</span></div>
      <div class="topbar-actions">
        <button class="button button-quiet" id="reset-button" type="button" title="Load the example model">Reset</button>
        <button class="button button-primary" id="export-button" type="button"><span class="button-icon">↧</span> Export STL</button>
      </div>
    </header>

    <main class="workspace">
      <aside class="panel library-panel">
        <div class="panel-heading">
          <div><p class="eyebrow">WORKSPACE</p><h1>Prepare model</h1></div>
          <button class="icon-button" id="help-button" type="button" aria-label="About supported formats" title="Supported formats: STL and OBJ">?</button>
        </div>

        <button class="import-card" id="import-button" type="button">
          <span class="import-icon">↥</span>
          <span><strong>Import a model</strong><small>Drop a file or browse · STL, OBJ</small></span>
          <span class="import-arrow">↗</span>
        </button>
        <input id="file-input" type="file" accept=".stl,.obj" hidden />

        <div class="section-title"><span>MODEL</span><span class="section-count" id="model-count">01</span></div>
        <div class="model-card">
          <div class="model-thumb" aria-hidden="true"><span class="thumb-shape"></span></div>
          <div class="model-meta"><strong id="model-name">Sample vessel.stl</strong><small id="model-subtitle">Ready to prepare</small></div>
          <button class="more-button" id="model-menu" type="button" aria-label="Model details">···</button>
        </div>

        <div class="section-title section-title-spaced"><span>TRANSFORM</span><span class="unit-label">MM</span></div>
        <div class="dimension-grid">
          <label class="dimension-input"><span>X</span><input id="size-x" type="number" min="0.1" step="0.1" aria-label="Model width in millimeters" /><em>mm</em></label>
          <label class="dimension-input"><span>Y</span><input id="size-y" type="number" min="0.1" step="0.1" aria-label="Model height in millimeters" /><em>mm</em></label>
          <label class="dimension-input"><span>Z</span><input id="size-z" type="number" min="0.1" step="0.1" aria-label="Model depth in millimeters" /><em>mm</em></label>
        </div>
        <label class="lock-row"><input id="uniform-scale" type="checkbox" checked /><span class="lock-icon">⌁</span><span>Uniform scaling</span><span class="lock-state" id="lock-state">ON</span></label>
        <div class="scale-row">
          <span>Scale</span><strong id="scale-value">100%</strong>
          <input id="scale-slider" type="range" min="10" max="200" value="100" aria-label="Uniform model scale" />
        </div>

        <div class="section-title section-title-spaced"><span>ORIENTATION</span><span class="unit-label">90°</span></div>
        <div class="rotate-grid">
          <button type="button" data-rotate="x" aria-label="Rotate around X axis">↻ <small>X</small></button>
          <button type="button" data-rotate="y" aria-label="Rotate around Y axis">↻ <small>Y</small></button>
          <button type="button" data-rotate="z" aria-label="Rotate around Z axis">↻ <small>Z</small></button>
          <button type="button" id="lay-flat-button" class="lay-flat-button"><span>⌑</span> Place on face</button>
        </div>

        <div class="library-tip"><span class="tip-mark">✳</span><span><strong>Quick tip</strong><small>Drag on the model to orbit. Scroll to zoom.</small></span></div>
      </aside>

      <section class="viewport-panel" aria-label="3D model viewport">
        <div class="viewport-topline">
          <div class="scene-label"><span class="scene-dot"></span><strong>Build plate</strong><span class="scene-separator">/</span><span id="viewport-profile">Standard printer</span></div>
          <div class="viewport-badges"><span class="badge"><span class="badge-dot"></span> 3D VIEW</span><span class="badge">MM</span></div>
        </div>
        <div class="viewport-wrap" id="viewport-wrap">
          <canvas id="viewport" aria-label="Interactive 3D model. Drag to orbit and scroll to zoom."></canvas>
          <div class="viewport-watermark"><span>FORMPRINT</span><span>PREVIEW MODE</span></div>
          <div class="viewport-drop" id="drop-overlay"><span>↥</span><strong>Drop your model here</strong><small>STL or OBJ · stays on your device</small></div>
          <div class="axis-indicator" aria-hidden="true"><span class="axis-y">Y</span><span class="axis-x">X</span><span class="axis-z">Z</span><i></i></div>
          <div class="view-controls">
            <button type="button" data-view="home" aria-label="Fit model to view" title="Fit model">⌂</button>
            <span></span>
            <button type="button" data-view="top" aria-label="Top view" title="Top view">T</button>
            <button type="button" data-view="front" aria-label="Front view" title="Front view">F</button>
            <button type="button" data-view="right" aria-label="Right view" title="Right view">R</button>
          </div>
          <div class="viewport-hint"><span class="mouse-hint">◉</span> Orbit <span class="hint-divider">·</span> Pan <span class="hint-divider">·</span> Zoom</div>
        </div>
        <div class="viewport-footer">
          <div><span class="footer-led"></span><span id="viewport-status">Model fits the build volume</span></div>
          <span id="viewport-dimensions">24.0 × 40.0 × 24.0 mm</span>
        </div>
      </section>

      <aside class="panel inspector-panel">
        <div class="panel-heading inspector-heading"><div><p class="eyebrow">PRINT SETUP</p><h2>Printer &amp; material</h2></div><span class="ready-pill"><i></i> READY</span></div>

        <label class="field-label" for="printer-select">PRINTER PROFILE</label>
        <div class="select-wrap"><select id="printer-select">
          <option value="standard">Standard · 220 × 220 × 250 mm</option>
          <option value="compact">Compact · 180 × 180 × 180 mm</option>
          <option value="large">Large · 300 × 300 × 400 mm</option>
        </select><span>⌄</span></div>
        <div class="printer-spec"><span>BUILD VOLUME</span><strong id="build-volume">220 × 250 × 220 <small>mm</small></strong></div>

        <div class="inspector-divider"></div>
        <div class="section-title"><span>FILAMENT</span><span class="unit-label">PROFILE</span></div>
        <div class="material-card">
          <span class="material-swatch" id="material-swatch"></span>
          <span class="material-info"><strong id="material-name">PLA · Matte</strong><small>Recommended · 0.4 mm nozzle</small></span>
          <button class="chevron-button" id="material-button" type="button" aria-label="Change filament color" title="Change filament color">⌄</button>
        </div>
        <div class="color-options" id="color-options" aria-label="Filament color">
          <button class="color-dot selected" type="button" data-color="#e77d55" data-name="PLA · Terracotta" aria-label="Terracotta filament"></button>
          <button class="color-dot" type="button" data-color="#8cae9c" data-name="PLA · Sage" aria-label="Sage filament"></button>
          <button class="color-dot" type="button" data-color="#7f9ec4" data-name="PLA · Slate blue" aria-label="Slate blue filament"></button>
          <button class="color-dot" type="button" data-color="#e8e1d3" data-name="PLA · Natural" aria-label="Natural filament"></button>
          <button class="color-dot" type="button" data-color="#c5a6d7" data-name="PLA · Lilac" aria-label="Lilac filament"></button>
          <span class="color-caption">Select preview color</span>
        </div>

        <div class="inspector-divider"></div>
        <div class="section-title"><span>MODEL CHECK</span><span class="check-count">02 CHECKS</span></div>
        <div class="check-row" id="fit-check"><span class="check-icon">✓</span><span><strong>Build volume</strong><small>Model is within printer bounds</small></span><span class="check-status">PASS</span></div>
        <div class="check-row"><span class="check-icon">✓</span><span><strong>Mesh loaded</strong><small id="mesh-check-detail">Surface is ready to export</small></span><span class="check-status">PASS</span></div>

        <div class="inspector-divider"></div>
        <div class="section-title"><span>MESH DETAILS</span></div>
        <div class="stat-row"><span>Triangles</span><strong id="triangle-count">1,152</strong></div>
        <div class="stat-row"><span>Surface area</span><strong id="surface-area">35.8 cm²</strong></div>
        <div class="stat-row"><span>Dimensions</span><strong id="detail-dimensions">24 × 40 × 24 mm</strong></div>

        <div class="inspector-note"><span>ⓘ</span><p>Formprint prepares and exports your model. Use your slicer to configure supports, layer height and print time.</p></div>
      </aside>
    </main>
    <div class="toast" id="toast" role="status" aria-live="polite"></div>
  </div>
`;

const canvas = document.querySelector<HTMLCanvasElement>("#viewport");
const viewportWrap = document.querySelector<HTMLDivElement>("#viewport-wrap");
const fileInput = document.querySelector<HTMLInputElement>("#file-input");
const modelRoot = new THREE.Group();
const scene = new THREE.Scene();
scene.background = new THREE.Color("#151917");
scene.fog = new THREE.Fog("#151917", 260, 850);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 2000);
camera.up.set(0, 1, 0);
camera.position.set(105, 98, 125);

if (!canvas || !viewportWrap || !fileInput) {
  throw new Error("The 3D viewport or model input could not be initialized.");
}
const activeViewportWrap = viewportWrap;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(0, 20, 0);
controls.minDistance = 24;
controls.maxDistance = 900;

scene.add(new THREE.HemisphereLight("#e3f0e9", "#343b35", 2.1));
const keyLight = new THREE.DirectionalLight("#fff1df", 3.2);
keyLight.position.set(-80, 140, 90);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight("#bad9d0", 1.7);
fillLight.position.set(100, 80, -110);
scene.add(fillLight);
scene.add(modelRoot);

const grid = new THREE.GridHelper(240, 24, "#53665b", "#343d37");
grid.position.y = 0;
grid.material.transparent = true;
grid.material.opacity = 0.66;
scene.add(grid);

const bed = new THREE.Mesh(
  new THREE.PlaneGeometry(220, 220),
  new THREE.MeshBasicMaterial({ color: "#222a25", transparent: true, opacity: 0.52, side: THREE.DoubleSide }),
);
bed.rotation.x = -Math.PI / 2;
bed.position.y = -0.035;
scene.add(bed);

let buildVolume = new THREE.Group();
scene.add(buildVolume);
let modelColor = new THREE.Color("#e77d55");
let sourceDimensions = new THREE.Vector3(24, 40, 24);
let isUniformScale = true;
let currentModelName = "Sample vessel.stl";
let scalePercent = 100;
let toastTimer = 0;

const sizeFields = {
  x: document.querySelector<HTMLInputElement>("#size-x")!,
  y: document.querySelector<HTMLInputElement>("#size-y")!,
  z: document.querySelector<HTMLInputElement>("#size-z")!,
};

function makeVolume(profile: PrinterProfile): THREE.Group {
  const volume = new THREE.Group();
  const outline = new THREE.EdgesGeometry(new THREE.BoxGeometry(profile.x, profile.y, profile.z));
  const line = new THREE.LineSegments(
    outline,
    new THREE.LineBasicMaterial({ color: "#59685d", transparent: true, opacity: 0.23 }),
  );
  line.position.y = profile.y / 2;
  volume.add(line);
  return volume;
}

function setPrinterProfile(key: string): void {
  const profile = printers[key] ?? printers.standard;
  if (!profile) throw new Error(`Unknown printer profile: ${key}`);
  scene.remove(buildVolume);
  buildVolume.traverse((object) => {
    if (object instanceof THREE.LineSegments) {
      object.geometry.dispose();
      const material = object.material;
      if (Array.isArray(material)) material.forEach((item) => item.dispose());
      else material.dispose();
    }
  });
  buildVolume = makeVolume(profile);
  scene.add(buildVolume);
  document.querySelector("#build-volume")!.innerHTML =
    `${profile.x} × ${profile.y} × ${profile.z} <small>mm</small>`;
  document.querySelector("#viewport-profile")!.textContent =
    key === "standard" ? "Standard printer" : profile.label.split(" · ")[0] ?? profile.label;
  updateModelStatus();
}

function setMaterial(color: string, name?: string): void {
  modelColor.set(color);
  modelRoot.traverse((object) => {
    if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
      object.material.color.copy(modelColor);
    }
  });
  const swatch = document.querySelector<HTMLSpanElement>("#material-swatch");
  if (swatch) swatch.style.backgroundColor = color;
  if (name) document.querySelector("#material-name")!.textContent = name;
}

function clearModel(): void {
  for (const child of [...modelRoot.children]) {
    modelRoot.remove(child);
    child.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      if (Array.isArray(object.material)) object.material.forEach((item) => item.dispose());
      else object.material.dispose();
    });
  }
}

function createSample(): THREE.Mesh {
  const profile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(11, 0),
    new THREE.Vector2(12, 1.2),
    new THREE.Vector2(12, 34),
    new THREE.Vector2(10.2, 39),
    new THREE.Vector2(8, 39),
    new THREE.Vector2(8.5, 5),
    new THREE.Vector2(0, 5),
  ];
  const geometry = new THREE.LatheGeometry(profile, 48);
  geometry.computeVertexNormals();
  return new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color: modelColor, roughness: 0.54, metalness: 0.02 }),
  );
}

function fitCamera(): void {
  const bounds = new THREE.Box3().setFromObject(modelRoot);
  if (bounds.isEmpty()) return;
  const sphere = bounds.getBoundingSphere(new THREE.Sphere());
  const distance = Math.max(sphere.radius * 2.7, 45);
  camera.position.set(distance * 0.72, distance * 0.68, distance);
  controls.target.copy(sphere.center);
  controls.minDistance = Math.max(sphere.radius * 0.45, 8);
  controls.maxDistance = Math.max(sphere.radius * 12, 250);
  camera.near = Math.max(sphere.radius / 100, 0.1);
  camera.far = Math.max(sphere.radius * 30, 2000);
  camera.updateProjectionMatrix();
  controls.update();
}

function getModelBounds(): THREE.Box3 {
  modelRoot.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(modelRoot);
}

function getSurfaceAreaAndTriangles(): { area: number; triangles: number } {
  let area = 0;
  let triangles = 0;
  modelRoot.updateMatrixWorld(true);
  modelRoot.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const position = object.geometry.getAttribute("position");
    const index = object.geometry.getIndex();
    if (!position) return;
    const count = index?.count ?? position.count;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const ab = new THREE.Vector3();
    const ac = new THREE.Vector3();
    const world = object.matrixWorld;
    for (let i = 0; i + 2 < count; i += 3) {
      const ia = index ? index.getX(i) : i;
      const ib = index ? index.getX(i + 1) : i + 1;
      const ic = index ? index.getX(i + 2) : i + 2;
      a.fromBufferAttribute(position, ia).applyMatrix4(world);
      b.fromBufferAttribute(position, ib).applyMatrix4(world);
      c.fromBufferAttribute(position, ic).applyMatrix4(world);
      ab.subVectors(b, a);
      ac.subVectors(c, a);
      area += ab.cross(ac).length() / 2;
      triangles += 1;
    }
  });
  return { area, triangles };
}

function formatDimension(value: number): string {
  return Math.max(0, value).toFixed(1);
}

function updateDimensions(): void {
  const bounds = getModelBounds();
  if (bounds.isEmpty()) return;
  const size = bounds.getSize(new THREE.Vector3());
  const x = formatDimension(size.x);
  const y = formatDimension(size.y);
  const z = formatDimension(size.z);
  sizeFields.x.value = x;
  sizeFields.y.value = y;
  sizeFields.z.value = z;
  document.querySelector("#viewport-dimensions")!.textContent = `${x} × ${y} × ${z} mm`;
  document.querySelector("#detail-dimensions")!.textContent = `${Math.round(size.x)} × ${Math.round(size.y)} × ${Math.round(size.z)} mm`;
}

function updateModelStatus(): void {
  if (modelRoot.children.length === 0) return;
  const size = getModelBounds().getSize(new THREE.Vector3());
  const select = document.querySelector<HTMLSelectElement>("#printer-select");
  const profile = printers[select?.value ?? "standard"] ?? standardPrinter;
  const fits = size.x <= profile.x && size.y <= profile.y && size.z <= profile.z;
  const fitCheck = document.querySelector<HTMLDivElement>("#fit-check");
  const footerLed = document.querySelector<HTMLSpanElement>(".footer-led");
  const checkIcon = fitCheck?.querySelector<HTMLSpanElement>(".check-icon");
  const checkStatus = fitCheck?.querySelector<HTMLSpanElement>(".check-status");
  const checkDetail = fitCheck?.querySelector("small");
  if (fitCheck) fitCheck.classList.toggle("check-warning", !fits);
  if (checkIcon) checkIcon.textContent = fits ? "✓" : "!";
  if (checkStatus) checkStatus.textContent = fits ? "PASS" : "REVIEW";
  if (checkDetail) checkDetail.textContent = fits ? "Model is within printer bounds" : "One or more sides exceed printer bounds";
  if (footerLed) footerLed.classList.toggle("warning-led", !fits);
  document.querySelector("#viewport-status")!.textContent =
    fits ? "Model fits the build volume" : "Model exceeds the selected build volume";
  document.querySelector(".ready-pill")!.innerHTML = fits ? "<i></i> READY" : "<i></i> REVIEW";
  document.querySelector(".ready-pill")!.classList.toggle("ready-warning", !fits);
}

function updateMeshStats(): void {
  const stats = getSurfaceAreaAndTriangles();
  document.querySelector("#triangle-count")!.textContent = stats.triangles.toLocaleString();
  document.querySelector("#surface-area")!.textContent = `${(stats.area / 100).toFixed(1)} cm²`;
  document.querySelector("#mesh-check-detail")!.textContent =
    `${modelRoot.children.length} mesh${modelRoot.children.length === 1 ? "" : "es"} · surface ready to export`;
}

function showToast(message: string): void {
  const toast = document.querySelector<HTMLDivElement>("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("toast-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("toast-visible"), 3200);
}

function placeOnBuildPlate(): void {
  const bounds = getModelBounds();
  if (bounds.isEmpty()) return;
  modelRoot.position.y -= bounds.min.y;
  updateDimensions();
  updateModelStatus();
}

function loadObject(object: THREE.Object3D, name: string): void {
  clearModel();
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.material = new THREE.MeshStandardMaterial({
      color: modelColor,
      roughness: 0.58,
      metalness: 0.015,
      side: THREE.DoubleSide,
    });
    if (!child.geometry.getAttribute("normal")) child.geometry.computeVertexNormals();
  });
  modelRoot.position.set(0, 0, 0);
  modelRoot.rotation.set(0, 0, 0);
  modelRoot.scale.set(1, 1, 1);
  modelRoot.add(object);
  currentModelName = name;
  document.querySelector("#model-name")!.textContent = name;
  document.querySelector("#header-model-name")!.textContent = name;
  document.querySelector("#model-subtitle")!.textContent = "Imported · ready to prepare";
  document.querySelector("#model-count")!.textContent = "01";
  const bounds = getModelBounds();
  sourceDimensions.copy(bounds.getSize(new THREE.Vector3()));
  if (sourceDimensions.x <= 0 || sourceDimensions.y <= 0 || sourceDimensions.z <= 0) {
    sourceDimensions.setScalar(Math.max(bounds.getSize(new THREE.Vector3()).length() / Math.sqrt(3), 1));
  }
  placeOnBuildPlate();
  updateDimensions();
  updateMeshStats();
  updateModelStatus();
  fitCamera();
}

async function importFile(file: File): Promise<void> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  try {
    let object: THREE.Object3D;
    if (extension === "stl") {
      const geometry = new STLLoader().parse(await file.arrayBuffer());
      geometry.computeVertexNormals();
      object = new THREE.Mesh(geometry);
    } else if (extension === "obj") {
      object = new OBJLoader().parse(await file.text());
      let foundMesh = false;
      object.traverse((child) => {
        if (child instanceof THREE.Mesh) foundMesh = true;
      });
      if (!foundMesh) throw new Error("The OBJ file does not contain any mesh geometry.");
    } else {
      throw new Error("Choose an STL or OBJ file to import.");
    }
    loadObject(object, file.name);
    showToast(`${file.name} imported successfully.`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The model could not be imported.";
    showToast(message);
  }
}

function updateScaleFromDimensions(changedAxis: keyof typeof sizeFields): void {
  const value = Number(sizeFields[changedAxis].value);
  if (!Number.isFinite(value) || value <= 0) {
    showToast("Enter a dimension greater than zero.");
    updateDimensions();
    return;
  }
  if (isUniformScale) {
    const axisLength = sourceDimensions[changedAxis];
    if (axisLength <= 0) return;
    const ratio = value / axisLength;
    modelRoot.scale.setScalar(ratio);
    scalePercent = Math.round(ratio * 100);
    document.querySelector<HTMLInputElement>("#scale-slider")!.value = String(
      Math.max(10, Math.min(200, scalePercent)),
    );
    document.querySelector("#scale-value")!.textContent = `${scalePercent}%`;
  } else {
    modelRoot.scale[changedAxis] = value / sourceDimensions[changedAxis];
  }
  placeOnBuildPlate();
  updateDimensions();
  updateMeshStats();
  updateModelStatus();
}

function setView(view: string): void {
  const bounds = getModelBounds();
  if (bounds.isEmpty()) return;
  const sphere = bounds.getBoundingSphere(new THREE.Sphere());
  const distance = Math.max(sphere.radius * 3.3, 60);
  if (view === "top") camera.position.set(sphere.center.x, sphere.center.y + distance, sphere.center.z + 0.01);
  else if (view === "front") camera.position.set(sphere.center.x, sphere.center.y + distance * 0.22, sphere.center.z + distance);
  else if (view === "right") camera.position.set(sphere.center.x + distance, sphere.center.y + distance * 0.22, sphere.center.z);
  else {
    camera.position.set(sphere.center.x + distance * 0.72, sphere.center.y + distance * 0.68, sphere.center.z + distance);
  }
  controls.target.copy(sphere.center);
  controls.update();
}

function resizeRenderer(): void {
  const { width, height } = activeViewportWrap.getBoundingClientRect();
  if (width <= 0 || height <= 0) return;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

function animate(): void {
  controls.update();
  renderer.render(scene, camera);
  window.requestAnimationFrame(animate);
}

function listen<T extends HTMLElement>(
  selector: string,
  event: string,
  handler: (target: T, event: Event) => void,
): void {
  const element = document.querySelector<T>(selector);
  if (!element) return;
  element.addEventListener(event, (eventObject) => handler(element, eventObject));
}

listen<HTMLButtonElement>("#import-button", "click", () => fileInput.click());
listen<HTMLInputElement>("#file-input", "change", (input) => {
  const file = input.files?.[0];
  if (file) void importFile(file);
  input.value = "";
});
listen<HTMLButtonElement>("#export-button", "click", () => {
  if (modelRoot.children.length === 0) {
    showToast("Import a model before exporting.");
    return;
  }
  modelRoot.updateMatrixWorld(true);
  const data = new STLExporter().parse(modelRoot, { binary: true });
  const blob = new Blob([data], { type: "application/vnd.ms-pki.stl" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${currentModelName.replace(/\.[^.]+$/, "") || "model"}.stl`;
  anchor.click();
  URL.revokeObjectURL(url);
  showToast("STL export started.");
});
listen<HTMLButtonElement>("#reset-button", "click", () => {
  modelRoot.position.set(0, 0, 0);
  modelRoot.rotation.set(0, 0, 0);
  modelRoot.scale.set(1, 1, 1);
  sourceDimensions.set(24, 40, 24);
  document.querySelector("#model-name")!.textContent = "Sample vessel.stl";
  document.querySelector("#header-model-name")!.textContent = "Sample vessel.stl";
  document.querySelector("#model-subtitle")!.textContent = "Ready to prepare";
  loadObject(createSample(), "Sample vessel.stl");
  showToast("Example model restored.");
});

for (const field of Object.values(sizeFields)) {
  field.addEventListener("change", () => {
    const axis = field.id.at(-1)?.toLowerCase() as keyof typeof sizeFields | undefined;
    if (axis === "x" || axis === "y" || axis === "z") updateScaleFromDimensions(axis);
  });
}

listen<HTMLInputElement>("#uniform-scale", "change", (input) => {
  isUniformScale = input.checked;
  document.querySelector("#lock-state")!.textContent = isUniformScale ? "ON" : "OFF";
});
listen<HTMLInputElement>("#scale-slider", "input", (input) => {
  scalePercent = Number(input.value);
  modelRoot.scale.setScalar(scalePercent / 100);
  document.querySelector("#scale-value")!.textContent = `${scalePercent}%`;
  placeOnBuildPlate();
  updateDimensions();
  updateMeshStats();
  updateModelStatus();
});
listen<HTMLSelectElement>("#printer-select", "change", (input) => setPrinterProfile(input.value));
listen<HTMLButtonElement>("#lay-flat-button", "click", () => {
  const bounds = getModelBounds();
  if (bounds.isEmpty()) return;
  modelRoot.position.y -= bounds.min.y;
  updateDimensions();
  updateModelStatus();
  showToast("Model placed on the build plate.");
});

document.querySelectorAll<HTMLButtonElement>("[data-rotate]").forEach((button) => {
  button.addEventListener("click", () => {
    const axis = button.dataset.rotate;
    if (axis === "x" || axis === "y" || axis === "z") modelRoot.rotation[axis] += Math.PI / 2;
    placeOnBuildPlate();
    updateDimensions();
    updateMeshStats();
    updateModelStatus();
  });
});

document.querySelectorAll<HTMLButtonElement>("[data-view]").forEach((button) => {
  button.addEventListener("click", () => setView(button.dataset.view ?? "home"));
});

document.querySelectorAll<HTMLButtonElement>(".color-dot").forEach((button) => {
  button.addEventListener("click", () => {
    const color = button.dataset.color;
    if (!color) return;
    document.querySelector(".color-dot.selected")?.classList.remove("selected");
    button.classList.add("selected");
    setMaterial(color, button.dataset.name);
  });
});

listen<HTMLButtonElement>("#material-button", "click", () => {
  document.querySelector("#color-options")?.classList.toggle("color-options-open");
});
listen<HTMLButtonElement>("#help-button", "click", () => {
  showToast("Import STL or OBJ files. Your models stay in this browser.");
});
listen<HTMLButtonElement>("#model-menu", "click", () => {
  showToast("Model details are shown in the print setup panel.");
});

viewportWrap.addEventListener("dragover", (event) => {
  event.preventDefault();
  document.querySelector("#drop-overlay")?.classList.add("drop-visible");
});
viewportWrap.addEventListener("dragleave", (event) => {
  if (!activeViewportWrap.contains(event.relatedTarget as Node | null)) {
    document.querySelector("#drop-overlay")?.classList.remove("drop-visible");
  }
});
viewportWrap.addEventListener("drop", (event) => {
  event.preventDefault();
  document.querySelector("#drop-overlay")?.classList.remove("drop-visible");
  const file = (event as DragEvent).dataTransfer?.files[0];
  if (file) void importFile(file);
});

setMaterial("#e77d55", "PLA · Matte");
loadObject(createSample(), "Sample vessel.stl");
setPrinterProfile("standard");
resizeRenderer();
new ResizeObserver(resizeRenderer).observe(activeViewportWrap);
window.addEventListener("resize", resizeRenderer);
animate();
