// =====================================================================================
// APD6 — SOLUÇÃO NoSQL (MongoDB) | Cantina Solidária IFRJ
// Script 06 — CRUD: EXCLUSÃO ($pull em arrays, deleteOne, deleteMany e exclusão lógica)
// -------------------------------------------------------------------------------------
// Pré-requisito: 04_insercoes.js e 05_atualizacoes.js executados
// Execução:      mongosh "<string de conexão do Atlas>" --file 06_exclusoes.js
// Cenário: a compradora Yasmin desiste do pedido ainda pendente; a vendedora tenta
// excluir produtos (regra do TRG03); uma oferta futura é retirada; contas inativas sem
// histórico são removidas.
// =====================================================================================

db = db.getSiblingDB("db_vendas_campus_nosql");
const pedidoYasmin = db.pedidos.findOne({ "comprador.usuario_id": 24, status: "Pendente", "vendedor.perfil_id": 1 });
const bolo = db.produtos.findOne({ nome: "Bolo de Cenoura", "vendedor.perfil_id": 1 });
if (!pedidoYasmin || !bolo) {
  throw new Error("Dados do cenário não encontrados: execute 01, 02, 04 e 05 antes deste script.");
}

// ---------------------------------- utilitários --------------------------------------
const titulo = (id, texto) => print(`\n=== [${id}] ${texto} ===`);
const resumoPedido = id => {
  const p = db.pedidos.findOne({ _id: id });
  return p ? `Pedido ${p._id} | ${p.status} | total R$ ${p.valor_total} | ` +
             p.itens.map(i => `${i.quantidade}x ${i.nome_produto} = ${i.subtotal}`).join("; ")
           : `Pedido ${id} não existe mais na coleção`;
};

// -------------------------------------------------------------------------------------
titulo("D1", "Yasmin retira o Bolo de Cenoura do pedido pendente: $pull no array itens[] + ajuste do total");
// Equivale a DELETE em ITENS_PEDIDO + atualização de PEDIDOS.valor_total, numa operação atômica.
// "itens.1": { $exists: true } garante que o pedido continua com pelo menos um item.
print("Antes:  " + resumoPedido(pedidoYasmin._id));
const itemRemovido = pedidoYasmin.itens.find(i => i.produto_id === bolo._id);
const rD1 = db.pedidos.updateOne(
  { _id: pedidoYasmin._id, status: "Pendente", "itens.produto_id": bolo._id, "itens.1": { $exists: true } },
  { $pull: { itens: { produto_id: bolo._id } },
    $inc: { valor_total: NumberDecimal("-" + itemRemovido.subtotal.toString()) } }
);
print(`-> documentos alterados: ${rD1.modifiedCount}`);
print("Depois: " + resumoPedido(pedidoYasmin._id));

// -------------------------------------------------------------------------------------
titulo("D2", "Yasmin desiste do pedido: deleteOne de pedido Pendente e sem pagamentos");
// Os itens embutidos são apagados junto com o pedido — não sobra registro órfão
// (no MySQL seria preciso apagar ITENS_PEDIDO antes de PEDIDOS, por causa da FK).
const rD2 = db.pedidos.deleteOne({ _id: pedidoYasmin._id, status: "Pendente", pagamentos: { $size: 0 } });
print(`-> pedidos excluídos: ${rD2.deletedCount}`);
print(resumoPedido(pedidoYasmin._id));
const rD2b = db.pedidos.deleteOne({ _id: 1, status: "Pendente", pagamentos: { $size: 0 } });
print(`Tentativa com o pedido 1 (Entregue e pago) -> pedidos excluídos: ${rD2b.deletedCount} (protegido pelo filtro)`);

