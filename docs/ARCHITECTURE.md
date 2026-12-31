# Rateio Fácil — arquitetura e plano de evolução

**Status:** direção arquitetural acordada em 29/12/2026. A extração inicial do núcleo (Fase 2) segue a fronteira descrita em 3.3; a modularização da aplicação/UI e os requisitos novos serão entregues em incrementos posteriores. Referência técnica inicial: `main` no merge do PR #7 (`4828e6782a514379c06d87080d8d7221f7f01568`).

[Contexto de domínio](../CONTEXT.md) · [Especificação e critérios de aceite](SPEC.md)

## 1. Decisão arquitetural

Adotar uma **arquitetura modular em camadas**, com a apresentação organizada por funcionalidade e um núcleo de cálculo puro em JavaScript. Preservar ES Modules nativos, PWA local-first, deploy estático, Node Test Runner e Playwright; não introduzir framework, bundler ou backend para atender aos requisitos individuais.

A complexidade adicional do Réveillon está na alocação das despesas e no acerto financeiro, não na tecnologia de apresentação. Ports and Adapters serão empregados pontualmente em fronteiras com variação real (persistência e futura publicação), sem uma arquitetura hexagonal completa, classes genéricas de repositório ou um contêiner de injeção de dependências.

| Alternativa | Avaliação |
| --- | --- |
| Camadas modulares + UI por funcionalidade | Escolhida. Isola domínio, coordenação de estado, efeitos externos e interação; favorece testes e uma migração incremental. |
| Feature-based integral | Boa localização de funcionalidades, mas o domínio de participantes, períodos, despesas e cotas é fortemente relacionado. Vários estados por funcionalidade ou dependências cruzadas facilitariam inconsistências. Aproveitar apenas a organização da UI. |
| Hexagonal integral | Isolamento adequado se houver múltiplos adaptadores, interfaces ou integrações complexas; hoje a quantidade de cerimônia seria maior que o benefício. Introduzir fronteiras apenas onde houver necessidade. |

Consequências: a entrada da aplicação coordena a composição; regras puras não importam o navegador; mudanças de interface não reescrevem cálculos; o módulo de persistência concentra as garantias de leitura/gravação. A arquitetura modular não implica criar um arquivo para cada função.

## 2. Diagnóstico da base inicial (PR #7)

A aplicação estática funciona em um contexto de rateio por navegador/origem. A refatoração deve preservar a entrega do PR #7 antes de evoluir o domínio.

| Atual | Responsabilidades acopladas / risco |
| --- | --- |
| `app.js` | Variáveis de estado, manipulação do DOM, formulários, CRUD, validação, persistência, Web Locks, sincronização/rebase, relatório, tutorial e ciclo de vida do PWA. |
| `rateio-core.js` | Parsing/validação monetária, rateio igualitário/pessoal, acerto, remoção de participante, decodificação do estado e compatibilidade dos rascunhos. Exportação global/CommonJS. |
| `index.html` | Markup e CSS embutido; scripts da aplicação carregados sem módulo. |
| `service-worker.js` e `tests/serve.cjs` | Lista explícita de ativos; mudanças de diretório/importação devem atualizar precache, MIME e allowlist. |
| `tests/e2e/rateio.spec.js` e `tests/unit/core.test.cjs` | Concentração de cenários e auxílio de preparação; intenção é organizar por comportamento e responsabilidade. Já existem testes específicos de rascunhos e service worker. |
| `package.json` e `playwright.config.js` | Comando agregado `test` além dos específicos; workers condicionais com o mesmo valor nas duas alternativas; oportunidades de simplificar sem alterar a política de qualidade. |

**Mapeamento de conceitos existentes para o alvo:** `people` contém nomes (vínculo por nome), `notes` reúne notas com pagador e itens `rateio` ou `pessoal`. `activeNoteId` e `expandedNotes` representam estado de navegação/apresentação. O termo legado `rateio` em um item significa dividido entre todos, diferente do conceito alvo de um Rateio independente. `getSummary` agrega cotas/saldos, `getPaymentPlan` sugere transferências, `decodeState` interpreta dados persistidos e `canRebaseDrafts` avalia mudanças concorrentes. A evolução separará esses conceitos, sem renomear ou reestruturar dados legados no primeiro PR de modularização.

