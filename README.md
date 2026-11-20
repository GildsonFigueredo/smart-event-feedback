# 🎤 Smart Event Feedback

Sistema web de teste para avaliação de palestras em tempo real.  
Visitantes de eventos, feiras e conferências avaliam apresentações via formulário web; os resultados aparecem em um ranking ao vivo atualizado a cada 30 segundos.

---

## 🏗️ Arquitetura

```
Usuário
   │
   ▼
Cloud CDN  ◄──  Cloud Storage (Front-end estático)
                       │  fetch()
                       ▼
                  Cloud Run (API REST Node.js)
                       │  VPC Connector
                       ▼
                  Cloud SQL (PostgreSQL 15)

IAM
 ├── Admin         → roles/editor
 ├── Desenvolvedor → roles/run.developer
 └── Service Account (Cloud Run SA)
       ├── roles/cloudsql.client
       ├── roles/secretmanager.secretAccessor
       └── roles/logging.logWriter

Cloud Monitoring
 ├── Alerta: Latência P95 > 2 s
 ├── Alerta: Taxa de erro 5xx > 5 %
 └── Alerta: CPU Cloud SQL > 80 %

Billing Budget
 └── Alerta em 50%, 80% e 100% do orçamento mensal
```

---

## 📁 Estrutura do Projeto

```
smart-event-feedback/
├── frontend/                   # Front-end estático (HTML/CSS/JS)
│   ├── index.html
│   ├── styles.css
│   └── app.js
│
├── backend/                    # API REST (Node.js + Express)
│   ├── src/
│   │   ├── server.js           # Entry point
│   │   ├── app.js              # Express + middlewares
│   │   ├── config/
│   │   │   ├── database.js     # Sequelize (TCP local / Unix socket Cloud SQL)
│   │   │   └── logger.js       # Winston (JSON em produção)
│   │   ├── models/
│   │   │   ├── Rating.js       # Tabela de avaliações
│   │   │   └── Lecture.js      # Tabela de palestras
│   │   ├── controllers/
│   │   │   ├── ratingsController.js
│   │   │   └── lecturesController.js
│   │   ├── routes/
│   │   │   ├── ratings.js
│   │   │   ├── lectures.js
│   │   │   └── health.js
│   │   └── db/
│   │       └── migrate.js      # Seed inicial
│   ├── tests/
│   │   └── api.test.js         # Jest + Supertest
│   ├── Dockerfile
│   ├── package.json
│   └── .env.example
│
├── infra/                      # Terraform (IaC – GCP)
│   ├── main.tf                 # Raiz: orquestra módulos
│   ├── variables.tf
│   ├── monitoring.tf           # Cloud Monitoring + alertas
│   ├── billing.tf              # Budget de custos
│   └── modules/
│       ├── vpc/     main.tf    # Rede privada + VPC Connector
│       ├── sql/     main.tf    # Cloud SQL PostgreSQL
│       ├── storage/ main.tf    # Cloud Storage + CDN
│       ├── cloudrun/main.tf    # Cloud Run v2
│       └── iam/     main.tf    # Service Accounts e IAM
│
├── .github/
│   └── workflows/
│       └── deploy.yml          # CI/CD: test → build → deploy
│
├── docker-compose.yml          # Ambiente local completo
├── nginx.dev.conf              # Proxy reverso dev
└── .gitignore
```

---

## 🚀 Início Rápido – Desenvolvimento Local

### Pré-requisitos
- Docker + Docker Compose
- Node.js 20+

### 1. Clone e configure
```bash
git clone https://github.com/seu-usuario/smart-event-feedback.git
cd smart-event-feedback
```

### 2. Suba o ambiente
```bash
docker compose up --build
```

| Serviço    | URL                         |
|------------|-----------------------------|
| Front-end  | http://localhost:3000        |
| API        | http://localhost:8080        |
| Health     | http://localhost:8080/health |

