<template>
  <div>
    <!-- Header -->
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">🧍‍♂️ Visitantes & Contatos</h1>
        <p class="text-sm text-gray-500 mt-1">Gerencie e acompanhe visitantes dos GCs e Cultos</p>
      </div>
      <button @click="openCreateModal" class="btn-primary">
        ➕ Novo Visitante
      </button>
    </div>

    <!-- Estatísticas -->
    <div class="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
      <div class="card bg-blue-50">
        <p class="text-sm text-gray-600">Total</p>
        <p class="text-2xl font-bold text-blue-600">{{ stats.totalVisitantes || 0 }}</p>
      </div>
      <div class="card bg-green-50">
        <p class="text-sm text-gray-600">🟢 Novos</p>
        <p class="text-2xl font-bold text-green-600">{{ stats.novos || 0 }}</p>
      </div>
      <div class="card bg-yellow-50">
        <p class="text-sm text-gray-600">🟡 Acompanhados</p>
        <p class="text-2xl font-bold text-yellow-600">{{ stats.acompanhados || 0 }}</p>
      </div>
      <div class="card bg-purple-50">
        <p class="text-sm text-gray-600">🟣 Convertidos</p>
        <p class="text-2xl font-bold text-purple-600">{{ stats.convertidos || 0 }}</p>
      </div>
      <div class="card bg-indigo-50">
        <p class="text-sm text-gray-600">🔵 Membros</p>
        <p class="text-2xl font-bold text-indigo-600">{{ stats.membros || 0 }}</p>
      </div>
      <div class="card bg-orange-50">
        <p class="text-sm text-gray-600">Taxa Conversão</p>
        <p class="text-2xl font-bold text-orange-600">{{ stats.taxaConversao || 0 }}%</p>
      </div>
    </div>

    <!-- Filtros -->
    <div class="card mb-6">
      <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
        <select v-model="filterStatus" @change="loadVisitors" class="input-field">
          <option value="">Todos os status</option>
          <option value="novo">🟢 Novo</option>
          <option value="acompanhado">🟡 Acompanhado</option>
          <option value="convertido">🟣 Convertido</option>
          <option value="membro">🔵 Membro</option>
          <option value="arquivado">⚫ Arquivado</option>
        </select>
        <select v-if="canFilterByGc" v-model="filterGc" @change="loadVisitors" class="input-field">
          <option value="">Todos os GCs</option>
          <option v-for="gc in availableGCs" :key="gc.id" :value="gc.id">{{ gc.name }}</option>
        </select>
        <select v-model="filterOrigem" @change="loadVisitors" class="input-field">
          <option value="">Todas as origens</option>
          <option value="GC">GC</option>
          <option value="Culto A13">Culto A13</option>
          <option value="Domingo">Domingo</option>
        </select>
        <input v-model="filterMes" type="month" @change="loadVisitors" class="input-field" />
        <button @click="clearFilters" class="btn-secondary">
          🔄 Limpar Filtros
        </button>
      </div>
    </div>

    <!-- Tabela -->
    <div class="card overflow-x-auto">
      <table class="min-w-full">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nome</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Telefone</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">GC Visitado</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Origem</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Data</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ações</th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-200">
          <tr v-if="loading">
            <td colspan="7" class="px-6 py-4 text-center text-gray-500">Carregando...</td>
          </tr>
          <tr v-else-if="visitors.length === 0">
            <td colspan="7" class="px-6 py-4 text-center text-gray-500">Nenhum visitante encontrado</td>
          </tr>
          <tr v-else v-for="visitor in visitors" :key="visitor.id" class="hover:bg-gray-50">
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="text-sm font-medium text-gray-900">{{ visitor.nome }}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <a :href="`https://wa.me/${visitor.telefone.replace(/\D/g, '')}`" target="_blank" 
                 class="text-sm text-green-600 hover:text-green-800">
                📞 {{ visitor.telefone }}
              </a>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm">{{ visitor.gcVisitadoNome }}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm">{{ visitor.origem }}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm">{{ formatDate(visitor.dataVisita) }}</td>
            <td class="px-6 py-4 whitespace-nowrap">
              <span :class="getStatusClass(visitor.status)" class="px-2 py-1 text-xs rounded-full">
                {{ getStatusLabel(visitor.status) }}
              </span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm space-x-2">
              <button @click="viewDetails(visitor)" class="text-blue-600 hover:text-blue-800">👁️</button>
              <button @click="editVisitor(visitor)" class="text-green-600 hover:text-green-800">✏️</button>
              <button v-if="canDelete" @click="confirmDelete(visitor)" class="text-red-600 hover:text-red-800">🗑️</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Modal Criar/Editar -->
    <div v-if="showFormModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-xl font-bold">{{ isEditing ? '✏️ Editar' : '➕ Novo' }} Visitante</h3>
          <button @click="closeFormModal" class="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <form @submit.prevent="saveVisitor" class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div class="col-span-2">
              <label class="block text-sm font-medium mb-2">Nome *</label>
              <input v-model="form.nome" required class="input-field" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">Telefone *</label>
              <input v-model="form.telefone" required class="input-field" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">Email</label>
              <input v-model="form.email" type="email" class="input-field" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">Idade</label>
              <input v-model.number="form.idade" type="number" class="input-field" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">Data Visita *</label>
              <input v-model="form.dataVisita" type="date" required class="input-field" />
            </div>
            <div v-if="userRole === 'lider_gc' || userRole === 'gc_leader'">
              <label class="block text-sm font-medium mb-2">GC Visitado</label>
              <div class="input-field bg-gray-100 text-gray-700 cursor-not-allowed">
                {{ availableGCs[0]?.name || 'Seu GC' }}
              </div>
            </div>
            <div v-else>
              <label class="block text-sm font-medium mb-2">GC Visitado *</label>
              <select v-model="form.gcVisitadoId" required class="input-field">
                <option value="">Selecione...</option>
                <option v-for="gc in availableGCs" :key="gc.id" :value="gc.id">{{ gc.name }}</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">Origem *</label>
              <select v-model="form.origem" required class="input-field">
                <option value="">Selecione...</option>
                <option value="GC">GC</option>
                <option value="Culto A13">Culto A13</option>
                <option value="Domingo">Domingo</option>
              </select>
            </div>
            <div class="col-span-2">
              <label class="block text-sm font-medium mb-2">Observações</label>
              <textarea v-model="form.observacoes" rows="3" class="input-field"></textarea>
            </div>
          </div>
          <div class="flex gap-3">
            <button type="button" @click="closeFormModal" class="flex-1 btn-secondary">Cancelar</button>
            <button type="submit" class="flex-1 btn-primary">Salvar</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Detalhes -->
    <div v-if="showDetailsModal && selectedVisitor" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div class="flex justify-between mb-4">
          <h3 class="text-xl font-bold">{{ selectedVisitor.nome }}</h3>
          <button @click="closeDetailsModal" class="text-gray-400">✕</button>
        </div>
        <div class="space-y-4">
          <div class="bg-gray-50 rounded p-4 grid grid-cols-2 gap-4">
            <div>
              <p class="text-xs text-gray-500">Telefone</p>
              <a :href="`https://wa.me/${selectedVisitor.telefone.replace(/\D/g, '')}`" target="_blank" class="text-sm text-green-600">
                📞 {{ selectedVisitor.telefone }}
              </a>
            </div>
            <div>
              <p class="text-xs text-gray-500">GC</p>
              <p class="text-sm">{{ selectedVisitor.gcVisitadoNome }}</p>
            </div>
            <div>
              <p class="text-xs text-gray-500">Origem</p>
              <p class="text-sm">{{ selectedVisitor.origem }}</p>
            </div>
            <div>
              <p class="text-xs text-gray-500">Status</p>
              <span :class="getStatusClass(selectedVisitor.status)" class="px-2 py-1 text-xs rounded-full">
                {{ getStatusLabel(selectedVisitor.status) }}
              </span>
            </div>
          </div>
          
          <div class="bg-blue-50 rounded p-4">
            <h4 class="font-semibold mb-2">📞 Histórico</h4>
            <div v-if="selectedVisitor.historico?.length" class="space-y-2">
              <div v-for="(h, i) in selectedVisitor.historico" :key="i" class="bg-white p-2 rounded text-sm">
                <div class="flex justify-between">
                  <span>{{ formatDate(h.data) }} - {{ h.tipo }}</span>
                  <span class="text-xs text-gray-500">{{ h.porNome }}</span>
                </div>
                <p class="text-gray-700">{{ h.observacao }}</p>
              </div>
            </div>
            <p v-else class="text-sm text-gray-500">Nenhum contato registrado</p>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <button @click="openContactModal" class="btn-primary">📞 Registrar Contato</button>
            <button v-if="selectedVisitor.status === 'novo'" @click="markAs('acompanhado')" class="bg-yellow-600 text-white px-4 py-2 rounded">
              🟡 Acompanhado
            </button>
            <button v-if="selectedVisitor.status === 'acompanhado'" @click="markAs('convertido')" class="bg-purple-600 text-white px-4 py-2 rounded">
              🟣 Convertido
            </button>
            <button v-if="['convertido','acompanhado'].includes(selectedVisitor.status)" @click="confirmConvert" class="bg-indigo-600 text-white px-4 py-2 rounded">
              👥 Converter em Membro
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Contato -->
    <div v-if="showContactModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
        <h3 class="text-xl font-bold mb-4">📞 Registrar Contato</h3>
        <form @submit.prevent="saveContact" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Tipo</label>
            <select v-model="contactForm.tipo" class="input-field" required>
              <option value="ligacao">📞 Ligação</option>
              <option value="mensagem">💬 Mensagem</option>
              <option value="visita">🏠 Visita</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Observação</label>
            <textarea v-model="contactForm.observacao" rows="4" class="input-field" required></textarea>
          </div>
          <div class="flex gap-3">
            <button type="button" @click="closeContactModal" class="flex-1 btn-secondary">Cancelar</button>
            <button type="submit" class="flex-1 btn-primary">Salvar</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modais de alerta e confirmação simplificados -->
    <div v-if="showAlert" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg p-6 max-w-md w-full">
        <h3 class="text-xl font-bold mb-2">{{ alertTitle }}</h3>
        <p class="mb-4">{{ alertMessage }}</p>
        <button @click="showAlert = false" class="btn-primary w-full">OK</button>
      </div>
    </div>

    <div v-if="showConfirm" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg p-6 max-w-md w-full">
        <h3 class="text-xl font-bold mb-2">{{ confirmTitle }}</h3>
        <p class="mb-4">{{ confirmMessage }}</p>
        <div class="flex gap-3">
          <button @click="showConfirm = false" class="flex-1 btn-secondary">Cancelar</button>
          <button @click="executeConfirm" class="flex-1 btn-primary">Confirmar</button>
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
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const loading = ref(false)
const visitors = ref([])
const gcs = ref([])
const stats = ref({})
const filterStatus = ref('')
const filterGc = ref('')
const filterOrigem = ref('')
const filterMes = ref('')

