/**
 * Árvores de pesquisa como objetos imutáveis { key, left, right }, para o jogo poder mostrar
 * qualquer passo. Os testes comparam as inserções e remoções com as classes de ../../../src.
 * As rotações são daqui: AvlTree.rotateLeftLeft() liga sempre à esquerda do pai e perde nós.
 */
export function insert(root, key) {
  if (!root) return { key, left: null, right: null };
  const side = key < root.key ? 'left' : 'right';
  return { ...root, [side]: insert(root[side], key) };
}
export const build = (keys) => keys.reduce(insert, null);
export const height = (node) => (node ? 1 + Math.max(height(node.left), height(node.right)) : 0);
/** Fator de equilíbrio: altura à esquerda menos altura à direita. */
export const factor = (node) => height(node.left) - height(node.right);
export const find = (root, key) => {
  if (!root || root.key === key) return root;
  return find(key < root.key ? root.left : root.right, key);
};
/** Chaves com que `key` é comparada, da raiz para baixo, sem contar com ela própria. */
export const pathTo = (root, key) => {
  if (!root || root.key === key) return [];
  return [root.key, ...pathTo(key < root.key ? root.left : root.right, key)];
};

export const WALKS = {
  pre: (node) => (node ? [node.key, ...WALKS.pre(node.left), ...WALKS.pre(node.right)] : []),
  in: (node) => (node ? [...WALKS.in(node.left), node.key, ...WALKS.in(node.right)] : []),
  post: (node) => (node ? [...WALKS.post(node.left), ...WALKS.post(node.right), node.key] : []),
};

/** Cada nó com a sua profundidade, o pai e a posição da esquerda para a direita. */
export function layout(root) {
  const nodes = [];
  const visit = (node, depth, parent) => {
    if (!node) return;
    visit(node.left, depth + 1, node.key);
    nodes.push({
      key: node.key, depth, parent, rank: nodes.length,
    });
    visit(node.right, depth + 1, node.key);
  };
  visit(root, 0, null);
  return nodes;
}

/** Lugares vazios onde uma chave nova pode entrar. O lugar k fica entre os nós k − 1 e k. */
export function gaps(root) {
  const free = [];
  const visit = (node, depth, parent, trail) => {
    if (!node) {
      free.push({
        rank: free.length, depth, parent, trail,
      });
      return;
    }
    visit(node.left, depth + 1, node.key, [...trail, { key: node.key, side: 'left' }]);
    visit(node.right, depth + 1, node.key, [...trail, { key: node.key, side: 'right' }]);
  };
  visit(root, 0, null, []);
  return free;
}
export const gapOf = (root, key) => WALKS.in(root).filter((other) => other < key).length;

const change = (root, key, make) => {
  if (root.key === key) return make(root);
  const side = key < root.key ? 'left' : 'right';
  return { ...root, [side]: change(root[side], key, make) };
};
export const successor = (root, key) => WALKS.in(root)[WALKS.in(root).indexOf(key) + 1];

function dropMin(node) {
  return node.left ? { ...node, left: dropMin(node.left) } : node.right;
}
/** Apaga uma chave. Com dois filhos, o lugar fica para o sucessor. */
export function remove(root, key) {
  const node = find(root, key);
  let replaced = node.left || node.right;
  if (node.left && node.right) {
    replaced = { key: successor(root, key), left: node.left, right: dropMin(node.right) };
  }
  if (root.key === key) return replaced;
  return change(root, key, () => replaced);
}

const rise = {
  right: (node) => ({ ...node.right, left: { ...node, right: node.right.left } }),
  left: (node) => ({ ...node.left, right: { ...node, left: node.left.right } }),
};

/**
 * Inserção numa AVL. Devolve { placed, root } e, se foi preciso rodar,
 * { at, kind, stages }: o nó desequilibrado mais baixo, o caso e a árvore depois de cada rotação.
 */
export function avlInsert(root, key) {
  const placed = insert(root, key);
  const at = pathTo(placed, key).reverse().find((other) => Math.abs(factor(find(placed, other))) > 1);
  if (at === undefined) return { placed, root: placed };
  const node = find(placed, at);
  const outer = key < at ? 'left' : 'right';
  const inner = key < node[outer].key ? 'left' : 'right';
  const letter = { left: 'L', right: 'R' };
  const stages = [];
  let tree = placed;
  if (inner !== outer) {
    tree = change(tree, node[outer].key, rise[inner]);
    stages.push(tree);
  }
  tree = change(tree, at, rise[outer]);
  stages.push(tree);
  return {
    placed, root: tree, at, child: node[outer].key, kind: letter[outer] + letter[inner], stages,
  };
}
