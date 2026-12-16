// =====================================================================================
// APD6 — SOLUÇÃO NoSQL (MongoDB) | Cantina Solidária IFRJ
// Script 05 — CRUD: ATUALIZAÇÃO ($set, $inc, $push, operador posicional $, updateMany
//             e atualizações com pipeline de agregação)
// -------------------------------------------------------------------------------------
// Pré-requisito: 04_insercoes.js executado (pedido da Larissa em status Pendente)
// Execução:      mongosh "<string de conexão do Atlas>" --file 05_atualizacoes.js
// Cenário: ciclo de vida completo do pedido da Larissa (confirmação -> acréscimo de item ->
// pagamento -> consolidação da venda -> entrega -> avaliação), além de cancelamento,
// reajuste de preço, troca de chave PIX e quitação de uma venda parcial.
// Cada atualização altera UM documento de forma atômica: o que no MySQL envolvia várias
// tabelas (PEDIDOS, ITENS_PEDIDO, PAGAMENTOS, VENDAS) e triggers acontece numa só operação.
// =====================================================================================

db = db.getSiblingDB("db_vendas_campus_nosql");
const pedidoLarissa = db.pedidos.findOne({ "comprador.email": "larissa.prado@ifrj.edu.br", status: "Pendente" });
if (!pedidoLarissa) {
  throw new Error("Pedido da Larissa não encontrado em status Pendente: execute 01, 02 e 04 antes deste script.");
}
const PEDIDO = pedidoLarissa._id;
const bolo = db.produtos.findOne({ nome: "Bolo de Cenoura", "vendedor.perfil_id": 1 });

// ---------------------------------- utilitários --------------------------------------
const titulo = (id, texto) => print(`\n=== [${id}] ${texto} ===`);
const dataHoraBR = d => d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
const resultado = r => print(`-> documentos encontrados: ${r.matchedCount} | alterados: ${r.modifiedCount}`);

function mostrarErro(e) {
  print(`[ERRO ESPERADO] ${e.code !== undefined ? "código " + e.code : "regra de negócio"}: ${e.message}`);
  const motivos = [];
  (function visitar(no, prop) {
    if (!no || typeof no !== "object") return;
    if (Array.isArray(no)) return no.forEach(x => visitar(x, prop));
    const caminho = no.propertyName ? (prop ? prop + "." : "") + no.propertyName : prop;
    if (no.reason) motivos.push(`${caminho || JSON.stringify(no.specifiedAs)} -> ${no.operatorName}: ${no.reason}`);
    Object.values(no).forEach(v => visitar(v, caminho));
  })(e.errInfo?.details, "");
  motivos.forEach(m => print("   regra não atendida: " + m));
}

function mostrarPedido(id) {
  const p = db.pedidos.findOne({ _id: id });
  print(`Pedido ${p._id} | ${p.comprador.nome} | status: ${p.status} | valor_total: R$ ${p.valor_total}` +
        (p.data_entrega ? ` | entregue em ${dataHoraBR(p.data_entrega)}` : ""));
  p.itens.forEach(i => print(`   item: ${i.quantidade}x ${i.nome_produto} a R$ ${i.preco_unitario_registrado} = R$ ${i.subtotal}`));
  p.pagamentos.forEach(pg => print(`   pagamento: ${pg.meio_pagamento} R$ ${pg.valor_pago} (${pg.status_pagamento})`));
  if (p.venda) print(`   venda: ${p.venda.status_venda} | recebido R$ ${p.venda.valor_final_recebido} | saldo R$ ${p.venda.saldo_restante}`);
  if (p.motivo_cancelamento) print(`   motivo do cancelamento: ${p.motivo_cancelamento}`);
  if (p.avaliacao) print(`   avaliação: nota ${p.avaliacao.nota} — "${p.avaliacao.comentario}"`);
}

// Consolidação da venda (equivalente à SP03), calculada pelo próprio servidor a partir dos
// pagamentos embutidos: valor recebido = soma dos pagamentos com status Aprovado ou Parcial.
const consolidarVenda = [
  { $set: { _recebido: { $add: [NumberDecimal("0.00"), { $sum: { $map: {
      input: { $filter: { input: "$pagamentos", as: "p", cond: { $in: ["$$p.status_pagamento", ["Aprovado", "Parcial"]] } } },
      as: "p", in: "$$p.valor_pago" } } }] } } },
  { $set: { venda: {
      data_consolidacao: "$$NOW",
      valor_final_recebido: "$_recebido",
      saldo_restante: { $max: [NumberDecimal("0.00"), { $subtract: ["$valor_total", "$_recebido"] }] },
      status_venda: { $cond: [{ $gte: ["$_recebido", "$valor_total"] }, "Concluída", "Parcial"] }
  } } },
  { $unset: "_recebido" }
];

