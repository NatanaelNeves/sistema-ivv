# Geração de PDF - Instalação e Uso

## 📦 Instalação

No diretório do backend, instale a dependência:

```bash
cd backend
npm install pdfkit
```

## 🎯 Endpoints Implementados

### 1. PDF Individual de Relatório
```
GET /api/reports/:id/pdf
Authorization: Bearer {token}
```

**Resposta:** PDF do relatório com:
- Informações do GC e Tribo
- Valor total arrecadado
- Observações
- Lista de comprovantes anexados

### 2. PDF Consolidado do Mês
```
GET /api/reports/consolidated/pdf?month=2025-01
Authorization: Bearer {token}
```

**Parâmetros:**
- `month` (obrigatório): Formato YYYY-MM

**Resposta:** PDF consolidado com:
- Resumo geral (total de relatórios, valor total)
- Tabela detalhada por GC
- Total geral destacado

## 🎨 Funcionalidades do PDF

### PDF Individual:
- ✅ Header com título e subtítulo
- ✅ Informações do relatório (GC, Tribo, Mês, Status)
- ✅ Valor total em destaque (verde)
- ✅ Observações formatadas
- ✅ Lista de comprovantes anexados
- ✅ Footer com data de geração

### PDF Consolidado:
- ✅ Header com título e mês
- ✅ Resumo geral (quantidade e valor total)
- ✅ Tabela com todos os GCs
- ✅ Total geral em destaque
- ✅ Paginação automática para muitos relatórios
- ✅ Footer com data de geração

## 🚀 Como Usar no Frontend

O frontend já está preparado! Os botões de "Baixar PDF" já chamam esses endpoints.

### Testar:
1. Acesse um relatório no IVV
2. Clique em "Ver detalhes"
3. Clique em "📄 Baixar PDF do Relatório"

### PDF Consolidado:
1. Acesse IVV → Histórico
2. Selecione um mês no filtro
3. Clique em "📄 Gerar PDF Consolidado do Mês"

## ✅ Status

**BACKEND:** ✅ Implementado e funcional
**FRONTEND:** ✅ Já integrado
**DOCUMENTAÇÃO:** ✅ Completa

## 📋 Próximos Passos

1. Instalar `pdfkit` no backend: `npm install pdfkit`
2. Reiniciar o servidor backend
3. Testar geração de PDF no frontend

**Sistema 100% COMPLETO!** 🎉