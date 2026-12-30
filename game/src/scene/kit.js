import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, Euler, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, Quaternion, RepeatWrapping, SRGBColorSpace, TorusGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const COLORS = {
  gold: '#d5ddee', trace: '#2748c8', dark: '#141a3a', steel: '#dbe3f2', copper: '#ff7a3c', silk: '#b6c4ee',
};

/** Materiais partilhados por todas as cenas: não se deitam fora ao limpar a cena. */
const shared = (material) => Object.assign(material, { userData: { keep: true } });
const MATERIALS = {
  metal: shared(new MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.12 })),
  matte: shared(new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })),
  light: shared(new MeshBasicMaterial({ vertexColors: true })),
};

/**
 * Junta muitas peças paradas numa só malha por material. Uma placa com centenas de
 * pinos, pistas e condensadores custa assim três desenhos em vez de centenas.
 */
export class Kit {
  constructor() {
    this.parts = { metal: [], matte: [], light: [] };
  }

  get empty() {
    return Object.values(this.parts).every((list) => !list.length);
  }

  add(kind, geometry, color, [x, y, z], turn = [0, 0, 0]) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    part.deleteAttribute('uv');
    part.applyMatrix4(new Matrix4().compose(
      new Vector3(x, y, z),
      new Quaternion().setFromEuler(new Euler(...turn)),
      new Vector3(1, 1, 1),
    ));
    const { r, g, b } = new Color(color);
    const { count } = part.attributes.position;
    const colors = part.attributes.position.clone();
    for (let at = 0; at < count; at += 1) colors.setXYZ(at, r, g, b);
    part.setAttribute('color', colors);
    this.parts[kind].push(part);
  }

  box(kind, color, [width, height, depth], place, turn) {
    this.add(kind, new BoxGeometry(width, height, depth), color, place, turn);
  }

  slab(kind, color, [width, height, depth], place, radius = 0.06) {
    this.add(kind, new RoundedBoxGeometry(width, height, depth, 2, radius), color, place);
  }

  tube(kind, color, radius, height, place, sides = 24) {
    this.add(kind, new CylinderGeometry(radius, radius, height, sides), color, place);
  }

  /** Devolve as malhas prontas e esvazia a caixa. */
  build() {
    const made = Object.entries(this.parts).filter(([, list]) => list.length).map(([kind, list]) => {
      const mesh = new Mesh(mergeGeometries(list), MATERIALS[kind]);
      list.forEach((part) => part.dispose());
      mesh.castShadow = kind !== 'light';
      mesh.receiveShadow = kind !== 'light';
      return mesh;
    });
    this.parts = { metal: [], matte: [], light: [] };
    return made;
  }
}

/** Condensador: manga escura, tampa de metal e a faixa do polo negativo. */
export function capacitor(kit, x, z, radius = 0.42, height = 1.15) {
  kit.slab('matte', COLORS.dark, [radius * 2.3, 0.16, radius * 2.3], [x, 0.08, z], 0.05);
  kit.tube('matte', '#1c9fd0', radius, height, [x, 0.16 + height / 2, z], 32);
  kit.tube('metal', COLORS.steel, radius * 0.9, 0.05, [x, 0.17 + height, z], 32);
  kit.box('matte', '#e6edff', [radius * 0.5, height * 0.96, 0.04], [x, 0.16 + height / 2, z + radius * 0.98]);
}

/** Bobina: anel com fio de cobre enrolado. */
export function coil(kit, x, z) {
  kit.slab('matte', COLORS.dark, [1.3, 0.12, 1.3], [x, 0.06, z], 0.04);
  kit.add('matte', new TorusGeometry(0.4, 0.17, 12, 32), '#2a3468', [x, 0.32, z], [Math.PI / 2, 0, 0]);
  for (let turn = 0; turn < 14; turn += 1) {
    const angle = (turn / 14) * Math.PI * 2;
    kit.add('metal', new TorusGeometry(0.2, 0.045, 6, 14), COLORS.copper, [
      x + Math.cos(angle) * 0.4, 0.32, z + Math.sin(angle) * 0.4,
    ], [0, -angle, 0]);
  }
}

