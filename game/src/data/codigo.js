/**
 * Código por montar, por nível. `given` já está no sítio, `lines` é uma ordem certa e `also` são
 * outras ordens que dão um programa igualmente certo (índices de `lines`).
 * `wrong` são linhas a mais, cada uma com um erro típico.
 */
const visit = (name, middle) => ({
  title: `Percurso ${name}`,
  given: ['def walk(node):'],
  lines: ['    if node is None:', '        return', ...middle],
  wrong: [
    ['    if node.left is None:', 'Assim um nó sem filho esquerdo nunca era visitado, e uma árvore vazia dava erro.'],
    ['    visit(node.left)', 'Isto visita só o filho. É walk(node.left) que percorre a subárvore toda.'],
  ],
});
const [LEFT, HERE, RIGHT] = ['    walk(node.left)', '    visit(node)', '    walk(node.right)'];

export const CODE = {
  'hanoi-recursao': [{
    title: 'hanoi em Python',
    given: ['def hanoi(n, origem, aux, destino):'],
    lines: [
      '    if n == 1:',
      '        mover(origem, destino)',
      '        return',
      '    hanoi(n-1, origem, destino, aux)',
      '    hanoi(1, origem, aux, destino)',
      '    hanoi(n-1, aux, origem, destino)',
    ],
    wrong: [
      ['    hanoi(n-1, origem, aux, destino)', 'Os n−1 discos iam logo para o destino e tapavam o lugar do maior.'],
      ['    hanoi(n, aux, origem, destino)', 'Com n em vez de n−1 o problema nunca fica mais pequeno, e a recursão não acaba.'],
    ],
  }],
  'pesquisa-binaria': [{
    title: 'Pesquisa binária recursiva',
    given: ['def pesquisa(A, x, l, r):'],
    lines: [
      '    if l > r:',
      '        return -1',
      '    m = (l + r) // 2',
      '    if A[m] == x:',
      '        return m',
      '    if A[m] < x:',
      '        return pesquisa(A, x, m+1, r)',
      '    return pesquisa(A, x, l, m-1)',
    ],
    also: [[0, 1, 2, 5, 6, 3, 4, 7], [2, 0, 1, 3, 4, 5, 6, 7], [2, 0, 1, 5, 6, 3, 4, 7]],
    wrong: [
      ['    if l == r:', 'Com l igual a r ainda falta ver um elemento, e pode ser o x.'],
      ['        return pesquisa(A, x, m, r)', 'O A[m] já foi visto. Sem o +1, com dois elementos a pesquisa pode nunca acabar.'],
    ],
  }],
  partition: [{
    title: 'partition em Python',
    given: ['def partition(S, l, r):'],
    lines: [
      '    x = S[r]',
      '    i = l - 1',
      '    for j in range(l, r):',
      '        if S[j] <= x:',
      '            i = i + 1',
      '            S[i], S[j] = S[j], S[i]',
      '    S[i+1], S[r] = S[r], S[i+1]',
      '    return i + 1',
    ],
    also: [[1, 0, 2, 3, 4, 5, 6, 7]],
    wrong: [
      ['    i = l', 'O i avança antes de cada troca. A começar em l, a primeira troca já caía uma posição à frente.'],
      ['        if S[j] > x:', 'Assim eram os maiores que iam para a esquerda do pivô.'],
    ],
  }],
  'merge-sort': [{
    title: 'merge em Python',
    given: ['def merge(L, R):'],
    lines: [
      '    S, i, j = [], 0, 0',
      '    while i < len(L) and j < len(R):',
      '        if L[i] <= R[j]:',
      '            S.append(L[i]); i += 1',
      '        else:',
      '            S.append(R[j]); j += 1',
      '    return S + L[i:] + R[j:]',
    ],
    wrong: [
      ['    while i < len(L) or j < len(R):', 'Com or, o ciclo continua quando uma metade já acabou, e L[i] ou R[j] sai do array.'],
      ['    return S', 'Faltava juntar o que sobra da metade que não acabou.'],
    ],
  }],
  bst: [{
    title: 'Inserir numa BST',
    given: ['def insert(n, key):'],
    lines: [
      '    if n is None:',
      '        return Node(key)',
      '    if key < n.key:',
      '        n.left = insert(n.left, key)',
      '    else:',
      '        n.right = insert(n.right, key)',
      '    return n',
    ],
    wrong: [
      ['        insert(n.left, key)', 'O nó novo era criado, mas ninguém o ligava à árvore.'],
      ['        return None', 'Inserir numa árvore vazia tem de devolver o nó novo.'],
    ],
  }],
  percursos: [
    visit('em pré-ordem', [HERE, LEFT, RIGHT]),
    visit('em ordem', [LEFT, HERE, RIGHT]),
    visit('em pós-ordem', [LEFT, RIGHT, HERE]),
  ],
  avl: [{
    title: 'AVL: o lado esquerdo está mais alto',
    given: ['def rebalance_left(n, key):', '    f = height(n.left) - height(n.right)'],
    lines: [
      '    if f > 1 and key < n.left.key:',
      '        return rotate_right(n)',
      '    if f > 1:',
      '        n.left = rotate_left(n.left)',
      '        return rotate_right(n)',
      '    return n',
    ],
    wrong: [
      ['        return rotate_left(n)', 'Se a esquerda está mais alta, n tem de descer para a direita.'],
      ['        n.left = rotate_right(n.left)', 'No caso LR o filho esquerdo pende para a direita, por isso roda para a esquerda.'],
    ],
  }],
};

export const codeId = (level) => `codigo-${level}`;
