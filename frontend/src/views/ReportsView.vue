<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Header -->
    <header class="bg-white shadow">
      <div class="max-w-7xl mx-auto px-4 py-4">
        <h1 class="text-2xl font-bold text-gray-900">📅 Histórico de Relatórios</h1>
        <p class="text-sm text-gray-500">Consulte relatórios de meses anteriores</p>
      </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 py-8">
      <!-- Filtros -->
      <div class="card mb-6">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Período</label>
            <select v-model="filterPeriod" @change="applyFilters" class="input-field">
              <option value="all">Todos os meses</option>
              <option value="current">Mês atual</option>
              <option value="last3">Últimos 3 meses</option>
              <option value="last6">Últimos 6 meses</option>
              <option value="last12">Último ano</option>
            </select>
          </div>

          <div v-if="userRole !== 'gc_leader'">
            <label class="block text-sm font-medium text-gray-700 mb-2">Tribo</label>
            <select v-model="filterTribe" @change="applyFilters" class="input-field">
              <option value="">Todas</option>
              <option v-for="tribe in tribes" :key="tribe.id" :value="tribe.id">
                {{ tribe.name }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Status</label>
            <select v-model="filterStatus" @change="applyFilters" class="input-field">
              <option value="">Todos</option>
              <option value="pending">Pendentes</option>
              <option value="sent">Enviados</option>
              <option value="approved">Aprovados</option>
              <option value="rejected">Reprovados</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Buscar</label>
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Nome do GC..."
              class="input-field"
              @input="applyFilters"
            />
          </div>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="text-center py-12">
        <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        <p class="mt-4 text-gray-600">Carregando histórico...</p>
      </div>

      <!-- Timeline de Relatórios -->
      <div v-else>
        <!-- Estatísticas -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div class="card bg-gradient-to-br from-blue-500 to-blue-600 text-white">
            <h3 class="text-sm font-medium opacity-90 mb-1">Total de Relatórios</h3>
            <p class="text-3xl font-bold">{{ filteredReports.length }}</p>
          </div>

          <div class="card bg-gradient-to-br from-green-500 to-green-600 text-white">
            <h3 class="text-sm font-medium opacity-90 mb-1">Aprovados</h3>
            <p class="text-3xl font-bold">{{ stats.approved }}</p>
          </div>

          <div class="card bg-gradient-to-br from-yellow-500 to-yellow-600 text-white">
            <h3 class="text-sm font-medium opacity-90 mb-1">Pendentes</h3>
            <p class="text-3xl font-bold">{{ stats.pending }}</p>
          </div>

          <div class="card bg-gradient-to-br from-purple-500 to-purple-600 text-white">
            <h3 class="text-sm font-medium opacity-90 mb-1">Total Arrecadado</h3>
            <p class="text-3xl font-bold">{{ formatCurrency(stats.totalAmount) }}</p>
          </div>
        </div>

        <!-- Lista Agrupada por Mês -->
        <div v-for="(monthReports, month) in groupedReports" :key="month" class="mb-8">
          <div class="card">
            <!-- Cabeçalho do Mês -->
            <div class="flex justify-between items-center mb-4 pb-4 border-b border-gray-200">
              <div>
                <h2 class="text-xl font-bold text-gray-900">{{ formatMonthHeader(month) }}</h2>
                <p class="text-sm text-gray-500">{{ monthReports.length }} relatórios</p>
              </div>
              <div class="text-right">
                <p class="text-sm text-gray-600">Total do mês</p>
                <p class="text-2xl font-bold text-primary-600">
                  {{ formatCurrency(calculateMonthTotal(monthReports)) }}
                </p>
              </div>
            </div>

            <!-- Tabela de Relatórios -->
            <div class="overflow-x-auto">
              <table class="w-full">
                <thead class="bg-gray-50 border-b">
                  <tr>
                    <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">GC</th>
                    <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tribo</th>
                    <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Valor</th>
                    <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Data Envio</th>
                    <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Ações</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-200">
                  <tr
                    v-for="report in monthReports"
                    :key="report.id"
                    class="hover:bg-gray-50 transition-colors"
                  >
                    <td class="px-4 py-3">
                      <div class="font-medium text-gray-900">{{ report.gcName }}</div>
                    </td>
                    <td class="px-4 py-3 text-gray-600 text-sm">{{ report.tribeName }}</td>
                    <td class="px-4 py-3 text-center font-semibold text-gray-900">
                      {{ formatCurrency(report.total) }}
                    </td>
                    <td class="px-4 py-3 text-center text-sm text-gray-600">
                      {{ formatDate(report.created_at) }}
                    </td>
                    <td class="px-4 py-3 text-center">
                      <span :class="getStatusClass(report.status)" class="px-2 py-1 rounded-full text-xs font-medium">
                        {{ getStatusLabel(report.status) }}
                      </span>
                    </td>
                    <td class="px-4 py-3 text-right">
                      <button
                        @click="viewReport(report)"
                        class="text-primary-600 hover:text-primary-800 text-sm font-medium"
                      >
                        Ver detalhes
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Estado vazio -->
        <div v-if="filteredReports.length === 0" class="card text-center py-12">
          <div class="text-6xl mb-4">📭</div>
          <h3 class="text-lg font-medium text-gray-900 mb-2">Nenhum relatório encontrado</h3>
          <p class="text-gray-500">Ajuste os filtros ou aguarde novos envios</p>
        </div>
      </div>
    </main>

    <!-- Modal de Detalhes -->
    <div
      v-if="selectedReport"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click="selectedReport = null"
    >
      <div class="card max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto" @click.stop>
        <div class="flex justify-between items-center mb-4">
          <h3 class="text-xl font-bold text-gray-900">{{ selectedReport.gcName }}</h3>
          <button @click="selectedReport = null" class="text-gray-400 hover:text-gray-600 text-2xl">×</button>
        </div>

        <div class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="text-sm font-medium text-gray-700">Mês:</label>
              <p class="text-gray-900">{{ formatMonthHeader(selectedReport.month) }}</p>
            </div>
            <div>
              <label class="text-sm font-medium text-gray-700">Status:</label>
              <p>
                <span :class="getStatusClass(selectedReport.status)" class="px-2 py-1 rounded-full text-xs font-medium">
                  {{ getStatusLabel(selectedReport.status) }}
                </span>
              </p>
            </div>
          </div>

          <div>
            <label class="text-sm font-medium text-gray-700">Valor Total:</label>
            <p class="text-3xl font-bold text-primary-600">{{ formatCurrency(selectedReport.total) }}</p>
          </div>

          <div v-if="selectedReport.observations">
            <label class="text-sm font-medium text-gray-700">Observações:</label>
            <p class="text-gray-900 bg-gray-50 p-3 rounded">{{ selectedReport.observations }}</p>
          </div>

          <div>
            <label class="text-sm font-medium text-gray-700 mb-2 block">
              Comprovantes ({{ selectedReport.files?.length || 0 }}):
            </label>
            <div class="grid grid-cols-2 gap-3">
              <a
                v-for="(file, index) in selectedReport.files"
                :key="index"
                :href="file.url"
                target="_blank"
                class="flex items-center gap-2 p-3 bg-gray-50 hover:bg-gray-100 rounded border"
              >
                <span class="text-2xl">{{ file.mimetype?.includes('pdf') ? '📄' : '🖼️' }}</span>
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-medium text-gray-900 truncate">{{ file.name }}</p>
                  <p class="text-xs text-gray-500">{{ formatFileSize(file.size) }}</p>
                </div>
              </a>
            </div>
          </div>

          <div class="flex gap-3 pt-4 border-t">
            <button
              @click="downloadReportPDF(selectedReport)"
              class="btn-primary flex-1"
            >
              📄 Baixar PDF
            </button>
            <button
              @click="selectedReport = null"
              class="btn-secondary flex-1"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'

const authStore = useAuthStore()

const loading = ref(true)
const reports = ref([])
const gcs = ref([])
const tribes = ref([])
const selectedReport = ref(null)

const filterPeriod = ref('last6')
const filterTribe = ref('')
const filterStatus = ref('')
const searchQuery = ref('')

const userRole = computed(() => authStore.userRole)

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const filteredReports = computed(() => {
  let filtered = reports.value

  // Filtrar por período
  if (filterPeriod.value !== 'all') {
    const now = new Date()
    const monthsAgo = {
      'current': 0,
      'last3': 3,
      'last6': 6,
      'last12': 12
    }[filterPeriod.value]

    const cutoffDate = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1)
    filtered = filtered.filter(r => new Date(r.month) >= cutoffDate)
  }

  // Filtrar por tribo
  if (filterTribe.value) {
    filtered = filtered.filter(r => r.tribe_id === filterTribe.value)
  }

  // Filtrar por status
  if (filterStatus.value) {
    filtered = filtered.filter(r => r.status === filterStatus.value)
  }

  // Filtrar por busca
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(r =>
      r.gcName?.toLowerCase().includes(query)
    )
  }

  return filtered
})

