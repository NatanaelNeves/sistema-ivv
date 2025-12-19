# 🚀 GUIA COMPLETO DE IMPLANTAÇÃO EM PRODUÇÃO

## 📋 Checklist Pré-Deploy

### ✅ Backend
- [ ] `.env` configurado com credenciais reais
- [ ] `pdfkit` instalado
- [ ] Firebase Admin SDK configurado
- [ ] Regras do Firestore aplicadas
- [ ] Regras do Storage aplicadas
- [ ] Índices do Firestore criados
- [ ] Testes básicos executados

### ✅ Frontend
- [ ] `.env` configurado com URLs de produção
- [ ] Firebase Client configurado
- [ ] Build de produção testado (`npm run build`)
- [ ] Variáveis de ambiente validadas

---

## 🔧 PASSO 1: Configurar Firebase

### 1.1 Criar Projeto Firebase
1. Acesse https://console.firebase.google.com
2. Clique em "Adicionar projeto"
3. Nome: `sistema-ivv-producao`
4. Ative Google Analytics (opcional)
5. Clique em "Criar projeto"

### 1.2 Ativar Firestore
1. No menu lateral, vá em "Firestore Database"
2. Clique em "Criar banco de dados"
3. Modo: **Produção**
4. Localização: `southamerica-east1` (São Paulo)
5. Clique em "Ativar"

### 1.3 Aplicar Regras do Firestore
```bash
cd backend
firebase deploy --only firestore:rules
```

Ou copiar manualmente de `firestore.rules` para o console.

### 1.4 Criar Índices
```bash
firebase deploy --only firestore:indexes
```

Índices necessários:
- `reports`: `[month ASC, status ASC, created_at DESC]`
- `attendance`: `[event_id ASC, date DESC]`
- `members`: `[gc_id ASC, active ASC]`

### 1.5 Ativar Authentication
1. Menu lateral > Authentication
2. Clique em "Começar"
3. Método: "E-mail/senha"
4. Ativar "E-mail/senha"
5. Salvar

### 1.6 Ativar Storage
1. Menu lateral > Storage
2. Clique em "Começar"
3. Modo: **Produção**
4. Localização: `southamerica-east1`
5. Aplicar regras do `storage.rules`

### 1.7 Obter Credenciais

**Backend (Admin SDK):**
1. Configurações > Contas de serviço
2. Gerar nova chave privada
3. Salvar JSON (NÃO COMMITAR!)
4. Extrair para `.env`:
   ```env
   FIREBASE_PROJECT_ID=sistema-ivv-producao
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
   FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@sistema-ivv.iam.gserviceaccount.com
   ```

**Frontend (Client SDK):**
1. Configurações > Geral
2. Suas apps > Adicionar app > Web
3. Registrar app
4. Copiar configuração para `.env`:
   ```env
   VITE_FIREBASE_API_KEY=AIzaSy...
   VITE_FIREBASE_AUTH_DOMAIN=sistema-ivv.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=sistema-ivv-producao
   VITE_FIREBASE_STORAGE_BUCKET=sistema-ivv.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
   VITE_FIREBASE_APP_ID=1:123456:web:abc123
   ```

---

## 🌐 PASSO 2: Deploy no Vercel

### 2.1 Instalar Vercel CLI
```bash
npm install -g vercel
```

### 2.2 Deploy Backend

```bash
cd backend

# Login (primeira vez)
vercel login

# Deploy de teste
vercel

# Deploy em produção
vercel --prod
```

**Configurar Variáveis de Ambiente:**
1. No painel da Vercel, vá em Settings > Environment Variables
2. Adicionar todas as variáveis do `.env`:
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_PRIVATE_KEY` (atenção às quebras de linha!)
   - `FIREBASE_CLIENT_EMAIL`
   - `PORT=3000`

3. Adicionar `vercel.json` no backend:
```json
{
  "version": 2,
  "builds": [
    {
      "src": "src/server.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "src/server.js"
    }
  ]
}
```

### 2.3 Deploy Frontend

```bash
cd frontend

# Atualizar .env com URL do backend
VITE_API_URL=https://sistema-ivv-backend.vercel.app/api

# Deploy
vercel --prod
```

**Configurar Variáveis de Ambiente:**
1. Adicionar todas as variáveis `VITE_*` no painel da Vercel

---

## 🔒 PASSO 3: Segurança em Produção

### 3.1 CORS
No backend, atualizar `server.js`:
```javascript
const cors = require('cors');

