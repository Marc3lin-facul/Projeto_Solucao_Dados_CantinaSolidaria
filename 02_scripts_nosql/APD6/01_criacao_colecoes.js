// =====================================================================================
// APD6 — SOLUÇÃO NoSQL (MongoDB) | Cantina Solidária IFRJ
// Script 01 — Criação do banco, das coleções (com validação $jsonSchema) e dos índices
// -------------------------------------------------------------------------------------
// Execução (terminal):  mongosh "<string de conexão do Atlas>" --file 01_criacao_colecoes.js
// Execução (Compass):   aba "MONGOSH" -> colar o conteúdo do arquivo e pressionar Enter
// ATENÇÃO: o script RECRIA as coleções, apagando os dados existentes (permite reexecução).
// =====================================================================================

db = db.getSiblingDB("db_vendas_campus_nosql");
print("Banco de dados: " + db.getName());

// Remove as coleções da execução anterior (se existirem)
["usuarios", "produtos", "pedidos", "contadores"].forEach(nome => db.getCollection(nome).drop());

// -------------------------------------------------------------------------------------
// 1) COLEÇÃO usuarios  <- USUARIOS + PERFIS_VENDEDOR (perfil embutido, relação 1:1)
// -------------------------------------------------------------------------------------
db.createCollection("usuarios", {
  validationLevel: "strict",
  validationAction: "error",
  validator: {
    $and: [
      {
        $jsonSchema: {
          bsonType: "object",
          title: "usuarios (USUARIOS + PERFIS_VENDEDOR)",
          required: ["_id", "nome", "email", "vinculo", "campus", "papel", "ativo", "criado_em"],
          properties: {
            _id:       { bsonType: "int", minimum: 1, description: "USUARIOS.id" },
            nome:      { bsonType: "string", maxLength: 100 },
            email:     { bsonType: "string", maxLength: 120, pattern: "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$" },
            vinculo:   { enum: ["Aluno", "Servidor", "Professor"] },
            campus:    { bsonType: "string", maxLength: 60 },
            telefone:  { bsonType: "string", maxLength: 20 },
            papel:     { enum: ["comprador", "vendedor", "admin"], description: "RN01: papel definido" },
            ativo:     { bsonType: "bool" },
            criado_em: { bsonType: "date" },
            perfil_vendedor: {                          // PERFIS_VENDEDOR embutido (RN02)
              bsonType: "object",
              required: ["perfil_id", "chave_pix"],
              properties: {
                perfil_id:        { bsonType: "int", minimum: 1, description: "PERFIS_VENDEDOR.id" },
                apresentacao:     { bsonType: "string" },
                turnos_habituais: { bsonType: "string", maxLength: 100 },
                chave_pix:        { bsonType: "string", maxLength: 100 }
              }
            }
          }
        }
      },
      // RN02: todo usuário com papel 'vendedor' precisa ter o perfil de vendedor (com chave PIX)
      { $or: [{ papel: { $ne: "vendedor" } }, { perfil_vendedor: { $exists: true } }] }
    ]
  }
});

// -------------------------------------------------------------------------------------
// 2) COLEÇÃO produtos  <- PRODUTOS + OFERTAS_DATA (ofertas embutidas, relação 1:N)
//                         + dados do vendedor (referência estendida a PERFIS_VENDEDOR/USUARIOS)
// -------------------------------------------------------------------------------------
db.createCollection("produtos", {
  validationLevel: "strict",
  validationAction: "error",
  validator: {
    $and: [
      {
        $jsonSchema: {
          bsonType: "object",
          title: "produtos (PRODUTOS + OFERTAS_DATA)",
          required: ["_id", "nome", "tipo", "categoria", "preco_unitario",
                     "disponivel", "aceita_encomenda", "ativo", "vendedor", "ofertas"],
          properties: {
            _id:            { bsonType: "int", minimum: 1, description: "PRODUTOS.id" },
            nome:           { bsonType: "string", maxLength: 100 },
            descricao:      { bsonType: "string" },
            tipo:           { enum: ["Pronta entrega", "Encomenda"] },
            categoria:      { bsonType: "string", maxLength: 50 },
            // RN03 / SP01: preço unitário obrigatoriamente maior que zero (valor monetário em Decimal128)
            preco_unitario: { bsonType: "decimal", minimum: 0, exclusiveMinimum: true },
            url_foto:       { bsonType: "string", maxLength: 255 },
            disponivel:     { bsonType: "bool" },
            aceita_encomenda: { bsonType: "bool" },
            ativo:          { bsonType: "bool" },
            vendedor: {                                 // referência estendida (cópia dos dados mais usados)
              bsonType: "object",
              required: ["perfil_id", "usuario_id", "nome", "chave_pix"],
              properties: {
                perfil_id:  { bsonType: "int", description: "PERFIS_VENDEDOR.id" },
                usuario_id: { bsonType: "int", description: "usuarios._id" },
                nome:       { bsonType: "string" },
                campus:     { bsonType: "string" },
                chave_pix:  { bsonType: "string" }
              }
            },
            ofertas: {                                  // OFERTAS_DATA embutidas (RN04)
              bsonType: "array",
              items: {
                bsonType: "object",
                required: ["data_disponivel", "turno", "quantidade_prevista"],
                properties: {
                  data_disponivel:     { bsonType: "date" },
                  turno:               { enum: ["Manhã", "Tarde", "Noite"] },
                  quantidade_prevista: { bsonType: "int", minimum: 0 }
                }
              }
            }
          }
        }
      },
      // Não pode haver duas ofertas do mesmo produto para a mesma data e turno
      { $expr: { $eq: [
          { $size: { $ifNull: ["$ofertas", []] } },
          { $size: { $setUnion: [{ $map: { input: { $ifNull: ["$ofertas", []] },
                                           in: { d: "$$this.data_disponivel", t: "$$this.turno" } } }, []] } }
      ] } }
    ]
  }
});

