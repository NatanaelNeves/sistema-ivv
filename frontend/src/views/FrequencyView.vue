<template>
  <div>
    <!-- Header -->
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">📅 Calendário de Eventos</h1>
        <p class="text-sm text-gray-500 mt-1">Gerencie eventos de GCs e Cultos</p>
      </div>
      <button @click="openCreateEventModal" class="btn-primary">
        ➕ Criar Evento
      </button>
    </div>

    <!-- Estatísticas -->
    <div class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      <div class="card bg-blue-50">
        <p class="text-sm text-gray-600">Total Eventos</p>
        <p class="text-2xl font-bold text-blue-600">{{ stats.totalEventos || 0 }}</p>
      </div>
      <div class="card bg-green-50">
        <p class="text-sm text-gray-600">Reuniões GC</p>
        <p class="text-2xl font-bold text-green-600">{{ stats.eventosGC || 0 }}</p>
      </div>
      <div class="card bg-purple-50">
        <p class="text-sm text-gray-600">Cultos A13</p>
        <p class="text-2xl font-bold text-purple-600">{{ stats.eventosA13 || 0 }}</p>
      </div>
      <div class="card bg-orange-50">
        <p class="text-sm text-gray-600">Cultos Domingo</p>
        <p class="text-2xl font-bold text-orange-600">{{ stats.eventosDomingo || 0 }}</p>
      </div>
      <div class="card bg-yellow-50">
        <p class="text-sm text-gray-600">Média Presença</p>
        <p class="text-2xl font-bold text-yellow-600">{{ stats.mediaPresenca || 0 }}%</p>
      </div>
    </div>

    <!-- Filtros -->
    <div class="card mb-6">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <select v-model="filterTipo" @change="loadEvents" class="input-field">
          <option value="">Todos os tipos</option>
          <option value="gc">🟩 Reunião de GC</option>
          <option value="culto_a13">🟦 Culto A13</option>
          <option value="culto_domingo">🟧 Culto Domingo</option>
        </select>
        <select v-if="canFilterByGc" v-model="filterGc" @change="loadEvents" class="input-field">
          <option value="">Todos os GCs</option>
          <option v-for="gc in gcs" :key="gc.id" :value="gc.id">{{ gc.name }}</option>
        </select>
        <select v-if="canFilterByTribe" v-model="filterTribe" @change="loadEvents" class="input-field">
          <option value="">Todas as tribos</option>
          <option v-for="tribe in tribes" :key="tribe.id" :value="tribe.id">{{ tribe.name }}</option>
        </select>
        <button @click="clearFilters" class="btn-secondary">
          🔄 Limpar Filtros
        </button>
      </div>
    </div>

    <!-- Calendário -->
    <div class="card">
      <FullCalendar 
        v-if="calendarOptions"
        :options="calendarOptions"
        class="frequency-calendar"
      />
    </div>

    <!-- Modal Criar/Editar Evento -->
    <div v-if="showEventModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" @click.self="closeEventModal">
      <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-xl font-bold text-gray-900">
            {{ isEditingEvent ? '✏️ Editar Evento' : '➕ Criar Evento' }}
          </h3>
          <button @click="closeEventModal" class="text-gray-400 hover:text-gray-600">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <form @submit.prevent="saveEvent" class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="md:col-span-2">
              <label class="block text-sm font-medium text-gray-700 mb-2">Nome do Evento *</label>
              <input v-model="eventForm.nome" type="text" required class="input-field" placeholder="Ex: GC Moriá - Encontro Semanal" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Tipo *</label>
              <select v-model="eventForm.tipo" required class="input-field" @change="onTipoChange">
                <option value="">Selecione...</option>
                <option value="gc">🟩 Reunião de GC</option>
                <option value="culto_a13">🟦 Culto A13</option>
                <option value="culto_domingo">🟧 Culto Domingo</option>
              </select>
            </div>

            <div v-if="eventForm.tipo === 'gc'">
              <label class="block text-sm font-medium text-gray-700 mb-2">GC *</label>
              <select v-model="eventForm.gcId" required class="input-field">
                <option value="">Selecione um GC...</option>
                <option v-for="gc in gcs" :key="gc.id" :value="gc.id">{{ gc.name }}</option>
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Data *</label>
              <input v-model="eventForm.data" type="date" required class="input-field" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Hora *</label>
              <input v-model="eventForm.hora" type="time" required class="input-field" />
            </div>

            <div class="md:col-span-2">
              <label class="block text-sm font-medium text-gray-700 mb-2">Local</label>
              <input v-model="eventForm.local" type="text" class="input-field" placeholder="Ex: Casa do Natan" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Recorrência</label>
              <select v-model="eventForm.recorrencia" class="input-field">
                <option value="nenhuma">Nenhuma</option>
                <option value="semanal">Semanal (cria 12 eventos)</option>
                <option value="mensal">Mensal (cria 12 eventos)</option>
              </select>
              <p v-if="eventForm.recorrencia !== 'nenhuma'" class="text-xs text-blue-600 mt-1">
                ℹ️ Serão criados automaticamente {{ eventForm.recorrencia === 'semanal' ? '12 eventos semanais' : '12 eventos mensais' }}
              </p>
            </div>

            <div class="md:col-span-2">
              <label class="block text-sm font-medium text-gray-700 mb-2">Observações</label>
              <textarea v-model="eventForm.observacoes" rows="3" class="input-field resize-none" placeholder="Ex: Tema: Comunhão e Fé"></textarea>
            </div>
          </div>

          <div class="flex gap-3 pt-4">
            <button type="button" @click="closeEventModal" class="flex-1 btn-secondary">Cancelar</button>
            <button type="submit" class="flex-1 btn-primary">{{ isEditingEvent ? 'Salvar' : 'Criar' }}</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Detalhes do Evento -->
    <div v-if="showDetailsModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" @click.self="closeDetailsModal">
      <div class="bg-white rounded-lg shadow-xl max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-xl font-bold text-gray-900">{{ selectedEvent?.title }}</h3>
          <button @click="closeDetailsModal" class="text-gray-400 hover:text-gray-600">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <div v-if="selectedEvent" class="space-y-4">
          <!-- Informações do Evento -->
          <div class="bg-gray-50 rounded-lg p-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <p class="text-xs text-gray-500">Tipo</p>
                <p class="text-sm font-medium">{{ getTipoLabel(selectedEvent.extendedProps.tipo) }}</p>
              </div>
              <div>
                <p class="text-xs text-gray-500">Status</p>
                <p class="text-sm font-medium">{{ getStatusLabel(selectedEvent.extendedProps.status) }}</p>
              </div>
              <div>
                <p class="text-xs text-gray-500">Data e Hora</p>
                <p class="text-sm font-medium">{{ formatEventDate(selectedEvent.start) }}</p>
              </div>
              <div v-if="selectedEvent.extendedProps.local">
                <p class="text-xs text-gray-500">Local</p>
                <p class="text-sm font-medium">{{ selectedEvent.extendedProps.local }}</p>
              </div>
              <div v-if="selectedEvent.extendedProps.gcNome" class="col-span-2">
                <p class="text-xs text-gray-500">GC</p>
                <p class="text-sm font-medium">{{ selectedEvent.extendedProps.gcNome }}</p>
              </div>
            </div>
            <div v-if="selectedEvent.extendedProps.observacoes" class="mt-3">
              <p class="text-xs text-gray-500">Observações</p>
              <p class="text-sm italic">{{ selectedEvent.extendedProps.observacoes }}</p>
            </div>
          </div>

          <!-- Ações -->
          <div class="flex flex-wrap gap-3">
            <button 
              v-if="selectedEvent.extendedProps.status === 'agendado'" 
              @click="openAttendanceModal" 
              class="flex-1 btn-primary"
            >
              ✅ Marcar Presença
            </button>
            <button 
              v-if="selectedEvent.extendedProps.status === 'concluído'" 
              @click="viewAttendance" 
              class="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
            >
              👁️ Ver Presença
            </button>
            <button @click="editEvent" class="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
              ✏️ Editar
            </button>
            <button @click="deleteEvent" class="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700">
              🗑️ Excluir
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Marcar Presença -->
    <div v-if="showAttendanceModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" @click.self="closeAttendanceModal">
      <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-xl font-bold text-gray-900">✅ Marcar Presença</h3>
          <button @click="closeAttendanceModal" class="text-gray-400 hover:text-gray-600">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
          <p class="text-sm text-blue-800"><strong>Evento:</strong> {{ selectedEvent?.title }}</p>
          <p class="text-sm text-blue-800"><strong>Data:</strong> {{ formatEventDate(selectedEvent?.start) }}</p>
        </div>

        <form @submit.prevent="saveAttendance" class="space-y-4">
          <!-- Lista de Membros com Checkbox -->
          <div v-if="eventMembers.length > 0">
            <div class="flex items-center justify-between mb-2">
              <label class="block text-sm font-medium text-gray-700">Membros *</label>
              <button type="button" @click="toggleAllMembers" class="text-sm text-blue-600 hover:text-blue-800">
                {{ allMembersPresent ? '❌ Desmarcar todos' : '✅ Marcar todos' }}
              </button>
            </div>
            <div class="border border-gray-300 rounded-lg p-4 max-h-96 overflow-y-auto">
              <div class="space-y-2">
                <label v-for="member in eventMembers" :key="member.membroId" 
                  class="flex items-center p-3 hover:bg-gray-50 rounded cursor-pointer border"
                  :class="member.presente ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'"
                >
                  <input 
                    type="checkbox" 
                    v-model="member.presente"
                    class="w-5 h-5 text-green-600 border-gray-300 rounded focus:ring-green-500"
                  />
                  <div class="ml-3 flex-1">
                    <p class="text-sm font-medium text-gray-900">{{ member.nome }}</p>
                    <p v-if="member.telefone" class="text-xs text-gray-500">{{ member.telefone }}</p>
                  </div>
                  <span v-if="member.presente" class="text-green-600 font-bold">✓</span>
                </label>
              </div>
            </div>
            <p class="text-sm text-gray-500 mt-2">
              Presentes: <strong class="text-green-600">{{ presentCount }}</strong> | 
              Ausentes: <strong class="text-red-600">{{ absentCount }}</strong>
            </p>
          </div>

          <div v-else class="text-center py-8 text-gray-500">
            Nenhum membro encontrado para este evento
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Observações</label>
            <textarea v-model="attendanceForm.observacoes" rows="3" class="input-field resize-none" 
              placeholder="Ex: Maria avisou que estava doente"></textarea>
          </div>

          <div class="flex gap-3 pt-4">
            <button type="button" @click="closeAttendanceModal" class="flex-1 btn-secondary">Cancelar</button>
            <button type="submit" class="flex-1 btn-primary" :disabled="eventMembers.length === 0">
              Salvar Presença
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal de Alerta -->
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

    <!-- Modal de Confirmação -->
    <div v-if="showConfirmModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" @click.self="closeConfirmModal">
      <div class="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div class="flex items-center justify-center w-16 h-16 mx-auto bg-yellow-100 rounded-full mb-4">
          <svg class="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
          </svg>
        </div>
        <h3 class="text-xl font-bold text-gray-900 text-center mb-2">Excluir Evento?</h3>
        <p class="text-gray-600 text-center mb-6">Esta ação não pode ser desfeita!</p>
        <div class="flex gap-3">
          <button @click="closeConfirmModal" class="flex-1 btn-secondary">Cancelar</button>
          <button @click="confirmAction" class="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 font-medium">Excluir</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'
