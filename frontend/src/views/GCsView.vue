<template>
  <div>
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">🏠 Grupos de Crescimento</h1>
        <p class="text-sm text-gray-500 mt-1">Gestão completa dos GCs</p>
      </div>
      <button v-if="canCreate" @click="openModal" class="btn-primary">
        ➕ Novo GC
      </button>
    </div>

    <!-- Filtros -->
    <div class="card mb-4">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label class="block text-sm font-medium mb-2">Tribo</label>
          <select v-model="filters.tribeId" @change="loadGCs" class="input-field">
            <option value="">Todas as tribos</option>
            <option v-for="tribe in tribes" :key="tribe.id" :value="tribe.id">{{ tribe.name }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium mb-2">Status</label>
          <select v-model="filters.active" @change="loadGCs" class="input-field">
            <option value="">Todos</option>
            <option value="true">Ativos</option>
            <option value="false">Inativos</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Cards de GCs -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div v-if="loading" class="card">Carregando...</div>
      <div v-else-if="gcs.length === 0" class="card col-span-3 text-center py-8">
        <p class="text-gray-500">Nenhum GC encontrado</p>
      </div>
      <div v-else v-for="gc in gcs" :key="gc.id" 
           class="card hover:shadow-lg transition-shadow cursor-pointer"
           @click="viewGC(gc.id)">
        <div class="flex justify-between items-start mb-4">
          <div>
            <h3 class="text-lg font-bold text-gray-900">{{ gc.name }}</h3>
            <p class="text-sm text-gray-500">{{ gc.leaderName || 'Sem líder' }}</p>
            <p class="text-xs text-gray-400">{{ gc.tribeName || getTribeName(gc.tribe_id) }}</p>
          </div>
          <div class="flex gap-2">
            <button v-if="canEdit" @click.stop="editGC(gc)" class="text-blue-600 hover:text-blue-800">✏️</button>
            <button v-if="canDelete" @click.stop="deleteGC(gc.id)" class="text-red-600 hover:text-red-800">🗑️</button>
          </div>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between text-sm">
            <span class="text-gray-600">📍 Local:</span>
            <span class="text-gray-900">{{ gc.address || gc.location || 'Não definido' }}</span>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-gray-600">📅 Dia:</span>
            <span class="text-gray-900">{{ gc.day || gc.meeting_day || 'Não definido' }}</span>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-gray-600">⏰ Horário:</span>
            <span class="text-gray-900">{{ gc.time || gc.meeting_time || 'Não definido' }}</span>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-gray-600">👥 Membros:</span>
            <span class="font-bold text-blue-600">{{ gc.totalMembers || gc.memberCount || 0 }}</span>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-gray-600">Status:</span>
            <span :class="gc.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'" 
                  class="px-2 py-1 text-xs rounded">
              {{ gc.active ? '✅ Ativo' : '⏸️ Inativo' }}
            </span>
          </div>
        </div>

        <button @click.stop="viewGC(gc.id)" class="w-full mt-4 btn-secondary text-sm">
          Ver Detalhes →
        </button>
      </div>
    </div>

    <!-- Modal -->
    <div v-if="showModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
        <h3 class="text-xl font-bold mb-4">{{ editing ? '✏️ Editar' : '➕ Novo' }} GC</h3>
        <form @submit.prevent="saveGC" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Nome *</label>
            <input v-model="form.name" required class="input-field" placeholder="Ex: GC Esperança" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Tribo *</label>
            <select v-model="form.tribe_id" required class="input-field">
              <option value="">Selecione...</option>
              <option v-for="tribe in tribes" :key="tribe.id" :value="tribe.id">{{ tribe.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Líder</label>
            <select v-model="form.leader_id" class="input-field mb-2">
              <option value="">Selecione um usuário (opcional)</option>
              <option v-for="user in users" :key="user.id" :value="user.id">
                {{ user.name || user.nome }} ({{ user.email }})
              </option>
            </select>
            <p class="text-xs text-gray-500 mb-2">Ou digite um nome manualmente abaixo:</p>
            <input v-model="form.leaderName" class="input-field" placeholder="Nome do líder (texto livre)" />
            <p class="text-xs text-gray-400 mt-1">
              ℹ️ Se selecionar um usuário acima, o sistema usará o cadastro dele. 
              Caso contrário, usará o nome digitado.
            </p>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Local</label>
            <input v-model="form.address" class="input-field" placeholder="Endereço ou local" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-2">Dia da Semana</label>
              <select v-model="form.day" class="input-field">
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
              <input v-model="form.time" type="time" class="input-field" />
            </div>
          </div>
          <div>
            <label class="flex items-center gap-2">
              <input v-model="form.active" type="checkbox" class="rounded" />
              <span class="text-sm font-medium">GC Ativo</span>
            </label>
          </div>
          <div class="flex gap-3">
            <button type="button" @click="closeModal" class="flex-1 btn-secondary">Cancelar</button>
            <button type="submit" class="flex-1 btn-primary">Salvar</button>
          </div>
        </form>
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
import AlertModal from '@/components/AlertModal.vue'

const router = useRouter()
const authStore = useAuthStore()
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const alertModal = ref(null)
const loading = ref(false)
const showModal = ref(false)
const editing = ref(false)
const gcs = ref([])
const tribes = ref([])
const users = ref([]) // Lista de usuários para selecionar líder

const filters = ref({ tribeId: '', active: '' })

const form = ref({
  name: '',
  tribe_id: '',
  leader_id: '',
  leaderName: '', // Nome manual do líder
  address: '',
  day: '',
  time: '',
  description: '',
  active: true
})

const canCreate = computed(() => ['ivv_admin', 'coordenador_ivv', 'lider_tribo', 'tribe_leader'].includes(authStore.userRole))
const canEdit = computed(() => ['ivv_admin', 'coordenador_ivv', 'lider_tribo', 'tribe_leader'].includes(authStore.userRole))
const canDelete = computed(() => ['ivv_admin', 'coordenador_ivv'].includes(authStore.userRole))

async function loadTribes() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const res = await axios.get(`${API_URL}/tribes`, { headers })
    tribes.value = res.data.tribes || []
  } catch (error) {
    console.error('Erro ao carregar tribos:', error)
  }
}

async function loadUsers() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const res = await axios.get(`${API_URL}/auth/users`, { headers })
    users.value = res.data.users || []
  } catch (error) {
    console.error('Erro ao carregar usuários:', error)
    users.value = [] // Se der erro, deixa vazio
  }
}

