# INSTITUTO FEDERAL
Rio de Janeiro — Campus Niterói  
**CURSO DE BACHARELADO EM ENGENHARIA DA COMPUTAÇÃO**  
**BANCO DE DADOS II**

---

# DOCUMENTAÇÃO TÉCNICA DO PROJETO INTEGRADOR DE BDI
**Cantina Solidária (Sistema de Vendas e Encomendas Universitário)**

| Identificação | Informação |
| :--- | :--- |
| **Equipe** | Equipe Cão |
| **Integrantes** | Cauê Augusto da Silva Valença de Souza, Gabriel de Oliveira Pires, Marcelo Silva de Oliveira  |
| **Tema/contexto** | Cantina Solidária — Plataforma de Vendas e Encomendas no Campus |
| **Repositório GitHub** | https://github.com/Marc3lin-facul/Projeto_Solucao_Dados_CantinaSolidaria |
| **SGBD relacional e ambiente** | MySQL Community Server 8.0.46 (Ambiente Local — Windows) |
| **SGBD NoSQL e ambiente** | MongoDB 8.0 — orientado a documentos (MongoDB Atlas, cluster gratuito M0 em nuvem; mongosh e MongoDB Compass) |
| **Ferramentas analíticas/ETL** | [Preencher na APD7] |


### CONTROLE DE VERSÕES DA DOCUMENTAÇÃO

| Versão | Data | APD | Responsável (is) | Principais alterações |
| :--- | :--- | :--- | :--- | :--- |
| 1.0 | 17/11/2026 | APD1 | Cauê | Estruturação inicial da documentação, modelo lógico relacional, scripts DDL, DML, DQL (consultas e subconsultas) e evidências. |
| 1.1 | 17/11/2026 | APD2 | Gabriel | Inclusão da seção de programação procedural (3 Procedures, 3 Functions e 3 Triggers), scripts e evidências de execução. |
| 1.2 | 17/11/2026 | APD3 | Marcelo |  Inclusão das políticas de administração, segurança e integridade (criação de papéis, usuários, privilégios GRANT/REVOKE e testes). |
| 1.3 | 15/12/2026 | APD6 | Gabriel | Inclusão da seção de banco de dados NoSQL (MongoDB): modelo de documentos, scripts de criação, carga e CRUD, integração com o MySQL (ETL) e roteiro de evidências. |
| 1.4 | 16/12/2026 | APD6 | Gabriel | Revisão geral: caminhos de scripts e evidências corrigidos para os nomes reais do repositório, links clicáveis, inclusão do script de testes de permissões da APD3 e registro da execução da APD6 no MongoDB Atlas. |
| [Preencher] | [Preencher] | [Preencher] | [Preencher] | [Preencher] |

---

## 1. CONTEXTO E OBJETIVO DA SOLUÇÃO (APD1)

### 1.1 Contexto do problema e demanda tecnológica
No ambiente acadêmico do IFRJ (Campus Niterói e demais campi), estudantes e servidores comercializam alimentos e bebidas de forma informal para complementar renda, enfrentando dificuldades na divulgação de cardápios por turno, organização de encomendas, controle de disponibilidade por data e acompanhamento de pagamentos (especialmente via PIX).

O objetivo desta base de dados relacional (`db_vendas_campus`) é centralizar e estruturar o armazenamento das informações operacionais da plataforma **Cantina Solidária**, permitindo o cadastro de usuários, perfis de vendedores, produtos, ofertas agendadas por data/turno, pedidos, itens de pedido, pagamentos, consolidação de vendas e comunicados administrativos. A base possibilita a realização de consultas gerenciais, relatórios de faturamento por vendedor/categoria e validações de integridade, atendendo a três perfis de usuários: **Administradores**, **Vendedores** e **Compradores**.

### 1.3 Principais requisitos e regras de negócio

| ID | Requisito / regra de negócio | Tabelas/recursos relacionados |
| :--- | :--- | :--- |
| RN01 | Todo usuário deve possuir um e-mail único cadastrado e um papel definido no sistema (`comprador`, `vendedor` ou `admin`). | `USUARIOS` (`email UNIQUE`, `papel`) |
| RN02 | Um usuário com perfil de vendedor deve possuir exatamente um perfil de vendedor associado com sua chave PIX e turnos habituais. | `PERFIS_VENDEDOR` (`usuario_id UNIQUE`, `chave_pix`) |
| RN03 | Cada produto pertence a um vendedor, possui preço unitário positivo e indica se está disponível e se aceita encomenda. | `PRODUTOS`, `sp_cadastrar_produto` |
| RN04 | Produtos podem ter ofertas programadas para datas e turnos específicos com quantidade prevista definida. | `OFERTAS_DATA` (`produto_id`, `data_disponivel`, `turno`) |
| RN05 | Um pedido vincula um comprador a um vendedor, contendo itens registrados com o preço unitário vigente no momento da compra e subtotal calculado automaticamente. | `PEDIDOS`, `ITENS_PEDIDO`, `trg_before_insert_item_pedido`, `trg_after_insert_item_pedido` |
| RN06 | Pedidos já entregues não podem ser cancelados; produtos vinculados a pedidos não podem ser excluídos fisicamente do banco. | `PEDIDOS`, `PRODUTOS`, `sp_cancelar_pedido`, `trg_before_delete_produto` |
| RN07 | Cada pedido consolidado gera um único registro de venda contendo o valor final recebido e eventual saldo restante. | `PAGAMENTOS`, `VENDAS` (`pedido_id UNIQUE`), `sp_consolidar_venda` |
| RN08 | Administradores publicam regras e avisos direcionados ao público-alvo (`Todos`, `Vendedores` ou `Compradores`). | `REGRAS_AVISOS` (`admin_id`) |

---

## 2. APD1 - BASE DE DADOS RELACIONAL: MODELOS E IMPLEMENTAÇÃO

### 2.1 SGBD, ferramentas e ambiente

| Item | Descrição |
| :--- | :--- |
| **SGBD / versão** | MySQL Community Server 8.0.46 |
| **Ambiente (local/nuvem)** | Ambiente Local (Windows — `localhost:3306`) |
| **Ferramentas utilizadas** | MySQL Workbench, Git e GitHub |
| **Orientações para acesso/verificação pelo professor (sem credenciais)** | Clonar o repositório público no GitHub e, em uma instância MySQL 8.0+ (MySQL Workbench), executar nesta ordem: `criacao_banco.sql`, `inserts.sql` e `consultas.sql` (APD1); `rotinas.sql` e `testes_rotinas.sql` (APD2); `segurança.sql` e `testes_permissoes.sql` (APD3). Caminhos completos na seção 7. |

### 2.2 Modelo lógico/relacional

![Modelo Lógico Relacional](../01_modelo_logico/Modelo_logico_vendas_campus.png)


### 2.4 Relacionamentos e integridade referencial

| Tabela / FK | Tabela / PK referenciada | Regra / restrição |
| :--- | :--- | :--- |
| `PERFIS_VENDEDOR` / `fk_perfil_usuario` (`usuario_id`) | `USUARIOS` / `id` | Chave Estrangeira com restrição `UNIQUE` (relacionamento 1:1); exclusão/atualização restrita (`RESTRICT`). |
| `PRODUTOS` / `fk_produto_vendedor` (`vendedor_id`) | `PERFIS_VENDEDOR` / `id` | Chave Estrangeira (1:N); exclusão/atualização restrita (`RESTRICT`). |
| `OFERTAS_DATA` / `fk_oferta_produto` (`produto_id`) | `PRODUTOS` / `id` | Chave Estrangeira (1:N); exclusão/atualização restrita (`RESTRICT`). |
| `PEDIDOS` / `fk_pedido_comprador` (`comprador_id`) | `USUARIOS` / `id` | Chave Estrangeira (1:N); exclusão/atualização restrita (`RESTRICT`). |
| `PEDIDOS` / `fk_pedido_vendedor` (`vendedor_id`) | `PERFIS_VENDEDOR` / `id` | Chave Estrangeira (1:N); exclusão/atualização restrita (`RESTRICT`). |
| `ITENS_PEDIDO` / `fk_item_pedido` (`pedido_id`) | `PEDIDOS` / `id` | Chave Estrangeira (1:N); exclusão/atualização restrita (`RESTRICT`). |
| `ITENS_PEDIDO` / `fk_item_produto` (`produto_id`) | `PRODUTOS` / `id` | Chave Estrangeira (1:N); exclusão restrita (`RESTRICT`) reforçada por trigger `BEFORE DELETE`. |
| `PAGAMENTOS` / `fk_pagamento_pedido` (`pedido_id`) | `PEDIDOS` / `id` | Chave Estrangeira (1:N); exclusão/atualização restrita (`RESTRICT`). |
| `VENDAS` / `fk_venda_pedido` (`pedido_id`) | `PEDIDOS` / `id` | Chave Estrangeira com restrição `UNIQUE` (relacionamento 1:1); exclusão/atualização restrita (`RESTRICT`). |
| `REGRAS_AVISOS` / `fk_aviso_admin` (`admin_id`) | `USUARIOS` / `id` | Chave Estrangeira (1:N); exclusão/atualização restrita (`RESTRICT`). |

