<template>
  <div class="min-h-screen bg-gray-50">
    <div v-if="usuario?.papel === 'coordenador_ivv' || usuario?.papel === 'ivv_admin' || usuario?.role === 'coordenador_ivv' || usuario?.role === 'ivv_admin'">
      <!-- Painel completo de aprovação -->
      <!-- Header -->
      <div class="bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div class="flex items-center justify-between">
            <div>
              <h1 class="text-3xl font-bold">Painel Administrativo IVV</h1>
              <p class="text-blue-100 mt-1">Gerenciamento de Cadastros Pendentes</p>
            </div>
            <div class="flex items-center space-x-4">
              <div class="bg-white/20 px-4 py-2 rounded-lg">
                <span class="text-sm">{{ usuario?.nome }}</span>
              </div>
              <button
                @click="logout"
                class="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg transition-colors text-sm font-semibold"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Stats Cards -->
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div class="bg-white rounded-xl shadow-md p-6 border-l-4 border-yellow-500">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-gray-600 text-sm font-medium">Pendentes</p>
                <p class="text-3xl font-bold text-gray-900 mt-1">{{ stats.pendentes }}</p>
              </div>
              <div class="bg-yellow-100 rounded-full p-3">
                <svg class="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
              </div>
            </div>
          </div>

          <div class="bg-white rounded-xl shadow-md p-6 border-l-4 border-green-500">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-gray-600 text-sm font-medium">Aprovados</p>
                <p class="text-3xl font-bold text-gray-900 mt-1">{{ stats.aprovados }}</p>
              </div>
              <div class="bg-green-100 rounded-full p-3">
                <svg class="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
              </div>
            </div>
          </div>

          <div class="bg-white rounded-xl shadow-md p-6 border-l-4 border-red-500">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-gray-600 text-sm font-medium">Rejeitados</p>
                <p class="text-3xl font-bold text-gray-900 mt-1">{{ stats.rejeitados }}</p>
              </div>
              <div class="bg-red-100 rounded-full p-3">
                <svg class="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
              </div>
            </div>
          </div>
        </div>

        <!-- Tabs -->
        <div class="bg-white rounded-xl shadow-md mb-6">
          <div class="border-b border-gray-200">
            <nav class="flex -mb-px">
              <button
                v-for="tab in tabs"
                :key="tab.id"
                @click="activeTab = tab.id"
                :class="[
                  'px-6 py-4 text-sm font-semibold transition-colors',
                  activeTab === tab.id
                    ? 'border-b-2 border-blue-600 text-blue-600'
                    : 'text-gray-600 hover:text-gray-900 hover:border-gray-300'
                ]"
              >
                {{ tab.label }}
                <span
                  v-if="tab.count > 0"
                  :class="[
                    'ml-2 px-2 py-1 rounded-full text-xs font-bold',
                    activeTab === tab.id
                      ? 'bg-blue-100 text-blue-600'
                      : 'bg-gray-100 text-gray-600'
                  ]"
                >
                  {{ tab.count }}
                </span>
              </button>
            </nav>
          </div>
        </div>

        <!-- Loading State -->
        <div v-if="loading" class="bg-white rounded-xl shadow-md p-12 text-center">
          <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p class="text-gray-600">Carregando cadastros...</p>
        </div>

        <!-- Empty State -->
        <div v-else-if="filteredCadastros.length === 0" class="bg-white rounded-xl shadow-md p-12 text-center">
          <svg class="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"></path>
          </svg>
          <h3 class="text-lg font-semibold text-gray-900 mb-2">Nenhum cadastro encontrado</h3>
          <p class="text-gray-600">
            {{ activeTab === 'pendentes' ? 'Não há cadastros pendentes de aprovação.' : 'Nenhum registro encontrado nesta categoria.' }}
          </p>
        </div>

        <!-- Table -->
        <div v-else class="bg-white rounded-xl shadow-md overflow-hidden">
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-gray-200">
              <thead class="bg-gray-50">
                <tr>
                  <th class="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Usuário
                  </th>
                  <th class="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Função Solicitada
                  </th>
                  <th class="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Tribo
                  </th>
                  <th class="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    GC
                  </th>
                  <th class="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Data
                  </th>
                  <th v-if="activeTab === 'pendentes'" class="px-6 py-4 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Ações
                  </th>
                  <th v-else class="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody class="bg-white divide-y divide-gray-200">
                <tr v-for="cadastro in filteredCadastros" :key="cadastro.uid" class="hover:bg-gray-50 transition-colors">
                  <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center">
                      <div class="flex-shrink-0 h-10 w-10">
                        <img
                          v-if="cadastro.foto_url"
                          :src="cadastro.foto_url"
                          :alt="cadastro.nome"
                          class="h-10 w-10 rounded-full object-cover"
                        />
                        <div v-else class="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <span class="text-blue-600 font-semibold text-lg">
                            {{ cadastro.nome.charAt(0).toUpperCase() }}
                          </span>
                        </div>
                      </div>
                      <div class="ml-4">
                        <div class="text-sm font-semibold text-gray-900">{{ cadastro.nome }}</div>
                        <div class="text-sm text-gray-500">{{ cadastro.email }}</div>
                      </div>
                    </div>
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap">
                    <span
                      :class="[
                        'px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full',
                        getFuncaoColor(cadastro.funcao_solicitada)
                      ]"
                    >
                      {{ getFuncaoLabel(cadastro.funcao_solicitada) }}
                    </span>
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {{ getTriboNome(cadastro.tribo) }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {{ cadastro.gc || '—' }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {{ formatDate(cadastro.data_cadastro) }}
                  </td>
                  <td v-if="activeTab === 'pendentes'" class="px-6 py-4 whitespace-nowrap text-center">
                    <div class="flex items-center justify-center space-x-2">
                      <button
                        @click="openModal(cadastro)"
                        class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                      >
                        Revisar
                      </button>
                    </div>
                  </td>
                  <td v-else class="px-6 py-4 whitespace-nowrap">
                    <span
                      :class="[
                        'px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full',
                        cadastro.papel === 'aprovado'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      ]"
                    >
                      {{ cadastro.papel === 'aprovado' ? 'Aprovado' : 'Rejeitado' }}
                    </span>
                    <div v-if="cadastro.aprovado_por" class="text-xs text-gray-500 mt-1">
                      por {{ cadastro.aprovado_por }}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Modal de Revisão -->
      <div
        v-if="showModal && selectedCadastro"
        class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
        @click.self="closeModal"
      >
        <div class="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div class="p-6 border-b border-gray-200">
            <div class="flex items-center justify-between">
              <h2 class="text-2xl font-bold text-gray-900">Revisar Cadastro</h2>
              <button
                @click="closeModal"
                class="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            </div>
          </div>

          <div class="p-6">
            <!-- Foto e Info Principal -->
            <div class="flex items-start space-x-6 mb-6">
              <div class="flex-shrink-0">
                <img
                  v-if="selectedCadastro.foto_url"
                  :src="selectedCadastro.foto_url"
                  :alt="selectedCadastro.nome"
                  class="h-24 w-24 rounded-full object-cover border-4 border-gray-200"
                />
                <div v-else class="h-24 w-24 rounded-full bg-blue-100 flex items-center justify-center border-4 border-gray-200">
                  <span class="text-blue-600 font-bold text-3xl">
                    {{ selectedCadastro.nome.charAt(0).toUpperCase() }}
                  </span>
                </div>
              </div>
              <div class="flex-1">
                <h3 class="text-xl font-bold text-gray-900">{{ selectedCadastro.nome }}</h3>
                <p class="text-gray-600 mt-1">{{ selectedCadastro.email }}</p>
                <div class="mt-2">
                  <span
                    :class="[
                      'px-3 py-1 inline-flex text-sm font-semibold rounded-full',
                      getFuncaoColor(selectedCadastro.funcao_solicitada)
                    ]"
                  >
                    {{ getFuncaoLabel(selectedCadastro.funcao_solicitada) }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Detalhes -->
            <div class="grid grid-cols-2 gap-6 mb-6">
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1">Tribo</label>
                <p class="text-gray-900">{{ getTriboNome(selectedCadastro.tribo) }}</p>
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1">GC</label>
                <p class="text-gray-900">{{ selectedCadastro.gc || '—' }}</p>
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1">Data do Cadastro</label>
                <p class="text-gray-900">{{ formatDate(selectedCadastro.data_cadastro) }}</p>
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1">ID do Usuário</label>
                <p class="text-gray-600 text-sm font-mono">{{ selectedCadastro.uid }}</p>
              </div>
            </div>

            <!-- Motivo (se rejeitar) -->
            <div v-if="showRejectReason" class="mb-6">
              <label class="block text-sm font-semibold text-gray-700 mb-2">
                Motivo da Rejeição (opcional)
              </label>
              <textarea
                v-model="rejectReason"
                class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none resize-none"
                rows="3"
                placeholder="Digite o motivo da rejeição..."
              ></textarea>
            </div>

            <!-- Ações -->
            <div class="flex items-center justify-end space-x-4">
              <button
                @click="closeModal"
                :disabled="processing"
                class="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                v-if="!showRejectReason"
                @click="showRejectReason = true"
                :disabled="processing"
                class="px-6 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                Rejeitar
              </button>
              <button
                v-if="showRejectReason"
                @click="handleReject"
                :disabled="processing"
                class="px-6 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center"
              >
                <span v-if="processing" class="animate-spin mr-2">⏳</span>
                Confirmar Rejeição
              </button>
              <button
                v-if="!showRejectReason"
                @click="handleApprove"
                :disabled="processing"
                class="px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center"
              >
                <span v-if="processing" class="animate-spin mr-2">⏳</span>
                Aprovar
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Toast de Sucesso -->
      <div
        v-if="showToast"
        class="fixed bottom-4 right-4 bg-green-600 text-white px-6 py-4 rounded-lg shadow-lg flex items-center space-x-3 z-50 animate-slide-up"
      >
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
        </svg>
        <span class="font-semibold">{{ toastMessage }}</span>
      </div>
    </div>
    <div v-else class="max-w-2xl mx-auto py-24 text-center">
      <svg class="w-16 h-16 mx-auto mb-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 5.636l-1.414 1.414A9 9 0 105.636 18.364l1.414-1.414A7 7 0 1118.364 5.636z" />
      </svg>
      <h2 class="text-2xl font-bold text-gray-900 mb-2">Acesso restrito</h2>
      <p class="text-gray-600">Este painel é exclusivo para coordenadores IVV e administradores.</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { auth, db } from '@/config/firebase'
import { collection, query, where, getDocs, doc, updateDoc, getDoc, setDoc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'

const router = useRouter()

const usuario = ref(null)
const cadastros = ref([])
const tribos = ref([])
const loading = ref(true)
const activeTab = ref('pendentes')
const showModal = ref(false)
const selectedCadastro = ref(null)
const showRejectReason = ref(false)
const rejectReason = ref('')
const processing = ref(false)
const showToast = ref(false)
const toastMessage = ref('')

const tabs = computed(() => [
  { id: 'pendentes', label: 'Pendentes', count: stats.value.pendentes },
  { id: 'aprovados', label: 'Aprovados', count: stats.value.aprovados },
  { id: 'rejeitados', label: 'Rejeitados', count: stats.value.rejeitados }
])

const stats = computed(() => ({
  pendentes: cadastros.value.filter(c => c.papel === 'pendente').length,
  aprovados: cadastros.value.filter(c => c.papel === 'aprovado' || c.ativo === true).length,
  rejeitados: cadastros.value.filter(c => c.papel === 'rejeitado').length
}))

const filteredCadastros = computed(() => {
  if (activeTab.value === 'pendentes') {
    return cadastros.value.filter(c => c.papel === 'pendente')
  } else if (activeTab.value === 'aprovados') {
    return cadastros.value.filter(c => c.papel === 'aprovado' || c.ativo === true)
  } else {
    return cadastros.value.filter(c => c.papel === 'rejeitado')
  }
})

onMounted(async () => {
  await loadUsuario()
  await loadTribos()
  await loadCadastros()
})

const loadUsuario = async () => {
  const user = auth.currentUser
  if (user) {
    const userDoc = await getDoc(doc(db, 'users', user.uid))
    usuario.value = userDoc.data()
    console.log('Usuário carregado no AdminPanel:', usuario.value)
  }
}

const loadTribos = async () => {
  try {
    const triboSnapshot = await getDocs(collection(db, 'tribes'))
    tribos.value = triboSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
  } catch (err) {
    console.error('Erro ao carregar tribos:', err)
  }
}

const loadCadastros = async () => {
  loading.value = true
  try {
    const usersSnapshot = await getDocs(collection(db, 'users'))
    cadastros.value = usersSnapshot.docs
      .map(doc => ({
        uid: doc.id,
        ...doc.data()
      }))
      .sort((a, b) => new Date(b.data_cadastro) - new Date(a.data_cadastro))
  } catch (err) {
    console.error('Erro ao carregar cadastros:', err)
  } finally {
    loading.value = false
  }
}

const getFuncaoLabel = (funcao) => {
  const labels = {
    lider_gc: 'Líder de GC',
    lider_tribo: 'Líder de Tribo',
    coordenador_ivv: 'Coordenador IVV'
  }
  return labels[funcao] || funcao
}

const getFuncaoColor = (funcao) => {
  const colors = {
    lider_gc: 'bg-blue-100 text-blue-800',
    lider_tribo: 'bg-purple-100 text-purple-800',
    coordenador_ivv: 'bg-orange-100 text-orange-800'
  }
  return colors[funcao] || 'bg-gray-100 text-gray-800'
}

const getTriboNome = (triboId) => {
  const tribo = tribos.value.find(t => t.id === triboId)
  return tribo?.name || triboId
}

const formatDate = (dateString) => {
  if (!dateString) return '—'
  const date = new Date(dateString)
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const openModal = (cadastro) => {
  selectedCadastro.value = cadastro
  showModal.value = true
  showRejectReason.value = false
  rejectReason.value = ''
}

const closeModal = () => {
  showModal.value = false
  selectedCadastro.value = null
  showRejectReason.value = false
  rejectReason.value = ''
}

const handleApprove = async () => {
  if (!selectedCadastro.value) return
  
  processing.value = true
  try {
    const userRef = doc(db, 'users', selectedCadastro.value.uid)
    await updateDoc(userRef, {
      papel: selectedCadastro.value.funcao_solicitada,
      ativo: true,
      aprovado_por: usuario.value?.nome || 'Administrador',
      data_aprovacao: new Date().toISOString()
    })

    // Se for líder de GC, criar o GC automaticamente
    if (selectedCadastro.value.funcao_solicitada === 'lider_gc' && selectedCadastro.value.gc && selectedCadastro.value.tribo) {
      try {
        // Buscar o ID real da tribo pelo nome
        const triboSnapshot = await getDocs(collection(db, 'tribes'));
        const triboDoc = triboSnapshot.docs.find(doc => doc.id === selectedCadastro.value.tribo || doc.data().name === selectedCadastro.value.tribo);
        const triboId = triboDoc ? triboDoc.id : selectedCadastro.value.tribo;
        
        const gcRef = doc(db, 'gcs', `${triboId}_${selectedCadastro.value.gc}`)
        const gcData = {
          name: selectedCadastro.value.gc,
          tribe_id: triboId,
          leader_id: selectedCadastro.value.uid,
          leader_name: selectedCadastro.value.nome || selectedCadastro.value.name || 'Não definido',
          leaderName: selectedCadastro.value.nome || selectedCadastro.value.name || 'Não definido',
          created_at: new Date().toISOString(),
          active: true
        }
        await setDoc(gcRef, gcData)
        
        // Atualizar o usuário com o gc_id e tribe_id corretos
        await updateDoc(userRef, {
          gc_id: gcRef.id,
          tribe_id: triboId
        })
        
        console.log('GC criado automaticamente:', selectedCadastro.value.gc, gcData)
      } catch (gcError) {
        console.error('Erro ao criar GC:', gcError)
      }
    }

    // Atualizar localmente
    const index = cadastros.value.findIndex(c => c.uid === selectedCadastro.value.uid)
    if (index !== -1) {
      cadastros.value[index] = {
        ...cadastros.value[index],
        papel: 'aprovado',
        ativo: true,
        aprovado_por: usuario.value?.nome || 'Administrador',
        data_aprovacao: new Date().toISOString()
      }
    }

    showToast.value = true
    toastMessage.value = 'Cadastro aprovado com sucesso!'
    setTimeout(() => { showToast.value = false }, 3000)
    
    closeModal()
  } catch (err) {
    console.error('Erro ao aprovar:', err)
    alert('Erro ao aprovar cadastro. Tente novamente.')
  } finally {
    processing.value = false
  }
}

const handleReject = async () => {
  if (!selectedCadastro.value) return
  
  processing.value = true
  try {
    const userRef = doc(db, 'users', selectedCadastro.value.uid)
    await updateDoc(userRef, {
      papel: 'rejeitado',
      ativo: false,
      aprovado_por: usuario.value?.nome || 'Administrador',
      data_aprovacao: new Date().toISOString(),
      motivo_rejeicao: rejectReason.value || null
    })

    // Atualizar localmente
    const index = cadastros.value.findIndex(c => c.uid === selectedCadastro.value.uid)
    if (index !== -1) {
      cadastros.value[index] = {
        ...cadastros.value[index],
        papel: 'rejeitado',
        ativo: false,
        aprovado_por: usuario.value?.nome || 'Administrador',
        data_aprovacao: new Date().toISOString()
      }
    }

    showToast.value = true
    toastMessage.value = 'Cadastro rejeitado.'
    setTimeout(() => { showToast.value = false }, 3000)
    
    closeModal()
  } catch (err) {
    console.error('Erro ao rejeitar:', err)
    alert('Erro ao rejeitar cadastro. Tente novamente.')
  } finally {
    processing.value = false
  }
}

const logout = async () => {
  await signOut(auth)
  router.push('/login')
}
</script>

<style scoped>
@keyframes slide-up {
  from {
    transform: translateY(100%);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.animate-slide-up {
  animation: slide-up 0.3s ease-out;
}
</style>