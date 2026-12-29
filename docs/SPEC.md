# Rateio Fácil — especificação de produto

**Status:** decisões de produto aprovadas na modelagem de 29/12/2026; detalhes em aberto sinalizados abaixo. Documento de referência para a evolução, não descrição de funcionalidades já implantadas.

[Contexto e vocabulário](../CONTEXT.md) · [Arquitetura e roadmap](ARCHITECTURE.md)

## 1. Objetivo e escopo

O produto nasceu para dividir despesas de churrasco. A evolução deve atender também estadias, viagens e festas com permanências diferentes, refeições, grupos de consumo, dependentes e despesas antecipadas, sem tornar obrigatório configurar um evento complexo para dividir uma pizza.

A aplicação atual continua sendo a base de regressão. Os requisitos seguintes descrevem o alvo incremental, com três etapas de produto:

| Etapa | Escopo |
| --- | --- |
| Individual (prioridade) | Um organizador administra rateios independentes, localmente, inclusive offline; alocação, acertos e registro manual de transferências. |
| Compartilhada | O organizador publica explicitamente revisões somente para consulta por link; participantes não editam o rateio. |
| Colaborativa (futuro) | Múltiplas pessoas podem interagir com o mesmo rateio. Identidade, permissões, sincronização remota e edição compartilhada não fazem parte da primeira evolução. |

Não se pretende integrar bancos, processar pagamentos ou controlar consumo real automaticamente. O produto representa os critérios informados ou acordados pelos participantes.

## 2. Requisitos e critérios de aceite

### RF-01 — Rateios independentes e experiência simples

- Cada rateio possui identidade, participantes, despesas, configurações e situação próprios. Um rateio não deve interferir no saldo de outro.
- A divisão igualitária e a despesa pessoal existentes continuam disponíveis sem exigir datas, atividades, grupos, pesos diferenciados ou dependentes.
- Critérios avançados são opcionais, ativados conforme a necessidade; simples e avançado utilizam o mesmo cálculo, não dois produtos.

**Aceite:** dividir R$ 90 entre três participantes sem configurações avançadas resulta em R$ 30 por pessoa; lançar uma despesa pessoal atribui seu valor somente ao participante escolhido. Ao criar ou abrir outro rateio, nenhum valor ou participante é misturado automaticamente.

### RF-02 — Períodos e estadia

- O organizador define períodos e participação de cada pessoa. Para estadia, a divisão padrão utiliza os períodos acordados (por exemplo, diárias ou noites), não presume divisão por hora.
- Cada período pode ter valor distinto. A despesa pode ser destinada a um ou mais períodos e as parcelas devem totalizar o valor registrado.
- Participantes que permanecem parcialmente pagam as parcelas dos períodos aos quais foram alocados, salvo acordo explícito diferente.

**Aceite:** uma chácara de R$ 1.800 em duas diárias de R$ 900, com 15 pessoas na primeira diária e 12 na segunda, gera R$ 60 para cada uma das três pessoas da primeira diária apenas e R$ 135 para cada uma das outras 12. Total: 3 × R$ 60 + 12 × R$ 135 = R$ 1.800. Os valores funcionam também quando as diárias têm preços diferentes. O exemplo pressupõe a primeira noite integral para os 15; a mera presença na quinta não determina automaticamente esse compromisso.

### RF-03 — Atividades e presença (abordagem híbrida)

- Atividades como refeições e churrascos podem ser relacionadas a períodos do rateio.
- Os presentes no período são a seleção inicial sugerida da atividade; o organizador pode incluir ou excluir pessoas expressamente.
- Presença física não equivale à participação em todas as atividades, nem à responsabilidade por todas as despesas.
- Uma inclusão explícita fora do período não altera automaticamente o período informado. O organizador deve poder revisar a exceção.

**Aceite:** uma pessoa presente na sexta que almoçará fora pode ser excluída do almoço de sexta sem deixar de participar da estadia ou das demais refeições. Ao incluir uma pessoa excepcionalmente em uma atividade, sua cota segue essa decisão para a despesa correspondente.

### RF-04 — Grupos de consumo

- Grupos são opcionais, nomeados e personalizáveis pelo organizador (por exemplo, carne, cerveja compartilhada, outras bebidas ou refrigerante).
- A adesão à divisão de um grupo é distinta do hábito de consumo; o sistema não presume que uma pessoa que bebe cerveja concordou em compartilhar toda compra de cerveja.
- Uma despesa/parcela pode utilizar um grupo para sugerir elegíveis. É permitido alterar a seleção naquele lançamento, sem modificar o grupo inteiro.
- Critérios de período, atividade e grupo, quando presentes, compõem a seleção sugerida por interseção dos participantes aplicáveis; inclusões e exclusões explícitas têm precedência na parcela afetada. Um critério ausente não restringe por si só a seleção. A seleção pessoal continua sendo explícita.
- Não se deve cobrar por carne alguém que não integra o grupo aplicável, nem por bebida compartilhada alguém que optou por levar a própria e não aderiu àquela compra, a menos que exista uma exceção deliberada.

