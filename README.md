# BUBASSAUROVAPES

Catálogo com galerias, favoritos, guia de escolha e carrinho com simulação de pedidos.

## Versões publicadas

- [Checkout hospedado na Cloudflare](https://bubassaurovapes-pedidos.da6021217.workers.dev/) com pedidos simulados gravados no D1.
- [Catálogo no GitHub Pages](https://betinho-da-montanha-0364.github.io/bubassaurovapes/) com histórico no navegador.
- [HTML para celular](https://github.com/Betinho-da-montanha-0364/bubassaurovapes/actions/workflows/mobile.yml) nos artefatos da execução do fluxo de geração.

## Arquivos e testes

A publicação monta o catálogo e as imagens a partir de `pages-site-*.zip` e aplica os ajustes da pasta [pages-overlay](pages-overlay). A configuração do Worker, as migrações do D1 e as instruções de teste ficam em [cloudflare](cloudflare/README.md).

Para gerar uma cópia local do site, execute `bash build-site.sh` na pasta `cloudflare`. O site preparado fica em `cloudflare/site`. O workflow de celular empacota o catálogo, o JavaScript e as imagens em um único HTML e valida que ele carrega sem arquivos externos.

## Pagamentos

O fluxo registra pedidos simulados. O código da Woovi usa a API de teste e depende do segredo `WOOVI_SANDBOX_APP_ID` no Worker. Credenciais ficam no painel da Cloudflare.
