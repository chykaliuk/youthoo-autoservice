const stage = document.querySelector('.hero');
const canvas = stage.querySelector('canvas');

async function buildShowroom() {
  const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true});
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.79;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(29, 1, 0.1, 50);
  const studio = new THREE.RoomEnvironment();
  const lighting = new THREE.PMREMGenerator(renderer);
  scene.environment = lighting.fromScene(studio, 0.04).texture;
  lighting.dispose();
  studio.dispose?.();

  let buffer;
  if (location.protocol === 'file:') {
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.onload = resolve;
      script.onerror = reject;
      script.src = 'assets/model.js';
      document.head.append(script);
    });
    const data = atob(window.carData);
    window.carData = null;
    const bytes = new Uint8Array(data.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = data.charCodeAt(i);
    buffer = bytes.buffer;
  } else {
    buffer = await fetch('assets/bmw.glb').then(response => response.arrayBuffer());
  }
  const model = await new THREE.GLTFLoader().parseAsync(buffer, '');
  const car = model.scene;
  const paint = new THREE.MeshPhysicalMaterial({
    color: 0x536678, metalness: 0.6, roughness: 0.24, clearcoat: 0.85
  });
  car.traverse(part => {
    if (!part.isMesh) return;
    if (/headlight51/i.test(part.material.name)) part.material = new THREE.MeshBasicMaterial({color: 0x009dff, transparent: true, opacity: 0.32, depthWrite: false}); 
    if (/led111Mtl/i.test(part.material.name)) part.material = new THREE.MeshBasicMaterial({color: 0x62d3ff, toneMapped: false});
    if (/body151|livery|zx1|pillars/i.test(part.material.name)) part.material = paint;
  });
  const box = new THREE.Box3().setFromObject(car);
  const dimensions = box.getSize(new THREE.Vector3());
  const scale = 4.8 / Math.max(dimensions.x, dimensions.z);
  car.position.sub(box.getCenter(new THREE.Vector3())).multiplyScalar(scale);
  car.scale.multiplyScalar(scale);
  const pivot = new THREE.Group();
  pivot.add(car);
  if (dimensions.x > dimensions.z) car.parent.rotation.y = Math.PI / 2;
  scene.add(pivot);
  const size = {x: 4.8, z: 4.8};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let pending = false;
  function draw() {
    pending = false;
    const rect = stage.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) return;
    const progress = Math.min(1, window.scrollY / rect.height);
    const angle = reduced.matches ? -2.45 : -2.45 + progress * 5.2;
    const distance = Math.max(size.z, size.x) * Math.max(1.34, 2.26 / camera.aspect);
    camera.position.set(Math.sin(angle) * distance, distance * 0.19, -Math.cos(angle) * distance);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    stage.classList.add('ready');
  }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(draw);
  }
  new ResizeObserver(() => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    schedule();
  }).observe(canvas);
  addEventListener('scroll', schedule, {passive: true});
  reduced.addEventListener('change', schedule);
}
buildShowroom().catch(error => console.warn('3D-Ansicht nicht verfügbar', error));