## 3. Dependências e responsabilidades

```mermaid
flowchart TD
    Bootstrap["app.js · composição"] --> UI["UI · funcionalidades"]
    Bootstrap --> Application["Aplicação · casos de uso e sessão"]
    Bootstrap --> Browser["Infraestrutura · adaptadores de navegador"]
    UI --> Application
    Application --> Domain["Domínio · regras puras"]
    Application --> Port["Contratos mínimos de I/O"]
    Browser --> Port
    Browser --> Domain
```

- **Domínio:** invariantes do rateio, identidade e relacionamentos, critérios de elegibilidade, cotas, responsabilidade financeira, saldos e plano de acerto. Sem DOM, armazenamento, service worker, rede, relógio global ou diálogos. Dados necessários a cálculos (período, ordenação estável etc.) são recebidos explicitamente.
- **Aplicação:** coordena ações e consultas, estado da sessão, fluxo de mutações, prévias, confirmação, rascunhos e conflitos. Usa o núcleo puro e um contrato mínimo de persistência; não contém fórmulas de divisão nem renderização.
- **Infraestrutura:** implementa persistência, decodificação/serialização, comparação e trava quando disponível, eventos do navegador, preferências e ciclo de vida do PWA. Futuramente, adaptador de publicação de revisões. Não decide critérios de elegibilidade, peso ou justiça da divisão.
- **UI:** componentes/funções DOM organizados por funcionalidade; traduz intenções do usuário em comandos e resultados em apresentação. Usa operações da aplicação, não modifica estado diretamente nem grava em armazenamento. Não calcula cotas por conta própria.
- **Composição:** `app.js` conecta essas peças e inicializa a aplicação; não concentra o comportamento dos módulos.

A fonte de verdade para o conteúdo do rateio deve ser a sessão da aplicação, com regras executadas pelo domínio. Não manter cópias mutáveis independentes nos módulos de pessoas, notas e itens. Dados derivados (cotas, resumo, saldo) não são uma segunda fonte de verdade; resultados preservados por finalização/publicação são retratos explícitos, vinculados à revisão da qual derivam. Rascunhos e estado de interface são distinguíveis dos dados financeiros confirmados.

### 3.1 Organização alvo

Estrutura indicativa após a evolução do produto, não obrigação de criar antecipadamente todos os diretórios. Durante a refatoração preservadora, podem existir menos módulos enquanto houver uma única responsabilidade coesa.

```text
rateio-facil/
├── index.html
├── manifest.json
├── service-worker.js
├── icon.svg
├── src/
│   ├── app.js
│   ├── domain/
│   │   ├── money.js
│   │   ├── rateio/
│   │   │   ├── rateio.js
│   │   │   └── participation.js
│   │   ├── expenses/
│   │   │   └── expense.js
│   │   ├── allocation/
│   │   │   ├── eligibility.js
│   │   │   └── allocation.js
│   │   └── settlement/
│   │       └── settlement.js
│   ├── application/
│   │   ├── session.js
│   │   └── drafts.js
│   ├── infrastructure/
│   │   ├── storage.js
│   │   ├── state-codec.js
│   │   └── pwa.js
│   ├── ui/
│   │   ├── people.js
│   │   ├── notes.js
│   │   ├── items.js
│   │   ├── summary.js
│   │   ├── tutorial.js
│   │   └── report.js
│   └── styles/
│       └── app.css
├── tests/
├── playwright.config.js
├── package.json
├── CONTEXT.md
└── docs/
    ├── SPEC.md
    └── ARCHITECTURE.md
```

As funcionalidades de períodos, atividades, grupos, dependentes, pagamentos e publicação vão surgindo à medida que os requisitos forem implementados. O núcleo inicialmente extraído de `rateio-core.js` deve separar dinheiro, mutações do agregado e cálculo; a validação dos dados persistidos não deve virar uma coleção indistinta de funções de negócio. Módulos que só encaminham funções sem ocultar complexidade devem ser eliminados ou reunidos.

