const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Validar variáveis de ambiente essenciais
const requiredEnvVars = ['FIREBASE_PROJECT_ID', 'FIREBASE_PRIVATE_KEY', 'FIREBASE_CLIENT_EMAIL'];
const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  console.error('❌ Variáveis de ambiente faltando:', missingVars);
  console.error('⚠️  Configure o arquivo .env antes de iniciar o servidor');
  process.exit(1);
}

console.log('✅ Variáveis de ambiente validadas');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Importar rotas (estão em src/routes/)
const authRoutes = require('./routes/auth.routes');
const gcRoutes = require('./routes/gc.routes');
const tribeRoutes = require('./routes/tribe.routes');
const reportRoutes = require('./routes/reports-simple.routes'); // SEM MIDDLEWARE
const uploadRoutes = require('./routes/upload.routes');
const membersRoutes = require('./routes/members');
const attendanceRoutes = require('./routes/attendance');
const eventsRoutes = require('./routes/events');
const visitorsRoutes = require('./routes/visitors');
const dashboardRoutes = require('./routes/dashboard');
const announcementsRoutes = require('./routes/announcements');
const volunteerRoutes = require('./routes/volunteer');

console.log('✅ Todas as rotas importadas com sucesso!');

// REGISTRAR TODAS AS ROTAS
app.use('/api/auth', authRoutes);
app.use('/api/gcs', gcRoutes);
app.use('/api/tribes', tribeRoutes);
app.use('/api/reports', reportRoutes); // Usando reports-clean.routes.js
app.use('/api/upload', uploadRoutes);
app.use('/api/members', membersRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/visitors', visitorsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/announcements', announcementsRoutes);
app.use('/api/volunteer', volunteerRoutes);

console.log('✅ Todas as rotas registradas com sucesso!');

// Health check
app.get('/', (req, res) => {
  res.json({
    message: 'API IVV Online',
    status: 'ok',
    timestamp: new Date().toISOString(),
    routes: ['auth', 'gcs', 'tribes', 'reports', 'upload', 'members', 'attendance', 'events', 'visitors', 'dashboard', 'announcements', 'volunteer']
  });
});

// Error handler global
app.use((err, req, res, next) => {
  console.error('❌ Erro global:', err);
  res.status(500).json({
    error: 'Erro interno do servidor',
    message: err.message,
    path: req.path
  });
});

// 404 handler
app.use((req, res) => {
  console.log(`❌ 404 - Rota não encontrada: ${req.method} ${req.path}`);
  res.status(404).json({ error: 'Rota não encontrada', path: req.path });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`\n🚀 Servidor rodando na porta ${PORT}`);
  console.log('✅ Rotas: /api/auth, /api/gcs, /api/tribes, /api/reports, /api/upload, /api/members, /api/attendance, /api/events, /api/visitors\n');
});

module.exports = app;
