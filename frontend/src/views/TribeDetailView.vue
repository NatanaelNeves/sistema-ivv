<template>
  <div>
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">{{ tribe?.name || 'Carregando...' }}</h1>
        <p class="text-sm text-gray-500">{{ tribe?.leaderName || 'Sem supervisor' }}</p>
      </div>
      <button v-if="canEdit" @click="openEditModal" class="btn-primary">✏️ Editar Tribo</button>
    </div>

    <!-- Tabs -->
    <div class="flex gap-4 mb-6 border-b">
      <button @click="activeTab = 'overview'" :class="activeTab === 'overview' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'" class="px-4 py-2 font-medium">📊 Visão Geral</button>
      <button @click="activeTab = 'gcs'" :class="activeTab === 'gcs' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'" class="px-4 py-2 font-medium">🏠 GCs</button>
      <button @click="activeTab = 'members'" :class="activeTab === 'members' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'" class="px-4 py-2 font-medium">👥 Membros</button>
      <button @click="activeTab = 'leaders'" :class="activeTab === 'leaders' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'" class="px-4 py-2 font-medium">👨‍💼 Líderes</button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-12">Carregando...</div>

    <!-- Tab: Visão Geral -->
    <div v-else-if="activeTab === 'overview'">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div class="card bg-blue-50">
          <p class="text-sm text-gray-600">Total de GCs</p>
          <p class="text-3xl font-bold text-blue-600">{{ stats.totalGCs || 0 }}</p>
          <p class="text-xs text-gray-500 mt-1">{{ stats.activeGCs || 0 }} ativos</p>
        </div>
        <div class="card bg-green-50">
          <p class="text-sm text-gray-600">Total de Membros</p>
          <p class="text-3xl font-bold text-green-600">{{ stats.totalMembers || 0 }}</p>
          <p class="text-xs text-gray-500 mt-1">{{ stats.activeMembers || 0 }} ativos</p>
        </div>
        <div class="card bg-purple-50">
          <p class="text-sm text-gray-600">Líderes de GC</p>
          <p class="text-3xl font-bold text-purple-600">{{ stats.leaders || 0 }}</p>
        </div>
        <div class="card bg-orange-50">
          <p class="text-sm text-gray-600">Frequência Média</p>
          <p class="text-3xl font-bold text-orange-600">{{ stats.avgFrequency || 0 }}%</p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="card">
          <h3 class="text-lg font-bold mb-4">📋 Informações da Tribo</h3>
          <dl class="space-y-3">
            <div>
              <dt class="text-sm text-gray-600">Nome</dt>
              <dd class="font-medium text-gray-900">{{ tribe?.name }}</dd>
            </div>
            <div>
              <dt class="text-sm text-gray-600">Supervisor</dt>
              <dd class="font-medium text-gray-900">{{ tribe?.leaderName || 'Não definido' }}</dd>
            </div>
            <div>
              <dt class="text-sm text-gray-600">Descrição</dt>
              <dd class="text-gray-900">{{ tribe?.description || 'Sem descrição' }}</dd>
            </div>
            <div>
              <dt class="text-sm text-gray-600">Status</dt>
              <dd><span :class="tribe?.active ? 'bg-green-100 text-green-800' : 'bg-gray-100'" class="px-2 py-1 text-xs rounded">{{ tribe?.active ? 'Ativa' : 'Inativa' }}</span></dd>
            </div>
          </dl>
        </div>

        <div class="card">
          <h3 class="text-lg font-bold mb-4">📈 Crescimento Recente</h3>
          <div class="space-y-3">
            <div class="flex justify-between items-center">
              <span class="text-sm text-gray-600">Novos membros (30d)</span>
              <span class="font-bold text-green-600">+{{ stats.newMembers30d || 0 }}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-sm text-gray-600">Novos GCs (30d)</span>
              <span class="font-bold text-blue-600">+{{ stats.newGCs30d || 0 }}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-sm text-gray-600">Reuniões (30d)</span>
              <span class="font-bold text-purple-600">{{ stats.meetings30d || 0 }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Tab: GCs -->
    <div v-else-if="activeTab === 'gcs'">
      <div class="card mb-4">
        <button @click="openAddGCModal" class="btn-primary">➕ Adicionar GC</button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div v-if="gcs.length === 0" class="col-span-3 text-center py-8 text-gray-500">Nenhum GC cadastrado</div>
        <div v-else v-for="gc in gcs" :key="gc.id" class="card hover:shadow-lg transition-shadow cursor-pointer" @click="viewGC(gc.id)">
          <div class="flex justify-between items-start mb-3">
            <div>
              <h4 class="font-bold text-gray-900">{{ gc.name }}</h4>
              <p class="text-sm text-gray-500">{{ gc.leaderName || 'Sem líder' }}</p>
            </div>
            <span :class="gc.active ? 'bg-green-100 text-green-800' : 'bg-gray-100'" class="px-2 py-1 text-xs rounded">
              {{ gc.active ? 'Ativo' : 'Inativo' }}
            </span>
          </div>
          <div class="space-y-1 text-sm">
            <p class="text-gray-600">📍 {{ gc.address || gc.location || 'Local não definido' }}</p>
            <p class="text-gray-600">📅 {{ gc.day || gc.meeting_day || 'Dia não definido' }} às {{ gc.time || gc.meeting_time || '--:--' }}</p>
            <p class="font-medium text-blue-600">👥 {{ gc.totalMembers || gc.memberCount || 0 }} membros</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Tab: Membros -->
    <div v-else-if="activeTab === 'members'">
      <div class="card mb-4">
        <div class="flex justify-between items-center">
          <input v-model="searchMember" type="text" placeholder="Buscar membro..." class="input-field max-w-md" />
          <select v-model="filterGC" class="input-field max-w-xs">
            <option value="">Todos os GCs</option>
            <option v-for="gc in gcs" :key="gc.id" :value="gc.id">{{ gc.name }}</option>
          </select>
        </div>
      </div>

      <div class="card">
        <table class="min-w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nome</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">GC</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Telefone</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="filteredMembers.length === 0"><td colspan="5" class="px-6 py-4 text-center">Nenhum membro encontrado</td></tr>
            <tr v-else v-for="member in filteredMembers" :key="member.id">
              <td class="px-6 py-4">{{ member.nome }}</td>
              <td class="px-6 py-4">{{ getGCName(member.gc_id) }}</td>
              <td class="px-6 py-4">{{ member.telefone }}</td>
              <td class="px-6 py-4"><span :class="member.ativo ? 'bg-green-100 text-green-800' : 'bg-gray-100'" class="px-2 py-1 text-xs rounded">{{ member.ativo ? 'Ativo' : 'Inativo' }}</span></td>
              <td class="px-6 py-4">
                <button @click="viewMember(member.id)" class="text-blue-600 hover:text-blue-800">Ver detalhes</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Tab: Líderes -->
    <div v-else-if="activeTab === 'leaders'">
      <div class="card">
        <h3 class="text-lg font-bold mb-4">👨‍💼 Líderes de GC</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div v-if="gcs.filter(g => g.leaderName).length === 0" class="col-span-2 text-center py-8 text-gray-500">
            Nenhum líder cadastrado
          </div>
          <div v-else v-for="gc in gcs.filter(g => g.leaderName)" :key="gc.id" class="border rounded-lg p-4">
            <div class="flex items-center gap-3 mb-3">
              <div class="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-lg">
                {{ gc.leaderName?.charAt(0)?.toUpperCase() || '?' }}
              </div>
              <div>
                <h4 class="font-bold text-gray-900">{{ gc.leaderName }}</h4>
                <p class="text-sm text-gray-500">{{ gc.name }}</p>
              </div>
            </div>
            <div class="space-y-1 text-sm">
              <p class="text-gray-600">� {{ gc.leaderEmail || 'Email não cadastrado' }}</p>
              <p class="text-gray-600">🏠 Líder do {{ gc.name }}</p>
              <p class="text-gray-600">👥 {{ gc.totalMembers || 0 }} membros</p>
            </div>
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
const activeTab = ref('overview')
const tribe = ref(null)
const gcs = ref([])
const members = ref([])
const leaders = ref([])
const stats = ref({})
const searchMember = ref('')
const filterGC = ref('')

const tribeId = route.params.id
const canEdit = computed(() => ['ivv_admin', 'coordenador_ivv'].includes(authStore.userRole))

const filteredMembers = computed(() => {
  let filtered = members.value

  if (searchMember.value) {
    filtered = filtered.filter(m => m.nome.toLowerCase().includes(searchMember.value.toLowerCase()))
  }

  if (filterGC.value) {
    filtered = filtered.filter(m => m.gc_id === filterGC.value)
  }

  return filtered
})

async function loadTribe() {
  loading.value = true
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const res = await axios.get(`${API_URL}/tribes/${tribeId}`, { headers })
    tribe.value = res.data.tribe
  } catch (error) {
    console.error('Erro ao carregar tribo:', error)
  }
  loading.value = false
}

