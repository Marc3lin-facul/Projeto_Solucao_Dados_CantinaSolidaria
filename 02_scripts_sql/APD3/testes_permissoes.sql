-- =====================================================================
-- APD3 — TESTES DE PERMISSÕES (Princípio do Menor Privilégio)
-- Cantina Solidária — db_vendas_campus
-- ---------------------------------------------------------------------
-- Pré-requisito: segurança.sql executado como root (papéis, usuários,
-- GRANT e REVOKE).
-- Como executar: no MySQL Workbench, abra uma conexão com o usuário
-- indicado em cada bloco (as senhas de demonstração estão em
-- segurança.sql) e execute as instruções uma a uma.
-- As operações NEGADAS devem retornar ERROR 1142 (42000).
-- Os testes 1 e 2 correspondem aos prints teste_seguranca1.png e
-- teste_seguranca2.png da pasta 04_evidencias.
-- =====================================================================

USE db_vendas_campus;

-- ---------------------------------------------------------------------
-- BLOCO A — conectado como comprador_wagner@localhost (papel_comprador)
-- ---------------------------------------------------------------------

-- TESTE 1: Operação PERMITIDA (deve funcionar normalmente)
SELECT id, nome, categoria, preco_unitario FROM PRODUTOS;

-- TESTE 2: Operação NEGADA — comprador não pode cadastrar produtos
-- Deve retornar: ERROR 1142 (42000): INSERT command denied to user 'comprador_wagner'@'localhost' for table 'produtos'
INSERT INTO PRODUTOS (vendedor_id, nome, tipo, categoria, preco_unitario)
VALUES (1, 'Produto Nao Autorizado', 'Pronta entrega', 'Doces', 5.00);

-- TESTE 3: Operação NEGADA — comprador não pode registrar pagamentos (INSERT revogado)
-- Deve retornar: ERROR 1142 (42000): INSERT command denied to user 'comprador_wagner'@'localhost' for table 'pagamentos'
INSERT INTO PAGAMENTOS (pedido_id, valor_pago, meio_pagamento, status_pagamento)
VALUES (1, 16.00, 'PIX', 'Aprovado');

-- ---------------------------------------------------------------------
-- BLOCO B — conectado como vendedor_ana@localhost (papel_vendedor)
-- ---------------------------------------------------------------------

-- TESTE 4: Operação PERMITIDA — vendedora consulta os próprios produtos
SELECT id, nome, preco_unitario, disponivel, ativo FROM PRODUTOS WHERE vendedor_id = 1;

-- TESTE 5: Operação NEGADA — vendedora não pode apagar ofertas (DELETE revogado)
-- Deve retornar: ERROR 1142 (42000): DELETE command denied to user 'vendedor_ana'@'localhost' for table 'ofertas_data'
DELETE FROM OFERTAS_DATA WHERE id = 1;

-- TESTE 6: Operação NEGADA — vendedora não pode apagar avisos administrativos
-- Deve retornar: ERROR 1142 (42000): DELETE command denied to user 'vendedor_ana'@'localhost' for table 'regras_avisos'
DELETE FROM REGRAS_AVISOS WHERE id = 1;
