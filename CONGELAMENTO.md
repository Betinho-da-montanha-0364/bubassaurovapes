# Congelamento da versão de 06/12/2026

Esta versão encerra a etapa de desenvolvimento. A retomada depende de uma nova instrução do responsável pelo projeto. Os ambientes publicados continuam disponíveis conforme os limites dos serviços contratados.

## Estado ao congelar

| Componente | Estado |
| --- | --- |
| Site e catálogo | Publicados na [Cloudflare](https://bubassaurovapes-pedidos.da6021217.workers.dev/) e no [GitHub Pages](https://betinho-da-montanha-0364.github.io/bubassaurovapes/). |
| Pedidos | Simulações gravadas em `demo_orders` no D1 da Cloudflare. No GitHub Pages e no HTML para celular, o histórico fica no navegador. |
| Frete | R$ 15,99 por pedido simulado para Centro-Oeste, Sudeste e Sul. O custo real da transportadora ainda precisa ser cotado. |
| Woovi | Código preparado para sandbox, validado com respostas simuladas. A execução na Woovi depende do AppID de teste guardado como segredo na Cloudflare. |
| Recebimento | Nenhuma conta de repasse vinculada. Pix e débito não geram cobranças reais. |
| Medusa | [Painel de teste no Render](https://bubassauro-medusa-teste-ium1.onrender.com/app). A importação em lotes registrou rascunhos e o catálogo completo foi validado em PostgreSQL isolado. O administrador e a conexão do site ao Medusa continuam pendentes. O PostgreSQL gratuito do Render expira em 30 dias. |
| Versão offline | [GitHub Actions de geração do HTML](https://github.com/Betinho-da-montanha-0364/bubassaurovapes/actions/workflows/mobile.yml). O HTML é gerado como artefato e pode ser recriado pelo workflow. |

## Orçamento de referência

Valores de referência consultados em 06/12/2026. O ambiente de teste usa planos gratuitos enquanto permanecer nas cotas. A coluna de referência não representa contratação ou aprovação dos serviços.

| Item | Referência |
| --- | --- |
| Domínio próprio | Um `.com.br` custa R$ 40 por ano no Registro.br, se disponível. O endereço atual pode ser usado sem domínio próprio. [Registro.br](https://registro.br/dominio) |
| Cloudflare Workers e D1 | Plano gratuito dentro das cotas. Workers Paid parte de US$ 5 por mês e pode cobrar excedentes. [Workers](https://developers.cloudflare.com/workers/platform/pricing/) · [D1](https://developers.cloudflare.com/d1/platform/pricing/) |
| Servidor Medusa | Render com 2 GB de RAM tem como referência US$ 25 por mês só pelo servidor. PostgreSQL, Redis, armazenamento e backups dependem da configuração. [Render](https://render.com/pricing) · [Medusa](https://docs.medusajs.com/learn/deployment/general) |
| Pix | Woovi anuncia R$ 0,85 por Pix confirmado ou 0,80%, com mínimo de R$ 0,50 e máximo de R$ 5 por transação, conforme plano e aprovação. [Woovi](https://woovi.com/planos-e-precos/) |
| Débito | Taxa por venda e prazo de repasse dependem de um provedor que confirme débito online e aceite a operação. |
| Banco e câmbio | Tarifa de manutenção, saque, transferência e conversão de moeda dependem da conta contratada. Cobrar em reais e receber em reais são condições separadas. |
| Estoque e logística | Mercadoria, embalagem, etiquetas, transporte, rastreio, devoluções e reenvios. Orçar por região, peso e volume. |
| Operação | Formalização, contabilidade, tributos, emissão fiscal, licenças, suporte, manutenção e serviços opcionais contratados. |

## Para retomar

1. Configurar o AppID do sandbox diretamente na Cloudflare e testar a geração do QR Code, o Pix Copia e Cola e a confirmação automática.
2. Criar o administrador do Medusa, revisar os produtos em rascunho e cadastrar preços e estoque próprios. Validar o canal de venda e ligar o site à API do Medusa.
3. Definir o provedor que aceite a operação e a conta de repasse, confirmar moedas, débito e tarifas. Só então integrar e validar pagamentos reais com a confirmação do provedor.
4. Validar envio, rastreio e pós-venda. Registrar domínio próprio se desejado.

As credenciais ficam nos painéis da Cloudflare e do Render. Este registro documenta a versão e não muda permissões do repositório nem suspende contas ou serviços.
