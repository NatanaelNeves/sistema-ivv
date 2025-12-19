<template>
  <div class="min-h-screen bg-gray-50">
    <header class="bg-white shadow">
      <div class="max-w-7xl mx-auto px-4 py-4">
        <h1 class="text-2xl font-bold text-gray-900">🗄️ Gestão de Tribos e GCs</h1>
      </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 py-8">
      <div class="mb-6 border-b border-gray-200">
        <nav class="flex -mb-px">
          <button
            v-if="isAdmin"
            @click="activeTab = 'tribes'"
            :class="[
              'px-6 py-3 border-b-2 font-medium text-sm transition-colors',
              activeTab === 'tribes'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >
            👥 Tribos
          </button>
          <button
            @click="activeTab = 'gcs'"
            :class="[
              'px-6 py-3 border-b-2 font-medium text-sm transition-colors',
              activeTab === 'gcs'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >
            🏘️ Grupos de Crescimento
          </button>
        </nav>
      </div>

      <!-- Conteúdo Tribos (Apenas Admin) -->
      <div v-if="activeTab === 'tribes' && isAdmin">
        <!-- Botão Criar Tribo -->
        <div class="mb-6">
          <button @click="abrirModalTribo()" class="btn-primary">
            ➕ Nova Tribo
          </button>
        </div>

        <!-- Lista de Tribos -->
        <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="tribe in tribes"
            :key="tribe.id"
            class="card hover:shadow-lg transition-shadow"
          >
            <div class="flex justify-between items-start mb-3">
              <h3 class="text-lg font-bold text-gray-900">{{ tribe.name }}</h3>
              <div class="flex gap-2">
                <button
                  @click="abrirModalTribo(tribe)"
                  class="text-blue-600 hover:text-blue-800"
                  title="Editar"
                >
                  ✏️
                </button>
                <button
                  @click="confirmarExclusao('tribe', tribe)"
                  class="text-red-600 hover:text-red-800"
                  title="Excluir"
                >
                  🗑️
                </button>
              </div>
            </div>
            <p class="text-sm text-gray-600">
              <strong>Líder:</strong> {{ tribe.leader_name || 'N/A' }}
            </p>
            <p class="text-sm text-gray-600">
              <strong>GCs:</strong> {{ contarGCsPorTribo(tribe.id) }}
            </p>
          </div>
        </div>

        <div v-if="tribes.length === 0" class="text-center py-12 text-gray-500">
          Nenhuma tribo cadastrada ainda. Clique em "Nova Tribo" para começar.
        </div>
      </div>

      <!-- Conteúdo GCs -->
      <div v-if="activeTab === 'gcs'">
        <!-- Botão Criar GC -->
        <div class="mb-6">
          <button @click="abrirModalGC()" class="btn-primary">
            ➕ Novo GC
          </button>
        </div>

        <!-- Lista de GCs -->
        <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="gc in gcsFiltered"
            :key="gc.id"
            class="card hover:shadow-lg transition-shadow"
          >
            <div class="flex justify-between items-start mb-3">
              <h3 class="text-lg font-bold text-gray-900">{{ gc.name }}</h3>
              <div class="flex gap-2">
                <button
                  @click="abrirModalGC(gc)"
                  class="text-blue-600 hover:text-blue-800"
                  title="Editar"
                >
                  ✏️
                </button>
                <button
                  @click="confirmarExclusao('gc', gc)"
                  class="text-red-600 hover:text-red-800"
                  title="Excluir"
                >
                  🗑️
                </button>
              </div>
            </div>
            <p class="text-sm text-gray-600 mb-1">
              <strong>Tribo:</strong> {{ getNomeTribo(gc.tribe_id) }}
            </p>
            <p class="text-sm text-gray-600">
              <strong>Líder:</strong> {{ gc.leader_name || 'N/A' }}
            </p>
          </div>
        </div>

        <div v-if="gcs.length === 0" class="text-center py-12 text-gray-500">
          Nenhum GC cadastrado ainda. Clique em "Novo GC" para começar.
        </div>
      </div>

      <!-- Modal Tribo -->
      <div
        v-if="modalTriboAberto"
        class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
        @click.self="fecharModalTribo"
      >
        <div class="bg-white rounded-lg p-6 w-full max-w-md">
          <h2 class="text-xl font-bold mb-4">
            {{ tribo.id ? '✏️ Editar Tribo' : '➕ Nova Tribo' }}
          </h2>
          
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Nome da Tribo *
            </label>
            <input
              v-model="tribo.name"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Ex: Tribo Homens"
            />
          </div>
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Líder da Tribo *
            </label>
            <select v-model="tribo.leader_id" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Selecione o líder</option>
              <option v-for="user in users" :key="user.id" :value="user.id">
                {{ user.name }} ({{ user.email }})
              </option>
            </select>
          </div>

          <div class="flex gap-3 justify-end">
            <button @click="fecharModalTribo" class="btn-secondary">
              Cancelar
            </button>
            <button @click="salvarTribo" :disabled="!tribo.name" class="btn-primary">
              {{ tribo.id ? 'Atualizar' : 'Criar' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Modal GC -->
      <div
        v-if="modalGCAberto"
        class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
        @click.self="fecharModalGC"
      >
        <div class="bg-white rounded-lg p-6 w-full max-w-md">
          <h2 class="text-xl font-bold mb-4">
            {{ gc.id ? '✏️ Editar GC' : '➕ Novo GC' }}
          </h2>
          
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Nome do GC *
            </label>
            <input
              v-model="gc.name"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Ex: GC Homens 1"
            />
          </div>
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Tribo *
            </label>
            <select
              v-model="gc.tribe_id"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Selecione uma tribo</option>
              <option v-for="tribe in tribes" :key="tribe.id" :value="tribe.id">
                {{ tribe.name }}
              </option>
            </select>
          </div>
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Líder do GC *
            </label>
            <select v-model="gc.leader_id" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Selecione o líder</option>
              <option v-for="user in users" :key="user.id" :value="user.id">
                {{ user.name }} ({{ user.email }})
              </option>
            </select>
          </div>

          <div class="flex gap-3 justify-end">
            <button @click="fecharModalGC" class="btn-secondary">
              Cancelar
            </button>
            <button @click="salvarGC" :disabled="!gc.name || !gc.tribe_id" class="btn-primary">
              {{ gc.id ? 'Atualizar' : 'Criar' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Modal Confirmação -->
      <div
        v-if="modalConfirmacao.aberto"
        class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
        @click.self="fecharConfirmacao"
      >
        <div class="bg-white rounded-lg p-6 w-full max-w-md">
          <h2 class="text-xl font-bold mb-4 text-red-600">⚠️ Confirmar Exclusão</h2>
          <p class="mb-6">
            Tem certeza que deseja excluir <strong>{{ modalConfirmacao.item?.name }}</strong>?
          </p>
          <div class="flex gap-3 justify-end">
            <button @click="fecharConfirmacao" class="btn-secondary">
              Cancelar
            </button>
            <button @click="excluir" class="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">
              Excluir
            </button>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'

const authStore = useAuthStore()
const activeTab = ref('gcs') // Começa na aba GCs para líder de tribo

const tribes = ref([])
const gcs = ref([])
const users = ref([])

const isAdmin = computed(() => 
  authStore.userRole === 'ivv_admin' || authStore.userRole === 'coordenador_ivv'
)

const isTribeLeader = computed(() => 
  authStore.userRole === 'tribe_leader' || authStore.userRole === 'lider_tribo'
)

// Líder de tribo só vê GCs da sua tribo
const gcsFiltered = computed(() => {
  if (isTribeLeader.value && authStore.user?.tribe_id) {
    return gcs.value.filter(gc => gc.tribe_id === authStore.user.tribe_id)
  }
  return gcs.value
})

const modalTriboAberto = ref(false)
const modalGCAberto = ref(false)
const modalConfirmacao = ref({ aberto: false, tipo: null, item: null })

const tribo = ref({ id: null, name: '', leader_id: null })
const gc = ref({ id: null, name: '', tribe_id: '', leader_id: null })

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

onMounted(() => {
  carregarDados()
  // Só carregar usuários se for admin ou líder de tribo
  if (isAdmin.value || isTribeLeader.value) {
    carregarUsuarios()
  }
})

async function carregarDados() {
  await Promise.all([carregarTribos(), carregarGCs()])
}

async function carregarTribos() {
  try {
    const response = await axios.get(`${API_URL}/tribes`, {
      headers: { 'Authorization': `Bearer ${authStore.token}` }
    })
    // Garante que cada tribo tenha o campo id preenchido
    tribes.value = (response.data.tribes || []).map(t => ({
      ...t,
      id: t.id || t._id || t.docId // ajusta conforme o backend
    }))
  } catch (error) {
    console.error('Erro ao carregar tribos:', error)
  }
}

async function carregarGCs() {
  try {
    const response = await axios.get(`${API_URL}/gcs`, {
      headers: { 'Authorization': `Bearer ${authStore.token}` }
    })
    gcs.value = response.data.gcs || []
  } catch (error) {
    console.error('Erro ao carregar GCs:', error)
  }
}

async function carregarUsuarios() {
  try {
    const response = await axios.get(`${API_URL}/auth/users`, {
      headers: { 'Authorization': `Bearer ${authStore.token}` }
    })
    users.value = response.data.users || []
  } catch (error) {
    console.error('Erro ao carregar usuários:', error)
  }
}

function abrirModalTribo(tribe = null) {
  if (tribe) {
    tribo.value = { ...tribe }
  } else {
    tribo.value = { id: null, name: '', leader_id: authStore.user.id }
  }
  modalTriboAberto.value = true
}

function fecharModalTribo() {
  modalTriboAberto.value = false
  tribo.value = { id: null, name: '', leader_id: null }
}

async function salvarTribo() {
  try {
    if (tribo.value.id) {
      await axios.put(`${API_URL}/tribes/${tribo.value.id}`, tribo.value, {
        headers: { 'Authorization': `Bearer ${authStore.token}` }
      })
    } else {
      await axios.post(`${API_URL}/tribes`, tribo.value, {
        headers: { 'Authorization': `Bearer ${authStore.token}` }
      })
    }
    
    await carregarTribos()
    fecharModalTribo()
  } catch (error) {
    console.error('Erro ao salvar tribo:', error)
    alert('Erro ao salvar tribo: ' + (error.response?.data?.error || error.message))
  }
}

function abrirModalGC(gcItem = null) {
  if (gcItem) {
    gc.value = { ...gcItem }
  } else {
    gc.value = { id: null, name: '', tribe_id: '', leader_id: authStore.user.id }
  }
  modalGCAberto.value = true
}

function fecharModalGC() {
  modalGCAberto.value = false
  gc.value = { id: null, name: '', tribe_id: '', leader_id: null }
}

async function salvarGC() {
  try {
    if (gc.value.id) {
      await axios.put(`${API_URL}/gcs/${gc.value.id}`, gc.value, {
        headers: { 'Authorization': `Bearer ${authStore.token}` }
      })
    } else {
      await axios.post(`${API_URL}/gcs`, gc.value, {
        headers: { 'Authorization': `Bearer ${authStore.token}` }
      })
    }
    
    await carregarGCs()
    fecharModalGC()
  } catch (error) {
    console.error('Erro ao salvar GC:', error)
    alert('Erro ao salvar GC: ' + (error.response?.data?.error || error.message))
  }
}

function confirmarExclusao(tipo, item) {
  if (!item || !item.id) {
    alert('Item inválido. Não é possível excluir.')
    return
  }
  modalConfirmacao.value = { aberto: true, tipo, item }
}

function fecharConfirmacao() {
  modalConfirmacao.value = { aberto: false, tipo: null, item: null }
}

async function excluir() {
  const { tipo, item } = modalConfirmacao.value
  if (!item || !item.id) {
    alert('Item inválido para exclusão.')
    fecharConfirmacao()
    return
  }
  try {
    if (tipo === 'tribe') {
      await axios.delete(`${API_URL}/tribes/${item.id}`, {
        headers: { 'Authorization': `Bearer ${authStore.token}` }
      })
      await carregarTribos()
      await carregarGCs()
    } else if (tipo === 'gc') {
      await axios.delete(`${API_URL}/gcs/${item.id}`, {
        headers: { 'Authorization': `Bearer ${authStore.token}` }
      })
      await carregarGCs()
    }
    fecharConfirmacao()
  } catch (error) {
    console.error('Erro ao excluir:', error)
    alert('Erro ao excluir: ' + (error.response?.data?.error || error.message))
  }
}

function getNomeTribo(tribeId) {
  const tribe = tribes.value.find(t => t.id === tribeId)
  return tribe ? tribe.name : 'N/A'
}

function contarGCsPorTribo(tribeId) {
  return gcs.value.filter(gc => gc.tribe_id === tribeId).length
}
</script>

<style scoped>
.card {
  @apply bg-white rounded-lg shadow p-6;
}

.btn-primary {
  @apply bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors;
}

.btn-secondary {
  @apply bg-gray-200 text-gray-800 px-4 py-2 rounded hover:bg-gray-300 disabled:bg-gray-100 disabled:cursor-not-allowed transition-colors;
}
</style>