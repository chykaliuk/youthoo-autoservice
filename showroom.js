const stage = document.querySelector('.hero');
const canvas = stage.querySelector('canvas');

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.onload = resolve;
    script.onerror = reject;
    script.src = src;
    document.head.append(script);
  });
}

async function showDesktopCar() {
  const context = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const columns = 4;
  const framesPerSheet = columns * columns;
  const sheets = new Array(4);
  const frameCount = sheets.length * framesPerSheet;
  const fallback = new Image();
  fallback.src = 'assets/bmw-turn.webp';
  let frame = null;
  let current = null;
  let lastTime = null;
  let lastTile = -1;
  let stageHeight = stage.offsetHeight;
  let stageBottom = stage.offsetTop + stageHeight;

  function draw(time) {
    frame = null;
    const scrollY = Math.max(0, window.scrollY);
    if (scrollY >= stageBottom) {
      current = lastTime = null;
      return;
    }

    const target = reduced.matches ? 0 : Math.min(1, scrollY / stageHeight) * (frameCount - 1);
    const elapsed = lastTime === null ? 16.7 : Math.min(time - lastTime, 50);
    lastTime = time;
    current ??= target;
    const difference = target - current;
    current = reduced.matches || Math.abs(difference) < 0.25
      ? target
      : current + difference * (1 - Math.exp(-elapsed / 85));
    const tile = Math.round(current);
    const sheet = sheets[Math.floor(tile / framesPerSheet)];

    if ((sheet || fallback.complete && fallback.naturalWidth) && tile !== lastTile) {
      const image = sheet || fallback;
      const grid = sheet ? columns : 8;
      const index = sheet ? tile % framesPerSheet : tile;
      const tileWidth = image.naturalWidth / grid;
      const tileHeight = image.naturalHeight / grid;
      const scale = Math.min(canvas.width / tileWidth, canvas.height / tileHeight);
      const width = tileWidth * scale;
      const height = tileHeight * scale;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, (index % grid) * tileWidth, Math.floor(index / grid) * tileHeight,
        tileWidth, tileHeight, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
      stage.classList.add('ready');
      lastTile = tile;
    }

    if (current !== target) schedule();
    else lastTime = null;
  }

  function schedule() {
    if (frame === null) frame = requestAnimationFrame(draw);
  }

  fallback.decode().then(schedule, () => {});
  async function loadSheet(index) {
    const image = new Image();
    image.src = 'assets/bmw-turn-hd-' + index + '.webp';
    await image.decode();
    sheets[index] = image;
    if (Math.floor(lastTile / framesPerSheet) === index) lastTile = -1;
    schedule();
  }
  // Give the opening angle priority, then load the rest in the background.
  loadSheet(0).catch(() => {}).then(() => Promise.allSettled([1, 2, 3].map(loadSheet)));

  new ResizeObserver(() => {
    const rect = stage.getBoundingClientRect();
    stageHeight = rect.height;
    stageBottom = rect.bottom + window.scrollY;
    const scale = Math.min(devicePixelRatio, 1.5, 1920 / canvas.clientWidth, 1080 / canvas.clientHeight);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
    lastTile = -1;
    schedule();
  }).observe(canvas);
  addEventListener('scroll', schedule, {passive: true});
  reduced.addEventListener('change', schedule);
}

async function buildShowroom() {
  await loadScript('assets/three.js');
  await Promise.all(['assets/room.js', 'assets/gltf.js'].map(loadScript));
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
    await loadScript('assets/model.js');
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
  const startAngle = -2.45;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = null;
  let previousTime = null;
  let angle = null;
  let stageHeight = stage.offsetHeight;
  let stageBottom = stage.offsetTop + stageHeight;
  let needsRender = true;

  function draw(time) {
    frame = null;
    const scrollY = Math.max(0, window.scrollY);
    const progress = Math.min(1, scrollY / stageHeight);
    const targetAngle = reduced.matches ? startAngle : startAngle + progress * 5.2;
    if (scrollY >= stageBottom) {
      angle = null;
      previousTime = null;
      return;
    }

    const previousAngle = angle;
    const elapsed = previousTime === null ? 16.7 : Math.min(time - previousTime, 50);
    previousTime = time;
    // Let small touchpad steps track closely, and ease larger mouse wheel jumps.
    const difference = targetAngle - (angle ?? targetAngle);
    const timeConstant = Math.abs(difference) > 0.1 ? 85 : 35;
    angle = reduced.matches || Math.abs(difference) < 0.002
      ? targetAngle
      : angle + difference * (1 - Math.exp(-elapsed / timeConstant));

    if (needsRender || angle !== previousAngle) {
      const distance = 4.8 * Math.max(1.34, 2.26 / camera.aspect);
      camera.position.set(Math.sin(angle) * distance, distance * 0.19, -Math.cos(angle) * distance);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      stage.classList.add('ready');
      needsRender = false;
    }

    if (angle !== targetAngle) schedule();
    else previousTime = null;
  }

  function schedule() {
    if (frame === null) frame = requestAnimationFrame(draw);
  }

  new ResizeObserver(() => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const rect = stage.getBoundingClientRect();
    stageHeight = rect.height;
    stageBottom = rect.bottom + window.scrollY;
    const pixelBudget = Math.sqrt(1400000 / (width * height));
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6, pixelBudget));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    needsRender = true;
    schedule();
  }).observe(canvas);
  addEventListener('scroll', schedule, {passive: true});
  reduced.addEventListener('change', schedule);
}
const startShowroom = matchMedia('(pointer: coarse) and (hover: none)').matches
  ? buildShowroom
  : showDesktopCar;
startShowroom().catch(error => console.warn('Fahrzeugansicht nicht verfügbar', error));
