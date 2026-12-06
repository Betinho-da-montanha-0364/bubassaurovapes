# BubassauroVapes

Catálogo em HTML, CSS e JavaScript com busca, filtros, galerias, favoritos, guia de escolha e carrinho.

**Desenvolvimento congelado em 06/12/2026.** Consulte o [registro da versão, orçamento e pendências](CONGELAMENTO.md).

## Endereços

| Versão | Onde ficam os pedidos |
| --- | --- |
| [Site na Cloudflare](https://bubassaurovapes-pedidos.da6021217.workers.dev/) | Os pedidos simulados são gravados no D1. |
| [Catálogo no GitHub Pages](https://betinho-da-montanha-0364.github.io/bubassaurovapes/) | O histórico simulado fica no navegador. |
| [Medusa Admin de teste](https://bubassauro-medusa-teste-ium1.onrender.com/app) | Ambiente separado para catálogo e gestão. O site ainda registra os pedidos no D1. |
| [HTML para celular](https://github.com/Betinho-da-montanha-0364/bubassaurovapes/actions/workflows/mobile.yml) | O HTML funciona sem conexão. Baixe o arquivo em **Artifacts** na execução do GitHub Actions. |

## Código e publicação

Os arquivos `pages-site-*.zip` contêm o catálogo e as imagens. A pasta [pages-overlay](pages-overlay) contém o HTML e o JavaScript atualizados. Para montar o site a partir do repositório, execute `bash build-site.sh` no diretório `cloudflare`. Os arquivos prontos ficam em `cloudflare/site`.

- [Cloudflare Worker, banco D1, testes e Pix sandbox](cloudflare/README.md).
- [Medusa, importação de catálogo e acesso administrativo](medusa/README.md).
- [Validação do Medusa no GitHub Actions](https://github.com/Betinho-da-montanha-0364/bubassaurovapes/actions/workflows/medusa.yml).

## Status dos pagamentos

O checkout calcula o total em reais e soma **R$ 15,99** de frete simulado para **Centro-Oeste, Sudeste ou Sul**. Pix e débito aparecem como opções de teste. O site **não recebe dinheiro** e não tem conta de recebimento vinculada.

O código da Woovi usa somente o ambiente sandbox. A integração foi validada com respostas simuladas. Para testar com a API da Woovi, é necessário configurar o AppID do sandbox como segredo `WOOVI_SANDBOX_APP_ID` no Worker. Nenhuma chave deve ser salva neste repositório.

Para receber dinheiro, o provedor aprovado para a operação precisa gerar a cobrança por pedido, confirmar o pagamento e liquidar o valor na conta indicada no contrato. Cloudflare, D1, Medusa e GitHub não guardam saldo do lojista. A moeda cobrada do cliente e a moeda creditada na conta dependem do provedor e precisam ser verificadas separadamente.

## Pendências

1. Configurar o primeiro administrador do Medusa e revisar os rascunhos importados, com estoque, preços e canal de venda.
2. Ligar o site à API do Medusa e testar o fluxo de pedidos, sem interromper a versão atual.
3. Configurar e testar o Pix sandbox ou definir um provedor apto a processar a operação antes de integrar pagamentos reais.
