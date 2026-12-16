// =====================================================================================
// APD6 — SOLUÇÃO NoSQL (MongoDB) | Cantina Solidária IFRJ
// Script 02 — Carga dos dados: registros do db_vendas_campus (inserts.sql da APD1)
//             mapeados para documentos das coleções usuarios, produtos e pedidos
// -------------------------------------------------------------------------------------
// Pré-requisito: 01_criacao_colecoes.js (validadores e índices)
// Execução:      mongosh "<string de conexão do Atlas>" --file 02_carga_dados.js
//
// Mapeamento relacional -> documentos
//   USUARIOS (25) + PERFIS_VENDEDOR (20)                         -> usuarios (25 documentos)
//   PRODUTOS (20) + OFERTAS_DATA (20)                            -> produtos (20 documentos)
//   PEDIDOS (20) + ITENS_PEDIDO (20) + PAGAMENTOS (20) + VENDAS (20) -> pedidos (20 documentos)
//
// Convenções
//   - _id = chave primária da tabela de origem (rastreabilidade com o MySQL)
//   - DECIMAL(10,2) -> Decimal128 (NumberDecimal) | TINYINT(1) -> boolean
//   - DATE/DATETIME -> Date no horário de Brasília (-03:00); o MongoDB armazena em UTC
//   - colunas NULL não viram campos | colunas com DEFAULT CURRENT_TIMESTAMP recebem AGORA
//   - REGRAS_AVISOS permanece apenas no MySQL (fora do módulo escolhido)
// =====================================================================================

db = db.getSiblingDB("db_vendas_campus_nosql");
if (!db.getCollectionNames().includes("pedidos")) {
  throw new Error("Coleções não encontradas: execute antes o script 01_criacao_colecoes.js");
}

const AGORA = new Date();   // equivale ao DEFAULT CURRENT_TIMESTAMP do MySQL

// Limpa os dados da execução anterior (validadores e índices do script 01 são mantidos)
["usuarios", "produtos", "pedidos", "contadores"].forEach(nome => db.getCollection(nome).deleteMany({}));