import FullCalendar from '@fullcalendar/vue3'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin from '@fullcalendar/interaction'
import timeGridPlugin from '@fullcalendar/timegrid'
import ptBrLocale from '@fullcalendar/core/locales/pt-br'

const authStore = useAuthStore()
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

// Estados
const loading = ref(false)
const events = ref([])
const members = ref([])
const gcs = ref([])
const tribes = ref([])
const stats = ref({})
const filterTipo = ref('')
const filterGc = ref('')
const filterTribe = ref('')

// Modal states
const showEventModal = ref(false)
const showDetailsModal = ref(false)
const showAttendanceModal = ref(false)
const showAlertModal = ref(false)
const showConfirmModal = ref(false)
const isEditingEvent = ref(false)
const editingEventId = ref(null)
const selectedEvent = ref(null)
const alertType = ref('success')
const alertTitle = ref('')
const alertMessage = ref('')
const confirmAction = ref(null)

// Forms
const eventForm = ref({
  nome: '',
  tipo: '',
  gcId: '',
  data: '',
  hora: '19:30',
  local: '',
  recorrencia: 'nenhuma',
  observacoes: ''
})

const eventMembers = ref([])
const attendanceForm = ref({
  observacoes: ''
})

// Permissões
const userRole = computed(() => authStore.userRole)
const canFilterByGc = computed(() => userRole.value !== 'lider_gc' && userRole.value !== 'gc_leader')
const canFilterByTribe = computed(() => userRole.value === 'coordenador' || userRole.value === 'coordenador_ivv' || userRole.value === 'ivv_admin')

