# Medusa para a BubassauroVapes

Projeto Medusa v2 para catálogo, estoque, clientes e pedidos. O site público continua com o carrinho atual enquanto o novo servidor é validado. O módulo de Pix de teste continua na Cloudflare.

## Catálogo

Na cópia deste repositório, execute `bash build-site.sh` no diretório `cloudflare` para extrair a versão atual do catálogo. Volte à raiz e execute `node medusa/export-catalog.mjs`. O CSV gerado fica em `medusa/catalogo-medusa.csv` e também aparece nos artefatos do workflow Validar Medusa.

O arquivo usa os cabeçalhos do importador do Medusa Admin, com produtos em rascunho, preços de referência em BRL, variantes e links das imagens. Os SKUs recebem prefixo BUBA e identificadores estáveis do catálogo atual. A disponibilidade das fontes é mantida como metadado. Os saldos de estoque precisam ser cadastrados no Medusa.

## Inicialização e publicação

Use Node.js 24 LTS e um PostgreSQL. Copie `.env.example` para `.env`, configure a conexão do banco e gere segredos distintos para JWT e cookies. Em `medusa`, execute `npm install`, `npm run migrate` e `npm run dev`. Crie o primeiro administrador com o comando `npx medusa user` e os argumentos da documentação.

No painel, configure a moeda BRL e o canal de vendas, importe o CSV e confira preços, estoque e imagens antes de publicar produtos. O [painel de teste já está publicado no Render](https://bubassauro-medusa-teste-ium1.onrender.com/app). A interface atual será ligada à Store API após cadastrar o administrador e preparar o canal de venda.

## Ambiente de teste no Render

A conta inicial pode ser criada na próxima implantação usando as variáveis `MEDUSA_INITIAL_ADMIN_EMAIL` e `MEDUSA_INITIAL_ADMIN_PASSWORD` na página **Environment** do serviço Render. Defina a senha diretamente no Render e remova as duas variáveis após confirmar o acesso ao Admin. O processo de criação registra apenas o resultado, sem imprimir o valor da senha.

No Render gratuito, `MEDUSA_IMPORT_BACKGROUND=true` importa até 40 novos rascunhos por execução, depois que o painel está disponível. O processo ignora identificadores já presentes. A opção `MEDUSA_IMPORT_ON_START` fica desativada nesse ambiente. Os pedidos do site existente continuam no D1.

Em 6 de dezembro de 2026, a validação do GitHub importou **672 registros** como rascunho em PostgreSQL de teste e confirmou que reexecutar não cria duplicatas. No Render, o processo em segundo plano já registrou lotes de 40 produtos. Isso não significa que todos os rascunhos já foram importados no banco hospedado. O banco gratuito expira em **30 dias**. Este ambiente é de teste.
