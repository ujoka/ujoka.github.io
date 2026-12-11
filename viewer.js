// Reusable 3D viewer for STL / OBJ / GLB. Usage: createViewer(containerEl, "path/to/model.glb")
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const ACCENT = 0xff4a1c;
const DRACO_PATH = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/';
let gltf = null;
function gltfLoader() {            // created once, shared by every viewer
  if (!gltf) { const d = new DRACOLoader(); d.setDecoderPath(DRACO_PATH); gltf = new GLTFLoader().setDRACOLoader(d); }
  return gltf;
}
// Load a model by file extension; cb receives a THREE.Object3D
function loadByExt(url, ext, cb, fail) {
  if (ext === 'stl') new STLLoader().load(url, g => { g.computeVertexNormals(); cb(new THREE.Mesh(g)); }, undefined, fail);
  else if (ext === 'obj') new OBJLoader().load(url, cb, undefined, fail);
  else if (ext === 'glb' || ext === 'gltf') gltfLoader().load(url, g => cb(g.scene), undefined, fail);
  else fail && fail();
}

export function createViewer(el, src, label = '') {
  el.innerHTML = '';
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 5000);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  el.appendChild(renderer.domElement);

  // studio-style reflections so metallic materials (STL look and GLB files) never render black
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222233, 0.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(ACCENT, 2.5); rim.position.set(-4, 2, -4); scene.add(rim);

  const grid = new THREE.GridHelper(10, 20, 0x333338, 0x1a1a1e); scene.add(grid);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.autoRotateSpeed = 1.2;

  const mat = new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 0.65, roughness: 0.35 });
  let model = null, home = null, wire = false;

  // UI
  const tag = document.createElement('div'); tag.className = 'cad-label'; tag.textContent = label; el.appendChild(tag);
  const note = document.createElement('div'); note.className = 'cad-note'; el.appendChild(note);
  const bar = document.createElement('div'); bar.className = 'cad-bar';
  bar.innerHTML = '<button data-a="rot" class="on">Auto-rotate</button><button data-a="wire">Wireframe</button><button data-a="reset">Reset</button>';
  el.appendChild(bar);
  bar.addEventListener('click', e => {
    const a = e.target.dataset.a; if (!a) return;
    if (a === 'rot') { controls.autoRotate = !controls.autoRotate; e.target.classList.toggle('on', controls.autoRotate); }
    if (a === 'wire') { wire = !wire; setWire(); e.target.classList.toggle('on', wire); }
    if (a === 'reset' && home) { camera.position.copy(home.pos); controls.target.copy(home.target); }
  });

  function setWire() { mat.wireframe = wire; model?.traverse(c => { if (c.isMesh) c.material.wireframe = wire; }); }

  function place(obj) {
    if (model) scene.remove(model);
    // keep real colors/textures from GLB files; give plain meshes the metallic look
    obj.traverse(c => {
      if (!c.isMesh) return;
      if (!c.geometry.attributes.normal) c.geometry.computeVertexNormals();   // optimized GLBs often drop normals
      if (!(c.material?.map || c.geometry.attributes.color)) c.material = mat;
    });
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    const s = 4 / Math.max(size.x, size.y, size.z);
    obj.scale.setScalar(s);
    obj.position.sub(center.multiplyScalar(s));
    obj.position.y += (size.y * s) / 2;
    grid.position.y = 0;
    scene.add(obj); model = obj;
    setWire(); camera.position.set(5, 3.5, 6); controls.target.set(0, (size.y * s) / 2, 0); controls.update();
    home = { pos: camera.position.clone(), target: controls.target.clone() };
  }

  function demo() { // shown until you add a real model
    const g = new THREE.Mesh(new THREE.TorusKnotGeometry(1, 0.32, 160, 24), mat);
    const grp = new THREE.Group(); grp.add(g); place(grp);
    note.textContent = 'Demo shape — add your GLB in script.js';
  }

  function load(path) {
    if (!path) return demo();
    note.textContent = 'Loading…';
    const ext = path.split('?')[0].split('.').pop().toLowerCase();
    loadByExt(path, ext, o => { place(o); note.textContent = ''; }, demo);
  }

  // drag & drop a local file to preview it
  ['dragover', 'drop'].forEach(t => el.addEventListener(t, e => {
    e.preventDefault(); el.classList.toggle('drag', t === 'dragover');
    if (t !== 'drop') return;
    const f = e.dataTransfer.files[0]; if (!f) return;
    const ext = f.name.split('.').pop().toLowerCase();
    tag.textContent = f.name;
    loadByExt(URL.createObjectURL(f), ext, o => { place(o); note.textContent = ''; });
  }));
  el.addEventListener('dragleave', () => el.classList.remove('drag'));

  function resize() {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(el); resize();

  let visible = true;
  new IntersectionObserver(([en]) => visible = en.isIntersecting).observe(el);
  (function loop() { requestAnimationFrame(loop); if (!visible) return; controls.update(); renderer.render(scene, camera); })();

  load(src);
  return { load: (p, l) => { tag.textContent = l ?? tag.textContent; load(p); } };
}

// Auto-upgrade any <figure class="media-slot" data-src="..."> on detail pages
export function initMediaSlots() {
  document.querySelectorAll('.media-slot[data-src]').forEach(fig => {
    const src = fig.dataset.src, ext = src.split('?')[0].split('.').pop().toLowerCase();
    const ph = fig.querySelector('.media-placeholder'); if (!ph) return;
    let node;
    if (['stl', 'obj', 'glb', 'gltf'].includes(ext)) { node = document.createElement('div'); node.className = 'cad-viewer'; fig.replaceChild(node, ph); createViewer(node, src, fig.dataset.label || ''); return; }
    if (['mp4', 'webm', 'mov'].includes(ext)) {
      node = document.createElement('video');
      const auto = fig.dataset.autoplay !== 'false';   // on by default
      node.controls = true;
      node.playsInline = true;
      node.preload = auto ? 'auto' : 'metadata';
      if (fig.dataset.poster) node.poster = fig.dataset.poster;
      if (auto) {
        node.muted = true;
        node.setAttribute('muted', '');   // some browsers only honor the attribute
        node.loop = true;
        node.autoplay = true;
        // pause when scrolled out of view, resume when visible again
        new IntersectionObserver(([e]) => {
          if (e.isIntersecting) node.play().catch(() => {}); else node.pause();
        }, { threshold: 0.25 }).observe(node);
      }
    }
    else { node = document.createElement('img'); node.loading = 'lazy'; node.alt = fig.dataset.label || ''; }
    node.src = src; node.onerror = () => { node.replaceWith(ph); }; fig.replaceChild(node, ph);
  });
}