// Contadores de presença
const presentCount = computed(() => eventMembers.value.filter(m => m.presente).length)
const absentCount = computed(() => eventMembers.value.length - presentCount.value)
const allMembersPresent = computed(() => eventMembers.value.length > 0 && eventMembers.value.every(m => m.presente))

// Configuração do FullCalendar
const calendarOptions = computed(() => ({
  plugins: [dayGridPlugin, interactionPlugin, timeGridPlugin],
  initialView: 'dayGridMonth',
  locale: ptBrLocale,
  headerToolbar: {
    left: 'prev,next today',
    center: 'title',
    right: 'dayGridMonth,timeGridWeek,timeGridDay'
  },
  buttonText: {
    today: 'Hoje',
    month: 'Mês',
    week: 'Semana',
    day: 'Dia'
  },
  events: events.value.map(e => ({
    id: e.id,
    title: e.nome,
    start: e.data,
    backgroundColor: getEventColor(e.tipo),
    borderColor: getEventColor(e.tipo),
    extendedProps: e
  })),
  eventClick: handleEventClick,
  dateClick: handleDateClick,
  height: 'auto',
  eventTimeFormat: {
    hour: '2-digit',
    minute: '2-digit',
    meridiem: false
  }
}))

// Funções
async function loadData() {
  loading.value = true
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    await Promise.all([
      loadEvents(),
      loadGCs(),
      loadTribes(),
      loadMembers(),
      loadStats()
    ])
  } catch (error) {
    console.error('Erro ao carregar dados:', error)
    showAlert('error', 'Erro', 'Não foi possível carregar os dados')
  } finally {
    loading.value = false
  }
}

