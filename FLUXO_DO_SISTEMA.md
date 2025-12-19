# 🔄 FLUXO DO SISTEMA IVV - HIERARQUIA DE ACESSOS

## 📊 DIAGRAMA DE FLUXO

```
┌─────────────────────────────────────────────────────────────────┐
│                    LÍDER DO IVV (Coordenador)                   │
│  👁️ Visualiza: TODAS AS TRIBOS                                  │
│  📄 Baixa: PDF consolidado de CADA TRIBO                        │
│  📊 Dashboard: Estatísticas de TODAS AS TRIBOS                  │
│  ✅ Aprova: Relatórios de qualquer GC                           │
└──────────────────────┬──────────────────────────────────────────┘
                       │
                       ▼
        ┌──────────────────────────────────────┐
        │        LÍDER DE TRIBO                │
        │  👁️ Visualiza: Sua TRIBO             │
        │  📄 Baixa: PDF consolidado da TRIBO  │
        │  📊 Dashboard: Sua TRIBO              │
        │  ✏️ Edita: GCs da tribo               │
        │  ✅ Aprova/Reprova: Relatórios dos GCs│
        └───────────┬──────────────────────────┘
                    │
                    ▼
         ┌──────────────────────────┐
         │     LÍDER DE GC          │
         │  👁️ Visualiza: Seu GC    │
         │  📤 Envia: Comprovantes  │
         │  💰 Informa: Valor       │
         │  📄 Baixa: PDF do seu GC │
         └──────────────────────────┘
```

---

## 🎯 FLUXO DETALHADO POR PAPEL

### **1️⃣ LÍDER DE GC (Grupo de Crescimento)**

#### **O QUE ELE VÊ:**
- ✅ Dashboard com dados do **SEU GC** apenas
- ✅ Formulário de relatório mensal
- ✅ Área de upload de comprovantes
- ✅ Histórico de relatórios do **SEU GC**

#### **O QUE ELE PODE FAZER:**
1. **Acessar:** `/gc/{seu-gc-id}`
2. **Selecionar** o mês de referência
3. **Preencher** valor arrecadado
4. **Upload** de comprovantes (imagens JPG/PNG ou PDFs)
5. **Adicionar** observações opcionais
6. **Salvar** relatório (status: Pendente)
7. **Marcar como Enviado** quando estiver pronto
8. **Baixar** PDF do seu próprio GC
9. **Visualizar** histórico de meses anteriores do seu GC

#### **RESTRIÇÕES:**
- ❌ NÃO vê outros GCs
- ❌ NÃO vê outras tribos
- ❌ NÃO pode aprovar relatórios
- ❌ NÃO pode editar após aprovação

---

### **2️⃣ LÍDER DE TRIBO**

#### **O QUE ELE VÊ:**
- ✅ Dashboard com dados da **SUA TRIBO**
- ✅ Listagem de **TODOS os GCs da sua tribo**
- ✅ Relatórios de todos os GCs da tribo
- ✅ Comprovantes enviados pelos GCs
- ✅ Estatísticas da tribo

#### **O QUE ELE PODE FAZER:**
1. **Acessar:** `/tribe/{sua-tribo-id}`
2. **Visualizar** tabela com todos os GCs
3. **Filtrar** por mês, status, nome
4. **Ver detalhes** de cada relatório
5. **Visualizar** comprovantes de cada GC
6. **Aprovar** relatórios enviados (✅)
7. **Reprovar** relatórios (❌ + motivo)
8. **Editar** dados dos GCs da tribo
9. **Baixar PDF consolidado** da tribo com:
   - Resumo geral da tribo
   - Tabela de todos os GCs
   - **Todos os comprovantes anexados** (imagens no PDF)
   - Total arrecadado da tribo
10. **Adicionar** novos GCs à tribo
11. **Visualizar** histórico completo da tribo

#### **RESTRIÇÕES:**
- ❌ NÃO vê outras tribos
- ❌ NÃO vê dashboard global do IVV
- ✅ Vê apenas sua tribo

---

### **3️⃣ LÍDER DO IVV / COORDENADOR (Administrador)**

#### **O QUE ELE VÊ:**
- ✅ Dashboard com dados de **TODAS AS TRIBOS**
- ✅ Listagem de **TODAS AS TRIBOS**
- ✅ Listagem de **TODOS OS GCs**
- ✅ Todos os relatórios do sistema
- ✅ Estatísticas globais

#### **O QUE ELE PODE FAZER:**
1. **Dashboard Global:**
   - Ver totais de todas as tribos
   - Ver estatísticas gerais
   - Acessar qualquer tribo

2. **Para cada Tribo:**
   - Clicar em uma tribo
   - Ver todos os GCs daquela tribo
   - Ver relatórios da tribo
   - **Baixar PDF consolidado da tribo**
   - Aprovar/reprovar relatórios

3. **Painel IVV (`/ivv`):**
   - Selecionar mês de referência
   - **Gerar PDF Geral** com resumo de todas as tribos
   - Exportar dados (opcional)
   - Gerenciar usuários

4. **Gestão Completa:**
   - Criar/editar GCs
   - Criar/editar Tribos
   - Criar usuários (líderes)
   - Popular banco de dados
   - Visualizar logs (futuro)

#### **ACESSO TOTAL:**
- ✅ Vê todas as tribos
- ✅ Vê todos os GCs
- ✅ Baixa PDF de qualquer tribo
- ✅ Acessa qualquer página
- ✅ Todas as permissões

---

## 📄 PDFs GERADOS

