<template>
  <div>
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">{{ gc?.name || 'Carregando...' }}</h1>
        <p class="text-sm text-gray-500 mt-1">{{ getTribeName() }}</p>
      </div>
      <div class="flex gap-2">
        <button v-if="canEdit" @click="openEditModal" class="btn-secondary">✏️ Editar GC</button>
      </div>
    </div>

    <!-- Tabs -->
    <div class="flex gap-4 mb-6 border-b">
      <button @click="activeTab = 'info'" :class="activeTab === 'info' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'" class="px-4 py-2 font-medium">📋 Informações</button>
      <button @click="activeTab = 'members'" :class="activeTab === 'members' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'" class="px-4 py-2 font-medium">👥 Membros</button>
      <button @click="activeTab = 'frequency'" :class="activeTab === 'frequency' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'" class="px-4 py-2 font-medium">📅 Frequência</button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-12">Carregando...</div>

    <!-- Tab: Informações -->
    <div v-else-if="activeTab === 'info'">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div class="card bg-blue-50">
          <p class="text-sm text-gray-600">Membros Ativos</p>
          <p class="text-3xl font-bold text-blue-600">{{ stats.activeMembers || 0 }}</p>
        </div>
        <div class="card bg-green-50">
          <p class="text-sm text-gray-600">Frequência Média</p>
          <p class="text-3xl font-bold text-green-600">{{ stats.avgFrequency || 0 }}%</p>
        </div>
        <div class="card bg-purple-50">
          <p class="text-sm text-gray-600">Reuniões (30d)</p>
          <p class="text-3xl font-bold text-purple-600">{{ stats.meetings30d || 0 }}</p>
        </div>
      </div>

      <div class="card">
        <h3 class="text-lg font-bold mb-4">Detalhes do GC</h3>
        <dl class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <dt class="text-sm text-gray-600">Nome</dt>
            <dd class="font-medium text-gray-900">{{ gc?.name }}</dd>
          </div>
          <div>
            <dt class="text-sm text-gray-600">Líder</dt>
            <dd class="font-medium text-gray-900">{{ gc?.leader || 'Não definido' }}</dd>
          </div>
          <div>
            <dt class="text-sm text-gray-600">Tribo</dt>
            <dd class="font-medium text-gray-900">{{ getTribeName() }}</dd>
          </div>
          <div>
            <dt class="text-sm text-gray-600">Status</dt>
            <dd><span :class="gc?.active ? 'bg-green-100 text-green-800' : 'bg-gray-100'" class="px-2 py-1 text-xs rounded">{{ gc?.active ? 'Ativo' : 'Inativo' }}</span></dd>
          </div>
          <div>
            <dt class="text-sm text-gray-600">📍 Local</dt>
            <dd class="font-medium text-gray-900">{{ gc?.location || 'Não definido' }}</dd>
          </div>
          <div>
            <dt class="text-sm text-gray-600">📅 Dia</dt>
            <dd class="font-medium text-gray-900">{{ gc?.meeting_day || 'Não definido' }}</dd>
          </div>
          <div>
            <dt class="text-sm text-gray-600">⏰ Horário</dt>
            <dd class="font-medium text-gray-900">{{ gc?.meeting_time || 'Não definido' }}</dd>
          </div>
        </dl>
      </div>
    </div>

    <!-- Tab: Membros -->
    <div v-else-if="activeTab === 'members'">
      <div class="card mb-4">
        <button @click="openAddMemberModal" class="btn-primary">➕ Adicionar Membro</button>
      </div>
      <div class="card">
        <table class="min-w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nome</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Telefone</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="members.length === 0"><td colspan="4" class="px-6 py-4 text-center">Nenhum membro</td></tr>
            <tr v-else v-for="member in members" :key="member.id">
              <td class="px-6 py-4">{{ member.nome }}</td>
              <td class="px-6 py-4">{{ member.telefone }}</td>
              <td class="px-6 py-4"><span :class="member.ativo ? 'bg-green-100 text-green-800' : 'bg-gray-100'" class="px-2 py-1 text-xs rounded">{{ member.ativo ? 'Ativo' : 'Inativo' }}</span></td>
              <td class="px-6 py-4">
                <button @click="viewMemberDetails(member)" class="text-blue-600 hover:text-blue-800">Ver detalhes</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Tab: Frequência -->
    <div v-else-if="activeTab === 'frequency'">
      <div class="card mb-4">
        <button @click="openFrequencyModal" class="btn-primary">➕ Registrar Frequência</button>
      </div>
      <div class="card">
        <h3 class="text-lg font-bold mb-4">Últimas Reuniões</h3>
        <div v-if="frequencies.length === 0" class="text-center py-8 text-gray-500">Nenhuma frequência registrada</div>
        <div v-else class="space-y-3">
          <div v-for="freq in frequencies" :key="freq.id" class="border-b pb-3 last:border-b-0">
            <div class="flex justify-between items-center">
              <div>
                <p class="font-medium">{{ formatDate(freq.data) }}</p>
                <p class="text-sm text-gray-600">
                  {{ getPresenceCount(freq) }} presentes
                  <span v-if="freq.tipo" class="ml-2 text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded">
                    {{ getTipoLabel(freq.tipo) }}
                  </span>
                </p>
                <p v-if="freq.observacoes" class="text-xs text-gray-500 mt-1">{{ freq.observacoes }}</p>
              </div>
              <button @click="viewFrequencyDetails(freq)" class="text-blue-600 hover:text-blue-800">Ver lista →</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Editar GC -->
    <div v-if="showEditModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
        <h3 class="text-xl font-bold mb-4">✏️ Editar GC</h3>
        <form @submit.prevent="saveGC" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Nome *</label>
            <input v-model="gcForm.name" required class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Líder</label>
            <input v-model="gcForm.leader" class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Local</label>
            <input v-model="gcForm.location" class="input-field" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-2">Dia</label>
              <select v-model="gcForm.meeting_day" class="input-field">
                <option value="">Selecione...</option>
                <option value="Segunda">Segunda</option>
                <option value="Terça">Terça</option>
                <option value="Quarta">Quarta</option>
                <option value="Quinta">Quinta</option>
                <option value="Sexta">Sexta</option>
                <option value="Sábado">Sábado</option>
                <option value="Domingo">Domingo</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">Horário</label>
              <input v-model="gcForm.meeting_time" type="time" class="input-field" />
            </div>
          </div>
          <div>
            <label class="flex items-center gap-2">
              <input v-model="gcForm.active" type="checkbox" class="rounded" />
              <span class="text-sm font-medium">GC Ativo</span>
            </label>
          </div>
          <div class="flex gap-3">
            <button type="button" @click="closeEditModal" class="flex-1 btn-secondary">Cancelar</button>
            <button type="submit" class="flex-1 btn-primary">Salvar</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Adicionar Membro -->
    <div v-if="showAddMemberModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
        <h3 class="text-xl font-bold mb-4">➕ Adicionar Membro</h3>
        <form @submit.prevent="saveMember" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Nome *</label>
            <input v-model="memberForm.nome" required class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Telefone *</label>
            <input v-model="memberForm.telefone" required class="input-field" placeholder="(00) 00000-0000" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Email</label>
            <input v-model="memberForm.email" type="email" class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Data de Nascimento</label>
            <input v-model="memberForm.data_nascimento" type="date" class="input-field" />
          </div>
          <div>
            <label class="flex items-center gap-2">
              <input v-model="memberForm.ativo" type="checkbox" class="rounded" />
              <span class="text-sm font-medium">Membro Ativo</span>
            </label>
          </div>
          <div class="flex gap-3">
            <button type="button" @click="closeAddMemberModal" class="flex-1 btn-secondary">Cancelar</button>
            <button type="submit" class="flex-1 btn-primary">Adicionar</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Registrar Frequência -->
    <div v-if="showFrequencyModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <h3 class="text-xl font-bold mb-4">📅 Registrar Frequência</h3>
        <form @submit.prevent="saveFrequency" class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-2">Data *</label>
              <input v-model="frequencyForm.data" type="date" required class="input-field" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">Tipo *</label>
              <select v-model="frequencyForm.tipo" required class="input-field">
                <option value="gc">Reunião GC</option>
                <option value="culto_a13">Culto A13</option>
                <option value="domingo">Culto Domingo</option>
              </select>
            </div>
          </div>
          
          <div>
            <label class="block text-sm font-medium mb-2">Membros Presentes *</label>
            <div class="border rounded p-3 max-h-64 overflow-y-auto space-y-2">
              <label v-for="member in members" :key="member.id" class="flex items-center gap-2">
                <input type="checkbox" :value="member.id" v-model="frequencyForm.presentes" class="rounded" />
                <span class="text-sm">{{ member.nome }}</span>
              </label>
              <p v-if="members.length === 0" class="text-sm text-gray-500 text-center py-2">
                Nenhum membro cadastrado
              </p>
            </div>
            <p class="text-xs text-gray-500 mt-1">{{ frequencyForm.presentes.length }} selecionado(s)</p>
          </div>

          <div>
            <label class="block text-sm font-medium mb-2">Observações</label>
            <textarea v-model="frequencyForm.observacoes" rows="3" class="input-field" 
                      placeholder="Ex: Reunião especial, visitantes, etc..."></textarea>
          </div>

          <div class="flex gap-3">
            <button type="button" @click="closeFrequencyModal" class="flex-1 btn-secondary">Cancelar</button>
            <button type="submit" :disabled="frequencyForm.presentes.length === 0" class="flex-1 btn-primary disabled:opacity-50">Registrar</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Detalhes da Frequência -->
    <div v-if="showFrequencyDetailsModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div class="flex justify-between items-center mb-4">
          <h3 class="text-xl font-bold">📋 Detalhes da Reunião</h3>
          <button @click="closeFrequencyDetailsModal" class="text-gray-400 hover:text-gray-600 text-2xl">×</button>
        </div>

        <div v-if="selectedFrequency" class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="text-sm font-medium text-gray-700">Data:</label>
              <p class="text-gray-900 font-medium">{{ formatDate(selectedFrequency.data) }}</p>
            </div>
            <div>
              <label class="text-sm font-medium text-gray-700">Tipo:</label>
              <p class="text-gray-900">
                <span class="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                  {{ getTipoLabel(selectedFrequency.tipo) }}
                </span>
              </p>
            </div>
          </div>

          <div>
            <label class="text-sm font-medium text-gray-700">Total de Presentes:</label>
            <p class="text-3xl font-bold text-green-600">{{ getPresenceCount(selectedFrequency) }}</p>
          </div>

          <div v-if="selectedFrequency.observacoes">
            <label class="text-sm font-medium text-gray-700">Observações:</label>
            <p class="text-gray-900 bg-gray-50 p-3 rounded">{{ selectedFrequency.observacoes }}</p>
          </div>

          <div>
            <label class="text-sm font-medium text-gray-700 mb-2 block">Lista de Presentes:</label>
            <div class="border rounded-lg overflow-hidden">
              <div v-if="getPresenceList(selectedFrequency).length === 0" class="p-4 text-center text-gray-500">
                Nenhum membro registrado
              </div>
              <div v-else class="divide-y">
                <div v-for="(memberName, index) in getPresenceList(selectedFrequency)" :key="index" 
                     class="p-3 hover:bg-gray-50 flex items-center gap-2">
                  <span class="text-green-600">✓</span>
                  <span class="text-gray-900">{{ memberName }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="flex gap-3 pt-4 border-t">
            <button @click="closeFrequencyDetailsModal" class="flex-1 btn-primary">Fechar</button>
          </div>
        </div>
      </div>
    </div>

    <AlertModal ref="alertModal" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'
import AlertModal from '@/components/AlertModal.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const alertModal = ref(null)
const loading = ref(false)
const activeTab = ref('info')
const gc = ref(null)
const tribe = ref(null)
const members = ref([])
const frequencies = ref([])
const stats = ref({})

const showEditModal = ref(false)
const showAddMemberModal = ref(false)
const showFrequencyModal = ref(false)
const showFrequencyDetailsModal = ref(false)
const selectedFrequency = ref(null)

const gcForm = ref({
  name: '',
  leader: '',
  location: '',
  meeting_day: '',
  meeting_time: '',
  active: true
})

const memberForm = ref({
  nome: '',
  telefone: '',
  email: '',
  data_nascimento: '',
  ativo: true
})

const frequencyForm = ref({
  data: new Date().toISOString().slice(0, 10),
  tipo: 'gc',
  presentes: [],
  observacoes: ''
})

const gcId = route.params.id
const canEdit = computed(() => ['ivv_admin', 'coordenador_ivv', 'lider_tribo', 'tribe_leader'].includes(authStore.userRole))

async function loadGC() {
  loading.value = true
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const res = await axios.get(`${API_URL}/gcs/${gcId}`, { headers })
    gc.value = res.data.gc
    
    if (gc.value.tribe_id) {
      const tribeRes = await axios.get(`${API_URL}/tribes/${gc.value.tribe_id}`, { headers })
      tribe.value = tribeRes.data.tribe
    }
  } catch (error) {
    console.error('Erro ao carregar GC:', error)
  }
  loading.value = false
}

