# Frontend - Sistema IVV

Interface web em Vue.js 3 + TailwindCSS para o Sistema de Envio de Comprovantes IVV.

## 📦 Instalação

```bash
npm install
```

## ⚙️ Configuração

Crie um arquivo `.env` na raiz do frontend:

```env
VITE_API_URL=http://localhost:3000/api
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-domain
VITE_FIREBASE_PROJECT_ID=your-project-id
```

## 🚀 Execução

### Desenvolvimento
```bash
npm run dev
```
Acesse: http://localhost:5173

### Build de Produção
```bash
npm run build
```

### Preview da Build
```bash
npm run preview
```

## 📂 Estrutura

```
frontend/
├── src/
│   ├── assets/         # Estilos e recursos
│   ├── components/     # Componentes reutilizáveis
│   ├── views/          # Páginas/Views
│   ├── router/         # Configuração de rotas
│   ├── stores/         # Estado global (Pinia)
│   ├── services/       # Serviços de API
│   ├── utils/          # Funções utilitárias
│   ├── App.vue         # Componente raiz
│   └── main.js         # Entry point
├── public/             # Arquivos públicos
├── index.html
├── vite.config.js
├── tailwind.config.js
└── package.json
```

## 🎨 Tecnologias

- **Vue 3** - Framework progressivo
- **Vue Router** - Roteamento
- **Pinia** - Gerenciamento de estado
- **TailwindCSS** - Framework CSS utilitário
- **Axios** - Cliente HTTP
- **Vite** - Build tool e dev server

## 🛣️ Rotas

- `/login` - Página de login
- `/dashboard` - Dashboard principal
- `/gc/:id` - Detalhes do GC
- `/tribe/:id` - Detalhes da Tribo
- `/reports` - Histórico de relatórios
- `/ivv` - Painel administrativo IVV

## 🔐 Autenticação

O sistema usa guards de navegação para proteger rotas:

- Rotas públicas: Login
- Rotas protegidas: Todas as demais (requerem autenticação)
- Rotas por papel: Algumas requerem papéis específicos (tribe_leader, ivv_admin)

## 🎨 Componentes Principais

- `FileUpload.vue` - Upload de comprovantes
- Views de Login, Dashboard, GC, Tribo, Relatórios e IVV

## 📱 Responsividade

Interface totalmente responsiva com TailwindCSS, otimizada para:
- Desktop
- Tablet
- Mobile
