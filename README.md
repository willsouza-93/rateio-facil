# rateio-facil

App para descomplicar a divisão de custos do rolê! PWA estática, sem backend e com dados locais no navegador.

## Como executar

Requer Node.js 24 (utilizado também na CI).

```sh
npm ci
npm run serve
```

Abra http://127.0.0.1:4173. O servidor de teste serve somente os arquivos do aplicativo.

## Núcleo modular

O aplicativo usa ES Modules nativos, sem bundler e sem dependências de runtime. Os testes e o servidor continuam em CommonJS no Node.js 24.

| Módulo | Responsabilidade |
| --- | --- |
| `src/domain/money.mjs` | Interpretação e formatação de centavos, divisão determinística |
| `src/domain/ledger.mjs` | Validação de novos itens e remoção de participantes |
| `src/domain/allocation.mjs` | Alocação igualitária/pessoal e registro dos adiantamentos |
| `src/domain/settlement.mjs` | Resumo com saldos e plano de transferências |
| `src/infrastructure/state-codec.mjs` | Leitura, validação e normalização de dados persistidos |
| `src/application/drafts.mjs` | Compatibilidade de rascunhos diante de alterações remotas |

`app.js` importa as operações que utiliza diretamente. O domínio não depende do navegador, do codec ou da aplicação. A chave e o formato de armazenamento permanecem inalterados; atualizar os ativos do PWA não migra os dados. O restante de `app.js` será modularizado na fase seguinte.

## Testes automatizados

```sh
npm run test:unit
npx playwright install --with-deps chromium firefox webkit
npm run test:e2e
# ou, para um projeto:
npm run test:e2e -- --project=chromium
```

- **Unidade (Node):** parsing monetário, validação, rateio, acerto de saldos, remoção de participante, migração de estado, 1.000 cenários determinísticos e contratos do Service Worker.
- **E2E (Playwright):** CRUD, arredondamento, relatório para impressão, persistência, conflito entre abas, erros de armazenamento, segurança de entradas, foco/teclado, responsividade e modo offline.
- **CI:** GitHub Actions executa unidade e E2E nos projetos Chromium, Firefox, WebKit e Chromium mobile (emulação). Relatórios HTML, screenshots e traces de falhas ficam nos artefatos da execução. O teste offline é executado no Chromium desktop.

### Organização da suíte

- `tests/unit/` e `tests/e2e/`: cenários e asserções por responsabilidade.
- `tests/pages/`: Page Object Model do Rateio Fácil, composto por componentes de pessoas, notas, itens e resumo. Locators e ações de interface permanecem nesses módulos; asserções de negócio ficam nos specs.
- `tests/fixtures/unit/`: builders, entradas, resultados esperados e cenários determinísticos dos unitários.
- `tests/fixtures/e2e/`: fixtures Playwright e dados de cada contexto em `data/`. `rateio` fornece a página sem navegar; `seededRateio` prepara um rateio básico na página da própria execução. Cenários que controlam a navegação inicial, como falha de armazenamento ou offline, usam setup explícito.
- `tests/helpers/`: utilitários puros reutilizáveis.
- `tests/support/`: servidor estático, interações técnicas, acesso e fault injection de armazenamento, PWA e harness do service worker.

Execute os níveis de teste independentemente com os comandos acima. Não há um comando agregado; a CI já executa unidade e E2E em jobs separados. Não há retries automáticos e o paralelismo utiliza dois workers por execução.

Para diagnosticar localmente com um Chromium externo, a variável opcional `CHROMIUM_PATH` aponta para o executável; use somente os projetos Chromium nesse modo. O padrão da CI utiliza os navegadores instalados pelo Playwright.

## Regras de valores e persistência

- Valores novos devem ser explícitos, não negativos e ter até duas casas decimais. Um item de R$ 0,00 exige nome. Aceita `12,90`, `12.90` e `1.234,56`; `1.234` é interpretado como milhar. Limite de R$ 999.999.999,99 por rateio (soma absoluta dos itens).
- Totais e transferências são calculados em centavos inteiros; o resto da divisão é alocado, um centavo por pessoa, seguindo a ordem de cadastro. O resumo mostra o intervalo quando as cotas diferem.
- Itens compartilhados não possuem dono. Excluir pessoa ainda exclui as notas que ela pagou e os itens pessoais dela, mediante confirmação.
- A chave histórica de armazenamento permanece. Dados estruturalmente válidos são lidos, donos de itens compartilhados são ignorados, valores históricos vazios são tratados como zero e negativos reconhecíveis continuam contabilizados. O valor textual passa pela regra de interpretação corrigida (por exemplo, `12.90` passa a significar R$ 12,90).
- Dados inválidos são preservados no armazenamento original; o app avisa se operar apenas em memória. Limpar tudo exige confirmação explícita. Entre abas, o app sincroniza alterações, compara o estado antes de gravar e usa Web Locks quando suportado. Se houver rascunhos ou edição em andamento, a atualização remota é adiada sem limpar os formulários. Ao salvar, mudanças independentes são incorporadas; alterações no mesmo registro ou referências removidas bloqueiam a gravação e preservam o rascunho. O descarte explícito exige confirmação. Os rascunhos pertencem à sessão aberta (não são persistidos após recarregar a página). Em navegadores sem Web Locks a proteção é otimista, não uma transação atômica.

O app continua estático em produção: o Node e o Playwright são ferramentas de desenvolvimento/teste.