const groupedReports = computed(() => {
  const grouped = {}
  
  filteredReports.value.forEach(report => {
    const month = report.month
    if (!grouped[month]) {
      grouped[month] = []
    }
    grouped[month].push(report)
  })

  // Ordenar por mês (mais recente primeiro)
  return Object.keys(grouped)
    .sort((a, b) => b.localeCompare(a))
    .reduce((acc, key) => {
      acc[key] = grouped[key]
      return acc
    }, {})
})

const stats = computed(() => {
  return {
    approved: filteredReports.value.filter(r => r.status === 'approved').length,
    pending: filteredReports.value.filter(r => r.status === 'pending' || r.status === 'sent').length,
    totalAmount: filteredReports.value.reduce((sum, r) => sum + (r.total || 0), 0)
  }
})

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value || 0)
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('pt-BR')
}

function formatMonthHeader(monthString) {
  const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
                  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
  const [year, month] = monthString.split('-')
  return `${months[parseInt(month) - 1]} de ${year}`
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
}

function getStatusLabel(status) {
  const labels = {
    'pending': 'Pendente',
    'sent': 'Enviado',
    'approved': 'Aprovado',
    'rejected': 'Reprovado'
  }
  return labels[status] || status
}

function getStatusClass(status) {
  const classes = {
    'pending': 'bg-yellow-100 text-yellow-800',
    'sent': 'bg-blue-100 text-blue-800',
    'approved': 'bg-green-100 text-green-800',
    'rejected': 'bg-red-100 text-red-800'
  }
  return classes[status] || 'bg-gray-100 text-gray-800'
}