async function loadMembers() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const res = await axios.get(`${API_URL}/members`, { headers, params: { gc_id: gcId } })
    members.value = res.data.members || []
    stats.value.activeMembers = members.value.filter(m => m.ativo).length
  } catch (error) {
    console.error('Erro ao carregar membros:', error)
  }
}

async function loadFrequencies() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    console.log('🔍 Buscando frequências/eventos para GC:', gcId)
    
    // Tentar buscar de attendance primeiro
    const attendanceRes = await axios.get(`${API_URL}/attendance`, { headers, params: { gc_id: gcId } })
    console.log('📊 Attendances:', attendanceRes.data)
    
    // Também buscar eventos
    let events = []
    try {
      const eventsRes = await axios.get(`${API_URL}/events`, { headers })
      console.log('📅 Eventos:', eventsRes.data)
      
      // Filtrar eventos deste GC
      events = (eventsRes.data.events || []).filter(e => e.gcId === gcId)
      console.log('🎯 Eventos filtrados para este GC:', events)
    } catch (err) {
      console.log('⚠️ Endpoint /events não disponível')
    }
    
    // Combinar attendances e events
    const attendanceList = attendanceRes.data.attendances || attendanceRes.data.frequencies || []
    const combinedList = [...attendanceList, ...events]
    
    console.log('📋 Total combinado:', combinedList.length)
    
    // Ordenar por data mais recente primeiro
    frequencies.value = combinedList.sort((a, b) => {
      return new Date(b.data) - new Date(a.data)
    })
    
    console.log('✅ Frequências carregadas:', frequencies.value)
    
    // Calcular estatísticas
    stats.value.meetings30d = frequencies.value.filter(f => {
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
      return new Date(f.data) >= thirtyDaysAgo
    }).length
    
  } catch (error) {
    console.error('❌ Erro ao carregar frequências:', error)
  }
}