/** Componente pequeno com um contacto em cada ponta. */
export function resistor(kit, x, z, color = COLORS.dark) {
  kit.slab('matte', color, [0.7, 0.24, 0.42], [x, 0.14, z], 0.04);
  [-0.4, 0.4].forEach((end) => kit.box('metal', COLORS.steel, [0.16, 0.27, 0.44], [x + end, 0.14, z]));
}

/** Processador: base com contactos cromados e tampa de metal. */
export function processor(kit, x, z, size = 3.6) {
  kit.slab('matte', '#17246b', [size, 0.2, size], [x, 0.12, z], 0.05);
  kit.slab('metal', '#dfe6f5', [size * 0.8, 0.26, size * 0.8], [x, 0.34, z], 0.1);
  const count = Math.round(size / 0.34);
  for (let at = 0; at < count; at += 1) {
    const offset = (at - (count - 1) / 2) * 0.32;
    [-1, 1].forEach((side) => {
      kit.box('metal', COLORS.gold, [0.16, 0.03, 0.22], [x + offset, 0.23, z + side * size * 0.45]);
      kit.box('metal', COLORS.gold, [0.22, 0.03, 0.16], [x + side * size * 0.45, 0.23, z + offset]);
    });
  }
}

/** Módulo de memória de pé no encaixe, com os chips virados para quem joga. */
export function ramStick(kit, x, z, width = 4.4) {
  kit.slab('matte', COLORS.dark, [width + 0.7, 0.42, 0.5], [x, 0.21, z], 0.06);
  [-1, 1].forEach((side) => kit.slab('matte', '#e6edff', [0.2, 0.8, 0.42], [x + side * (width / 2 + 0.24), 0.4, z], 0.05));
  kit.box('matte', '#2748c8', [width, 1.5, 0.1], [x, 1.05, z]);
  const pins = Math.round(width / 0.2);
  for (let pin = 0; pin < pins; pin += 1) {
    kit.box('metal', COLORS.gold, [0.12, 0.18, 0.12], [x + (pin - (pins - 1) / 2) * 0.2, 0.5, z]);
  }
  const chips = Math.round(width / 0.72);
  for (let chip = 0; chip < chips; chip += 1) {
    kit.slab('matte', COLORS.dark, [0.54, 0.78, 0.12], [x + (chip - (chips - 1) / 2) * 0.68, 1.16, z + 0.09], 0.03);
  }
}

const drawn = (size, paint) => {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  paint(canvas.getContext('2d'), size);
  return new CanvasTexture(canvas);
};

