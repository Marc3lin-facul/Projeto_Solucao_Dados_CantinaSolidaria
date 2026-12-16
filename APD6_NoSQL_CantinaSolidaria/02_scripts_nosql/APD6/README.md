# APD6 — Solução NoSQL com MongoDB (Cantina Solidária)

Implementação do **módulo de Vendas e Encomendas** em um banco **orientado a documentos (MongoDB)**, a partir da base relacional `db_vendas_campus` (MySQL) da APD1. Foi adotada a **Abordagem 1 — mapeamento de estruturas existentes**: 8 das 9 tabelas viram 3 coleções de documentos (mais uma coleção auxiliar de IDs).

| Tabelas MySQL | Coleção MongoDB | Como foram mapeadas |
| :--- | :--- | :--- |
| `USUARIOS` + `PERFIS_VENDEDOR` | `usuarios` | perfil de vendedor embutido no usuário (1:1) |
| `PRODUTOS` + `OFERTAS_DATA` | `produtos` | ofertas embutidas em array (1:N) + cópia dos dados do vendedor |
| `PEDIDOS` + `ITENS_PEDIDO` + `PAGAMENTOS` + `VENDAS` | `pedidos` | itens e pagamentos em arrays (1:N), venda embutida (1:1) + cópia de comprador e vendedor |
| — | `contadores` | sequência de IDs (substitui o `AUTO_INCREMENT`) |

O diagrama do modelo está em [`01_modelo_logico/Modelo_documentos_NoSQL.png`](../../01_modelo_logico/Modelo_documentos_NoSQL.png) e a explicação completa na seção 5 da [Documentação Técnica](../../03_documentacao/).

## 1. Arquivos desta pasta

| Arquivo | O que faz | Principais comandos |
| :--- | :--- | :--- |
| `01_criacao_colecoes.js` | Cria o banco `db_vendas_campus_nosql`, as 4 coleções com validação `$jsonSchema` e 11 índices | `createCollection`, `createIndex` |
| `02_carga_dados.js` | Carrega os mesmos registros do `inserts.sql` (APD1) já no formato de documentos e confere as contagens | `insertMany` |
| `03_consultas.js` | **Consulta/busca** (R01–R12): reproduz as consultas Q01–Q11 da APD1, busca textual e `explain` | `find`, `aggregate`, `$lookup`, `$text` |
| `04_insercoes.js` | **Inserção** (C1–C8): usuário, produto, ofertas e pedidos, com 3 tentativas inválidas barradas | `insertOne`, `bulkWrite`, `$push` |
| `05_atualizacoes.js` | **Atualização** (U1–U10): ciclo de vida do pedido, cancelamento, preço, chave PIX | `updateOne`, `updateMany`, `$set`, `$inc`, pipeline |
| `06_exclusoes.js` | **Exclusão** (D1–D6): item de pedido, pedido, produto, oferta e contas inativas | `$pull`, `deleteOne`, `deleteMany` |
| `etl/` | *(Opcional)* Migração direta do MySQL para o MongoDB em Python | `mysql-connector`, `pymongo` |

## 2. Preparar o MongoDB Atlas (plano gratuito)