print("Situação inicial:");
mostrarPedido(PEDIDO);

// -------------------------------------------------------------------------------------
titulo("U1", "Vendedora confirma o pedido (Pendente -> Confirmado) com $set");
// O filtro inclui o status atual: a transição só acontece se o pedido ainda estiver Pendente
resultado(db.pedidos.updateOne({ _id: PEDIDO, status: "Pendente" }, { $set: { status: "Confirmado" } }));

// -------------------------------------------------------------------------------------
titulo("U2", "Compradora acrescenta +1 Bolo de Cenoura: $inc no item (operador posicional $) e no total");
// Equivale ao TRG01 + TRG02 do MySQL, mas numa ÚNICA operação atômica sobre o documento.
// O preço usado é o registrado na linha do pedido; o validador confere subtotal e total.
const linhaBolo = pedidoLarissa.itens.find(i => i.produto_id === bolo._id);
resultado(db.pedidos.updateOne(
  { _id: PEDIDO, status: { $in: ["Pendente", "Confirmado"] }, "itens.produto_id": bolo._id },
  { $inc: { "itens.$.quantidade": 1,
            "itens.$.subtotal": linhaBolo.preco_unitario_registrado,
            valor_total: linhaBolo.preco_unitario_registrado } }
));
mostrarPedido(PEDIDO);

// -------------------------------------------------------------------------------------
titulo("U3", "Reajuste de preço no catálogo: Brownie de R$ 8,00 para R$ 9,00 (RN05: pedidos guardam o preço da compra)");
resultado(db.produtos.updateOne({ _id: 1 }, { $set: { preco_unitario: NumberDecimal("9.00") } }));
const precoNoPedido = (pedidoId, produtoId) =>
  db.pedidos.findOne({ _id: pedidoId }).itens.find(i => i.produto_id === produtoId).preco_unitario_registrado;
print(`${"Preço atual no catálogo:".padEnd(42)} R$ ${db.produtos.findOne({ _id: 1 }).preco_unitario}`);
print(`${`Preço registrado no pedido ${PEDIDO}:`.padEnd(42)} R$ ${precoNoPedido(PEDIDO, 1)}  (inalterado)`);
print(`${"Preço registrado no pedido 1 (histórico):".padEnd(42)} R$ ${precoNoPedido(1, 1)}  (inalterado)`);

// -------------------------------------------------------------------------------------
titulo("U4", "Registro do pagamento PIX: $push no array pagamentos[] (equivale a INSERT em PAGAMENTOS)");
const totalAPagar = db.pedidos.findOne({ _id: PEDIDO }).valor_total;
resultado(db.pedidos.updateOne(
  { _id: PEDIDO, status: { $ne: "Cancelado" } },
  { $push: { pagamentos: { valor_pago: totalAPagar, data_pagamento: new Date(), meio_pagamento: "PIX",
                           status_pagamento: "Aprovado", url_comprovante: "comp/pix21.pdf" } } }
));

// -------------------------------------------------------------------------------------
titulo("U5", "Consolidação da venda (equivalente à SP03 sp_consolidar_venda) com atualização por pipeline");
// O filtro venda: { $exists: false } garante a RN07: no máximo UMA venda por pedido
resultado(db.pedidos.updateOne({ _id: PEDIDO, venda: { $exists: false } }, consolidarVenda));
mostrarPedido(PEDIDO);
print("Segunda tentativa de consolidar o mesmo pedido (RN07):");
const rRepetida = db.pedidos.updateOne({ _id: PEDIDO, venda: { $exists: false } }, consolidarVenda);
resultado(rRepetida);
if (rRepetida.matchedCount === 0) print("[BLOQUEADO] A venda deste pedido já foi consolidada.");