**Aceite:** numa atividade de sexta, há 12 presentes. Se duas pessoas não comem carne e ambas estão presentes, há 10 elegíveis; se apenas uma está presente, há 11; se ambas saíram na quinta, há 12. Não se subtraem os totais de ausências e restrições mecanicamente. Quem leva cerveja própria e não participa da compra coletiva é excluído dessa divisão; a ausência desse grupo não impede a participação no refrigerante.

### RF-05 — Despesas e destinações múltiplas

- Uma nota agrupa despesas, sem impor um único público ou momento de consumo a todos os itens.
- Uma despesa pode ser distribuída entre várias atividades ou períodos por valores ou proporções explícitas, com alocação independente em cada parcela.
- A soma das parcelas deve equivaler exatamente ao valor da despesa. Não se deve replicar o valor integral em vários grupos ou períodos.
- O pagador que adiantou uma despesa é identificado separadamente dos participantes beneficiados. A data da compra não define sua elegibilidade.
- Itens exclusivamente pessoais preservam a atribuição direta existente.

**Aceite:** uma compra de quinta contém R$ 30 de arroz. O organizador destina R$ 20 ao almoço de sexta e R$ 10 ao de sábado. Cada parcela é dividida apenas pelos participantes elegíveis da atividade correspondente; a compra contribui com R$ 30 no total de despesas, não R$ 60. A mesma nota pode conter carne para quinta, bebidas coletivas e um item pessoal, com critérios distintos.

### RF-06 — Dependentes, pesos e responsáveis

- Crianças/dependentes podem ser incluídas ou não na divisão conforme a natureza da contratação e o acordo do grupo. A aplicação deve perguntar ou permitir escolher, sem exigir inclusão nem inferir peso pela idade.
- Quando incluído, um dependente pode ter peso integral ou personalizado. Nenhuma idade ou tipo de aluguel determina automaticamente esse peso.
- A cota do dependente é atribuída ao responsável financeiro designado, além da cota própria desse responsável. Cotas não são duplicadas.
- Pesos são proporções de divisão, não multiplicadores do valor total. Sem pesos especiais, a divisão é igualitária entre elegíveis.
- A abrangência dos pesos (padrão do participante, por período/atividade ou por parcela) e o suporte a vários responsáveis por dependente ainda precisam de decisão detalhada; a regra funcional exige que a configuração acordada possa ser respeitada.

**Aceite:** R$ 500 entre quatro adultos de peso 1 e duas crianças de peso 0,5 tem cinco unidades ponderadas. Cada adulto recebe cota de R$ 100 e cada criança cota de R$ 50. Se o adulto A é responsável por ambas as crianças, responde por R$ 200; os outros três por R$ 100 cada. Se as crianças forem excluídas dessa divisão, as cotas passam a R$ 125 por adulto. O total permanece R$ 500 nos dois casos.

### RF-07 — Ausências, desistências e compromissos

- O organizador pode manter ou retirar a responsabilidade financeira por despesas previamente contratadas quando alguém desistir, conforme o acordo.
- A decisão é específica à despesa/parcela; não existe obrigação de transferir automaticamente todos os custos para quem permanece, nem de manter toda cobrança de alguém ausente.
- A exceção de responsabilidade não precisa tornar a pessoa presente numa atividade que não frequentou.

**Aceite:** uma pessoa que desistiu mantém a parcela acordada de uma reserva já paga, mas não divide o almoço que não consumiu. Outro acordo pode liberar a parcela da reserva. A escolha é explícita e o impacto na divisão é demonstrado.

### RF-08 — Alterações e recálculo controlado

- Alterações em grupos, períodos, atividades, participantes ou pesos podem afetar despesas previamente cadastradas.
- O organizador escolhe quais despesas/parcela existentes serão afetadas pelas alterações de regra. Despesas fora do escopo mantêm a divisão anterior; novas despesas usam a configuração atual.
- Antes de confirmar, mostrar uma prévia das cotas/saldos afetados. Não recalcular silenciosamente despesas históricas por uma alteração de configuração global, nem perder exceções específicas.
- Cancelar a alteração preserva despesas, regras e saldos anteriores.

**Aceite:** dez pessoas compartilham R$ 300 de cerveja (R$ 30 cada). Uma nova pessoa adere ao grupo. O organizador pode aplicar a mudança somente a despesas futuras ou também àquela despesa, após a prévia (11 cotas com residual de centavos, total R$ 300). Ao manter a despesa histórica fora do escopo, continuam válidas as dez cotas de R$ 30.

### RF-09 — Ciclo de vida do rateio

