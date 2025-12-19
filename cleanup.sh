#!/bin/bash

# Script de Limpeza do Sistema IVV
# Remove arquivos desnecessários e organiza o projeto

echo "🧹 Iniciando limpeza do projeto..."

# Backend
echo "📦 Limpando Backend..."
cd backend

# Remover rotas duplicadas
rm -f src/routes/report.routes.js
rm -f src/routes/ivv-report.routes.js
rm -f src/routes/reports-clean.routes.js
rm -f src/routes/report-test.routes.js
rm -f src/routes/REPORT-ROUTES-NEW.js

# Remover controllers duplicados
rm -f src/controllers/upload.controller.new.js

# Remover middleware antigo
rm -rf src/middleware/

# Remover documentação temporária
rm -f MIDDLEWARE-FIX.md
rm -f CLEANUP-BACKEND.md

echo "✅ Backend limpo!"

# Frontend
echo "📦 Limpando Frontend..."
cd ../frontend

# Remover documentação temporária
rm -f DASHBOARD-FIX.md
rm -f ROTAS-FIX-NEEDED.md
rm -f TRIBE-FIX-NEEDED.md
rm -f IVV-VIEW-COMPLETO.md
rm -f CLEANUP-FRONTEND.md

echo "✅ Frontend limpo!"

cd ..

echo ""
echo "✨ Limpeza concluída!"
echo ""
echo "📝 Arquivos removidos:"
echo "  - 7 arquivos do backend"
echo "  - 5 arquivos do frontend"
echo ""
echo "🚀 Projeto pronto para produção!"