### 3.2 Fronteiras internas

| Limite | Entrada / saída conceituais | Por que existe |
| --- | --- | --- |
| Dinheiro | Texto/valor ↔ centavos validados; divisão determinística | Uma política monetária usada por todas as divisões. |
| Rateio / despesas | Estado + operação → novo estado válido ou erro de domínio | Preserva relacionamentos e invariantes de participantes, notas, despesas e compromissos. |
| Elegibilidade e alocação | Despesa, destinações e critérios explícitos → cotas explicáveis ou inconsistências | Concentra lógica de períodos/atividades, grupos, exceções e pesos; nenhuma regra duplicada na UI. |
| Responsabilidade e acerto | Cotas, responsáveis, adiantamentos e transferências realizadas → obrigações, saldos, sugestões de transferência | Isola o problema de quem responde pela despesa do problema de como quitar os saldos. |
| Sessão | Comando/consulta → resultado, estado confirmado ou conflito verificável | Evita expor estado global mutável; coordena operações, prévias e commit. |
| Persistência | Carregar, gravar condicionalmente e notificar alterações → resultado explícito | Fronteira pequena para o armazenamento do navegador e um adaptador em memória para testes. |
| Publicação (futuro) | Publicar projeção autorizada de uma revisão / consultar revisão publicada | Isola a rede do domínio e da persistência local; não expõe os rascunhos da sessão. |

Os nomes e assinaturas finais dependem da implementação de cada incremento. A intenção é uma interface pública pequena, que esconda o algoritmo e permita testar o módulo pelo seu comportamento, não uma camada de abstrações para cada operação.

### 3.3 Primeiro incremento do núcleo (Fase 2)

A implementação preservadora usa ES Modules com extensão `.mjs` nos módulos do núcleo para manter os limites explícitos sem alterar o formato CommonJS de configuração, fixtures e testes do Node 24. No navegador, `app.js` é carregado com `type="module"`. A exportação global/CommonJS de `rateio-core.js` deixa de existir; consumidores importam diretamente os módulos responsáveis.

```mermaid
flowchart TD
    App["app.js (composição ainda provisória)"] --> Money["domain/money"]
    App --> Ledger["domain/ledger"]
    App --> Settlement["domain/settlement"]
    App --> Codec["infrastructure/state-codec"]
    App --> Drafts["application/drafts"]
    Ledger --> Money
    Settlement --> Allocation["domain/allocation"]
    Codec --> Allocation
    Codec --> Money
    Allocation --> Money
```

- `allocateExpenses(notes, people)` produz cotas, despesas pessoais, valores adiantados e referências de itens em ordem estável, sem saldos ou transferências. `getSummary` compõe esse resultado com os saldos legados; `getPaymentPlan` recebe apenas os saldos. O codec valida os valores agregados pela mesma alocação, sem precisar produzir um plano de acerto.
- `ledger` concentra as regras de criação/edição de itens e remoção de participante existentes. `money` distingue a leitura tolerante de valores históricos da validação de novos valores. `drafts` permanece uma política pura da camada de aplicação.
- Chave, estrutura de estado e comportamento de cálculo não mudam. Saldo legado positivo indica valor a pagar, e negativo indica crédito. A versão do cache PWA muda juntamente com o grafo de módulos; o servidor de testes permite apenas os ativos da aplicação.
- Não são introduzidos modelos novos de rateio, períodos, grupos, pesos ou publicação. A estrutura de `app.js` será tratada na Fase 3.

## 4. Modelo conceitual do alvo

```mermaid
flowchart TD
    R["Rateio"] --> P["Participantes e responsáveis"]
    R --> T["Períodos"]
    R --> A["Atividades"]
    R --> G["Grupos de consumo"]
    R --> N["Notas e despesas"]
    R --> M["Transferências realizadas"]
    T --> E["Critérios da parcela"]
    A --> E
    G --> E
    P --> E
    N --> S["Parcelas de alocação"]
    S --> E
    E --> C["Cotas"]
    C --> O["Obrigações por responsável"]
    P --> O
    O --> B["Saldos e sugestões de acerto"]
    N -->|"Adiantamentos"| B
    M --> B
    R -.-> F["Revisões publicadas (futuro)"]
```

