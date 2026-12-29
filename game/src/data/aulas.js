/**
 * Explicação de cada tema, a partir dos slides da cadeira. Uma parte tem título, texto e, se fizer
 * falta, `film` (animação de uma pergunta), `cover` (capa animada), `code` ou `table`.
 * `check` são perguntas para o fim, com casos que a explicação não mostrou.
 */
export const LESSONS = {
  1: {
    idea: 'Um bom algoritmo está certo para qualquer input e não fica lento quando o input cresce. Aqui aprendes a mostrar as duas coisas.',
    parts: [
      {
        title: 'Como mostras que está certo?',
        text: ['Primeiro mostras que o algoritmo termina. Depois escolhes um invariante: uma frase que é verdade antes e depois de cada volta do ciclo.',
          'Prova-se por indução. É verdade no início (caso base) e, se é verdade antes de uma volta, continua a ser depois (passo).'],
        film: 'cor-01',
      },
      {
        title: 'Rápido não quer dizer certo',
        text: ['Uma heurística dá uma resposta depressa, mas sem garantia de ser a melhor. Para mostrar que não é correta basta um contra-exemplo.',
          'A força bruta experimenta todas as hipóteses. É correta, mas pode demorar séculos.'],
        film: 'cor-02',
      },
      {
        title: 'O que se conta?',
        text: ['Conta-se quantos passos dá o algoritmo em função de n, no pior caso. Somas, comparações e acessos à memória valem 1 passo cada.',
          'Neste exemplo são 4 + 6n passos: cresce ao ritmo de n.'],
        code: ['Quantos passos?', `
def mean(array, n):
    i = m = 0
    while i < n:
        m = m + array[i]
        i = i + 1
    return m / n
`],
      },
      {
        title: 'Só fica o termo que manda',
        text: ['Quando n cresce, o maior termo engole os outros. As constantes também caem, porque não mudam a forma como o tempo cresce.'],
        film: 'comp-02',
      },
      {
        title: 'O, Ω e Θ',
        text: ['O é um limite por cima, Ω é um limite por baixo e Θ são os dois ao mesmo tempo. Por isso 3n² − 100n + 6 é O(n³), mas não é Θ(n³).'],
        table: [['Ordem', 'Exemplo', 'Se n duplica'], ['O(1)', 'Ler A[i]', 'Fica igual'], ['O(log n)', 'Pesquisa binária', 'Mais 1 passo'], ['O(n)', 'Encontrar o mínimo', '2 vezes'], ['O(n log n)', 'Merge sort', 'Pouco mais de 2 vezes'], ['O(n²)', 'Comparar todos os pares', '4 vezes'], ['O(2ⁿ)', 'Listar todos os subconjuntos', 'O número de passos fica ao quadrado']],
      },
    ],
    traps: ['O(n²) é um limite por cima: um algoritmo O(n) também é O(n²). Se te pedem o limite justo, usa Θ.', 'Dois ciclos seguidos somam-se. Dois ciclos um dentro do outro multiplicam-se.'],
    check: ['comp-04', 'comp-05'],
  },
  2: {
    idea: 'Uma função recursiva resolve um problema chamando-se a si própria com um problema mais pequeno, até chegar a um que já sabe resolver.',
    parts: [
      {
        title: 'As duas partes',
        text: ['O caso base responde logo e faz a recursão parar. O caso recursivo chama a função com menos trabalho e combina o que ela devolve.'],
        film: 'rec-02',
        code: ['fatorial em Python', `
def fat(n):
    if n == 0:
        return 1
    return n * fat(n - 1)
`],
      },
      {
        title: 'O que fica à espera?',
        text: ['Cada chamada fica parada numa pilha até a que fez acabar. Por isso, o que está depois da chamada só acontece no regresso.'],
        film: 'exp-pilha-2',
      },
      {
        title: 'Dividir para conquistar',
        text: ['Se cada passo deita fora metade, chegam log n passos. É a ideia da pesquisa binária, que só funciona com o array ordenado.'],
        film: 'exp-pesq-2',
      },
      {
        title: 'Quando se faz tudo',
        text: ['Se cada elemento abre dois caminhos, entra ou não entra, os casos duplicam a cada nível: 2ⁿ. Desenhar a árvore de recursão ajuda a contar.'],
        film: 'rec-03',
      },
    ],
    traps: ['Confirma sempre que o caso recursivo se aproxima do caso base. Se não, a recursão não acaba.', 'Para prever o que um programa recursivo imprime, vê se o print está antes ou depois da chamada.'],
    check: ['rec-01', 'exp-hanoi-1'],
  },
  3: {
    idea: 'Ordenar é o mesmo problema resolvido de várias maneiras. O que interessa é saber como cada uma funciona e quando fica lenta.',
    parts: [
      {
        title: 'Merge sort: dividir e juntar',
        text: ['Divide o array ao meio até só haver partes de 1 elemento. Depois junta-as duas a duas, escolhendo sempre a menor das duas cabeças.',
          'Há log n níveis e cada um custa n: O(n log n), mesmo no pior caso. O preço é uma cópia do array.'],
        film: 'ord-04',
      },
      {
        title: 'Quicksort: separar à volta do pivô',
        text: ['O partition põe os valores ≤ pivô à esquerda e os maiores à direita. O pivô fica logo no seu lugar final. Depois repete-se de cada lado.'],
        film: 'ord-01',
      },
      {
        title: 'Quando corre mal?',
        text: ['Se o pivô fica sempre numa ponta, cada partition só tira um elemento: O(n²). Em média é O(n log n). Escolher o pivô ao acaso torna o pior caso improvável.'],
        film: 'ord-02',
      },
      {
        title: 'Counting sort: sem comparar',
        text: ['Se os valores são inteiros de 0 a k, com k pequeno, basta contá-los. As somas acumuladas dizem onde acaba cada valor. Custa O(n + k).'],
        film: 'ord-03',
      },
      {
        title: 'Lado a lado',
        text: ['O insertion sort é ótimo quando o array já está quase ordenado.'],
        table: [['Algoritmo', 'Em média', 'Pior caso'], ['Merge sort', 'O(n log n)', 'O(n log n)'], ['Quicksort', 'O(n log n)', 'O(n²)'], ['Counting sort', 'O(n + k)', 'O(n + k)'], ['Insertion sort', 'O(n²)', 'O(n²)'], ['Selection sort', 'O(n²)', 'O(n²)']],
      },
    ],
    traps: ['Depois de um partition os lados não estão ordenados: só o pivô está no lugar certo.', 'Um array já ordenado é o pior caso do quicksort com o pivô à direita.'],
    check: ['exp-merge-3', 'exp-corrida-1'],
  },
  4: {
    idea: 'Um array guarda os elementos lado a lado. Uma lista ligada guarda-os espalhados, e cada nó sabe onde está o seguinte.',
    parts: [
      {
        title: 'Chegar a um elemento',
        text: ['No array a posição calcula-se, por isso A[i] custa O(1). Na lista tens de seguir os ponteiros desde o início: O(n).'],
        film: 'lst-01',
      },
      {
        title: 'Inserir numa lista',
        text: ['Se já tens o nó anterior, basta mudar dois ponteiros: O(1). Encontrar esse nó é que pode custar O(n).',
          'A ordem conta: primeiro o novo aponta para o seguinte, só depois o anterior aponta para o novo. Ao contrário, perdias o resto da lista.'],
        cover: 'exame-4',
        code: ['Inserir depois de um nó', `
def insert_after(current, data):
    new = Node(data)
    new.next = current.next
    current.next = new
`],
      },
      {
        title: 'Apagar de um array',
        text: ['Apagar a meio obriga os seguintes a recuar uma casa: O(n). Se a ordem não interessa, trocas com o último e fazes pop: O(1).'],
        film: 'lst-03',
      },
      {
        title: 'Lado a lado',
        text: ['Numa lista duplamente ligada cada nó também aponta para o anterior. Assim apagas um nó que já tens em O(1).'],
        table: [['Operação', 'Array', 'Lista ligada'], ['Ler a posição i', 'O(1)', 'O(n)'], ['Procurar um valor', 'O(n)', 'O(n)'], ['Inserir no início', 'O(n)', 'O(1)'], ['Inserir no fim', 'O(1)', 'O(1) com ponteiro para o fim'], ['Percorrer tudo', 'O(n), muito rápido', 'O(n)']],
      },
    ],
    traps: ['O(1) para inserir numa lista só conta se já estás no sítio certo.', 'Não te esqueças da lista vazia e de quando apagas a cabeça: o head tem de mudar.'],
    check: ['lst-02'],
  },
  5: {
    idea: 'São duas formas de esperar pela vez. Na pilha sai o último que entrou, na fila sai o primeiro.',
    parts: [
      {
        title: 'Pilha: o último a entrar é o primeiro a sair',
        text: ['push põe no topo e pop tira do topo, os dois em O(1). É a ordem LIFO, como numa pilha de pratos.'],
        film: 'pf-02',
      },
      {
        title: 'Fila: o primeiro a entrar é o primeiro a sair',
        text: ['enqueue junta no fim e dequeue tira da frente. É a ordem FIFO, como na fila do bar.',
          'Num array normal o dequeue custa O(n), porque todos avançam uma casa. Com uma lista duplamente ligada os dois custam O(1).'],
        cover: 'exame-5',
      },
      {
        title: 'As duas juntas',
        text: ['A fila devolve pela ordem de chegada e a pilha ao contrário. Se as duas derem sempre a mesma letra, a palavra é um palíndromo.'],
        film: 'pf-03',
      },
      {
        title: 'Contas com uma pilha',
        text: ['Numa expressão pós-fixa o operador vem depois dos números: 1 3 4 * + 7 - é 1 + (3 × 4) − 7 = 6.',
          'Um número entra na pilha. Um operador tira dois, faz a conta e põe lá o resultado.'],
        code: ['Avaliar uma expressão pós-fixa', `
def postfix(exp):
    stack = []
    for t in exp.split():
        if t.isdigit():
            stack.append(int(t))
        else:
            b = stack.pop()
            a = stack.pop()
            if t == "+": stack.append(a + b)
            if t == "-": stack.append(a - b)
            if t == "*": stack.append(a * b)
    return stack.pop()
`],
      },
    ],
    traps: ['Na pós-fixa, o primeiro pop é o número da direita. Em 7 2 - fazes 7 − 2 e não 2 − 7.', 'Em Java, Queue é uma interface: usa-se, por exemplo, new LinkedList.'],
    check: ['pf-01'],
  },
  6: {
    idea: 'Uma árvore binária de pesquisa guarda valores por ordem: menores à esquerda, maiores à direita. Uma AVL faz o mesmo e não deixa a árvore ficar torta.',
    parts: [
      {
        title: 'Procurar é descer',
        text: ['Comparas com o nó e vais para um dos lados. O outro lado nem se vê. O custo é a altura da árvore: O(h).'],
        film: 'exp-bst-3',
      },
      {
        title: 'Três formas de a percorrer',
        text: ['Pré-ordem: raiz, esquerda, direita. Em ordem: esquerda, raiz, direita. Pós-ordem: esquerda, direita, raiz.',
          'O nome diz quando se visita a raiz. Em ordem dá sempre os valores ordenados.'],
        film: 'exp-perc-1',
      },
      {
        title: 'Apagar um nó',
        text: ['Uma folha sai sem problema. Com um filho, o filho sobe. Com dois filhos, o lugar é do sucessor: vais uma vez para a direita e depois sempre para a esquerda.'],
        film: 'bst-03',
      },
      {
        title: 'Porque é preciso equilibrar?',
        text: ['Se as chaves chegam por ordem, a BST vira uma lista e procurar custa O(n). Numa AVL, a altura à esquerda menos a altura à direita só pode ser −1, 0 ou 1.'],
        film: 'avl-03',
      },
      {
        title: 'Que rotação faço?',
        text: ['Procura o primeiro nó desequilibrado, a subir a partir do que entrou. Vê para que lado desceste nos dois passos seguintes: essas duas letras dizem o caso.',
          'Lados iguais dão uma rotação, lados diferentes dão duas.'],
        film: 'avl-01',
        table: [['Caso', 'O novo está em', 'O que fazes'], ['LL', 'Esquerda da esquerda', 'Roda o nó à direita'], ['RR', 'Direita da direita', 'Roda o nó à esquerda'], ['LR', 'Direita da esquerda', 'Roda o filho à esquerda, depois o nó à direita'], ['RL', 'Esquerda da direita', 'Roda o filho à direita, depois o nó à esquerda']],
      },
    ],
    traps: ['O(log n) só é garantido se a árvore estiver equilibrada. Numa BST qualquer é O(h), que pode ser O(n).', 'Ao apagar numa AVL pode ser preciso rodar mais do que uma vez, até à raiz.'],
    check: ['bst-02', 'exp-avl-2'],
  },
  7: {
    idea: 'Um heap é uma árvore guardada num array, em que o maior (ou o menor) está sempre na raiz. É a forma habitual de fazer uma fila de prioridade.',
    parts: [
      {
        title: 'Uma árvore dentro de um array',
        text: ['Os níveis ficam seguidos no array, por isso não são precisos ponteiros. Com índices a partir de 1, o pai de i está em ⌊i/2⌋ e os filhos em 2i e 2i + 1.'],
        film: 'heap-04',
      },
      {
        title: 'A regra',
        text: ['Num max-heap cada pai é ≥ que os filhos. Num min-heap é ≤. Entre irmãos não há ordem nenhuma: um heap não é uma BST.'],
      },
      {
        title: 'Tirar o maior',
        text: ['Sai a raiz e o último elemento ocupa o lugar dela. Depois desce, trocando sempre com o maior dos filhos, até a regra voltar a ser verdade: O(log n).'],
        film: 'heap-03',
        code: ['max-heapify, com índices a partir de 0', `
def max_heapify(A, i, n):
    l, r = 2*i + 1, 2*i + 2
    big = i
    if l < n and A[l] > A[big]:
        big = l
    if r < n and A[r] > A[big]:
        big = r
    if big != i:
        A[i], A[big] = A[big], A[i]
        max_heapify(A, big, n)
`],
      },
      {
        title: 'Construir a partir de um array',
        text: ['Começas no último nó que tem filhos e andas para trás até à raiz, a fazer heapify em cada um. As folhas já são heaps. Ao todo custa O(n).'],
        film: 'heap-02',
      },
    ],
    traps: ['Vê se os índices começam em 0 ou em 1 antes de calculares os filhos.', 'O heapify troca com o maior dos dois filhos (max-heap) ou com o menor (min-heap), não com o primeiro que servir.'],
    check: ['heap-01'],
  },
  8: {
    idea: 'Uma tabela de dispersão calcula a posição de uma chave em vez de a procurar. Por isso as operações custam O(1) em média.',
    parts: [
      {
        title: 'Da chave à posição',
        text: ['A função h transforma a chave num índice. A mais simples é h(k) = k mod m, em que m é o tamanho da tabela, de preferência um número primo.',
          'Se m = 7, a chave 15 vai para 15 mod 7 = 1.'],
      },
      {
        title: 'Colisões: guardar numa lista',
        text: ['Duas chaves podem ir para a mesma posição. No encadeamento, cada posição tem uma lista ligada com todas as que lá caíram.',
          'O fator de carga α = n/m é o tamanho médio de cada lista.'],
        film: 'hash-03',
      },
      {
        title: 'Colisões: procurar outra posição',
        text: ['No endereçamento aberto as chaves ficam todas na tabela. Se a posição está ocupada, tentas a seguinte da sequência, com i = 0, 1, 2…'],
        cover: 'exame-8',
        table: [['Sondagem', 'Posição na tentativa i'], ['Linear', '(h(k) + i) mod m'], ['Quadrática', '(h(k) + c₁i + c₂i²) mod m'], ['Dispersão dupla', '(h₁(k) + i · h₂(k)) mod m']],
      },
      {
        title: 'Apagar sem partir o caminho',
        text: ['Uma posição vazia diz à procura para parar. Por isso, ao apagar, deixa-se a marca DELETED, para a procura continuar.'],
        film: 'hash-02',
      },
      {
        title: 'E em Java?',
        text: ['HashMap é uma tabela de dispersão: O(1) em média, mas sem ordem. TreeMap é uma árvore equilibrada: O(log n), com as chaves ordenadas.'],
        film: 'java-01',
      },
    ],
    traps: ['O(1) é em média. Se todas as chaves colidirem, uma procura custa O(n).', 'Na sondagem linear, depois da última posição volta-se à posição 0.'],
    check: ['hash-01'],
  },
  9: {
    idea: 'Um grafo são nós e ligações entre eles. Quase tudo neste tema é decidir por que ordem se visitam os nós.',
    parts: [
      {
        title: 'Guardar um grafo',
        text: ['A matriz de adjacências diz logo se dois nós estão ligados, mas ocupa |V|² posições. A lista de adjacências guarda só os vizinhos de cada nó: O(|V| + |E|).'],
        film: 'graf-05',
      },
      {
        title: 'BFS: em ondas',
        text: ['Usa uma fila. Visita primeiro tudo o que está a 1 arco, depois a 2, e assim por diante. Por isso dá o caminho com menos arcos.'],
        film: 'graf-01',
      },
      {
        title: 'DFS: até ao fundo',
        text: ['Usa a recursão, ou uma pilha. Segue um caminho até não haver vizinhos novos e só então volta atrás. As duas custam O(|V| + |E|).'],
        film: 'graf-02',
      },
      {
        title: 'Ordenação topológica',
        text: ['Põe os nós em fila com todas as setas para a frente. Só existe em grafos dirigidos sem ciclos. Com uma DFS, é a ordem em que os nós acabam, ao contrário.'],
        film: 'graf-09',
      },
      {
        title: 'Dijkstra: sempre o mais próximo',
        text: ['Com pesos, a BFS já não chega. O Dijkstra fecha sempre o nó com menor distância e vê se por ele se chega mais barato aos vizinhos.'],
        film: 'cam-02',
      },
      {
        title: 'E com pesos negativos?',
        text: ['O Dijkstra pode falhar, porque nunca reabre um nó. O Bellman-Ford volta a ver todos os arcos, |V| − 1 vezes, e ainda descobre ciclos negativos.'],
        film: 'cam-04',
        table: [['Algoritmo', 'Para quê', 'Custo'], ['BFS', 'Menos arcos, sem pesos', 'O(|V| + |E|)'], ['Dijkstra com heap', 'De um nó, pesos ≥ 0', 'O((|V| + |E|) log |V|)'], ['Bellman-Ford', 'De um nó, pesos negativos', 'O(|V| · |E|)'], ['Floyd-Warshall', 'Entre todos os pares', 'O(|V|³)']],
      },
    ],
    traps: ['Nos exercícios lê a regra de desempate: normalmente os vizinhos veem-se por ordem crescente ou alfabética.', 'Se depois de |V| − 1 passagens do Bellman-Ford ainda há melhorias, há um ciclo negativo.'],
    check: ['graf-06', 'cam-01'],
  },
  10: {
    idea: 'Os dois assuntos têm a mesma ideia: não gastar espaço com o que não traz informação.',
    parts: [
      {
        title: 'Guardar só o que não é zero',
        text: ['Uma matriz é esparsa quando quase tudo é zero. A esparsidade é o número de zeros a dividir pelo total de posições.'],
        cover: 'exame-10',
      },
      {
        title: 'CSR: três arrays',
        text: ['V guarda os valores não-nulos, linha a linha. C guarda a coluna de cada um. R diz quantos não-nulos há antes de cada linha e acaba com o total.',
          'Os valores da linha i estão em V[R[i]:R[i+1]].'],
        film: 'esp-04',
      },
      {
        title: 'RLE: contar repetições',
        text: ['Troca cada sequência de símbolos iguais por um par: o símbolo e quantas vezes aparece. Só compensa quando há muitas repetições seguidas.'],
        film: 'compr-01',
      },
      {
        title: 'Huffman: códigos curtos para o que é frequente',
        text: ['Junta sempre as duas árvores com menor frequência, até sobrar uma. O código de um símbolo é o caminho da raiz até à folha.',
          'Nenhum código é o início de outro, por isso não são precisos separadores.'],
        film: 'compr-03',
      },
      {
        title: 'LZW: um dicionário que cresce',
        text: ['Procura a sequência mais longa que já está no dicionário e escreve o número dela. Depois junta ao dicionário essa sequência mais o símbolo seguinte.'],
        film: 'compr-05',
      },
      {
        title: 'Quanto poupaste?',
        text: ['A taxa de compressão é o tamanho original a dividir pelo comprimido. A poupança é 1 − comprimido/original. De 14 MB para 10 MB a taxa é 1,4 e a poupança é 29%. No slide 3 está 1,8, mas é uma gralha.'],
      },
    ],
    traps: ['Em CSR, uma linha toda nula também conta: o valor de R repete-se.', 'R tem uma posição a mais do que o número de linhas.'],
    check: ['esp-02', 'compr-02'],
  },
};

export const lessonId = (world) => `aula-${world}`;
