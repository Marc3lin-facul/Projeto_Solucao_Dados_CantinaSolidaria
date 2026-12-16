// =====================================================================================
// APD6 — SOLUÇÃO NoSQL (MongoDB) | Cantina Solidária IFRJ
// Script 04 — CRUD: INSERÇÃO (insertOne, bulkWrite com $push e regras de negócio)
// -------------------------------------------------------------------------------------
// Pré-requisito: 01, 02 (e opcionalmente 03) executados nesta ordem
// Execução:      mongosh "<string de conexão do Atlas>" --file 04_insercoes.js
// Cenário: semana de 23/11/2026 — nova compradora se cadastra, a vendedora Ana cadastra
// um produto, programa ofertas e recebe dois pedidos. Também mostra 3 tentativas
// inválidas sendo barradas (índice único, validador e regras de negócio).
// =====================================================================================

db = db.getSiblingDB("db_vendas_campus_nosql");
if (db.pedidos.countDocuments() !== 20 || db.usuarios.findOne({ email: "larissa.prado@ifrj.edu.br" })) {
  throw new Error("A base não está no estado inicial: execute novamente 01_criacao_colecoes.js e 02_carga_dados.js.");
}

// ---------------------------------- utilitários --------------------------------------
const titulo = (id, texto) => print(`\n=== [${id}] ${texto} ===`);

function mostrarErro(e) {
  print(`[ERRO ESPERADO] ${e.code !== undefined ? "código " + e.code : "regra de negócio"}: ${e.message}`);
  const motivos = [];
  (function visitar(no, prop) {                       // resume o errInfo do validador
    if (!no || typeof no !== "object") return;
    if (Array.isArray(no)) return no.forEach(x => visitar(x, prop));
    const caminho = no.propertyName ? (prop ? prop + "." : "") + no.propertyName : prop;
    if (no.reason) motivos.push(`${caminho || JSON.stringify(no.specifiedAs)} -> ${no.operatorName}: ${no.reason}`);
    Object.values(no).forEach(v => visitar(v, caminho));
  })(e.errInfo?.details, "");
  motivos.forEach(m => print("   regra não atendida: " + m));
}

// Próximo ID sequencial (equivalente ao AUTO_INCREMENT): operação atômica na coleção contadores
const proximoId = colecao =>
  db.contadores.findOneAndUpdate({ _id: colecao }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" }).seq;

// Aritmética monetária exata em centavos (Decimal128 não tem operações no shell)
const centavos = valor => Math.round(parseFloat(valor.toString()) * 100);
const emReais = cents => NumberDecimal((cents / 100).toFixed(2));
const semVazios = obj => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null));

const D23 = ISODate("2026-11-23T00:00:00-03:00");
const D24 = ISODate("2026-11-24T00:00:00-03:00");

// -------------------------------------------------------------------------------------
titulo("C1", "Cadastro de nova compradora (insertOne em usuarios)");
const idLarissa = proximoId("usuarios");
db.usuarios.insertOne({
  _id: idLarissa, nome: "Larissa Prado", email: "larissa.prado@ifrj.edu.br", vinculo: "Aluno",
  campus: "Niterói", telefone: "(21) 99222-0026", papel: "comprador", ativo: true, criado_em: new Date()
});
printjson(db.usuarios.findOne({ _id: idLarissa }));

// -------------------------------------------------------------------------------------
titulo("C2", "RN01: e-mail já cadastrado é rejeitado pelo índice único uk_usuarios_email");
try {
  db.usuarios.insertOne({
    _id: proximoId("usuarios"), nome: "Ana P. Silva", email: "ana.silva@ifrj.edu.br", vinculo: "Aluno",
    campus: "Niterói", papel: "comprador", ativo: true, criado_em: new Date()
  });
} catch (e) { mostrarErro(e); }
print("(o ID reservado não é reaproveitado — mesmo comportamento do AUTO_INCREMENT do MySQL)");