Um Rateio funciona como limite de consistência; referências e mutações de suas entidades não atravessam rateios implicitamente. Participantes, notas, despesas, atividades, grupos e transferências devem ter identificadores estáveis independentes de rótulos/nome quando o modelo evoluir. O modelo local não precisa antecipar tabelas de um backend.

**Motor de alocação (pipeline conceitual):**

1. Validar a despesa e as parcelas (inclusive conservação do valor em centavos).
2. Resolver os participantes sugeridos por critérios aplicáveis; critérios ausentes não restringem a seleção. Aplicar as exceções explícitas registradas para a parcela, sem confundi-las com edição dos critérios padrão.
3. Calcular as cotas por peso configurado (igualitário quando não diferenciado), com residual determinístico. Rejeitar parcela positiva quando não houver elegíveis/pesos válidos.
4. Atribuir cada cota ao seu responsável financeiro. O total não muda.
5. Agregar as obrigações, os adiantamentos de compras e as transferências já realizadas; gerar saldos e sugestões de acerto para os saldos restantes.

O módulo de acerto não precisa saber por que uma cota pertence a um grupo ou como os períodos foram divididos. O resumo deve conseguir explicar o cálculo a partir da alocação efetivamente aplicada. O algoritmo ponderado deverá ser especificado/testado antes de ser adotado; para pesos iguais, preservar as garantias do cálculo legado.

**Política de recálculo:** critérios padrão atuais e divisão aplicada anteriormente são distintos. O modelo precisa preservar os critérios/exceções efetivamente usados em cada parcela (ou seu resultado verificável e as informações para reproduzi-lo), para não derivar silenciosamente a história de uma configuração mutável. Alterações em lote produzem uma prévia, um escopo escolhido e uma mutação confirmada. A revisão finalizada congela obrigações; pagamentos continuam registráveis; reabrir permite atualizar a divisão preservando transferências. Não é necessário escolher event sourcing nem armazenar resultados redundantes para alcançar esse comportamento.

## 5. Persistência, evolução do modelo e concorrência

### 5.1 Primeira refatoração (sem mudança de comportamento)

- Manter a chave histórica `rateio_facil_state_v1`, formato de dados, valores, ordem de cadastro e semântica das operações existentes durante a extração de módulos.
- Continuar lendo os valores históricos conforme o contrato atual (inclusive valores reconhecíveis negativos/vazios e as regras de parsing), não descartar silenciosamente dados inválidos. Novas despesas continuam com validação não negativa e os limites existentes.
- Preservar estado de navegação e edição, rascunhos, confirmação para remoção/descarte e regras de exclusão já existentes. Alterar semântica destrutiva de remoção só em incremento de negócio aprovado. A refatoração não deve corrigir ou modificar requisitos distintos no mesmo PR inadvertidamente.

### 5.2 Evolução para múltiplos rateios

O modelo versionado e as migrações reais serão implementados na etapa funcional, não no PR de documentação nem na extração inicial. Basear a primeira migração na chave legada; transformar os dados válidos existentes em um rateio identificado, preservando IDs já existentes e criando IDs estáveis para referências baseadas em nome, sem alterar cotas legadas. Estado específico da visualização deve ser distinguível de dados de negócio.

A estratégia de armazenamento (mesma chave com envelope versionado ou nova chave com migração controlada) será decidida e testada no PR de migração; a origem legada deve permanecer recuperável até confirmação da migração. Garantir validação antes de gravar, repetição sem duplicar rateios, tratamento de falha/indisponibilidade, compatibilidade com versões ainda abertas e uma política explícita de recuperação. Não sobrescrever dados legados inválidos, desconhecidos ou que mudaram de revisão sem sinalização. A exportação/importação de rateios completos será uma funcionalidade posterior com versão e validação de conflito; não é requisito para concluir a extração preservadora.

### 5.3 Sessão e fluxo de persistência

