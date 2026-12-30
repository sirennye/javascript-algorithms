import { h } from './dom';

/** Uma órbita em forma de crescente: fina ao longe e grossa ao perto. */
const orbit = (kind) => {
  const half = kind === 'far' ? 'M-90-90H510V104H-90Z' : 'M-90 104H510V330H-90Z';
  const box = h('span', { class: `orbit ${kind}`, 'aria-hidden': 'true' });
  box.innerHTML = `<svg viewBox="0 0 400 200" preserveAspectRatio="none">
    <defs>
      <clipPath id="orbita-${kind}"><path d="${half}"/></clipPath>
      <linearGradient id="metal-${kind}" x1="0" x2="1" y1="0" y2=".35">
        <stop offset="0" stop-color="#55dff0"/><stop offset=".3" stop-color="#fff"/><stop offset=".49" stop-color="#b6c4ee"/>
        <stop offset=".5" stop-color="#3a55b5"/><stop offset=".72" stop-color="#dfe7ff"/><stop offset="1" stop-color="#fff"/>
      </linearGradient>
    </defs>
    <g transform="rotate(-9 200 104)" clip-path="url(#orbita-${kind})">
      <path fill="url(#metal-${kind})" fill-rule="evenodd" d="M-46 104a246 116 0 1 0 492 0a246 116 0 1 0-492 0Zm5-4a242 108 0 1 0 484 0a242 108 0 1 0-484 0Z"/>
    </g>
  </svg>`;
  return box;
};

/** Nome do jogo com a órbita à volta: passa por trás das letras em cima e pela frente em baixo. */
export const logo = () => h(
  'h1',
  { tabindex: -1, class: 'logo', 'aria-label': 'Órbita Nula' },
  orbit('far'),
  h('span', { class: 'word' }, 'Órbita'),
  h('span', { class: 'word' }, 'Nula'),
  orbit('near'),
);
