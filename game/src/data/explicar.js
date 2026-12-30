/** Perguntas da fase "Explicar", no mesmo formato do banco de exame. */
const about = (tema) => (id, enunciado, opcoes, resposta, explicacao) => ({
  id, tema, tipo: 'escolha', enunciado, opcoes, resposta, explicacao,
});

const rec = about('recursão');
const choice = about('ordenação');
const bst = about('BST');
const avl = about('AVL');

export const EXPLAIN = {
  'hanoi-3': [
    rec('exp-hanoi-1', 'Quantos movimentos leva, no mínimo, uma torre de Hanói com n discos?', [
      '2ⁿ − 1', '2n − 1', 'n²', 'n log n',
    ], 0, 'Com 1 disco é 1 movimento, com 2 são 3 e com 3 são 7. Cada disco a mais duplica o número e junta 1.'),
    rec('exp-hanoi-2', 'Quando é que o disco maior pode ir de A para C?', [
      'Quando todos os outros estão em B', 'Logo no primeiro movimento', 'Quando o disco 1 está em C', 'Quando B está vazia',
    ], 0, 'Não pode haver nada em cima dele, e em C não pode haver um disco menor. Só sobra a haste B para todos os outros.'),
    rec('exp-hanoi-3', 'Juntas um disco à torre. O que acontece ao número mínimo de movimentos?', [
      'Passa a ser o dobro mais 1', 'Aumenta 1', 'Aumenta 2', 'Passa a ser o quadrado',
    ], 0, 'Os discos de cima mudam de haste duas vezes, e o novo disco maior muda uma: 2 × antes + 1.'),
  ],
  'hanoi-recursao': [
    rec('exp-pilha-1', 'O que faz o caso base de hanoi(n)?', [
      'Move um disco e não chama mais ninguém', 'Chama hanoi(n − 1)', 'Devolve a torre à haste de origem', 'Move os n discos de uma vez',
    ], 0, 'Com n = 1 o disco pode ir direto para o destino. Como não há mais chamadas, a recursão termina.'),
    rec('exp-pilha-2', 'Quantas chamadas estão, no máximo, ao mesmo tempo na pilha durante hanoi(n)?', [
      'n', '2ⁿ − 1', 'n²', 'log n',
    ], 0, 'De cada chamada para a seguinte o n desce 1, até chegar a 1. As outras chamadas já acabaram ou ainda não começaram.'),
    rec('exp-pilha-3', 'Que recorrência descreve o tempo de hanoi(n)?', [
      'T(n) = 2T(n − 1) + O(1)', 'T(n) = T(n − 1) + O(n)', 'T(n) = 2T(n/2) + O(n)', 'T(n) = T(n/2) + O(1)',
    ], 0, 'São duas chamadas com n − 1 discos e um movimento pelo meio. A solução é O(2ⁿ).'),
  ],
  'pesquisa-binaria': [
    rec('exp-pesq-1', 'Quantos elementos visita a pesquisa binária, no pior caso, num array de 1000 elementos?', [
      '10', '100', '500', '1000',
    ], 0, 'A cada passo sobra, no máximo, metade: 1000, 500, 250 e assim até 1. São 10 passos, porque 2¹⁰ = 1024.'),
    rec('exp-pesq-2', 'Porque é que a pesquisa binária precisa do array ordenado?', [
      'Para poder deitar fora metade sem a ver', 'Para não gastar memória', 'Para o elemento do meio ser a média', 'Não precisa, só fica mais rápida',
    ], 0, 'Se A[m] é menor do que x, tudo o que está à esquerda também é. Sem ordem, x podia estar em qualquer dos lados.'),
    rec('exp-pesq-3', 'Como é que a função sabe que x não está no array?', [
      'Quando l passa a ser maior do que r', 'Quando m chega a 0', 'Depois de ver os n elementos', 'Quando A[m] é maior do que x',
    ], 0, 'Entre l e r está tudo o que falta ver. Com l > r já não falta nada, e a função devolve −1.'),
  ],
  'hanoi-5': [
    rec('exp-desafio-1', 'Um movimento por segundo: quanto tempo leva, no mínimo, uma torre de 10 discos?', [
      'Cerca de 17 minutos', '10 segundos', 'Cerca de 2 minutos', 'Cerca de 3 horas',
    ], 0, 'São 2¹⁰ − 1 = 1023 movimentos, ou seja, 1023 segundos. Com 20 discos já seriam 12 dias.'),
    rec('exp-desafio-2', 'Na solução mais curta, quando é que se mexe o disco 1?', [
      'Movimento sim, movimento não', 'Em todos os movimentos', 'Só no primeiro e no último', 'Uma vez por cada disco',
    ], 0, 'Mexer o disco 1 duas vezes seguidas seria desperdício. Entre duas vezes dele há sempre um só movimento possível com outro disco.'),
    rec('exp-desafio-3', 'Na solução mais curta com 5 discos, quantas vezes se mexe o disco maior?', [
      '1', '5', '16', '31',
    ], 0, 'O disco 5 vai direto de A para C. Cada disco acima mexe-se o dobro das vezes do que está por baixo: 1, 2, 4, 8 e 16.'),
  ],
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
