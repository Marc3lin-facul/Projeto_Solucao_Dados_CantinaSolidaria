// =====================================================================================
// APD6 — SOLUÇÃO NoSQL (MongoDB) | Cantina Solidária IFRJ
// Script 03 — CRUD: CONSULTA / BUSCA (find, aggregate, $lookup, busca textual, explain)
// -------------------------------------------------------------------------------------
// Pré-requisito: 01_criacao_colecoes.js e 02_carga_dados.js
// Execução:      mongosh "<string de conexão do Atlas>" --file 03_consultas.js
// Executado logo após a carga, reproduz sobre os MESMOS dados as consultas Q01–Q11
// da APD1 (consultas.sql) e as functions FN02/FN03 da APD2 — os resultados podem ser
// comparados com os prints da APD1. Repare que nenhuma consulta precisa de JOIN para
// juntar pedido, itens, pagamentos e venda: tudo está no mesmo documento.
// =====================================================================================

db = db.getSiblingDB("db_vendas_campus_nosql");
const titulo = (id, texto) => print(`\n=== [${id}] ${texto} ===`);
const FUSO = "America/Sao_Paulo";
const dataBR = campo => ({ $dateToString: { format: "%d/%m/%Y", date: campo, timezone: FUSO } });

if (db.pedidos.countDocuments() !== 20) {
  print("Obs.: a base já foi alterada pelos scripts 04–06; os resultados podem diferir dos da APD1.");
}

// -------------------------------------------------------------------------------------
titulo("R01", "Catálogo: produtos ativos da categoria 'Doces', do menor para o maior preço (≈ Q01)");
// Usa o índice idx_produtos_catalogo (categoria, ativo, preco_unitario)
console.table(
  db.produtos.find(
    { categoria: "Doces", ativo: true },
    { _id: 0, nome: 1, categoria: 1, preco_unitario: { $toString: "$preco_unitario" }, vendedor: "$vendedor.nome" }
  ).sort({ preco_unitario: 1 }).toArray()
);

// -------------------------------------------------------------------------------------
titulo("R02", "Vitrine do dia: o que está ofertado em 21/11/2026, por turno (RF do comprador / ≈ FN03)");
// Busca dentro do array embutido ofertas[] (índice multikey idx_produtos_ofertas)
const dia = ISODate("2026-11-21T00:00:00-03:00");
console.table(
  db.produtos.aggregate([
    { $match: { ativo: true, disponivel: true, ofertas: { $elemMatch: { data_disponivel: dia, quantidade_prevista: { $gt: 0 } } } } },
    { $unwind: "$ofertas" },
    { $match: { "ofertas.data_disponivel": dia } },
    { $addFields: { ordem_turno: { $indexOfArray: [["Manhã", "Tarde", "Noite"], "$ofertas.turno"] } } },
    { $sort: { ordem_turno: 1, nome: 1 } },
    { $project: { _id: 0, turno: "$ofertas.turno", produto: "$nome", preco: { $toString: "$preco_unitario" },
                  qtd_prevista: "$ofertas.quantidade_prevista", vendedor: "$vendedor.nome", chave_pix: "$vendedor.chave_pix" } }
  ]).toArray()
);
// Equivalente à function fn_produto_ofertado_na_data(produto, data) da APD2:
const produtoOfertadoNaData = (produtoId, data) =>
  db.produtos.countDocuments({ _id: produtoId, ofertas: { $elemMatch: { data_disponivel: data, quantidade_prevista: { $gt: 0 } } } }) > 0;
print("Produto 1 ofertado em 17/11/2026? " + produtoOfertadoNaData(1, ISODate("2026-11-17T00:00:00-03:00")));
print("Produto 1 ofertado em 22/11/2026? " + produtoOfertadoNaData(1, ISODate("2026-11-22T00:00:00-03:00")));

