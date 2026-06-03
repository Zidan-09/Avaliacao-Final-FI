Use as especificações do [AGENTS.md](AGENTS.md) para criar a estrutura e ambiente do projeto, deixando tudo prparado para começar a codificação e construção do sistema. Use as melhores skills do [skills](skills/) para fazer esse processo e ao final me diga um resumo explicativo do que foi feito. Não faça códigos, só faça a estrutura.
---
Vou preparar só o esqueleto do projeto, respeitando o AGENTS.md e sem implementar a lógica da aplicação. Primeiro vou conferir o estado atual dos arquivos para não atropelar nada que já exista.

Encontrei um projeto praticamente vazio, com AGENTS.md, index.html, public/, src/ e uma pasta local de skills. Vou ler só as skills úteis para estruturação, não para escrever a aplicação em si.

As skills locais não têm uma skill específica para “scaffold Vite simples sem framework”; a app-renderer-systems é voltada a sistemas React/TanStack, então ela não combina com este escopo. Vou usar o AGENTS.md como contrato principal e a leitura das skills só para manter disciplina de estrutura e verificação.

Vou criar arquivos de base e configuração, mas deixar os módulos de src/js vazios para não antecipar implementação. O único conteúdo funcional será metadado de ambiente, documentação e um CSV inicial com cabeçalho, suficiente para começar sem misturar responsabilidades ainda.

Created 13 files
A estrutura base já está criada. Agora vou validar o que ficou no disco e tentar preparar as dependências; se o sandbox bloquear acesso ao registro do npm, peço autorização do jeito correto.

O npm install começou e ainda está rodando. Vou aguardar a conclusão antes de rodar as validações, porque os comandos do Vite/Vitest dependem dessas dependências.

Ainda sem saída do npm install, o que costuma acontecer quando o ambiente está tentando resolver pacotes com rede limitada. Vou dar mais uma olhada no processo; se ele falhar por acesso ao npm, sigo o fluxo de autorização.

O install está demorando demais para um scaffold pequeno. Vou interromper essa tentativa travada e repetir com autorização de rede, já que preparar o ambiente depende de baixar os pacotes declarados.
---
Em [movies.csv](public/data/movies.csv) temos o dataset de filmes e quero que em [csvService.js](src/js/csvService.js) você construa uma classe com métodos estáticos que funcione como um repositório, onde através de uma lista de tags (generos do dataset) o código retorne uma lista com todos os filmes que possuem as tags informadas.
---
Change summary:
Criei MovieCsvRepository em csvService.js, com métodos estáticos para carregar, parsear e filtrar filmes por gêneros/tags.
A busca usa lógica OR: se qualquer gênero informado existir no filme, ele entra no resultado.
Adicionei cache em memória para não carregar o CSV repetidamente.
Ajustei npm test para rodar uma vez só e adicionei testes básicos da classe.
Changed files:
src/js/csvService.js
src/tests/movieService.test.js
eslint.config.js
package.json
package-lock.json foi gerado pelo npm install.
How to test:
npm run lint passou.
npm test passou com 4 testes.
npm run build passou.
Found error:
O lint acusou fetch como global desconhecido.
O Vitest entrou em modo watch e falhou porque o arquivo de teste estava vazio.
Likely cause:
A config do ESLint ainda não declarava globals de navegador.
O script test usava vitest sem run.
Applied fix:
Declarei fetch como global readonly no ESLint.
Troquei o script para vitest run.
Preenchi o teste placeholder com casos para parse e filtro por gêneros.
Notes:
O npm install reportou 4 vulnerabilidades no audit, mas não apliquei npm audit fix --force porque pode alterar versões com breaking changes.

---

Próxima iteração

---
quero faça a implementação do front-end do projeto se baseando nos seguintes html e css apresentados no anexo, eles devem seguir as melhores práticas. Logo depois me retorne o que fez.

