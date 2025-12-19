<template>
  <div class="min-h-screen flex">
    <!-- Lado Esquerdo - Branding -->
    <div class="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-purple-600 via-purple-700 to-blue-700 relative overflow-hidden">
      <div class="absolute inset-0 bg-black opacity-20"></div>
      <div class="relative z-10 flex flex-col justify-center items-center text-white px-12">
        <div class="mb-8">
          <div class="w-24 h-24 bg-white/20 backdrop-blur-lg rounded-2xl flex items-center justify-center text-5xl mb-6 animate-bounce-slow">
            🎉
          </div>
        </div>
        <h1 class="text-5xl font-bold mb-4 text-center">Junte-se a nós!</h1>
        <p class="text-xl text-purple-100 text-center max-w-md">
          Crie sua conta e tenha acesso completo ao sistema de gestão.
        </p>
        <div class="mt-12 space-y-4 max-w-lg">
          <div class="flex items-center gap-3 bg-white/10 backdrop-blur rounded-lg p-3">
            <span class="text-2xl">✨</span>
            <span class="text-sm">Interface intuitiva e fácil de usar</span>
          </div>
          <div class="flex items-center gap-3 bg-white/10 backdrop-blur rounded-lg p-3">
            <span class="text-2xl">🔒</span>
            <span class="text-sm">Seus dados seguros e protegidos</span>
          </div>
          <div class="flex items-center gap-3 bg-white/10 backdrop-blur rounded-lg p-3">
            <span class="text-2xl">📊</span>
            <span class="text-sm">Relatórios e estatísticas em tempo real</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Lado Direito - Formulário -->
    <div class="w-full lg:w-1/2 flex items-center justify-center bg-gray-50 px-6 py-12">
      <div class="max-w-md w-full">
        <!-- Logo Mobile -->
        <div class="lg:hidden text-center mb-8">
          <div class="w-16 h-16 bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4">
            🎉
          </div>
          <h2 class="text-2xl font-bold text-gray-900">Criar Conta</h2>
        </div>

        <div class="bg-white rounded-2xl shadow-xl p-8 animate-fade-in">
          <div class="mb-8">
            <h2 class="text-3xl font-bold text-gray-900 mb-2">Criar sua conta</h2>
            <p class="text-gray-600">Preencha os dados abaixo para começar</p>
          </div>

          <form @submit.prevent="handleRegister" class="space-y-5">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Nome Completo</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span class="text-gray-400">👤</span>
                </div>
                <input v-model="form.name" type="text" required class="input-field pl-10" placeholder="Seu nome completo" :disabled="loading" />
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">E-mail</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span class="text-gray-400">📧</span>
                </div>
                <input v-model="form.email" type="email" required class="input-field pl-10" placeholder="seu@email.com" :disabled="loading" />
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Senha</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span class="text-gray-400">🔒</span>
                </div>
                <input v-model="form.password" :type="showPassword ? 'text' : 'password'" required minlength="6" class="input-field pl-10 pr-10" placeholder="Mínimo 6 caracteres" :disabled="loading" />
                <button type="button" @click="showPassword = !showPassword" class="absolute inset-y-0 right-0 pr-3 flex items-center" :disabled="loading">
                  <span class="text-gray-400 hover:text-gray-600">{{ showPassword ? '👁️' : '👁️‍🗨️' }}</span>
                </button>
              </div>
              <p class="text-xs text-gray-500 mt-1">Mínimo de 6 caracteres</p>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Perfil</label>
              <select v-model="form.role" required class="input-field" :disabled="loading">
                <option value="">Selecione seu perfil...</option>
                <option value="coordenador_ivv">🎖️ Coordenador IVV (Acesso Total)</option>
                <option value="tribe_leader">🏕️ Líder de Tribo</option>
                <option value="gc_leader">🏠 Líder de GC</option>
                <option value="member">👤 Membro</option>
              </select>
              <p class="text-xs text-gray-500 mt-1" v-if="form.role === 'coordenador_ivv'">
                ⚠️ Solicitações de Coordenador precisam ser aprovadas pela administração
              </p>
              <p class="text-xs text-gray-500 mt-1" v-else-if="form.role">
                ✅ Esta conta será ativada automaticamente após cadastro
              </p>
            </div>

            <div v-if="error" class="bg-red-50 border-l-4 border-red-500 p-4 rounded animate-shake">
              <div class="flex items-center">
                <span class="text-red-500 mr-2">⚠️</span>
                <p class="text-sm text-red-700">{{ error }}</p>
              </div>
            </div>

            <div v-if="success" class="bg-green-50 border-l-4 border-green-500 p-4 rounded animate-fade-in">
              <div class="flex items-center">
                <span class="text-green-500 mr-2">✅</span>
                <p class="text-sm text-green-700">{{ success }}</p>
              </div>
            </div>

            <button type="submit" :disabled="loading" class="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transform hover:scale-105">
              <span v-if="loading" class="inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              {{ loading ? 'Criando conta...' : 'Criar Conta' }}
            </button>
          </form>

          <div class="mt-6 text-center">
            <span class="text-gray-600 text-sm">Já tem uma conta?</span>
            <button @click="router.push('/login')" class="ml-2 text-purple-600 font-semibold hover:text-purple-700 transition-colors text-sm" :disabled="loading">
              Entrar →
            </button>
          </div>
        </div>

        <div class="mt-8 text-center text-sm text-gray-500">
          <p>Ao criar uma conta, você concorda com nossos termos de uso.</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const form = ref({ name: '', email: '', password: '', role: '' })
const loading = ref(false)
const error = ref(null)
const success = ref(null)
const showPassword = ref(false)

async function handleRegister() {
  loading.value = true
  error.value = null
  success.value = null

  const result = await authStore.register(form.value.email, form.value.password, form.value.name, form.value.role)

  if (result) {
    if (form.value.role === 'coordenador_ivv') {
      success.value = 'Conta criada! Aguarde aprovação da administração para acessar o sistema.'
      setTimeout(() => router.push('/login'), 3000)
    } else {
      success.value = 'Conta criada com sucesso! Redirecionando...'
      setTimeout(() => router.push('/dashboard'), 1500)
    }
  } else {
    error.value = authStore.error || 'Erro ao criar conta. Tente novamente.'
  }

  loading.value = false
}
</script>

<style scoped>
@keyframes fade-in {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-10px); }
  75% { transform: translateX(10px); }
}

@keyframes bounce-slow {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-20px); }
}

.animate-fade-in { animation: fade-in 0.5s ease-out; }
.animate-shake { animation: shake 0.5s ease-out; }
.animate-bounce-slow { animation: bounce-slow 3s ease-in-out infinite; }
.input-field:focus { transform: scale(1.01); }
</style>