const showFormModal = ref(false)
const showDetailsModal = ref(false)
const showContactModal = ref(false)
const showAlert = ref(false)
const showConfirm = ref(false)

const isEditing = ref(false)
const editingId = ref(null)
const selectedVisitor = ref(null)

const form = ref({
  nome: '', telefone: '', email: '', idade: null,
  gcVisitadoId: '', origem: '', dataVisita: new Date().toISOString().split('T')[0],
  observacoes: ''
})

const contactForm = ref({ tipo: 'ligacao', observacao: '' })

const alertTitle = ref('')
const alertMessage = ref('')
const confirmTitle = ref('')
const confirmMessage = ref('')
const confirmCallback = ref(null)

const userRole = computed(() => authStore.userRole)
const canFilterByGc = computed(() => !['lider_gc', 'gc_leader'].includes(userRole.value))
const canDelete = computed(() => ['coordenador', 'coordenador_ivv', 'ivv_admin'].includes(userRole.value))

// GCs filtrados por permissão
const availableGCs = computed(() => {
  const role = userRole.value
  const userGcId = authStore.user?.gcId || authStore.user?.gc_id
  const userTribeId = authStore.user?.tribeId || authStore.user?.tribe_id
  
  // Líder de GC vê só seu GC
  if (role === 'lider_gc' || role === 'gc_leader') {
    return gcs.value.filter(gc => gc.id === userGcId || gc.name === userGcId)
  }
  
  // Líder de Tribo vê só GCs da sua tribo
  if (role === 'lider_tribo' || role === 'tribe_leader' || role === 'supervisor') {
    return gcs.value.filter(gc => gc.tribe_id === userTribeId)
  }
  
  // Coordenador vê todos
  return gcs.value
})

