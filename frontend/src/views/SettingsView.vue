<template>
  <div>
    <h1 class="text-2xl font-bold text-gray-900 mb-6">⚙️ Configurações</h1>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Foto de Perfil -->
      <div class="card">
        <h3 class="text-lg font-bold mb-4">📸 Foto de Perfil</h3>
        
        <!-- Preview da Foto -->
        <div class="flex flex-col items-center mb-4">
          <div class="relative w-32 h-32 mb-3">
            <img 
              v-if="profileForm.photoURL" 
              :src="profileForm.photoURL" 
              alt="Foto de perfil"
              class="w-32 h-32 rounded-full object-cover border-4 border-primary-200"
            />
            <div 
              v-else
              class="w-32 h-32 bg-primary-100 rounded-full flex items-center justify-center border-4 border-primary-200"
            >
              <span class="text-primary-600 font-bold text-4xl">{{ getUserInitials() }}</span>
            </div>
          </div>
          
          <!-- Upload de arquivo -->
          <input 
            type="file" 
            ref="fileInput"
            @change="handleFileUpload"
            accept="image/*"
            class="hidden"
          />
          
          <button 
            @click="$refs.fileInput.click()"
            class="btn-secondary mb-2"
          >
            📷 Escolher Arquivo
          </button>
          
          <p class="text-xs text-gray-500 mb-3">ou</p>
          
          <!-- URL da foto -->
          <input 
            v-model="profileForm.photoURL" 
            type="url"
            placeholder="Cole a URL da imagem"
            class="input-field mb-2"
          />
          
          <button 
            @click="savePhoto"
            :disabled="saving"
            class="btn-primary w-full"
          >
            {{ saving ? 'Salvando...' : '💾 Salvar Foto' }}
          </button>
          
          <button 
            v-if="profileForm.photoURL"
            @click="removePhoto"
            class="btn-secondary w-full mt-2"
          >
            🗑️ Remover Foto
          </button>
        </div>
        
        <p class="text-xs text-gray-500">
          💡 Dica: Use uma imagem quadrada (1:1) para melhor resultado
        </p>
      </div>

      <!-- Informações do Perfil -->
      <div class="card lg:col-span-2">
        <h3 class="text-lg font-bold mb-4">👤 Informações do Perfil</h3>
        
        <form @submit.prevent="saveProfile" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Nome</label>
            <input 
              v-model="profileForm.name" 
              required
              class="input-field"
              placeholder="Seu nome completo"
            />
          </div>
          
          <div>
            <label class="block text-sm font-medium mb-2">Email</label>
            <input 
              v-model="profileForm.email" 
              type="email"
              disabled
              class="input-field bg-gray-100"
            />
            <p class="text-xs text-gray-500 mt-1">Email não pode ser alterado</p>
          </div>
          
          <div>
            <label class="block text-sm font-medium mb-2">Telefone</label>
            <input 
              v-model="profileForm.phone" 
              type="tel"
              class="input-field"
              placeholder="(00) 00000-0000"
            />
          </div>
          
          <div>
            <label class="block text-sm font-medium mb-2">Função</label>
            <input 
              :value="getRoleLabel()" 
              disabled
              class="input-field bg-gray-100"
            />
          </div>
          
          <button 
            type="submit"
            :disabled="saving"
            class="btn-primary"
          >
            {{ saving ? 'Salvando...' : '💾 Salvar Alterações' }}
          </button>
        </form>
      </div>
    </div>

    <AlertModal ref="alertModal" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'
import AlertModal from '@/components/AlertModal.vue'

const authStore = useAuthStore()
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const alertModal = ref(null)
const fileInput = ref(null)
const saving = ref(false)

const profileForm = ref({
  name: '',
  email: '',
  phone: '',
  photoURL: ''
})

function getUserInitials() {
  const name = profileForm.value.name || authStore.user?.name || 'User'
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
}

