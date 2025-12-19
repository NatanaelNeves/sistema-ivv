# 🎯 SISTEMA IVV - GUIA COMPLETO

## 📌 **VISÃO GERAL**

Sistema web completo para gerenciamento de comprovantes e relatórios mensais do Instituto de Visão e Valores (IVV), organizado por Grupos de Crescimento (GCs) e Tribos.

---

## ✅ **FUNCIONALIDADES IMPLEMENTADAS**

### **🔐 1. AUTENTICAÇÃO E PERMISSÕES**
- [x] Login com Firebase Authentication
- [x] 3 níveis de acesso (GC Leader, Tribe Leader, IVV Admin)
- [x] Rotas protegidas por papel
- [x] Recuperação de senha
- [x] Sessão persistente

### **📊 2. DASHBOARD**
- [x] Cards com estatísticas em tempo real
- [x] Listagem de GCs e Tribos
- [x] Filtros por papel do usuário
- [x] Acesso rápido às funcionalidades

### **📝 3. RELATÓRIOS MENSAIS**
- [x] Formulário completo de envio
- [x] Seletor de mês de referência
- [x] Campo de valor arrecadado
- [x] Observações opcionais
- [x] Status do relatório (Pendente/Enviado/Aprovado/Reprovado)
- [x] Edição até o prazo limite
- [x] Bloqueio após aprovação

### **📤 4. UPLOAD DE COMPROVANTES**
- [x] Drag & drop de múltiplos arquivos
- [x] Suporte a JPG, PNG e PDF
- [x] Limite de 10MB por arquivo
- [x] Preview de arquivos enviados
- [x] Barra de progresso de upload
- [x] Upload direto para Firebase Storage

### **👥 5. GESTÃO DE TRIBOS (Líder de Tribo)**
- [x] Visualização de todos os GCs da tribo
- [x] Filtros avançados (mês, status, busca)
- [x] Tabela com totalizadores
- [x] Aprovação/Reprovação de relatórios
- [x] Edição de relatórios dos GCs
- [x] Visualização de comprovantes
- [x] Geração de PDF consolidado da tribo

### **🏢 6. PAINEL IVV (Administrador)**
- [x] Visão geral de todas as tribos
- [x] Geração de PDF geral consolidado
- [x] Estatísticas globais
- [x] Gestão de usuários
- [x] Popular banco com dados de exemplo

### **📄 7. GERAÇÃO DE PDFs**
- [x] **PDF Individual do GC** - Com comprovantes anexados
- [x] **PDF Consolidado da Tribo** - Com todos os GCs e comprovantes
- [x] **PDF Geral do IVV** - Resumo executivo de todas as tribos
- [x] Layout profissional com cabeçalho e rodapé
- [x] Imagens dos comprovantes incluídas no PDF
- [x] Totalizadores automáticos
- [x] Paginação automática
- [x] Download direto no navegador

### **📅 8. HISTÓRICO DE RELATÓRIOS**
- [x] Consulta de relatórios de meses anteriores
- [x] Filtros por período (últimos 3, 6, 12 meses)
- [x] Filtros por tribo e status
- [x] Busca por nome do GC
- [x] Agrupamento por mês
- [x] Estatísticas do período
- [x] Modal com detalhes completos
- [x] Download de PDFs antigos

---

## 🏗️ **ARQUITETURA DO SISTEMA**

### **Backend (Node.js + Express + Firebase)**
```
backend/
├── src/
│   ├── config/
│   │   └── firebase.js          # Configuração Firebase Admin SDK
│   ├── controllers/
│   │   ├── auth.controller.js   # Login, registro
│   │   ├── gc.controller.js     # CRUD de GCs
│   │   ├── tribe.controller.js  # CRUD de Tribos
│   │   ├── report.controller.js # CRUD de Relatórios + PDFs
│   │   └── upload.controller.js # Upload de arquivos
│   ├── middlewares/
│   │   └── auth.middleware.js   # Validação de token
│   ├── models/
│   │   ├── User.js
│   │   ├── GC.js
│   │   ├── Tribe.js
│   │   └── Report.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── gc.routes.js
│   │   ├── tribe.routes.js
│   │   ├── report.routes.js
│   │   └── upload.routes.js
│   ├── services/
│   │   └── pdfService.js        # Geração de PDFs
│   └── server.js
├── .env
├── .env.example
└── package.json
```

