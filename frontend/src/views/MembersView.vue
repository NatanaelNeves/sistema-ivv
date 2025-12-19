<template>
  <div>
    <!-- Header -->
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">👥 Membros</h1>
        <p class="text-sm text-gray-500 mt-1">Gestão de membros dos GCs</p>
      </div>
      <button @click="openCreateModal" class="btn-primary">
        ➕ Novo Membro
      </button>
    </div>

    <!-- Estatísticas -->
    <div class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      <div class="card bg-blue-50">
        <p class="text-sm text-gray-600">Total</p>
        <p class="text-2xl font-bold text-blue-600">{{ stats.total || 0 }}</p>
      </div>
      <div class="card bg-green-50">
        <p class="text-sm text-gray-600">Ativos</p>
        <p class="text-2xl font-bold text-green-600">{{ stats.ativos || 0 }}</p>
      </div>
      <div class="card bg-yellow-50">
        <p class="text-sm text-gray-600">Ausentes</p>
        <p class="text-2xl font-bold text-yellow-600">{{ stats.ausentes || 0 }}</p>
      </div>
      <div class="card bg-purple-50">
        <p class="text-sm text-gray-600">Visitantes</p>
        <p class="text-2xl font-bold text-purple-600">{{ stats.visitantes || 0 }}</p>
      </div>
      <div class="card bg-gray-50">
        <p class="text-sm text-gray-600">Inativos</p>
        <p class="text-2xl font-bold text-gray-600">{{ stats.inativos || 0 }}</p>
      </div>
    </div>

    <!-- Filtros e Busca -->
    <div class="card mb-6">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <input 
          v-model="searchTerm"
          type="text"
          placeholder="🔍 Buscar por nome, telefone..."
          class="input-field"
        />
        <select v-model="filterStatus" class="input-field">
          <option value="">Todos os status</option>
          <option value="ativo">Ativos</option>
          <option value="ausente">Ausentes</option>
          <option value="visitante">Visitantes</option>
          <option value="transferido">Transferidos</option>
          <option value="inativo">Inativos</option>
        </select>
        <select v-if="canFilterByGc" v-model="filterGc" class="input-field">
          <option value="">Todos os GCs</option>
          <option v-for="gc in gcs" :key="gc.id" :value="gc.id">{{ gc.name }}</option>
        </select>
        <button @click="limparFiltros" class="btn-secondary">
          🔄 Limpar Filtros
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      <p class="mt-4 text-gray-600">Carregando membros...</p>
    </div>

    <!-- Tabela de Membros -->
    <div v-else class="card">
      <div v-if="filteredMembers.length > 0" class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50 border-b">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nome</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Telefone</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">GC</th>
              <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
              <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Presenças</th>
              <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Ações</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="member in filteredMembers" :key="member.id" class="hover:bg-gray-50">
              <td class="px-4 py-3">
                <div class="font-medium text-gray-900">{{ member.nome }}</div>
                <div v-if="member.email" class="text-xs text-gray-500">{{ member.email }}</div>
              </td>
              <td class="px-4 py-3 text-gray-600">{{ member.telefone || '—' }}</td>
              <td class="px-4 py-3">
                <div class="text-sm text-gray-900">{{ member.gcNome }}</div>
                <div class="text-xs text-gray-500">{{ member.triboNome }}</div>
              </td>
              <td class="px-4 py-3 text-center">
                <span :class="getStatusClass(member.status)" class="px-2 py-1 text-xs rounded-full">
                  {{ getStatusLabel(member.status) }}
                </span>
              </td>
              <td class="px-4 py-3 text-center text-sm text-gray-600">
                {{ member.presencas?.totalGCs || 0 }}
              </td>
              <td class="px-4 py-3 text-right space-x-2">
                <button @click="editMember(member)" class="text-blue-600 hover:text-blue-800 text-sm">
                  ✏️ Editar
                </button>
                <button v-if="canTransfer" @click="openTransferModal(member)" class="text-purple-600 hover:text-purple-800 text-sm">
                  🔀 Transferir
                </button>
                <button @click="deleteMember(member)" class="text-red-600 hover:text-red-800 text-sm">
                  🗑️ Excluir
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Estado Vazio -->
      <div v-else class="text-center py-12">
        <div class="text-6xl mb-4">👥</div>
        <h3 class="text-lg font-medium text-gray-900 mb-2">Nenhum membro encontrado</h3>
        <p class="text-gray-500 mb-4">Comece adicionando membros ao seu GC</p>
        <button @click="openCreateModal" class="btn-primary">➕ Adicionar Primeiro Membro</button>
      </div>
    </div>

    <!-- Modal Criar/Editar -->
    <div v-if="showModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" @click.self="closeModal">
      <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-xl font-bold text-gray-900">
            {{ isEditing ? '✏️ Editar Membro' : '➕ Novo Membro' }}
          </h3>
          <button @click="closeModal" class="text-gray-400 hover:text-gray-600">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <form @submit.prevent="saveMember" class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="md:col-span-2">
              <label class="block text-sm font-medium text-gray-700 mb-2">Nome *</label>
              <input v-model="form.nome" type="text" required class="input-field" placeholder="Nome completo" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Telefone</label>
              <input v-model="form.telefone" type="tel" class="input-field" placeholder="(00) 00000-0000" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Email</label>
              <input v-model="form.email" type="email" class="input-field" placeholder="email@exemplo.com" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Data de Nascimento</label>
              <input v-model="form.dataNascimento" type="date" class="input-field" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Gênero</label>
              <select v-model="form.genero" class="input-field">
                <option value="">Selecione...</option>
                <option value="Masculino">Masculino</option>
                <option value="Feminino">Feminino</option>
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">GC *</label>
              <select v-model="form.gcId" required class="input-field">
                <option value="">Selecione um GC...</option>
                <option v-for="gc in gcs" :key="gc.id" :value="gc.id">{{ gc.name }}</option>
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Status *</label>
              <select v-model="form.status" required class="input-field">
                <option value="ativo">Ativo</option>
                <option value="ausente">Ausente</option>
                <option value="visitante">Visitante</option>
                <option value="inativo">Inativo</option>
              </select>
            </div>

            <div class="md:col-span-2">
              <label class="block text-sm font-medium text-gray-700 mb-2">Observações</label>
              <textarea v-model="form.observacoes" rows="3" class="input-field resize-none" placeholder="Anotações sobre o membro..."></textarea>
            </div>
          </div>

          <div class="flex gap-3 pt-4">
            <button type="button" @click="closeModal" class="flex-1 btn-secondary">Cancelar</button>
            <button type="submit" class="flex-1 btn-primary">{{ isEditing ? 'Salvar' : 'Criar' }}</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Transferir -->
    <div v-if="showTransferModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" @click.self="closeTransferModal">
      <div class="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h3 class="text-xl font-bold text-gray-900 mb-4">🔀 Transferir Membro</h3>
        
        <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
          <p class="text-sm text-blue-800"><strong>Membro:</strong> {{ transferData?.nome }}</p>
          <p class="text-sm text-blue-800"><strong>GC Atual:</strong> {{ transferData?.gcNome }}</p>
        </div>

        <div class="mb-4">
          <label class="block text-sm font-medium text-gray-700 mb-2">Novo GC *</label>
          <select v-model="transferGcId" required class="input-field">
            <option value="">Selecione o novo GC...</option>
            <option v-for="gc in gcs" :key="gc.id" :value="gc.id">{{ gc.name }}</option>
          </select>
        </div>

        <div class="flex gap-3">
          <button @click="closeTransferModal" class="flex-1 btn-secondary">Cancelar</button>
          <button @click="confirmTransfer" class="flex-1 btn-primary">Transferir</button>
        </div>
      </div>
    </div>

    <!-- Modal de Confirmação de Exclusão -->
    <div v-if="showDeleteModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" @click.self="closeDeleteModal">
      <div class="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div class="flex items-center justify-center w-16 h-16 mx-auto bg-red-100 rounded-full mb-4">
          <svg class="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
          </svg>
        </div>
        <h3 class="text-xl font-bold text-gray-900 text-center mb-2">Excluir Membro?</h3>
        <p class="text-gray-600 text-center mb-6">Esta ação não pode ser desfeita!</p>
        
        <div class="bg-red-50 border border-red-200 rounded-lg p-3 mb-6">
          <p class="text-sm text-red-800"><strong>Nome:</strong> {{ deletingMember?.nome }}</p>
          <p class="text-sm text-red-800"><strong>GC:</strong> {{ deletingMember?.gcNome }}</p>
        </div>

        <div class="flex gap-3">
          <button @click="closeDeleteModal" class="flex-1 btn-secondary">Cancelar</button>
          <button @click="confirmDelete" class="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700">Excluir</button>
        </div>
      </div>
    </div>

    <!-- Modal de Alerta (Sucesso/Erro) -->
    <div v-if="showAlertModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" @click.self="closeAlertModal">
      <div class="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div :class="[
          'flex items-center justify-center w-16 h-16 mx-auto rounded-full mb-4',
          alertType === 'success' ? 'bg-green-100' : 'bg-red-100'
        ]">
          <svg v-if="alertType === 'success'" class="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
          </svg>
          <svg v-else class="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </div>
        <h3 :class="[
          'text-xl font-bold text-center mb-2',
          alertType === 'success' ? 'text-green-900' : 'text-red-900'
        ]">{{ alertTitle }}</h3>
        <p class="text-gray-600 text-center mb-6">{{ alertMessage }}</p>
        <button @click="closeAlertModal" :class="[
          'w-full px-4 py-3 text-white rounded-lg font-medium',
          alertType === 'success' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
        ]">OK</button>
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