function getTribeName() {
  return tribe.value?.name || 'Carregando...'
}

function formatDate(d) {
  return d ? new Date(d).toLocaleDateString('pt-BR') : 'N/A'
}

function getPresenceCount(freq) {
  // Se presentes é array, retorna o length
  if (Array.isArray(freq.presentes)) {
    return freq.presentes.length
  }
  // Se presentes é número, retorna direto
  if (typeof freq.presentes === 'number') {
    return freq.presentes
  }
  return 0
}

function getTipoLabel(tipo) {
  const labels = {
    'gc': 'Reunião GC',
    'culto_a13': 'Culto A13',
    'domingo': 'Culto Domingo'
  }
  return labels[tipo] || tipo
}

function openEditModal() {
  gcForm.value = {
    name: gc.value.name,
    leader: gc.value.leader || '',
    location: gc.value.location || '',
    meeting_day: gc.value.meeting_day || '',
    meeting_time: gc.value.meeting_time || '',
    active: gc.value.active !== false
  }
  showEditModal.value = true
}

function closeEditModal() {
  showEditModal.value = false
}

async function saveGC() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    await axios.put(`${API_URL}/gcs/${gcId}`, gcForm.value, { headers })
    await alertModal.value.showAlert('GC atualizado com sucesso!', 'success')
    closeEditModal()
    await loadGC()
  } catch (error) {
    await alertModal.value.showAlert('Erro ao atualizar GC', 'error')
  }
}