// -------------------------------------------------------------------------------------
// 3) COLEÇÃO pedidos  <- PEDIDOS + ITENS_PEDIDO (1:N) + PAGAMENTOS (1:N) + VENDAS (1:1)
//                        + comprador e vendedor (referências estendidas)
// -------------------------------------------------------------------------------------
db.createCollection("pedidos", {
  validationLevel: "strict",
  validationAction: "error",
  validator: {
    $and: [
      {
        $jsonSchema: {
          bsonType: "object",
          title: "pedidos (PEDIDOS + ITENS_PEDIDO + PAGAMENTOS + VENDAS)",
          required: ["_id", "comprador", "vendedor", "data_solicitacao", "data_retirada",
                     "status", "valor_total", "itens", "pagamentos"],
          properties: {
            _id: { bsonType: "int", minimum: 1, description: "PEDIDOS.id" },
            comprador: {
              bsonType: "object",
              required: ["usuario_id", "nome", "email"],
              properties: {
                usuario_id: { bsonType: "int", description: "usuarios._id" },
                nome:       { bsonType: "string" },
                email:      { bsonType: "string" },
                telefone:   { bsonType: "string" },
                vinculo:    { bsonType: "string" }
              }
            },
            vendedor: {
              bsonType: "object",
              required: ["perfil_id", "usuario_id", "nome"],
              properties: {
                perfil_id:  { bsonType: "int", description: "PERFIS_VENDEDOR.id" },
                usuario_id: { bsonType: "int", description: "usuarios._id" },
                nome:       { bsonType: "string" }
              }
            },
            data_solicitacao:    { bsonType: "date" },
            data_retirada:       { bsonType: "date" },
            faixa_horario:       { bsonType: "string", maxLength: 50 },
            status:              { enum: ["Pendente", "Confirmado", "Entregue", "Cancelado"] },
            observacoes:         { bsonType: "string" },
            motivo_cancelamento: { bsonType: "string", maxLength: 255 },
            data_entrega:        { bsonType: "date" },
            valor_total:         { bsonType: "decimal", minimum: 0 },
            itens: {                                    // ITENS_PEDIDO embutidos (RN05)
              bsonType: "array",
              minItems: 1,
              items: {
                bsonType: "object",
                required: ["produto_id", "nome_produto", "categoria", "quantidade",
                           "preco_unitario_registrado", "subtotal"],
                properties: {
                  produto_id:   { bsonType: "int", description: "produtos._id" },
                  nome_produto: { bsonType: "string" },
                  categoria:    { bsonType: "string" },
                  quantidade:   { bsonType: "int", minimum: 1 },
                  preco_unitario_registrado: { bsonType: "decimal", minimum: 0, exclusiveMinimum: true },
                  subtotal:     { bsonType: "decimal", minimum: 0 }
                }
              }
            },
            pagamentos: {                               // PAGAMENTOS embutidos
              bsonType: "array",
              items: {
                bsonType: "object",
                required: ["valor_pago", "data_pagamento", "meio_pagamento", "status_pagamento"],
                properties: {
                  valor_pago:       { bsonType: "decimal", minimum: 0 },
                  data_pagamento:   { bsonType: "date" },
                  meio_pagamento:   { enum: ["PIX", "Dinheiro"] },
                  status_pagamento: { enum: ["Aprovado", "Pendente", "Parcial", "Estornado"] },
                  url_comprovante:  { bsonType: "string", maxLength: 255 }
                }
              }
            },
            venda: {                                    // VENDAS embutida (1:1 -> RN07: uma única venda por pedido)
              bsonType: "object",
              required: ["data_consolidacao", "valor_final_recebido", "saldo_restante", "status_venda"],
              properties: {
                data_consolidacao:    { bsonType: "date" },
                valor_final_recebido: { bsonType: "decimal", minimum: 0 },
                saldo_restante:       { bsonType: "decimal", minimum: 0 },
                status_venda:         { enum: ["Concluída", "Parcial", "Cancelada", "Aguardando"] }
              }
            },
            avaliacao: {                                // campo NOVO (não existe no MySQL): avaliação do comprador
              bsonType: "object",
              required: ["nota", "data_avaliacao"],
              properties: {
                nota:           { bsonType: "int", minimum: 1, maximum: 5 },
                comentario:     { bsonType: "string", maxLength: 500 },
                data_avaliacao: { bsonType: "date" }
              }
            }
          }
        }
      },
      // RN06 / SP02: pedido cancelado precisa ter motivo registrado
      { $or: [{ status: { $ne: "Cancelado" } }, { motivo_cancelamento: { $exists: true } }] },
      // Pedido entregue precisa ter a data de entrega
      { $or: [{ status: { $ne: "Entregue" } }, { data_entrega: { $exists: true } }] },
      // RN05 (equivalente aos triggers TRG01/TRG02 do MySQL):
      //   subtotal = quantidade x preço registrado   e   valor_total = soma dos subtotais
      { $expr: { $and: [
          { $allElementsTrue: [{ $map: {
              input: { $ifNull: ["$itens", []] }, as: "i",
              in: { $eq: ["$$i.subtotal", { $multiply: ["$$i.quantidade", "$$i.preco_unitario_registrado"] }] }
          } }] },
          { $eq: ["$valor_total", { $sum: "$itens.subtotal" }] }
      ] } }
    ]
  }
});