```mermaid
sequenceDiagram
    participant UI
    participant Session as Sessão
    participant Storage as Persistência
    participant Domain as Domínio
    UI->>Session: intenção e rascunho
    Session->>Storage: iniciar escrita condicionada / ler sob trava quando disponível
    Storage-->>Session: estado persistido e referência de revisão
    Session->>Session: verificar base e compatibilidade do rascunho
    alt mudança compatível
        Session->>Domain: aplicar e validar operação
        Domain-->>Session: estado candidato
        Session->>Storage: gravar condicionado à mesma revisão, dentro da seção crítica
        alt gravação confirmada
            Storage-->>Session: sucesso
            Session-->>UI: novo estado confirmado
        else conflito ou falha
            Storage-->>Session: erro explícito
            Session-->>UI: preservar rascunho / restaurar estado confirmado
        end
    else alteração incompatível
        Session-->>UI: aviso de conflito, sem sobrescrever
    end
```

A seção crítica compreende leitura da base, verificação, aplicação e gravação (Web Locks quando suportado). Em navegadores sem Web Locks, continuar usando comparação otimista com detecção de conflito, reconhecendo que não constitui transação atômica. Notificações de outras abas não devem destruir rascunhos; rebase apenas mudanças demonstravelmente compatíveis e bloqueie conflitos no mesmo registro ou referência removida. O descarte é explícito. Preserve o contrato atual de rascunhos pertencentes à sessão aberta (não persistidos após recarregar), salvo requisito posterior aprovado.

O adaptador não pode assumir que uma prévia continua válida após outra aba alterar o estado. Na confirmação, revalidar revisão, escopo e invariantes. Um estado candidato rejeitado não se torna fonte de verdade do formulário nem do acerto salvo.

## 6. PWA, publicação e infraestrutura futura

### 6.1 Produto individual

Preservar deploy estático e execução offline. Usar ES Modules nativos (proposta: adoção consistente com `type: module` no pacote quando os módulos forem migrados; converter testes/configuração ou manter extensão `.cjs` explicitamente onde ainda necessária). Não adicionar dependências de execução apenas para organizar arquivos.

O service worker deve continuar permitindo atualização controlada pelo usuário e mantendo a coesão dos ativos de uma versão. Ao mover arquivos, atualizar lista de precache e versão de cache, incluindo todo módulo ES importado e CSS extraído; servir MIME correto; manter escopo/manifest/recursos existentes, regras de cache e fallback de navegação. Nunca servir HTML como resposta a uma importação JavaScript ausente. O servidor de testes deve acompanhar esses caminhos sem expor arbitrariamente o repositório. Validar carregamento da aplicação (inclusive primeira instalação do cache), reload offline após preparo, nova versão disponível e atualização sem mistura de ativos.

### 6.2 Produto compartilhado

Publicação explicitamente acionada pelo organizador via um futuro adaptador de rede. Um link persistente e atualizável exige uma infraestrutura de publicação remota; `localStorage` sozinho não compartilha dados entre pessoas/dispositivos. Não implementar essa infraestrutura no núcleo individual.

A revisão publicada é um retrato consistente, somente leitura, construído a partir dos dados que o organizador autorizou compartilhar. Uma edição local mantém a revisão remota anterior. Publicar disponibiliza uma nova revisão; novas consultas obtêm a revisão publicada mais recente, e consultas já abertas notificam sobre atualização e mantêm o aviso se adiada. Quando offline/incapaz de verificar revisão, não afirmar que está atualizada. Acesso, minimização de dados, validade/revogação do link, atomicidade da publicação e retenção precisam de definição/testes na etapa pertinente. Rascunhos e dados internos jamais são automaticamente publicados.

Três versionamentos com responsabilidades independentes:

| Versionamento | Objetivo |
| --- | --- |
| Aplicação/cache do PWA | Atualizar software e ativos de maneira coerente. |
| Modelo de dados | Validar e migrar estruturas persistidas/transportadas. |
| Revisão publicada do rateio | Identificar o conteúdo deliberadamente disponibilizado aos participantes. |

A colaboração futura pode exigir backend, autenticação/autorização, resolução de conflitos remotos e mudança na propriedade dos dados. Preparar identificadores estáveis, fronteiras de I/O e um modelo consistente, sem introduzir agora tecnologias, permissões ou endpoints especulativos. A arquitetura será reavaliada quando esse escopo entrar em execução.