// Estados
const loading = ref(false)
const members = ref([])
const gcs = ref([])
const stats = ref({})
const searchTerm = ref('')
const filterStatus = ref('')
const filterGc = ref('')

// Modal states
const showModal = ref(false)
const showTransferModal = ref(false)
const showDeleteModal = ref(false)
const showAlertModal = ref(false)
const isEditing = ref(false)
const editingId = ref(null)
const transferData = ref(null)
const transferGcId = ref('')
const deletingMember = ref(null)
const alertType = ref('success')
const alertTitle = ref('')
const alertMessage = ref('')

// Form
const form = ref({
  nome: '',
  telefone: '',
  email: '',
  dataNascimento: '',
  genero: '',
  gcId: '',
  status: 'ativo',
  observacoes: ''
})

// Permissões
const userRole = computed(() => authStore.userRole)
const canFilterByGc = computed(() => userRole.value !== 'lider_gc' && userRole.value !== 'gc_leader')
const canTransfer = computed(() => userRole.value === 'lider_tribo' || userRole.value === 'tribe_leader' || userRole.value === 'coordenador' || userRole.value === 'coordenador_ivv' || userRole.value === 'ivv_admin')

// Membros filtrados
const filteredMembers = computed(() => {
  let filtered = members.value

  if (searchTerm.value) {
    const search = searchTerm.value.toLowerCase()
    filtered = filtered.filter(m => 
      m.nome?.toLowerCase().includes(search) ||
      m.telefone?.includes(searchTerm.value) ||
      m.email?.toLowerCase().includes(search)
    )
  }

  if (filterStatus.value) {
    filtered = filtered.filter(m => m.status === filterStatus.value)
  }

  if (filterGc.value) {
    filtered = filtered.filter(m => m.gcId === filterGc.value)
  }

  return filtered
})

