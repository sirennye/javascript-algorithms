/** Perguntas da fase "Explicar", no mesmo formato do banco de exame. */
const about = (tema) => (id, enunciado, opcoes, resposta, explicacao) => ({
  id, tema, tipo: 'escolha', enunciado, opcoes, resposta, explicacao,
});

const choice = about('ordenação');
const bst = about('BST');
const avl = about('AVL');

export const EXPLAIN = {
  partition: [
    choice('exp-part-1', 'Com o pivô sempre à direita, que array de n elementos distintos leva o quicksort ao pior caso?', [
      'Um array já ordenado', 'Um array baralhado', 'Um array em que o pivô fica sempre a meio', 'Nenhum: é sempre O(n log n)',
    ], 0, 'Num array ordenado o pivô é o maior, por isso um dos lados fica vazio. Há n − 1 partitions, cada um com menos um elemento: O(n²).'),
    choice('exp-part-2', 'Quantas vezes o partition testa S[j] ≤ x num array de n elementos?', [
      'n − 1', 'log n', 'n²', 'Depende do número de trocas',
    ], 0, 'O j passa uma vez por cada elemento, menos o pivô. Trocar ou não trocar não muda o número de testes.'),
    choice('exp-part-3', 'Acabou o primeiro partition. O que podes garantir?', [
      'O pivô está na sua posição final', 'O lado esquerdo está ordenado', 'Os dois lados têm o mesmo tamanho', 'O menor elemento está na posição 0',
    ], 0, 'À esquerda só há valores ≤ pivô e à direita só valores maiores, mas nenhum dos lados está ordenado. O pivô é o único que já não se mexe.'),
  ],
  'merge-sort': [
    choice('exp-merge-1', 'Porque é que o merge sort é O(n log n) mesmo no pior caso?', [
      'Divide sempre ao meio, e cada nível de fusões custa O(n)', 'Nunca compara dois elementos', 'Escolhe um bom pivô', 'Não usa memória extra',
    ], 0, 'Dividir ao meio dá cerca de log n níveis, seja qual for o array. Em cada nível, as fusões tocam nos n elementos.'),
    choice('exp-merge-2', 'Quanta memória extra usa este merge, para um array de n elementos?', [
      'O(n)', 'O(1)', 'O(n²)', 'Nenhuma',
    ], 0, 'As metades L e R são cópias fora do array, como viste nos blocos que subiram. Na última fusão estão lá os n elementos.'),
    choice('exp-merge-3', 'Quantos níveis de fusões há num array de 8 elementos?', [
      '3', '8', '4', '7',
    ], 0, 'De blocos de 1 passas a 2, a 4 e a 8: são log₂ 8 = 3 níveis. As fusões são 7 ao todo.'),
  ],
  corrida: [
    choice('exp-corrida-1', 'Um array está quase ordenado, só com alguns vizinhos trocados. Que algoritmo faz menos comparações?', [
      'Insertion sort', 'Selection sort', 'Quicksort com o pivô à direita', 'Todos fazem o mesmo',
    ], 0, 'O insertion sort para assim que encontra o lugar de cada elemento. Quase ordenado, isso dá pouco mais de n comparações.'),
    choice('exp-corrida-2', 'Quantas comparações faz o selection sort num array já ordenado de n elementos?', [
      'n(n − 1)/2', 'n − 1', 'n log n', '0',
    ], 0, 'Procura o mínimo do que falta em todas as passagens, sem aproveitar a ordem. O melhor caso é igual ao pior.'),
    choice('exp-corrida-3', 'Precisas da garantia de O(n log n) no pior caso. Qual escolhes?', [
      'Merge sort', 'Quicksort', 'Insertion sort', 'Selection sort',
    ], 0, 'O quicksort é O(n log n) no caso médio, mas O(n²) no pior. O insertion e o selection são O(n²) no pior caso.'),
  ],
  bst: [
    bst('exp-bst-1', 'Inseres n chaves já ordenadas numa BST vazia. Que altura tem a árvore?', [
      'n − 1: cada chave fica à direita da anterior', 'log n, como em qualquer BST', '1, porque estão ordenadas', 'n/2',
    ], 0, 'Cada chave é maior que todas as anteriores, por isso vai sempre para a direita. A árvore degenera numa lista ligada.'),
    bst('exp-bst-2', 'Porque é que o sucessor pode ocupar o lugar de um nó com dois filhos?', [
      'É maior que toda a subárvore esquerda e menor que o resto da direita', 'É sempre uma folha', 'É o filho direito do nó', 'É a maior chave da árvore',
    ], 0, 'O sucessor é a menor chave da subárvore direita. Pode ter um filho direito, por isso nem sempre é uma folha.'),
    bst('exp-bst-3', 'Quanto custa procurar uma chave numa BST de altura h?', [
      'O(h)', 'O(1)', 'O(log n), sempre', 'O(n log n)',
    ], 0, 'Desces um nível por cada comparação. Só é O(log n) quando a árvore está equilibrada.'),
  ],
  percursos: [
    bst('exp-perc-1', 'Que percurso de uma BST dá as chaves por ordem crescente?', [
      'Em ordem', 'Pré-ordem', 'Pós-ordem', 'Por níveis',
    ], 0, 'Em ordem visita primeiro as menores (esquerda), depois a raiz e no fim as maiores (direita).'),
    bst('exp-perc-2', 'Em pós-ordem, quando é visitada a raiz da árvore?', [
      'Em último lugar', 'Em primeiro lugar', 'A meio, entre as duas subárvores', 'Depende das chaves',
    ], 0, 'Primeiro a subárvore esquerda, depois a direita, e só então a raiz.'),
    bst('exp-perc-3', 'Quanto custa percorrer uma árvore com n nós?', [
      'O(n)', 'O(log n)', 'O(n log n)', 'O(n²)',
    ], 0, 'Passa um número constante de vezes por cada nó, seja qual for a altura da árvore.'),
  ],
  avl: [
    avl('exp-avl-1', 'Porque é que procurar numa AVL é O(log n) mesmo no pior caso?', [
      'As rotações mantêm a altura em O(log n)', 'As chaves entram por ordem', 'Cada nó guarda a posição da chave', 'Uma AVL tem sempre todos os níveis cheios',
    ], 0, 'Com fatores entre −1 e +1 a altura é no máximo cerca de 1,44 log₂ n. Os níveis não precisam de estar cheios.'),
    avl('exp-avl-2', 'O que é que uma rotação NÃO muda?', [
      'A ordem das chaves da esquerda para a direita', 'A altura da subárvore', 'O pai de cada nó', 'A raiz da subárvore',
    ], 0, 'O percurso em ordem é igual antes e depois. É por isso que a árvore continua a ser uma BST.'),
    avl('exp-avl-3', 'Depois de UMA inserção numa AVL, quantas rotações simples são precisas no máximo?', [
      '2', '1', 'log n', 'n',
    ], 0, 'Os casos LL e RR precisam de uma e os casos LR e RL de duas. Depois disso a altura volta a ser a de antes e mais nenhum nó fica desequilibrado.'),
  ],
};