async function loadVisitors() {
  try {
    loading.value = true
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const params = {}
    if (filterStatus.value) params.status = filterStatus.value
    if (filterGc.value) params.gcId = filterGc.value
    if (filterOrigem.value) params.origem = filterOrigem.value
    if (filterMes.value) params.mes = filterMes.value
    const res = await axios.get(`${API_URL}/visitors`, { headers, params })
    visitors.value = res.data.visitors || []
  } catch (error) {
    alert('Erro ao carregar visitantes')
  } finally {
    loading.value = false
  }
}

async function loadGCs() {
  const headers = { 'Authorization': `Bearer ${authStore.token}` }
  const res = await axios.get(`${API_URL}/gcs`, { headers })
  gcs.value = res.data.gcs || []
}

async function loadStats() {
  const headers = { 'Authorization': `Bearer ${authStore.token}` }
  const res = await axios.get(`${API_URL}/visitors/stats`, { headers })
  stats.value = res.data.stats || {}
}

function openCreateModal() {
  isEditing.value = false
  editingId.value = null
  
  // Pré-selecionar GC se for líder de GC
  const role = authStore.userRole
  const userData = authStore.user
  const userGcId = userData?.gcId || userData?.gc_id
  
  console.log('🔍 Debug openCreateModal:')
  console.log('  - Role:', role)
  console.log('  - userData.gcId:', userData?.gcId)
  console.log('  - userData.gc_id:', userData?.gc_id)
  console.log('  - userGcId final:', userGcId)
  
  form.value = { 
    nome: '', 
    telefone: '', 
    email: '', 
    idade: null, 
    gcVisitadoId: (role === 'lider_gc' || role === 'gc_leader') ? userGcId : '', 
    origem: '', 
    dataVisita: new Date().toISOString().split('T')[0], 
    observacoes: '' 
  }
  
  console.log('📝 Form criado:', form.value)
  
  showFormModal.value = true
}

