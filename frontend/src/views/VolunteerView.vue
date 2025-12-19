<template>
  <div>
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">🎯 Voluntariado & Departamentos</h1>
        <p class="text-sm text-gray-500 mt-1">Gestão de voluntários e escalas de serviço</p>
      </div>
      <div class="flex gap-2">
        <button v-if="isCoordenador" @click="openMinistryModal" class="btn-secondary">➕ Departamento</button>
        <button v-if="canCreateVolunteer" @click="openVolunteerModal" class="btn-primary">➕ Voluntário</button>
      </div>
    </div>

    <div class="flex gap-4 mb-6 border-b">
      <button @click="activeTab = 'volunteers'" :class="activeTab === 'volunteers' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'" class="px-4 py-2 font-medium">👥 Voluntários</button>
      <button @click="activeTab = 'ministries'" :class="activeTab === 'ministries' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'" class="px-4 py-2 font-medium">🎯 Departamentos</button>
      <button @click="activeTab = 'rosters'" :class="activeTab === 'rosters' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'" class="px-4 py-2 font-medium">📅 Escalas</button>
      <button @click="activeTab = 'stats'" :class="activeTab === 'stats' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'" class="px-4 py-2 font-medium">📊 Estatísticas</button>
    </div>

    <div v-if="activeTab === 'volunteers'">
      <div class="card mb-4">
        <div class="flex gap-4">
          <select v-model="filterMinistry" @change="loadVolunteers" class="input-field">
            <option value="">Todos os departamentos</option>
            <option v-for="m in ministries" :key="m.id" :value="m.id">{{ m.nome }}</option>
          </select>
        </div>
      </div>
      <div class="card">
        <table class="min-w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nome</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contato</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Departamentos</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading"><td colspan="4" class="px-6 py-4 text-center">Carregando...</td></tr>
            <tr v-else-if="volunteers.length === 0"><td colspan="4" class="px-6 py-4 text-center">Nenhum voluntário</td></tr>
            <tr v-else v-for="v in volunteers" :key="v.id">
              <td class="px-6 py-4">{{ v.nome }}</td>
              <td class="px-6 py-4">{{ v.contato }}</td>
              <td class="px-6 py-4">
                <span v-for="mId in v.ministries" :key="mId" class="text-xs bg-blue-100 px-2 py-1 rounded mr-1">{{ getMinistryName(mId) }}</span>
              </td>
              <td class="px-6 py-4"><span :class="v.ativo ? 'bg-green-100 text-green-800' : 'bg-gray-100'" class="px-2 py-1 text-xs rounded">{{ v.ativo ? 'Ativo' : 'Inativo' }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="activeTab === 'ministries'" class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div v-if="loading" class="card">Carregando...</div>
      <div v-else-if="ministries.length === 0" class="card col-span-3 text-center py-8">
        <p class="text-gray-600 mb-4">Nenhum departamento cadastrado</p>
        <button v-if="isCoordenador" @click="openMinistryModal" class="btn-primary">➕ Cadastrar Primeiro Departamento</button>
      </div>
      <div v-else v-for="m in ministries" :key="m.id" class="card hover:shadow-lg transition-shadow">
        <div class="flex justify-between items-start mb-2">
          <h3 class="font-bold text-lg">🎯 {{ m.nome }}</h3>
          <button v-if="isCoordenador" @click="editMinistry(m)" class="text-blue-600 text-sm">✏️</button>
        </div>
        <p class="text-sm text-gray-600 mb-3">{{ m.descricao || 'Sem descrição' }}</p>
        <div class="flex items-center justify-between text-xs">
          <span class="text-gray-500">{{ getVolunteerCountByMinistry(m.id) }} voluntário(s)</span>
          <button @click="requestVolunteersForMinistry(m)" class="text-green-600 hover:text-green-800">
            📢 Solicitar Ajuda
          </button>
        </div>
      </div>
    </div>

    <div v-if="activeTab === 'rosters'">
      <div class="card mb-4">
        <button v-if="canCreateVolunteer" @click="openRosterModal" class="btn-primary">➕ Nova Escala</button>
      </div>
      <div class="space-y-4">
        <div v-if="loading" class="card">Carregando...</div>
        <div v-else-if="rosters.length === 0" class="card text-center py-8">
          <p class="text-gray-500">Nenhuma escala cadastrada</p>
        </div>
        <div v-else v-for="r in rosters" :key="r.id" class="card">
          <div class="flex justify-between items-start mb-3">
            <div>
              <h3 class="font-bold text-lg">🎯 {{ getMinistryName(r.ministryId) }}</h3>
              <p class="text-sm text-gray-600">📅 {{ formatDate(r.data) }} às {{ r.horario || 'Horário não definido' }}</p>
              <p v-if="r.local" class="text-sm text-gray-500">📍 {{ r.local }}</p>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                {{ r.confirmacoes?.filter(c => c.confirmado).length || 0 }}/{{ r.confirmacoes?.length || 0 }} confirmados
              </span>
              <button v-if="isCoordenador" 
                      @click="deleteRoster(r.id)" 
                      class="text-red-600 hover:text-red-800 text-sm"
                      title="Excluir escala">
                🗑️
              </button>
            </div>
          </div>
          <div v-if="r.confirmacoes?.length" class="space-y-2 mt-3">
            <p class="text-xs font-medium text-gray-500 uppercase">Voluntários Escalados:</p>
            <div v-for="conf in r.confirmacoes" :key="conf.volunteerId" class="flex items-center justify-between bg-gray-50 p-2 rounded">
              <div class="flex items-center gap-2">
                <span class="text-sm">{{ getVolunteerName(conf.volunteerId) }}</span>
                <a v-if="getVolunteerPhone(conf.volunteerId)" 
                   :href="`https://wa.me/55${getVolunteerPhone(conf.volunteerId).replace(/\D/g, '')}`" 
                   target="_blank"
                   class="text-green-600 hover:text-green-800 text-xs">
                  💬
                </a>
              </div>
              <div class="flex items-center gap-2">
                <span :class="conf.confirmado ? 'text-green-600' : 'text-gray-400'">
                  {{ conf.confirmado ? '✅ Confirmado' : '⏳ Pendente' }}
                </span>
                <button v-if="canCreateVolunteer" 
                        @click="toggleConfirmation(r.id, conf)"
                        :class="conf.confirmado ? 'text-red-600 hover:text-red-800' : 'text-green-600 hover:text-green-800'"
                        class="text-xs"
                        :title="conf.confirmado ? 'Desconfirmar' : 'Confirmar'">
                  {{ conf.confirmado ? '❌' : '✅' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="activeTab === 'stats'" class="grid grid-cols-4 gap-6">
      <div class="card bg-blue-50"><p class="text-sm">Total</p><p class="text-3xl font-bold">{{ stats.totalVolunteers || 0 }}</p></div>
      <div class="card bg-green-50"><p class="text-sm">Ativos</p><p class="text-3xl font-bold">{{ stats.activeVolunteers || 0 }}</p></div>
      <div class="card bg-purple-50"><p class="text-sm">Departamentos</p><p class="text-3xl font-bold">{{ stats.totalMinistries || 0 }}</p></div>
      <div class="card bg-orange-50"><p class="text-sm">Escalas</p><p class="text-3xl font-bold">{{ stats.totalRosters || 0 }}</p></div>
    </div>

    <div v-if="showMinistryModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
        <h3 class="text-xl font-bold mb-4">{{ editingMinistry ? '✏️ Editar' : '➕ Novo' }} Departamento</h3>
        <form @submit.prevent="saveMinistry" class="space-y-4">
          <div><label class="block text-sm font-medium mb-2">Nome *</label><input v-model="ministryForm.nome" required class="input-field" /></div>
          <div><label class="block text-sm font-medium mb-2">Descrição</label><textarea v-model="ministryForm.descricao" rows="3" class="input-field"></textarea></div>
          <div class="flex gap-3">
            <button type="button" @click="closeMinistryModal" class="flex-1 btn-secondary">Cancelar</button>
            <button type="submit" class="flex-1 btn-primary">Salvar</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showVolunteerModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
        <h3 class="text-xl font-bold mb-4">Novo Voluntário</h3>
        <form @submit.prevent="saveVolunteer" class="space-y-4">
          <div><label class="block text-sm font-medium mb-2">Nome *</label><input v-model="volunteerForm.nome" required class="input-field" /></div>
          <div><label class="block text-sm font-medium mb-2">Contato *</label><input v-model="volunteerForm.contato" required class="input-field" /></div>
          <div><label class="block text-sm font-medium mb-2">Departamentos</label>
            <div class="space-y-2">
              <label v-for="m in ministries" :key="m.id" class="flex items-center gap-2">
                <input type="checkbox" :value="m.id" v-model="volunteerForm.ministries" class="rounded">
                <span class="text-sm">{{ m.nome }}</span>
              </label>
            </div>
          </div>
          <div class="flex gap-3">
            <button type="button" @click="closeVolunteerModal" class="flex-1 btn-secondary">Cancelar</button>
            <button type="submit" class="flex-1 btn-primary">Salvar</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showRosterModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
        <h3 class="text-xl font-bold mb-4">Nova Escala</h3>
        <form @submit.prevent="saveRoster" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Departamento *</label>
            <select v-model="rosterForm.ministryId" required @change="filterVolunteersByMinistry" class="input-field">
              <option value="">Selecione...</option>
              <option v-for="m in ministries" :key="m.id" :value="m.id">{{ m.nome }}</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Data *</label>
            <input v-model="rosterForm.data" type="date" required class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Horário *</label>
            <input v-model="rosterForm.horario" type="time" required class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Local</label>
            <input v-model="rosterForm.local" class="input-field" placeholder="Ex: Auditório Principal" />
          </div>
          <div v-if="rosterForm.ministryId">
            <label class="block text-sm font-medium mb-2">Selecionar Voluntários *</label>
            <div class="border rounded p-3 max-h-48 overflow-y-auto space-y-2">
              <label v-for="v in availableVolunteersForRoster" :key="v.id" class="flex items-center gap-2">
                <input type="checkbox" :value="v.id" v-model="rosterForm.volunteerIds" class="rounded">
                <span class="text-sm">{{ v.nome }}</span>
              </label>
              <p v-if="availableVolunteersForRoster.length === 0" class="text-sm text-gray-500 text-center py-2">
                Nenhum voluntário neste departamento
              </p>
            </div>
          </div>
          <div class="flex gap-3">
            <button type="button" @click="closeRosterModal" class="flex-1 btn-secondary">Cancelar</button>
            <button type="submit" :disabled="rosterForm.volunteerIds.length === 0" class="flex-1 btn-primary disabled:opacity-50">Criar</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Solicitar Voluntários -->
    <div v-if="showRequestModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
        <h3 class="text-xl font-bold mb-4">📢 Solicitar Voluntários - {{ requestForm.ministry?.nome }}</h3>
        <form @submit.prevent="sendVolunteerRequest" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Data *</label>
            <input v-model="requestForm.data" type="date" required class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Horário *</label>
            <input v-model="requestForm.horario" type="time" required class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Local *</label>
            <input v-model="requestForm.local" required class="input-field" placeholder="Ex: Auditório Principal" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Descrição/Detalhes</label>
            <textarea v-model="requestForm.descricao" rows="4" class="input-field" 
                      placeholder="Ex: Precisamos de 3 voluntários para recepção..."></textarea>
          </div>
          <div class="bg-blue-50 border border-blue-200 rounded p-3 text-sm">
            <p class="text-blue-800">ℹ️ Isso criará um aviso fixado para todos verem!</p>
          </div>
          <div class="flex gap-3">
            <button type="button" @click="closeRequestModal" class="flex-1 btn-secondary">Cancelar</button>
            <button type="submit" class="flex-1 btn-primary">📢 Publicar Solicitação</button>
          </div>
        </form>
      </div>
    </div>
  </div>

  <!-- Alert Modal -->
  <AlertModal ref="alertModal" />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'
import AlertModal from '@/components/AlertModal.vue'

const authStore = useAuthStore()
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const alertModal = ref(null)

const activeTab = ref('volunteers')
const loading = ref(false)
const volunteers = ref([])
const ministries = ref([])
const rosters = ref([])
const stats = ref({})
const filterMinistry = ref('')

const showMinistryModal = ref(false)
const showVolunteerModal = ref(false)
const showRosterModal = ref(false)
const showRequestModal = ref(false)

const ministryForm = ref({ nome: '', descricao: '' })
const volunteerForm = ref({ nome: '', contato: '', ministries: [] })
const rosterForm = ref({ ministryId: '', data: '', horario: '', local: '', volunteerIds: [] })
const requestForm = ref({ ministryId: '', ministry: null, data: '', horario: '', local: '', descricao: '' })

const editingMinistry = ref(null)

const userRole = computed(() => authStore.userRole)
const isCoordenador = computed(() => ['coordenador', 'coordenador_ivv', 'ivv_admin'].includes(userRole.value))
const canCreateVolunteer = computed(() => isCoordenador.value || ['lider_tribo', 'tribe_leader', 'supervisor'].includes(userRole.value))

const availableVolunteersForRoster = computed(() => {
  if (!rosterForm.value.ministryId) return []
  return volunteers.value.filter(v => 
    v.ministries?.includes(rosterForm.value.ministryId) && v.ativo
  )
})

async function loadMinistries() {
  const headers = { 'Authorization': `Bearer ${authStore.token}` }
  const res = await axios.get(`${API_URL}/volunteer/ministries`, { headers })
  ministries.value = res.data.ministries || []
}

async function loadVolunteers() {
  loading.value = true
  const headers = { 'Authorization': `Bearer ${authStore.token}` }
  const params = {}
  if (filterMinistry.value) params.ministryId = filterMinistry.value
  const res = await axios.get(`${API_URL}/volunteer/volunteers`, { headers, params })
  volunteers.value = res.data.volunteers || []
  loading.value = false
}

async function loadRosters() {
  const headers = { 'Authorization': `Bearer ${authStore.token}` }
  const res = await axios.get(`${API_URL}/volunteer/rosters`, { headers })
  rosters.value = res.data.rosters || []
}

async function loadStats() {
  const headers = { 'Authorization': `Bearer ${authStore.token}` }
  const res = await axios.get(`${API_URL}/volunteer/stats`, { headers })
  stats.value = res.data.stats || {}
}

function openMinistryModal() {
  editingMinistry.value = null
  ministryForm.value = { nome: '', descricao: '' }
  showMinistryModal.value = true
}

function editMinistry(m) {
  editingMinistry.value = m
  ministryForm.value = { nome: m.nome, descricao: m.descricao }
  showMinistryModal.value = true
}

async function saveMinistry() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    if (editingMinistry.value) {
      await axios.put(`${API_URL}/volunteer/ministries/${editingMinistry.value.id}`, ministryForm.value, { headers })
      await alertModal.value.showAlert('Departamento atualizado com sucesso!', 'success')
    } else {
      await axios.post(`${API_URL}/volunteer/ministries`, ministryForm.value, { headers })
      await alertModal.value.showAlert('Departamento criado com sucesso!', 'success')
    }
    closeMinistryModal()
    await loadMinistries()
    await loadStats()
  } catch (error) {
    await alertModal.value.showAlert('Erro ao salvar departamento', 'error')
  }
}

function getVolunteerCountByMinistry(ministryId) {
  return volunteers.value.filter(v => v.ministries?.includes(ministryId) && v.ativo).length
}

function requestVolunteersForMinistry(ministry) {
  requestForm.value = {
    ministryId: ministry.id,
    ministry: ministry,
    data: '',
    horario: '',
    local: '',
    descricao: ''
  }
  showRequestModal.value = true
}

async function sendVolunteerRequest() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    
    const announcement = {
      titulo: `📢 Voluntários Necessários - ${requestForm.value.ministry.nome}`,
      mensagem: `Precisamos de voluntários para o departamento de ${requestForm.value.ministry.nome}!\n\nData: ${formatDate(requestForm.value.data)}\nHorário: ${requestForm.value.horario}\nLocal: ${requestForm.value.local}\n\n${requestForm.value.descricao}\n\nSe você pode ajudar, entre em contato!`,
      scope: 'global',
      fixado: true
    }
    
    await axios.post(`${API_URL}/announcements`, announcement, { headers })
    await alertModal.value.showAlert('Solicitação de voluntários publicada nos avisos!', 'success')
    closeRequestModal()
    
  } catch (error) {
    console.error('Erro ao enviar solicitação:', error)
    await alertModal.value.showAlert('Erro ao publicar solicitação', 'error')
  }
}