### 2.5 Scripts de criação e inserção de dados

| Arquivo / caminho no GitHub | Finalidade | Instruções de execução (se necessário) |
| :--- | :--- | :--- |
| [`02_scripts_sql/APD1/criacao_banco.sql`](../02_scripts_sql/APD1/criacao_banco.sql) | Criação do banco `db_vendas_campus` (`utf8mb4`) e das 9 tabelas com suas respectivas chaves primárias, estrangeiras e únicas. | Executar primeiro no MySQL Workbench (`Ctrl + Shift + Enter`) para estruturar o esquema. |
| [`02_scripts_sql/APD1/inserts.sql`](../02_scripts_sql/APD1/inserts.sql) | Carga inicial de dados (`INSERT INTO`) com 25 usuários e 20 registros em cada uma das demais 8 tabelas respeitando a integridade referencial. | Executar logo após o script `criacao_banco.sql`. Para comprovar a carga, executar `SELECT COUNT(*)` em cada tabela. |
| [`02_scripts_sql/APD1/consultas.sql`](../02_scripts_sql/APD1/consultas.sql) | Execução das consultas simples/qualificadas, consultas com `JOIN` + agrupamento/agregação e subconsultas. | Executar após a carga de dados do script `inserts.sql`. |

### 2.6 Consultas e subconsultas implementadas

| ID / tipo | Objetivo e resultado esperado | Tabelas e recursos SQL | Link do Script no GitHub |
| :--- | :--- | :--- | :--- |
| **Q01** (Simples/Qualificada) | Listar produtos ativos da categoria `'Doces'` ordenados do menor para o maior preço. | `PRODUTOS` (`SELECT`, `WHERE`, `AND`, `ORDER BY ASC`) | [`02_scripts_sql/APD1/consultas.sql`](../02_scripts_sql/APD1/consultas.sql) |
| **Q02** (Simples/Qualificada) | Listar os campi distintos dos usuários cadastrados no sistema sem repetição. | `USUARIOS` (`SELECT DISTINCT`) | [`02_scripts_sql/APD1/consultas.sql`](../02_scripts_sql/APD1/consultas.sql) |
| **Q03** (Simples/Qualificada) | Buscar usuários do vínculo `'Aluno'` cujo nome comece com `'A'` ou contenha `'Silva'`. | `USUARIOS` (`WHERE`, `LIKE`, operadores booleanos `AND`/`OR`) | [`02_scripts_sql/APD1/consultas.sql`](../02_scripts_sql/APD1/consultas.sql) |
| **Q04** (Simples/Qualificada) | Listar pedidos com data de retirada prevista entre `2026-11-18` e `2026-11-20`. | `PEDIDOS` (`WHERE`, `BETWEEN`, `ORDER BY ASC`) | [`02_scripts_sql/APD1/consultas.sql`](../02_scripts_sql/APD1/consultas.sql) |
| **Q05** (Simples/Qualificada) | Listar avisos publicados destinados ao público `'Vendedores'` ou `'Todos'`, do mais recente ao mais antigo. | `REGRAS_AVISOS` (`WHERE`, operador `IN`, `ORDER BY DESC`) | [`02_scripts_sql/APD1/consultas.sql`](../02_scripts_sql/APD1/consultas.sql) |
| **Q06** (JOIN + Agregação) | Calcular o total faturado e a quantidade de vendas concluídas por vendedor, filtrando apenas quem faturou acima de R$ 20,00. | `VENDAS`, `PEDIDOS`, `PERFIS_VENDEDOR`, `USUARIOS` (`INNER JOIN`, `COUNT`, `SUM`, `GROUP BY`, `HAVING`, `ORDER BY`) | [`02_scripts_sql/APD1/consultas.sql`](../02_scripts_sql/APD1/consultas.sql) |
| **Q07** (JOIN + Agregação) | Exibir a quantidade de pedidos e valor total gasto por cada comprador/admin, incluindo usuários sem pedidos. | `USUARIOS`, `PEDIDOS` (`LEFT JOIN`, `COUNT`, `SUM`, `COALESCE`, `GROUP BY`) | [`02_scripts_sql/APD1/consultas.sql`](../02_scripts_sql/APD1/consultas.sql) |
| **Q08** (JOIN + Agregação) | Calcular o total de unidades vendidas e receita gerada por categoria de produto (exceto pedidos cancelados), exibindo categorias com 3 ou mais itens vendidos. | `ITENS_PEDIDO`, `PRODUTOS`, `PEDIDOS` (`INNER JOIN`, `SUM`, `GROUP BY`, `HAVING`) | [`02_scripts_sql/APD1/consultas.sql`](../02_scripts_sql/APD1/consultas.sql) |
| **Q09** (Subconsulta Escalar) | Obter os dados do produto mais caro cadastrado na plataforma. | `PRODUTOS` (Subconsulta escalar com operador de comparação `=` e função `MAX`) | [`02_scripts_sql/APD1/consultas.sql`](../02_scripts_sql/APD1/consultas.sql) |
| **Q10** (Subconsulta `IN`) | Listar nome, e-mail e telefone dos usuários que já realizaram pagamentos aprovados via `'PIX'`. | `USUARIOS`, `PEDIDOS`, `PAGAMENTOS` (Subconsulta com operador `IN` e `INNER JOIN`) | [`02_scripts_sql/APD1/consultas.sql`](../02_scripts_sql/APD1/consultas.sql) |
| **Q11** (Subconsulta `NOT EXISTS`) | Listar produtos cadastrados que nunca foram incluídos em nenhum pedido. | `PRODUTOS`, `ITENS_PEDIDO` (Subconsulta correlacionada com operador `NOT EXISTS`) | [`02_scripts_sql/APD1/consultas.sql`](../02_scripts_sql/APD1/consultas.sql) |

### 2.7 Evidências da APD1

| Evidência / artefato | O que demonstra | Link do Script no GitHub |
| :--- | :--- | :--- |
| Estrutura do banco | Banco `db_vendas_campus` e suas tabelas no painel *Schemas*; estrutura das tabelas `PRODUTOS` e `PEDIDOS` (`DESCRIBE`). | [`04_evidencias/schemas.png`](../04_evidencias/schemas.png)  <br>[`04_evidencias/describe1.png`](../04_evidencias/describe1.png)  <br>[`04_evidencias/describe2.png`](../04_evidencias/describe2.png) |
| Consultas simples/qualificadas (Q01–Q05) | Grades de resultados das consultas Q01 a Q05, na ordem. | [`04_evidencias/consulta_simples1.png`](../04_evidencias/consulta_simples1.png)  <br>[`04_evidencias/consulta_simples2.png`](../04_evidencias/consulta_simples2.png)  <br>[`04_evidencias/consulta_simples3.png`](../04_evidencias/consulta_simples3.png)  <br>[`04_evidencias/consulta_simples4.png`](../04_evidencias/consulta_simples4.png)  <br>[`04_evidencias/consulta_simples5.png`](../04_evidencias/consulta_simples5.png) |
| Consultas com JOIN + agregação e subconsultas (Q06–Q11) | Grades de resultados das consultas Q06 a Q11, na ordem. | [`04_evidencias/consulta6.png`](../04_evidencias/consulta6.png)  <br>[`04_evidencias/consulta7.png`](../04_evidencias/consulta7.png)  <br>[`04_evidencias/consulta8.png`](../04_evidencias/consulta8.png)  <br>[`04_evidencias/consulta9.png`](../04_evidencias/consulta9.png)  <br>[`04_evidencias/consulta10.png`](../04_evidencias/consulta10.png)  <br>[`04_evidencias/consulta11.png`](../04_evidencias/consulta11.png) |
| Scripts DDL, DML e DQL | Código-fonte completo para reprodução da estrutura, dados e consultas. | [`02_scripts_sql/APD1/`](../02_scripts_sql/APD1/) |