async function loadGCs() {
  loading.value = true
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const params = { ...filters.value }
    const res = await axios.get(`${API_URL}/gcs`, { headers, params })
    gcs.value = res.data.gcs || []
  } catch (error) {
    console.error('Erro ao carregar GCs:', error)
  }
  loading.value = false
}

function getTribeName(tribeId) {
  return tribes.value.find(t => t.id === tribeId)?.name || 'N/A'
}

function openModal() {
  editing.value = false
  form.value = {
    name: '',
    tribe_id: '',
    leader_id: '',
    leaderName: '',
    address: '',
    day: '',
    time: '',
    description: '',
    active: true
  }
  loadUsers() // Carregar usuários ao abrir modal
  showModal.value = true
}

function editGC(gc) {
  editing.value = true
  form.value = {
    id: gc.id,
    name: gc.name,
    tribe_id: gc.tribe_id,
    leader_id: gc.leader_id || '',
    leaderName: gc.leaderName || '', // Nome manual se existir
    address: gc.address || '',
    day: gc.day || '',
    time: gc.time || '',
    description: gc.description || '',
    active: gc.active !== false
  }
  loadUsers() // Carregar usuários ao abrir modal
  showModal.value = true
}

function closeModal() {
  showModal.value = false
}

async function saveGC() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    
    if (editing.value) {
      await axios.put(`${API_URL}/gcs/${form.value.id}`, form.value, { headers })
      await alertModal.value.showAlert('GC atualizado com sucesso!', 'success')
    } else {
      await axios.post(`${API_URL}/gcs`, form.value, { headers })
      await alertModal.value.showAlert('GC criado com sucesso!', 'success')
    }
    
    closeModal()
    await loadGCs()
  } catch (error) {
    await alertModal.value.showAlert('Erro ao salvar GC', 'error')
  }
}

async function deleteGC(id) {
  const confirmed = await alertModal.value.showAlert(
    'Tem certeza que deseja excluir este GC?',
    'confirm'
  )
  
  if (!confirmed) return
  
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    await axios.delete(`${API_URL}/gcs/${id}`, { headers })
    await alertModal.value.showAlert('GC excluído com sucesso!', 'success')
    await loadGCs()
  } catch (error) {
    await alertModal.value.showAlert('Erro ao excluir GC', 'error')
  }
}

function viewGC(id) {
  router.push(`/gcs/${id}`)
}

onMounted(async () => {
  await loadTribes()
  await loadGCs()
})
</script>