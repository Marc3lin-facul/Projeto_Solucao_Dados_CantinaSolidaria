#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
APD6 — Integração MySQL -> MongoDB | Cantina Solidária IFRJ

Lê a base relacional db_vendas_campus (MySQL) com consultas SQL (JOINs) e grava os
documentos das coleções usuarios, produtos e pedidos no banco db_vendas_campus_nosql
(MongoDB), aplicando o mesmo mapeamento relacional -> documentos do 02_carga_dados.js.

Pré-requisitos:
  1. Executar o script 01_criacao_colecoes.js no MongoDB (cria validadores e índices).
  2. pip install -r requirements.txt
  3. Copiar .env.example para .env e preencher (o .env está no .gitignore:
     nunca grave senhas ou a string de conexão do Atlas no código ou no GitHub).

Uso:
  python migrar_mysql_para_mongodb.py
"""
import os
from collections import defaultdict
from datetime import datetime, time, timedelta, timezone
from decimal import Decimal

import mysql.connector
from bson.decimal128 import Decimal128
from pymongo import MongoClient
from pymongo.errors import BulkWriteError

try:  # opcional: lê as variáveis de um arquivo .env (pip install python-dotenv)
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

# DATE/DATETIME do MySQL não guardam fuso: os valores são tratados como horário de Brasília
# (UTC-3, sem horário de verão desde 2019) e gravados em UTC pelo MongoDB.
FUSO_BRASILIA = timezone(timedelta(hours=-3))
CENTAVOS = Decimal("0.01")

SQL_USUARIOS = """
    SELECT u.id, u.nome, u.email, u.vinculo, u.campus, u.telefone, u.papel, u.ativo, u.criado_em,
           pv.id AS perfil_id, pv.apresentacao, pv.turnos_habituais, pv.chave_pix
    FROM USUARIOS u
    LEFT JOIN PERFIS_VENDEDOR pv ON pv.usuario_id = u.id
    ORDER BY u.id"""

SQL_PRODUTOS = """
    SELECT p.id, p.nome, p.descricao, p.tipo, p.categoria, p.preco_unitario, p.url_foto,
           p.disponivel, p.aceita_encomenda, p.ativo,
           pv.id AS perfil_id, u.id AS usuario_id, u.nome AS vendedor_nome,
           u.campus AS vendedor_campus, pv.chave_pix
    FROM PRODUTOS p
    JOIN PERFIS_VENDEDOR pv ON pv.id = p.vendedor_id
    JOIN USUARIOS u ON u.id = pv.usuario_id
    ORDER BY p.id"""

SQL_OFERTAS = """
    SELECT produto_id, data_disponivel, turno, quantidade_prevista
    FROM OFERTAS_DATA
    ORDER BY produto_id, data_disponivel, id"""

SQL_PEDIDOS = """
    SELECT pe.*, c.nome AS comprador_nome, c.email AS comprador_email,
           c.telefone AS comprador_telefone, c.vinculo AS comprador_vinculo,
           pv.usuario_id AS vendedor_usuario_id, uv.nome AS vendedor_nome
    FROM PEDIDOS pe
    JOIN USUARIOS c         ON c.id  = pe.comprador_id
    JOIN PERFIS_VENDEDOR pv ON pv.id = pe.vendedor_id
    JOIN USUARIOS uv        ON uv.id = pv.usuario_id
    ORDER BY pe.id"""

SQL_ITENS = """
    SELECT ip.pedido_id, ip.produto_id, pr.nome AS nome_produto, pr.categoria,
           ip.quantidade, ip.preco_unitario_registrado, ip.subtotal
    FROM ITENS_PEDIDO ip
    JOIN PRODUTOS pr ON pr.id = ip.produto_id
    ORDER BY ip.pedido_id, ip.id"""

SQL_PAGAMENTOS = "SELECT * FROM PAGAMENTOS ORDER BY pedido_id, id"
SQL_VENDAS = "SELECT * FROM VENDAS"


def dinheiro(valor):
    """DECIMAL(10,2) -> Decimal com 2 casas (convertido para Decimal128 na gravação)."""
    return Decimal(valor).quantize(CENTAVOS)


def data_hora(valor):
    """DATE ou DATETIME do MySQL -> datetime com fuso de Brasília (None se NULL)."""
    if valor is None:
        return None
    if isinstance(valor, datetime):
        return valor.replace(tzinfo=FUSO_BRASILIA)
    return datetime.combine(valor, time(0, 0), tzinfo=FUSO_BRASILIA)


def sem_nulos(documento):
    """Colunas NULL não viram campos no documento (esquema flexível)."""
    return {chave: valor for chave, valor in documento.items() if valor is not None}


def para_bson(valor):
    """Converte recursivamente Decimal -> Decimal128 (tipo monetário exato do MongoDB)."""
    if isinstance(valor, dict):
        return {chave: para_bson(v) for chave, v in valor.items()}
    if isinstance(valor, list):
        return [para_bson(v) for v in valor]
    if isinstance(valor, Decimal):
        return Decimal128(valor)
    return valor


def montar_documentos(conexao):
    """Lê as 8 tabelas do módulo e devolve as listas de documentos (usuarios, produtos, pedidos)."""
    cursor = conexao.cursor(dictionary=True)

    def consultar(sql):
        cursor.execute(sql)
        return cursor.fetchall()

    # ---------- usuarios: USUARIOS + PERFIS_VENDEDOR (1:1 embutido) ----------
    usuarios = []
    for u in consultar(SQL_USUARIOS):
        doc = sem_nulos({
            "_id": u["id"], "nome": u["nome"], "email": u["email"], "vinculo": u["vinculo"],
            "campus": u["campus"], "telefone": u["telefone"], "papel": u["papel"],
            "ativo": bool(u["ativo"]), "criado_em": data_hora(u["criado_em"]),
        })
        if u["perfil_id"] is not None:
            doc["perfil_vendedor"] = sem_nulos({
                "perfil_id": u["perfil_id"], "apresentacao": u["apresentacao"],
                "turnos_habituais": u["turnos_habituais"], "chave_pix": u["chave_pix"],
            })
        usuarios.append(doc)

    # ---------- produtos: PRODUTOS + OFERTAS_DATA (1:N embutido) + vendedor ----------
    ofertas = defaultdict(list)
    for o in consultar(SQL_OFERTAS):
        ofertas[o["produto_id"]].append({
            "data_disponivel": data_hora(o["data_disponivel"]),
            "turno": o["turno"],
            "quantidade_prevista": o["quantidade_prevista"],
        })

    produtos = []
    for p in consultar(SQL_PRODUTOS):
        produtos.append(sem_nulos({
            "_id": p["id"], "nome": p["nome"], "descricao": p["descricao"], "tipo": p["tipo"],
            "categoria": p["categoria"], "preco_unitario": dinheiro(p["preco_unitario"]),
            "url_foto": p["url_foto"], "disponivel": bool(p["disponivel"]),
            "aceita_encomenda": bool(p["aceita_encomenda"]), "ativo": bool(p["ativo"]),
            "vendedor": sem_nulos({
                "perfil_id": p["perfil_id"], "usuario_id": p["usuario_id"], "nome": p["vendedor_nome"],
                "campus": p["vendedor_campus"], "chave_pix": p["chave_pix"],
            }),
            "ofertas": ofertas.get(p["id"], []),
        }))

    # ---------- pedidos: PEDIDOS + ITENS_PEDIDO + PAGAMENTOS + VENDAS ----------
    itens = defaultdict(list)
    for i in consultar(SQL_ITENS):
        preco = dinheiro(i["preco_unitario_registrado"])
        subtotal = dinheiro(i["subtotal"])
        if subtotal != preco * i["quantidade"]:
            print(f"  [AVISO] pedido {i['pedido_id']}: subtotal do produto {i['produto_id']} recalculado")
            subtotal = (preco * i["quantidade"]).quantize(CENTAVOS)
        itens[i["pedido_id"]].append({
            "produto_id": i["produto_id"], "nome_produto": i["nome_produto"], "categoria": i["categoria"],
            "quantidade": i["quantidade"], "preco_unitario_registrado": preco, "subtotal": subtotal,
        })

    pagamentos = defaultdict(list)
    for pg in consultar(SQL_PAGAMENTOS):
        pagamentos[pg["pedido_id"]].append(sem_nulos({
            "valor_pago": dinheiro(pg["valor_pago"]), "data_pagamento": data_hora(pg["data_pagamento"]),
            "meio_pagamento": pg["meio_pagamento"], "status_pagamento": pg["status_pagamento"],
            "url_comprovante": pg["url_comprovante"],
        }))

    vendas = {v["pedido_id"]: v for v in consultar(SQL_VENDAS)}

    pedidos = []
    for pe in consultar(SQL_PEDIDOS):
        lista_itens = itens.get(pe["id"], [])
        if not lista_itens:
            print(f"  [AVISO] pedido {pe['id']} não possui itens e não foi migrado")
            continue
        total_itens = sum(item["subtotal"] for item in lista_itens)
        if dinheiro(pe["valor_total"] or 0) != total_itens:
            print(f"  [AVISO] pedido {pe['id']}: valor_total recalculado a partir dos itens")

        doc = sem_nulos({
            "_id": pe["id"],
            "comprador": sem_nulos({
                "usuario_id": pe["comprador_id"], "nome": pe["comprador_nome"], "email": pe["comprador_email"],
                "telefone": pe["comprador_telefone"], "vinculo": pe["comprador_vinculo"],
            }),
            "vendedor": {"perfil_id": pe["vendedor_id"], "usuario_id": pe["vendedor_usuario_id"],
                         "nome": pe["vendedor_nome"]},
            "data_solicitacao": data_hora(pe["data_solicitacao"]),
            "data_retirada": data_hora(pe["data_retirada"]),
            "faixa_horario": pe["faixa_horario"],
            "status": pe["status"],
            "observacoes": pe["observacoes"],
            "motivo_cancelamento": pe["motivo_cancelamento"],
            "data_entrega": data_hora(pe["data_entrega"]),
            "valor_total": total_itens,
            "itens": lista_itens,
            "pagamentos": pagamentos.get(pe["id"], []),
        })
        venda = vendas.get(pe["id"])
        if venda:
            doc["venda"] = {
                "data_consolidacao": data_hora(venda["data_consolidacao"]),
                "valor_final_recebido": dinheiro(venda["valor_final_recebido"]),
                "saldo_restante": dinheiro(venda["saldo_restante"] or 0),
                "status_venda": venda["status_venda"],
            }
        pedidos.append(doc)

    cursor.close()
    return usuarios, produtos, pedidos


def gravar(db, nome, documentos):
    """Substitui os documentos da coleção; o validador do MongoDB confere cada documento."""
    colecao = db[nome]
    colecao.delete_many({})
    if documentos:
        try:
            colecao.insert_many([para_bson(d) for d in documentos], ordered=False)
        except BulkWriteError as erro:
            for falha in erro.details.get("writeErrors", []):
                print(f"  [REJEITADO] {nome} _id={falha['op'].get('_id')}: {falha['errmsg']}")
    print(f"  {nome:<10} {colecao.count_documents({}):>3} documentos gravados")


def atualizar_contadores(db):
    """Ajusta a coleção contadores ao maior _id de cada coleção (próximos IDs)."""
    for nome in ("usuarios", "produtos", "pedidos"):
        maior = db[nome].find_one({}, sort=[("_id", -1)], projection={"_id": 1})
        db.contadores.update_one({"_id": nome}, {"$set": {"seq": maior["_id"] if maior else 0}}, upsert=True)


def main():
    config_mysql = {
        "host": os.getenv("MYSQL_HOST", "localhost"),
        "port": int(os.getenv("MYSQL_PORT", "3306")),
        "user": os.getenv("MYSQL_USER", "root"),
        "password": os.getenv("MYSQL_PASSWORD", ""),
        "database": os.getenv("MYSQL_DATABASE", "db_vendas_campus"),
    }
    uri_mongo = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    nome_banco = os.getenv("MONGODB_DATABASE", "db_vendas_campus_nosql")

    print(f"1) Lendo o MySQL ({config_mysql['database']} em {config_mysql['host']}) ...")
    conexao = mysql.connector.connect(**config_mysql)
    try:
        usuarios, produtos, pedidos = montar_documentos(conexao)
    finally:
        conexao.close()
    print(f"   {len(usuarios)} usuários, {len(produtos)} produtos e {len(pedidos)} pedidos montados")

    print(f"2) Gravando no MongoDB ({nome_banco}) ...")
    with MongoClient(uri_mongo) as cliente:
        db = cliente[nome_banco]
        if "pedidos" not in db.list_collection_names():
            raise SystemExit("   Execute antes o script 01_criacao_colecoes.js (validadores e índices).")
        gravar(db, "usuarios", usuarios)
        gravar(db, "produtos", produtos)
        gravar(db, "pedidos", pedidos)
        atualizar_contadores(db)
    print("Migração concluída.")


if __name__ == "__main__":
    main()