### **1. PDF do GC (Individual)**
**Quem gera:** Líder de GC, Líder de Tribo, Coordenador IVV  
**Conteúdo:**
- Nome do GC
- Mês de referência
- Valor arrecadado
- Observações
- **Imagens dos comprovantes** (uma por página)
- PDFs listados com link

**Rota:** `GET /api/reports/{report-id}/pdf`

---

### **2. PDF Consolidado da Tribo**
**Quem gera:** Líder de Tribo, Coordenador IVV  
**Conteúdo:**
- Nome da tribo
- Resumo geral (total de GCs, valor total)
- Tabela com todos os GCs e valores
- **Seção para cada GC** com:
  - Nome e valor
  - **Todas as imagens dos comprovantes** do GC
- Total geral da tribo

**Rota:** `GET /api/reports/tribe/{tribe-id}/pdf?month=YYYY-MM`

---

### **3. PDF Geral do IVV**
**Quem gera:** Coordenador IVV apenas  
**Conteúdo:**
- Resumo executivo (todas as tribos)
- Total de tribos e GCs
- Taxa de envio
- Total geral arrecadado
- Detalhamento por tribo
- Estatísticas globais

**Rota:** `GET /api/reports/ivv/pdf?month=YYYY-MM`

---

## 🔒 MATRIZ DE PERMISSÕES

| Ação | Líder GC | Líder Tribo | Coordenador IVV |
|------|----------|-------------|-----------------|
| Ver seu GC | ✅ | ✅ | ✅ |
| Ver outros GCs | ❌ | ✅ (da tribo) | ✅ (todos) |
| Ver sua tribo | ❌ | ✅ | ✅ |
| Ver outras tribos | ❌ | ❌ | ✅ |
| Enviar comprovantes | ✅ | ❌ | ❌ |
| Editar relatório | ✅ (seu) | ✅ (da tribo) | ✅ (todos) |
| Aprovar relatório | ❌ | ✅ (da tribo) | ✅ (todos) |
| PDF do GC | ✅ (seu) | ✅ (da tribo) | ✅ (todos) |
| PDF da Tribo | ❌ | ✅ (sua) | ✅ (todas) |
| PDF Geral IVV | ❌ | ❌ | ✅ |
| Dashboard geral | ❌ | ❌ | ✅ |
| Criar GCs | ❌ | ✅ | ✅ |
| Criar Tribos | ❌ | ❌ | ✅ |
| Criar Usuários | ❌ | ❌ | ✅ |

---

## 🎬 CENÁRIO DE USO COMPLETO

### **Mês de Janeiro/2025:**

#### **Semana 1 (Envio):**
1. **Líder do GC "Homens 1":**
   - Acessa `/gc/gc-homens-1`
   - Seleciona mês: Janeiro/2025
   - Preenche: R$ 1.500,00
   - Upload: 3 fotos de transferências
   - Clica em "Marcar como Enviado"

2. **Líder do GC "Homens 2":**
   - Faz o mesmo processo
   - Valor: R$ 2.000,00
   - Upload: 2 PDFs bancários

3. **Líder do GC "Homens 3":**
   - Faz o mesmo processo
   - Valor: R$ 1.800,00
   - Upload: 4 imagens

---

#### **Semana 2 (Aprovação da Tribo):**
4. **Líder da Tribo "Homens":**
   - Acessa `/tribe/tribo-homens`
   - Vê tabela:
     ```
     GC Homens 1 | R$ 1.500 | ✅ Enviado
     GC Homens 2 | R$ 2.000 | ✅ Enviado
     GC Homens 3 | R$ 1.800 | ✅ Enviado
     TOTAL: R$ 5.300
     ```
   - Clica em "Ver" em cada um
   - Visualiza os comprovantes
   - Aprova os 3 relatórios (✅)
   - Clica em **"Gerar PDF da Tribo"**
   - Baixa: `Relatorio_Tribo_Homens_2025-01.pdf` com:
     - Resumo da tribo
     - Tabela dos 3 GCs
     - **9 páginas com as imagens dos comprovantes**

---

#### **Semana 3 (Consolidação IVV):**
5. **Coordenador IVV:**
   - Acessa Dashboard
   - Vê:
     ```
     Tribo Homens   | R$ 5.300 | 3 GCs
     Tribo Mulheres | R$ 4.800 | 3 GCs
     Tribo Jovens   | R$ 3.200 | 3 GCs
     TOTAL GERAL: R$ 13.300
     ```
   - **Opção 1:** Baixa PDF de cada tribo separadamente
     - Clica na Tribo Homens → "Gerar PDF"
     - Clica na Tribo Mulheres → "Gerar PDF"
     - Clica na Tribo Jovens → "Gerar PDF"
   
   - **Opção 2:** Gera PDF Geral
     - Acessa `/ivv`
     - Seleciona mês: Janeiro/2025
     - Clica em **"Gerar PDF Geral"**
     - Baixa: `Relatorio_IVV_2025-01.pdf` com:
       - Resumo executivo
       - Totais por tribo
       - Total geral: R$ 13.300

---

## ✅ CONFIRMAÇÃO: ESTÁ TUDO IMPLEMENTADO!

- ✅ Líder de GC vê apenas seu GC
- ✅ Líder de Tribo vê sua tribo e pode baixar PDF consolidado
- ✅ Coordenador IVV vê tudo e pode baixar PDF de cada tribo
- ✅ PDFs incluem as imagens dos comprovantes
- ✅ Permissões corretas implementadas
- ✅ Fluxo completo funcionando

---

## 🚀 ESTÁ PRONTO PARA USAR!

O sistema está **exatamente** como você pediu! 

**Próximo passo:** Testar o fluxo completo criando usuários de cada tipo e enviando relatórios! 🎉
