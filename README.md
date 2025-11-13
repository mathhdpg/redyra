# 🧭 Redyra — URL Shortener Service

Microserviço leve e durável para encurtar URLs, ideal para integrar com fluxos automatizados (ex: links de pagamento Stripe, mensagens WhatsApp, etc).

Construído com **Node.js + Express + PostgreSQL**, sem ORM, focado em performance e simplicidade.

---

## 🚀 Funcionalidade

- Encurta qualquer URL válida (`http://` ou `https://`)
- TTL opcional (expiração automática)
- Redirecionamento rápido (HTTP 302)
- Retorno 410 quando expirado
- Job automático de limpeza de links expirados
- Logs simples no console

---

## ⚙️ Stack

- Node.js
- Express
- PostgreSQL
- `pg`
- `nanoid`
- `dotenv`

---

## 📁 Estrutura

```
.
├── Dockerfile
├── docker-compose.yml
├── package.json
├── server.js
└── .env
```

---

## 🔧 Variáveis de ambiente

```bash
DATABASE_URL=postgres://redyra:redyra@db:5432/redyra
BASE_URL=http://localhost:3000
PORT=3000
DB_SSL=false
NODE_ENV=development
```

---

## 🐳 Subindo com Docker Compose

```bash
docker-compose up --build
```

- App → http://localhost:3000
- Postgres → localhost:5433

---

## 🧩 Endpoints

### POST `/shorten`
Encurta uma URL.

**Corpo:**
```json
{
  "url": "https://checkout.stripe.com/pay/cs_test_123",
  "ttl": 3600
}
```

**Resposta:**
```json
{
  "shortUrl": "http://localhost:3000/s/AbC123"
}
```

### GET `/s/:id`
Redireciona para a URL original.

**Exemplo:**
```bash
curl -i http://localhost:3000/s/AbC123
```

**Retorna:**
```
HTTP/1.1 302 Found
Location: https://checkout.stripe.com/pay/cs_test_123
```

Se expirado:
```
HTTP/1.1 410 Gone
```

---

## 🧹 Job de limpeza

A cada 6 horas, o serviço remove automaticamente links expirados:

```sql
DELETE FROM short_links WHERE expires_at IS NOT NULL AND expires_at < NOW();
```

---

## 🧪 Teste rápido com curl

```bash
curl -X POST http://localhost:3000/shorten   -H "Content-Type: application/json"   -d '{"url":"https://stripe.com"}'
```

Use `curl -L` para seguir o redirecionamento.

---

## 🧱 Banco de dados

```sql
CREATE TABLE short_links (
  id SERIAL PRIMARY KEY,
  short_id VARCHAR(10) UNIQUE NOT NULL,
  original_url TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP NULL
);
```

---

## 🔐 Segurança e produção (notas rápidas)

- Configure `DB_SSL=true` em produção quando o provedor exigir SSL.
- Proteja o endpoint `/shorten` com autenticação ou rate limit em produção.
- Use um domínio e TLS (Let's Encrypt) para `BASE_URL`.
- Considere adicionar métricas e logs estruturados em produção.

---

## 🧠 Por que o Redyra é bom pro MVP

- Um único arquivo (`server.js`)
- Nenhuma dependência pesada
- Persistência durável via PostgreSQL
- Lookup O(1) via índice de `short_id`
- Fácil integração com automações HTTP (n8n, Zapier, etc.)

---

## 📜 Licença

MIT — livre para uso e modificação.
