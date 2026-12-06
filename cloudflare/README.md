# Pedidos simulados com Workers e D1

O Worker serve o catálogo e registra pedidos simulados em D1. A cobrança e a entrega ficam na simulação. O banco guarda os itens, a região, os valores em centavos e o método escolhido, sem nome, endereço ou dados de cartão.

## Teste local

A partir deste diretório, rode `node prepare.mjs` para montar o site com base em `../outputs`. Em Node.js 22.13 ou superior, rode `node test.mjs` para testar o Worker e a migração com SQLite.

Com Wrangler disponível, aplique `npx wrangler d1 migrations apply bubassauro-pedidos --local` e rode `npx wrangler dev`. O endereço local exibido pelo Wrangler usa o banco de desenvolvimento.

## Publicação

Entre na conta com `npx wrangler login`. Crie o banco com `npx wrangler d1 create bubassauro-pedidos` e coloque o identificador retornado em `database_id` no arquivo `wrangler.toml`. Rode `node prepare.mjs`, `npx wrangler d1 migrations apply bubassauro-pedidos --remote` e `npx wrangler deploy`.

No painel Cloudflare, abra o banco D1 e consulte a tabela `demo_orders` para ver os pedidos. O endereço publicado no Worker inclui o catálogo e a API na mesma origem.

## Pix no ambiente de teste

O módulo `woovi-sandbox.mjs` segue o exemplo oficial da Woovi. Ele usa apenas a API sandbox. Para habilitar a opção de teste, aplique `0002_woovi_sandbox.sql` no D1 e configure o AppID do sandbox como segredo `WOOVI_SANDBOX_APP_ID` no Worker. Sem esse segredo, Pix e débito funcionam como simulações locais de pagamento. O checkout consulta o status da Woovi enquanto o carrinho está aberto. Os dados do cartão não são coletados.
