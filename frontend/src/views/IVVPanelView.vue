<template>
  <div class="min-h-screen bg-gray-50">
    <header class="bg-white shadow">
      <div class="max-w-7xl mx-auto px-4 py-4">
        <h1 class="text-2xl font-bold text-gray-900">Painel IVV</h1>
        <p class="text-sm text-gray-500">Administração Geral</p>
      </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 py-8">
      <!-- Seletor de Mês -->
      <div class="card mb-6">
        <label class="block text-sm font-medium text-gray-700 mb-2">Mês de Referência</label>
        <input
          v-model="selectedMonth"
          type="month"
          class="input-field max-w-xs"
        />
      </div>

      <!-- Cards de Ações -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- PDF Geral -->
        <div class="card bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-200">
          <div class="flex items-start gap-4">
            <div class="text-5xl">📄</div>
            <div class="flex-1">
              <h2 class="text-xl font-bold text-gray-900 mb-2">Relatório PDF Geral</h2>
              <p class="text-sm text-gray-600 mb-4">
                Gera um PDF consolidado com o resumo de todas as tribos e GCs do mês selecionado.
              </p>
              <ul class="text-xs text-gray-600 mb-4 space-y-1">
                <li>✓ Resumo executivo</li>
                <li>✓ Totalizadores por tribo</li>
                <li>✓ Total geral arrecadado</li>
                <li>✓ Estatísticas de envio</li>
              </ul>
              <button
                @click="generateIVVPDF"
                :disabled="loading"
                class="btn-primary w-full"
              >
                {{ loading ? 'Gerando...' : '📄 Gerar PDF Geral' }}
              </button>
            </div>
          </div>
        </div>

        <!-- ZIP de Comprovantes -->
        <div class="card bg-gradient-to-br from-green-50 to-green-100 border-2 border-green-200">
          <div class="flex items-start gap-4">
            <div class="text-5xl">📦</div>
            <div class="flex-1">
              <h2 class="text-xl font-bold text-gray-900 mb-2">Pacote de Comprovantes</h2>
              <p class="text-sm text-gray-600 mb-4">
                Baixa um arquivo ZIP com todos os comprovantes originais enviados no mês.
              </p>
              <ul class="text-xs text-gray-600 mb-4 space-y-1">
                <li>✓ Todos os PDFs e imagens</li>
                <li>✓ Organizados por tribo e GC</li>
                <li>✓ Relatórios individuais inclusos</li>
                <li>✓ Nomenclatura padronizada</li>
              </ul>
              <button
                @click="downloadZIP"
                :disabled="loading"
                class="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg w-full transition-colors disabled:opacity-50"
              >
                {{ loading ? 'Preparando...' : '📦 Baixar ZIP' }}
              </button>
            </div>
          </div>
        </div>

        <!-- Exportar Excel -->
        <div class="card bg-gradient-to-br from-purple-50 to-purple-100 border-2 border-purple-200">
          <div class="flex items-start gap-4">
            <div class="text-5xl">📊</div>
            <div class="flex-1">
              <h2 class="text-xl font-bold text-gray-900 mb-2">Planilha Excel</h2>
              <p class="text-sm text-gray-600 mb-4">
                Exporta uma planilha com todos os valores detalhados por GC e tribo.
              </p>
              <ul class="text-xs text-gray-600 mb-4 space-y-1">
                <li>✓ Valores por GC</li>
                <li>✓ Totalizadores por tribo</li>
                <li>✓ Status de envio</li>
                <li>✓ Formato CSV/Excel</li>
              </ul>
              <button
                @click="exportExcel"
                :disabled="loading"
                class="bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-4 rounded-lg w-full transition-colors disabled:opacity-50"
              >
                📊 Exportar Excel
              </button>
            </div>
          </div>
        </div>

        <!-- Gestão de Usuários -->
        <div class="card bg-gradient-to-br from-orange-50 to-orange-100 border-2 border-orange-200">
          <div class="flex items-start gap-4">
            <div class="text-5xl">�</div>
            <div class="flex-1">
              <h2 class="text-xl font-bold text-gray-900 mb-2">Gestão de Usuários</h2>
              <p class="text-sm text-gray-600 mb-4">
                Gerenciar líderes de GC, tribos e permissões de acesso ao sistema.
              </p>
              <ul class="text-xs text-gray-600 mb-4 space-y-1">
                <li>✓ Criar novos usuários</li>
                <li>✓ Definir permissões</li>
                <li>✓ Associar GCs e tribos</li>
                <li>✓ Desativar acessos</li>
              </ul>
              <button
                @click="$router.push('/admin')"
                class="bg-orange-600 hover:bg-orange-700 text-white font-medium py-2 px-4 rounded-lg w-full transition-colors"
              >
                👥 Gerenciar Usuários
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Informações Adicionais -->
      <div class="card mt-6">
        <h3 class="font-semibold text-gray-900 mb-3">ℹ️ Informações</h3>
        <div class="text-sm text-gray-600 space-y-2">
          <p>• Os relatórios são gerados com base no mês selecionado acima.</p>
          <p>• PDFs incluem apenas relatórios com status "Enviado" ou "Aprovado".</p>
          <p>• O ZIP contém todos os comprovantes originais organizados por estrutura.</p>
          <p>• Use a exportação Excel para análises detalhadas e auditoria.</p>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'

const authStore = useAuthStore()
const loading = ref(false)
const selectedMonth = ref(getCurrentMonthValue())

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

function getCurrentMonthValue() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

async function generateIVVPDF() {
  loading.value = true
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const response = await axios.get(
      `${API_URL}/reports/ivv/pdf`,
      {
        headers,
        params: { month: selectedMonth.value },
        responseType: 'blob'
      }
    )

    // Criar link de download
    const blob = new Blob([response.data], { type: 'application/pdf' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `Relatorio_IVV_${selectedMonth.value}.pdf`
    link.click()
    window.URL.revokeObjectURL(url)

    alert('✅ PDF gerado com sucesso!')
  } catch (error) {
    alert('❌ Erro ao gerar PDF: ' + error.message)
  } finally {
    loading.value = false
  }
}

async function downloadZIP() {
  loading.value = true
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const response = await axios.get(
      `${API_URL}/reports/ivv/zip`,
      {
        headers,
        params: { month: selectedMonth.value },
        responseType: 'blob'
      }
    )

    // Criar link de download
    const blob = new Blob([response.data], { type: 'application/zip' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `Comprovantes_IVV_${selectedMonth.value}.zip`
    link.click()
    window.URL.revokeObjectURL(url)

    alert('✅ ZIP baixado com sucesso!')
  } catch (error) {
    alert('❌ Erro ao baixar ZIP: ' + error.message)
  } finally {
    loading.value = false
  }
}

async function exportExcel() {
  alert('📊 Exportação Excel em desenvolvimento...')
}
</script>