// -------------------------------------------------------------------------------------
titulo("U6", "Entrega do pedido (Confirmado -> Entregue): o validador exige a data de entrega");
try {
  db.pedidos.updateOne({ _id: PEDIDO, status: "Confirmado" }, { $set: { status: "Entregue" } });
} catch (e) {
  mostrarErro(e);
  print("   (regra do validador: pedido com status 'Entregue' precisa ter o campo data_entrega)");
}
print("Agora informando a data/hora da entrega:");
resultado(db.pedidos.updateOne(
  { _id: PEDIDO, status: "Confirmado" },
  { $set: { status: "Entregue", data_entrega: ISODate("2026-11-23T10:12:00-03:00") } }
));

// -------------------------------------------------------------------------------------
titulo("U7", "Avaliação do pedido entregue: campo NOVO 'avaliacao', sem ALTER TABLE (esquema flexível)");
resultado(db.pedidos.updateOne(
  { _id: PEDIDO, status: "Entregue", avaliacao: { $exists: false } },
  { $set: { avaliacao: { nota: 5, comentario: "Bolo fofinho e entrega pontual!", data_avaliacao: new Date() } } }
));
mostrarPedido(PEDIDO);

// -------------------------------------------------------------------------------------
titulo("U8", "Cancelamento de pedido (equivalente à SP02 sp_cancelar_pedido)");
// Pedido entregue não pode ser cancelado (RN06). Se já houver venda registrada, ela é encerrada
// na MESMA operação — no MySQL seriam dois UPDATEs (PEDIDOS e VENDAS).
function cancelarPedido(id, motivo) {
  const r = db.pedidos.updateOne(
    { _id: id, status: { $nin: ["Entregue", "Cancelado"] } },
    [{ $set: {
        status: "Cancelado",
        motivo_cancelamento: { $literal: motivo },
        venda: { $cond: [{ $eq: [{ $type: "$venda" }, "object"] },
                         { $mergeObjects: ["$venda", { status_venda: "Cancelada", saldo_restante: NumberDecimal("0.00") }] },
                         "$$REMOVE"] }
    } }]
  );
  if (r.modifiedCount === 1) return print(`[OK] Pedido ${id} cancelado. Motivo: ${motivo}`);
  const atual = db.pedidos.findOne({ _id: id }, { status: 1 });
  if (!atual) print(`[BLOQUEADO] Pedido ${id}: Erro: Pedido não encontrado.`);
  else if (atual.status === "Entregue") print(`[BLOQUEADO] Pedido ${id}: Erro: Não é possível cancelar um pedido que já foi entregue.`);
  else print(`[BLOQUEADO] Pedido ${id}: já estava cancelado.`);
}
cancelarPedido(17, "Desistência do comprador antes do preparo");   // mesmo teste da APD2
cancelarPedido(1, "Teste de regra");                               // entregue -> bloqueado
cancelarPedido(999, "Teste de regra");                             // inexistente -> bloqueado
mostrarPedido(17);

// -------------------------------------------------------------------------------------
titulo("U9", "Vendedora Ana troca a chave PIX: perfil (updateOne) + cópias no catálogo (updateMany)");
// Custo da desnormalização: a chave copiada nos produtos precisa ser atualizada junto
const novaChave = "21991110001";
const rPerfil = db.usuarios.updateOne({ "perfil_vendedor.perfil_id": 1 }, { $set: { "perfil_vendedor.chave_pix": novaChave } });
const rCatalogo = db.produtos.updateMany({ "vendedor.perfil_id": 1 }, { $set: { "vendedor.chave_pix": novaChave } });
print(`usuarios: ${rPerfil.modifiedCount} perfil alterado | produtos: ${rCatalogo.modifiedCount} documentos alterados`);
db.produtos.find({ "vendedor.perfil_id": 1 }, { nome: 1, "vendedor.chave_pix": 1 })
  .forEach(p => print(`- ${p.nome}: chave PIX ${p.vendedor.chave_pix}`));

// -------------------------------------------------------------------------------------
titulo("U10", "Quitação do saldo do pedido 4 (venda Parcial -> Concluída) reaproveitando o cálculo da SP03");
print("Antes:");
mostrarPedido(4);
db.pedidos.updateOne(
  { _id: 4, "venda.status_venda": "Parcial" },
  { $push: { pagamentos: { valor_pago: NumberDecimal("10.00"), data_pagamento: new Date(),
                           meio_pagamento: "Dinheiro", status_pagamento: "Aprovado" } } }
);
resultado(db.pedidos.updateOne({ _id: 4, "venda.status_venda": "Parcial" }, consolidarVenda));
print("Depois:");
mostrarPedido(4);

print("\nScript 05 concluído.");
