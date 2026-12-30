import { h } from './dom';

/**
 * Sons do jogo, feitos por código com o ZzFX. Um valor maior dá uma nota mais aguda, por isso
 * ouve-se a ordem do array. Nada do jogo depende do som: tudo o que se ouve também se vê.
 */
const KEY = 'proximo-passo:som';
/** Escala pentatónica: duas notas quaisquer soam bem juntas. */
const SCALE = [0, 2, 4, 7, 9];
const LOW = 262;

let on = true;
try {
  on = localStorage.getItem(KEY) !== '0';
} catch {
  // Sem armazenamento, a escolha dura até fechar a página.
}

let engine = null;
let loading = null;

const resume = () => engine.audioContext.resume().catch(() => {});

/** Os navegadores só deixam tocar depois de um gesto, e o ZzFX abre o áudio ao ser carregado. */
async function wake() {
  if (!on) return;
  if (!engine) {
    loading = loading || import('zzfx');
    try {
      engine = (await loading).ZZFX;
    } catch {
      // Navegador sem áudio: o jogo segue mudo.
      return;
    }
  }
  if (engine.audioContext.state !== 'running') await resume();
}
['pointerup', 'keydown'].forEach((type) => window.addEventListener(type, wake, { capture: true, passive: true }));

function play(...sound) {
  // Com o áudio ainda parado, os sons juntavam-se todos e tocavam ao mesmo tempo.
  if (!on || !engine || engine.audioContext.state !== 'running') return;
  engine.play(...sound);
}

const pitch = (value) => {
  const step = value - 1;
  return LOW * 2 ** ((SCALE[step % SCALE.length] + 12 * Math.floor(step / SCALE.length)) / 12);
};

/** Voz dos níveis de Ordenação. Entrega-se à cena com `board.sound = voice`. */
export const voice = {
  /** Nota de um bloco, de 1 a 9. */
  note: (value) => play(0.5, 0, pitch(value), 0.004, 0.03, 0.24, 1),
  /** Nota curta da corrida: `part` vai de 0 a 1. */
  blip: (part) => play(0.22, 0, 200 * 2 ** (part * 2.4), 0.003, 0.012, 0.045, 1),
  hit: () => play(0.22, 0, 1047, 0.004, 0.03, 0.12, 0, 1, 0, 0, 523, 0.05),
  miss: () => play(0.55, 0, 150, 0.005, 0.06, 0.2, 1, 1, -0.6),
};

export const soundOn = () => on;

/** Liga ou desliga o som e guarda a escolha. */
export async function setSound(yes) {
  on = yes;
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    // Sem armazenamento, a escolha dura até fechar a página.
  }
  await wake();
  voice.hit();
}

/** Botão de ligar e desligar o som. */
export function soundButton() {
  const button = h('button', { type: 'button', class: 'sound', hidden: true });
  button.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path class="box" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="waves" d="M15 9.2a4 4 0 0 1 0 5.6M17.6 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="cut" d="m15.5 9.5 5 5m0-5-5 5"/></svg>';
  const name = () => {
    const text = on ? 'Desligar o som' : 'Ligar o som';
    button.setAttribute('aria-label', text);
    button.title = text;
    button.classList.toggle('off', !on);
  };
  button.addEventListener('click', () => {
    setSound(!on);
    name();
  });
  name();
  return button;
}