async function loadGCs() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const res = await axios.get(`${API_URL}/gcs`, { headers, params: { tribe_id: tribeId } })
    gcs.value = res.data.gcs || []
    
    // Calcular stats
    stats.value.totalGCs = gcs.value.length
    stats.value.activeGCs = gcs.value.filter(g => g.active).length
  } catch (error) {
    console.error('Erro ao carregar GCs:', error)
  }
}

async function loadMembers() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    
    // Buscar membros da tribo usando a rota específica
    const res = await axios.get(`${API_URL}/tribes/${tribeId}/members`, { headers })
    members.value = res.data.members || []
    
    // Filtrar líderes (membros que SÃO líderes de GC)
    const gcLeaderIds = gcs.value.map(g => g.leader_id).filter(id => id)
    leaders.value = members.value.filter(m => gcLeaderIds.includes(m.id))
    
    // Calcular stats
    stats.value.totalMembers = members.value.length
    stats.value.activeMembers = members.value.filter(m => m.active || m.ativo).length
    stats.value.leaders = gcs.value.filter(g => g.leader_id || g.leaderName).length
  } catch (error) {
    console.error('Erro ao carregar membros:', error)
    // Se der erro, tentar buscar todos e filtrar
    try {
      const res = await axios.get(`${API_URL}/members`, { headers, params: { tribe_id: tribeId } })
      members.value = res.data.members || []
    } catch (err) {
      console.error('Erro ao carregar membros (fallback):', err)
    }
  }
}

function getGCName(gcId) {
  return gcs.value.find(g => g.id === gcId)?.name || 'N/A'
}

function viewGC(id) {
  router.push(`/gcs/${id}`)
}

function viewMember(id) {
  router.push(`/members/${id}`)
}

function openEditModal() {
  alertModal.value.showAlert('Funcionalidade em desenvolvimento', 'info')
}

function openAddGCModal() {
  router.push('/gcs')
}

onMounted(async () => {
  await loadTribe()
  await loadGCs()
  await loadMembers()
})
</script>
