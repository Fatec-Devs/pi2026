# Política de privacidade — Pi-app-2026

**Versão 1.0**

O Pi-app-2026 é um sistema de gestão de oficina. Esta política explica, em linguagem simples, quais dados o sistema utiliza e para quê.

## Dados e finalidades

O cadastro utiliza nome, e-mail e senha para identificar e autenticar a conta. Telefone, CPF/documento e endereço são opcionais no cadastro e podem ser usados para contato e identificação do cliente na prestação do serviço. Ordens de serviço podem conter máquina, serviços solicitados, agendamentos, materiais, valores e observações; esses dados são usados para executar e acompanhar o serviço e manter os registros operacionais e financeiros relacionados.

Senhas são armazenadas como hash bcrypt. CPF/documento, telefone, endereço, observações de cliente e textos de ordens de serviço são criptografados pela aplicação antes de serem gravados no MongoDB. O sistema não solicita dados de saúde ou biométricos. Evite inserir dados pessoais sensíveis em campos livres.

## Acesso e armazenamento

O cliente autenticado pode consultar seus próprios dados e ordens de serviço. Administradores podem consultar e gerenciar dados operacionais dos clientes. Registros de auditoria são acessíveis apenas a administradores e não incluem senhas nem o conteúdo enviado nos formulários. Os dados ficam no MongoDB configurado para a instalação; a localização, os operadores do banco e as medidas de infraestrutura dependem do ambiente implantado.

## Seus direitos e consentimento

No cadastro, o sistema registra o aceite da finalidade de gestão da conta e prestação dos serviços, com horário e versão desta política. O consentimento pode ser revogado pela API autenticada `PATCH /api/privacy/consents/{consentId}/revoke`. A revogação é registrada, mas não exclui automaticamente a conta nem os registros que possam ser necessários à operação ou a obrigações legais.

Para obter uma cópia dos dados, use `GET /api/privacy/data-export`. Para solicitar acesso, correção ou exclusão, use `POST /api/privacy/requests` com `type` igual a `ACCESS`, `CORRECTION` ou `DELETION`. O andamento pode ser consultado em `GET /api/privacy/requests/me`. A solicitação é analisada por um administrador; pedidos de exclusão podem exigir avaliação de retenção legal/operacional antes de qualquer remoção.

## Retenção e contato

O sistema ainda não automatiza prazos de retenção nem a execução de pedidos de exclusão. Até a definição de uma política de retenção pela organização responsável, pedidos devem ser tratados individualmente pelo administrador. O canal de contato do controlador deve ser informado pela organização responsável antes da implantação.
