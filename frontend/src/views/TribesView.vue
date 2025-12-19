<template>
  <div>
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">🏕️ Tribos</h1>
        <p class="text-sm text-gray-500 mt-1">Gestão de Tribos e seus GCs</p>
      </div>
      <button v-if="canCreate" @click="openModal" class="btn-primary">
        ➕ Nova Tribo
      </button>
    </div>

    <!-- Cards de Tribos -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div v-if="loading" class="card">Carregando...</div>
      <div v-else-if="tribes.length === 0" class="card col-span-3 text-center py-8">
        <p class="text-gray-500">Nenhuma tribo cadastrada</p>
      </div>
      <div v-else v-for="tribe in tribes" :key="tribe.id" 
           class="card hover:shadow-lg transition-shadow cursor-pointer"
           @click="viewTribe(tribe.id)">
        <div class="flex justify-between items-start mb-4">
          <div>
            <h3 class="text-lg font-bold text-gray-900">{{ tribe.name }}</h3>
            <p class="text-sm text-gray-500">{{ tribe.leaderName || 'Sem supervisor' }}</p>
          </div>
          <div class="flex gap-2">
            <button v-if="canEdit" @click.stop="editTribe(tribe)" class="text-blue-600 hover:text-blue-800">✏️</button>
            <button v-if="canDelete" @click.stop="deleteTribe(tribe.id)" class="text-red-600 hover:text-red-800">🗑️</button>
          </div>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between text-sm">
            <span class="text-gray-600">GCs Ativos:</span>
            <span class="font-bold text-green-600">{{ tribe.totalGCs || 0 }}</span>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-gray-600">Total de Membros:</span>
            <span class="font-bold text-blue-600">{{ tribe.totalMembers || 0 }}</span>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-gray-600">Status:</span>
            <span :class="tribe.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'" 
                  class="px-2 py-1 text-xs rounded">
              {{ tribe.active ? '✅ Ativa' : '⏸️ Inativa' }}
            </span>
          </div>
        </div>

        <button @click.stop="viewTribe(tribe.id)" class="w-full mt-4 btn-secondary text-sm">
          Ver Detalhes →
        </button>
      </div>
    </div>

    <!-- Modal -->
    <div v-if="showModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
        <h3 class="text-xl font-bold mb-4">{{ editing ? '✏️ Editar' : '➕ Nova' }} Tribo</h3>
        <form @submit.prevent="saveTribe" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Nome *</label>
            <input v-model="form.name" required class="input-field" placeholder="Ex: Tribo Norte" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Supervisor</label>
            <select v-model="form.leader_id" class="input-field mb-2">
              <option value="">Selecione um usuário (opcional)</option>
              <option v-for="user in users" :key="user.id" :value="user.id">
                {{ user.name || user.nome }} ({{ user.email }})
              </option>
            </select>
            <p class="text-xs text-gray-500 mb-2">Ou digite um nome manualmente abaixo:</p>
            <input v-model="form.leaderName" class="input-field" placeholder="Nome do supervisor (texto livre)" />
            <p class="text-xs text-gray-400 mt-1">
              ℹ️ Se selecionar um usuário acima, o sistema usará o cadastro dele.
            </p>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Descrição</label>
            <textarea v-model="form.description" rows="3" class="input-field" 
                      placeholder="Descrição da tribo..."></textarea>
          </div>
          <div>
            <label class="flex items-center gap-2">
              <input v-model="form.active" type="checkbox" class="rounded" />
              <span class="text-sm font-medium">Tribo Ativa</span>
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
const tribes = ref([])
const users = ref([]) // Lista de usuários para selecionar líder

const form = ref({
  name: '',
  leader_id: '',
  leaderName: '',
  description: '',
  active: true
})

const canCreate = computed(() => ['ivv_admin', 'coordenador_ivv'].includes(authStore.userRole))
const canEdit = computed(() => ['ivv_admin', 'coordenador_ivv'].includes(authStore.userRole))
const canDelete = computed(() => ['ivv_admin', 'coordenador_ivv'].includes(authStore.userRole))

async function loadTribes() {
  loading.value = true
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const res = await axios.get(`${API_URL}/tribes`, { headers })
    tribes.value = res.data.tribes || []
  } catch (error) {
    console.error('Erro ao carregar tribos:', error)
  }
  loading.value = false
}

async function loadUsers() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const res = await axios.get(`${API_URL}/auth/users`, { headers })
    users.value = res.data.users || []
  } catch (error) {
    console.error('Erro ao carregar usuários:', error)
    users.value = []
  }
}

function openModal() {
  editing.value = false
  form.value = {
    name: '',
    leader_id: '',
    leaderName: '',
    description: '',
    active: true
  }
  loadUsers() // Carregar usuários ao abrir modal
  showModal.value = true
}

function editTribe(tribe) {
  editing.value = true
  form.value = {
    id: tribe.id,
    name: tribe.name,
    leader_id: tribe.leader_id || '',
    leaderName: tribe.leaderName || '',
    description: tribe.description || '',
    active: tribe.active !== false
  }
  loadUsers() // Carregar usuários ao abrir modal
  showModal.value = true
}

function closeModal() {
  showModal.value = false
}

async function saveTribe() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    
    if (editing.value) {
      await axios.put(`${API_URL}/tribes/${form.value.id}`, form.value, { headers })
      await alertModal.value.showAlert('Tribo atualizada com sucesso!', 'success')
    } else {
      await axios.post(`${API_URL}/tribes`, form.value, { headers })
      await alertModal.value.showAlert('Tribo criada com sucesso!', 'success')
    }
    
    closeModal()
    await loadTribes()
  } catch (error) {
    await alertModal.value.showAlert('Erro ao salvar tribo', 'error')
  }
}

async function deleteTribe(id) {
  const confirmed = await alertModal.value.showAlert(
    'Tem certeza que deseja excluir esta tribo? Isso não excluirá os GCs.',
    'confirm'
  )
  
  if (!confirmed) return
  
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    await axios.delete(`${API_URL}/tribes/${id}`, { headers })
    await alertModal.value.showAlert('Tribo excluída com sucesso!', 'success')
    await loadTribes()
  } catch (error) {
    await alertModal.value.showAlert('Erro ao excluir tribo', 'error')
  }
}

function viewTribe(id) {
  router.push(`/tribes/${id}`)
}

onMounted(() => {
  loadTribes()
})
</script>