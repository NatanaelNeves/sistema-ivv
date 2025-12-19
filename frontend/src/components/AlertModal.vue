<template>
  <div v-if="show" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
    <div class="bg-white rounded-lg shadow-xl max-w-md w-full p-6 animate-fade-in">
      <div class="flex items-center justify-center mb-4">
        <div v-if="type === 'success'" class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
          <span class="text-4xl">✅</span>
        </div>
        <div v-else-if="type === 'error'" class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
          <span class="text-4xl">❌</span>
        </div>
        <div v-else-if="type === 'confirm'" class="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center">
          <span class="text-4xl">⚠️</span>
        </div>
        <div v-else class="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
          <span class="text-4xl">ℹ️</span>
        </div>
      </div>
      
      <h3 class="text-xl font-bold text-center mb-2">{{ title }}</h3>
      <p class="text-gray-600 text-center mb-6">{{ message }}</p>
      
      <div v-if="type === 'confirm'" class="flex gap-3">
        <button @click="handleCancel" class="flex-1 btn-secondary">Cancelar</button>
        <button @click="handleConfirm" class="flex-1 btn-primary">Confirmar</button>
      </div>
      <div v-else class="flex">
        <button @click="handleClose" class="flex-1 btn-primary">OK</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const show = ref(false)
const type = ref('info') // success, error, confirm, info
const title = ref('')
const message = ref('')
const resolvePromise = ref(null)

function showAlert(msg, alertType = 'info', alertTitle = '') {
  message.value = msg
  type.value = alertType
  title.value = alertTitle || getTitleByType(alertType)
  show.value = true
  
  if (alertType !== 'confirm') {
    return Promise.resolve(true)
  }
  
  return new Promise((resolve) => {
    resolvePromise.value = resolve
  })
}

function getTitleByType(alertType) {
  const titles = {
    success: 'Sucesso!',
    error: 'Erro!',
    confirm: 'Confirmação',
    info: 'Informação'
  }
  return titles[alertType] || 'Informação'
}

function handleClose() {
  show.value = false
  if (resolvePromise.value) {
    resolvePromise.value(true)
    resolvePromise.value = null
  }
}

function handleConfirm() {
  show.value = false
  if (resolvePromise.value) {
    resolvePromise.value(true)
    resolvePromise.value = null
  }
}

function handleCancel() {
  show.value = false
  if (resolvePromise.value) {
    resolvePromise.value(false)
    resolvePromise.value = null
  }
}

defineExpose({ showAlert })
</script>

<style scoped>
@keyframes fade-in {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.animate-fade-in {
  animation: fade-in 0.2s ease-out;
}
</style>