// -------------------------------------------------------------------------------------
titulo("D3", "Tentativa de excluir produto já vendido (equivalente ao TRG03) -> exclusão lógica");
// RN06: produto que aparece em algum pedido não pode ser apagado; deve ser desativado
function excluirProduto(id) {
  const pedidosVinculados = db.pedidos.countDocuments({ "itens.produto_id": id });   // índice idx_pedidos_itens_produto
  if (pedidosVinculados > 0) {
    print(`[BLOQUEADO] Erro: Não é possível excluir o produto ${id} pois ele já possui ` +
          `${pedidosVinculados} pedido(s) vinculado(s). Desative-o (ativo = false).`);
    return false;
  }
  const r = db.produtos.deleteOne({ _id: id });
  print(`[OK] Produto ${id} excluído (documentos excluídos: ${r.deletedCount}).`);
  return true;
}
if (!excluirProduto(1)) {
  const r = db.produtos.updateOne({ _id: 1 }, { $set: { ativo: false, disponivel: false } });
  print(`Exclusão lógica aplicada ao produto 1 (ativo: false) -> documentos alterados: ${r.modifiedCount}`);
}

// -------------------------------------------------------------------------------------
titulo("D4", "Exclusão de produto que nunca foi vendido (resultado da consulta R10): deleteOne");
const pipoca = db.produtos.findOne({ _id: 20 }, { nome: 1 });
print(`Produto 20: ${pipoca ? pipoca.nome : "(não encontrado)"}`);
excluirProduto(20);

// -------------------------------------------------------------------------------------
titulo("D5", "Retirada de oferta futura sem pedidos: $pull no array ofertas[] (equivale a DELETE em OFERTAS_DATA)");
const D24 = ISODate("2026-11-24T00:00:00-03:00");
const pedidosNaData = db.pedidos.countDocuments({ "itens.produto_id": bolo._id, data_retirada: D24, status: { $ne: "Cancelado" } });
if (pedidosNaData === 0) {
  const r = db.produtos.updateOne({ _id: bolo._id }, { $pull: { ofertas: { data_disponivel: D24, turno: "Manhã" } } });
  print(`-> ofertas removidas do produto ${bolo._id}: ${r.modifiedCount}`);
} else {
  print(`[BLOQUEADO] Há ${pedidosNaData} pedido(s) para essa data; a oferta foi mantida.`);
}
db.produtos.find({ _id: bolo._id }, { nome: 1, ofertas: 1 }).forEach(p =>
  print(`- ${p.nome}: ` + p.ofertas.map(o => `${o.data_disponivel.toISOString().slice(0, 10)} ${o.turno} (${o.quantidade_prevista} un)`).join(" | "))
);

// -------------------------------------------------------------------------------------
titulo("D6", "Remoção de contas inativas sem nenhum pedido (deleteMany) — ex.: pedido de exclusão do titular (LGPD)");
const compradoresComPedido = db.pedidos.distinct("comprador.usuario_id");
const filtroInativos = { ativo: false, papel: "comprador", _id: { $nin: compradoresComPedido } };
print("Contas que atendem ao filtro:");
db.usuarios.find(filtroInativos, { nome: 1, email: 1, ativo: 1 }).forEach(u => print(`- ${u._id} ${u.nome} <${u.email}>`));
const rD6 = db.usuarios.deleteMany(filtroInativos);
print(`-> usuários excluídos: ${rD6.deletedCount}`);

// -------------------------------------------------------------------------------------
print("\n=== Situação final da base (após os scripts 04, 05 e 06) ===");
console.table([
  { colecao: "usuarios", documentos: db.usuarios.countDocuments(), observacao: "+1 compradora (Larissa), -1 conta inativa (Zeca)" },
  { colecao: "produtos", documentos: db.produtos.countDocuments(), observacao: "+1 produto (Bolo de Cenoura), -1 produto (Pipoca)" },
  { colecao: "pedidos",  documentos: db.pedidos.countDocuments(),  observacao: "+2 pedidos (21 e 22), -1 pedido (22)" }
]);
print("\nScript 06 concluído.");