// -------------------------------------------------------------------------------------
titulo("R03", "Busca por palavra-chave no catálogo: 'chocolate' (índice de texto em português)");
// O índice idx_produtos_busca_texto ignora acentos/maiúsculas e aplica radicalização (stemming)
console.table(
  db.produtos.find(
    { $text: { $search: "chocolate" }, ativo: true },
    { _id: 0, nome: "$nome", descricao: "$descricao", relevancia: { $round: [{ $meta: "textScore" }, 2] } }
  ).sort({ relevancia: { $meta: "textScore" } }).toArray()
);
print("Busca de usuários 'Aluno' com nome iniciado por 'A' ou contendo 'Silva' (≈ Q03: LIKE -> expressão regular):");
console.table(
  db.usuarios.find(
    { vinculo: "Aluno", $or: [{ nome: /^A/ }, { nome: /Silva/ }] },
    { _id: "$_id", nome: "$nome", email: "$email", campus: "$campus" }
  ).toArray()
);

// -------------------------------------------------------------------------------------
titulo("R04", "Pedidos com retirada entre 18/11 e 20/11/2026 (≈ Q04 com BETWEEN)");
console.table(
  db.pedidos.find(
    { data_retirada: { $gte: ISODate("2026-11-18T00:00:00-03:00"), $lte: ISODate("2026-11-20T00:00:00-03:00") } },
    { _id: "$_id", comprador: "$comprador.nome", vendedor: "$vendedor.nome", data_retirada: dataBR("$data_retirada"),
      status: "$status", valor_total: { $toString: "$valor_total" } }
  ).sort({ data_retirada: 1, _id: 1 }).toArray()
);

// -------------------------------------------------------------------------------------
titulo("R05", "Histórico de pedidos do comprador 23 — Wagner Pires (RF do comprador / ≈ FN02)");
// Um único find traz pedido + itens + pagamentos + venda (sem JOIN). Índice idx_pedidos_comprador.
const filtroComprador = { "comprador.usuario_id": 23 };
print("Quantidade de pedidos (equivale a fn_qtd_pedidos_comprador(23)): " + db.pedidos.countDocuments(filtroComprador));
console.table(
  db.pedidos.find(filtroComprador, {
    _id: "$_id", vendedor: "$vendedor.nome", data_retirada: dataBR("$data_retirada"), status: "$status",
    itens: { $reduce: { input: "$itens", initialValue: "",
             in: { $concat: ["$$value", { $cond: [{ $eq: ["$$value", ""] }, "", "; "] },
                             { $toString: "$$this.quantidade" }, "x ", "$$this.nome_produto"] } } },
    valor_total: { $toString: "$valor_total" }, pagamento: { $first: "$pagamentos.status_pagamento" },
    venda: "$venda.status_venda"
  }).sort({ data_retirada: -1 }).toArray()
);

// -------------------------------------------------------------------------------------
titulo("R06", "Faturamento por vendedor: vendas concluídas acima de R$ 20,00 (≈ Q06 e FN01)");
// No MySQL: JOIN de VENDAS, PEDIDOS, PERFIS_VENDEDOR e USUARIOS. Aqui: uma coleção só.
console.table(
  db.pedidos.aggregate([
    { $match: { "venda.status_venda": "Concluída" } },
    { $group: { _id: "$vendedor.nome", qtd_vendas: { $sum: 1 }, total_faturado: { $sum: "$venda.valor_final_recebido" } } },
    { $match: { total_faturado: { $gt: NumberDecimal("20.00") } } },
    { $sort: { total_faturado: -1, _id: 1 } },
    { $project: { _id: 0, vendedor: "$_id", qtd_vendas: "$qtd_vendas", total_faturado: { $toString: "$total_faturado" } } }
  ]).toArray()
);

// -------------------------------------------------------------------------------------
titulo("R07", "Unidades vendidas e receita por categoria, exceto cancelados, com 3+ unidades (≈ Q08)");
// $unwind "desmonta" o array de itens — equivale a percorrer ITENS_PEDIDO
console.table(
  db.pedidos.aggregate([
    { $match: { status: { $ne: "Cancelado" } } },
    { $unwind: "$itens" },
    { $group: { _id: "$itens.categoria", total_itens_vendidos: { $sum: "$itens.quantidade" },
                receita_categoria: { $sum: "$itens.subtotal" } } },
    { $match: { total_itens_vendidos: { $gte: 3 } } },
    { $sort: { receita_categoria: -1 } },
    { $project: { _id: 0, categoria: "$_id", total_itens_vendidos: "$total_itens_vendidos",
                  receita_categoria: { $toString: "$receita_categoria" } } }
  ]).toArray()
);

