<template>
  <div>
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">💰 IVV - Investimento da Vida com Vida</h1>
        <p class="text-sm text-gray-500 mt-1">Gestão financeira e relatórios mensais</p>
      </div>
      <button v-if="isGCLeader" @click="openSendReportModal" class="btn-primary">
        📤 Enviar Comprovante
      </button>
    </div>

    <!-- Tabs -->
    <div class="flex gap-4 mb-6 border-b">
      <button @click="activeTab = 'my-reports'" :class="activeTab === 'my-reports' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'" class="px-4 py-2 font-medium">📋 Meus Relatórios</button>
      <button v-if="isCoordinator || isTribeLeader" @click="activeTab = 'pending'" :class="activeTab === 'pending' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'" class="px-4 py-2 font-medium">⏳ Pendentes</button>
      <button @click="activeTab = 'history'" :class="activeTab === 'history' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'" class="px-4 py-2 font-medium">📅 Histórico</button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-12">Carregando...</div>

    <!-- Tab: Meus Relatórios -->
    <div v-else-if="activeTab === 'my-reports'">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div class="card bg-green-50">
          <p class="text-sm text-gray-600">Total Enviado (Mês Atual)</p>
          <p class="text-3xl font-bold text-green-600">{{ formatCurrency(stats.currentMonth) }}</p>
        </div>
        <div class="card bg-blue-50">
          <p class="text-sm text-gray-600">Total do Ano</p>
          <p class="text-3xl font-bold text-blue-600">{{ formatCurrency(stats.yearTotal) }}</p>
        </div>
        <div class="card bg-purple-50">
          <p class="text-sm text-gray-600">Relatórios Enviados</p>
          <p class="text-3xl font-bold text-purple-600">{{ stats.totalReports }}</p>
        </div>
      </div>

      <div class="card">
        <h3 class="text-lg font-bold mb-4">Últimos Envios</h3>
        <div v-if="myReports.length === 0" class="text-center py-8 text-gray-500">
          Nenhum relatório enviado ainda
        </div>
        <div v-else class="space-y-3">
          <div v-for="report in myReports" :key="report.id" class="border-b pb-3 last:border-b-0">
            <div class="flex justify-between items-start">
              <div>
                <p class="font-medium">{{ formatMonth(report.month) }}</p>
                <p class="text-2xl font-bold text-green-600">{{ formatCurrency(report.total) }}</p>
                <p v-if="report.observations" class="text-sm text-gray-600 mt-1">{{ report.observations }}</p>
              </div>
              <div class="text-right">
                <span :class="getStatusClass(report.status)" class="px-3 py-1 rounded-full text-xs font-medium">
                  {{ getStatusLabel(report.status) }}
                </span>
                <p class="text-xs text-gray-500 mt-2">{{ report.files?.length || 0 }} arquivo(s)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Tab: Pendentes (Coordenadores/Líderes) -->
    <div v-else-if="activeTab === 'pending'">
      <div class="card mb-4">
        <div class="flex justify-between items-center">
          <h3 class="text-lg font-bold">📬 Aguardando Aprovação</h3>
          <span class="text-sm text-gray-600">{{ pendingReports.length }} relatório(s)</span>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4">
        <div v-if="pendingReports.length === 0" class="card text-center py-8 text-gray-500">
          Nenhum relatório pendente
        </div>
        <div v-else v-for="report in pendingReports" :key="report.id" class="card hover:shadow-lg transition-shadow">
          <div class="flex justify-between items-start mb-3">
            <div>
              <h4 class="font-bold text-gray-900">{{ report.gcName }}</h4>
              <p class="text-sm text-gray-500">{{ report.tribeName }} • {{ formatMonth(report.month) }}</p>
            </div>
            <span :class="getStatusClass(report.status)" class="px-3 py-1 rounded-full text-xs font-medium">
              {{ getStatusLabel(report.status) }}
            </span>
          </div>
          <div class="flex justify-between items-center">
            <p class="text-2xl font-bold text-green-600">{{ formatCurrency(report.total) }}</p>
            <div class="flex gap-2">
              <button @click="viewReportDetails(report)" class="btn-secondary text-sm">Ver Detalhes</button>
              <button v-if="isCoordinator" @click="approveReport(report.id)" class="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm">✅ Aprovar</button>
              <button v-if="isCoordinator" @click="rejectReport(report.id)" class="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm">❌ Reprovar</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Tab: Histórico -->
    <div v-else-if="activeTab === 'history'">
      <div class="card mb-4">
        <div class="grid grid-cols-3 gap-4">
          <div>
            <label class="block text-sm font-medium mb-2">Mês</label>
            <input v-model="filterMonth" type="month" class="input-field" @change="loadReports" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Status</label>
            <select v-model="filterStatus" class="input-field" @change="loadReports">
              <option value="">Todos</option>
              <option value="pending">Pendente</option>
              <option value="sent">Enviado</option>
              <option value="approved">Aprovado</option>
              <option value="rejected">Reprovado</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Buscar</label>
            <input v-model="searchQuery" type="text" placeholder="Nome do GC..." class="input-field" />
          </div>
        </div>
      </div>

      <div class="card mb-4" v-if="isCoordinator && filterMonth">
        <div class="flex justify-between items-center">
          <div>
            <p class="text-sm text-gray-600">Total do mês {{ formatMonth(filterMonth) }}</p>
            <p class="text-2xl font-bold text-green-600">{{ formatCurrency(getTotalFiltered()) }}</p>
          </div>
          <button @click="downloadConsolidatedPDF" class="btn-primary">
            📄 Gerar PDF Consolidado do Mês
          </button>
        </div>
      </div>

      <div class="card">
        <div class="overflow-x-auto">
          <table class="min-w-full">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">GC</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mês</th>
                <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Valor</th>
                <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="filteredHistory.length === 0">
                <td colspan="5" class="px-4 py-8 text-center text-gray-500">Nenhum relatório encontrado</td>
              </tr>
              <tr v-else v-for="report in filteredHistory" :key="report.id" class="border-b hover:bg-gray-50">
                <td class="px-4 py-3 font-medium">{{ report.gcName }}</td>
                <td class="px-4 py-3">{{ formatMonth(report.month) }}</td>
                <td class="px-4 py-3 text-center font-semibold text-green-600">{{ formatCurrency(report.total) }}</td>
                <td class="px-4 py-3 text-center">
                  <span :class="getStatusClass(report.status)" class="px-2 py-1 rounded-full text-xs font-medium">
                    {{ getStatusLabel(report.status) }}
                  </span>
                </td>
                <td class="px-4 py-3 text-right">
                  <button @click="viewReportDetails(report)" class="text-blue-600 hover:text-blue-800">Ver detalhes</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Modal Enviar Relatório -->
    <div v-if="showSendModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <h3 class="text-xl font-bold mb-4">📤 Enviar Comprovante IVV</h3>
        <form @submit.prevent="sendReport" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Mês de Referência *</label>
            <input v-model="reportForm.month" type="month" required class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Valor Total Arrecadado *</label>
            <div class="relative">
              <span class="absolute left-3 top-2.5 text-gray-500">R$</span>
              <input v-model="reportForm.total" type="number" step="0.01" min="0" required class="input-field pl-12" placeholder="0,00" />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Observações</label>
            <textarea v-model="reportForm.observations" rows="3" class="input-field" placeholder="Ex: Doação extra, observações..."></textarea>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Comprovantes</label>
            <div class="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-blue-500" @click="$refs.fileInput.click()">
              <input ref="fileInput" type="file" multiple accept="image/*,application/pdf" @change="handleFiles" class="hidden" />
              <p class="text-gray-600">📎 Clique para selecionar arquivos</p>
              <p class="text-xs text-gray-500 mt-1">JPG, PNG, PDF (máx. 10MB cada)</p>
            </div>
            <div v-if="selectedFiles.length > 0" class="mt-3 space-y-2">
              <div v-for="(file, index) in selectedFiles" :key="index" class="flex items-center justify-between bg-gray-50 p-2 rounded">
                <span class="text-sm">{{ file.name }}</span>
                <button type="button" @click="removeFile(index)" class="text-red-600 hover:text-red-800">✕</button>
              </div>
            </div>
          </div>
          <div class="flex gap-3">
            <button type="button" @click="closeSendModal" class="flex-1 btn-secondary">Cancelar</button>
            <button type="submit" :disabled="uploading" class="flex-1 btn-primary">
              {{ uploading ? 'Enviando...' : 'Enviar Relatório' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Detalhes do Relatório -->
    <div v-if="showDetailsModal && selectedReport" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div class="flex justify-between items-center mb-4">
          <h3 class="text-xl font-bold">{{ selectedReport.gcName }}</h3>
          <button @click="closeDetailsModal" class="text-gray-400 hover:text-gray-600 text-2xl">×</button>
        </div>
        <div class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="text-sm font-medium text-gray-700">Mês:</label>
              <p class="font-medium">{{ formatMonth(selectedReport.month) }}</p>
            </div>
            <div>
              <label class="text-sm font-medium text-gray-700">Status:</label>
              <p><span :class="getStatusClass(selectedReport.status)" class="px-2 py-1 rounded-full text-xs font-medium">{{ getStatusLabel(selectedReport.status) }}</span></p>
            </div>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-700">Valor Total:</label>
            <p class="text-3xl font-bold text-green-600">{{ formatCurrency(selectedReport.total) }}</p>
          </div>
          <div v-if="selectedReport.observations">
            <label class="text-sm font-medium text-gray-700">Observações:</label>
            <p class="bg-gray-50 p-3 rounded">{{ selectedReport.observations }}</p>
          </div>
          <div v-if="selectedReport.files?.length > 0">
            <label class="text-sm font-medium text-gray-700 mb-2 block">Comprovantes:</label>
            <div class="grid grid-cols-2 gap-2">
              <a v-for="(file, index) in selectedReport.files" :key="index" :href="file.url" target="_blank" class="flex items-center gap-2 p-2 bg-gray-50 hover:bg-gray-100 rounded border">
                <span>{{ file.mimetype?.includes('pdf') ? '📄' : '🖼️' }}</span>
                <span class="text-sm truncate">{{ file.name }}</span>
              </a>
            </div>
          </div>
          <div class="flex gap-3 pt-4 border-t">
            <button @click="downloadReportPDF(selectedReport)" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg">
              📄 Baixar PDF do Relatório
            </button>
            <button @click="closeDetailsModal" class="flex-1 btn-secondary">Fechar</button>
          </div>
        </div>
      </div>
    </div>

    <AlertModal ref="alertModal" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'
import { uploadService } from '@/services/uploadService'
import AlertModal from '@/components/AlertModal.vue'

const router = useRouter()
const authStore = useAuthStore()
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const alertModal = ref(null)
const loading = ref(false)
const uploading = ref(false)
const activeTab = ref('my-reports')
const showSendModal = ref(false)
const showDetailsModal = ref(false)

const myReports = ref([])
const pendingReports = ref([])
const allReports = ref([])
const selectedReport = ref(null)
const selectedFiles = ref([])

const filterMonth = ref('')
const filterStatus = ref('')
const searchQuery = ref('')

const reportForm = ref({
  month: getCurrentMonth(),
  total: 0,
  observations: ''
})

const stats = ref({
  currentMonth: 0,
  yearTotal: 0,
  totalReports: 0
})

const isGCLeader = computed(() => ['gc_leader', 'lider_gc', 'tribe_leader', 'lider_tribo', 'ivv_admin', 'coordenador_ivv'].includes(authStore.userRole))
const isCoordinator = computed(() => ['ivv_admin', 'coordenador_ivv'].includes(authStore.userRole))
const isTribeLeader = computed(() => ['tribe_leader', 'lider_tribo', 'ivv_admin', 'coordenador_ivv'].includes(authStore.userRole))

const filteredHistory = computed(() => {
  let filtered = allReports.value

  if (filterMonth.value) {
    filtered = filtered.filter(r => r.month === filterMonth.value)
  }

  if (filterStatus.value) {
    filtered = filtered.filter(r => r.status === filterStatus.value)
  }

  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(r => r.gcName?.toLowerCase().includes(query))
  }

  return filtered
})

function getCurrentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function formatMonth(monthStr) {
  const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
  const [year, month] = monthStr.split('-')
  return `${months[parseInt(month) - 1]} ${year}`
}

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0)
}