---

## 3. APD2 - PROGRAMAÇÃO PROCEDURAL: TAREFAS E AUTOMATIZAÇÕES

### 3.1 Procedures implementadas (mínimo 3)

| ID / nome | Objetivo/Justificativa/Tarefa Automatizada | Link do Script no GitHub |
| :--- | :--- | :--- |
| **SP01** — `sp_cadastrar_produto` | Automatiza o cadastro de novos produtos na tabela `PRODUTOS`, validando previamente se o preço unitário informado é maior que zero (`SIGNAL SQLSTATE '45000'`), evitando cadastros inválidos ou gratuitos por erro. | [`02_scripts_sql/APD2/rotinas.sql`](../02_scripts_sql/APD2/rotinas.sql) |
| **SP02** — `sp_cancelar_pedido` | Realiza o cancelamento seguro de um pedido registrando o motivo obrigatório, mas bloqueando a operação caso o pedido não exista ou já possua status `'Entregue'`. | [`02_scripts_sql/APD2/rotinas.sql`](../02_scripts_sql/APD2/rotinas.sql) |
| **SP03** — `sp_consolidar_venda` | Automatiza o fechamento financeiro na tabela `VENDAS`, calculando automaticamente o `saldo_restante` com base no `valor_total` do pedido e definindo o `status_venda` como `'Concluída'` ou `'Parcial'`. | [`02_scripts_sql/APD2/rotinas.sql`](../02_scripts_sql/APD2/rotinas.sql) |

### 3.2 Functions implementadas (mínimo 3)

| ID / nome | Objetivo/Justificativa/Tarefa Automatizada | Parâmetros e retorno | Link do Script no GitHub |
| :--- | :--- | :--- | :--- |
| **FN01** — `fn_total_faturado_vendedor` | Calcula o somatório financeiro de todas as vendas concluídas de um vendedor específico para exibição rápida em relatórios e painéis. | **Entrada:** `p_vendedor_id INT`  <br>**Retorno:** `DECIMAL(10,2)` | [`02_scripts_sql/APD2/rotinas.sql`](../02_scripts_sql/APD2/rotinas.sql) |
| **FN02** — `fn_qtd_pedidos_comprador` | Contabiliza o histórico total de pedidos realizados por um comprador na plataforma. | **Entrada:** `p_comprador_id INT`  <br>**Retorno:** `INT` | [`02_scripts_sql/APD2/rotinas.sql`](../02_scripts_sql/APD2/rotinas.sql) |
| **FN03** — `fn_produto_ofertado_na_data` | Verifica se determinado produto possui oferta programada com quantidade disponível (`> 0`) para uma data específica antes de permitir encomendas. | **Entrada:** `p_produto_id INT, p_data DATE`  <br>**Retorno:** `TINYINT` (`1` ou `0`) | [`02_scripts_sql/APD2/rotinas.sql`](../02_scripts_sql/APD2/rotinas.sql) |

### 3.4 Triggers implementadas (mínimo 3)

| ID / nome | Evento / tabela | Ação, regra e justificativa | Link do Script no GitHub |
| :--- | :--- | :--- | :--- |
| **TRG01** — `trg_before_insert_item_pedido` | `BEFORE INSERT` em `ITENS_PEDIDO` | Consulta automaticamente o `preco_unitario` atual na tabela `PRODUTOS`, grava em `NEW.preco_unitario_registrado` e calcula `NEW.subtotal = preco * quantidade`, impedindo manipulação manual de preços na inserção do item. | [`02_scripts_sql/APD2/rotinas.sql`](../02_scripts_sql/APD2/rotinas.sql) |
| **TRG02** — `trg_after_insert_item_pedido` | `AFTER INSERT` em `ITENS_PEDIDO` | Soma automaticamente o `NEW.subtotal` ao campo `valor_total` do respectivo pedido na tabela `PEDIDOS` utilizando `COALESCE(valor_total, 0)`, mantendo o total do pedido sempre sincronizado com seus itens. | [`02_scripts_sql/APD2/rotinas.sql`](../02_scripts_sql/APD2/rotinas.sql) |
| **TRG03** — `trg_before_delete_produto` | `BEFORE DELETE` em `PRODUTOS` | Verifica se o produto já está associado a algum registro em `ITENS_PEDIDO` (`IF EXISTS`); em caso positivo, bloqueia a exclusão física (`SIGNAL SQLSTATE '45000'`), preservando o histórico de pedidos e orientando a desativação lógica (`ativo = 0`). | [`02_scripts_sql/APD2/rotinas.sql`](../02_scripts_sql/APD2/rotinas.sql) |

### 3.5 Testes, resultados e evidências da APD2

| Recurso | Teste realizado | Resultado esperado / obtido | Link do Script no GitHub |
| :--- | :--- | :--- | :--- |
| Functions (`FN01`, `FN02`, `FN03`) | Execução de `SELECT` passando IDs válidos (`vendedor_id = 1`, `comprador_id = 23`, `produto_id = 1` na data `'2026-11-17'`). | Retorno exato dos valores agregados e flag booleana `1` na grade de resultados. | [`02_scripts_sql/APD2/testes_rotinas.sql`](../02_scripts_sql/APD2/testes_rotinas.sql) |
| Procedures (`SP01`, `SP02`, `SP03`) | Chamadas via `CALL` para cadastrar novo produto, cancelar o pedido `17` e consolidar o pedido `21`. | Produto inserido, pedido `17` atualizado para `'Cancelado'` com motivo e registro criado em `VENDAS` para o pedido `21`. | [`02_scripts_sql/APD2/testes_rotinas.sql`](../02_scripts_sql/APD2/testes_rotinas.sql) |
| Triggers (`TRG01` e `TRG02`) | Inserção de 2 unidades do produto `2` (R$ 7,50) no pedido `21` sem informar preço unitário ou subtotal. | `ITENS_PEDIDO` preenchido com `subtotal = 15.00` e `PEDIDOS.valor_total` atualizado automaticamente de `0.00` para `15.00`. | [`02_scripts_sql/APD2/testes_rotinas.sql`](../02_scripts_sql/APD2/testes_rotinas.sql) |
| Trigger (`TRG03`) | Tentativa de execução de `DELETE FROM PRODUTOS WHERE id = 1;` (produto já vendido). | Operação bloqueada pelo SGBD com a mensagem de erro customizada (`SQLSTATE '45000'`) definida no trigger. | [`02_scripts_sql/APD2/testes_rotinas.sql`](../02_scripts_sql/APD2/testes_rotinas.sql) |

**Prints da APD2:** [`04_evidencias/procedures_functions.png`](../04_evidencias/procedures_functions.png) (procedures e functions criadas no esquema) e [`04_evidencias/triggers.png`](../04_evidencias/triggers.png) (os 3 triggers e o código de cada um).

---

## 4. APD3 - POLÍTICAS DE ADMINISTRAÇÃO, SEGURANÇA E INTEGRIDADE