async function loadEvents() {
  const headers = { 'Authorization': `Bearer ${authStore.token}` }
  const params = {}
  if (filterTipo.value) params.tipo = filterTipo.value
  if (filterGc.value) params.gcId = filterGc.value
  if (filterTribe.value) params.triboId = filterTribe.value
  
  const res = await axios.get(`${API_URL}/events`, { headers, params })
  events.value = res.data.events || []
}

async function loadGCs() {
  const headers = { 'Authorization': `Bearer ${authStore.token}` }
  const res = await axios.get(`${API_URL}/gcs`, { headers })
  gcs.value = res.data.gcs || []
}

async function loadTribes() {
  const headers = { 'Authorization': `Bearer ${authStore.token}` }
  const res = await axios.get(`${API_URL}/tribes`, { headers })
  tribes.value = res.data.tribes || []
}

async function loadMembers() {
  const headers = { 'Authorization': `Bearer ${authStore.token}` }
  const res = await axios.get(`${API_URL}/members`, { headers })
  members.value = res.data.members || []
}

async function loadStats() {
  const headers = { 'Authorization': `Bearer ${authStore.token}` }
  const res = await axios.get(`${API_URL}/events/stats`, { headers })
  stats.value = res.data.stats || {}
}

function openCreateEventModal() {
  isEditingEvent.value = false
  editingEventId.value = null
  resetEventForm()
  showEventModal.value = true
}

