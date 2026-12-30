import {
  DirectionalLight, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PMREMGenerator, PointLight, Scene, Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Kit, boardFloor, capacitor, processor, ramStick, resistor,
} from '../src/scene/kit';
import { LOOKS, Robot } from '../src/scene/robot';

const find = (id) => document.getElementById(id);
const STATES = {
  ola: ['Olá', 'Olá! Vamos pôr os dados em ordem?'],
  pensar: ['A pensar', 'Está a percorrer o array, casa a casa.'],
  feliz: ['Acertaste', 'Aparece quando acertas uma jogada.'],
  ups: ['Falhaste', 'Aparece quando falhas, antes da pista.'],
  dominou: ['Dominaste', 'Aparece quando dominas um tema.'],
  pausa: ['Em pausa', 'Adormece quando o jogo está parado.'],
};
const NAMES = [
  ['Tranças: listas ligadas', (robot) => robot.tails[0].joints[3], [0, -0.55, 0], 0.5],
  ['Antena: ponteiro', (robot) => robot.antenna, [0, 0.72, 0], 0.5],
  ['Peito: árvore binária', (robot) => robot.body, [0.3, 1.02, 0.36], 0],
  ['Saia: array', (robot) => robot.body, [0.5, 0.6, 0.5], 0],
];
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const stage = find('palco');
const robot = new Robot('rosa');
const renderer = new WebGLRenderer({ antialias: true, alpha: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.toneMapping = NeutralToneMapping;
renderer.domElement.setAttribute('role', 'img');
renderer.domElement.setAttribute('aria-label', 'Bina, uma robô pequena com cabeça redonda, tranças de esferas e saia de placas');
stage.prepend(renderer.domElement);

const scene = new Scene();
scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;
const sun = new DirectionalLight('#fff4e6', 2);
sun.position.set(-3, 7, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.radius = 5;
sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, {
  left: -4, right: 4, top: 5, bottom: -3,
});
const rim = new PointLight('#7dffe0', 30);
rim.position.set(3.4, 3.4, -2.6);
scene.add(sun, rim, boardFloor());
const kit = new Kit();
processor(kit, 0, 0, 3.6);
ramStick(kit, -4.6, -4.2);
ramStick(kit, 4.6, -4.2);
[[-3.6, -1.6], [3.5, -1.2]].forEach(([x, z]) => capacitor(kit, x, z));
[[-3.3, 1.2], [3.1, 1.5]].forEach(([x, z]) => resistor(kit, x, z));
scene.add(...kit.build());
robot.group.position.y = 0.47;
scene.add(robot.group);

const camera = new PerspectiveCamera(28, 1, 0.1, 100);
const middle = new Vector3(0, 2.35, 0);
const labels = NAMES.map(([text]) => {
  const label = document.createElement('b');
  label.textContent = text;
  find('nomes').append(label);
  return label;
});
const point = new Vector3();
let [last, turn, speed, visible, waiting] = [0, 0, 0, true, 0];

function placeLabels() {
  if (find('nomes').hidden) return;
  const { clientWidth: width, clientHeight: height } = stage;
  NAMES.forEach(([, part, offset, anchor], index) => {
    const label = labels[index];
    part(robot).localToWorld(point.set(...offset)).project(camera);
    const x = (point.x / 2 + 0.5) * width - label.offsetWidth * anchor;
    const y = (0.5 - point.y / 2) * height - label.offsetHeight / 2;
    label.style.transform = `translate(${Math.max(8, Math.min(x, width - label.offsetWidth - 8))}px, ${Math.max(0, y)}px)`;
  });
}

function draw(now = 0) {
  waiting = 0;
  const seconds = Math.min((now - last) / 1000, 0.05);
  last = now;
  turn += speed;
  speed *= 0.93;
  robot.group.rotation.y = turn;
  robot.update(Math.max(seconds, 0), calm.matches);
  renderer.render(scene, camera);
  placeLabels();
  if (visible && !document.hidden && !calm.matches) waiting = requestAnimationFrame(draw);
}
const wake = () => {
  if (!waiting) waiting = requestAnimationFrame(draw);
};

function fit() {
  const { clientWidth: width, clientHeight: height } = stage;
  if (!width || !height) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  const half = Math.tan((camera.fov / 2) * (Math.PI / 180));
  const away = Math.max(2.3 / half, 1.95 / (half * camera.aspect));
  camera.position.set(0, middle.y + away * 0.14, away);
  camera.lookAt(middle);
  camera.updateProjectionMatrix();
  wake();
}

const press = (group, chosen) => group.querySelectorAll('button').forEach((button) => {
  button.setAttribute('aria-pressed', button.dataset.id === chosen);
});
function feel(mood) {
  robot.feel(mood);
  [, find('fala').textContent] = STATES[mood];
  press(find('estados'), mood);
  wake();
}
function wear(look) {
  robot.wear(look);
  press(find('cores'), look);
  wake();
}
Object.entries(STATES).forEach(([id, [name]]) => {
  const button = document.createElement('button');
  button.dataset.id = id;
  button.textContent = name;
  button.addEventListener('click', () => feel(id));
  find('estados').append(button);
});
Object.entries({ rosa: 'Rosa', menta: 'Menta', lilas: 'Lilás' }).forEach(([id, name]) => {
  const button = document.createElement('button');
  button.dataset.id = id;
  button.className = 'cor';
  button.style.setProperty('--c', LOOKS[id].hair);
  button.setAttribute('aria-label', name);
  button.addEventListener('click', () => wear(id));
  find('cores').append(button);
});
press(find('estados'), 'ola');
press(find('cores'), 'rosa');
find('feita').addEventListener('click', ({ currentTarget }) => {
  const open = find('nomes').hidden;
  find('nomes').hidden = !open;
  currentTarget.setAttribute('aria-pressed', open);
  wake();
});

let [held, moved] = [null, 0];
stage.addEventListener('pointerdown', (event) => {
  [held, moved] = [event.clientX, 0];
  stage.setPointerCapture(event.pointerId);
});
stage.addEventListener('pointermove', (event) => {
  const area = stage.getBoundingClientRect();
  robot.look.set(
    ((event.clientX - area.left) / area.width) * 2 - 1,
    1 - ((event.clientY - area.top) / area.height) * 2,
  );
  if (held !== null) {
    speed = (event.clientX - held) * 0.008;
    moved += Math.abs(event.clientX - held);
    held = event.clientX;
  }
  wake();
});
stage.addEventListener('pointerup', () => {
  if (held !== null && moved < 6) feel(robot.mood === 'feliz' ? 'ola' : 'feliz');
  held = null;
});
stage.addEventListener('pointercancel', () => { held = null; });
stage.addEventListener('pointerleave', () => robot.look.set(0, 0));
document.addEventListener('visibilitychange', wake);
calm.addEventListener('change', wake);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  wake();
}).observe(stage);
new ResizeObserver(fit).observe(stage);
fit();