### 4.1 Políticas e requisitos de acesso
Para garantir a confidencialidade, integridade e disponibilidade dos dados operacionais e financeiros da plataforma **Cantina Solidária**, adotou-se o **Princípio do Menor Privilégio** por meio de controle de acesso baseado em papéis (*Role-Based Access Control* — RBAC) nativo do MySQL 8.0:
* **Administradores (`papel_admin`):** Detêm controle total sobre a estrutura, dados e rotinas da base `db_vendas_campus` para manutenção, auditoria e publicação de avisos institucionais.
* **Vendedores (`papel_vendedor`):** Possuem permissão restrita para gerenciar seus produtos e ofertas, consultar pedidos e pagamentos vinculados às suas vendas e executar apenas as rotinas de cadastro de produto, consolidação de venda e consulta de faturamento. Não podem apagar ofertas históricas nem alterar regras administrativas.
* **Compradores (`papel_comprador`):** Podem apenas visualizar catálogos, ofertas, perfis de vendedores e avisos, além de criar pedidos/itens e acionar a rotina de cancelamento. Não possuem permissão para alterar preços, cadastrar produtos ou inserir registros diretamente nas tabelas financeiras (`PAGAMENTOS` e `VENDAS`).

### 4.2 Usuários, papéis/perfis e privilégios

| Usuário/papel/perfil | Restrições / justificativa | Link do Script no GitHub |
| :--- | :--- | :--- |
| **`papel_admin`** (vinculado ao usuário `admin_campus`@`localhost`) | Possui `ALL PRIVILEGES` exclusivamente no esquema `db_vendas_campus.*`, isolando-o de outros bancos do servidor MySQL. | [`02_scripts_sql/APD3/segurança.sql`](../02_scripts_sql/APD3/seguran%C3%A7a.sql) |
| **`papel_vendedor`** (vinculado ao usuário `vendedor_ana`@`localhost`) | Possui `SELECT, INSERT, UPDATE` em `PRODUTOS` e `OFERTAS_DATA` (`DELETE` explicitamente revogado via `REVOKE`), `SELECT, UPDATE` em `PEDIDOS`, `SELECT, INSERT` em `VENDAS`, `SELECT` em `ITENS_PEDIDO`, `PAGAMENTOS` e `REGRAS_AVISOS`, além de `EXECUTE` em `sp_cadastrar_produto`, `sp_consolidar_venda` e `fn_total_faturado_vendedor`. Bloqueado de excluir produtos/ofertas ou editar avisos administrativos. | [`02_scripts_sql/APD3/segurança.sql`](../02_scripts_sql/APD3/seguran%C3%A7a.sql) |
| **`papel_comprador`** (vinculado ao usuário `comprador_wagner`@`localhost`) | Possui `SELECT` em `PRODUTOS`, `OFERTAS_DATA`, `PERFIS_VENDEDOR` e `REGRAS_AVISOS`; `SELECT, INSERT` em `PEDIDOS` e `ITENS_PEDIDO`; apenas `SELECT` em `PAGAMENTOS` (`INSERT` revogado via `REVOKE`); e `EXECUTE` em `sp_cancelar_pedido` e `fn_qtd_pedidos_comprador`. Bloqueado de manipular produtos, preços ou confirmar pagamentos manualmente. | [`02_scripts_sql/APD3/segurança.sql`](../02_scripts_sql/APD3/seguran%C3%A7a.sql) |

### 4.3 Mecanismos de administração, segurança e integridade

| Mecanismo implementado | Finalidade / justificativa | Link do Script no GitHub |
| :--- | :--- | :--- |
| **Controle de Acesso via Papéis (`CREATE ROLE` e `SET DEFAULT ROLE ALL`)** | Padroniza a atribuição de permissões por perfil funcional, facilitando a escalabilidade quando novos vendedores ou compradores forem cadastrados no SGBD. | [`02_scripts_sql/APD3/segurança.sql`](../02_scripts_sql/APD3/seguran%C3%A7a.sql) |
| **Concessão Granular (`GRANT`) por Tabela e Rotina** | Restringe o escopo de cada conta apenas às tabelas e *Stored Procedures/Functions* estritamente necessárias às suas operações. | [`02_scripts_sql/APD3/segurança.sql`](../02_scripts_sql/APD3/seguran%C3%A7a.sql) |
| **Revogação Explícita de Privilégios (`REVOKE`)** | Removeu `DELETE` de `OFERTAS_DATA` para vendedores (preservando histórico de disponibilidade) e `INSERT` de `PAGAMENTOS` para compradores (evitando inserção de comprovantes/pagamentos sem validação). | [`02_scripts_sql/APD3/segurança.sql`](../02_scripts_sql/APD3/seguran%C3%A7a.sql) |
| **Integridade Referencial e Gatilhos de Proteção (`FK`, `UNIQUE`, `TRIGGERS`)** | Impede registros órfãos, duplicidade de perfis/vendas e alterações indevidas de preços ou exclusões de produtos já comercializados. | [`02_scripts_sql/APD1/criacao_banco.sql`](../02_scripts_sql/APD1/criacao_banco.sql)  <br>[`02_scripts_sql/APD2/rotinas.sql`](../02_scripts_sql/APD2/rotinas.sql) |

### 4.4 Testes de acesso e evidências da APD3

| Usuário/perfil | Operação testada | Resultado esperado / obtido | Evidência / link |
| :--- | :--- | :--- | :--- |
| `comprador_wagner` (`papel_comprador`) | Consulta de catálogo (`SELECT * FROM PRODUTOS;`). | **Sucesso:** Registros retornados normalmente na grade de resultados. | [`02_scripts_sql/APD3/testes_permissoes.sql`](../02_scripts_sql/APD3/testes_permissoes.sql) (teste 1)  <br>[`04_evidencias/teste_seguranca1.png`](../04_evidencias/teste_seguranca1.png) |
| `comprador_wagner` (`papel_comprador`) | Tentativa de cadastrar produto (`INSERT INTO PRODUTOS ...`) e inserir pagamento (`INSERT INTO PAGAMENTOS ...`). | **Bloqueado:** SGBD negou ambas as ações com `ERROR 1142 (42000): INSERT command denied`. | [`02_scripts_sql/APD3/testes_permissoes.sql`](../02_scripts_sql/APD3/testes_permissoes.sql) (testes 2 e 3)  <br>[`04_evidencias/teste_seguranca2.png`](../04_evidencias/teste_seguranca2.png) |
| `vendedor_ana` (`papel_vendedor`) | Consulta dos próprios produtos (`SELECT ... FROM PRODUTOS WHERE vendedor_id = 1;`). | **Sucesso:** Registros retornados normalmente. | [`02_scripts_sql/APD3/testes_permissoes.sql`](../02_scripts_sql/APD3/testes_permissoes.sql) (teste 4) |
| `vendedor_ana` (`papel_vendedor`) | Tentativa de apagar oferta (`DELETE FROM OFERTAS_DATA WHERE id = 1;`) e apagar aviso (`DELETE FROM REGRAS_AVISOS WHERE id = 1;`). | **Bloqueado:** SGBD negou ambas as exclusões com `ERROR 1142 (42000): DELETE command denied`. | [`02_scripts_sql/APD3/testes_permissoes.sql`](../02_scripts_sql/APD3/testes_permissoes.sql) (testes 5 e 6) |

---

## 5. APD6 - SOLUÇÃO DE BANCO DE DADOS NOSQL

### 5.1 Módulo escolhido e justificativa do modelo NoSQL

**Módulo escolhido:** *Vendas e Encomendas* — cadastro de usuários e vendedores, catálogo de produtos com ofertas por data/turno e o ciclo de vida completo dos pedidos (itens, pagamentos e consolidação da venda). O módulo abrange 8 das 9 tabelas do `db_vendas_campus`; a tabela `REGRAS_AVISOS` permanece apenas no MySQL, por não fazer parte do fluxo de vendas.