function closeRequestModal() {
  showRequestModal.value = false
  requestForm.value = { ministryId: '', ministry: null, data: '', horario: '', local: '', descricao: '' }
}

function openVolunteerModal() {
  volunteerForm.value = { nome: '', contato: '', ministries: [] }
  showVolunteerModal.value = true
}

async function saveVolunteer() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    await axios.post(`${API_URL}/volunteer/volunteers`, volunteerForm.value, { headers })
    await alertModal.value.showAlert('Voluntário cadastrado com sucesso!', 'success')
    closeVolunteerModal()
    await loadVolunteers()
  } catch (error) {
    await alertModal.value.showAlert('Erro ao cadastrar voluntário', 'error')
  }
}

function openRosterModal() {
  rosterForm.value = { ministryId: '', data: '', horario: '', local: '', volunteerIds: [] }
  showRosterModal.value = true
}

function filterVolunteersByMinistry() {
  // Limpar seleção ao trocar de departamento
  rosterForm.value.volunteerIds = []
}

async function saveRoster() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    await axios.post(`${API_URL}/volunteer/rosters`, rosterForm.value, { headers })
    await alertModal.value.showAlert('Escala criada com sucesso!', 'success')
    closeRosterModal()
    await loadRosters()
  } catch (error) {
    console.error('Erro ao criar escala:', error)
    await alertModal.value.showAlert('Erro ao criar escala: ' + (error.response?.data?.error || error.message), 'error')
  }
}