// -------------------------------------------------------------------------------------
titulo("C3", "Cadastro de produto pela vendedora Ana (equivalente à SP01 sp_cadastrar_produto)");
// O documento já nasce com a cópia dos dados do vendedor e com o array de ofertas vazio
function cadastrarProduto(perfilVendedorId, dados) {
  const vendedor = db.usuarios.findOne({ "perfil_vendedor.perfil_id": perfilVendedorId, ativo: true });
  if (!vendedor) throw new Error(`Vendedor ${perfilVendedorId} não encontrado ou inativo.`);
  const produto = {
    _id: proximoId("produtos"),
    nome: dados.nome, descricao: dados.descricao, tipo: dados.tipo, categoria: dados.categoria,
    preco_unitario: dados.preco, disponivel: true, aceita_encomenda: dados.aceita_encomenda, ativo: true,
    vendedor: { perfil_id: perfilVendedorId, usuario_id: vendedor._id, nome: vendedor.nome,
                campus: vendedor.campus, chave_pix: vendedor.perfil_vendedor.chave_pix },
    ofertas: []
  };
  db.produtos.insertOne(produto);   // o validador $jsonSchema confere tipos e o preço > 0 (RN03)
  return produto._id;
}
const idBolo = cadastrarProduto(1, {
  nome: "Bolo de Cenoura", descricao: "Com cobertura de chocolate", tipo: "Pronta entrega",
  categoria: "Doces", preco: NumberDecimal("7.50"), aceita_encomenda: true
});
printjson(db.produtos.findOne({ _id: idBolo }));

// -------------------------------------------------------------------------------------
titulo("C4", "RN03: produto com preço zero é barrado pelo validador $jsonSchema (como a SIGNAL da SP01)");
try {
  cadastrarProduto(2, { nome: "Joelho Grátis", descricao: "Teste de validação", tipo: "Pronta entrega",
                        categoria: "Salgados", preco: NumberDecimal("0.00"), aceita_encomenda: false });
} catch (e) { mostrarErro(e); }

// -------------------------------------------------------------------------------------
titulo("C5", "Programação de ofertas: inserção no array embutido com $push (equivale a INSERT em OFERTAS_DATA)");
// bulkWrite envia as 3 inserções em uma única ida ao servidor; o filtro evita oferta repetida (data + turno)
const novasOfertas = [
  { produtoId: idBolo, oferta: { data_disponivel: D23, turno: "Manhã", quantidade_prevista: 15 } },
  { produtoId: idBolo, oferta: { data_disponivel: D24, turno: "Manhã", quantidade_prevista: 10 } },
  { produtoId: 1,      oferta: { data_disponivel: D23, turno: "Manhã", quantidade_prevista: 20 } }
];
const rC5 = db.produtos.bulkWrite(novasOfertas.map(({ produtoId, oferta }) => ({
  updateOne: {
    filter: { _id: produtoId, ofertas: { $not: { $elemMatch: { data_disponivel: oferta.data_disponivel, turno: oferta.turno } } } },
    update: { $push: { ofertas: oferta } }
  }
})));
print(`Ofertas inseridas: ${rC5.modifiedCount} de ${novasOfertas.length}`);
db.produtos.find({ _id: { $in: [1, idBolo] } }, { nome: 1, ofertas: 1 }).forEach(p =>
  print(`- ${p.nome}: ` + p.ofertas.map(o => `${o.data_disponivel.toISOString().slice(0, 10)} ${o.turno} (${o.quantidade_prevista} un)`).join(" | "))
);