function getRoleLabel() {
  const labels = {
    'gc_leader': 'Líder de GC',
    'lider_gc': 'Líder de GC',
    'tribe_leader': 'Líder de Tribo',
    'lider_tribo': 'Líder de Tribo',
    'ivv_admin': 'Administrador IVV',
    'coordenador_ivv': 'Coordenador IVV'
  }
  return labels[authStore.userRole] || authStore.userRole
}

async function handleFileUpload(event) {
  const file = event.target.files[0]
  if (!file) return
  
  if (!file.type.startsWith('image/')) {
    await alertModal.value.showAlert('Por favor, selecione uma imagem', 'error')
    return
  }
  
  if (file.size > 2 * 1024 * 1024) {
    await alertModal.value.showAlert('Imagem muito grande. Máximo 2MB', 'error')
    return
  }
  
  saving.value = true
  
  try {
    const formData = new FormData()
    formData.append('file', file)
    
    const headers = { 
      'Authorization': `Bearer ${authStore.token}`,
      'Content-Type': 'multipart/form-data'
    }
    
    const res = await axios.post(`${API_URL}/upload`, formData, { headers })
    profileForm.value.photoURL = res.data.url
    
    await alertModal.value.showAlert('Upload concluído! Clique em "Salvar Foto"', 'success')
  } catch (error) {
    console.error('Erro ao fazer upload:', error)
    await alertModal.value.showAlert('Erro ao fazer upload da imagem', 'error')
  }
  
  saving.value = false
}

async function savePhoto() {
  if (!profileForm.value.photoURL) {
    await alertModal.value.showAlert('Adicione uma URL ou faça upload de uma imagem', 'error')
    return
  }
  
  saving.value = true
  
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    
    await axios.put(`${API_URL}/auth/profile`, {
      photoURL: profileForm.value.photoURL
    }, { headers })
    
    authStore.user.photoURL = profileForm.value.photoURL
    
    await alertModal.value.showAlert('Foto atualizada com sucesso!', 'success')
  } catch (error) {
    console.error('Erro ao salvar foto:', error)
    await alertModal.value.showAlert('Erro ao salvar foto', 'error')
  }
  
  saving.value = false
}

async function removePhoto() {
  const confirmed = await alertModal.value.showAlert(
    'Tem certeza que deseja remover sua foto?',
    'confirm'
  )
  
  if (!confirmed) return
  
  saving.value = true
  
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    
    await axios.put(`${API_URL}/auth/profile`, {
      photoURL: ''
    }, { headers })
    
    profileForm.value.photoURL = ''
    authStore.user.photoURL = ''
    
    await alertModal.value.showAlert('Foto removida com sucesso!', 'success')
  } catch (error) {
    console.error('Erro ao remover foto:', error)
    await alertModal.value.showAlert('Erro ao remover foto', 'error')
  }
  
  saving.value = false
}

async function saveProfile() {
  saving.value = true
  
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    
    await axios.put(`${API_URL}/auth/profile`, {
      name: profileForm.value.name,
      phone: profileForm.value.phone
    }, { headers })
    
    authStore.user.name = profileForm.value.name
    authStore.user.phone = profileForm.value.phone
    
    await alertModal.value.showAlert('Perfil atualizado com sucesso!', 'success')
  } catch (error) {
    console.error('Erro ao salvar perfil:', error)
    await alertModal.value.showAlert('Erro ao salvar perfil', 'error')
  }
  
  saving.value = false
}

async function loadProfile() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const res = await axios.get(`${API_URL}/auth/profile`, { headers })
    
    profileForm.value = {
      name: res.data.name || authStore.user?.name || '',
      email: res.data.email || authStore.user?.email || '',
      phone: res.data.phone || '',
      photoURL: res.data.photoURL || authStore.user?.photoURL || ''
    }
  } catch (error) {
    profileForm.value = {
      name: authStore.user?.name || '',
      email: authStore.user?.email || '',
      phone: authStore.user?.phone || '',
      photoURL: authStore.user?.photoURL || ''
    }
  }
}

onMounted(() => {
  loadProfile()
})
</script>