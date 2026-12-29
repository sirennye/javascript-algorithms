import {
  BoxGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group,
  InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, SphereGeometry,
  SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { h } from '../ui/dom';

const TINTS = {
  base: '#dff7ec', low: '#6fdcae', high: '#ff9d7a', pivot: '#ffd35c', bad: '#f0476b', wait: '#8fc4ae',
};
const LEDS = {
  novo: '#7d8c86', visto: '#dff7ec', praticado: '#6fdcae', dominado: '#ffd35c',
};
const GOLD = { color: '#f0b94a', metalness: 0.9, roughness: 0.3 };
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const textures = new Map();
function textTexture(text, {
  color = '#fff', size = 150, width = 256, height = 256, disc,
} = {}) {
  const key = [text, color, size, width, height, disc].join('|');
  if (textures.has(key)) return textures.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext('2d');
  if (disc) {
    pen.fillStyle = disc;
    pen.arc(width / 2, height / 2, width / 2 - 4, 0, Math.PI * 2);
    pen.fill();
  }
  pen.fillStyle = color;
  pen.font = `700 ${size}px Lexend, sans-serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  const lines = String(text).split('\n');
  lines.forEach((line, index) => {
    pen.fillText(line, width / 2, height / 2 + size * (0.05 + 1.12 * (index - (lines.length - 1) / 2)), width * 0.96);
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  textures.set(key, texture);
  return texture;
}

const solid = (color, options) => new MeshStandardMaterial({ color, roughness: 0.45, ...options });
function rounded(width, height, depth, material, radius = 0.06) {
  const mesh = new Mesh(new RoundedBoxGeometry(width, height, depth, 3, radius), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
const sticker = (texture, width, height) => new Mesh(
  new PlaneGeometry(width, height),
  new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
);
const onFloor = (mesh) => {
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
};

/**
 * A memória do computador em 3D. Cada objeto em que se toca tem por cima um botão
 * verdadeiro e transparente, para funcionar com teclado e leitor de ecrã. Sem WebGL,
 * esses botões passam a mostrar o valor e o jogo continua a funcionar.
 */
class Board {
  constructor() {
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(32, 1, 0.1, 200);
    this.layer = h('div', { class: 'hot' });
    this.element = h('div', { class: 'scene' }, this.layer);
    this.tweens = [];
    this.speed = 1;
    this.box = null;
    this.direction = new Vector3(0, 0.62, 1).normalize();
    this.world = new Group();
    this.scene.add(this.world);
    this.build();
    this.clear();
    new ResizeObserver(() => this.fit()).observe(this.element);
  }

  build() {
    try {
      this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      this.element.classList.add('flat');
      return;
    }
    const { renderer, scene } = this;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.toneMapping = NeutralToneMapping;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.addEventListener('webglcontextrestored', () => this.draw());
    this.element.prepend(renderer.domElement);
    scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.6;
    const sun = new DirectionalLight('#fff4e0', 2.2);
    sun.position.set(-6, 14, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {
      left: -14, right: 14, top: 14, bottom: -14,
    });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 5;
    // O chão só recebe sombras: a cor é a do fundo da página, sem costura.
    const floor = onFloor(new Mesh(new PlaneGeometry(120, 120), new ShadowMaterial({ opacity: 0.3 })));
    floor.receiveShadow = true;
    scene.add(sun, floor);
  }

  /** Põe a cena, limpa, dentro de `parent`. */
  mount(parent) {
    this.clear();
    parent.prepend(this.element);
  }

  /** Ecrã estreito: as peças ficam mais juntas para se verem maiores. */
  get narrow() {
    const { clientWidth } = this.element;
    return clientWidth > 0 && clientWidth < 600;
  }

  /** Distância entre células vizinhas da memória. */
  get pitch() {
    return this.narrow ? 1.12 : 1.5;
  }

  /** x da célula `index` numa fila de `length` células centrada no zero. */
  slotX(index, length) {
    return (index - (length - 1) / 2) * this.pitch;
  }

  clear() {
    this.tweens = [];
    this.speed = 1;
    this.world.traverse((item) => {
      if (item.geometry) item.geometry.dispose();
      if (item.material) item.material.dispose();
    });
    this.world.clear();
    this.layer.replaceChildren();
    this.blocks = new Map();
    this.pointers = new Map();
    this.rods = new Map();
    this.light = null;
    this.spots = [];
    this.picked = null;
    this.draw();
  }

  /** Zona que tem de caber no ecrã: { x: [a, b], y: [a, b], z: [a, b] }. */
  frame(box, tilt = 0.62) {
    this.box = box;
    this.direction.set(0, tilt, 1).normalize();
    this.fit();
  }

  fit() {
    const { clientWidth: width, clientHeight: height } = this.element;
    if (!width || !height || !this.box) return;
    const { camera, box } = this;
    if (this.renderer) {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setSize(width, height, false);
    }
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const corners = box.x.flatMap((x) => box.y.flatMap((y) => box.z.map((z) => new Vector3(x, y, z))));
    const middle = ([a, b]) => (a + b) / 2;
    const target = new Vector3(middle(box.x), middle(box.y), middle(box.z));
    const look = (distance) => {
      camera.position.copy(target).addScaledVector(this.direction, distance);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      return corners.map((corner) => corner.clone().project(camera));
    };
    let distance = 60;
    for (let round = 0; round < 4; round += 1) {
      let near = 2;
      let far = 160;
      for (let step = 0; step < 18; step += 1) {
        distance = (near + far) / 2;
        const seen = look(distance);
        const fits = seen.every(({ x }) => Math.abs(x) < 0.97)
          && Math.max(...seen.map(({ y }) => y)) - Math.min(...seen.map(({ y }) => y)) < 1.92;
        if (fits) far = distance;
        else near = distance;
      }
      distance = far;
      const ys = look(distance).map(({ y }) => y);
      const shift = ((Math.max(...ys) + Math.min(...ys)) / 2) * distance * Math.tan((camera.fov * Math.PI) / 360);
      target.addScaledVector(new Vector3(0, 1, 0).applyQuaternion(camera.quaternion), shift);
    }
    look(distance);
    this.draw();
  }

  draw() {
    if (this.waiting) return;
    this.waiting = requestAnimationFrame((now) => {
      this.waiting = 0;
      const passed = Math.min(100, now - (this.last || now)) * this.speed;
      const running = this.tweens;
      this.tweens = [];
      const over = [];
      running.forEach((tween) => {
        tween.time += passed;
        tween.update(Math.min(1, tween.time / tween.ms));
        if (tween.time < tween.ms) this.tweens.push(tween);
        else over.push(tween.done);
      });
      this.last = this.tweens.length ? now : 0;
      this.placeRods();
      if (this.renderer) this.renderer.render(this.scene, this.camera);
      this.placeSpots();
      over.forEach((done) => done());
      if (this.tweens.length) this.draw();
    });
  }

  tween(ms, update) {
    return new Promise((done) => {
      this.tweens.push({
        ms, update, done, time: 0,
      });
      this.draw();
    });
  }

  /** Pausa de leitura. Não resolve se a cena for limpa entretanto. */
  wait(ms) {
    return this.tween(ms, () => {});
  }

  /** Põe um elemento da página por cima da caixa com estes cantos [x, y, z], com pelo menos `least` px. */
  spot(element, corners, least = 0) {
    this.layer.append(element);
    this.spots.push({ element, corners, least });
    this.draw();
  }

  placeSpots() {
    const { clientWidth: width, clientHeight: height } = this.element;
    this.spots.forEach(({ element, corners, least = 0 }) => {
      const points = corners().map((point) => new Vector3(...point).project(this.camera));
      const xs = points.map(({ x }) => ((x + 1) / 2) * width);
      const ys = points.map(({ y }) => ((1 - y) / 2) * height);
      const left = Math.min(...xs);
      const top = Math.min(...ys);
      const wide = Math.max(...xs) - left;
      const tall = Math.max(...ys) - top;
      const [padX, padY] = [Math.max(0, least - wide) / 2, Math.max(0, least - tall) / 2];
      element.style.translate = `${left - padX}px ${top - padY}px`;
      element.style.width = `${wide + padX * 2}px`;
      element.style.height = `${tall + padY * 2}px`;
    });
  }

  /** Célula dourada com o seu endereço. */
  cell(x, z, address) {
    const { narrow, pitch } = this;
    const pad = rounded(pitch * 0.87, 0.1, 1.3, solid(GOLD.color, GOLD), 0.04);
    pad.position.set(x, 0.05, z);
    this.world.add(pad);
    if (address === undefined) return;
    const text = onFloor(sticker(textTexture(address, { size: narrow ? 120 : 92, height: 128 }), 1.3, 0.65));
    text.position.set(x, 0.03, z + 1.02);
    this.world.add(text);
  }

  /** Pista do circuito, por pontos [x, z]. */
  trace(points, color = '#169a6d', width = 0.12) {
    const material = solid(color, { roughness: 0.5 });
    points.slice(1).forEach(([x, z], index) => {
      const [fromX, fromZ] = points[index];
      const length = Math.hypot(x - fromX, z - fromZ);
      const line = new Mesh(new BoxGeometry(length + width, 0.04, width), material);
      line.position.set((x + fromX) / 2, 0.02, (z + fromZ) / 2);
      line.rotation.y = -Math.atan2(z - fromZ, x - fromX);
      line.receiveShadow = true;
      this.world.add(line);
    });
  }

  /** Resto da placa, à volta e atrás da zona de jogo. Fica sempre parado. */
  scenery({ x: [left, right], z: [back] }, chips = []) {
    const gold = solid(GOLD.color, GOLD);
    const via = (x, z) => {
      const ring = new Mesh(new CylinderGeometry(0.17, 0.17, 0.06, 20), gold);
      ring.position.set(x, 0.03, z);
      this.world.add(ring);
    };
    for (let line = 0; line < 9; line += 1) {
      const z = back - 1.3 - line * 1.25;
      const cut = left - 3 + ((line * 37) % 11) * ((right - left + 6) / 11);
      const drop = line % 2 ? 0.6 : -0.6;
      this.trace([[-30, z], [cut - 0.6, z], [cut, z + drop], [cut + 2.2, z + drop]]);
      this.trace([[cut + 4.4, z - drop], [cut + 5, z], [30, z]]);
      via(cut + 2.4, z + drop);
      via(cut + 4.2, z - drop);
    }
    if (this.narrow) return;
    [left - 1.6, right + 1.6].forEach((x, side) => {
      const out = side ? 1 : -1;
      [0, 1, 2].forEach((item) => {
        const can = new Mesh(new CylinderGeometry(0.42, 0.42, 1.1, 32), solid('#c9d6d1', { metalness: 0.7, roughness: 0.25 }));
        const base = rounded(1, 0.18, 1, solid('#1d2422'));
        can.position.set(x + out * (item * 1.5 + 0.3), 0.68, back - 1 - item * 0.5);
        base.position.set(can.position.x, 0.1, can.position.z);
        can.castShadow = true;
        this.world.add(can, base);
      });
      [0, 1, 2, 3].forEach((item) => {
        const part = rounded(0.9, 0.26, 0.42, solid(item % 2 ? '#1d2422' : '#7a4b2a'), 0.04);
        part.position.set(x + out * 0.7, 0.16, back + 1 + item * 0.85);
        this.world.add(part);
        this.trace([[x + out * 0.7, part.position.z], [x + out * 20, part.position.z]]);
        [-0.42, 0.42].forEach((end) => {
          const tip = new Mesh(new BoxGeometry(0.14, 0.3, 0.46), gold);
          tip.position.set(part.position.x + end, 0.16, part.position.z);
          this.world.add(tip);
        });
      });
    });
    chips.forEach((name, index) => this.chip({
      x: (index - (chips.length - 1) / 2) * 6.4, z: back - 3.6, width: 4, depth: 1.9, name, size: 84,
    }));
  }

  chip({
    x, z, width, depth, name, size = 60, leds = [], link,
  }) {
    const group = new Group();
    const body = rounded(width, 0.5, depth, solid('#1d2422', { roughness: 0.65 }));
    body.position.y = 0.33;
    group.add(body);
    const gold = solid(GOLD.color, GOLD);
    const pins = Math.floor((width - 0.3) / 0.36);
    for (let pin = 0; pin < pins; pin += 1) {
      [-1, 1].forEach((side) => {
        const leg = new Mesh(new BoxGeometry(0.15, 0.14, 0.32), gold);
        leg.position.set((pin - (pins - 1) / 2) * 0.36, 0.09, side * (depth / 2 + 0.12));
        leg.castShadow = true;
        group.add(leg);
      });
    }
    const label = onFloor(sticker(
      textTexture(name, { size, width: 512, height: Math.round((512 * depth) / width) }),
      width * 0.94,
      depth * 0.94,
    ));
    label.position.set(0, 0.6, leds.length ? -0.14 : 0);
    group.add(label);
    leds.forEach((status, index) => {
      const lamp = new Mesh(new CylinderGeometry(0.1, 0.1, 0.08, 20), new MeshBasicMaterial({ color: LEDS[status] }));
      lamp.position.set((index - (leds.length - 1) / 2) * 0.32, 0.62, depth / 2 - 0.24);
      group.add(lamp);
    });
    group.position.set(x, 0, z);
    this.world.add(group);
    if (!link) return;
    const rise = (height) => this.tween(calm.matches ? 1 : 140, (t) => {
      group.position.y += (height - group.position.y) * t;
    });
    ['pointerenter', 'focus'].forEach((type) => link.addEventListener(type, () => rise(0.3)));
    ['pointerleave', 'blur'].forEach((type) => link.addEventListener(type, () => rise(0)));
    this.spot(link, () => [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [0, 0.6].map(
      (y) => [x + (a * width) / 2, y, z + (b * depth) / 2],
    ))));
  }

  /** Bloco com um valor; a altura é o valor. */
  block(id, value, { x, y = 0, z = 0 }, { rise = 0.22, height = 0.6 + value * rise, ghost = false } = {}) {
    const tint = ghost ? 'pivot' : 'base';
    const material = solid(TINTS[tint], { roughness: 0.2, transparent: ghost, opacity: ghost ? 0.7 : 1 });
    const body = rounded(1, height, 1, material, 0.12);
    body.castShadow = !ghost;
    body.position.y = height / 2 + 0.1;
    const number = sticker(textTexture(value, { color: '#08372a', size: ghost ? 230 : 170 }), 0.84, 0.84);
    number.position.set(0, height - (height > 1 ? 0.34 : 0.4), 0.51);
    const group = new Group();
    group.add(body, number);
    group.position.set(x, y, z);
    this.world.add(group);
    const button = h('button', { type: 'button', class: 'spot', 'data-value': value }, h('span', {}, String(value)));
    button.disabled = true;
    const reach = Math.min(0.72, this.pitch / 2);
    const block = {
      id, value, height, group, material, button, tint,
    };
    button.addEventListener('click', () => {
      const answer = this.picked;
      this.picked = null;
      if (answer) answer(id);
    });
    const hover = (on) => {
      if (on && button.disabled) return;
      material.emissive.set(on ? '#2c6b4e' : '#000000');
      this.draw();
    };
    ['pointerenter', 'focus'].forEach((type) => button.addEventListener(type, () => hover(true)));
    ['pointerleave', 'blur'].forEach((type) => button.addEventListener(type, () => hover(false)));
    this.blocks.set(id, block);
    this.spot(button, () => {
      const { x: px, y: py, z: pz } = group.position;
      return [-reach, reach].flatMap((dx) => [0, height + 0.1].map((dy) => [px + dx, py + dy, pz + 0.5]));
    }, 44);
  }

  /** Sinal gravado na base de um bloco, para o grupo não depender só da cor. */
  sign(id, text) {
    const { group, button, mark } = this.blocks.get(id);
    if (mark) return;
    const plate = sticker(textTexture(text, { color: '#04261b', size: 230 }), 0.62, 0.62);
    plate.renderOrder = 1;
    plate.position.set(0, 0.42, 0.52);
    group.add(plate);
    button.dataset.sign = text;
    this.blocks.get(id).mark = plate;
    this.draw();
  }

  /** Tira um bloco da cena. */
  async remove(id) {
    const { group, button } = this.blocks.get(id);
    this.blocks.delete(id);
    this.spots = this.spots.filter(({ element }) => element !== button);
    button.remove();
    await this.tween(calm.matches ? 1 : 220, (t) => group.scale.setScalar(1 - t * 0.98));
    group.removeFromParent();
  }

  /** Etiqueta redonda no canto de um bloco, ou nada com ''. */
  note(id, text, color = '#ffffff') {
    const block = this.blocks.get(id);
    if (block.note) block.note.removeFromParent();
    block.note = null;
    if (text) {
      block.note = sticker(textTexture(text, { color, size: 130, disc: '#04261b' }), 0.56, 0.56);
      block.note.position.set(0.5, block.height + 0.06, 0.56);
      block.group.add(block.note);
    }
    this.draw();
  }

  /** Ramos de uma árvore: pares [filho, pai]. Um ramo que muda de pai desliza até ao novo. */
  branches(pairs) {
    const wanted = new Map(pairs);
    this.rods.forEach(({ mesh }, child) => {
      if (wanted.has(child)) return;
      mesh.removeFromParent();
      this.rods.delete(child);
    });
    wanted.forEach((parent, child) => {
      const old = this.rods.get(child);
      if (old && old.parent === parent) return;
      const rod = old || { mesh: new Mesh(new CylinderGeometry(0.08, 0.08, 1, 16), solid(GOLD.color, GOLD)) };
      rod.from = old ? old.end.clone() : this.blocks.get(child).group.position.clone();
      rod.end = rod.from.clone();
      Object.assign(rod, { parent, grown: 0 });
      if (!old) {
        rod.mesh.castShadow = true;
        this.rods.set(child, rod);
        this.world.add(rod.mesh);
      }
      this.tween(calm.matches ? 1 : 520, (t) => { rod.grown = ease(t); });
    });
    this.draw();
  }

  /** Acende ou apaga o ramo que liga este nó ao pai. */
  lit(child, on) {
    const rod = this.rods.get(child);
    if (!rod) return;
    rod.mesh.material.emissive.set(on ? '#ffb000' : '#000000');
    this.draw();
  }

  placeRods() {
    const up = new Vector3(0, 1, 0);
    this.rods.forEach((rod, child) => {
      if (!this.blocks.has(child) || !this.blocks.has(rod.parent)) return;
      const start = this.blocks.get(child).group.position;
      rod.end.lerpVectors(rod.from, this.blocks.get(rod.parent).group.position, rod.grown);
      const line = rod.end.clone().sub(start);
      const length = Math.max(0.01, line.length());
      rod.mesh.position.copy(start).addScaledVector(line, 0.5);
      rod.mesh.position.y += 0.6;
      rod.mesh.quaternion.setFromUnitVectors(up, line.divideScalar(length));
      rod.mesh.scale.set(1, length, 1);
    });
  }

  /** Luz que percorre a árvore. */
  spark({ x, y, z = 0.9 }, ms = 320) {
    if (!this.light) {
      this.light = new Mesh(new SphereGeometry(0.2, 24, 16), new MeshBasicMaterial({ color: '#ffd35c' }));
      this.light.position.set(x, y, z);
      this.world.add(this.light);
      this.draw();
      return Promise.resolve();
    }
    const from = this.light.position.clone();
    const to = new Vector3(x, y, z);
    return this.tween(calm.matches ? 1 : ms, (t) => this.light.position.lerpVectors(from, to, ease(t)));
  }

  label(id, text) {
    this.blocks.get(id).button.setAttribute('aria-label', text);
  }

  /** Espera que o jogador toque num destes blocos. */
  pick(ids = [...this.blocks.keys()]) {
    this.blocks.forEach(({ button }, id) => { button.disabled = !ids.includes(id); });
    return new Promise((resolve) => { this.picked = resolve; });
  }

  stopPicking() {
    this.picked = null;
    this.blocks.forEach(({ button }) => { button.disabled = true; });
  }

  focus(id) {
    this.blocks.get(id).button.focus({ preventScroll: true });
  }

  tint(id, name) {
    const block = this.blocks.get(id);
    if (block.tint === name) return;
    block.tint = name;
    block.button.dataset.tint = name;
    const from = block.material.color.clone();
    const to = new Color(TINTS[name]);
    this.tween(calm.matches ? 1 : 260, (t) => block.material.color.copy(from).lerp(to, t));
  }

  /** Leva o bloco até { x, y, z } num arco com a altura `lift` e o desvio `out` para a frente. */
  move(id, to, { ms = 520, lift = 0, out = 0 } = {}) {
    const { group } = this.blocks.get(id);
    const from = group.position.clone();
    const end = new Vector3(to.x ?? from.x, to.y ?? 0, to.z ?? from.z);
    return this.tween(calm.matches ? 1 : ms, (t) => {
      group.position.lerpVectors(from, end, ease(t));
      const arc = Math.sin(ease(t) * Math.PI);
      group.position.y += arc * lift;
      group.position.z += arc * out;
    });
  }

  /** Troca dois blocos: o primeiro passa por cima, o segundo pela frente. */
  swap(first, second, ms = 720) {
    if (first === second) return this.move(first, {}, { ms: ms * 0.6, lift: 0.8 });
    const place = (id) => this.blocks.get(id).group.position.clone().setY(0);
    const [a, b] = [place(first), place(second)];
    const tall = this.blocks.get(second).height;
    return Promise.all([
      this.move(first, b, { ms, lift: tall + 0.5 }),
      this.move(second, a, { ms, out: 1.3 }),
    ]);
  }

  shake(id) {
    const { group } = this.blocks.get(id);
    const { x } = group.position;
    return this.tween(calm.matches ? 1 : 320, (t) => {
      group.position.x = x + Math.sin(t * Math.PI * 5) * 0.12 * (1 - t);
    });
  }

  /** Ponteiro: um feixe de luz sobre a célula, com o nome no chão. */
  pointer(name, x, { z = 0, color = '#ffffff', side = 0 } = {}) {
    let beam = this.pointers.get(name);
    if (!beam) {
      beam = new Group();
      const light = new Mesh(
        new CylinderGeometry(this.pitch * 0.41, this.pitch * 0.46, 4.4, 32, 1, true),
        new MeshBasicMaterial({
          color, transparent: true, opacity: 0.2, side: DoubleSide, depthWrite: false,
        }),
      );
      light.position.y = 2.2;
      const arrow = new Mesh(new ConeGeometry(0.2, 0.36, 24), new MeshBasicMaterial({ color }));
      arrow.position.set(side * 0.36, 0.2, 1.75);
      arrow.rotation.x = -0.5;
      const letter = onFloor(sticker(textTexture(name, { color, size: 190 }), 0.8, 0.8));
      letter.position.set(side * 0.36, 0.05, 2.35);
      beam.add(light, arrow, letter);
      beam.position.set(x, 0, z);
      this.pointers.set(name, beam);
      this.world.add(beam);
      this.draw();
      return Promise.resolve();
    }
    const from = beam.position.x;
    return this.tween(calm.matches ? 1 : 260, (t) => { beam.position.x = from + (x - from) * ease(t); });
  }

  /** Conjunto de barras finas para a corrida. Devolve show(array, { hot, color }). */
  bars({
    x, z, width, count, height,
  }) {
    const step = width / count;
    const mesh = new InstancedMesh(new BoxGeometry(step * 0.8, 1, 0.5), solid('#ffffff', { roughness: 0.3 }), count);
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    this.world.add(mesh);
    const matrix = new Matrix4();
    const color = new Color();
    return (array, { hot = [], tint = 'base' } = {}) => {
      array.forEach((value, index) => {
        const size = (value / count) * height;
        matrix.makeScale(1, size, 1).setPosition(x + (index + 0.5) * step - width / 2, size / 2, z);
        mesh.setMatrixAt(index, matrix);
        mesh.setColorAt(index, color.set(hot.includes(value) ? TINTS.bad : TINTS[tint]));
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      this.draw();
    };
  }
}

let board = null;

/** Há uma só cena, que passa de ecrã em ecrã: os navegadores limitam os contextos WebGL. */
export async function getBoard() {
  if (!board) {
    const font = document.fonts.load('700 40px Lexend').catch(() => {});
    await Promise.race([font, new Promise((resolve) => { setTimeout(resolve, 1500); })]);
    board = board || new Board();
  }
  return board;
}