## 7. Estratégia de testes

Primeiro reorganizar a suíte atual mantendo os cenários, dados e asserções de regressão. A estrutura a seguir é indicativa do alvo; adicione testes por requisito e profundidade apropriada, não por contagem de arquivos.

```text
tests/
├── unit/
│   ├── money.test.js
│   ├── allocation.test.js
│   ├── rateio.test.js
│   ├── settlement.test.js
│   ├── drafts.test.js
│   ├── state-codec.test.js
│   └── service-worker.test.js
├── integration/
│   ├── session.test.js
│   └── storage.test.js
├── e2e/
│   ├── people.spec.js
│   ├── notes.spec.js
│   ├── items.spec.js
│   ├── settlement.spec.js
│   ├── persistence.spec.js
│   ├── concurrency.spec.js
│   ├── accessibility.spec.js
│   ├── responsiveness.spec.js
│   ├── security.spec.js
│   └── pwa.spec.js
├── pages/
│   ├── rateio.page.js
│   └── components/
├── fixtures/
│   ├── e2e/
│   │   ├── rateio.fixture.js
│   │   └── data/
│   └── unit/
├── helpers/
└── support/
    └── server.cjs
```

- **Unitário:** módulos puros por sua interface pública. Tabelas de casos e testes determinísticos de propriedades (conservação de centavos, saldos somando zero, interseções, determinismo, atribuição de responsabilidade); validação de dados históricos e contratos do service worker.
- **Integração:** sessão e persistência através de seus contratos, com adaptador de memória controlável e cenários de conflito/erro/revisão; teste da implementação real do navegador quando necessário. Fakes não demonstram atomicidade real de Web Locks ou funcionamento offline; estes permanecem cobertos em navegador.
- **E2E:** jornadas essenciais por funcionalidade e perfil, reais no navegador, estados de erro e UX, incluindo publicação somente quando implementada. Page Object Model composto por componentes (sem God Page): locators e ações encapsulados em pages; cenários e asserções de negócio permanecem nos specs. Fixtures Playwright de escopo por teste preparam a sessão e fixtures de dados por contexto fornecem entradas e resultados esperados independentes do cálculo de produção. Helpers apenas para utilitários reutilizáveis; support concentra servidor, instrumentação, fault injection e harnesses técnicos. Locators semânticos, isolamento, Arrange/Act/Assert, sem sleeps fixos. Preservar ações de navegador explícitas necessárias à finalidade de um teste (por exemplo, teclado, viewport, offline ou impressão).
- **Não funcionais:** reusar regressões de segurança de entrada, acessibilidade, responsividade, concorrência, offline e cross-browser; adicionar metas de desempenho/volume apenas quando acordadas.

Matriz mínima de cobertura futura (IDs de [SPEC.md](SPEC.md)):

| Comportamento | Teste principal | Confirmação |
| --- | --- | --- |
| RF-01, RF-02, RF-03 | Unidades: rateios isolados, períodos e padrão/exceções da atividade | E2E de fluxo simples e estadia |
| RF-04, RF-05, RF-06, RF-07 | Unidades: interseções com sobreposição, despesas fracionadas, pesos/cotas/responsáveis, desistência | E2E da compra mista e configuração |
| RF-08, RF-09 | Integração: prévia, escopo, confirmação/cancelamento, reabertura e conflitos | E2E com alteração e aviso |
| RF-10 | Unidades: saldo, sugestões, transferências parciais/antecipadas | Integração de persistência e E2E de registro |
| RF-11 | Integração: publicar retrato consistente, falha de rede, revisão e leitura | E2E de publicação e consulta (etapa compartilhada) |
| RNF-01 a RNF-08 | Regressões específicas por nível | CI e validações manuais quando necessárias |

**Comandos alvo:** apenas `npm run test:unit`, `npm run test:integration` quando existir integração e `npm run test:e2e` para níveis independentes, mais `npm run serve` para servir o app. Remover o agregado `npm test` sem criar alias redundante, previamente atualizando documentação/pipeline/consumidores. Confirmar que a descoberta encontra todos os novos specs com Node 24 no ambiente local e CI.

