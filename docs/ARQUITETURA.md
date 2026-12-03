# Arquitetura

O painel é uma página estática. O `index.html` chama `styles.css` e `app.js`. O `app.js` busca `data.json` com `cache: "no-store"` e desenha a tela sem framework.

## Navegação

A barra lateral tem dois botões: Calendário e Meta. O endereço usa `#calendario` ou `#meta`. No celular a mesma barra fica fixa embaixo, em pílula, com margem para a área segura da tela. Abaixo de 800px de largura, as grades de mês, semana e dia viram uma lista. A tabela da Meta rola na horizontal dentro do cartão, com a data presa à esquerda. Não há outra rota. O visual é claro: fundo `#F3EEE3`, cartões brancos e texto `#060606`. O âmbar `#F2A93B` pinta botões; texto âmbar usa `#8A5A16` para manter contraste.

## Calendário

A aba reaproveita a vista de mês, semana e dia, os filtros de plataforma, o resumo de hoje e da semana e o detalhe do post. A busca filtra título, tipo, nota, data e plataforma. Os cartões do topo mostram o que saiu hoje, o que ainda está previsto, a fatia do mês que já está no ar e o que pede conferência.

## Meta

O bloco `meta` define o desafio. O período de referência é 3 de dezembro de 2026 a 2 de dezembro de 2027, com alvo de 1000 postagens. Reels, carrosséis, fotos e reel teste entram na mesma soma.

As contas usam dias corridos, inclusive o primeiro e o último:

- dias do período = do início ao fim
- dias decorridos = do início até hoje, se hoje estiver dentro do período
- dias restantes = de hoje até o fim, contando hoje
- esperado até hoje = alvo × dias decorridos / dias do período
- ritmo = postagens − esperado
- precisa por dia = (alvo − postagens) / dias restantes
- média = postagens / dias decorridos
- projeção = hoje + teto((alvo − postagens) / média)

A tabela lista cada dia do mês escolhido. Dia sem registro de conteúdo conta zero. Campo de um registro que não veio no JSON aparece como —.

## Negócio

O bloco `negocio` é do mês indicado em `mes`. O funil é investimento em anúncios, depois leads (cliques no WhatsApp da carta aberta), depois vendas, depois faturamento.

- custo por lead = investimento ÷ leads
- taxa lead→venda = vendas ÷ leads
- ticket médio = faturamento ÷ vendas
- ROAS = faturamento ÷ investimento

Se o divisor não existe ou é zero, o número fica —.

A calculadora só lê esses números na hora. O valor digitado não é salvo. Vendas necessárias = faturamento desejado ÷ ticket. Leads = vendas necessárias ÷ taxa lead→venda. Investimento = leads necessários × custo por lead.

A tabela diária acrescenta leads, vendas, investimento e valor a partir de `negocio.dias`. Dia sem esse registro mostra — nessas colunas.

## Publicação

Cloudflare Pages publica a raiz, sem build. O site no ar é https://calendario-chris.pages.dev. O GitHub Pages não executa o worker, então fica desligado para o `data.json` não ficar aberto.

A página de senha em `_worker.js` usa o mesmo tema claro. A produção usa `_worker.js`, enviado sem bundle: `export default { fetch }` entrega o arquivo estático com `env.ASSETS.fetch(request)` só depois da senha. O bundle de `functions/` falhava com `node:stream` e não entra no deploy. A senha vem só da variável `PAINEL_SENHA`, gravada com `wrangler pages secret put`. Não há senha no repositório. O cookie de sessão é `HttpOnly`, `Secure` e `SameSite=Lax`, vale 30 dias e carrega um prazo assinado com HMAC-SHA256 usando essa senha. O `_headers` manda o navegador não guardar `data.json`.