// Funções
async function loadMembers() {
  loading.value = true
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const [membersRes, statsRes, gcsRes] = await Promise.all([
      axios.get(`${API_URL}/members`, { headers }),
      axios.get(`${API_URL}/members/stats`, { headers }),
      axios.get(`${API_URL}/gcs`, { headers })
    ])

    members.value = membersRes.data.members || []
    stats.value = statsRes.data.stats || {}
    gcs.value = gcsRes.data.gcs || []

  } catch (error) {
    console.error('Erro ao carregar membros:', error)
    showAlert('error', 'Erro', 'Não foi possível carregar os membros')
  } finally {
    loading.value = false
  }
}

function openCreateModal() {
  isEditing.value = false
  editingId.value = null
  resetForm()
  showModal.value = true
}

function editMember(member) {
  isEditing.value = true
  editingId.value = member.id
  form.value = {
    nome: member.nome,
    telefone: member.telefone || '',
    email: member.email || '',
    dataNascimento: member.dataNascimento || '',
    genero: member.genero || '',
    gcId: member.gcId,
    status: member.status,
    observacoes: member.observacoes || ''
  }
  showModal.value = true
}

async function saveMember() {
  try {
    loading.value = true
    const headers = { 'Authorization': `Bearer ${authStore.token}` }

    if (isEditing.value) {
      await axios.put(`${API_URL}/members/${editingId.value}`, form.value, { headers })
      showAlert('success', 'Sucesso!', 'Membro atualizado com sucesso!')
    } else {
      await axios.post(`${API_URL}/members`, form.value, { headers })
      showAlert('success', 'Sucesso!', 'Membro criado com sucesso!')
    }

    closeModal()
    await loadMembers()

  } catch (error) {
    console.error('Erro ao salvar membro:', error)
    showAlert('error', 'Erro ao salvar', error.response?.data?.error || 'Erro ao salvar membro')
  } finally {
    loading.value = false
  }
}

