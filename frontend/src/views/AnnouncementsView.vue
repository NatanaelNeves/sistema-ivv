<template>
  <div>
    <!-- Header -->
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">📢 Avisos</h1>
        <p class="text-sm text-gray-500 mt-1">Central de comunicação e notificações</p>
      </div>
      <button v-if="canCreate" @click="openCreateModal" class="btn-primary">
        ➕ Novo Aviso
      </button>
    </div>

    <!-- Filtros -->
    <div class="card mb-6">
      <div class="flex gap-4">
        <select v-model="filterScope" @change="loadAnnouncements" class="input-field">
          <option value="">Todos os escopos</option>
          <option value="global">🌎 Global</option>
          <option value="tribe">🏛️ Minha Tribo</option>
          <option value="gc">🏠 Meu GC</option>
        </select>
        <label class="flex items-center gap-2">
          <input v-model="showOnlyUnread" @change="loadAnnouncements" type="checkbox" class="rounded">
          <span class="text-sm">Apenas não lidos</span>
        </label>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-12">
      <p class="text-gray-500">Carregando avisos...</p>
    </div>

    <!-- Lista de Avisos -->
    <div v-else class="space-y-4">
      <div v-if="announcements.length === 0" class="card text-center py-12">
        <p class="text-gray-500">Nenhum aviso encontrado</p>
      </div>

      <div v-for="announcement in filteredAnnouncements" :key="announcement.id" 
           class="card hover:shadow-lg transition-shadow cursor-pointer"
           :class="{ 'border-l-4 border-yellow-500': announcement.fixado, 'bg-blue-50': !announcement.readByMe }"
           @click="viewAnnouncement(announcement)">
        
        <div class="flex items-start justify-between mb-3">
          <div class="flex-1">
            <div class="flex items-center gap-2 mb-1">
              <h3 class="text-lg font-bold text-gray-900">
                {{ announcement.fixado ? '📌 ' : '' }}{{ announcement.titulo }}
              </h3>
              <span v-if="!announcement.readByMe" class="text-xs bg-blue-600 text-white px-2 py-1 rounded-full">
                NOVO
              </span>
            </div>
            <p class="text-sm text-gray-600">{{ announcement.autorNome }} • {{ formatDate(announcement.criadoEm) }}</p>
            <p class="text-sm text-gray-500 mt-2">{{ getScopeLabel(announcement.scope) }}</p>
          </div>
          <div class="text-right text-sm text-gray-500">
            <p>👁️ {{ announcement.readCount }} leituras</p>
            <p>💬 {{ announcement.commentCount }} comentários</p>
          </div>
        </div>

        <p class="text-gray-700 line-clamp-2">{{ announcement.mensagem }}</p>

        <div v-if="announcement.attachments?.length" class="flex gap-2 mt-3">
          <span class="text-xs bg-gray-100 px-2 py-1 rounded">
            📎 {{ announcement.attachments.length }} anexo(s)
          </span>
        </div>
      </div>
    </div>

    <!-- Modal Criar/Editar -->
    <div v-if="showFormModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-xl font-bold">{{ isEditing ? '✏️ Editar' : '➕ Novo' }} Aviso</h3>
          <button @click="closeFormModal" class="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <form @submit.prevent="saveAnnouncement" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Título *</label>
            <input v-model="form.titulo" required class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Mensagem *</label>
            <textarea v-model="form.mensagem" required rows="6" class="input-field"></textarea>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Escopo *</label>
            <select v-model="form.scope" required class="input-field">
              <option value="">Selecione...</option>
              <option v-if="isCoordenador" value="global">🌎 Global (Todos)</option>
              <option v-if="canCreateTribe" :value="`tribe:${userTribeId}`">🏛️ Minha Tribo</option>
              <option v-if="canCreateGC" :value="`gc:${userGcId}`">🏠 Meu GC</option>
            </select>
          </div>
          <div class="flex items-center gap-4">
            <label class="flex items-center gap-2">
              <input v-model="form.fixado" type="checkbox" class="rounded">
              <span class="text-sm">📌 Fixar no topo</span>
            </label>
          </div>
          <div class="flex gap-3">
            <button type="button" @click="closeFormModal" class="flex-1 btn-secondary">Cancelar</button>
            <button type="submit" class="flex-1 btn-primary">Publicar</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Detalhes -->
    <div v-if="showDetailsModal && selectedAnnouncement" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div class="flex justify-between mb-4">
          <div>
            <h3 class="text-xl font-bold">{{ selectedAnnouncement.fixado ? '📌 ' : '' }}{{ selectedAnnouncement.titulo }}</h3>
            <p class="text-sm text-gray-600 mt-1">{{ selectedAnnouncement.autorNome }} • {{ formatDate(selectedAnnouncement.criadoEm) }}</p>
            <p class="text-sm text-gray-500">{{ getScopeLabel(selectedAnnouncement.scope) }}</p>
          </div>
          <div>
            <button @click="closeDetailsModal" class="text-gray-400">✕</button>
          </div>
        </div>

        <div class="bg-gray-50 rounded p-4 mb-4">
          <p class="text-gray-800 whitespace-pre-wrap">{{ selectedAnnouncement.mensagem }}</p>
        </div>

        <div class="flex items-center gap-4 mb-4 text-sm text-gray-600">
          <span>👁️ {{ selectedAnnouncement.readCount }} leituras</span>
          <span>💬 {{ selectedAnnouncement.comments?.length || 0 }} comentários</span>
        </div>

        <!-- Comentários -->
        <div class="border-t pt-4">
          <h4 class="font-semibold mb-3">💬 Comentários</h4>
          
          <div v-if="selectedAnnouncement.comments?.length" class="space-y-3 mb-4">
            <div v-for="(comment, i) in selectedAnnouncement.comments" :key="i" class="bg-gray-50 rounded p-3">
              <div class="flex justify-between mb-1">
                <span class="font-medium text-sm">{{ comment.nome }}</span>
                <span class="text-xs text-gray-500">{{ formatDate(comment.criadoEm) }}</span>
              </div>
              <p class="text-sm text-gray-700">{{ comment.texto }}</p>
            </div>
          </div>

          <form @submit.prevent="addComment" class="flex gap-2">
            <input v-model="commentText" placeholder="Adicionar comentário..." class="input-field flex-1" />
            <button type="submit" class="btn-primary">Enviar</button>
          </form>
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
const announcements = ref([])
const filterScope = ref('')
const showOnlyUnread = ref(false)

