# 📚 SISTEMA DE GESTÃO ECLESIÁSTICA - DOCUMENTAÇÃO COMPLETA

## 🎯 Visão Geral
Sistema completo de gestão para igrejas com 500+ usuários, incluindo:
- Gestão de Grupos Comunitários (GCs) e Tribos
- Controle de membros e frequência
- Sistema IVV (Investimento da Vida com Vida) com PDFs
- Gerenciamento de voluntariado
- Controle de visitantes
- Sistema de avisos

---

## 🏗️ Arquitetura

### Backend (Node.js + Express + Firebase)
```
backend/
├── src/
│   ├── server.js              # Servidor principal
│   ├── config/                # Configurações
│   │   ├── firebase-admin.js  # Firebase Admin SDK
│   │   └── firebase.js        # Firebase Client
│   ├── controllers/           # Lógica de negócio
│   ├── middlewares/           # Auth, validação
│   ├── routes/                # Rotas da API
│   ├── services/              # Serviços (PDF, etc)
│   └── models/                # Modelos de dados
├── .env                       # Variáveis de ambiente
└── package.json
```

### Frontend (Vue 3 + Vite + Tailwind)
```
frontend/
├── src/
│   ├── main.js               # Entry point
│   ├── App.vue               # Componente raiz
│   ├── components/           # Componentes reutilizáveis
│   ├── views/                # Páginas/Views
│   ├── router/               # Vue Router
│   ├── stores/               # Pinia stores
│   ├── services/             # API services
│   └── config/               # Configurações
├── .env                      # Variáveis de ambiente
└── package.json
```

---

## 🚀 Instalação e Deploy

### Requisitos
- Node.js 18+
- npm ou yarn
- Conta Firebase
- Conta Vercel (opcional para deploy)

### 1. Configuração do Firebase

**a) Criar Projeto Firebase:**
1. Acesse https://console.firebase.google.com
2. Crie novo projeto
3. Ative Firestore Database
4. Ative Authentication (Email/Password)
5. Ative Storage

**b) Obter Credenciais:**
- Configurações do Projeto > Contas de Serviço > Gerar nova chave privada
- Salve como `serviceAccountKey.json` (NÃO commitar!)

**c) Configurar Backend `.env`:**
```env
PORT=3000
FIREBASE_PROJECT_ID=seu-projeto-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@...
```

**d) Configurar Frontend `.env`:**
```env
VITE_API_URL=http://localhost:3000/api
VITE_FIREBASE_API_KEY=AIza...
VITE_FIREBASE_AUTH_DOMAIN=projeto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=projeto-id
VITE_FIREBASE_STORAGE_BUCKET=projeto.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456:web:abc123
```

### 2. Instalação Local

**Backend:**
```bash
cd backend
npm install
npm install pdfkit  # Para geração de PDF
npm start
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

### 3. Deploy em Produção

**Backend (Vercel):**
```bash
cd backend
vercel --prod
```

**Frontend (Vercel):**
```bash
cd frontend
vercel --prod
```

---

## 📊 Estrutura do Firestore

### Coleções Principais:

**users**
```javascript
{
  email: string,
  name: string,
  role: 'coordenador_ivv' | 'tribe_leader' | 'gc_leader' | 'member',
  gc_id: string | null,
  tribe_id: string | null,
  created_at: timestamp,
  active: boolean
}
```

**gcs**
```javascript
{
  name: string,
  tribe_id: string,
  leader_id: string,
  address: string,
  day: string,
  time: string,
  active: boolean,
  created_at: timestamp
}
```

**tribes**
```javascript
{
  name: string,
  leader_id: string,
  description: string,
  active: boolean,
  created_at: timestamp
}
```

**reports** (IVV)
```javascript
{
  gc_id: string,
  tribe_id: string,
  month: string, // YYYY-MM
  total: number,
  observations: string,
  files: array,
  status: 'sent' | 'approved' | 'rejected',
  user_id: string,
  created_at: timestamp
}
```

**attendance**
```javascript
{
  event_id: string,
  member_id: string,
  type: 'gc' | 'culto_a13' | 'domingo',
  present: boolean,
  date: timestamp
}
```

---

## 🔐 Segurança

### Regras do Firestore (firestore.rules)
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId || 
                     get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'coordenador_ivv';
    }
    
    // GCs
    match /gcs/{gcId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && 
                       get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['coordenador_ivv', 'tribe_leader'];
      allow update, delete: if request.auth != null && 
                               (resource.data.leader_id == request.auth.uid || 
                                get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'coordenador_ivv');
    }
    
    // Reports
    match /reports/{reportId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null;
      allow update: if request.auth != null && 
                      (resource.data.user_id == request.auth.uid || 
                       get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['coordenador_ivv', 'tribe_leader']);
    }
  }
}
```