- Estados iniciais: em aberto e finalizado.
- Em aberto: permite alterações nas despesas e regras, respeitando o recálculo controlado.
- Finalizado: preserva as alocações/obrigações apuradas. Alterar esses dados exige reabrir explicitamente o rateio.
- Registro de transferências realizadas é independente da finalização. Uma pessoa pode pagar antes ou depois dela.
- Reabrir não apaga transferências registradas; o recálculo considera o histórico financeiro preservado.

**Aceite:** finalizar um rateio com saldo em aberto não o marca como quitado. Uma tentativa de editar uma despesa finalizada exige reabertura explícita. Um pagamento registrado continua válido mesmo após reabrir e corrigir uma despesa.

### RF-10 — Acerto de contas e pagamentos manuais

- Alocação determina cotas e obrigações; o acerto considera adiantamentos de despesas e transferências efetivamente realizadas, sugerindo somente o que ainda precisa ser transferido.
- O registro manual é opcional: é possível apenas calcular os pagamentos sugeridos, como no produto atual.
- Registrar transferências integrais, parciais ou antecipadas, com remetente, destinatário e valor. A sugestão de acerto não equivale a pagamento efetivado.
- Situação financeira independente do estado do rateio: pendente, parcialmente quitada ou quitada, derivada dos valores efetivamente registrados e saldos.
- Nenhuma integração bancária ou movimento financeiro será realizado pelo app.

**Aceite:** uma pessoa deve R$ 300 e registra uma transferência de R$ 200 para seu credor. Sem demais movimentos, o saldo devedor é R$ 100 e o acerto sugere apenas os R$ 100 restantes. Uma segunda transferência de R$ 100 quita esse débito. Recalcular despesas não duplica nem elimina transferências realizadas. Pagamentos já realizados não são inferidos a partir de propostas de acerto.

### RF-11 — Publicação controlada (etapa compartilhada)

- O organizador escolhe quando publicar uma revisão dos dados para consulta por link. O acesso por link é somente leitura.
- A revisão já publicada não muda durante alterações locais não publicadas (inclusive rascunhos). Publicar novamente disponibiliza uma nova revisão identificada.
- Um participante que consulta uma revisão anterior é notificado quando houver outra publicada, com opção de atualização explícita, assim como o princípio de atualização do PWA.
- Quem continua consultando a revisão anterior deve visualizar aviso persistente de desatualização. A indisponibilidade de rede não deve ser apresentada como comprovação de que a revisão é a mais recente.
- A revisão do rateio é independente da versão do aplicativo, da versão do modelo de dados e dos estados de finalização/quitação.
- Deve existir compartilhamento deliberado de informações; formato do link, conteúdo público, política de acesso, revogação e retenção serão detalhados antes da etapa compartilhada. Não publicar dados internos nem rascunhos.

**Aceite:** versão 1 publicada, seguida de edição local, permanece igual para as pessoas que acessam o link. Após publicação da versão 2, uma consulta nova acessa a revisão publicada mais recente; quem está com a versão 1 aberta é informado e pode atualizá-la explicitamente. A opção de adiar mantém os valores anteriores com aviso de desatualização. Participantes não conseguem editar dados compartilhados pelo link. A transição de versão ocorre de forma coerente (sem misturar dados de revisões diferentes).

## 3. Invariantes do domínio

1. Valores monetários são calculados em centavos inteiros, com divisão e resíduos determinísticos. Cotas de uma parcela somam exatamente seu valor; parcelas somam a despesa. A ordenação e o critério de desempate devem ser estáveis. Rateios igualitários legados preservam o comportamento existente (resíduo por ordem de cadastro).
2. Atribuir cotas de dependentes a responsáveis não altera o custo total. Toda cota tem uma responsabilidade financeira resolvida para o acerto.
3. O adiantamento por despesa é contabilizado uma única vez. A soma das obrigações equivale ao custo total alocado; transferências realizadas não aumentam as despesas.
4. Com as despesas integralmente alocadas e os adiantamentos e transferências coerentes, a soma dos saldos líquidos é zero. Convenção: saldo = adiantamentos - obrigações + transferências enviadas - transferências recebidas. Positivo é crédito; negativo é débito.
5. Uma parcela positiva sem elegíveis válidos ou com soma de pesos válida igual a zero não pode ser dividida de forma arbitrária. Sinalizar a inconsistência e impedir sua finalização/publicação como cálculo válido até que seja corrigida.
6. Nenhum participante ou referência de um rateio pode ser aplicado a outro inadvertidamente. Remoção/edição de referências usadas não pode invalidar dados financeiros silenciosamente.
7. Alterações que afetem obrigações anteriormente apuradas exigem o escopo e a confirmação aplicáveis, inclusive quando já houve transferências. O registro financeiro não se confunde com o histórico das sugestões de acerto.
8. Na etapa compartilhada, somente revisões deliberadamente publicadas podem ser consultadas pelo link. Leitura de revisões antigas não deve ser confundida com a revisão atual.