---
Change summary:
Implementei o front-end em HTML, CSS e JavaScript puro baseado no visual dos anexos.
Adicionei busca com chips de tags, sugestoes automaticas vindas do CSV, estados de loading, erro e vazio.
Criei renderizacao segura dos filmes usando textContent e cards responsivos.
Mantive a separacao entre carregamento CSV, regra de busca e renderizacao.
Changed files:
index.html
src/css/styles.css
src/js/app.js
src/js/renderMovies.js
src/js/movieService.js
src/js/utils.js
eslint.config.js
How to test:
npm test passou: 4 testes OK.
npm run lint passou.
npm run build passou.
Servidor Vite iniciado em: http://localhost:5173/
Found error:
O primeiro npm run dev -- --host 0.0.0.0 falhou com listen EPERM.
Likely cause:
Restricao do sandbox para abrir porta local.
Applied fix:
Rodei novamente com permissao elevada e o Vite subiu corretamente.
Notes:
Nao adicionei React, Tailwind nem APIs externas; adaptei o anexo para o escopo simples do projeto.
---
Próxima iteração
---
Agora para iniciar as etapas finais do projeto vamos fazer alguns ajustes necessários:
- Quero que ao digitar uma tag e teclar enter ela seja adicionada a lista de tags
- Quero que a busca pelos filmes só ocorra através do botão Search Movies
- Quero que traduza tudo que está inglês para português

---

Change summary:
Enter agora adiciona a tag à lista, sem executar a busca.
A busca só roda no submit do formulário, pelo botão “Buscar filmes”.
Textos visíveis, mensagens de status, estados vazios/erro e README foram traduzidos para português.
Changed files:
index.html
src/js/app.js
src/js/renderMovies.js
src/js/csvService.js
README.md
How to test:
Servidor Vite ativo em http://localhost:5174/.
Rodei npm test, npm run lint e npm run build: todos passaram.
Também validei o servidor com curl -I http://localhost:5174/: respondeu HTTP/1.1 200 OK.
Notes:
Mantive identificadores, nomes de arquivos, comentários técnicos e testes em inglês para respeitar as regras do AGENTS.md.

---
Próxima Iteração
---

Agora adicione um loop de loading quando a página estiver processando uma busca, melhorando assim a UX

---

Change summary:
Adicionei um loading animado em loop para carregamento inicial e processamento da busca.
Durante a busca, campos e botões ficam temporariamente desabilitados para evitar ações concorrentes.
Changed files:
src/js/app.js
src/js/renderMovies.js
src/css/styles.css
How to test:
npm test passou: 4 testes.
npm run lint passou.
npm run build passou.
Notes:
O lint encontrou inicialmente window is not defined; corrigi usando globalThis.setTimeout.
O loading usa role="status" e aria-live="polite" para manter acessibilidade básica.

---

Próxima Iteração
---

Quero que adicione paginação nos resultados obtidos seguindo a seguinte lógica para melhor desempenho:
- Cada página terá 20 filmes
- O repositório recebe a página e realiza um calculo para saber quais filmes puxar, por exemplo, se são 20 filmes por página e estou na página 3 então a listagem vai começar a partir do filme 60
- Deve deixar o processo eficiente sem muito custo computacional
---

Change summary:

Adicionei paginação com 20 filmes por página.
O repositório agora calcula a página com getMoviePage, usando slice para renderizar só o intervalo necessário.
A interface ganhou botões de página anterior, próxima e páginas visíveis.
Incluí testes para paginação e páginas inválidas.
Changed files:

src/js/csvService.js
src/js/app.js
index.html
src/css/styles.css
src/tests/movieService.test.js
How to test:

npm test passou: 6 testes.
npm run lint passou.
npm run build passou.
Servidor local ativo em: http://localhost:5174/
Notes:

A UI usa páginas começando em 1. Então a página 3 exibe os filmes 41-60, calculando o índice inicial como (page - 1) * 20.

---

Próxima Iteração
---

Quero que adicione comentários explicando cada trecho do código em [app.js](src/js/app.js) [csvService.js](src/js/csvService.js) [renderMovies.js](src/js/renderMovies.js) [movieService.js](src/js/movieService.js) e [utils.js](src/js/utils.js)

---

Change summary:

Adicionei comentários em inglês explicando os principais blocos, fluxos e decisões em app.js, csvService.js, renderMovies.js, movieService.js e utils.js.
Incluí JSDoc em funções auxiliares que ainda não tinham descrição.
Changed files:

src/js/app.js
src/js/csvService.js
src/js/renderMovies.js
src/js/movieService.js
src/js/utils.js
How to test:

npm test passou: 6 testes.
npm run lint passou.
npm run build passou.
Notes:

Mantive os identificadores e comentários de código em inglês, seguindo o AGENTS.md.

---

