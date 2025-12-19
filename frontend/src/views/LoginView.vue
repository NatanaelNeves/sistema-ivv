<template>
  <div class="min-h-screen flex">
    <!-- Lado Esquerdo - Imagem/Branding -->
    <div class="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 via-blue-700 to-purple-700 relative overflow-hidden">
      <div class="absolute inset-0 bg-black opacity-20"></div>
      <div class="relative z-10 flex flex-col justify-center items-center text-white px-12">
        <div class="mb-8">
          <div class="w-24 h-24 bg-white/20 backdrop-blur-lg rounded-2xl flex items-center justify-center text-5xl mb-6">
            💰
          </div>
        </div>
        <h1 class="text-5xl font-bold mb-4 text-center">Sistema de Gestão Eclesiástica</h1>
        <p class="text-xl text-blue-100 text-center max-w-md">
          Gerencie GCs, membros, frequências, voluntariado e muito mais em um só lugar.
        </p>
        <div class="mt-12 grid grid-cols-2 gap-6 max-w-lg">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 bg-white/20 backdrop-blur rounded-lg flex items-center justify-center">🏠</div>
            <span class="text-sm">Gestão de GCs</span>
          </div>
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 bg-white/20 backdrop-blur rounded-lg flex items-center justify-center">👥</div>
            <span class="text-sm">Controle de Membros</span>
          </div>
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 bg-white/20 backdrop-blur rounded-lg flex items-center justify-center">📅</div>
            <span class="text-sm">Frequência</span>
          </div>
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 bg-white/20 backdrop-blur rounded-lg flex items-center justify-center">🙌</div>
            <span class="text-sm">Voluntariado</span>
          </div>
        </div>
      </div>
      <div class="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/30 to-transparent"></div>
    </div>

    <!-- Lado Direito - Formulário -->
    <div class="w-full lg:w-1/2 flex items-center justify-center bg-gray-50 px-6 py-12">
      <div class="max-w-md w-full">
        <!-- Logo Mobile -->
        <div class="lg:hidden text-center mb-8">
          <div class="w-16 h-16 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4">
            💰
          </div>
          <h2 class="text-2xl font-bold text-gray-900">Sistema de Gestão</h2>
        </div>

        <div class="bg-white rounded-2xl shadow-xl p-8">
          <div class="mb-8">
            <h2 class="text-3xl font-bold text-gray-900 mb-2">Bem-vindo de volta!</h2>
            <p class="text-gray-600">Entre com suas credenciais para continuar</p>
          </div>

          <form @submit.prevent="handleLogin" class="space-y-5">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">E-mail</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span class="text-gray-400">📧</span>
                </div>
                <input
                  v-model="email"
                  type="email"
                  required
                  class="input-field pl-10"
                  placeholder="seu@email.com"
                  :disabled="loading"
                />
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Senha</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span class="text-gray-400">🔒</span>
                </div>
                <input
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  required
                  class="input-field pl-10 pr-10"
                  placeholder="••••••••"
                  :disabled="loading"
                />
                <button
                  type="button"
                  @click="showPassword = !showPassword"
                  class="absolute inset-y-0 right-0 pr-3 flex items-center"
                  :disabled="loading"
                >
                  <span class="text-gray-400 hover:text-gray-600">{{ showPassword ? '👁️' : '👁️‍🗨️' }}</span>
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between">
              <label class="flex items-center">
                <input type="checkbox" class="rounded border-gray-300 text-blue-600 focus:ring-blue-500">
                <span class="ml-2 text-sm text-gray-600">Lembrar de mim</span>
              </label>
              <button type="button" @click="showForgotPassword = true" class="text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors">Esqueceu a senha?</button>
            </div>

            <div v-if="error" class="bg-red-50 border-l-4 border-red-500 p-4 rounded">
              <div class="flex items-center">
                <span class="text-red-500 mr-2">⚠️</span>
                <p class="text-sm text-red-700">{{ error }}</p>
              </div>
            </div>

            <button
              type="submit"
              :disabled="loading"
              class="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <span v-if="loading" class="inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              {{ loading ? 'Entrando...' : 'Entrar' }}
            </button>
          </form>

          <div class="mt-6 text-center">
            <span class="text-gray-600 text-sm">Ainda não tem conta?</span>
            <button 
              @click="router.push('/cadastro')" 
              class="ml-2 text-blue-600 font-semibold hover:text-blue-700 transition-colors text-sm"
              :disabled="loading"
            >
              Cadastrar-se →
            </button>
          </div>
        </div>

        <div class="mt-8 text-center text-sm text-gray-500">
          <p>© 2025 Sistema de Gestão Eclesiástica. Todos os direitos reservados.</p>
        </div>
      </div>
    </div>

    <!-- Modal Esqueci Minha Senha -->
    <div v-if="showForgotPassword" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in" @click="showForgotPassword = false">
      <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 animate-scale-in" @click.stop>
        <div class="text-center mb-6">
          <div class="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">
            🔑
          </div>
          <h3 class="text-2xl font-bold text-gray-900 mb-2">Esqueceu sua senha?</h3>
          <p class="text-gray-600 text-sm">Digite seu e-mail e enviaremos instruções para redefinir sua senha.</p>
        </div>

        <form @submit.prevent="handleForgotPassword" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">E-mail</label>
            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span class="text-gray-400">📧</span>
              </div>
              <input v-model="resetEmail" type="email" required class="input-field pl-10" placeholder="seu@email.com" :disabled="sendingReset" />
            </div>
          </div>

          <div v-if="resetError" class="bg-red-50 border-l-4 border-red-500 p-3 rounded animate-shake">
            <div class="flex items-center">
              <span class="text-red-500 mr-2">⚠️</span>
              <p class="text-sm text-red-700">{{ resetError }}</p>
            </div>
          </div>

          <div v-if="resetSuccess" class="bg-green-50 border-l-4 border-green-500 p-3 rounded animate-fade-in">
            <div class="flex items-center">
              <span class="text-green-500 mr-2">✅</span>
              <p class="text-sm text-green-700">{{ resetSuccess }}</p>
            </div>
          </div>

          <div class="flex gap-3">
            <button type="button" @click="showForgotPassword = false" class="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors" :disabled="sendingReset">
              Cancelar
            </button>
            <button type="submit" :disabled="sendingReset" class="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-2 px-4 rounded-lg transition-all flex items-center justify-center gap-2">
              <span v-if="sendingReset" class="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              {{ sendingReset ? 'Enviando...' : 'Enviar' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'