// -------------------------------------------------------------------------------------
titulo("R08", "Pedidos e valor gasto por comprador/admin, incluindo quem não tem pedidos (≈ Q07 com LEFT JOIN)");
// $lookup entre coleções = LEFT OUTER JOIN (usuários sem pedidos ficam com array vazio)
console.table(
  db.usuarios.aggregate([
    { $match: { papel: { $in: ["comprador", "admin"] } } },
    { $lookup: { from: "pedidos", localField: "_id", foreignField: "comprador.usuario_id", as: "pedidos" } },
    { $project: { _id: 0, comprador: "$nome", vinculo: "$vinculo", total_pedidos: { $size: "$pedidos" },
                  valor_gasto: { $add: [NumberDecimal("0.00"), { $sum: "$pedidos.valor_total" }] } } },
    { $sort: { total_pedidos: -1, comprador: 1 } },
    { $set: { valor_gasto: { $toString: "$valor_gasto" } } }
  ]).toArray()
);

// -------------------------------------------------------------------------------------
titulo("R09", "Compradores com pagamento aprovado via PIX (≈ Q10 com subconsulta IN)");
// $elemMatch testa as duas condições no MESMO elemento do array pagamentos[]
console.table(
  db.pedidos.aggregate([
    { $match: { pagamentos: { $elemMatch: { meio_pagamento: "PIX", status_pagamento: "Aprovado" } } } },
    { $group: { _id: "$comprador.usuario_id", nome: { $first: "$comprador.nome" },
                email: { $first: "$comprador.email" }, telefone: { $first: "$comprador.telefone" } } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, nome: "$nome", email: "$email", telefone: "$telefone" } }
  ]).toArray()
);

// -------------------------------------------------------------------------------------
titulo("R10", "Produtos que nunca foram pedidos (≈ Q11 com NOT EXISTS)");
// $lookup pelo campo de array itens.produto_id + filtro de resultado vazio (anti-join)
console.table(
  db.produtos.aggregate([
    { $lookup: { from: "pedidos", localField: "_id", foreignField: "itens.produto_id", as: "pedidos_com_o_produto" } },
    { $match: { pedidos_com_o_produto: { $size: 0 } } },
    { $project: { _id: "$_id", nome: "$nome", categoria: "$categoria", preco_unitario: { $toString: "$preco_unitario" },
                  ativo: "$ativo" } }
  ]).toArray()
);

// -------------------------------------------------------------------------------------
titulo("R11", "Produto mais caro da plataforma (≈ Q09 com subconsulta escalar MAX)");
// Sem subconsulta: ordenação decrescente + limit(1)
console.table(
  db.produtos.find({}, { _id: "$_id", nome: "$nome", categoria: "$categoria", preco_unitario: { $toString: "$preco_unitario" } })
    .sort({ preco_unitario: -1 }).limit(1).toArray()
);

// -------------------------------------------------------------------------------------
titulo("R12", "Plano de execução: as buscas usam índices? (explain)");
function indicesUsados(plano) {
  const nomes = new Set();
  (function visitar(no) {
    if (!no || typeof no !== "object") return;
    if (no.indexName) nomes.add(no.indexName);
    Object.values(no).forEach(visitar);
  })(plano);
  return nomes.size ? [...nomes].join(", ") : "nenhum (COLLSCAN)";
}
[
  { busca: "R05 histórico do comprador", colecao: "pedidos", filtro: filtroComprador },
  { busca: "R04 retirada entre datas", colecao: "pedidos",
    filtro: { data_retirada: { $gte: ISODate("2026-11-18T00:00:00-03:00"), $lte: ISODate("2026-11-20T00:00:00-03:00") } } },
  { busca: "R10 pedidos que contêm o produto 1", colecao: "pedidos", filtro: { "itens.produto_id": 1 } }
].forEach(({ busca, colecao, filtro }) => {
  const exp = db.getCollection(colecao).find(filtro).explain("executionStats");
  print(`- ${busca}: índice = ${indicesUsados(exp.queryPlanner.winningPlan)} | documentos retornados = ` +
        `${exp.executionStats.nReturned} | documentos examinados = ${exp.executionStats.totalDocsExamined}`);
});

print("\nScript 03 concluído.");