1. Crie uma conta em <https://www.mongodb.com/cloud/atlas/register> e um cluster **M0 (Free)**.
2. Em **Database Access** (menu *Security*), crie o usuário da equipe com o papel *Atlas admin* (ou *Read and write to any database*). Esse usuário e senha são do **banco**, diferentes do login do site.
3. Em **Network Access**, libere o seu IP (*Add current IP address*). Para o professor acessar de qualquer lugar, é possível liberar `0.0.0.0/0` durante a disciplina.
4. Em **Connect → Shell**, copie a string de conexão (`mongodb+srv://<cluster>.mongodb.net/`).
5. Instale o **mongosh** (<https://www.mongodb.com/try/download/shell>) e, se quiser visualizar os documentos, o **MongoDB Compass**.

## 3. Executar os scripts (nesta ordem)

Abra um terminal **nesta pasta** (`02_scripts_nosql/APD6`) e conecte-se uma única vez:

```bash
mongosh "mongodb+srv://<cluster>.mongodb.net/" --apiVersion 1 --username <usuario>
```

Dentro do mongosh, rode cada script com `load()`:

```javascript
load("01_criacao_colecoes.js")   // estrutura: coleções, validadores e índices
load("02_carga_dados.js")        // dados da APD1
load("03_consultas.js")          // R01–R12 (sobre os dados recém-carregados)
load("04_insercoes.js")          // C1–C8
load("05_atualizacoes.js")       // U1–U10
load("06_exclusoes.js")          // D1–D6
```

* Os scripts são **sequenciais** (o 05 usa o pedido criado no 04, o 06 usa o pedido criado no 04). Para repetir a demonstração do zero, rode de novo a partir do `01`.
* As linhas marcadas com **`[ERRO ESPERADO]`** e **`[BLOQUEADO]`** são intencionais: mostram o banco recusando operações inválidas (e-mail repetido, preço zero, pedido sem oferta, entrega sem data, cancelamento de pedido entregue, exclusão de produto já vendido).
* Também é possível rodar um arquivo direto do terminal: `mongosh "<string>" --apiVersion 1 --username <usuario> --file 01_criacao_colecoes.js`.

## 4. Gerar as evidências (`04_evidencias/`)

Tire um print da saída de cada script e salve em `04_evidencias/` com o prefixo `APD6_`:

| Arquivo sugerido | O que deve aparecer |
| :--- | :--- |
| `APD6_01_colecoes_indices.png` | saída do script 01 (coleções com validação e lista de índices) |
| `APD6_02_carga_conferencia.png` | tabela de conferência do script 02 (registros por tabela de origem) |
| `APD6_03_consultas_R01_R05.png` e `APD6_03_consultas_R06_R12.png` | resultados das consultas (comparáveis aos prints da APD1) |
| `APD6_04_insercoes.png` | saída do script 04, incluindo os 3 erros esperados |
| `APD6_05_atualizacoes.png` | saída do script 05 (pedido 21 do início ao fim; cancelamento bloqueado) |
| `APD6_06_exclusoes.png` | saída do script 06 e tabela final |
| `APD6_07_documento_compass.png` | o pedido 21 aberto no Compass ou no Data Explorer do Atlas, mostrando os arrays e subdocumentos |
| `APD6_08_validacao_compass.png` | aba *Validation* da coleção `pedidos` no Compass (regras `$jsonSchema`) |

Para guardar também a saída completa em texto (Windows PowerShell):

```powershell
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$URI = "mongodb+srv://<usuario>:<senha>@<cluster>.mongodb.net/"   # só no terminal; nunca salve em arquivo do repositório
foreach ($s in "01_criacao_colecoes","02_carga_dados","03_consultas","04_insercoes","05_atualizacoes","06_exclusoes") {
  mongosh $URI --apiVersion 1 --quiet --file "$s.js" | Out-File -Encoding utf8 "..\..\04_evidencias\APD6_saida_$s.txt"
}
```

> Se a senha tiver caracteres especiais (`@ : / ? #`), escreva-os codificados na URL (ex.: `@` → `%40`).

## 5. Integração com o MySQL (opcional): `etl/`

O script `etl/migrar_mysql_para_mongodb.py` lê o `db_vendas_campus` com consultas SQL (JOINs) e grava os documentos direto no MongoDB, com o mesmo mapeamento do `02_carga_dados.js`.

```powershell
cd etl
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env          # preencha as credenciais no .env (ele está no .gitignore)
python migrar_mysql_para_mongodb.py
```

* Rode o `01_criacao_colecoes.js` antes: o validador do MongoDB confere cada documento migrado.
* O ETL migra o **estado atual** do MySQL. Se os testes da APD2 já foram executados lá (produto e pedido 21), rode de novo o `01` e o `02` antes de repetir a demonstração dos scripts 03–06.

## 6. Acesso do professor

Crie no Atlas um usuário somente leitura (papel *Only read any database*), libere o acesso em **Network Access** e envie usuário, senha e string de conexão **por canal privado**. Nunca registre credenciais no GitHub.

## 7. Problemas comuns

| Mensagem | Causa e solução |
| :--- | :--- |
| `MongoServerSelectionError` / timeout | IP não liberado em **Network Access**. |
| `Authentication failed` | Usuário/senha do **banco** incorretos (não é o login do site do Atlas). |
| `A base não está no estado inicial...` | O 04 já foi executado: rode novamente o `01` e o `02`. |
| `Coleções não encontradas...` | Rode o `01_criacao_colecoes.js` antes do `02` ou do ETL. |
| Acentos trocados no PowerShell | Execute antes `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8`. |
