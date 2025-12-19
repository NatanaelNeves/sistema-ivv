<template>
  <div class="card">
    <h3 class="text-lg font-semibold text-gray-900 mb-4">Upload de Comprovantes</h3>
    
    <div
      @drop.prevent="handleDrop"
      @dragover.prevent
      class="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-500 transition-colors cursor-pointer"
      @click="$refs.fileInput.click()"
    >
      <input
        ref="fileInput"
        type="file"
        multiple
        accept="image/*,application/pdf"
        @change="handleFileSelect"
        class="hidden"
      />
      
      <p class="text-gray-600 mb-2">Arraste arquivos aqui ou clique para selecionar</p>
      <p class="text-sm text-gray-500">Formatos aceitos: JPG, PNG, PDF (máx. 10MB)</p>
    </div>

    <!-- Lista de arquivos -->
    <div v-if="files.length > 0" class="mt-4 space-y-2">
      <div
        v-for="(file, index) in files"
        :key="index"
        class="flex items-center justify-between bg-gray-50 p-3 rounded"
      >
        <span class="text-sm text-gray-700">{{ file.name }}</span>
        <button @click="removeFile(index)" class="text-red-600 hover:text-red-800">
          ✕
        </button>
      </div>
    </div>

    <!-- Botão de envio -->
    <button
      v-if="files.length > 0"
      @click="uploadFiles"
      :disabled="uploading"
      class="btn-primary w-full mt-4"
    >
      {{ uploading ? 'Enviando...' : 'Enviar Comprovantes' }}
    </button>

    <!-- Barra de progresso -->
    <div v-if="uploading" class="mt-4">
      <div class="w-full bg-gray-200 rounded-full h-2">
        <div
          class="bg-primary-600 h-2 rounded-full transition-all"
          :style="{ width: `${uploadProgress}%` }"
        ></div>
      </div>
      <p class="text-sm text-gray-600 text-center mt-2">{{ uploadProgress }}%</p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { uploadService } from '@/services/uploadService'

const files = ref([])
const uploading = ref(false)
const uploadProgress = ref(0)

function handleFileSelect(event) {
  const selectedFiles = Array.from(event.target.files)
  files.value.push(...selectedFiles)
}

function handleDrop(event) {
  const droppedFiles = Array.from(event.dataTransfer.files)
  files.value.push(...droppedFiles)
}

function removeFile(index) {
  files.value.splice(index, 1)
}

async function uploadFiles() {
  uploading.value = true
  uploadProgress.value = 0

  try {
    await uploadService.uploadMultipleFiles(files.value, (progress) => {
      uploadProgress.value = progress
    })
    
    // Sucesso
    files.value = []
    alert('Arquivos enviados com sucesso!')
  } catch (error) {
    alert('Erro ao enviar arquivos: ' + error.message)
  } finally {
    uploading.value = false
    uploadProgress.value = 0
  }
}
</script>