function closeEventModal() {
  showEventModal.value = false
  resetEventForm()
}

function onTipoChange() {
  if (eventForm.value.tipo !== 'gc') {
    eventForm.value.gcId = ''
  }
}

async function saveEvent() {
  try {
    loading.value = true
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    
    const dataHora = `${eventForm.value.data}T${eventForm.value.hora}:00`
    const payload = {
      ...eventForm.value,
      data: dataHora
    }
    delete payload.hora

    console.log('📤 Enviando payload:', payload)

    if (isEditingEvent.value) {
      await axios.put(`${API_URL}/events/${editingEventId.value}`, payload, { headers })
      showAlert('success', 'Sucesso!', 'Evento atualizado com sucesso!')
    } else {
      const response = await axios.post(`${API_URL}/events`, payload, { headers })
      console.log('📥 Resposta do servidor:', response.data)
      
      const totalCriados = response.data.totalCriados || 1
      const recorrentes = response.data.eventosRecorrentes || 0
      
      console.log(`✅ Total criados: ${totalCriados} (${recorrentes} recorrentes)`)
      
      if (recorrentes > 0) {
        showAlert('success', 'Sucesso!', `${totalCriados} eventos criados! (1 principal + ${recorrentes} recorrentes)`)
      } else {
        showAlert('success', 'Sucesso!', 'Evento criado com sucesso!')
      }
    }

    closeEventModal()
    await loadData()

  } catch (error) {
    console.error('❌ Erro ao salvar evento:', error)
    showAlert('error', 'Erro', error.response?.data?.error || 'Erro ao salvar evento')
  } finally {
    loading.value = false
  }
}

function handleEventClick(info) {
  selectedEvent.value = info.event
  showDetailsModal.value = true
}

function handleDateClick(info) {
  eventForm.value.data = info.dateStr
  openCreateEventModal()
}

function closeDetailsModal() {
  showDetailsModal.value = false
  selectedEvent.value = null
}

function editEvent() {
  const event = selectedEvent.value.extendedProps
  isEditingEvent.value = true
  editingEventId.value = selectedEvent.value.id
  
  const dataObj = new Date(selectedEvent.value.start)
  eventForm.value = {
    nome: event.nome,
    tipo: event.tipo,
    gcId: event.gcId || '',
    data: dataObj.toISOString().split('T')[0],
    hora: dataObj.toTimeString().slice(0, 5),
    local: event.local || '',
    recorrencia: event.recorrencia || 'nenhuma',
    observacoes: event.observacoes || ''
  }
  
  closeDetailsModal()
  showEventModal.value = true
}