// -------------------------------------------------------------------------------------
// 1) usuarios  <- USUARIOS + PERFIS_VENDEDOR (perfil_vendedor embutido nos 20 vendedores)
// -------------------------------------------------------------------------------------
db.usuarios.insertMany([
  {
    _id: 1, nome: "Ana Paula Silva", email: "ana.silva@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99111-0001", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 1, apresentacao: "Doces gourmet e brownies artesanais", turnos_habituais: "Manhã e Tarde",
      chave_pix: "ana.silva@ifrj.edu.br"
    }
  },
  {
    _id: 2, nome: "Bruno Costa", email: "bruno.costa@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99111-0002", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 2, apresentacao: "Salgados assados na hora", turnos_habituais: "Tarde e Noite",
      chave_pix: "21991110002"
    }
  },
  {
    _id: 3, nome: "Carla Mendes", email: "carla.mendes@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99111-0003", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 3, apresentacao: "Bolos de pote variados", turnos_habituais: "Manhã",
      chave_pix: "carla.mendes@ifrj.edu.br"
    }
  },
  {
    _id: 4, nome: "Diego Oliveira", email: "diego.oliveira@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99111-0004", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 4, apresentacao: "Sanduíches naturais e sucos", turnos_habituais: "Manhã e Tarde",
      chave_pix: "21991110004"
    }
  },
  {
    _id: 5, nome: "Eduarda Santos", email: "eduarda.santos@ifrj.edu.br", vinculo: "Aluno", campus: "São Gonçalo",
    telefone: "(21) 99111-0005", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 5, apresentacao: "Trufas e bombons recheados", turnos_habituais: "Tarde",
      chave_pix: "eduarda.santos@ifrj.edu.br"
    }
  },
  {
    _id: 6, nome: "Felipe Rocha", email: "felipe.rocha@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99111-0006", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 6, apresentacao: "Empadões e tortas salgadas", turnos_habituais: "Noite", chave_pix: "21991110006"
    }
  },
  {
    _id: 7, nome: "Gabriela Lima", email: "gabriela.lima@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99111-0007", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 7, apresentacao: "Cookies americanos recém-saídos do forno", turnos_habituais: "Tarde",
      chave_pix: "gabriela.lima@ifrj.edu.br"
    }
  },
  {
    _id: 8, nome: "Henrique Alves", email: "henrique.alves@ifrj.edu.br", vinculo: "Aluno", campus: "Maracanã",
    telefone: "(21) 99111-0008", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 8, apresentacao: "Café gelado e capuccino artesanal", turnos_habituais: "Manhã e Noite",
      chave_pix: "21991110008"
    }
  },
  {
    _id: 9, nome: "Isabela Souza", email: "isabela.souza@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99111-0009", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 9, apresentacao: "Brigadeiros tradicionais e gourmet", turnos_habituais: "Manhã e Tarde",
      chave_pix: "isabela.souza@ifrj.edu.br"
    }
  },
  {
    _id: 10, nome: "João Pedro Gomes", email: "joao.gomes@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99111-0010", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 10, apresentacao: "Pão de queijo mineiro quentinho", turnos_habituais: "Manhã",
      chave_pix: "21991110010"
    }
  },
  {
    _id: 11, nome: "Karina Martins", email: "karina.martins@ifrj.edu.br", vinculo: "Aluno", campus: "São Gonçalo",
    telefone: "(21) 99111-0011", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 11, apresentacao: "Açaí no copo com acompanhamentos", turnos_habituais: "Tarde",
      chave_pix: "karina.martins@ifrj.edu.br"
    }
  },
  {
    _id: 12, nome: "Lucas Ferreira", email: "lucas.ferreira@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99111-0012", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 12, apresentacao: "Marmitas fit sob encomenda", turnos_habituais: "Tarde", chave_pix: "21991110012"
    }
  },
  {
    _id: 13, nome: "Mariana Ribeiro", email: "mariana.ribeiro@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99111-0013", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 13, apresentacao: "Palha italiana de leite ninho", turnos_habituais: "Manhã e Tarde",
      chave_pix: "mariana.ribeiro@ifrj.edu.br"
    }
  },
  {
    _id: 14, nome: "Nicolas Barbosa", email: "nicolas.barbosa@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99111-0014", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 14, apresentacao: "Pastéis de forno diversos sabores", turnos_habituais: "Noite",
      chave_pix: "21991110014"
    }
  },
  {
    _id: 15, nome: "Olivia Castro", email: "olivia.castro@ifrj.edu.br", vinculo: "Aluno", campus: "Maracanã",
    telefone: "(21) 99111-0015", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 15, apresentacao: "Geladinhos gourmet cremosos", turnos_habituais: "Tarde",
      chave_pix: "olivia.castro@ifrj.edu.br"
    }
  },
  {
    _id: 16, nome: "Paulo Henrique", email: "paulo.henrique@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99111-0016", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 16, apresentacao: "Croissants recheados", turnos_habituais: "Manhã e Noite",
      chave_pix: "21991110016"
    }
  },
  {
    _id: 17, nome: "Quesia Dias", email: "quesia.dias@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99111-0017", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 17, apresentacao: "Donuts decorados", turnos_habituais: "Tarde",
      chave_pix: "quesia.dias@ifrj.edu.br"
    }
  },
  {
    _id: 18, nome: "Rafael Teixeira", email: "rafael.teixeira@ifrj.edu.br", vinculo: "Aluno", campus: "São Gonçalo",
    telefone: "(21) 99111-0018", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 18, apresentacao: "Esfihas abertas e fechadas", turnos_habituais: "Noite", chave_pix: "21991110018"
    }
  },
  {
    _id: 19, nome: "Sofia Moreira", email: "sofia.moreira@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99111-0019", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 19, apresentacao: "Tortinhas de limão e maracujá", turnos_habituais: "Manhã e Tarde",
      chave_pix: "sofia.moreira@ifrj.edu.br"
    }
  },
  {
    _id: 20, nome: "Thiago Nunes", email: "thiago.nunes@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99111-0020", papel: "vendedor", ativo: true, criado_em: AGORA,
    perfil_vendedor: {
      perfil_id: 20, apresentacao: "Pipoca gourmet caramelizada", turnos_habituais: "Tarde e Noite",
      chave_pix: "21991110020"
    }
  },
  {
    _id: 21, nome: "Prof. Hélvio Jr", email: "helvio.jr@ifrj.edu.br", vinculo: "Professor", campus: "Niterói",
    telefone: "(21) 99222-0021", papel: "admin", ativo: true, criado_em: AGORA
  },
  {
    _id: 22, nome: "Valéria Campos", email: "valeria.campos@ifrj.edu.br", vinculo: "Servidor", campus: "Niterói",
    telefone: "(21) 99222-0022", papel: "admin", ativo: true, criado_em: AGORA
  },
  {
    _id: 23, nome: "Wagner Pires", email: "wagner.pires@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99222-0023", papel: "comprador", ativo: true, criado_em: AGORA
  },
  {
    _id: 24, nome: "Yasmin Duarte", email: "yasmin.duarte@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99222-0024", papel: "comprador", ativo: true, criado_em: AGORA
  },
  {
    _id: 25, nome: "Zeca Pagodinho", email: "zeca.aluno@ifrj.edu.br", vinculo: "Aluno", campus: "Niterói",
    telefone: "(21) 99222-0025", papel: "comprador", ativo: false, criado_em: AGORA
  }
]);

