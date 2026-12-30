import {
  AdditiveBlending, BackSide, BoxGeometry, CanvasTexture,
  CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight,
  Fog, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, RingGeometry, Scene,
  SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { h } from '../ui/dom';
import {
  COLORS, Kit, beamTexture, boardFloor, capacitor, coil, glowTexture, processor, ramStick, resistor,
  skyTexture,
} from './kit';
import { Snapshot } from './snapshot';

const TINTS = {
  base: '#ffffff', low: '#55dff0', high: '#ff8fc8', pivot: '#d2f24a', bad: '#ff5a4e', wait: '#9db6f2', off: '#5f78c0',
};
const WHITE = new Color('#ffffff');
const LEDS = {
  novo: '#7d87a6', visto: '#e6edff', praticado: '#55dff0', dominado: '#d2f24a',
};
const GOLD = { color: COLORS.gold, metalness: 0.9, roughness: 0.12 };
/** Cor do fundo atrás da placa, igual à do CSS (--noite). */
const NIGHT = '#070b26';
/** Teto de pontos por imagem, para ecrãs grandes de alta densidade. */
const MOST_PIXELS = 3.2e6;
/** Camada das luzes que correm: desenha-se à parte da cena parada. */
const LIGHTS = 1;
const STILL_KEY = 'proximo-passo:luzes-paradas';
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
/** Horizontal de um salto: arranca e trava com menos força do que `ease`, para o arco ser redondo. */
const glide = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
/** Passa um pouco do sítio e volta. */
const spring = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
/** Parte inicial de um salto, em que o bloco se agacha para ganhar balanço. */
const CROUCH = 0.16;

const textures = new Map();
export function textTexture(text, {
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

export const solid = (color, options) => new MeshStandardMaterial({ color, roughness: 0.45, ...options });
/** Plástico moldado e envernizado, como as caixas dos computadores de 1999. */
export const gel = (color, options) => new MeshPhysicalMaterial({
  color, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, ...options,
});
export function rounded(width, height, depth, material, radius = 0.06) {
  const mesh = new Mesh(new RoundedBoxGeometry(width, height, depth, 3, radius), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
export const sticker = (texture, width, height) => new Mesh(
  new PlaneGeometry(width, height),
  new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
);
export const onFloor = (mesh) => {
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
};

/** O que o cromado reflete: céu, horizonte e duas janelas de luz. */
function reflections() {
  const room = new Scene();
  room.add(new Mesh(new SphereGeometry(40, 48, 32), new MeshBasicMaterial({ map: skyTexture(), side: BackSide })));
  [[-14, 16, 10], [16, 12, -8]].forEach(([x, y, z]) => {
    const lamp = new Mesh(new PlaneGeometry(12, 5), new MeshBasicMaterial({ color: new Color(4, 4, 4) }));
    lamp.position.set(x, y, z);
    lamp.lookAt(0, 0, 0);
    room.add(lamp);
  });
  return room;
}

/**
 * A memória do computador em 3D. Cada objeto em que se toca tem por cima um botão
 * verdadeiro e transparente, para funcionar com teclado e leitor de ecrã. Sem WebGL,
 * esses botões passam a mostrar o valor e o jogo continua a funcionar.
 */
class Board {
  constructor() {
    // Rascunhos reaproveitados em cada imagem, para não encher a memória de objetos.
    this.draft = {
      point: new Vector3(),
      one: new Vector3(1, 1, 1),
      up: new Vector3(0, 1, 0),
      turn: new Quaternion(),
      matrix: new Matrix4(),
      flat: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2),
    };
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
    this.kit = new Kit();
    this.routes = [];
    this.clock = 0;
    this.quality = 1;
    this.pace = [];
    this.build();
    this.clear();
    new ResizeObserver(() => this.fit()).observe(this.element);
    new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.schedule();
    }).observe(this.element);
    calm.addEventListener('change', () => this.draw());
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
    scene.environment = new PMREMGenerator(renderer).fromScene(reflections(), 0.01).texture;
    scene.environmentIntensity = 0.8;
    scene.fog = new Fog(NIGHT, 30, 60);
    // Luz principal quente, da esquerda, e um contraluz frio que recorta os blocos do fundo.
    const sun = new DirectionalLight('#ffffff', 2.1);
    sun.position.set(-7, 13, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 5;
    this.sun = sun;
    const rim = new DirectionalLight('#8fe4ff', 1);
    rim.position.set(8, 6, -12);
    this.rim = rim;
    this.floor = boardFloor();
    scene.add(sun, rim, this.floor);
    this.glow = glowTexture();
    this.beam = beamTexture();
    // As sombras só se refazem quando alguma peça se mexe, não a cada passagem das luzes.
    renderer.shadowMap.autoUpdate = false;
    this.snapshot = new Snapshot();
    this.lights();
  }

  /** Dados a correr nas pistas, com um botão para os parar. */
  lights() {
    try {
      this.still = localStorage.getItem(STILL_KEY) === '1';
    } catch {
      this.still = false;
    }
    const button = h('button', { type: 'button', class: 'still' });
    const name = () => {
      const text = this.still ? 'Ligar as luzes do cenário' : 'Parar as luzes do cenário';
      button.setAttribute('aria-label', text);
      button.title = text;
      button.classList.toggle('off', this.still);
    };
    button.addEventListener('click', () => {
      this.still = !this.still;
      try {
        localStorage.setItem(STILL_KEY, this.still ? '1' : '0');
      } catch {
        // Sem armazenamento, a escolha dura até fechar a página.
      }
      name();
      this.draw();
    });
    name();
    this.element.append(button);
  }

  get alive() {
    return Boolean(this.renderer && this.pulses && this.visible && !this.still && !calm.matches);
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
    return this.narrow || this.tight ? 1.12 : 1.5;
  }

  /** x da célula `index` numa fila de `length` células centrada no zero. */
  slotX(index, length) {
    return (index - (length - 1) / 2) * this.pitch;
  }

  clear() {
    if (this.leave) this.leave();
    /** Voz do nível, com note(id) para cada bloco que pousa. Sem ela, a cena é muda. */
    this.sound = null;
    this.slot = null;
    if (this.floor) this.floor.visible = true;
    this.tight = false;
    this.tweens = [];
    this.speed = 1;
    this.world.traverse((item) => {
      if (item.geometry) item.geometry.dispose();
      if (item.material && !item.material.userData.keep) item.material.dispose();
      if (item.isInstancedMesh) item.dispose();
    });
    this.kit = new Kit();
    this.routes = [];
    this.pulses = null;
    this.world.clear();
    this.layer.replaceChildren();
    this.blocks = new Map();
    this.pointers = new Map();
    this.rods = new Map();
    this.light = null;
    this.spots = [];
    this.picked = null;
    this.arriving = 0;
    this.draw();
  }

  /** Zona que tem de caber no ecrã: { x: [a, b], y: [a, b], z: [a, b] }. */
  frame(box, tilt = 0.62) {
    this.box = box;
    this.direction.set(0, tilt, 1).normalize();
    if (this.sun) {
      const reach = Math.max(9, (box.x[1] - box.x[0]) / 2 + 4);
      Object.assign(this.sun.shadow.camera, {
        left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 40,
      });
      this.sun.shadow.camera.updateProjectionMatrix();
    }
    this.fit();
  }

  fit() {
    const { clientWidth: width, clientHeight: height } = this.element;
    Object.assign(this, { width, height });
    if (!width || !height || !this.box) return;
    const { camera, box } = this;
    if (this.renderer) {
      const crisp = Math.min(window.devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (width * height)));
      this.renderer.setPixelRatio(Math.max(1, crisp * this.quality));
      this.renderer.setSize(width, height, false);
    }
    // A cena pode ocupar a página toda e enquadrar as peças só numa parte dela, a `slot`.
    const area = {
      left: 0, top: 0, width, height,
    };
    if (this.slot && this.slot.isConnected) {
      const [all, part] = [this.element.getBoundingClientRect(), this.slot.getBoundingClientRect()];
      Object.assign(area, {
        left: part.left - all.left, top: part.top - all.top, width: part.width, height: part.height,
      });
    }
    camera.clearViewOffset();
    camera.aspect = area.width / area.height;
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
    this.pose = { position: camera.position.clone(), target: target.clone() };
    camera.setViewOffset(area.width, area.height, -area.left, -area.top, width, height);
    this.draw();
  }

  /**
   * Entrada de cinema: a câmara parte rente à placa, às escuras, e sobe até ao enquadramento
   * final enquanto as luzes se ligam. Qualquer toque ou tecla salta para o fim.
   */
  async flyIn({ from, over, look }, ms = 5200) {
    if (!this.renderer || calm.matches) return;
    const {
      camera, sun, rim, scene,
    } = this;
    const [start, bend, first] = [from, over, look].map((point) => new Vector3(...point));
    const [a, b] = [new Vector3(), new Vector3()];
    const [day, edge, air] = [sun.intensity, rim.intensity, scene.environmentIntensity];
    const skip = () => this.tweens.forEach((tween) => Object.assign(tween, { time: tween.ms }));
    const events = ['pointerdown', 'keydown', 'wheel'];
    events.forEach((type) => window.addEventListener(type, skip, { passive: true }));
    this.leave = () => {
      events.forEach((type) => window.removeEventListener(type, skip));
      sun.intensity = day;
      rim.intensity = edge;
      scene.environmentIntensity = air;
      this.leave = null;
    };
    await this.tween(ms, (t) => {
      const { position, target } = this.pose;
      const at = t * t * t * (t * (t * 6 - 15) + 10);
      a.lerpVectors(start, bend, at);
      b.lerpVectors(bend, position, at);
      camera.position.lerpVectors(a, b, at);
      camera.lookAt(a.lerpVectors(first, target, Math.min(1, at * 1.25)));
      camera.updateMatrixWorld();
      const power = Math.min(1, t * 1.5) ** 2;
      sun.intensity = day * (0.06 + 0.94 * power);
      rim.intensity = edge * (0.25 + 0.75 * power);
      scene.environmentIntensity = air * (0.12 + 0.88 * power);
    });
    if (this.leave) this.leave();
  }

  /** Pede um fotograma completo: peças, sombras e botões. */
  draw() {
    this.dirty = true;
    this.schedule();
  }

  schedule() {
    if (this.waiting || !(this.dirty || this.tweens.length || this.alive)) return;
    this.waiting = requestAnimationFrame((now) => this.paint(now));
  }

  paint(now) {
    this.waiting = 0;
    const full = this.dirty || this.tweens.some(({ quiet }) => !quiet);
    // Só com as luzes a correr, 60 imagens por segundo chegam, mesmo em ecrãs de 120.
    if (!full && now - this.shown < 13) {
      this.schedule();
      return;
    }
    const gap = Math.min(100, now - (this.shown || now));
    this.shown = now;
    this.dirty = false;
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
    if (this.last && full) this.watchSpeed(now - this.last);
    this.last = this.tweens.length ? now : 0;
    if (!this.kit.empty) this.settle();
    if (full) this.placeRods();
    this.runPulses(gap);
    if (this.renderer) this.render(full);
    if (full) this.placeSpots();
    over.forEach((done) => done());
    this.schedule();
  }

  render(full) {
    const { renderer, scene, camera } = this;
    if (full) {
      camera.layers.enable(LIGHTS);
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      this.taken = false;
      return;
    }
    if (!this.taken) {
      camera.layers.set(0);
      renderer.render(scene, camera);
      this.snapshot.take(renderer, scene, camera);
      this.taken = true;
    }
    this.snapshot.show(renderer);
    camera.layers.set(LIGHTS);
    renderer.autoClear = false;
    renderer.render(scene, camera);
    renderer.autoClear = true;
    camera.layers.set(0);
  }

  /** Se o aparelho não acompanha as animações, baixa a resolução, no máximo duas vezes. */
  watchSpeed(ms) {
    if (this.settled || ms > 250) return;
    this.pace.push(ms);
    if (this.pace.length < 40) return;
    const average = this.pace.reduce((sum, item) => sum + item, 0) / this.pace.length;
    this.pace = [];
    const helped = !this.before || average < this.before * 0.9;
    if (average < 24 || !helped || this.quality < 0.6) {
      // Se baixar não ajudou, o limite é outro: volta a nitidez.
      if (!helped) this.quality = 1;
      this.settled = this.quality < 1 || !helped;
      if (!helped) this.fit();
      return;
    }
    this.before = average;
    this.quality *= 0.75;
    this.fit();
  }

  /** Junta as peças paradas em poucas malhas e prepara as luzes que correm nas pistas. */
  settle() {
    this.world.add(...this.kit.build());
    if (!this.glow || this.pulses) return;
    const long = this.routes.filter(({ length }) => length > 5);
    const count = Math.min(long.length, this.narrow ? 8 : 16);
    if (!count) return;
    const mesh = new InstancedMesh(new PlaneGeometry(2.6, 0.7), new MeshBasicMaterial({
      map: this.glow, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false,
    }), count);
    mesh.frustumCulled = false;
    mesh.renderOrder = -1;
    mesh.layers.set(LIGHTS);
    this.world.add(mesh);
    const runs = Array.from({ length: count }, (_, index) => ({
      ...long[Math.floor((index * long.length) / count)], speed: 2.6 + ((index * 7) % 5) * 0.5, start: index * 7.3,
    }));
    runs.forEach((_, index) => mesh.setColorAt(index, new Color(index % 4 ? '#6fe8ff' : '#d2f24a')));
    this.pulses = { mesh, runs };
  }

  runPulses(gap) {
    if (!this.pulses) return;
    const { mesh, runs } = this.pulses;
    mesh.visible = this.alive;
    if (!mesh.visible) return;
    this.clock += gap / 1000;
    const {
      point, one, up, turn, matrix, flat,
    } = this.draft;
    runs.forEach(({
      legs, length, speed, start,
    }, index) => {
      let left = (this.clock * speed + start) % length;
      const leg = legs.find((item) => {
        if (left <= item.length) return true;
        left -= item.length;
        return false;
      }) || legs.at(-1);
      turn.setFromAxisAngle(up, leg.angle).multiply(flat);
      matrix.compose(point.set(leg.x + leg.dx * left, 0.07, leg.z + leg.dz * left), turn, one);
      mesh.setMatrixAt(index, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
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
    // Não mexe em nada na cena: durante a pausa, a placa não precisa de se redesenhar.
    return new Promise((done) => {
      this.tweens.push({
        ms, done, time: 0, quiet: true, update: () => {},
      });
      this.schedule();
    });
  }

  /** Põe um elemento da página por cima da caixa com estes cantos [x, y, z], com pelo menos `least` px. */
  spot(element, corners, least = 0) {
    this.layer.append(element);
    this.spots.push({ element, corners, least });
    this.draw();
  }

  placeSpots() {
    const { width, height, camera } = this;
    const { point } = this.draft;
    this.spots.forEach((spot) => {
      const { element, corners, least = 0 } = spot;
      let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
      corners().forEach((corner) => {
        point.set(...corner).project(camera);
        const [x, y] = [((point.x + 1) / 2) * width, ((1 - point.y) / 2) * height];
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      });
      const [padX, padY] = [Math.max(0, least - right + left) / 2, Math.max(0, least - bottom + top) / 2];
      const size = [right - left + padX * 2, bottom - top + padY * 2];
      const place = [left - padX, top - padY, ...size].map((n) => n.toFixed(1));
      // Só mexe na página quando o botão mudou mesmo de sítio.
      if (spot.place === place.join()) return;
      spot.place = place.join();
      element.style.translate = `${place[0]}px ${place[1]}px`;
      element.style.width = `${place[2]}px`;
      element.style.height = `${place[3]}px`;
    });
  }

  /** Célula dourada com o seu endereço. */
  cell(x, z, address) {
    const { narrow, pitch } = this;
    this.kit.slab('matte', COLORS.dark, [pitch * 0.95, 0.09, 1.42], [x, 0.045, z], 0.03);
    this.kit.slab('metal', COLORS.gold, [pitch * 0.82, 0.08, 1.22], [x, 0.08, z], 0.03);
    this.draw();
    if (address === undefined) return;
    const text = onFloor(sticker(textTexture(address, { size: narrow ? 120 : 92, height: 128 }), 1.3, 0.65));
    text.position.set(x, 0.03, z + 1.02);
    this.world.add(text);
  }

  /** Pista do circuito, por pontos [x, z]. */
  trace(points, color = COLORS.trace, width = 0.1) {
    const legs = points.slice(1).map(([x, z], index) => {
      const [fromX, fromZ] = points[index];
      const length = Math.hypot(x - fromX, z - fromZ);
      const angle = -Math.atan2(z - fromZ, x - fromX);
      const middle = [(x + fromX) / 2, 0.02, (z + fromZ) / 2];
      this.kit.box('matte', color, [length + width * 0.6, 0.04, width], middle, [0, angle, 0]);
      return {
        x: fromX, z: fromZ, dx: (x - fromX) / length, dz: (z - fromZ) / length, length, angle,
      };
    });
    this.routes.push({ legs, length: legs.reduce((sum, { length }) => sum + length, 0) });
    this.draw();
  }

  /**
   * Resto da placa, à volta e atrás da zona de jogo: processador, módulos de memória e
   * componentes. `open` deixa o fundo livre e afasta as peças grandes para os lados.
   */
  scenery({ x: [left, right], z: [back] }, { open = false } = {}) {
    const { kit, narrow } = this;
    const via = (x, z) => {
      kit.tube('metal', COLORS.gold, 0.17, 0.06, [x, 0.03, z], 18);
      kit.tube('matte', COLORS.dark, 0.08, 0.07, [x, 0.03, z], 12);
    };
    for (let line = 0; line < 9; line += 1) {
      const z = back - 1.3 - line * 1.25;
      const cut = left - 3 + ((line * 37) % 11) * ((right - left + 6) / 11);
      const drop = line % 2 ? 0.6 : -0.6;
      this.trace([[-24, z], [cut - 0.6, z], [cut, z + drop], [cut + 2.2, z + drop]]);
      this.trace([[24, z], [cut + 5, z], [cut + 4.4, z - drop], [cut + 4.2, z - drop]]);
      via(cut + 2.4, z + drop);
      via(cut + 4.2, z - drop);
    }
    const half = (right - left) / 2;
    const middle = (left + right) / 2;
    const away = open ? half + 4.4 : half * 0.52;
    const far = back - (open ? 1.5 : 4);
    if (!(open && narrow)) {
      processor(kit, middle - away, far - 0.4, narrow ? 3 : 3.6);
      [0, 1, 2].forEach((item) => ramStick(kit, middle + away, far + 0.8 - item * 1.25, narrow ? 3 : 4.4));
    }
    if (narrow) return;
    [left - 1.7, right + 1.7].forEach((x, side) => {
      const out = side ? 1 : -1;
      if (!open) {
        [0, 1, 2].forEach((item) => {
          capacitor(kit, x + out * (item * 1.25 + 0.4), back - 0.9 - item * 0.7, 0.42, 1.15 - item * 0.12);
        });
        coil(kit, x + out * 1.1, back + 1.1);
      }
      [0, 1, 2, 3].forEach((item) => {
        const z = back + (open ? 1.6 : 2.4) + item * 0.8;
        resistor(kit, x + out * 0.8, z, item % 2 ? COLORS.dark : '#ff7a3c');
        this.trace([[x + out * 1.3, z], [x + out * 12, z]]);
      });
    });
  }

  /**
   * Estação da página inicial: um disco de circuito com aro cromado, a flutuar no espaço.
   * Tapa o chão infinito dos níveis, para se ver o céu à volta.
   */
  station({ x: [left, right], z: [back, front] }) {
    if (!this.renderer) return;
    const { kit, narrow } = this;
    const [x, z] = [(left + right) / 2, (back + front) / 2];
    const radius = Math.hypot(right - left, front - back) / 2 + 0.5;
    this.floor.visible = false;
    if (!this.disc) {
      this.disc = ['map', 'roughnessMap'].map((name) => {
        const copy = this.floor.material[name].clone();
        copy.repeat.setScalar(radius / 7.5);
        return copy;
      });
    }
    const [map, roughnessMap] = this.disc;
    const top = onFloor(new Mesh(new CircleGeometry(radius, 96), new MeshStandardMaterial({
      color: '#dfe6ff', map, roughnessMap, metalness: 0.15,
    })));
    top.position.set(x, 0, z);
    top.receiveShadow = true;
    this.world.add(top);
    const ring = (size, tube, height, tilt = 0) => kit.add('metal', new TorusGeometry(size, tube, 16, 180), '#ffffff', [
      x, height, z,
    ], [Math.PI / 2 + tilt, 0, 0]);
    kit.tube('metal', '#8fa3d8', radius, 0.5, [x, -0.27, z], 96);
    kit.tube('matte', '#17246b', radius * 0.8, 0.9, [x, -0.9, z], 64);
    ring(radius + 0.1, 0.24, -0.06);
    ring(radius - 0.75, 0.035, 0.03);
    if (!narrow) {
      // Órbita inclinada, com um satélite.
      const [orbit, tilt, turn] = [radius + 1, 0.16, -0.55];
      ring(orbit, 0.045, 0.3, tilt);
      kit.add('metal', new SphereGeometry(0.34, 32, 20), '#ffffff', [
        x + Math.cos(turn) * orbit,
        0.3 - Math.sin(turn) * orbit * Math.sin(tilt),
        z + Math.sin(turn) * orbit * Math.cos(tilt),
      ]);
    }
    // Luzes a dar a volta ao aro.
    const steps = 60;
    const lane = radius - 0.42;
    const at = (step) => {
      const turn = (step / steps) * Math.PI * 2;
      return [x + Math.cos(turn) * lane, z + Math.sin(turn) * lane];
    };
    const legs = Array.from({ length: steps }, (_, step) => {
      const [[fromX, fromZ], [toX, toZ]] = [at(step), at(step + 1)];
      const length = Math.hypot(toX - fromX, toZ - fromZ);
      return {
        x: fromX,
        z: fromZ,
        dx: (toX - fromX) / length,
        dz: (toZ - fromZ) / length,
        length,
        angle: -Math.atan2(toZ - fromZ, toX - fromX),
      };
    });
    const length = legs.reduce((sum, leg) => sum + leg.length, 0);
    for (let run = 0; run < 5; run += 1) this.routes.push({ legs, length });
    if (narrow) return;
    ramStick(kit, x, back - 1.3, 5);
    [-1, 1].forEach((side) => {
      [0, 1, 2].forEach((item) => {
        capacitor(kit, x + side * (radius - 1.45), z - 1.3 + item * 1.15, 0.4, 1.25 - item * 0.2);
      });
      coil(kit, x + side * 4.3, front - 0.9);
      resistor(kit, x + side * 3.1, front - 0.3);
      resistor(kit, x + side * 3.1, front - 1.2, '#ff7a3c');
    });
  }

  chip({
    x, z, width, depth, name, size = 60, leds = [], tag, link, landing,
  }) {
    const group = new Group();
    const body = rounded(width, 0.5, depth, solid('#f4f7ff', { metalness: 1, roughness: 0.1 }), 0.16);
    body.position.y = 0.33;
    const plate = rounded(width - 0.22, 0.1, depth - 0.18, gel('#101a4e'), 0.05);
    plate.position.y = 0.543;
    group.add(body, plate);
    const parts = new Kit();
    const pins = Math.floor((width - 0.3) / 0.36);
    for (let pin = 0; pin < pins; pin += 1) {
      [-1, 1].forEach((side) => {
        const at = (pin - (pins - 1) / 2) * 0.36;
        parts.box('metal', COLORS.gold, [0.15, 0.24, 0.12], [at, 0.2, side * (depth / 2 + 0.04)]);
        parts.box('metal', COLORS.gold, [0.15, 0.06, 0.26], [at, 0.06, side * (depth / 2 + 0.2)]);
      });
    }
    const label = onFloor(sticker(
      textTexture(name, { size, width: 512, height: Math.round((512 * depth) / width) }),
      width * 0.88,
      depth * 0.88,
    ));
    label.position.set(0, 0.6, leds.length ? -0.14 : 0);
    group.add(label);
    leds.forEach((status, index) => {
      const at = tag ? -0.62 : (index - (leds.length - 1) / 2) * 0.34;
      parts.tube('light', LEDS[status], 0.1, 0.08, [at, 0.62, depth / 2 - 0.24], 20);
      if (status === 'novo') return;
      const halo = onFloor(new Mesh(new PlaneGeometry(0.62, 0.62), new MeshBasicMaterial({
        map: this.glow, color: LEDS[status], transparent: true, depthWrite: false, blending: AdditiveBlending,
      })));
      halo.position.set(at, 0.68, depth / 2 - 0.24);
      group.add(halo);
    });
    if (tag) {
      const text = onFloor(sticker(textTexture(tag, {
        color: '#b6c4ee', size: 84, width: 512, height: 128,
      }), 1.4, 0.35));
      text.position.set(0.22, 0.6, depth / 2 - 0.24);
      group.add(text);
    }
    // Entalhe que marca o pino 1, como nos chips verdadeiros.
    parts.tube('matte', '#070b26', 0.09, 0.02, [-width / 2 + 0.22, 0.585, -depth / 2 + 0.22], 18);
    group.add(...parts.build());
    group.position.set(x, 0, z);
    this.world.add(group);
    if (landing !== undefined && !calm.matches && this.renderer) this.land(group, landing);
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
    const material = gel(TINTS[tint], { transparent: ghost, opacity: ghost ? 0.7 : 1 });
    const body = rounded(1, height, 1, material, 0.12);
    body.castShadow = !ghost;
    body.position.y = height / 2 + 0.1;
    const number = sticker(textTexture(value, { color: '#0a1036', size: ghost ? 230 : 170 }), 0.84, 0.84);
    number.position.set(0, height - (height > 1 ? 0.34 : 0.4), 0.51);
    const reach = Math.min(0.72, this.pitch / 2);
    this.piece(id, {
      value,
      at: { x, y, z },
      height,
      parts: [body, number],
      material,
      tint,
      corners: ({ x: px, y: py, z: pz }) => [-reach, reach].flatMap(
        (dx) => [0, height + 0.1].map((dy) => [px + dx, py + dy, pz + 0.5]),
      ),
      fall: ghost ? 0.35 : 2.4,
    });
  }

  /**
   * Peça que se mexe: bloco, disco, haste ou placa. Com `corners` tem um botão por cima.
   * `fall` é a altura de onde cai ao aparecer; sem ele, já lá está.
   */
  piece(id, {
    value = id, at, height, parts, material, tint, corners, fall,
  }) {
    // O grupo diz onde a peça está; o corpo, lá dentro, é que se inclina, encolhe e salta.
    const skin = new Group();
    skin.add(...parts);
    const group = new Group();
    group.add(skin);
    group.position.set(at.x, at.y || 0, at.z || 0);
    this.world.add(group);
    const button = h('button', { type: 'button', class: 'spot', 'data-value': value }, h('span', {}, String(value)));
    button.disabled = true;
    const block = {
      id, value, height, group, skin, material, button, tint,
    };
    button.addEventListener('click', () => {
      const answer = this.picked;
      this.picked = null;
      if (answer) answer(id);
    });
    const hover = (on) => {
      if (on && button.disabled) return;
      material.emissive.set(on ? '#24509c' : '#000000');
      this.draw();
    };
    ['pointerenter', 'focus'].forEach((type) => button.addEventListener(type, () => hover(true)));
    ['pointerleave', 'blur'].forEach((type) => button.addEventListener(type, () => hover(false)));
    this.blocks.set(id, block);
    if (corners) this.spot(button, () => corners(group.position), 44);
    this.draw();
    if (fall && !calm.matches && this.renderer) this.arrive(block, fall);
  }

  /**
   * Pose do corpo durante um movimento. Só a mais recente manda: um movimento novo
   * interrompe o balanço do anterior sem deixar o bloco torto.
   */
  bend(block, ms, shape) {
    const mine = {};
    Object.assign(block, { mine });
    block.skin.visible = true;
    return this.tween(ms, (t) => {
      if (block.mine !== mine) return;
      const {
        tall = 1, lean = 0, tip = 0, y = 0,
      } = t < 1 ? shape(t) : {};
      const { skin } = block;
      const wide = 1 / Math.sqrt(tall);
      skin.scale.set(wide, tall, wide);
      skin.rotation.set(tip, 0, lean);
      skin.position.y = y;
    });
  }

  heard(id) {
    if (this.sound) this.sound.note(id);
  }

  /** Percorre estes blocos da esquerda para a direita: cada um dá a sua nota e um pequeno balanço. */
  async sing(ids) {
    for (let at = 0; at < ids.length; at += 1) {
      const block = this.blocks.get(ids[at]);
      this.heard(ids[at]);
      if (!calm.matches && !block.moving) this.settleDown(block, 0.1);
      await this.wait(130);
    }
  }

  /** Amortece a chegada: encolhe, estica e pára. */
  settleDown(block, amount) {
    return this.bend(block, 300, (t) => ({ tall: 1 - amount * Math.sin(t * Math.PI * 2) * (1 - t) }));
  }

  /** Bloco novo: cai no lugar, logo a seguir ao anterior. */
  arrive(block, high) {
    const { skin } = block;
    const after = this.arriving * 45;
    const fall = 300;
    this.arriving += 1;
    const landed = this.bend(block, after + fall, (t) => {
      const part = Math.max(0, (t * (after + fall) - after) / fall);
      skin.visible = part > 0;
      return { y: high * (1 - part ** 2), tall: 1.08 };
    });
    skin.visible = false;
    landed.then(() => {
      this.heard(block.id);
      this.arriving = Math.max(0, this.arriving - 1);
      // Se entretanto já se está a mexer, não o interrompe.
      if (!block.moving) this.settleDown(block, 0.1);
    });
  }

  /** Sinal gravado na base de um bloco, para o grupo não depender só da cor. */
  sign(id, text) {
    const { skin, button, mark } = this.blocks.get(id);
    if (mark) return;
    const plate = sticker(textTexture(text, { color: '#0a1036', size: 230 }), 0.62, 0.62);
    plate.renderOrder = 1;
    plate.position.set(0, 0.42, 0.52);
    skin.add(plate);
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

  /** Texto de um botão, para leitores de ecrã e para quando não há WebGL. */
  name(id, text, aria = text) {
    const { button } = this.blocks.get(id);
    button.firstChild.textContent = text;
    button.setAttribute('aria-label', aria);
  }

  /** Etiqueta redonda no canto de um bloco, ou nada com ''. */
  note(id, text, color = '#ffffff') {
    const block = this.blocks.get(id);
    if (block.note) block.note.removeFromParent();
    block.note = null;
    if (text) {
      block.note = sticker(textTexture(text, { color, size: 130, disc: '#0a1036' }), 0.56, 0.56);
      block.note.position.set(0.5, block.height + 0.06, 0.56);
      block.skin.add(block.note);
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
    rod.mesh.material.emissive.set(on ? '#7da000' : '#000000');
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
      this.light = new Mesh(new SphereGeometry(0.2, 24, 16), new MeshBasicMaterial({ color: '#d2f24a' }));
      this.light.position.set(x, y, z);
      this.world.add(this.light);
      this.draw();
      return Promise.resolve();
    }
    const from = this.light.position.clone();
    const to = new Vector3(x, y, z);
    return this.tween(calm.matches ? 1 : ms, (t) => {
      this.light.position.lerpVectors(from, to, ease(t));
      this.light.position.z += Math.sin(t * Math.PI) * 0.35;
    });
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
    this.tween(calm.matches ? 1 : 260, (t) => {
      // Um clarão a meio da mudança chama o olhar para o bloco que mudou de grupo.
      block.material.color.copy(from).lerp(to, t).lerp(WHITE, Math.sin(t * Math.PI) * 0.45);
    });
  }

  /**
   * Leva o bloco até { x, y, z }. Com `lift` ou `out` salta: agacha-se, voa num arco e amortece ao pousar.
   * Sem eles desliza, inclinado para trás no arranque e para a frente na travagem.
   */
  move(id, to, { ms = 520, lift = 0, out = 0 } = {}) {
    const block = this.blocks.get(id);
    const { group } = block;
    const from = group.position.clone();
    const end = new Vector3(to.x ?? from.x, to.y ?? 0, to.z ?? from.z);
    if (calm.matches) {
      if (lift || out) this.heard(id);
      return this.tween(1, () => group.position.copy(end));
    }
    const [dx, dz] = [end.x - from.x, end.z - from.z];
    const jump = Boolean(lift || out);
    const far = from.distanceTo(end);
    if (!jump && far < 0.01) return this.wait(ms);
    const start = jump ? CROUCH : 0;
    const flight = (t) => Math.max(0, (t - start) / (1 - start));
    const lean = Math.sign(dx) * Math.min(0.2, Math.abs(dx) * 0.09);
    const tip = Math.sign(dz) * Math.min(0.2, Math.abs(dz) * 0.07) + (out ? 0.12 : 0);
    block.moving = (block.moving || 0) + 1;
    this.bend(block, ms, (t) => {
      const part = flight(t);
      if (!part) return { tall: 1 - Math.sin((t / start) * (Math.PI / 2)) * 0.12 };
      const sway = Math.sin(part * Math.PI * 2);
      return {
        tall: 1 + (jump ? Math.sin(part * Math.PI) * 0.1 - Math.max(0, 1 - part * 6) * 0.12 : 0),
        lean: sway * lean,
        tip: -sway * tip,
      };
    });
    return this.tween(ms, (t) => {
      const part = flight(t);
      group.position.lerpVectors(from, end, jump ? glide(part) : ease(part));
      // Parábola: sobe a travar e desce a acelerar, como um objeto com peso.
      const arc = 4 * part * (1 - part);
      group.position.y += arc * lift;
      group.position.z += arc * out;
      if (t < 1) return;
      block.moving -= 1;
      if (jump) this.heard(id);
      if (lift && !end.y) this.ripple(end.x, end.z);
      this.settleDown(block, jump ? 0.12 : 0.05);
    });
  }

  /** Tira a peça de uma haste por cima, leva-a até outra e deixa-a descer. `top` é a altura da passagem. */
  hop(id, to, top, { ms = 860, size = 1 } = {}) {
    const block = this.blocks.get(id);
    const { group } = block;
    const from = group.position.clone();
    if (calm.matches) return this.tween(1, () => group.position.set(to.x, to.y, from.z));
    // Se a peça já está levantada, não volta a subir.
    const up = from.y > top - 0.05 ? 0 : 0.3;
    const down = 0.72;
    const across = (t) => Math.min(1, Math.max(0, (t - up) / (down - up)));
    const lean = Math.sign(to.x - from.x) * 0.16;
    block.moving = (block.moving || 0) + 1;
    this.bend(block, ms, (t) => ({ lean: Math.sin(across(t) * Math.PI * 2) * lean }));
    return this.tween(ms, (t) => {
      const part = across(t);
      group.position.x = from.x + (to.x - from.x) * glide(part);
      if (t < up) group.position.y = from.y + (top - from.y) * (1 - (1 - t / up) ** 2);
      else if (t < down) group.position.y = top + Math.sin(part * Math.PI) * 0.3;
      else group.position.y = top + (to.y - top) * ((t - down) / (1 - down)) ** 2;
      if (t < 1) return;
      block.moving -= 1;
      this.ripple(to.x, from.z, size, to.y);
      this.settleDown(block, 0.16);
    });
  }

  /** O chip cai do alto e assenta na placa, `after` milissegundos depois. */
  land(group, after) {
    const [high, fall] = [9, 620];
    let down = false;
    this.tween(after + fall, (t) => {
      const part = Math.max(0, (t * (after + fall) - after) / fall);
      group.position.y = high * (1 - part ** 2);
      group.visible = part > 0;
      if (part < 1 || down) return;
      down = true;
      this.ripple(group.position.x, group.position.z, 2);
    });
  }

  /** Onda de luz no sítio onde um bloco pousa. */
  ripple(x, z, size = 1, y = 0) {
    if (calm.matches || !this.renderer) return;
    const material = new MeshBasicMaterial({
      color: '#8fe4ff', transparent: true, depthWrite: false, blending: AdditiveBlending,
    });
    const ring = onFloor(new Mesh(new RingGeometry(0.86, 1, 48), material));
    ring.position.set(x, y + 0.14, z);
    this.world.add(ring);
    this.tween(460, (t) => {
      ring.scale.setScalar(size * (0.6 + ease(t) * 1.1));
      material.opacity = 0.7 * (1 - t);
      if (t < 1) return;
      ring.removeFromParent();
      ring.geometry.dispose();
      material.dispose();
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
    const block = this.blocks.get(id);
    return this.bend(block, calm.matches ? 1 : 380, (t) => ({ lean: Math.sin(t * Math.PI * 5) * 0.14 * (1 - t) }));
  }

  /** Ponteiro: um feixe de luz sobre a célula, com o nome no chão. */
  pointer(name, x, { z = 0, color = '#ffffff', side = 0 } = {}) {
    let beam = this.pointers.get(name);
    if (!beam) {
      beam = new Group();
      const light = new Mesh(
        new CylinderGeometry(this.pitch * 0.41, this.pitch * 0.46, 4.4, 32, 1, true),
        new MeshBasicMaterial({
          color, alphaMap: this.beam, transparent: true, opacity: 0.55, side: BackSide, depthWrite: false,
        }),
      );
      const spot = onFloor(new Mesh(new PlaneGeometry(2.6, 2.6), new MeshBasicMaterial({
        map: this.glow, color, transparent: true, opacity: 0.4, depthWrite: false, blending: AdditiveBlending,
      })));
      spot.position.y = 0.04;
      light.position.y = 2.2;
      const arrow = new Mesh(new ConeGeometry(0.2, 0.36, 24), new MeshBasicMaterial({ color }));
      arrow.position.set(side * 0.36, 0.2, 1.75);
      arrow.rotation.x = -0.5;
      const letter = onFloor(sticker(textTexture(name, { color, size: 190 }), 0.8, 0.8));
      letter.position.set(side * 0.36, 0.05, 2.35);
      beam.add(light, spot, arrow, letter);
      beam.position.set(x, 0, z);
      this.pointers.set(name, beam);
      this.world.add(beam);
      this.draw();
      return Promise.resolve();
    }
    const from = beam.position.clone();
    return this.tween(calm.matches ? 1 : 300, (t) => {
      beam.position.x = from.x + (x - from.x) * spring(t);
      beam.position.z = from.z + (z - from.z) * spring(t);
    });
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
    // As barras crescem e encolhem até ao valor novo, em vez de saltarem.
    const sizes = Array(count).fill(calm.matches ? null : 0);
    let turn = 0;
    const place = (array, part) => {
      array.forEach((value, index) => {
        const goal = (value / count) * height;
        sizes[index] = sizes[index] === null ? goal : sizes[index] + (goal - sizes[index]) * part;
        const size = Math.max(0.01, sizes[index]);
        matrix.makeScale(1, size, 1).setPosition(x + (index + 0.5) * step - width / 2, size / 2, z);
        mesh.setMatrixAt(index, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    return (array, { hot = [], tint = 'base' } = {}) => {
      array.forEach((value, index) => {
        mesh.setColorAt(index, color.set(hot.includes(value) ? TINTS.bad : TINTS[tint]));
      });
      mesh.instanceColor.needsUpdate = true;
      turn += 1;
      const mine = turn;
      const first = turn === 1;
      this.tween(calm.matches ? 1 : 260, (t) => {
        if (mine === turn) place(array, t === 1 || calm.matches ? 1 : (first && t * 0.4) || 0.35);
      });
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