function openAddMemberModal() {
  memberForm.value = {
    nome: '',
    telefone: '',
    email: '',
    data_nascimento: '',
    ativo: true
  }
  showAddMemberModal.value = true
}

function closeAddMemberModal() {
  showAddMemberModal.value = false
}

async function saveMember() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const data = {
      ...memberForm.value,
      gc_id: gcId,
      tribe_id: gc.value.tribe_id
    }
    await axios.post(`${API_URL}/members`, data, { headers })
    await alertModal.value.showAlert('Membro adicionado com sucesso!', 'success')
    closeAddMemberModal()
    await loadMembers()
  } catch (error) {
    await alertModal.value.showAlert('Erro ao adicionar membro', 'error')
  }
}

function openFrequencyModal() {
  frequencyForm.value = {
    data: new Date().toISOString().slice(0, 10),
    tipo: 'gc',
    presentes: [],
    observacoes: ''
  }
  showFrequencyModal.value = true
}

function closeFrequencyModal() {
  showFrequencyModal.value = false
}

async function saveFrequency() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const data = {
      gc_id: gcId,
      data: frequencyForm.value.data,
      tipo: frequencyForm.value.tipo,
      presentes: frequencyForm.value.presentes,
      observacoes: frequencyForm.value.observacoes
    }
    
    console.log('📤 Salvando frequência:', data)
    const response = await axios.post(`${API_URL}/attendance`, data, { headers })
    console.log('✅ Frequência salva:', response.data)
    
    await alertModal.value.showAlert('Frequência registrada com sucesso!', 'success')
    closeFrequencyModal()
    
    // Recarregar frequências
    await loadFrequencies()
  } catch (error) {
    console.error('❌ Erro ao registrar frequência:', error)
    await alertModal.value.showAlert('Erro ao registrar frequência: ' + (error.response?.data?.message || error.message), 'error')
  }
}

function viewMemberDetails(member) {
  router.push(`/members/${member.id}`)
}

function viewFrequencyDetails(freq) {
  selectedFrequency.value = freq
  showFrequencyDetailsModal.value = true
}

function closeFrequencyDetailsModal() {
  showFrequencyDetailsModal.value = false
  selectedFrequency.value = null
}

function getPresenceList(freq) {
  // Se presentes é array de IDs, buscar nomes dos membros
  if (Array.isArray(freq.presentes)) {
    return freq.presentes.map(memberId => {
      const member = members.value.find(m => m.id === memberId)
      return member?.nome || 'Membro não encontrado'
    })
  }
  
  // Se tem uma lista de nomes (do evento)
  if (freq.presentesList && Array.isArray(freq.presentesList)) {
    return freq.presentesList
  }
  
  return []
}

onMounted(async () => {
  await loadGC()
  await loadMembers()
  await loadFrequencies()
})
</script>