app.use(cors({
  origin: [
    'https://sistema-ivv.vercel.app',
    'https://seu-dominio-customizado.com'
  ],
  credentials: true
}));
```

### 3.2 Rate Limiting
Instalar e configurar:
```bash
npm install express-rate-limit
```

```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100 // limite de 100 requisições
});

app.use('/api/', limiter);
```

### 3.3 Helmet (Security Headers)
```bash
npm install helmet
```

```javascript
const helmet = require('helmet');
app.use(helmet());
```

### 3.4 Validar Dados
Adicionar validação em todos os endpoints:
```javascript
const { body, validationResult } = require('express-validator');

router.post('/reports',
  authenticate,
  body('month').matches(/^\d{4}-\d{2}$/),
  body('total').isNumeric(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    // ...
  }
);
```

---

## 📊 PASSO 4: Monitoramento

### 4.1 Firebase Console
- Monitorar uso do Firestore
- Verificar autenticações
- Checar uso do Storage

### 4.2 Vercel Analytics
- Ativar Analytics no painel
- Monitorar performance
- Verificar erros

### 4.3 Logs
No backend, adicionar logger:
```bash
npm install winston
```

```javascript
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

// Usar
logger.info('Relatório criado', { reportId, userId });
logger.error('Erro ao gerar PDF', { error: error.message });
```

---

## 🧪 PASSO 5: Testes em Produção

### Checklist de Testes:
- [ ] Login funciona
- [ ] Cadastro funciona
- [ ] Criar GC
- [ ] Criar Tribo
- [ ] Adicionar membro
- [ ] Registrar frequência
- [ ] Enviar relatório IVV
- [ ] Gerar PDF individual
- [ ] Gerar PDF consolidado
- [ ] Upload de arquivos
- [ ] Aprovação de relatórios
- [ ] Dashboard carrega
- [ ] Gráficos funcionam
- [ ] Voluntariado funciona
- [ ] Visitantes funcionam
- [ ] Avisos funcionam

---

## 📱 PASSO 6: Configurar Domínio Customizado

### 6.1 No Vercel
1. Settings > Domains
2. Add Domain
3. Digite: `sistema.suaigreja.com.br`
4. Copiar configurações DNS

### 6.2 No Provedor de DNS
Adicionar registros:
```
Type: CNAME
Name: sistema
Value: cname.vercel-dns.com
```

---

## 🔄 PASSO 7: Backup e Recuperação

### 7.1 Backup Automático do Firestore
1. Firebase Console > Firestore
2. Configurações > Importar/Exportar
3. Configurar backup automático para Cloud Storage

### 7.2 Script de Backup Manual
```bash
#!/bin/bash
gcloud firestore export gs://sistema-ivv-backup/$(date +%Y%m%d)
```

---

## 📈 PASSO 8: Otimizações

### 8.1 Frontend
- [ ] Lazy loading de rotas
- [ ] Compression no Vercel
- [ ] CDN configurado
- [ ] Images otimizadas
- [ ] CSS minificado
- [ ] JS minificado

### 8.2 Backend
- [ ] Compression middleware
- [ ] Caching de queries
- [ ] Conexões reutilizadas
- [ ] Queries otimizadas

---

## 🚨 Troubleshooting Produção

### Erro: CORS
**Solução:** Verificar origem no `cors()` do backend

### Erro: Firebase Admin
**Solução:** Verificar variáveis de ambiente, especialmente `FIREBASE_PRIVATE_KEY`

### Erro: PDF não gera
**Solução:** Verificar se `pdfkit` está no `package.json` do Vercel

### Erro: 500 no deploy
**Solução:** Verificar logs da Vercel: `vercel logs`

---

## ✅ PASSO 9: Go Live!

### Comunicação aos Usuários:
1. Enviar email com:
   - URL do sistema
   - Instruções de cadastro
   - Vídeo tutorial (opcional)
   - Contato para suporte

2. Treinar administradores:
   - Coordenador IVV
   - Líderes de Tribo
   - Líderes de GC

3. Monitorar primeiras 24h:
   - Erros frequentes
   - Dúvidas comuns
   - Performance

---

## 🎉 Sistema em Produção!

**URLs:**
- Frontend: https://sistema-ivv.vercel.app
- Backend: https://sistema-ivv-backend.vercel.app
- Firebase: https://console.firebase.google.com/project/sistema-ivv

**Próximos Passos:**
- Coletar feedback dos usuários
- Implementar melhorias
- Adicionar funcionalidades do roadmap

**Suporte:**
- Documentação: `/DOCUMENTATION.md`
- README: `/README.md`
- Firebase Console para logs e monitoramento