### **Frontend (Vue 3 + Vite + TailwindCSS)**
```
frontend/
├── src/
│   ├── assets/
│   │   └── main.css             # Estilos TailwindCSS
│   ├── components/
│   │   └── FileUpload.vue       # Componente de upload
│   ├── config/
│   │   └── firebase.js          # Configuração Firebase Web
│   ├── router/
│   │   └── index.js             # Rotas protegidas
│   ├── services/
│   │   ├── api.js
│   │   ├── authService.js
│   │   ├── gcService.js
│   │   └── uploadService.js
│   ├── stores/
│   │   ├── auth.js              # Pinia store - autenticação
│   │   ├── report.js            # Pinia store - relatórios
│   │   └── gc.js                # Pinia store - GCs
│   ├── views/
│   │   ├── LoginView.vue
│   │   ├── DashboardView.vue
│   │   ├── GCDetailView.vue
│   │   ├── TribeDetailView.vue
│   │   ├── ReportsView.vue      # Histórico
│   │   ├── IVVPanelView.vue
│   │   └── AdminView.vue        # Popular banco
│   ├── App.vue
│   └── main.js
├── .env
└── package.json
```

---

## 🔥 **ESTRUTURA DO FIREBASE**

### **Firestore Collections:**
```
users/
  {uid}/
    - name: string
    - email: string
    - role: 'gc_leader' | 'tribe_leader' | 'ivv_admin'
    - gc_id: string (optional)
    - tribe_id: string (optional)
    - created_at: timestamp

tribes/
  {id}/
    - name: string
    - leader_id: string
    - gc_list: array
    - created_at: timestamp

gcs/
  {id}/
    - name: string
    - tribe_id: string
    - leader_id: string
    - created_at: timestamp

reports/
  {id}/
    - gc_id: string
    - tribe_id: string
    - month: string (YYYY-MM)
    - total: number
    - observations: string
    - files: array
    - status: 'pending' | 'sent' | 'approved' | 'rejected'
    - created_at: timestamp
    - updated_at: timestamp
```

### **Storage Structure:**
```
comprovantes/
  {year}/
    {month}/
      {tribe_id}/
        {gc_id}/
          file1.jpg
          file2.pdf
```

---

## 🚀 **INSTALAÇÃO E CONFIGURAÇÃO**

### **1. Pré-requisitos**
- Node.js 16+ instalado
- Projeto Firebase criado
- Firebase Authentication ativado (Email/Password)
- Firestore Database criado
- Firebase Storage ativado

### **2. Configurar Firebase**
1. Acesse https://console.firebase.google.com/
2. Crie um projeto
3. Ative Authentication (Email/Password)
4. Ative Firestore Database (modo teste)
5. Ative Storage (plano Blaze - gratuito até 5GB)
6. Baixe as credenciais:
   - **Admin SDK**: Configurações → Contas de Serviço → Gerar chave privada
   - **Web App**: Configurações → Seus apps → Web → Copiar config

### **3. Backend - Instalação**
```bash
cd backend
npm install
cp .env.example .env
# Editar .env com credenciais do Firebase
npm run dev
```

**Arquivo `.env` do backend:**
```env
PORT=3000
FIREBASE_PROJECT_ID=seu-projeto-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@seu-projeto.iam.gserviceaccount.com
JWT_SECRET=sua-chave-secreta
JWT_EXPIRES_IN=7d
```

### **4. Frontend - Instalação**
```bash
cd frontend
npm install
cp .env.example .env
# Editar .env com credenciais do Firebase Web
npm run dev
```

**Arquivo `.env` do frontend:**
```env
VITE_API_URL=http://localhost:3000/api
VITE_FIREBASE_API_KEY=AIza...
VITE_FIREBASE_AUTH_DOMAIN=projeto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=projeto-id
VITE_FIREBASE_STORAGE_BUCKET=projeto.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123...
VITE_FIREBASE_APP_ID=1:123...
```

### **5. Criar Primeiro Usuário**
Abra: `criar-usuario.html` no navegador e crie um administrador IVV.

### **6. Popular Banco com Dados de Exemplo**
1. Faça login como admin
2. Acesse http://localhost:5173/admin
3. Clique em "Criar Tudo de Uma Vez"