async function deleteEvent() {
  confirmAction.value = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${authStore.token}` }
      await axios.delete(`${API_URL}/events/${selectedEvent.value.id}`, { headers })
      
      closeDetailsModal()
      closeConfirmModal()
      showAlert('success', 'Sucesso!', 'Evento excluído com sucesso!')
      await loadData()

    } catch (error) {
      console.error('Erro ao excluir:', error)
      closeConfirmModal()
      showAlert('error', 'Erro', error.response?.data?.error || 'Erro ao excluir evento')
    }
  }
  
  showConfirmModal.value = true
}

async function openAttendanceModal() {
  const event = selectedEvent.value.extendedProps
  
  // Buscar membros do GC ou todos os membros se for culto
  let filteredMembers = []
  if (event.tipo === 'gc' && event.gcId) {
    filteredMembers = members.value.filter(m => m.gcId === event.gcId && m.status === 'ativo')
  } else {
    filteredMembers = members.value.filter(m => m.status === 'ativo')
  }

  eventMembers.value = filteredMembers.map(m => ({
    membroId: m.id,
    nome: m.nome,
    telefone: m.telefone,
    presente: false
  }))

  attendanceForm.value.observacoes = ''
  closeDetailsModal()
  showAttendanceModal.value = true
}

function closeAttendanceModal() {
  showAttendanceModal.value = false
  eventMembers.value = []
}

function toggleAllMembers() {
  const newValue = !allMembersPresent.value
  eventMembers.value.forEach(m => m.presente = newValue)
}

async function saveAttendance() {
  try {
    loading.value = true
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    
    await axios.post(`${API_URL}/events/${selectedEvent.value.id}/attendance`, {
      membros: eventMembers.value,
      observacoes: attendanceForm.value.observacoes
    }, { headers })

    closeAttendanceModal()
    showAlert('success', 'Sucesso!', `Presença marcada! ${presentCount.value} presentes, ${absentCount.value} ausentes`)
    await loadData()

  } catch (error) {
    console.error('Erro ao salvar presença:', error)
    showAlert('error', 'Erro', error.response?.data?.error || 'Erro ao salvar presença')
  } finally {
    loading.value = false
  }
}

async function viewAttendance() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const res = await axios.get(`${API_URL}/events/${selectedEvent.value.id}/attendance`, { headers })
    
    if (res.data.attendance) {
      eventMembers.value = res.data.attendance.membros
      attendanceForm.value.observacoes = res.data.attendance.observacoes || ''
      closeDetailsModal()
      showAttendanceModal.value = true
    } else {
      showAlert('error', 'Erro', 'Presença ainda não foi marcada')
    }

  } catch (error) {
    console.error('Erro ao buscar presença:', error)
    showAlert('error', 'Erro', 'Erro ao buscar presença')
  }
}

function clearFilters() {
  filterTipo.value = ''
  filterGc.value = ''
  filterTribe.value = ''
  loadEvents()
}

function resetEventForm() {
  eventForm.value = {
    nome: '',
    tipo: '',
    gcId: '',
    data: '',
    hora: '19:30',
    local: '',
    recorrencia: 'nenhuma',
    observacoes: ''
  }
}

function closeAlertModal() {
  showAlertModal.value = false
}

function closeConfirmModal() {
  showConfirmModal.value = false
  confirmAction.value = null
}

function showAlert(type, title, message) {
  alertType.value = type
  alertTitle.value = title
  alertMessage.value = message
  showAlertModal.value = true
}

function getEventColor(tipo) {
  const colors = {
    gc: '#10b981',           // Verde
    culto_a13: '#3b82f6',    // Azul
    culto_domingo: '#f97316' // Laranja
  }
  return colors[tipo] || '#6b7280'
}

function getTipoLabel(tipo) {
  const labels = {
    gc: '🟩 Reunião de GC',
    culto_a13: '🟦 Culto A13',
    culto_domingo: '🟧 Culto Domingo'
  }
  return labels[tipo] || tipo
}

function getStatusLabel(status) {
  const labels = {
    agendado: '📅 Agendado',
    concluído: '✅ Concluído',
    cancelado: '❌ Cancelado'
  }
  return labels[status] || status
}

function formatEventDate(date) {
  if (!date) return 'N/A'
  return new Date(date).toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

onMounted(() => {
  loadData()
})
</script>

<style>
.frequency-calendar {
  min-height: 600px;
}

.fc {
  font-family: inherit;
}

.fc-button {
  background-color: #4f46e5 !important;
  border-color: #4f46e5 !important;
  text-transform: capitalize !important;
  font-size: 14px !important;
  padding: 6px 12px !important;
}

.fc-button:hover {
  background-color: #4338ca !important;
}

.fc-button-active {
  background-color: #3730a3 !important;
}

.fc-event {
  cursor: pointer;
  border-radius: 4px;
  padding: 2px 4px;
  font-size: 13px;
}

.fc-event:hover {
  opacity: 0.9;
  transform: scale(1.02);
  transition: all 0.2s;
}

.fc-daygrid-event {
  white-space: normal !important;
}

.fc-toolbar-title {
  font-size: 1.5rem !important;
  font-weight: 600 !important;
}

.fc-col-header-cell {
  background-color: #f9fafb;
  font-weight: 600;
  text-transform: uppercase;
  font-size: 12px;
}

.fc-day-today {
  background-color: #fef3c7 !important;
}
</style>