const showFormModal = ref(false)
const showDetailsModal = ref(false)
const isEditing = ref(false)
const selectedAnnouncement = ref(null)
const commentText = ref('')

const form = ref({
  titulo: '',
  mensagem: '',
  scope: '',
  fixado: false
})

const userRole = computed(() => authStore.userRole)
const userGcId = computed(() => authStore.user?.gcId || authStore.user?.gc_id)
const userTribeId = computed(() => authStore.user?.tribeId || authStore.user?.tribe_id)

const isCoordenador = computed(() => ['coordenador', 'coordenador_ivv', 'ivv_admin'].includes(userRole.value))
const isLiderTribo = computed(() => ['lider_tribo', 'tribe_leader', 'supervisor'].includes(userRole.value))
const isLiderGC = computed(() => ['lider_gc', 'gc_leader'].includes(userRole.value))

const canCreate = computed(() => isCoordenador.value || isLiderTribo.value)
const canCreateTribe = computed(() => isCoordenador.value || isLiderTribo.value)
const canCreateGC = computed(() => isLiderGC.value)

const filteredAnnouncements = computed(() => {
  let filtered = announcements.value
  if (showOnlyUnread.value) {
    filtered = filtered.filter(a => !a.readByMe)
  }
  return filtered.sort((a, b) => {
    if (a.fixado && !b.fixado) return -1
    if (!a.fixado && b.fixado) return 1
    return new Date(b.criadoEm) - new Date(a.criadoEm)
  })
})

async function loadAnnouncements() {
  try {
    loading.value = true
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const params = {}
    
    if (filterScope.value) {
      if (filterScope.value === 'global') params.scope = 'global'
      else if (filterScope.value === 'tribe') params.scope = `tribe:${userTribeId.value}`
      else if (filterScope.value === 'gc') params.scope = `gc:${userGcId.value}`
    }
    
    const res = await axios.get(`${API_URL}/announcements`, { headers, params })
    announcements.value = res.data.announcements || []
  } catch (error) {
    console.error('Erro ao carregar avisos:', error)
    alert('Erro ao carregar avisos')
  } finally {
    loading.value = false
  }
}

function openCreateModal() {
  isEditing.value = false
  form.value = { titulo: '', mensagem: '', scope: '', fixado: false }
  showFormModal.value = true
}

async function saveAnnouncement() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    await axios.post(`${API_URL}/announcements`, form.value, { headers })
    closeFormModal()
    await loadAnnouncements()
  } catch (error) {
    console.error('Erro ao salvar:', error)
    alert(error.response?.data?.error || 'Erro ao salvar')
  }
}

async function viewAnnouncement(announcement) {
  selectedAnnouncement.value = announcement
  showDetailsModal.value = true
  
  if (!announcement.readByMe) {
    try {
      const headers = { 'Authorization': `Bearer ${authStore.token}` }
      await axios.post(`${API_URL}/announcements/${announcement.id}/read`, {}, { headers })
      announcement.readByMe = true
      announcement.readCount++
    } catch (error) {
      console.error('Erro ao marcar como lido:', error)
    }
  }
}

async function addComment() {
  if (!commentText.value.trim()) return
  
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const res = await axios.post(`${API_URL}/announcements/${selectedAnnouncement.value.id}/comment`, 
      { texto: commentText.value }, { headers })
    
    if (!selectedAnnouncement.value.comments) selectedAnnouncement.value.comments = []
    selectedAnnouncement.value.comments.push(res.data.comment)
    commentText.value = ''
    await loadAnnouncements()
  } catch (error) {
    console.error('Erro ao adicionar comentário:', error)
    alert('Erro ao adicionar comentário')
  }
}

function getScopeLabel(scope) {
  if (scope === 'global') return '🌎 Global'
  if (scope.startsWith('tribe:')) return '🏛️ Tribo'
  if (scope.startsWith('gc:')) return '🏠 GC'
  return scope
}

function formatDate(d) {
  if (!d) return ''
  const date = new Date(d)
  const now = new Date()
  const diff = Math.floor((now - date) / 1000)
  
  if (diff < 60) return 'Agora'
  if (diff < 3600) return `${Math.floor(diff / 60)}m atrás`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h atrás`
  return date.toLocaleDateString('pt-BR')
}

function closeFormModal() { showFormModal.value = false }
function closeDetailsModal() { showDetailsModal.value = false; selectedAnnouncement.value = null }

onMounted(() => {
  loadAnnouncements()
})
</script>