---

## 📖 **FLUXO DE USO**

### **Líder de GC:**
1. Login no sistema
2. Acessa seu GC no Dashboard
3. Seleciona o mês de referência
4. Preenche valor arrecadado
5. Faz upload dos comprovantes
6. Adiciona observações (opcional)
7. Clica em "Enviar Relatório"
8. Marca como "Enviado" quando pronto
9. Aguarda aprovação do líder de tribo

### **Líder de Tribo:**
1. Login no sistema
2. Acessa sua tribo
3. Visualiza todos os GCs
4. Filtra relatórios "Enviados"
5. Clica em "Ver" para visualizar detalhes
6. Aprova ou reprova cada relatório
7. Gera PDF consolidado da tribo
8. Envia para o líder do IVV

### **Administrador IVV:**
1. Login no sistema
2. Acessa Dashboard geral
3. Visualiza todas as tribos
4. Acessa "Painel IVV"
5. Seleciona o mês
6. Gera PDF Geral com todas as tribos
7. Relatório pronto para envio ao instituto

---

## 🎨 **PÁGINAS DO SISTEMA**

| Rota | Acesso | Descrição |
|------|--------|-----------|
| `/login` | Público | Tela de login |
| `/dashboard` | Todos | Dashboard principal |
| `/gc/:id` | GC Leader, Admin | Detalhes e relatório do GC |
| `/tribe/:id` | Tribe Leader, Admin | Gestão da tribo |
| `/reports` | Todos | Histórico de relatórios |
| `/ivv` | IVV Admin | Painel administrativo |
| `/admin` | IVV Admin | Popular banco de dados |

---

## 🔒 **SEGURANÇA**

- ✅ Autenticação via Firebase Auth
- ✅ Tokens JWT validados no backend
- ✅ Regras de permissão por papel
- ✅ Rotas protegidas no frontend e backend
- ✅ Validação de uploads (tipo e tamanho)
- ✅ CORS configurado
- ✅ Variáveis de ambiente para credenciais

---

## 📦 **DEPENDÊNCIAS PRINCIPAIS**

### **Backend:**
- express - Framework web
- firebase-admin - SDK Firebase
- pdfkit - Geração de PDFs
- multer - Upload de arquivos
- cors - Proteção CORS
- dotenv - Variáveis de ambiente
- axios - Download de imagens para PDF

### **Frontend:**
- vue 3 - Framework JavaScript
- vite - Build tool
- vue-router - Roteamento
- pinia - Gerenciamento de estado
- axios - Requisições HTTP
- firebase - SDK Web
- tailwindcss - Framework CSS

---

## 🎯 **PRÓXIMAS MELHORIAS (OPCIONAL)**

- [ ] Exportação para Excel/CSV
- [ ] Gráficos de evolução mensal
- [ ] Notificações por e-mail
- [ ] Sistema de lembretes automáticos
- [ ] App mobile com React Native
- [ ] Tema escuro
- [ ] Múltiplos idiomas
- [ ] Auditoria de ações
- [ ] Backup automático

---

## 🐛 **TROUBLESHOOTING**

### **Erro: "Token inválido"**
- Verifique se o `.env` do backend está configurado corretamente
- Reinstale o frontend: `npm install firebase`
- Faça logout e login novamente

### **Erro: Upload falha**
- Verifique se o Firebase Storage está ativado
- Verifique o plano (precisa do Blaze para Storage)
- Verifique o tamanho do arquivo (máx 10MB)

### **Erro: PDF não gera**
- Instale: `npm install pdfkit`
- Verifique se as URLs dos arquivos são públicas
- Verifique logs do backend

---

## 📞 **SUPORTE**

Sistema desenvolvido para o Instituto de Visão e Valores (IVV).

**Tecnologias:** Vue 3, Node.js, Firebase, TailwindCSS, PDFKit

---

## ✅ **STATUS DO PROJETO**

🎉 **SISTEMA 100% FUNCIONAL E PRONTO PARA USO!**

- ✅ Backend completo
- ✅ Frontend completo
- ✅ Autenticação
- ✅ Upload de arquivos
- ✅ Geração de PDFs com comprovantes
- ✅ Histórico de relatórios
- ✅ Gestão de permissões
- ✅ Dashboard avançado

**Data de Conclusão:** Janeiro 2025