function calculateMonthTotal(monthReports) {
  return monthReports.reduce((sum, r) => sum + (r.total || 0), 0)
}

function applyFilters() {
  // Filtros aplicados automaticamente via computed
}

function viewReport(report) {
  selectedReport.value = report
}

async function downloadReportPDF(report) {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const response = await axios.get(
      `${API_URL}/reports/${report.id}/pdf`,
      {
        headers,
        responseType: 'blob'
      }
    )

    const blob = new Blob([response.data], { type: 'application/pdf' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `Relatorio_${report.gcName.replace(/\s/g, '_')}_${report.month}.pdf`
    link.click()
    window.URL.revokeObjectURL(url)
  } catch (error) {
    alert('❌ Erro ao baixar PDF: ' + error.message)
  }
}

async function loadData() {
  loading.value = true
  
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }

    // Carregar GCs
    const gcsResponse = await axios.get(`${API_URL}/gcs`, { headers })
    gcs.value = gcsResponse.data.gcs || []

    // Carregar Tribos
    if (userRole.value !== 'gc_leader') {
      const tribesResponse = await axios.get(`${API_URL}/tribes`, { headers })
      tribes.value = tribesResponse.data.tribes || []
    }

    // Carregar TODOS os relatórios (sem filtro de mês)
    const reportsResponse = await axios.get(`${API_URL}/reports`, { headers })
    const rawReports = reportsResponse.data.reports || []

    // Enriquecer relatórios com dados de GC e Tribo
    reports.value = rawReports.map(report => {
      const gc = gcs.value.find(g => g.id === report.gc_id)
      const tribe = tribes.value.find(t => t.id === report.tribe_id)
      
      return {
        ...report,
        gcName: gc?.name || 'GC não encontrado',
        tribeName: tribe?.name || 'Tribo não encontrada'
      }
    })

  } catch (error) {
    console.error('Erro ao carregar dados:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>