// -------------------------------------------------------------------------------------
// 4) COLEÇÃO contadores — gera IDs sequenciais (equivalente ao AUTO_INCREMENT do MySQL)
// -------------------------------------------------------------------------------------
db.createCollection("contadores");

// -------------------------------------------------------------------------------------
// 5) ÍNDICES — garantem unicidade (UNIQUE) e aceleram as consultas dos requisitos
// -------------------------------------------------------------------------------------
// usuarios
db.usuarios.createIndex({ email: 1 }, { unique: true, name: "uk_usuarios_email" });              // RN01
db.usuarios.createIndex({ "perfil_vendedor.perfil_id": 1 }, {                                    // RN02
  unique: true, name: "uk_usuarios_perfil_vendedor",
  partialFilterExpression: { "perfil_vendedor.perfil_id": { $exists: true } }
});
db.usuarios.createIndex({ papel: 1, ativo: 1 }, { name: "idx_usuarios_papel_ativo" });

// produtos
db.produtos.createIndex({ categoria: 1, ativo: 1, preco_unitario: 1 }, { name: "idx_produtos_catalogo" });
db.produtos.createIndex({ "vendedor.perfil_id": 1 }, { name: "idx_produtos_vendedor" });
db.produtos.createIndex({ "ofertas.data_disponivel": 1, "ofertas.turno": 1 }, { name: "idx_produtos_ofertas" });
db.produtos.createIndex({ nome: "text", descricao: "text" }, {
  name: "idx_produtos_busca_texto", default_language: "portuguese", weights: { nome: 3, descricao: 1 }
});

// pedidos
db.pedidos.createIndex({ "comprador.usuario_id": 1, data_retirada: -1 }, { name: "idx_pedidos_comprador" });
db.pedidos.createIndex({ "vendedor.perfil_id": 1, status: 1 }, { name: "idx_pedidos_vendedor_status" });
db.pedidos.createIndex({ data_retirada: 1 }, { name: "idx_pedidos_data_retirada" });
db.pedidos.createIndex({ "itens.produto_id": 1 }, { name: "idx_pedidos_itens_produto" });

// -------------------------------------------------------------------------------------
// 6) CONFERÊNCIA — coleções criadas, validação ativa e índices
// -------------------------------------------------------------------------------------
print("\n=== Coleções criadas ===");
// (o filtro é feito em JavaScript: o Atlas M0 não aceita filtro com $in no listCollections)
db.getCollectionInfos()
  .filter(info => ["usuarios", "produtos", "pedidos", "contadores"].includes(info.name))
  .sort((a, b) => a.name.localeCompare(b.name))
  .forEach(info => print(
    "- " + info.name.padEnd(11) +
    " | validação: " + (info.options.validator ? info.options.validationAction + " (" + info.options.validationLevel + ")" : "sem validador")
  ));

print("\n=== Índices por coleção ===");
["usuarios", "produtos", "pedidos"].forEach(nome =>
  print("- " + nome.padEnd(9) + ": " + db.getCollection(nome).getIndexes().map(i => i.name).join(", "))
);
print("\nScript 01 concluído.");