function editVisitor(v) {
  isEditing.value = true
  editingId.value = v.id
  form.value = { ...v, dataVisita: v.dataVisita?.split('T')[0] }
  showDetailsModal.value = false
  showFormModal.value = true
}

async function saveVisitor() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    
    console.log('📤 Enviando dados do visitante:', form.value)
    console.log('📤 Token:', authStore.token)
    console.log('📤 User role:', authStore.userRole)
    console.log('📤 User gcId:', authStore.user?.gcId)
    
    if (isEditing.value) {
      await axios.put(`${API_URL}/visitors/${editingId.value}`, form.value, { headers })
    } else {
      const response = await axios.post(`${API_URL}/visitors`, form.value, { headers })
      console.log('✅ Resposta:', response.data)
    }
    closeFormModal()
    await loadVisitors()
    await loadStats()
  } catch (error) {
    console.error('❌ Erro completo:', error)
    console.error('❌ Resposta do servidor:', error.response?.data)
    const errorMsg = error.response?.data?.error || error.response?.data?.message || 'Erro ao salvar'
    alert(`Erro: ${errorMsg}`)
  }
}

function viewDetails(v) {
  selectedVisitor.value = v
  showDetailsModal.value = true
}

function openContactModal() {
  contactForm.value = { tipo: 'ligacao', observacao: '' }
  showContactModal.value = true
}

async function saveContact() {
  const headers = { 'Authorization': `Bearer ${authStore.token}` }
  await axios.post(`${API_URL}/visitors/${selectedVisitor.value.id}/contact`, contactForm.value, { headers })
  closeContactModal()
  closeDetailsModal()
  await loadVisitors()
}

async function markAs(status) {
  const headers = { 'Authorization': `Bearer ${authStore.token}` }
  await axios.put(`${API_URL}/visitors/${selectedVisitor.value.id}`, { status }, { headers })
  closeDetailsModal()
  await loadVisitors()
  await loadStats()
}

function confirmConvert() {
  confirmTitle.value = 'Converter em Membro?'
  confirmMessage.value = 'Isso criará um membro automaticamente'
  confirmCallback.value = convertToMember
  showConfirm.value = true
}

async function convertToMember() {
  const headers = { 'Authorization': `Bearer ${authStore.token}` }
  await axios.post(`${API_URL}/visitors/${selectedVisitor.value.id}/convert`, {}, { headers })
  showConfirm.value = false
  closeDetailsModal()
  await loadVisitors()
  await loadStats()
}

function confirmDelete(v) {
  confirmTitle.value = 'Excluir?'
  confirmMessage.value = 'Não pode ser desfeito'
  confirmCallback.value = () => deleteVisitor(v.id)
  showConfirm.value = true
}

async function deleteVisitor(id) {
  const headers = { 'Authorization': `Bearer ${authStore.token}` }
  await axios.delete(`${API_URL}/visitors/${id}`, { headers })
  showConfirm.value = false
  await loadVisitors()
  await loadStats()
}

function executeConfirm() {
  if (confirmCallback.value) confirmCallback.value()
}

function clearFilters() {
  filterStatus.value = ''
  filterGc.value = ''
  filterOrigem.value = ''
  filterMes.value = ''
  loadVisitors()
}

function closeFormModal() { showFormModal.value = false }
function closeDetailsModal() { showDetailsModal.value = false; selectedVisitor.value = null }
function closeContactModal() { showContactModal.value = false }

function getStatusClass(s) {
  const c = {
    novo: 'bg-green-100 text-green-800',
    acompanhado: 'bg-yellow-100 text-yellow-800',
    convertido: 'bg-purple-100 text-purple-800',
    membro: 'bg-indigo-100 text-indigo-800',
    arquivado: 'bg-gray-100 text-gray-800'
  }
  return c[s] || c.arquivado
}

function getStatusLabel(s) {
  const l = {
    novo: '🟢 Novo',
    acompanhado: '🟡 Acompanhado',
    convertido: '🟣 Convertido',
    membro: '🔵 Membro',
    arquivado: '⚫ Arquivado'
  }
  return l[s] || s
}

function formatDate(d) {
  return d ? new Date(d).toLocaleDateString('pt-BR') : 'N/A'
}

onMounted(() => {
  loadVisitors()
  loadGCs()
  loadStats()
})
</script>