// -------------------------------------------------------------------------------------
// 2) produtos  <- PRODUTOS + OFERTAS_DATA (ofertas[] embutidas)
//                 + vendedor: cópia dos dados de PERFIS_VENDEDOR/USUARIOS (referência estendida)
// -------------------------------------------------------------------------------------
db.produtos.insertMany([
  {
    _id: 1, nome: "Brownie de Chocolate Belga", descricao: "Brownie molhadinho com nozes", tipo: "Pronta entrega",
    categoria: "Doces", preco_unitario: NumberDecimal("8.00"), url_foto: "img/brownie.jpg", disponivel: true,
    aceita_encomenda: true, ativo: true,
    vendedor: {
      perfil_id: 1, usuario_id: 1, nome: "Ana Paula Silva", campus: "Niterói", chave_pix: "ana.silva@ifrj.edu.br"
    },
    ofertas: [
      { data_disponivel: ISODate("2026-11-17T00:00:00-03:00"), turno: "Manhã", quantidade_prevista: 20 },
      { data_disponivel: ISODate("2026-11-21T00:00:00-03:00"), turno: "Tarde", quantidade_prevista: 20 }
    ]
  },
  {
    _id: 2, nome: "Joelho de Queijo e Presunto", descricao: "Salgado assado grande", tipo: "Pronta entrega",
    categoria: "Salgados", preco_unitario: NumberDecimal("7.50"), url_foto: "img/joelho.jpg", disponivel: true,
    aceita_encomenda: false, ativo: true,
    vendedor: { perfil_id: 2, usuario_id: 2, nome: "Bruno Costa", campus: "Niterói", chave_pix: "21991110002" },
    ofertas: [{ data_disponivel: ISODate("2026-11-17T00:00:00-03:00"), turno: "Tarde", quantidade_prevista: 30 }]
  },
  {
    _id: 3, nome: "Bolo de Pote Ninho com Nutella", descricao: "250ml de puro recheio", tipo: "Pronta entrega",
    categoria: "Doces", preco_unitario: NumberDecimal("12.00"), url_foto: "img/bolopote.jpg", disponivel: true,
    aceita_encomenda: true, ativo: true,
    vendedor: {
      perfil_id: 3, usuario_id: 3, nome: "Carla Mendes", campus: "Niterói", chave_pix: "carla.mendes@ifrj.edu.br"
    },
    ofertas: [{ data_disponivel: ISODate("2026-11-17T00:00:00-03:00"), turno: "Manhã", quantidade_prevista: 15 }]
  },
  {
    _id: 4, nome: "Sanduíche Natural de Frango", descricao: "Pão integral, frango desfiado e cenoura",
    tipo: "Encomenda", categoria: "Lanches", preco_unitario: NumberDecimal("10.00"), url_foto: "img/sanduiche.jpg",
    disponivel: true, aceita_encomenda: true, ativo: true,
    vendedor: { perfil_id: 4, usuario_id: 4, nome: "Diego Oliveira", campus: "Niterói", chave_pix: "21991110004" },
    ofertas: [{ data_disponivel: ISODate("2026-11-17T00:00:00-03:00"), turno: "Tarde", quantidade_prevista: 12 }]
  },
  {
    _id: 5, nome: "Trufa de Maracujá", descricao: "Chocolate meio amargo recheado", tipo: "Pronta entrega",
    categoria: "Doces", preco_unitario: NumberDecimal("4.50"), url_foto: "img/trufa.jpg", disponivel: true,
    aceita_encomenda: true, ativo: true,
    vendedor: {
      perfil_id: 5, usuario_id: 5, nome: "Eduarda Santos", campus: "São Gonçalo",
      chave_pix: "eduarda.santos@ifrj.edu.br"
    },
    ofertas: [{ data_disponivel: ISODate("2026-11-18T00:00:00-03:00"), turno: "Tarde", quantidade_prevista: 40 }]
  },
  {
    _id: 6, nome: "Empadão de Frango com Catupiry", descricao: "Fatia generosa 200g", tipo: "Pronta entrega",
    categoria: "Salgados", preco_unitario: NumberDecimal("11.00"), url_foto: "img/empadao.jpg", disponivel: true,
    aceita_encomenda: true, ativo: true,
    vendedor: { perfil_id: 6, usuario_id: 6, nome: "Felipe Rocha", campus: "Niterói", chave_pix: "21991110006" },
    ofertas: [{ data_disponivel: ISODate("2026-11-18T00:00:00-03:00"), turno: "Noite", quantidade_prevista: 18 }]
  },
  {
    _id: 7, nome: "Cookie Tradicional Gotas", descricao: "Cookie crocante por fora e macio por dentro",
    tipo: "Pronta entrega", categoria: "Doces", preco_unitario: NumberDecimal("6.50"), url_foto: "img/cookie.jpg",
    disponivel: true, aceita_encomenda: false, ativo: true,
    vendedor: {
      perfil_id: 7, usuario_id: 7, nome: "Gabriela Lima", campus: "Niterói", chave_pix: "gabriela.lima@ifrj.edu.br"
    },
    ofertas: [{ data_disponivel: ISODate("2026-11-18T00:00:00-03:00"), turno: "Tarde", quantidade_prevista: 25 }]
  },
  {
    _id: 8, nome: "Iced Coffee Caramelo", descricao: "Copo 300ml gelado", tipo: "Pronta entrega",
    categoria: "Bebidas", preco_unitario: NumberDecimal("9.00"), url_foto: "img/coffee.jpg", disponivel: true,
    aceita_encomenda: false, ativo: true,
    vendedor: { perfil_id: 8, usuario_id: 8, nome: "Henrique Alves", campus: "Maracanã", chave_pix: "21991110008" },
    ofertas: [{ data_disponivel: ISODate("2026-11-18T00:00:00-03:00"), turno: "Manhã", quantidade_prevista: 20 }]
  },
  {
    _id: 9, nome: "Caixa 4 Brigadeiros Gourmet", descricao: "Sabores variados", tipo: "Encomenda", categoria: "Doces",
    preco_unitario: NumberDecimal("14.00"), url_foto: "img/brigadeiro.jpg", disponivel: true, aceita_encomenda: true,
    ativo: true,
    vendedor: {
      perfil_id: 9, usuario_id: 9, nome: "Isabela Souza", campus: "Niterói", chave_pix: "isabela.souza@ifrj.edu.br"
    },
    ofertas: [{ data_disponivel: ISODate("2026-11-19T00:00:00-03:00"), turno: "Manhã", quantidade_prevista: 10 }]
  },
  {
    _id: 10, nome: "Porção Pão de Queijo (6 un)", descricao: "Quentinho na hora", tipo: "Pronta entrega",
    categoria: "Salgados", preco_unitario: NumberDecimal("6.00"), url_foto: "img/paodequeijo.jpg", disponivel: true,
    aceita_encomenda: false, ativo: true,
    vendedor: {
      perfil_id: 10, usuario_id: 10, nome: "João Pedro Gomes", campus: "Niterói", chave_pix: "21991110010"
    },
    ofertas: [{ data_disponivel: ISODate("2026-11-19T00:00:00-03:00"), turno: "Manhã", quantidade_prevista: 35 }]
  },
  {
    _id: 11, nome: "Copo Açaí 300ml", descricao: "Com banana e granola", tipo: "Pronta entrega",
    categoria: "Sobremesas", preco_unitario: NumberDecimal("13.00"), url_foto: "img/acai.jpg", disponivel: true,
    aceita_encomenda: false, ativo: true,
    vendedor: {
      perfil_id: 11, usuario_id: 11, nome: "Karina Martins", campus: "São Gonçalo",
      chave_pix: "karina.martins@ifrj.edu.br"
    },
    ofertas: [{ data_disponivel: ISODate("2026-11-19T00:00:00-03:00"), turno: "Tarde", quantidade_prevista: 20 }]
  },
  {
    _id: 12, nome: "Marmita Fit Frango Grelhado", descricao: "Arroz integral, feijão e legumes", tipo: "Encomenda",
    categoria: "Refeições", preco_unitario: NumberDecimal("18.00"), url_foto: "img/marmita.jpg", disponivel: true,
    aceita_encomenda: true, ativo: true,
    vendedor: { perfil_id: 12, usuario_id: 12, nome: "Lucas Ferreira", campus: "Niterói", chave_pix: "21991110012" },
    ofertas: [{ data_disponivel: ISODate("2026-11-19T00:00:00-03:00"), turno: "Tarde", quantidade_prevista: 15 }]
  },
  {
    _id: 13, nome: "Palha Italiana Tradicional", descricao: "Embalagem individual 80g", tipo: "Pronta entrega",
    categoria: "Doces", preco_unitario: NumberDecimal("5.50"), url_foto: "img/palha.jpg", disponivel: true,
    aceita_encomenda: true, ativo: true,
    vendedor: {
      perfil_id: 13, usuario_id: 13, nome: "Mariana Ribeiro", campus: "Niterói",
      chave_pix: "mariana.ribeiro@ifrj.edu.br"
    },
    ofertas: [{ data_disponivel: ISODate("2026-11-20T00:00:00-03:00"), turno: "Manhã", quantidade_prevista: 30 }]
  },
  {
    _id: 14, nome: "Pastel de Forno Carne Seca", descricao: "Massa podre leve", tipo: "Pronta entrega",
    categoria: "Salgados", preco_unitario: NumberDecimal("7.00"), url_foto: "img/pastel.jpg", disponivel: true,
    aceita_encomenda: false, ativo: true,
    vendedor: { perfil_id: 14, usuario_id: 14, nome: "Nicolas Barbosa", campus: "Niterói", chave_pix: "21991110014" },
    ofertas: [{ data_disponivel: ISODate("2026-11-20T00:00:00-03:00"), turno: "Noite", quantidade_prevista: 25 }]
  },
  {
    _id: 15, nome: "Sacolé Gourmet Oreo", descricao: "Cremoso 150ml", tipo: "Pronta entrega", categoria: "Sobremesas",
    preco_unitario: NumberDecimal("5.00"), url_foto: "img/sacole.jpg", disponivel: true, aceita_encomenda: false,
    ativo: true,
    vendedor: {
      perfil_id: 15, usuario_id: 15, nome: "Olivia Castro", campus: "Maracanã",
      chave_pix: "olivia.castro@ifrj.edu.br"
    },
    ofertas: [{ data_disponivel: ISODate("2026-11-20T00:00:00-03:00"), turno: "Tarde", quantidade_prevista: 40 }]
  },
  {
    _id: 16, nome: "Croissant Chocolate", descricao: "Massa folhada artesanal", tipo: "Pronta entrega",
    categoria: "Lanches", preco_unitario: NumberDecimal("9.50"), url_foto: "img/croissant.jpg", disponivel: true,
    aceita_encomenda: true, ativo: true,
    vendedor: { perfil_id: 16, usuario_id: 16, nome: "Paulo Henrique", campus: "Niterói", chave_pix: "21991110016" },
    ofertas: [{ data_disponivel: ISODate("2026-11-20T00:00:00-03:00"), turno: "Manhã", quantidade_prevista: 15 }]
  },
  {
    _id: 17, nome: "Donut Homer Simpson", descricao: "Cobertura rosa com confeitos", tipo: "Encomenda",
    categoria: "Doces", preco_unitario: NumberDecimal("8.50"), url_foto: "img/donut.jpg", disponivel: true,
    aceita_encomenda: true, ativo: true,
    vendedor: {
      perfil_id: 17, usuario_id: 17, nome: "Quesia Dias", campus: "Niterói", chave_pix: "quesia.dias@ifrj.edu.br"
    },
    ofertas: [{ data_disponivel: ISODate("2026-11-21T00:00:00-03:00"), turno: "Tarde", quantidade_prevista: 12 }]
  },
  {
    _id: 18, nome: "Combo 3 Esfihas Carne", descricao: "Temperadas com limão", tipo: "Pronta entrega",
    categoria: "Salgados", preco_unitario: NumberDecimal("12.00"), url_foto: "img/esfiha.jpg", disponivel: true,
    aceita_encomenda: true, ativo: true,
    vendedor: {
      perfil_id: 18, usuario_id: 18, nome: "Rafael Teixeira", campus: "São Gonçalo", chave_pix: "21991110018"
    },
    ofertas: [{ data_disponivel: ISODate("2026-11-21T00:00:00-03:00"), turno: "Noite", quantidade_prevista: 20 }]
  },
  {
    _id: 19, nome: "Tortinha de Limão", descricao: "Base de biscoito e merengue", tipo: "Pronta entrega",
    categoria: "Doces", preco_unitario: NumberDecimal("9.00"), url_foto: "img/tortinha.jpg", disponivel: true,
    aceita_encomenda: false, ativo: true,
    vendedor: {
      perfil_id: 19, usuario_id: 19, nome: "Sofia Moreira", campus: "Niterói", chave_pix: "sofia.moreira@ifrj.edu.br"
    },
    ofertas: [{ data_disponivel: ISODate("2026-11-21T00:00:00-03:00"), turno: "Manhã", quantidade_prevista: 16 }]
  },
  {
    _id: 20, nome: "Pipoca Gourmet Leite Ninho", descricao: "Pacote 100g", tipo: "Pronta entrega", categoria: "Doces",
    preco_unitario: NumberDecimal("7.00"), url_foto: "img/pipoca.jpg", disponivel: false, aceita_encomenda: false,
    ativo: false,
    vendedor: { perfil_id: 20, usuario_id: 20, nome: "Thiago Nunes", campus: "Niterói", chave_pix: "21991110020" },
    ofertas: []
  }
]);