function deleteMember(member) {
  deletingMember.value = member
  showDeleteModal.value = true
}

async function confirmDelete() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    await axios.delete(`${API_URL}/members/${deletingMember.value.id}`, { headers })
    closeDeleteModal()
    showAlert('success', 'Sucesso!', 'Membro excluído com sucesso!')
    await loadMembers()
  } catch (error) {
    console.error('Erro ao excluir membro:', error)
    showAlert('error', 'Erro ao excluir', error.response?.data?.error || 'Erro ao excluir membro')
  }
}

function openTransferModal(member) {
  transferData.value = member
  transferGcId.value = ''
  showTransferModal.value = true
}

async function confirmTransfer() {
  if (!transferGcId.value) {
    showAlert('error', 'Erro', 'Selecione o novo GC')
    return
  }

  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    await axios.post(`${API_URL}/members/${transferData.value.id}/transfer`, {
      newGcId: transferGcId.value
    }, { headers })

    closeTransferModal()
    showAlert('success', 'Sucesso!', 'Membro transferido com sucesso!')
    await loadMembers()

  } catch (error) {
    console.error('Erro ao transferir:', error)
    showAlert('error', 'Erro ao transferir', error.response?.data?.error || 'Erro ao transferir membro')
  }
}

function closeModal() {
  showModal.value = false
  resetForm()
}

function closeTransferModal() {
  showTransferModal.value = false
  transferData.value = null
  transferGcId.value = ''
}

function closeDeleteModal() {
  showDeleteModal.value = false
  deletingMember.value = null
}

function closeAlertModal() {
  showAlertModal.value = false
}

function showAlert(type, title, message) {
  alertType.value = type
  alertTitle.value = title
  alertMessage.value = message
  showAlertModal.value = true
}

function resetForm() {
  form.value = {
    nome: '',
    telefone: '',
    email: '',
    dataNascimento: '',
    genero: '',
    gcId: '',
    status: 'ativo',
    observacoes: ''
  }
}

function limparFiltros() {
  searchTerm.value = ''
  filterStatus.value = ''
  filterGc.value = ''
}

function getStatusClass(status) {
  const classes = {
    ativo: 'bg-green-100 text-green-800',
    ausente: 'bg-yellow-100 text-yellow-800',
    visitante: 'bg-purple-100 text-purple-800',
    transferido: 'bg-blue-100 text-blue-800',
    inativo: 'bg-gray-100 text-gray-800'
  }
  return classes[status] || 'bg-gray-100 text-gray-800'
}

function getStatusLabel(status) {
  const labels = {
    ativo: 'Ativo',
    ausente: 'Ausente',
    visitante: 'Visitante',
    transferido: 'Transferido',
    inativo: 'Inativo'
  }
  return labels[status] || status
}

onMounted(() => {
  loadMembers()
})
</script>