Preservar jobs independentes na CI por nível e a matriz Playwright (Chromium desktop, Firefox, WebKit, Chromium mobile por emulação), sem fail-fast da matriz e com artefatos de diagnóstico. `forbidOnly` ativo em CI; manter política explícita de não ocultar flakes com retries. Usar `fullyParallel` somente com isolamento comprovado; simplificar `workers: process.env.CI ? 2 : 2` para `workers: 2` se a política continuar sendo 2 em ambos os ambientes (alteração de capacidade local/CI merece decisão separada). Preservar o escopo restrito do teste offline em Chromium desktop até validar outros projetos. Os skips intencionais devem estar identificados, não confundidos com falhas.

Antes da primeira alteração estrutural, registrar baseline executada, inventário de cenários e asserções principais, e comparar após cada extração. O objetivo é não perder cobertura nem comportamento; contagem igual de testes sozinha não é prova de regressão preservada.

## 8. Roadmap de implementação incremental

Cada incremento em PR revisável, com testes de regressão e critérios de aceite, sem misturar refatoração e mudança funcional quando evitável.

| Fase | Entrega | Condição de saída |
| --- | --- | --- |
| 0 — Contrato | Contexto, especificação, arquitetura | Revisão do produto e alinhamento de escopo; nenhuma mudança de runtime. |
| 1 — Suíte | Separar specs e auxílio realmente compartilhado, ajustar scripts/configuração e CI | Cenários e asserções anteriores preservados, níveis independentes, baseline verde na matriz. |
| 2 — Núcleo | Introduzir ES Modules, extrair dinheiro, regras, alocação igualitária/pessoal, acerto, codec e política de rascunhos | Domínio testável em Node sem navegador, cálculo e formato persistido invariantes; adequar precache/servidor a cada movimento de ativos. |
| 3 — Aplicação e UI | Extrair sessão, persistência, concorrência, UI por funcionalidade e CSS; `app.js` como composição | Regressão completa, proteção multiaba, foco, impressão e PWA offline preservados; sem CRUD ou cálculo escondidos no bootstrap. |
| 4 — Rateios independentes | Identidades estáveis, versão/migração do modelo e seleção/criação de rateios (RF-01) | Migração testada incluindo falha e repetição; isolamento e compatibilidade com dados do usuário. |
| 5 — Motor seletivo | Períodos/atividades, grupos, parcelas de despesa e exceções (RF-02 a RF-05, RF-07, RF-08) | Regras de estadia, compra mista e presença/consumo comprovadas; prévia e recálculo explícitos. |
| 6 — Proporções e dependentes | Pesos, responsabilidades e resolução das decisões pendentes concretas (RF-06) | Centavos conservados; obrigação por responsável explicável, sem duplicação. |
| 7 — Ciclo de vida e acerto | Finalização/reabertura, transferências manuais, saldos restantes (RF-09, RF-10) | Pagamentos parciais/antecipados, recálculo com histórico preservado, estado financeiro independente. |
| 8 — Portabilidade e compartilhamento | Exportar/importar, publicação controlada e consulta por link (RF-11) | Segurança/privacidade e regras de revisão definidas, snapshots sem rascunhos, aviso de revisão desatualizada. |
| Futuro — Colaboração | Avaliar identidade, edição por vários usuários e sincronização remota | Decisão arquitetural específica e nova modelagem de acesso/concorrência antes de implementação. |

Na fase de motor seletivo, a primeira versão pode implementar seleção manual para validar o núcleo antes da conveniência de períodos e grupos; a saída da fase permanece o conjunto de critérios acordados. O requisito simples permanece utilizável em todas as fases. Sequência e tamanho dos PRs podem ser revistos se facilitar migrações e regressão, sem retirar decisões aprovadas. Os pontos em aberto em [SPEC.md](SPEC.md#6-pontos-a-definir-antes-da-funcionalidade-correspondente) devem ser resolvidos antes da entrega associada, não preenchidos silenciosamente durante a implementação.