function getStatusLabel(status) {
  const labels = {
    'pending': '⏳ Pendente',
    'sent': '📤 Enviado',
    'approved': '✅ Aprovado',
    'rejected': '❌ Reprovado'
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

function openSendReportModal() {
  reportForm.value = { month: getCurrentMonth(), total: 0, observations: '' }
  selectedFiles.value = []
  showSendModal.value = true
}

function closeSendModal() {
  showSendModal.value = false
}

function handleFiles(event) {
  selectedFiles.value = Array.from(event.target.files)
}

function removeFile(index) {
  selectedFiles.value.splice(index, 1)
}

async function sendReport() {
  try {
    uploading.value = true
    const headers = { 'Authorization': `Bearer ${authStore.token}` }

    // Upload de arquivos
    let uploadedFiles = []
    if (selectedFiles.value.length > 0) {
      const uploadResult = await uploadService.uploadMultipleFiles(selectedFiles.value)
      uploadedFiles = uploadResult.files
    }

    // Enviar relatório
    const data = {
      ...reportForm.value,
      files: uploadedFiles,
      status: 'sent'
    }

    await axios.post(`${API_URL}/reports`, data, { headers })
    await alertModal.value.showAlert('Relatório enviado com sucesso!', 'success')
    
    closeSendModal()
    await loadReports()
  } catch (error) {
    await alertModal.value.showAlert('Erro ao enviar relatório', 'error')
  } finally {
    uploading.value = false
  }
}

function viewReportDetails(report) {
  selectedReport.value = report
  showDetailsModal.value = true
}

function closeDetailsModal() {
  showDetailsModal.value = false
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

    // Criar link de download
    const blob = new Blob([response.data], { type: 'application/pdf' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `Relatorio_IVV_${report.gcName.replace(/\s/g, '_')}_${report.month}.pdf`
    link.click()
    window.URL.revokeObjectURL(url)

    await alertModal.value.showAlert('PDF baixado com sucesso!', 'success')
  } catch (error) {
    console.error('Erro ao gerar PDF:', error)
    await alertModal.value.showAlert('Erro ao gerar PDF. Verifique se o backend está configurado.', 'error')
  }
}

async function downloadConsolidatedPDF() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const response = await axios.get(
      `${API_URL}/reports/consolidated/pdf`,
      {
        headers,
        params: { month: filterMonth.value },
        responseType: 'blob'
      }
    )

    const blob = new Blob([response.data], { type: 'application/pdf' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `Relatorio_Consolidado_IVV_${filterMonth.value}.pdf`
    link.click()
    window.URL.revokeObjectURL(url)

    await alertModal.value.showAlert('PDF consolidado gerado com sucesso!', 'success')
  } catch (error) {
    console.error('Erro ao gerar PDF consolidado:', error)
    await alertModal.value.showAlert('Erro ao gerar PDF consolidado', 'error')
  }
}

function getTotalFiltered() {
  return filteredHistory.value.reduce((sum, r) => sum + (r.total || 0), 0)
}

async function approveReport(id) {
  const confirmed = await alertModal.value.showAlert('Aprovar este relatório?', 'confirm')
  if (!confirmed) return

  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    await axios.put(`${API_URL}/reports/${id}`, { status: 'approved' }, { headers })
    await alertModal.value.showAlert('Relatório aprovado!', 'success')
    await loadReports()
  } catch (error) {
    await alertModal.value.showAlert('Erro ao aprovar', 'error')
  }
}

async function rejectReport(id) {
  const confirmed = await alertModal.value.showAlert('Reprovar este relatório?', 'confirm')
  if (!confirmed) return

  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    await axios.put(`${API_URL}/reports/${id}`, { status: 'rejected' }, { headers })
    await alertModal.value.showAlert('Relatório reprovado', 'success')
    await loadReports()
  } catch (error) {
    await alertModal.value.showAlert('Erro ao reprovar', 'error')
  }
}

async function loadReports() {
  loading.value = true
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    
    const gcsRes = await axios.get(`${API_URL}/gcs`, { headers })
    const gcs = gcsRes.data.gcs || []
    
    const reportsRes = await axios.get(`${API_URL}/reports`, { headers })
    const reports = reportsRes.data.reports || []

    // Enriquecer com nomes
    const enrichedReports = reports.map(r => ({
      ...r,
      gcName: gcs.find(g => g.id === r.gc_id)?.name || 'GC não encontrado'
    }))

    // Meus relatórios
    myReports.value = enrichedReports.filter(r => r.user_id === authStore.user?.uid).slice(0, 5)

    // Pendentes
    pendingReports.value = enrichedReports.filter(r => r.status === 'sent')

    // Todos
    allReports.value = enrichedReports

    // Estatísticas
    const currentMonth = getCurrentMonth()
    stats.value.currentMonth = myReports.value.filter(r => r.month === currentMonth).reduce((sum, r) => sum + r.total, 0)
    stats.value.yearTotal = myReports.value.reduce((sum, r) => sum + r.total, 0)
    stats.value.totalReports = myReports.value.length

  } catch (error) {
    console.error('Erro ao carregar relatórios:', error)
  }
  loading.value = false
}

onMounted(() => {
  loadReports()
})
</script>