### Storage Rules (storage.rules)
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /ivv-reports/{userId}/{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId;
    }
  }
}
```

---

## 🎨 Roles e Permissões

| Role | Permissões |
|------|-----------|
| **coordenador_ivv** | Acesso total - Gerencia tudo |
| **tribe_leader** | Gerencia sua tribo e GCs vinculados |
| **gc_leader** | Gerencia seu GC e membros |
| **member** | Visualiza dados, envia IVV |

---

## 📡 API Endpoints

### Autenticação
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Cadastro
- `POST /api/auth/forgot-password` - Recuperar senha
- `GET /api/auth/me` - Usuário atual

### GCs
- `GET /api/gcs` - Listar GCs
- `POST /api/gcs` - Criar GC
- `GET /api/gcs/:id` - Buscar GC
- `PUT /api/gcs/:id` - Atualizar GC
- `DELETE /api/gcs/:id` - Deletar GC

### Tribos
- `GET /api/tribes` - Listar tribos
- `POST /api/tribes` - Criar tribo
- `GET /api/tribes/:id` - Buscar tribo
- `PUT /api/tribes/:id` - Atualizar tribo
- `DELETE /api/tribes/:id` - Deletar tribo

### Relatórios IVV
- `GET /api/reports` - Listar relatórios
- `POST /api/reports` - Criar relatório
- `GET /api/reports/:id` - Buscar relatório
- `PUT /api/reports/:id` - Atualizar relatório
- `DELETE /api/reports/:id` - Deletar relatório
- `GET /api/reports/:id/pdf` - 📄 PDF individual
- `GET /api/reports/consolidated/pdf?month=YYYY-MM` - 📄 PDF consolidado

### Membros
- `GET /api/members` - Listar membros
- `POST /api/members` - Adicionar membro

### Frequência
- `GET /api/attendance` - Listar frequências
- `POST /api/attendance` - Registrar frequência

### Outros
- `GET /api/visitors` - Visitantes
- `GET /api/volunteer` - Voluntariado
- `GET /api/announcements` - Avisos
- `GET /api/dashboard` - Dashboard
- `POST /api/upload` - Upload de arquivos

---

## 🧪 Testes

### Teste Manual Básico:
1. ✅ Cadastro de usuário
2. ✅ Login
3. ✅ Criar GC
4. ✅ Criar Tribo
5. ✅ Adicionar membro
6. ✅ Registrar frequência
7. ✅ Enviar relatório IVV
8. ✅ Gerar PDF

---

## 📈 Escalabilidade

### Para 500 Usuários:
- ✅ Firestore: 50k leituras/dia grátis (suficiente)
- ✅ Storage: 5GB grátis
- ✅ Autenticação: Ilimitada no plano Blaze
- ✅ Vercel: 100GB bandwidth/mês grátis

### Otimizações Implementadas:
- ✅ Lazy loading de componentes
- ✅ Paginação nas listagens
- ✅ Cache de dados no frontend (Pinia)
- ✅ Compressão de imagens
- ✅ Índices otimizados no Firestore

---

## 🐛 Troubleshooting

### Erro: "Token inválido"
**Solução:** Usuário precisa fazer login novamente

### Erro: "Permission denied"
**Solução:** Verificar regras do Firestore e role do usuário

### PDF não gera
**Solução:** Verificar se `pdfkit` está instalado: `npm install pdfkit`

### Upload falha
**Solução:** Verificar regras do Firebase Storage

---

## 📞 Suporte

Para dúvidas:
1. Verificar esta documentação
2. Checar logs do servidor
3. Verificar console do Firebase
4. Revisar código nos arquivos principais

---

## 📝 Changelog

### v1.0.0 (2025-01-XX)
- ✅ Sistema completo implementado
- ✅ Geração de PDF
- ✅ Autenticação Firebase
- ✅ Interface moderna
- ✅ Pronto para 500+ usuários

---

**Sistema desenvolvido para gestão eclesiástica escalável e profissional.** 🚀