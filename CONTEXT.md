# Rateio Fácil — contexto de domínio

O Rateio Fácil organiza despesas de uma ocasião (churrasco, viagem, festa, estadia ou refeição), determina a responsabilidade financeira de cada pessoa e calcula os acertos de contas. Deve continuar simples para uma divisão igualitária, permitindo critérios adicionais quando a situação exigir.

Este é o vocabulário acordado para o domínio em evolução, não uma descrição de funcionalidades já entregues. Para regras e critérios de aceite, consulte [docs/SPEC.md](docs/SPEC.md); para as decisões técnicas, [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Linguagem

### Ocasião e pessoas

**Rateio**: conjunto independente de pessoas, períodos, atividades, despesas, responsabilidades e acertos relativos a uma ocasião. Não é sinônimo do algoritmo que divide uma despesa.
_Evitar_: evento como segunda entidade obrigatória, conta global.

**Organizador**: pessoa que administra as informações e decisões do rateio, inclusive as regras acordadas com os demais participantes. Sua função de organização não implica automaticamente pagar ou consumir.

**Participante**: pessoa incluída em um rateio, podendo ter presença, consumo e responsabilidade financeira diferentes. Sua inclusão no rateio não implica elegibilidade para todas as despesas.

**Participação**: vínculo de uma pessoa com um período ou atividade do rateio. Indica participação prevista ou efetiva conforme a informação registrada, e não uma obrigação financeira automática.

**Dependente**: participante cuja cota, quando houver, é atribuída financeiramente a um responsável. Uma criança pode ser dependente e não necessariamente participar de todas as divisões.

**Responsável financeiro**: participante que assume a obrigação de pagar uma cota própria ou atribuída a um dependente. Não é necessariamente quem realizou a compra.

**Pagador da despesa**: participante que antecipou o valor de uma despesa a um fornecedor ou estabelecimento. Pode não ser seu beneficiário ou responsável final.
_Evitar_: misturar pagador de uma compra com devedor.

### Tempo e consumo

**Período**: intervalo ou unidade de estadia/consumo definida para o rateio, como uma diária ou uma noite. Pode possuir participantes e custo próprios, sem obrigatoriedade de ser equivalente aos demais períodos.

**Atividade**: ocasião de consumo dentro de um rateio, como café da manhã, almoço, churrasco ou festa. A presença no período sugere participação na atividade, sujeita a inclusões e exclusões explícitas.

**Grupo de consumo**: conjunto personalizável de participantes que concordam em compartilhar determinadas despesas, como cerveja compartilhada. A adesão não equivale a uma preferência pessoal genérica; alguém que leva sua própria bebida pode não aderir ao grupo.
_Evitar_: categoria de produto como sinônimo de grupo.

**Elegibilidade**: condição para participar da divisão de uma parcela de despesa, resultante dos critérios aplicáveis de período, atividade, grupo e pessoas, com exceções explícitas.

**Exceção de divisão**: decisão específica do organizador que altera os participantes ou demais critérios sugeridos para uma parcela, sem modificar automaticamente outras despesas.

**Peso**: proporção relativa usada na divisão entre participantes elegíveis. Peso igual implica cotas iguais antes do ajuste de centavos; não representa, por si só, idade ou responsabilidade financeira.

### Despesas e obrigações

**Nota**: agrupamento de despesas de uma compra ou lançamento, como a nota de um supermercado. A data da compra e o pagador da nota não determinam quem consumiu seus itens.

**Despesa**: custo registrado no rateio, individual ou compartilhado, que será distribuído entre responsáveis. Pode integrar uma nota de vários itens.

**Parcela de alocação**: parte explicitamente destinada de uma despesa a uma combinação de períodos, atividades ou critérios de divisão. Uma despesa inteira pode constituir uma única parcela; a soma de suas parcelas deve corresponder ao seu valor.
_Evitar_: cota, que é o resultado para uma pessoa.

**Alocação**: distribuição do valor de uma despesa (ou de suas parcelas) entre os participantes elegíveis, segundo as regras escolhidas. É anterior à atribuição da obrigação aos responsáveis e ao acerto de contas.

**Cota**: valor atribuído a um participante como resultado da alocação. Uma cota de dependente pode ser transferida ao seu responsável sem duplicar a despesa.

**Obrigação financeira**: valor das cotas próprias e atribuídas pelo qual um responsável deve responder. Pode existir mesmo quando a pessoa não comparece a uma atividade, por acordo explícito sobre despesas contratadas.

**Adiantamento de despesa**: pagamento efetuado pelo pagador ao fornecedor, considerado em seu saldo. Distingue-se de uma transferência entre participantes.

**Transferência realizada**: pagamento efetivamente efetuado de um participante a outro para acertar contas, registrado manualmente, inclusive de forma parcial ou antecipada.
_Evitar_: marcar uma sugestão de transferência como dinheiro pago sem confirmação.

**Saldo**: posição líquida financeira de um participante após contabilizar suas obrigações, adiantamentos e transferências realizadas. Saldo positivo indica crédito a receber; negativo indica débito a quitar.

**Acerto de contas**: conjunto de transferências sugeridas para liquidar os saldos pendentes. A sugestão não constitui uma transferência realizada.
_Evitar_: alocação, que determina as cotas, não as transferências.

### Ciclo de vida e compartilhamento

**Rateio em aberto**: rateio no qual despesas, critérios e cotas podem ser editados, com recálculo controlado quando as alterações atingirem despesas existentes.

**Rateio finalizado**: rateio cujas alocações e obrigações foram encerradas; novas alterações na divisão exigem reabertura explícita. O acerto financeiro pode ainda estar pendente.

**Situação financeira**: condição derivada de obrigações e pagamentos (pendente, parcialmente quitada ou quitada), distinta do estado em aberto/finalizado.

**Publicação**: decisão explícita do organizador de disponibilizar uma revisão somente para consulta pelos participantes. Edições ainda não publicadas permanecem privadas.

**Revisão publicada**: retrato identificado dos dados que o organizador disponibilizou em determinada publicação. Não é alterado por edições locais posteriores; uma nova publicação disponibiliza outra revisão.
_Evitar_: versão do aplicativo ou versão do modelo de dados.

## Distinções que devem permanecer explícitas

- Presença, participação em atividade, adesão a grupo de consumo e obrigação financeira são conceitos relacionados, mas independentes.
- Participante, dependente, responsável financeiro, pagador da despesa, devedor e credor são papéis distintos; uma pessoa pode acumular vários.
- Nota agrupa compras; despesa é o custo; parcela de alocação é sua destinação; cota é o resultado individual.
- Alocação determina quem responde pelo custo; acerto de contas determina quem precisa transferir dinheiro a quem.
- Finalizar o cálculo não significa quitar o rateio, e publicar não significa finalizar ou quitar.