// -------------------------------------------------------------------------------------
titulo("C6", "Registro do pedido da Larissa (equivale a INSERT em PEDIDOS + ITENS_PEDIDO com TRG01, TRG02 e FN03)");
// Regras aplicadas ANTES do insertOne:
//   FN03  -> cada produto precisa ter oferta com quantidade > 0 na data de retirada
//   TRG01 -> preco_unitario_registrado = preço vigente no catálogo; subtotal = preço x quantidade
//   TRG02 -> valor_total = soma dos subtotais (e o validador do MongoDB confere essas contas)
function registrarPedido({ compradorId, perfilVendedorId, dataRetirada, faixaHorario, observacoes, itens }) {
  const comprador = db.usuarios.findOne({ _id: compradorId, ativo: true });
  if (!comprador) throw new Error(`Comprador ${compradorId} não encontrado ou inativo.`);
  const vendedor = db.usuarios.findOne({ "perfil_vendedor.perfil_id": perfilVendedorId, ativo: true });
  if (!vendedor) throw new Error(`Vendedor ${perfilVendedorId} não encontrado ou inativo.`);

  const itensDoPedido = itens.map(({ produtoId, quantidade }) => {
    const produto = db.produtos.findOne({
      _id: produtoId, "vendedor.perfil_id": perfilVendedorId, ativo: true, disponivel: true,
      ofertas: { $elemMatch: { data_disponivel: dataRetirada, quantidade_prevista: { $gt: 0 } } }
    });
    if (!produto) {
      throw new Error(`Produto ${produtoId} não está ofertado por este vendedor em ` +
                      `${dataRetirada.toISOString().slice(0, 10)} (regra da FN03).`);
    }
    return {
      produto_id: produto._id, nome_produto: produto.nome, categoria: produto.categoria, quantidade,
      preco_unitario_registrado: produto.preco_unitario,
      subtotal: emReais(centavos(produto.preco_unitario) * quantidade)
    };
  });

  const pedido = semVazios({
    _id: proximoId("pedidos"),
    comprador: semVazios({ usuario_id: comprador._id, nome: comprador.nome, email: comprador.email,
                           telefone: comprador.telefone, vinculo: comprador.vinculo }),
    vendedor: { perfil_id: perfilVendedorId, usuario_id: vendedor._id, nome: vendedor.nome },
    data_solicitacao: new Date(),
    data_retirada: dataRetirada,
    faixa_horario: faixaHorario,
    status: "Pendente",
    observacoes: observacoes,
    valor_total: emReais(itensDoPedido.reduce((soma, item) => soma + centavos(item.subtotal), 0)),
    itens: itensDoPedido,
    pagamentos: []
  });
  db.pedidos.insertOne(pedido);
  return pedido._id;
}

const idPedidoLarissa = registrarPedido({
  compradorId: idLarissa, perfilVendedorId: 1, dataRetirada: D23, faixaHorario: "10:00 - 10:30",
  observacoes: "Pode embalar para viagem",
  itens: [{ produtoId: idBolo, quantidade: 2 }, { produtoId: 1, quantidade: 1 }]
});
printjson(db.pedidos.findOne({ _id: idPedidoLarissa }));

// -------------------------------------------------------------------------------------
titulo("C7", "Registro de um segundo pedido (Yasmin, compradora 24) para a mesma data");
const idPedidoYasmin = registrarPedido({
  compradorId: 24, perfilVendedorId: 1, dataRetirada: D23, faixaHorario: "11:00 - 11:30",
  itens: [{ produtoId: 1, quantidade: 2 }, { produtoId: idBolo, quantidade: 1 }]
});
const p22 = db.pedidos.findOne({ _id: idPedidoYasmin });
print(`Pedido ${p22._id} | ${p22.comprador.nome} | status ${p22.status} | total R$ ${p22.valor_total} | ` +
      p22.itens.map(i => `${i.quantidade}x ${i.nome_produto} = ${i.subtotal}`).join("; "));

// -------------------------------------------------------------------------------------
titulo("C8", "FN03: pedido de produto sem oferta na data de retirada é recusado");
try {
  registrarPedido({ compradorId: 23, perfilVendedorId: 19, dataRetirada: D23, faixaHorario: "09:00 - 09:30",
                    itens: [{ produtoId: 19, quantidade: 1 }] });
} catch (e) { mostrarErro(e); }

// -------------------------------------------------------------------------------------
print("\n=== Situação após as inserções ===");
console.table([
  { colecao: "usuarios", documentos: db.usuarios.countDocuments(), contador: db.contadores.findOne({ _id: "usuarios" }).seq },
  { colecao: "produtos", documentos: db.produtos.countDocuments(), contador: db.contadores.findOne({ _id: "produtos" }).seq },
  { colecao: "pedidos",  documentos: db.pedidos.countDocuments(),  contador: db.contadores.findOne({ _id: "pedidos" }).seq }
]);
print("\nScript 04 concluído.");
