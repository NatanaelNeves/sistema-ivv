# Backend - Sistema IVV

API RESTful em Node.js + Express para o Sistema de Envio de Comprovantes IVV.

## 📦 Instalação

```bash
npm install
```

## ⚙️ Configuração

1. Copie o arquivo `.env.example` para `.env`:
```bash
cp .env.example .env
```

2. Configure as variáveis de ambiente no arquivo `.env`:
   - Firebase Admin SDK credentials
   - JWT secret
   - Configurações de upload

## 🚀 Execução

### Desenvolvimento
```bash
npm run dev
```

### Produção
```bash
npm start
```

## 📂 Estrutura

```
backend/
├── src/
│   ├── config/         # Configurações (Firebase, etc)
│   ├── controllers/    # Controladores das rotas
│   ├── middlewares/    # Middlewares (autenticação, etc)
│   ├── models/         # Modelos de dados
│   ├── routes/         # Definição de rotas
│   ├── services/       # Lógica de negócio
│   ├── utils/          # Funções utilitárias
│   └── server.js       # Arquivo principal
├── package.json
└── .env.example
```

## 🛣️ Rotas Principais

### Autenticação
- `POST /api/auth/register` - Registrar usuário
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Dados do usuário autenticado

### GCs
- `GET /api/gcs` - Listar GCs
- `GET /api/gcs/:id` - Detalhes do GC
- `POST /api/gcs` - Criar GC

### Tribos
- `GET /api/tribes` - Listar tribos
- `GET /api/tribes/:id` - Detalhes da tribo
- `GET /api/tribes/:id/gcs` - GCs da tribo

### Relatórios
- `GET /api/reports` - Listar relatórios
- `POST /api/reports` - Criar relatório
- `PUT /api/reports/:id` - Atualizar relatório
- `GET /api/reports/tribe/:id/pdf` - PDF da tribo
- `GET /api/reports/ivv/pdf` - PDF geral
- `GET /api/reports/ivv/zip` - ZIP de comprovantes

### Upload
- `POST /api/uploads/comprovante` - Upload único
- `POST /api/uploads/comprovantes` - Upload múltiplo

## 🔐 Autenticação

O sistema usa Firebase Auth + JWT para autenticação.

Todas as rotas protegidas requerem o header:
```
Authorization: Bearer <token>
```

## 👥 Papéis (Roles)

- `gc_leader` - Líder de GC
- `tribe_leader` - Líder de Tribo
- `ivv_admin` - Administrador IVV