**Abordagem:** *Abordagem 1 — mapeamento de estruturas existentes na base relacional*. As tabelas e seus relacionamentos 1:1 (`USUARIOS`–`PERFIS_VENDEDOR`, `PEDIDOS`–`VENDAS`), 1:N (`PRODUTOS`–`OFERTAS_DATA`, `PEDIDOS`–`PAGAMENTOS`) e N:N (`PEDIDOS`–`PRODUTOS`, via `ITENS_PEDIDO`) foram representados com subdocumentos, arrays e referências. Como extensão possibilitada pelo esquema flexível, o pedido ganhou o campo `avaliacao` (nota e comentário do comprador), que não existe no modelo relacional.

**Modelo e SGBD:** orientado a documentos, com **MongoDB** no **MongoDB Atlas**. Motivos da escolha:

* **O pedido é lido e alterado como uma unidade.** No MySQL, montar um pedido completo exige juntar até seis tabelas (`PEDIDOS`, `ITENS_PEDIDO`, `PRODUTOS`, `PAGAMENTOS`, `VENDAS` e `USUARIOS`); no MongoDB ele é **um único documento**, lido com um `find` e alterado por uma operação atômica, sem transação entre tabelas.
* **Regras antes implementadas com triggers e procedures ficam mais simples.** O validador da coleção (`$jsonSchema` + `$expr`) confere que `subtotal = quantidade × preço` e `valor_total = Σ subtotais` (papel dos triggers TRG01/TRG02), e a consolidação da venda (SP03) vira uma atualização calculada no próprio servidor a partir dos pagamentos embutidos.
* **Conjuntos pequenos e limitados são embutidos.** Um pedido tem poucos itens e pagamentos, e um produto tem poucas ofertas: não há risco de crescimento ilimitado do documento (limite de 16 MB).
* **Dados de outras entidades muito exibidos são copiados (referência estendida).** Nome e chave PIX do vendedor no catálogo; nome e contato do comprador no pedido. Isso elimina `$lookup` nas telas mais usadas. O custo — atualizar as cópias quando o original muda — é demonstrado na operação **U9**.
* **Esquema flexível, com validação.** Colunas `NULL` simplesmente não aparecem no documento, campos novos entram sem `ALTER TABLE` e os campos essenciais continuam validados por tipo, domínio e obrigatoriedade.

**Relação com a base relacional:** a solução é **integrada** ao MySQL. Os `_id` reaproveitam as chaves primárias (rastreabilidade), a carga reproduz exatamente os registros do `inserts.sql`, o script `etl/migrar_mysql_para_mongodb.py` migra os dados direto do `db_vendas_campus` (consultas com JOIN) e as consultas Q01–Q11 da APD1, reescritas no MongoDB, retornam os mesmos resultados.

### 5.2 Tecnologia, ambiente e estrutura dos dados

| Item | Descrição |
| :--- | :--- |
| **SGBD NoSQL / modelo / versão** | MongoDB 8.0 — modelo orientado a documentos (BSON), com validação de esquema `$jsonSchema` |
| **Ambiente e ferramentas** | MongoDB Atlas (nuvem, cluster gratuito M0) · mongosh 2.x (execução dos scripts) · MongoDB Compass (visualização) · Python 3 com `pymongo` e `mysql-connector-python` (ETL opcional) · Git e GitHub |
| **Coleções/documentos/chaves/nós ou estruturas** | Banco `db_vendas_campus_nosql`: `usuarios` (25 documentos), `produtos` (20), `pedidos` (20) e `contadores` (3, sequência de IDs). 11 índices, dos quais 2 únicos. Estrutura detalhada no diagrama e nas tabelas abaixo. |
| **Relação/integração com a base relacional** | `_id` = chave primária da tabela de origem; referências por ID (`usuario_id`, `perfil_id`, `produto_id`); carga equivalente ao `inserts.sql` (APD1); ETL MySQL → MongoDB em Python; consultas Q01–Q11 reproduzidas com os mesmos resultados. |

![Modelo de documentos NoSQL](../01_modelo_logico/Modelo_documentos_NoSQL.png)

**Mapeamento tabela → documento**

| Tabela (MySQL) | Destino (MongoDB) | Estratégia | Justificativa |
| :--- | :--- | :--- | :--- |
| `USUARIOS` | `usuarios` | documento principal | entidade independente |
| `PERFIS_VENDEDOR` | `usuarios.perfil_vendedor` | subdocumento embutido (1:1) | sempre lido com o usuário; a RN02 vira "perfil obrigatório quando `papel = vendedor`" |
| `PRODUTOS` | `produtos` | documento principal | catálogo consultado de forma independente |
| `OFERTAS_DATA` | `produtos.ofertas[]` | array embutido (1:N) | poucas ofertas por produto; a vitrine busca produto e oferta juntos |
| `PEDIDOS` | `pedidos` | documento principal (agregado) | unidade de leitura e de escrita |
| `ITENS_PEDIDO` | `pedidos.itens[]` | array embutido (1:N) + referência `produto_id` | resolve o N:N pedido–produto; guarda nome, categoria e preço do momento da compra |
| `PAGAMENTOS` | `pedidos.pagamentos[]` | array embutido (1:N) | poucos por pedido; base do cálculo da venda |
| `VENDAS` | `pedidos.venda` | subdocumento embutido (1:1) | um único subdocumento garante a RN07 |
| comprador e vendedor (`USUARIOS`/`PERFIS_VENDEDOR`) | `pedidos.comprador`, `pedidos.vendedor`, `produtos.vendedor` | referência estendida (ID + cópia de campos) | evita `$lookup` nas consultas mais frequentes |
| `REGRAS_AVISOS` | — | permanece só no MySQL | fora do módulo escolhido |

**Conversão de tipos:** `INT AUTO_INCREMENT` → `int` + coleção `contadores` · `DECIMAL(10,2)` → `Decimal128` (exato para valores monetários) · `TINYINT(1)` → `bool` · `DATE`/`DATETIME` → `Date` (convertido do horário de Brasília para UTC) · `NULL` → campo ausente · `DEFAULT CURRENT_TIMESTAMP` → data e hora da carga.

**Regras de negócio garantidas no MongoDB**

| Regra | Como é garantida | Onde |
| :--- | :--- | :--- |
| RN01 — e-mail único e papel definido | índice único `uk_usuarios_email` + `enum` do campo `papel` | `01_criacao_colecoes.js` |
| RN02 — vendedor com um único perfil e chave PIX | subdocumento `perfil_vendedor` obrigatório quando `papel = vendedor` + índice único parcial | `01_criacao_colecoes.js` |
| RN03 — preço unitário positivo | `preco_unitario` do tipo `Decimal128` com `minimum: 0` e `exclusiveMinimum: true` | `01_criacao_colecoes.js` |
| RN04 — ofertas por data e turno | array `ofertas` validado; `$expr` impede data + turno repetidos no mesmo produto | `01_criacao_colecoes.js` |
| RN05 — preço registrado, subtotal e total | `$expr` exige `subtotal = quantidade × preço` e `valor_total = Σ subtotais`; o pedido copia o preço vigente do catálogo (como o TRG01) | `01_criacao_colecoes.js` e `04_insercoes.js` |
| RN06 — não cancelar pedido entregue; não excluir produto vendido | filtros condicionais nas operações (U8 e D3); o validador exige motivo no cancelamento e data na entrega | `05_atualizacoes.js` e `06_exclusoes.js` |
| RN07 — uma única venda por pedido | `venda` é um subdocumento único; a consolidação só ocorre se ele ainda não existir | `05_atualizacoes.js` |

**Índices criados:** `uk_usuarios_email` (único), `uk_usuarios_perfil_vendedor` (único, parcial), `idx_usuarios_papel_ativo`, `idx_produtos_catalogo` (categoria, ativo, preço), `idx_produtos_vendedor`, `idx_produtos_ofertas` (multikey), `idx_produtos_busca_texto` (texto em português), `idx_pedidos_comprador`, `idx_pedidos_vendedor_status`, `idx_pedidos_data_retirada` e `idx_pedidos_itens_produto` (multikey).

**Exemplo de documento** — pedido 21 ao final do script `05_atualizacoes.js`:

```javascript
{
  _id: 21,
  comprador: { usuario_id: 26, nome: "Larissa Prado", email: "larissa.prado@ifrj.edu.br",
               telefone: "(21) 99222-0026", vinculo: "Aluno" },
  vendedor:  { perfil_id: 1, usuario_id: 1, nome: "Ana Paula Silva" },
  data_solicitacao: ISODate("..."),                    // momento do registro do pedido
  data_retirada: ISODate("2026-11-23T03:00:00Z"),      // 23/11/2026 (horário de Brasília)
  faixa_horario: "10:00 - 10:30",
  status: "Entregue",
  observacoes: "Pode embalar para viagem",
  valor_total: NumberDecimal("30.50"),
  itens: [
    { produto_id: 21, nome_produto: "Bolo de Cenoura", categoria: "Doces", quantidade: 3,
      preco_unitario_registrado: NumberDecimal("7.50"), subtotal: NumberDecimal("22.50") },
    { produto_id: 1, nome_produto: "Brownie de Chocolate Belga", categoria: "Doces", quantidade: 1,
      preco_unitario_registrado: NumberDecimal("8.00"), subtotal: NumberDecimal("8.00") }
  ],
  pagamentos: [
    { valor_pago: NumberDecimal("30.50"), data_pagamento: ISODate("..."), meio_pagamento: "PIX",
      status_pagamento: "Aprovado", url_comprovante: "comp/pix21.pdf" }
  ],
  venda: { data_consolidacao: ISODate("..."), valor_final_recebido: NumberDecimal("30.50"),
           saldo_restante: NumberDecimal("0.00"), status_venda: "Concluída" },
  data_entrega: ISODate("2026-11-23T13:12:00Z"),       // 23/11/2026 às 10:12 (horário de Brasília)
  avaliacao: { nota: 5, comentario: "Bolo fofinho e entrega pontual!", data_avaliacao: ISODate("...") }
}
```

### 5.3 Operações de armazenamento, CRUD e consultas

Todos os scripts ficam em [`02_scripts_nosql/APD6/`](../02_scripts_nosql/APD6/) e são executados em ordem no mongosh (passo a passo no `README.md` da pasta).