const router = useRouter()
const authStore = useAuthStore()
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref(null)
const showPassword = ref(false)

// Esqueci minha senha
const showForgotPassword = ref(false)
const resetEmail = ref('')
const sendingReset = ref(false)
const resetError = ref(null)
const resetSuccess = ref(null)

async function handleLogin() {
  loading.value = true
  error.value = null

  const success = await authStore.login(email.value, password.value)
  
  if (success) {
    router.push('/dashboard')
  } else {
    error.value = authStore.error || 'Erro ao fazer login. Verifique suas credenciais.'
  }
  
  loading.value = false
}

async function handleForgotPassword() {
  sendingReset.value = true
  resetError.value = null
  resetSuccess.value = null

  try {
    await axios.post(`${API_URL}/auth/forgot-password`, { email: resetEmail.value })
    resetSuccess.value = 'E-mail de recuperação enviado! Verifique sua caixa de entrada.'
    setTimeout(() => {
      showForgotPassword.value = false
      resetEmail.value = ''
      resetSuccess.value = null
    }, 3000)
  } catch (err) {
    resetError.value = 'Erro ao enviar e-mail. Verifique o endereço e tente novamente.'
  }

  sendingReset.value = false
}
</script>

<style scoped>
@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes scale-in {
  from { transform: scale(0.9); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-10px); }
  75% { transform: translateX(10px); }
}

.animate-fade-in { animation: fade-in 0.3s ease-out; }
.animate-scale-in { animation: scale-in 0.3s ease-out; }
.animate-shake { animation: shake 0.5s ease-out; }

.input-field:focus {
  transform: scale(1.01);
  transition: transform 0.2s ease;
}

button:not(:disabled):hover {
  transform: translateY(-1px);
  transition: transform 0.2s ease;
}

button:not(:disabled):active {
  transform: translateY(0);
}
</style>