async function toggleConfirmation(rosterId, confirmation) {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const novoStatus = !confirmation.confirmado
    
    await axios.post(`${API_URL}/volunteer/rosters/${rosterId}/confirm`, {
      volunteerId: confirmation.volunteerId,
      confirmado: novoStatus
    }, { headers })
    
    // Atualizar localmente
    const roster = rosters.value.find(r => r.id === rosterId)
    if (roster) {
      const conf = roster.confirmacoes.find(c => c.volunteerId === confirmation.volunteerId)
      if (conf) {
        conf.confirmado = novoStatus
      }
    }
  } catch (error) {
    console.error('Erro ao confirmar:', error)
    await alertModal.value.showAlert('Erro ao atualizar confirmação', 'error')
  }
}

async function deleteRoster(rosterId) {
  const confirmed = await alertModal.value.showAlert(
    'Tem certeza que deseja excluir esta escala? Esta ação não pode ser desfeita.',
    'confirm'
  )
  
  if (!confirmed) return
  
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    await axios.delete(`${API_URL}/volunteer/rosters/${rosterId}`, { headers })
    
    // Remover localmente
    rosters.value = rosters.value.filter(r => r.id !== rosterId)
    await loadStats()
    await alertModal.value.showAlert('Escala excluída com sucesso!', 'success')
    
  } catch (error) {
    console.error('Erro ao excluir escala:', error)
    await alertModal.value.showAlert('Erro ao excluir escala', 'error')
  }
}

function getMinistryName(id) {
  return ministries.value.find(m => m.id === id)?.nome || 'N/A'
}

function getVolunteerName(id) {
  return volunteers.value.find(v => v.id === id)?.nome || 'N/A'
}

function getVolunteerPhone(id) {
  return volunteers.value.find(v => v.id === id)?.contato || ''
}

function formatDate(d) {
  return d ? new Date(d).toLocaleDateString('pt-BR') : 'N/A'
}

function closeMinistryModal() { showMinistryModal.value = false }
function closeVolunteerModal() { showVolunteerModal.value = false }
function closeRosterModal() { showRosterModal.value = false }

onMounted(async () => {
  await loadMinistries()
  await loadVolunteers()
  await loadRosters()
  await loadStats()
})
</script>