| ID / operação | Finalidade e dados envolvidos | Script/código no GitHub | Resultado esperado |
| :--- | :--- | :--- | :--- |
| **E01** — `createCollection` + `createIndex` | Criar `usuarios`, `produtos` e `pedidos` (com validação `$jsonSchema`), `contadores` e 11 índices | [`02_scripts_nosql/APD6/01_criacao_colecoes.js`](../02_scripts_nosql/APD6/01_criacao_colecoes.js) | 4 coleções, 3 com validação `error (strict)`, e índices listados por coleção |
| **E02** — `insertMany` | Carga dos 165 registros das 8 tabelas do módulo como 65 documentos | [`02_scripts_nosql/APD6/02_carga_dados.js`](../02_scripts_nosql/APD6/02_carga_dados.js) | 25 usuários, 20 produtos e 20 pedidos; quantidades embutidas iguais às das tabelas |
| **R01** — `find` + `sort` (≈ Q01) | Catálogo: produtos ativos da categoria Doces, por preço | [`02_scripts_nosql/APD6/03_consultas.js`](../02_scripts_nosql/APD6/03_consultas.js) | 8 produtos, de R$ 4,50 a R$ 14,00 |
| **R02** — `aggregate` com `$unwind` (≈ FN03) | Vitrine: produtos ofertados em 21/11/2026, por turno, com a chave PIX do vendedor | [`02_scripts_nosql/APD6/03_consultas.js`](../02_scripts_nosql/APD6/03_consultas.js) | 4 ofertas; verificação equivalente à FN03 retorna `true` (17/11) e `false` (22/11) |
| **R03** — `$text` e expressão regular (≈ Q03) | Busca da palavra "chocolate" no catálogo (índice de texto em português) e busca de usuários por padrão de nome | [`02_scripts_nosql/APD6/03_consultas.js`](../02_scripts_nosql/APD6/03_consultas.js) | 3 produtos ordenados por relevância; usuária Ana Paula Silva |
| **R04** — `find` com intervalo de datas (≈ Q04) | Pedidos com retirada entre 18 e 20/11/2026 | [`02_scripts_nosql/APD6/03_consultas.js`](../02_scripts_nosql/APD6/03_consultas.js) | 12 pedidos (5 a 16) |
| **R05** — `find` + `countDocuments` (≈ FN02) | Histórico do comprador 23 com itens, pagamento e venda, sem JOIN | [`02_scripts_nosql/APD6/03_consultas.js`](../02_scripts_nosql/APD6/03_consultas.js) | 5 pedidos |
| **R06** — `aggregate` com `$group` (≈ Q06 e FN01) | Faturamento por vendedor (vendas concluídas acima de R$ 20,00) | [`02_scripts_nosql/APD6/03_consultas.js`](../02_scripts_nosql/APD6/03_consultas.js) | 7 vendedores; Ana Paula Silva com 2 vendas e R$ 40,00 |
| **R07** — `aggregate` com `$unwind` + `$group` (≈ Q08) | Unidades vendidas e receita por categoria, exceto pedidos cancelados | [`02_scripts_nosql/APD6/03_consultas.js`](../02_scripts_nosql/APD6/03_consultas.js) | Doces 23 un./R$ 181,00; Salgados 8/R$ 73,00; Sobremesas 5/R$ 41,00; Lanches 4/R$ 39,00 |
| **R08** — `$lookup` (≈ Q07 com LEFT JOIN) | Pedidos e valor gasto por comprador/admin, inclusive quem não tem pedidos | [`02_scripts_nosql/APD6/03_consultas.js`](../02_scripts_nosql/APD6/03_consultas.js) | 5 usuários; Zeca Pagodinho com 0 pedidos |
| **R09** — `$elemMatch` (≈ Q10) | Compradores com pagamento aprovado via PIX | [`02_scripts_nosql/APD6/03_consultas.js`](../02_scripts_nosql/APD6/03_consultas.js) | 4 compradores |
| **R10** — `$lookup` + `$size: 0` (≈ Q11) | Produtos que nunca foram pedidos | [`02_scripts_nosql/APD6/03_consultas.js`](../02_scripts_nosql/APD6/03_consultas.js) | produto 20 (Pipoca Gourmet Leite Ninho) |
| **R11** — `sort` + `limit` (≈ Q09) | Produto mais caro | [`02_scripts_nosql/APD6/03_consultas.js`](../02_scripts_nosql/APD6/03_consultas.js) | Marmita Fit Frango Grelhado, R$ 18,00 |
| **R12** — `explain` | Conferir o uso de índices nas buscas | [`02_scripts_nosql/APD6/03_consultas.js`](../02_scripts_nosql/APD6/03_consultas.js) | `idx_pedidos_comprador`, `idx_pedidos_data_retirada` e `idx_pedidos_itens_produto` usados |
| **C1** — `insertOne` | Cadastro de nova compradora (Larissa), com ID gerado na coleção `contadores` | [`02_scripts_nosql/APD6/04_insercoes.js`](../02_scripts_nosql/APD6/04_insercoes.js) | usuário `_id` 26 |
| **C2** — `insertOne` inválido (RN01) | Cadastro com e-mail já existente | [`02_scripts_nosql/APD6/04_insercoes.js`](../02_scripts_nosql/APD6/04_insercoes.js) | erro E11000 no índice `uk_usuarios_email` |
| **C3** — `insertOne` (≈ SP01) | Cadastro do produto "Bolo de Cenoura" com a cópia dos dados da vendedora | [`02_scripts_nosql/APD6/04_insercoes.js`](../02_scripts_nosql/APD6/04_insercoes.js) | produto `_id` 21 com `ofertas: []` |
| **C4** — `insertOne` inválido (RN03) | Produto com preço R$ 0,00 | [`02_scripts_nosql/APD6/04_insercoes.js`](../02_scripts_nosql/APD6/04_insercoes.js) | erro 121 *Document failed validation* em `preco_unitario` |
| **C5** — `bulkWrite` com `$push` | Programar 3 ofertas (23 e 24/11), o equivalente a `INSERT` em `OFERTAS_DATA` | [`02_scripts_nosql/APD6/04_insercoes.js`](../02_scripts_nosql/APD6/04_insercoes.js) | 3 ofertas inseridas nos arrays |
| **C6/C7** — `insertOne` (≈ TRG01, TRG02 e FN03) | Registrar pedidos com preço do catálogo, subtotais e total calculados | [`02_scripts_nosql/APD6/04_insercoes.js`](../02_scripts_nosql/APD6/04_insercoes.js) | pedido 21 (R$ 23,00) e pedido 22 (R$ 23,50), ambos Pendentes |
| **C8** — regra de negócio (FN03) | Pedido de produto sem oferta na data de retirada | [`02_scripts_nosql/APD6/04_insercoes.js`](../02_scripts_nosql/APD6/04_insercoes.js) | pedido recusado; nada é gravado |
| **U1** — `updateOne` com `$set` | Confirmar o pedido 21 (Pendente → Confirmado) | [`02_scripts_nosql/APD6/05_atualizacoes.js`](../02_scripts_nosql/APD6/05_atualizacoes.js) | 1 documento alterado |
| **U2** — `$inc` com operador posicional `$` | Acrescentar 1 Bolo de Cenoura ao item e ao total na mesma operação | [`02_scripts_nosql/APD6/05_atualizacoes.js`](../02_scripts_nosql/APD6/05_atualizacoes.js) | 3 unidades; total R$ 30,50 |
| **U3** — `updateOne` com `$set` (RN05) | Reajustar o preço do Brownie para R$ 9,00 | [`02_scripts_nosql/APD6/05_atualizacoes.js`](../02_scripts_nosql/APD6/05_atualizacoes.js) | catálogo com R$ 9,00; pedidos 1 e 21 mantêm R$ 8,00 |
| **U4** — `$push` | Registrar o pagamento PIX (equivale a `INSERT` em `PAGAMENTOS`) | [`02_scripts_nosql/APD6/05_atualizacoes.js`](../02_scripts_nosql/APD6/05_atualizacoes.js) | 1 pagamento aprovado de R$ 30,50 |
| **U5** — atualização com pipeline (≈ SP03 e RN07) | Consolidar a venda, com valor recebido e saldo calculados no servidor | [`02_scripts_nosql/APD6/05_atualizacoes.js`](../02_scripts_nosql/APD6/05_atualizacoes.js) | venda Concluída, saldo R$ 0,00; a 2ª tentativa não altera nada |
| **U6** — `$set` (validação) | Marcar o pedido como entregue sem data e depois com data | [`02_scripts_nosql/APD6/05_atualizacoes.js`](../02_scripts_nosql/APD6/05_atualizacoes.js) | erro 121 e, em seguida, status Entregue |
| **U7** — `$set` de campo novo | Gravar a avaliação do pedido entregue (`avaliacao`) | [`02_scripts_nosql/APD6/05_atualizacoes.js`](../02_scripts_nosql/APD6/05_atualizacoes.js) | nota 5 gravada sem alterar a estrutura da coleção |
| **U8** — atualização com pipeline (≈ SP02 e RN06) | Cancelar os pedidos 17, 1 e 999 | [`02_scripts_nosql/APD6/05_atualizacoes.js`](../02_scripts_nosql/APD6/05_atualizacoes.js) | 17 cancelado com motivo e venda encerrada; 1 (entregue) e 999 (inexistente) bloqueados |
| **U9** — `updateOne` + `updateMany` | Trocar a chave PIX da vendedora e atualizar as cópias no catálogo | [`02_scripts_nosql/APD6/05_atualizacoes.js`](../02_scripts_nosql/APD6/05_atualizacoes.js) | 1 perfil e 2 produtos alterados |
| **U10** — `$push` + pipeline | Quitar o saldo do pedido 4 | [`02_scripts_nosql/APD6/05_atualizacoes.js`](../02_scripts_nosql/APD6/05_atualizacoes.js) | venda Parcial → Concluída, com R$ 20,00 recebidos |
| **D1** — `$pull` + `$inc` | Remover o Bolo de Cenoura do pedido 22 (equivale a `DELETE` em `ITENS_PEDIDO`) | [`02_scripts_nosql/APD6/06_exclusoes.js`](../02_scripts_nosql/APD6/06_exclusoes.js) | total cai de R$ 23,50 para R$ 16,00 |
| **D2** — `deleteOne` | Excluir o pedido 22 (Pendente e sem pagamentos); os itens saem junto | [`02_scripts_nosql/APD6/06_exclusoes.js`](../02_scripts_nosql/APD6/06_exclusoes.js) | 1 pedido excluído; o pedido 1 fica protegido pelo filtro |
| **D3** — verificação + exclusão lógica (≈ TRG03) | Tentar excluir o produto 1, que já foi vendido | [`02_scripts_nosql/APD6/06_exclusoes.js`](../02_scripts_nosql/APD6/06_exclusoes.js) | exclusão bloqueada; produto desativado (`ativo: false`) |
| **D4** — `deleteOne` | Excluir o produto 20, que nunca foi vendido | [`02_scripts_nosql/APD6/06_exclusoes.js`](../02_scripts_nosql/APD6/06_exclusoes.js) | 1 produto excluído |
| **D5** — `$pull` | Retirar uma oferta futura sem pedidos (equivale a `DELETE` em `OFERTAS_DATA`) | [`02_scripts_nosql/APD6/06_exclusoes.js`](../02_scripts_nosql/APD6/06_exclusoes.js) | oferta de 24/11 removida |
| **D6** — `deleteMany` | Remover contas inativas sem histórico de pedidos (ex.: pedido do titular, LGPD) | [`02_scripts_nosql/APD6/06_exclusoes.js`](../02_scripts_nosql/APD6/06_exclusoes.js) | 1 usuário excluído (Zeca Pagodinho) |
| **ETL** — Python (`mysql-connector` + `pymongo`) | Migrar os dados direto do `db_vendas_campus`, com JOINs e o mesmo mapeamento | [`02_scripts_nosql/APD6/etl/migrar_mysql_para_mongodb.py`](../02_scripts_nosql/APD6/etl/migrar_mysql_para_mongodb.py) | 25, 20 e 20 documentos gravados, sem rejeições do validador |

### 5.4 Testes, resultados e evidências da APD6

Execução registrada em 15/12/2026 no MongoDB Atlas (cluster gratuito M0, MongoDB 8.0.40), com mongosh 2.14.4 e MongoDB Compass.

| Teste / operação | Resultado obtido | Evidência / link |
| :--- | :--- | :--- |
| Estrutura (script 01) | 4 coleções criadas, 3 com validação `error (strict)`, e 11 índices além dos índices `_id` | [`04_evidencias/APD6_01_colecoes_indices.png`](../04_evidencias/APD6_01_colecoes_indices.png) |
| Carga e mapeamento (script 02) | 25 + 20 + 20 documentos com 20 perfis, 20 ofertas, 20 itens, 20 pagamentos e 20 vendas embutidos — as mesmas quantidades do MySQL —, todos aceitos pelo validador | [`04_evidencias/APD6_02_carga_conferencia.png`](../04_evidencias/APD6_02_carga_conferencia.png) |
| Equivalência com a APD1 (script 03) | R01, R04, R06, R07, R08, R09, R10 e R11 retornaram os mesmos registros e valores de Q01, Q04, Q06, Q08, Q07, Q10, Q11 e Q09 | [`04_evidencias/APD6_03_consultas_R01_R05.png`](../04_evidencias/APD6_03_consultas_R01_R05.png)  <br>[`04_evidencias/APD6_03_consultas_R06_R12.png`](../04_evidencias/APD6_03_consultas_R06_R12.png)  <br>(comparar com os prints `consulta*.png` da APD1) |
| Uso de índices (R12) | As 3 buscas usaram índice, examinando apenas os documentos retornados (5/5, 12/12 e 2/2) | [`04_evidencias/APD6_03_consultas_R06_R12.png`](../04_evidencias/APD6_03_consultas_R06_R12.png) |
| Inserções e restrições (script 04) | Usuário 26, produto 21, 3 ofertas e pedidos 21 e 22 gravados; e-mail duplicado (E11000), preço zero (erro 121) e pedido sem oferta recusados | [`04_evidencias/APD6_04_insercoes.png`](../04_evidencias/APD6_04_insercoes.png) |
| Atualizações e regras (script 05) | Pedido 21 passou de Pendente a Entregue com total recalculado (R$ 30,50), venda consolidada uma única vez e avaliação gravada; cancelamento de pedido entregue bloqueado; pedido 4 quitado | [`04_evidencias/APD6_05_atualizacoes.png`](../04_evidencias/APD6_05_atualizacoes.png) |
| Exclusões (script 06) | Item removido com total ajustado, pedido 22 excluído, produto vendido apenas desativado, produto 20 e oferta futura excluídos, 1 conta inativa removida | [`04_evidencias/APD6_06_exclusoes.png`](../04_evidencias/APD6_06_exclusoes.png) |
| Documento e validador no Compass/Atlas | Pedido 21 exibido com arrays e subdocumentos; regras `$jsonSchema` visíveis na aba *Validation* | [`04_evidencias/APD6_07_documento_compass.png`](../04_evidencias/APD6_07_documento_compass.png)  <br>[`04_evidencias/APD6_08_validacao_compass.png`](../04_evidencias/APD6_08_validacao_compass.png) |
| Integração com o MySQL (ETL opcional) | A migração a partir do MySQL gerou os mesmos 65 documentos da carga, sem rejeições | [`02_scripts_nosql/APD6/etl/`](../02_scripts_nosql/APD6/etl/) |