/** Mancha de luz redonda, branca no centro e transparente na borda. */
export const glowTexture = () => {
  const texture = drawn(128, (pen, size) => {
    const light = pen.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    light.addColorStop(0, 'rgba(255,255,255,1)');
    light.addColorStop(0.18, 'rgba(255,255,255,.75)');
    light.addColorStop(0.45, 'rgba(255,255,255,.2)');
    light.addColorStop(1, 'rgba(255,255,255,0)');
    pen.fillStyle = light;
    pen.fillRect(0, 0, size, size);
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

/** Céu dos reflexos: o corte seco no horizonte é o que faz o metal parecer cromado. */
export const skyTexture = () => {
  const texture = drawn(512, (pen, size) => {
    const sky = pen.createLinearGradient(0, 0, 0, size);
    [
      [0, '#ffffff'], [0.2, '#cfe0ff'], [0.36, '#6f9bff'], [0.47, '#eaf3ff'], [0.495, '#ffffff'],
      [0.5, '#0b1348'], [0.62, '#1d2f8f'], [0.8, '#6f86e8'], [1, '#b9c8ff'],
    ].forEach(([at, color]) => sky.addColorStop(at, color));
    pen.fillStyle = sky;
    pen.fillRect(0, 0, size, size);
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

/** Feixe que nasce forte junto ao chão e desaparece em cima. */
export const beamTexture = () => drawn(64, (pen, size) => {
  const fade = pen.createLinearGradient(0, size, 0, 0);
  fade.addColorStop(0, '#fff');
  fade.addColorStop(0.3, '#999');
  fade.addColorStop(0.75, '#444');
  fade.addColorStop(1, '#000');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, size, size);
});

/** Números sempre iguais, para a placa não mudar de cena para cena. */
function dice(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/** Desenha a placa: verniz azul, pistas finas em ângulos de 45°, furos e serigrafia. */
function paintBoard(pen, size, {
  base, line, hole, silk,
}) {
  const roll = dice(11);
  const unit = size / 32;
  pen.fillStyle = base;
  pen.fillRect(0, 0, size, size);
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  const wrapped = (shape) => [-size, 0, size].forEach((dx) => [-size, 0, size].forEach((dy) => {
    pen.save();
    pen.translate(dx, dy);
    shape();
    pen.restore();
  }));
  for (let bundle = 0; bundle < 15; bundle += 1) {
    const [x, y] = [Math.floor(roll() * 32) * unit, Math.floor(roll() * 32) * unit];
    const [first, second] = [(3 + Math.floor(roll() * 7)) * unit, (2 + Math.floor(roll() * 6)) * unit];
    const bend = (1 + Math.floor(roll() * 3)) * unit;
    const flip = roll() < 0.5 ? -1 : 1;
    const lanes = 2 + Math.floor(roll() * 4);
    const upright = roll() < 0.4;
    wrapped(() => {
      pen.translate(x, y);
      if (upright) pen.rotate(Math.PI / 2);
      for (let lane = 0; lane < lanes; lane += 1) {
        const off = lane * unit * 0.62;
        pen.strokeStyle = line;
        pen.lineWidth = unit * 0.2;
        pen.beginPath();
        pen.moveTo(0, off);
        pen.lineTo(first, off);
        pen.lineTo(first + bend, off + bend * flip);
        pen.lineTo(first + bend + second, off + bend * flip);
        pen.stroke();
        [[0, off], [first + bend + second, off + bend * flip]].forEach(([hx, hy]) => {
          pen.fillStyle = hole;
          pen.beginPath();
          pen.arc(hx, hy, unit * 0.27, 0, Math.PI * 2);
          pen.fill();
          pen.fillStyle = base;
          pen.beginPath();
          pen.arc(hx, hy, unit * 0.11, 0, Math.PI * 2);
          pen.fill();
        });
      }
    });
  }
  pen.strokeStyle = silk;
  pen.lineWidth = unit * 0.07;
  for (let mark = 0; mark < 7; mark += 1) {
    const [x, y] = [roll() * size * 0.9, roll() * size * 0.9];
    pen.strokeRect(x, y, unit * (1 + roll() * 1.6), unit * 0.9);
  }
}

/** Chão da cena. Desvanece-se à volta, para a placa se fundir com a página. */
export function boardFloor() {
  const texture = (colors) => {
    const made = drawn(1024, (pen, size) => paintBoard(pen, size, colors));
    made.wrapS = RepeatWrapping;
    made.wrapT = RepeatWrapping;
    made.repeat.set(5, 5);
    made.anisotropy = 8;
    return made;
  };
  const map = texture({
    base: '#08103a', line: '#1b2c7c', hole: '#8fa4d6', silk: 'rgba(190,205,255,.16)',
  });
  map.colorSpace = SRGBColorSpace;
  // O verniz é menos brilhante do que as pistas e os furos: a luz desliza por eles.
  const roughnessMap = texture({
    base: '#00a000', line: '#005c00', hole: '#003c00', silk: '#00b000',
  });
  const alphaMap = drawn(256, (pen, size) => {
    const fade = pen.createRadialGradient(size / 2, size / 2, size * 0.12, size / 2, size / 2, size * 0.5);
    fade.addColorStop(0, '#fff');
    fade.addColorStop(0.45, '#aaa');
    fade.addColorStop(1, '#000');
    pen.fillStyle = fade;
    pen.fillRect(0, 0, size, size);
  });
  const floor = new Mesh(new PlaneGeometry(75, 75), new MeshStandardMaterial({
    color: '#b4c0ea', map, roughnessMap, alphaMap, transparent: true, depthWrite: false, metalness: 0.15,
  }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.renderOrder = -2;
  return floor;
}