### 3. Popule o banco com palestras iniciais
```bash
docker compose exec api node src/db/migrate.js
```

### 4. Rode os testes
```bash
cd backend
npm ci
npm test
```

---

## ☁️ Deploy no GCP

### Pré-requisitos
- `gcloud` CLI autenticado
- Terraform ≥ 1.7
- Projeto GCP com billing ativado

### 1. Habilite as APIs e crie a infraestrutura
```bash
cd infra
cp terraform.tfvars.example terraform.tfvars
# Edite terraform.tfvars com seu project_id, senha, etc.
terraform init
terraform plan
terraform apply
```

### 2. Construa e publique a imagem da API
```bash
cd backend
gcloud builds submit --tag gcr.io/MEU_PROJETO/feedback-api:latest .
```

### 3. Faça o seed do banco
```bash
# Via Cloud Run Job ou conectando com Cloud SQL Auth Proxy
gcloud run jobs execute feedback-migrate --region us-central1
```

### 4. Faça upload do front-end
```bash
# Substitua a URL da API no app.js
API_URL=$(gcloud run services describe feedback-api \
  --region us-central1 --format "value(status.url)")
sed -i "s|https://SEU-CLOUD-RUN.run.app|${API_URL}|g" frontend/app.js

# Upload para o bucket
gcloud storage cp frontend/* gs://SEU_BUCKET/ --recursive
```

---

## 🔌 Endpoints da API

| Método | Rota         | Descrição                       |
|--------|--------------|---------------------------------|
| GET    | /health      | Health check (DB + uptime)      |
| GET    | /lectures    | Lista palestras ativas           |
| POST   | /lectures    | Cria nova palestra               |
| POST   | /rating      | Envia avaliação                  |
| GET    | /ranking     | Ranking por média (top 20)       |
| GET    | /ratings     | Lista paginada de avaliações     |

### Exemplo – Enviar avaliação
```bash
curl -X POST https://SUA-API.run.app/rating \
  -H "Content-Type: application/json" \
  -d '{"participant":"Maria","lecture":"IA Generativa","score":5,"comment":"Incrível!"}'
```

---

## 🔐 Segurança

- **Cloud SQL**: sem IP público, acesso via Unix socket na VPC privada
- **Secret Manager**: senha do banco nunca em variável de ambiente em texto plano
- **IAM Least Privilege**: Service Account com apenas as roles necessárias
- **Helmet.js**: headers de segurança HTTP
- **Rate Limiting**: 60 req/min por IP
- **Validação**: schema Zod no back-end + validação client-side

---

## 📊 Monitoramento

Alertas configurados no Cloud Monitoring:
- Latência P95 > 2 s → e-mail para ops@
- Taxa de erros 5xx > 5% → e-mail para ops@
- CPU do Cloud SQL > 80% → e-mail para ops@
- Budget: 50%, 80%, 100% do orçamento mensal

---

## 🛠️ Variáveis de Ambiente (backend)

| Variável              | Descrição                              | Padrão        |
|-----------------------|----------------------------------------|---------------|
| `NODE_ENV`            | Ambiente                               | `development` |
| `PORT`                | Porta da API                           | `8080`        |
| `DB_DIALECT`          | `postgres` ou `mysql`                  | `postgres`    |
| `DB_HOST`             | Host do banco (dev local)              | `127.0.0.1`   |
| `DB_NAME`             | Nome do banco                          | `feedback_db` |
| `DB_USER`             | Usuário do banco                       | —             |
| `DB_PASSWORD`         | Senha do banco                         | —             |
| `CLOUD_SQL_INSTANCE`  | `projeto:regiao:instancia` (produção)  | —             |
| `ALLOWED_ORIGINS`     | CORS origins separados por vírgula     | `*`           |
| `RATE_LIMIT_MAX`      | Requisições por janela                 | `60`          |

---

## 📄 Licença

MIT