// -------------------------------------------------------------------------------------
// 3) pedidos  <- PEDIDOS + ITENS_PEDIDO (itens[]) + PAGAMENTOS (pagamentos[]) + VENDAS (venda)
//                + comprador e vendedor (referências estendidas); itens guardam nome e categoria
//                do produto no momento da compra (como o preco_unitario_registrado)
// -------------------------------------------------------------------------------------
db.pedidos.insertMany([
  {
    _id: 1,
    comprador: {
      usuario_id: 23, nome: "Wagner Pires", email: "wagner.pires@ifrj.edu.br", telefone: "(21) 99222-0023",
      vinculo: "Aluno"
    },
    vendedor: { perfil_id: 1, usuario_id: 1, nome: "Ana Paula Silva" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-17T00:00:00-03:00"), faixa_horario: "09:30 - 10:00", status: "Entregue",
    observacoes: "Sem nozes se possível", data_entrega: ISODate("2026-11-17T09:45:00-03:00"),
    valor_total: NumberDecimal("16.00"),
    itens: [
      {
        produto_id: 1, nome_produto: "Brownie de Chocolate Belga", categoria: "Doces", quantidade: 2,
        preco_unitario_registrado: NumberDecimal("8.00"), subtotal: NumberDecimal("16.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("16.00"), data_pagamento: AGORA, meio_pagamento: "PIX",
        status_pagamento: "Aprovado", url_comprovante: "comp/pix1.pdf"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("16.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 2,
    comprador: {
      usuario_id: 24, nome: "Yasmin Duarte", email: "yasmin.duarte@ifrj.edu.br", telefone: "(21) 99222-0024",
      vinculo: "Aluno"
    },
    vendedor: { perfil_id: 2, usuario_id: 2, nome: "Bruno Costa" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-17T00:00:00-03:00"), faixa_horario: "15:00 - 15:30", status: "Entregue",
    observacoes: "Mandar guardanapo", data_entrega: ISODate("2026-11-17T15:10:00-03:00"),
    valor_total: NumberDecimal("15.00"),
    itens: [
      {
        produto_id: 2, nome_produto: "Joelho de Queijo e Presunto", categoria: "Salgados", quantidade: 2,
        preco_unitario_registrado: NumberDecimal("7.50"), subtotal: NumberDecimal("15.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("15.00"), data_pagamento: AGORA, meio_pagamento: "Dinheiro",
        status_pagamento: "Aprovado"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("15.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 3,
    comprador: {
      usuario_id: 21, nome: "Prof. Hélvio Jr", email: "helvio.jr@ifrj.edu.br", telefone: "(21) 99222-0021",
      vinculo: "Professor"
    },
    vendedor: { perfil_id: 3, usuario_id: 3, nome: "Carla Mendes" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-17T00:00:00-03:00"), faixa_horario: "10:00 - 10:30", status: "Entregue",
    data_entrega: ISODate("2026-11-17T10:05:00-03:00"), valor_total: NumberDecimal("24.00"),
    itens: [
      {
        produto_id: 3, nome_produto: "Bolo de Pote Ninho com Nutella", categoria: "Doces", quantidade: 2,
        preco_unitario_registrado: NumberDecimal("12.00"), subtotal: NumberDecimal("24.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("24.00"), data_pagamento: AGORA, meio_pagamento: "PIX",
        status_pagamento: "Aprovado", url_comprovante: "comp/pix3.pdf"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("24.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 4,
    comprador: {
      usuario_id: 22, nome: "Valéria Campos", email: "valeria.campos@ifrj.edu.br", telefone: "(21) 99222-0022",
      vinculo: "Servidor"
    },
    vendedor: { perfil_id: 4, usuario_id: 4, nome: "Diego Oliveira" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-17T00:00:00-03:00"), faixa_horario: "12:00 - 12:30", status: "Confirmado",
    observacoes: "Entregar na sala dos professores", valor_total: NumberDecimal("20.00"),
    itens: [
      {
        produto_id: 4, nome_produto: "Sanduíche Natural de Frango", categoria: "Lanches", quantidade: 2,
        preco_unitario_registrado: NumberDecimal("10.00"), subtotal: NumberDecimal("20.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("10.00"), data_pagamento: AGORA, meio_pagamento: "PIX", status_pagamento: "Parcial",
        url_comprovante: "comp/pix4.pdf"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("10.00"), saldo_restante: NumberDecimal("10.00"),
      status_venda: "Parcial"
    }
  },
  {
    _id: 5,
    comprador: {
      usuario_id: 23, nome: "Wagner Pires", email: "wagner.pires@ifrj.edu.br", telefone: "(21) 99222-0023",
      vinculo: "Aluno"
    },
    vendedor: { perfil_id: 5, usuario_id: 5, nome: "Eduarda Santos" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-18T00:00:00-03:00"), faixa_horario: "14:00 - 14:30", status: "Entregue",
    data_entrega: ISODate("2026-11-18T14:15:00-03:00"), valor_total: NumberDecimal("18.00"),
    itens: [
      {
        produto_id: 5, nome_produto: "Trufa de Maracujá", categoria: "Doces", quantidade: 4,
        preco_unitario_registrado: NumberDecimal("4.50"), subtotal: NumberDecimal("18.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("18.00"), data_pagamento: AGORA, meio_pagamento: "PIX",
        status_pagamento: "Aprovado", url_comprovante: "comp/pix5.pdf"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("18.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 6,
    comprador: {
      usuario_id: 24, nome: "Yasmin Duarte", email: "yasmin.duarte@ifrj.edu.br", telefone: "(21) 99222-0024",
      vinculo: "Aluno"
    },
    vendedor: { perfil_id: 6, usuario_id: 6, nome: "Felipe Rocha" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-18T00:00:00-03:00"), faixa_horario: "18:30 - 19:00", status: "Entregue",
    observacoes: "Esquentar antes", data_entrega: ISODate("2026-11-18T18:40:00-03:00"),
    valor_total: NumberDecimal("22.00"),
    itens: [
      {
        produto_id: 6, nome_produto: "Empadão de Frango com Catupiry", categoria: "Salgados", quantidade: 2,
        preco_unitario_registrado: NumberDecimal("11.00"), subtotal: NumberDecimal("22.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("22.00"), data_pagamento: AGORA, meio_pagamento: "Dinheiro",
        status_pagamento: "Aprovado"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("22.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 7,
    comprador: {
      usuario_id: 21, nome: "Prof. Hélvio Jr", email: "helvio.jr@ifrj.edu.br", telefone: "(21) 99222-0021",
      vinculo: "Professor"
    },
    vendedor: { perfil_id: 7, usuario_id: 7, nome: "Gabriela Lima" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-18T00:00:00-03:00"), faixa_horario: "16:00 - 16:30", status: "Entregue",
    data_entrega: ISODate("2026-11-18T16:10:00-03:00"), valor_total: NumberDecimal("19.50"),
    itens: [
      {
        produto_id: 7, nome_produto: "Cookie Tradicional Gotas", categoria: "Doces", quantidade: 3,
        preco_unitario_registrado: NumberDecimal("6.50"), subtotal: NumberDecimal("19.50")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("19.50"), data_pagamento: AGORA, meio_pagamento: "PIX",
        status_pagamento: "Aprovado", url_comprovante: "comp/pix7.pdf"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("19.50"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 8,
    comprador: {
      usuario_id: 22, nome: "Valéria Campos", email: "valeria.campos@ifrj.edu.br", telefone: "(21) 99222-0022",
      vinculo: "Servidor"
    },
    vendedor: { perfil_id: 8, usuario_id: 8, nome: "Henrique Alves" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-18T00:00:00-03:00"), faixa_horario: "08:30 - 09:00", status: "Entregue",
    observacoes: "Pouco gelo", data_entrega: ISODate("2026-11-18T08:45:00-03:00"),
    valor_total: NumberDecimal("18.00"),
    itens: [
      {
        produto_id: 8, nome_produto: "Iced Coffee Caramelo", categoria: "Bebidas", quantidade: 2,
        preco_unitario_registrado: NumberDecimal("9.00"), subtotal: NumberDecimal("18.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("18.00"), data_pagamento: AGORA, meio_pagamento: "PIX",
        status_pagamento: "Aprovado", url_comprovante: "comp/pix8.pdf"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("18.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 9,
    comprador: {
      usuario_id: 23, nome: "Wagner Pires", email: "wagner.pires@ifrj.edu.br", telefone: "(21) 99222-0023",
      vinculo: "Aluno"
    },
    vendedor: { perfil_id: 9, usuario_id: 9, nome: "Isabela Souza" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-19T00:00:00-03:00"), faixa_horario: "10:00 - 10:30", status: "Entregue",
    observacoes: "Para presente", data_entrega: ISODate("2026-11-19T10:15:00-03:00"),
    valor_total: NumberDecimal("28.00"),
    itens: [
      {
        produto_id: 9, nome_produto: "Caixa 4 Brigadeiros Gourmet", categoria: "Doces", quantidade: 2,
        preco_unitario_registrado: NumberDecimal("14.00"), subtotal: NumberDecimal("28.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("28.00"), data_pagamento: AGORA, meio_pagamento: "PIX",
        status_pagamento: "Aprovado", url_comprovante: "comp/pix9.pdf"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("28.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 10,
    comprador: {
      usuario_id: 24, nome: "Yasmin Duarte", email: "yasmin.duarte@ifrj.edu.br", telefone: "(21) 99222-0024",
      vinculo: "Aluno"
    },
    vendedor: { perfil_id: 10, usuario_id: 10, nome: "João Pedro Gomes" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-19T00:00:00-03:00"), faixa_horario: "09:30 - 10:00", status: "Entregue",
    data_entrega: ISODate("2026-11-19T09:35:00-03:00"), valor_total: NumberDecimal("12.00"),
    itens: [
      {
        produto_id: 10, nome_produto: "Porção Pão de Queijo (6 un)", categoria: "Salgados", quantidade: 2,
        preco_unitario_registrado: NumberDecimal("6.00"), subtotal: NumberDecimal("12.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("12.00"), data_pagamento: AGORA, meio_pagamento: "Dinheiro",
        status_pagamento: "Aprovado"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("12.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 11,
    comprador: {
      usuario_id: 21, nome: "Prof. Hélvio Jr", email: "helvio.jr@ifrj.edu.br", telefone: "(21) 99222-0021",
      vinculo: "Professor"
    },
    vendedor: { perfil_id: 11, usuario_id: 11, nome: "Karina Martins" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-19T00:00:00-03:00"), faixa_horario: "15:00 - 15:30", status: "Entregue",
    observacoes: "Caprichar na granola", data_entrega: ISODate("2026-11-19T15:20:00-03:00"),
    valor_total: NumberDecimal("26.00"),
    itens: [
      {
        produto_id: 11, nome_produto: "Copo Açaí 300ml", categoria: "Sobremesas", quantidade: 2,
        preco_unitario_registrado: NumberDecimal("13.00"), subtotal: NumberDecimal("26.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("26.00"), data_pagamento: AGORA, meio_pagamento: "PIX",
        status_pagamento: "Aprovado", url_comprovante: "comp/pix11.pdf"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("26.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 12,
    comprador: {
      usuario_id: 22, nome: "Valéria Campos", email: "valeria.campos@ifrj.edu.br", telefone: "(21) 99222-0022",
      vinculo: "Servidor"
    },
    vendedor: { perfil_id: 12, usuario_id: 12, nome: "Lucas Ferreira" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-19T00:00:00-03:00"), faixa_horario: "12:30 - 13:00", status: "Entregue",
    observacoes: "Sem cebola", data_entrega: ISODate("2026-11-19T12:35:00-03:00"),
    valor_total: NumberDecimal("36.00"),
    itens: [
      {
        produto_id: 12, nome_produto: "Marmita Fit Frango Grelhado", categoria: "Refeições", quantidade: 2,
        preco_unitario_registrado: NumberDecimal("18.00"), subtotal: NumberDecimal("36.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("36.00"), data_pagamento: AGORA, meio_pagamento: "PIX",
        status_pagamento: "Aprovado", url_comprovante: "comp/pix12.pdf"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("36.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 13,
    comprador: {
      usuario_id: 23, nome: "Wagner Pires", email: "wagner.pires@ifrj.edu.br", telefone: "(21) 99222-0023",
      vinculo: "Aluno"
    },
    vendedor: { perfil_id: 13, usuario_id: 13, nome: "Mariana Ribeiro" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-20T00:00:00-03:00"), faixa_horario: "10:00 - 10:30", status: "Entregue",
    data_entrega: ISODate("2026-11-20T10:10:00-03:00"), valor_total: NumberDecimal("16.50"),
    itens: [
      {
        produto_id: 13, nome_produto: "Palha Italiana Tradicional", categoria: "Doces", quantidade: 3,
        preco_unitario_registrado: NumberDecimal("5.50"), subtotal: NumberDecimal("16.50")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("16.50"), data_pagamento: AGORA, meio_pagamento: "PIX",
        status_pagamento: "Aprovado", url_comprovante: "comp/pix13.pdf"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("16.50"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 14,
    comprador: {
      usuario_id: 24, nome: "Yasmin Duarte", email: "yasmin.duarte@ifrj.edu.br", telefone: "(21) 99222-0024",
      vinculo: "Aluno"
    },
    vendedor: { perfil_id: 14, usuario_id: 14, nome: "Nicolas Barbosa" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-20T00:00:00-03:00"), faixa_horario: "19:00 - 19:30", status: "Cancelado",
    motivo_cancelamento: "Comprador faltou aula", valor_total: NumberDecimal("14.00"),
    itens: [
      {
        produto_id: 14, nome_produto: "Pastel de Forno Carne Seca", categoria: "Salgados", quantidade: 2,
        preco_unitario_registrado: NumberDecimal("7.00"), subtotal: NumberDecimal("14.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("0.00"), data_pagamento: AGORA, meio_pagamento: "PIX",
        status_pagamento: "Estornado"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("0.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Cancelada"
    }
  },
  {
    _id: 15,
    comprador: {
      usuario_id: 21, nome: "Prof. Hélvio Jr", email: "helvio.jr@ifrj.edu.br", telefone: "(21) 99222-0021",
      vinculo: "Professor"
    },
    vendedor: { perfil_id: 15, usuario_id: 15, nome: "Olivia Castro" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-20T00:00:00-03:00"), faixa_horario: "14:00 - 14:30", status: "Entregue",
    data_entrega: ISODate("2026-11-20T14:05:00-03:00"), valor_total: NumberDecimal("15.00"),
    itens: [
      {
        produto_id: 15, nome_produto: "Sacolé Gourmet Oreo", categoria: "Sobremesas", quantidade: 3,
        preco_unitario_registrado: NumberDecimal("5.00"), subtotal: NumberDecimal("15.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("15.00"), data_pagamento: AGORA, meio_pagamento: "Dinheiro",
        status_pagamento: "Aprovado"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("15.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 16,
    comprador: {
      usuario_id: 22, nome: "Valéria Campos", email: "valeria.campos@ifrj.edu.br", telefone: "(21) 99222-0022",
      vinculo: "Servidor"
    },
    vendedor: { perfil_id: 16, usuario_id: 16, nome: "Paulo Henrique" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-20T00:00:00-03:00"), faixa_horario: "09:00 - 09:30", status: "Entregue",
    data_entrega: ISODate("2026-11-20T09:15:00-03:00"), valor_total: NumberDecimal("19.00"),
    itens: [
      {
        produto_id: 16, nome_produto: "Croissant Chocolate", categoria: "Lanches", quantidade: 2,
        preco_unitario_registrado: NumberDecimal("9.50"), subtotal: NumberDecimal("19.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("19.00"), data_pagamento: AGORA, meio_pagamento: "PIX",
        status_pagamento: "Aprovado", url_comprovante: "comp/pix16.pdf"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("19.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 17,
    comprador: {
      usuario_id: 23, nome: "Wagner Pires", email: "wagner.pires@ifrj.edu.br", telefone: "(21) 99222-0023",
      vinculo: "Aluno"
    },
    vendedor: { perfil_id: 17, usuario_id: 17, nome: "Quesia Dias" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-21T00:00:00-03:00"), faixa_horario: "15:00 - 15:30", status: "Pendente",
    observacoes: "Confirmar disponibilidade", valor_total: NumberDecimal("17.00"),
    itens: [
      {
        produto_id: 17, nome_produto: "Donut Homer Simpson", categoria: "Doces", quantidade: 2,
        preco_unitario_registrado: NumberDecimal("8.50"), subtotal: NumberDecimal("17.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("0.00"), data_pagamento: AGORA, meio_pagamento: "PIX", status_pagamento: "Pendente"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("0.00"), saldo_restante: NumberDecimal("17.00"),
      status_venda: "Aguardando"
    }
  },
  {
    _id: 18,
    comprador: {
      usuario_id: 24, nome: "Yasmin Duarte", email: "yasmin.duarte@ifrj.edu.br", telefone: "(21) 99222-0024",
      vinculo: "Aluno"
    },
    vendedor: { perfil_id: 18, usuario_id: 18, nome: "Rafael Teixeira" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-21T00:00:00-03:00"), faixa_horario: "18:30 - 19:00", status: "Entregue",
    data_entrega: ISODate("2026-11-21T18:45:00-03:00"), valor_total: NumberDecimal("24.00"),
    itens: [
      {
        produto_id: 18, nome_produto: "Combo 3 Esfihas Carne", categoria: "Salgados", quantidade: 2,
        preco_unitario_registrado: NumberDecimal("12.00"), subtotal: NumberDecimal("24.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("24.00"), data_pagamento: AGORA, meio_pagamento: "PIX",
        status_pagamento: "Aprovado", url_comprovante: "comp/pix18.pdf"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("24.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 19,
    comprador: {
      usuario_id: 21, nome: "Prof. Hélvio Jr", email: "helvio.jr@ifrj.edu.br", telefone: "(21) 99222-0021",
      vinculo: "Professor"
    },
    vendedor: { perfil_id: 19, usuario_id: 19, nome: "Sofia Moreira" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-21T00:00:00-03:00"), faixa_horario: "10:00 - 10:30", status: "Entregue",
    data_entrega: ISODate("2026-11-21T10:12:00-03:00"), valor_total: NumberDecimal("18.00"),
    itens: [
      {
        produto_id: 19, nome_produto: "Tortinha de Limão", categoria: "Doces", quantidade: 2,
        preco_unitario_registrado: NumberDecimal("9.00"), subtotal: NumberDecimal("18.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("18.00"), data_pagamento: AGORA, meio_pagamento: "Dinheiro",
        status_pagamento: "Aprovado"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("18.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  },
  {
    _id: 20,
    comprador: {
      usuario_id: 22, nome: "Valéria Campos", email: "valeria.campos@ifrj.edu.br", telefone: "(21) 99222-0022",
      vinculo: "Servidor"
    },
    vendedor: { perfil_id: 1, usuario_id: 1, nome: "Ana Paula Silva" }, data_solicitacao: AGORA,
    data_retirada: ISODate("2026-11-21T00:00:00-03:00"), faixa_horario: "16:00 - 16:30", status: "Entregue",
    data_entrega: ISODate("2026-11-21T16:05:00-03:00"), valor_total: NumberDecimal("24.00"),
    itens: [
      {
        produto_id: 1, nome_produto: "Brownie de Chocolate Belga", categoria: "Doces", quantidade: 3,
        preco_unitario_registrado: NumberDecimal("8.00"), subtotal: NumberDecimal("24.00")
      }
    ],
    pagamentos: [
      {
        valor_pago: NumberDecimal("24.00"), data_pagamento: AGORA, meio_pagamento: "PIX",
        status_pagamento: "Aprovado", url_comprovante: "comp/pix20.pdf"
      }
    ],
    venda: {
      data_consolidacao: AGORA, valor_final_recebido: NumberDecimal("24.00"), saldo_restante: NumberDecimal("0.00"),
      status_venda: "Concluída"
    }
  }
]);

// -------------------------------------------------------------------------------------
// 4) contadores — último ID de cada coleção (o próximo cadastro usa seq + 1, como o AUTO_INCREMENT)
// -------------------------------------------------------------------------------------
db.contadores.insertMany([
  { _id: "usuarios", seq: 25 },
  { _id: "produtos", seq: 20 },
  { _id: "pedidos",  seq: 20 }
]);

// -------------------------------------------------------------------------------------
// 5) CONFERÊNCIA — equivalente ao SELECT COUNT(*) de cada tabela de origem
// -------------------------------------------------------------------------------------
const somarArray = (colecao, campo) => db.getCollection(colecao).aggregate([
  { $group: { _id: null, total: { $sum: { $size: { $ifNull: ["$" + campo, []] } } } } }
]).toArray()[0]?.total ?? 0;

print("\n=== Conferência da carga: tabela de origem -> local no MongoDB ===");
console.table([
  { tabela_mysql: "USUARIOS",        mongodb: "usuarios (documentos)",               registros: db.usuarios.countDocuments() },
  { tabela_mysql: "PERFIS_VENDEDOR", mongodb: "usuarios.perfil_vendedor (embutido)", registros: db.usuarios.countDocuments({ perfil_vendedor: { $exists: true } }) },
  { tabela_mysql: "PRODUTOS",        mongodb: "produtos (documentos)",               registros: db.produtos.countDocuments() },
  { tabela_mysql: "OFERTAS_DATA",    mongodb: "produtos.ofertas[] (embutido)",       registros: somarArray("produtos", "ofertas") },
  { tabela_mysql: "PEDIDOS",         mongodb: "pedidos (documentos)",                registros: db.pedidos.countDocuments() },
  { tabela_mysql: "ITENS_PEDIDO",    mongodb: "pedidos.itens[] (embutido)",          registros: somarArray("pedidos", "itens") },
  { tabela_mysql: "PAGAMENTOS",      mongodb: "pedidos.pagamentos[] (embutido)",     registros: somarArray("pedidos", "pagamentos") },
  { tabela_mysql: "VENDAS",          mongodb: "pedidos.venda (embutido)",            registros: db.pedidos.countDocuments({ venda: { $exists: true } }) }
]);

print("\nExemplo de documento da coleção pedidos (pedido 1):");
printjson(db.pedidos.findOne({ _id: 1 }));
print("\nScript 02 concluído.");
