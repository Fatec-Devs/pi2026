# Inventário de dados e checklist LGPD

Este inventário descreve os campos definidos no código do Pi-app-2026. A classificação é funcional, não substitui a validação do controlador nem uma análise jurídica.

| Grupo e campos | Finalidade | Armazenamento | Quem acessa |
|---|---|---|---|
| Conta: nome, e-mail, hash de senha, perfil, telefone, ativo e timestamps (`User`) | Criar conta, autenticar e operar o sistema | MongoDB; senha em bcrypt; telefone cifrado em AES-256-GCM | Titular para seus próprios dados; administrador para gestão |
| Cadastro de cliente: nome, documento/CPF, telefone, endereço e observações (`Client`) | Identificar/contatar cliente e prestar serviço | MongoDB; documento, telefone, endereço e observações cifrados em AES-256-GCM; HMAC do documento para unicidade | Titular para próprio cadastro; administrador para gestão |
| Ordem de serviço: cliente, máquina, serviços, materiais, custos, datas e notas (`ServiceOrder`) | Orçar, executar, agendar e manter registro operacional/financeiro | MongoDB; descrição e textos livres cifrados; referências e valores estruturados | Titular somente nas próprias ordens; administrador nas operações |
| Consentimento: titular, finalidade, versão, concessão e revogação (`Consent`) | Provar concessão e revogação do consentimento | MongoDB, timestamps explícitos | Titular vê os próprios; administrador conforme acesso operacional ao banco |
| Pedidos de privacidade: tipo, detalhes, estado e análise (`PrivacyRequest`) | Acompanhar pedidos de acesso, correção ou exclusão | MongoDB; detalhes e justificativas cifrados em AES-256-GCM | Titular vê os próprios; administrador analisa |
| Auditoria: ator/perfil, ação, recurso, IP e timestamp (`AuditLog`) | Rastrear ações críticas e tentativas de login | MongoDB, escrita append-only na aplicação | Apenas administrador pela API |

O repositório não modela dados de saúde ou biométricos. Campos livres (observações e descrições) podem receber conteúdo não previsto; a interface e os procedimentos operacionais devem desencorajar dados sensíveis desnecessários. O repositório não define localização/replicação/backup do banco nem os operadores da hospedagem.

## Checklist de implementação

- [x] Senhas armazenadas com bcrypt, nunca em texto puro.
- [x] RBAC básico: cliente limitado aos próprios dados/ordens; rotas administrativas protegidas.
- [x] Concessão de consentimento registrada com finalidade, versão e horário; revogação registrada.
- [x] Endpoint de exportação e fluxo autenticado para pedidos de acesso/correção/exclusão.
- [x] Campos pessoais e textos livres selecionados cifrados com AES-256-GCM; CPF indexado por HMAC.
- [x] Registro de login bem-sucedido/falha e de operações críticas; consulta de auditoria restrita a administrador.
- [x] API não fornece operações de edição/exclusão de logs; middleware do modelo rejeita mutações.
- [x] Segredos e chave criptográfica exigidos no ambiente; sem senha administrativa padrão embutida; CORS em lista explícita e bind local por padrão.
- [ ] Não executar o script legado `MongoScript/seed.js`: ele contém contas de demonstração e dados pessoais fixos; substituir por provisionamento seguro antes de reutilizar.
- [ ] Definir e implementar prazo de retenção, processo de execução de exclusões e política para dados que precisem ser retidos.
- [ ] Informar canal de contato do controlador e validar finalidades/base legal com o responsável pelo tratamento.
- [ ] Configurar permissões/criptografia/backup do MongoDB e gestão/rotação das chaves no ambiente implantado.

## Implantação e migração

Configure `JWT_SECRET` com pelo menos 32 caracteres aleatórios e `DATA_ENCRYPTION_KEY` como chave base64 de 32 bytes. Antes de ativar a nova versão sobre uma base já existente, faça backup e execute `npm run migrate:encrypt-pii` em `backend/`; a migração é idempotente para valores já cifrados. A perda ou rotação sem migração da chave de dados torna os campos cifrados irrecuperáveis.

Para criar o primeiro administrador, configure `BOOTSTRAP_ADMIN_EMAIL` e `BOOTSTRAP_ADMIN_PASSWORD` (mínimo 12 caracteres) apenas no primeiro arranque; a conta só é criada se ainda não existir. Remova a senha de bootstrap do ambiente após a criação.
