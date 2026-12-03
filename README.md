# Painel do Chris

Site estático com duas abas: o calendário de postagens e o desafio de 1000 reels, com um resumo de negócio no mesmo painel. Não há etapa de build nem rastreador externo. A fonte é Helvetica do sistema.

O site no ar é https://calendario-chris.pages.dev. Lá o site inteiro, inclusive o `data.json`, pede uma senha compartilhada. O GitHub Pages não executa essa proteção e deve permanecer desligado, para o `data.json` não ficar público.

## Abas

- **Calendário** (`#calendario`): mês, semana e dia, filtros por plataforma, resumo de hoje e da semana, detalhe do post.
- **Meta** (`#meta`): progresso do desafio e a seção Negócio.

O tema é claro: fundo creme, cartões brancos e texto preto. No celular a barra da esquerda vira a barra de baixo, e mês, semana e dia viram uma agenda em lista.

## Arquivos

- `index.html`, `app.js`, `styles.css` — o painel.
- `data.json` — calendário, `meta` e `negocio`.
- `wrangler.toml` — Cloudflare Pages, saída na raiz.
- `_worker.js` — senha do site no Pages, enviada sem bundle. A senha não está no arquivo.
- `_headers` — cache. O `data.json` não fica em cache.
- `.nojekyll` — o GitHub Pages não processa o site.
- `docs/ARQUITETURA.md` — como a tela e as contas funcionam.

O script que monta o `data.json` fica só na máquina da operação e não entra neste repositório.

## data.json

O calendário continua com `title`, `timezone`, `window`, `updated` e `posts`. Cada post tem `id`, `date`, `time`, `platform`, `title`, `status`, `pill`, `kind` e, quando existem, `link` e `note`.

`meta` é o desafio. Todas as peças contam: reels, carrosséis, fotos e reel teste.

```json
{
  "titulo": "Desafio 1000 Reels",
  "alvo": 1000,
  "inicio": "2026-12-03",
  "fim": "2027-12-02",
  "dias": [
    {"data": "2026-12-03", "reels": 0, "carrosseis": 0, "fotos": 0, "teste": 0}
  ]
}
```

`negocio` é o mês comercial. O funil é investimento em anúncios → leads → vendas → faturamento. Lead é o clique no botão de WhatsApp da carta aberta. Campo ausente aparece como —.

```json
{
  "mes": "2026-12",
  "investimento": 0,
  "leads": 0,
  "vendas": 0,
  "faturamento": 0,
  "dias": [
    {"data": "2026-12-03", "investimento": 0, "leads": 0, "vendas": 0, "valor": 0}
  ]
}
```

`investimento` é o total do mês em anúncios, em reais. Em cada dia, `investimento` é o gasto daquele dia e `valor` é o faturamento do dia.

O bloco `meta` e o bloco `negocio` que estão no arquivo hoje são amostra falsa: investimento `111111.11`, faturamento `424242.42` e valor diário `77777`. Não são receita nem gasto real. O gerador da operação substitui os dois.

Se `meta` não vier no arquivo, a aba mostra um estado vazio.

## Como os números saem

- **Postagens**: soma de reels, carrosséis, fotos e teste dentro do período.
- **Ritmo vs. meta**: postagens menos o que seria esperado até hoje, em linha reta do início ao fim.
- **Precisa por dia**: o que falta dividido pelos dias que restam, contando hoje.
- **Média por dia**: postagens divididas pelos dias já decorridos, contando hoje.
- **Projeção de término**: hoje mais os dias que a média atual levaria para completar o alvo.
- **Negócio**: leads no mês, custo por lead (investimento ÷ leads), taxa lead→venda (vendas ÷ leads), ticket médio (faturamento ÷ vendas), faturamento, vendas, investimento e ROAS (faturamento ÷ investimento). Divisor ausente ou zero vira —.
- A pergunta «Quanto você quer faturar por mês?» usa essas taxas para estimar vendas, leads e investimento em anúncios. Não grava nada.

## Como atualizar os dados

Na máquina da operação, gere um `data.json` novo e substitua o arquivo na raiz da `main`. Não envie script de build, snapshot, chave, ID de conta ou caminho interno.

```bash
git add data.json
git commit -m "Atualiza o calendário de postagens"
git push origin main
```

## Cloudflare Pages

O endereço oficial é https://calendario-chris.pages.dev, atrás da senha compartilhada. O GitHub Pages não roda o `_worker.js`, então lá o `data.json` sairia sem senha. Esse repositório não deve publicar GitHub Pages.

A produção usa `_worker.js` na raiz, sem bundle do wrangler: `export default { fetch }` e, com o cookie válido, `env.ASSETS.fetch(request)`. O bundle de `functions/` quebrava o deploy com `node:stream`, então esse diretório não faz parte do site.

1. A configuração já está em `wrangler.toml`: o nome é `calendario-chris` e a pasta publicada é a raiz (`.`). Não há comando de build.
2. Grave a senha como segredo do Pages. O comando pede o valor no terminal. Não coloque a senha no código, no Git nem neste README.

```bash
npx wrangler pages secret put PAINEL_SENHA --project-name calendario-chris
```

3. O worker compara o que a pessoa digita com `PAINEL_SENHA`. Se estiver certa, grava um cookie `HttpOnly`, `Secure` e `SameSite=Lax`, assinado com HMAC usando essa mesma senha, válido por 30 dias. Sem o cookie, HTML, `data.json` e o resto do site respondem a página «Senha».
4. O arquivo `_headers` deixa `data.json`, `index.html`, `app.js` e `styles.css` sem cache longo.

Sem `PAINEL_SENHA`, o Pages recusa todo mundo.

## Pré-visualização local

O servidor local não aplica a senha. A proteção só existe no Cloudflare Pages.

```bash
python3 -m http.server 8080
```

Abra `http://127.0.0.1:8080/#calendario` e `http://127.0.0.1:8080/#meta`. Abrir o `index.html` direto no disco não carrega o `data.json`.

Datas e horários do calendário estão em America/São Paulo.
