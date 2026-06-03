# Busca de Filmes por Tags

Aplicação web simples para buscar filmes por tags usando um dataset CSV local.

## Escopo

- Carregar dados de `public/data/movies.csv`.
- Buscar filmes por uma ou mais tags.
- Renderizar resultados no front-end.
- Manter separação entre carregamento de dados, regras de busca e interface.

## Estrutura

```txt
/
├── AGENTS.md
├── README.md
├── package.json
├── index.html
├── public/
│   └── data/
│       └── movies.csv
├── src/
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   ├── app.js
│   │   ├── csvService.js
│   │   ├── movieService.js
│   │   ├── renderMovies.js
│   │   └── utils.js
│   └── tests/
│       └── movieService.test.js
```

## Comandos previstos

```bash
npm install
npm run dev
npm test
npm run lint
npm run build
```

## Observação

Os arquivos de código foram criados como placeholders para iniciar a implementação depois.