> **Limitações e cuidados:** (1) a desnormalização exige manter as cópias atualizadas (ex.: U9); (2) operações que leem uma coleção e gravam em outra (ex.: C6 lê `produtos` e grava `pedidos`) foram feitas sem transação — aceitável no escopo da atividade, mas em produção poderiam usar as transações multidocumento do MongoDB; (3) relatórios que cruzam coleções continuam precisando de `$lookup` (R08 e R10).

---

## 6. APD7 – SOLUÇÃO ANALÍTICA E APOIO À TOMADA DE DECISÕES

### 6.1 Objetivo da análise e indicadores propostos

| Indicador / pergunta de negócio | Dados necessários | Utilidade para decisão |
| :--- | :--- | :--- |
| [Preencher] | [Preencher] | [Preencher] |
| [Preencher] | [Preencher] | [Preencher] |
| [Preencher] | [Preencher] | [Preencher] |

### 6.2 Fontes de dados e processo simplificado de ETL

| Etapa (E/T/L) | Origem/destino e operação realizada | Ferramenta / arquivo no GitHub |
| :--- | :--- | :--- |
| [Preencher] | [Preencher] | [Preencher] |
| [Preencher] | [Preencher] | [Preencher] |
| [Preencher] | [Preencher] | [Preencher] |
| [Preencher] | [Preencher] | [Preencher] |

### 6.3 Estrutura analítica e modelagem dimensional

[INSERIR DIAGRAMA DA BASE ANALÍTICA / MODELO DIMENSIONAL]

| Tabela | Tipo (fato/dimensão) | Granularidade / atributos principais | Relacionamentos |
| :--- | :--- | :--- | :--- |
| [Preencher] | [Preencher] | [Preencher] | [Preencher] |
| [Preencher] | [Preencher] | [Preencher] | [Preencher] |
| [Preencher] | [Preencher] | [Preencher] | [Preencher] |

### 6.4 Indicadores, relatórios e/ou dashboards produzidos

| Indicador / visualização | Cálculo / origem dos dados | Interpretação / decisão apoiada | Arquivo / link |
| :--- | :--- | :--- | :--- |
| [Preencher] | [Preencher] | [Preencher] | [Preencher] |
| [Preencher] | [Preencher] | [Preencher] | [Preencher] |
| [Preencher] | [Preencher] | [Preencher] | [Preencher] |
| [Preencher] | [Preencher] | [Preencher] | [Preencher] |

### 6.5 Decisões técnicas, testes e evidências da APD7

[Descreva brevemente as principais decisões técnicas e justificativas.]

| Evidência | Execução / resultado demonstrado | Caminho/link no GitHub |
| :--- | :--- | :--- |
| [Preencher] | [Preencher] | [Preencher] |
| [Preencher] | [Preencher] | [Preencher] |
| [Preencher] | [Preencher] | [Preencher] |
| [Preencher] | [Preencher] | [Preencher] |

---

## 7. ORGANIZAÇÃO DOS ARTEFATOS E ORIENTAÇÕES PARA VERIFICAÇÃO

| APD | Pasta/arquivos no GitHub | Instruções de execução / verificação |
| :--- | :--- | :--- |
| **APD1** | [`01_modelo_logico/Modelo_logico_vendas_campus.png`](../01_modelo_logico/Modelo_logico_vendas_campus.png)  <br>[`02_scripts_sql/APD1/criacao_banco.sql`](../02_scripts_sql/APD1/criacao_banco.sql)  <br>[`02_scripts_sql/APD1/inserts.sql`](../02_scripts_sql/APD1/inserts.sql)  <br>[`02_scripts_sql/APD1/consultas.sql`](../02_scripts_sql/APD1/consultas.sql)  <br>[`04_evidencias/`](../04_evidencias/) | Executar `criacao_banco.sql`, `inserts.sql` e `consultas.sql`, nesta ordem, no MySQL Workbench para criar o banco `db_vendas_campus`, carregar os 20+ registros por tabela e validar as 11 consultas/subconsultas. |
| **APD2** | [`02_scripts_sql/APD2/rotinas.sql`](../02_scripts_sql/APD2/rotinas.sql)  <br>[`02_scripts_sql/APD2/testes_rotinas.sql`](../02_scripts_sql/APD2/testes_rotinas.sql)  <br>[`04_evidencias/`](../04_evidencias/) | Executar `rotinas.sql` para criar as 3 Functions, 3 Procedures e 3 Triggers; em seguida, executar `testes_rotinas.sql` instrução por instrução para validar retornos e bloqueios. |
| **APD3** | [`02_scripts_sql/APD3/segurança.sql`](../02_scripts_sql/APD3/seguran%C3%A7a.sql)  <br>[`02_scripts_sql/APD3/testes_permissoes.sql`](../02_scripts_sql/APD3/testes_permissoes.sql)  <br>[`04_evidencias/`](../04_evidencias/) | Executar `segurança.sql` como `root` para criar papéis, usuários e privilégios (`GRANT`/`REVOKE`); conectar-se com os usuários `comprador_wagner` e `vendedor_ana` e rodar os blocos correspondentes de `testes_permissoes.sql` para comprovar as restrições. |
| **APD6** | [`01_modelo_logico/Modelo_documentos_NoSQL.png`](../01_modelo_logico/Modelo_documentos_NoSQL.png)  <br>[`02_scripts_nosql/APD6/01_criacao_colecoes.js`](../02_scripts_nosql/APD6/01_criacao_colecoes.js) a `06_exclusoes.js`  <br>[`02_scripts_nosql/APD6/etl/`](../02_scripts_nosql/APD6/etl/) (opcional)  <br>[`02_scripts_nosql/APD6/README.md`](../02_scripts_nosql/APD6/README.md)  <br>[`04_evidencias/`](../04_evidencias/) (prefixo `APD6_`) | Criar o cluster gratuito no MongoDB Atlas e, no mongosh, executar com `load()` os scripts `01` a `06`, nesta ordem (passo a passo em [`02_scripts_nosql/APD6/README.md`](../02_scripts_nosql/APD6/README.md)). Para repetir a demonstração, executar novamente a partir do `01`. O professor acessa com um usuário somente leitura, enviado por canal privado. |
| **APD7** | [Preencher] | [Preencher] |

> **Orientação:** Conceda acesso de acompanhamento ao professor sempre que tecnicamente possível, preferencialmente com permissões mínimas. Nunca registre senhas, tokens ou chaves de acesso neste documento ou no GitHub; compartilhe credenciais somente por canal privado.