## 4. Requisitos não funcionais e regressão

| ID | Requisito / critério |
| --- | --- |
| RNF-01 | Simplicidade: fluxo básico sem etapas avançadas obrigatórias; interface progressiva e resultados explicáveis (quais critérios, cotas e responsáveis geraram a cobrança). |
| RNF-02 | Confiabilidade: preservar centavos inteiros, parsing/limites existentes e invariantes, incluindo validações e arredondamento; não permitir corrupção ou perdas silenciosas. |
| RNF-03 | Compatibilidade: dados históricos válidos devem continuar legíveis e com o cálculo correspondente; dados inválidos devem ser preservados para recuperação. A migração futura deve preservar valores e referências e ser verificável. |
| RNF-04 | Offline: o núcleo individual funciona sem rede após o PWA estar preparado; publicar/atualizar revisões remotas depende de conectividade. Explicitar falhas de sincronização e não apagar rascunhos locais. |
| RNF-05 | Concorrência: preservar proteções multiaba, rebase de mudanças compatíveis, bloqueio de conflitos reais e descarte explícito de rascunhos; não prometer atomicidade quando a API de trava não estiver disponível. |
| RNF-06 | Acessibilidade e responsividade: teclado, foco, nomes acessíveis, formulários e estados de erro compreensíveis; preservar regressão desktop/mobile. |
| RNF-07 | Segurança e privacidade: conteúdo inserido tratado como dado, isolamento de rateios, persistência validada; na publicação, somente informações autorizadas, leitura sem edição e proteção do acesso por link. |
| RNF-08 | Testabilidade e manutenção: cálculo e regras puros independentes da interface; testes por responsabilidade e execução independente dos níveis de teste. |

Não foram definidos limites de latência ou carga, volume máximo de rateios, SLAs ou orçamento de hospedagem; qualquer meta quantitativa adicional deve ser acordada antes de servir como critério de aceite.

## 5. Cenário de referência — Réveillon na chácara

Quinze pessoas chegam quinta-feira às 15h; o grupo permanece até sábado às 18h, mas três ficam apenas na quinta. Duas pessoas não comem carne, podendo coincidir com as saídas antecipadas. Há pessoas que não bebem cerveja/outras bebidas alcoólicas e pessoas que levam bebida própria. Uma compra abastece churrasco e refeições em vários dias.

O teste de aceitação deve configurar explicitamente os períodos contratados e seus valores, presença e atividades, grupos de consumo, despesas com destinações múltiplas, eventuais dependentes e responsáveis, adiantamentos e pagamentos. Verificar RF-02 a RF-10 juntos, incluindo as interseções de elegibilidade, os totais exatos, a explicação das cotas e a preservação dos pagamentos após recálculo. O cenário não informa valores reais de compras, quantidade de crianças, preferências individuais ou hora de saída das três pessoas; tais dados não devem ser inferidos como fatos. Os valores numéricos usados nos requisitos são exemplos ilustrativos de teste.

## 6. Pontos a definir antes da funcionalidade correspondente

| Tema | Decisão pendente / limite |
| --- | --- |
| Períodos e atividades | Precisão de horário, fuso, intervalos sobrepostos e pesos por hora quando houver contrato de estadia diferente do padrão por períodos. |
| Pesos e dependentes | Escopo de padrão/override de peso, precisão permitida, se um dependente pode ter um ou vários responsáveis e como dividir sua obrigação entre eles. |
| Alocação | Interação de várias condições de grupo em uma mesma parcela (se necessária), interface de divisão por valor/proporção e critério ponderado de residual além da divisão igualitária existente. |
| Compras | Necessidade de múltiplos pagadores para uma mesma nota/despesa, sobras de mercado, cancelamentos/estornos e descontos. Preserve despesas pessoais e notas de um pagador no primeiro incremento. |
| Pagamentos | Política de correção/estorno de registros incorretos, pagamentos em excesso, exclusão de pessoas com histórico e evidência/recibo opcional. Estados financeiros devem ser derivados, e não marcados arbitrariamente. |
| Portabilidade | Formato de exportação/importação, detecção de duplicatas/conflitos e forma de recuperar dados; manter impressão existente. |
| Publicação | Campos de divulgação (nomes e valores, minimização), acesso e proteção do link, revogação/expiração, identificação da revisão, detecção de atualização, retenção e recuperação. |
| Colaboração | Autenticação, autorização, papéis, propriedade, conflitos remotos e gestão de dados; fora do escopo inicial. |

As lacunas acima não bloqueiam a refatoração preservadora de comportamento. Não adotar uma decisão definitiva por conveniência de implementação; resolvê-la antes da respectiva entrega.
