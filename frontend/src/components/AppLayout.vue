<template>
  <div class="min-h-screen bg-gray-50 flex">
    <!-- Sidebar -->
    <aside 
      :class="[
        'fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      ]"
    >
      <!-- Logo/Header -->
      <div class="h-16 flex items-center justify-between px-4 border-b border-gray-200">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
            <span class="text-white font-bold text-xl">A13</span>
          </div>
          <div>
            <h1 class="text-lg font-bold text-gray-900">Sistema A13</h1>
            <p class="text-xs text-gray-500">Gestão Completa</p>
          </div>
        </div>
        <button 
          @click="sidebarOpen = false" 
          class="lg:hidden text-gray-500 hover:text-gray-700"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </button>
      </div>

      <!-- User Info -->
      <div class="p-4 border-b border-gray-200">
        <div class="flex items-center gap-3">
          <div class="relative w-10 h-10">
            <!-- Se tiver foto, exibe -->
            <img 
              v-if="authStore.user?.photoURL" 
              :src="authStore.user.photoURL" 
              :alt="authStore.user?.name"
              class="w-10 h-10 rounded-full object-cover border-2 border-primary-200"
            />
            <!-- Se não tiver foto, exibe iniciais -->
            <div 
              v-else
              class="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center"
            >
              <span class="text-primary-600 font-semibold">{{ getUserInitials() }}</span>
            </div>
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium text-gray-900 truncate">{{ authStore.user?.name }}</p>
            <p class="text-xs text-gray-500">{{ getRoleLabel() }}</p>
          </div>
        </div>
      </div>

      <!-- Navigation -->
      <nav class="flex-1 overflow-y-auto p-4 space-y-1">
        <router-link
          v-for="item in filteredMenuItems"
          :key="item.path"
          :to="item.path"
          :class="[
            'flex items-center gap-3 px-3 py-2 rounded-lg transition-colors',
            isActivePath(item.path) 
              ? 'bg-primary-50 text-primary-700 font-medium' 
              : 'text-gray-700 hover:bg-gray-100'
          ]"
        >
          <span class="text-xl">{{ item.icon }}</span>
          <span class="text-sm">{{ item.label }}</span>
          <span v-if="item.badge" class="ml-auto px-2 py-0.5 text-xs bg-red-100 text-red-600 rounded-full">
            {{ item.badge }}
          </span>
        </router-link>
      </nav>

      <!-- Footer -->
      <div class="p-4 border-t border-gray-200">
        <button 
          @click="handleLogout"
          class="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <span class="text-xl">🚪</span>
          <span>Sair</span>
        </button>
      </div>
    </aside>

    <!-- Overlay (mobile) -->
    <div 
      v-if="sidebarOpen" 
      @click="sidebarOpen = false"
      class="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
    ></div>

    <!-- Main Content -->
    <div class="flex-1 lg:ml-64">
      <!-- Top Bar -->
      <header class="h-16 bg-white shadow-sm flex items-center justify-between px-4 sticky top-0 z-30">
        <button 
          @click="sidebarOpen = true"
          class="lg:hidden text-gray-500 hover:text-gray-700"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
          </svg>
        </button>
        
        <div class="flex-1">
          <h2 class="text-xl font-bold text-gray-900">{{ currentPageTitle }}</h2>
          <p class="text-sm text-gray-500">{{ currentDate }}</p>
        </div>

        <div class="flex items-center gap-3">
          <!-- Notifications -->
          <button 
            @click="goToAnnouncements"
            class="relative p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path>
            </svg>
            <span class="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>

          <!-- Settings -->
          <router-link 
            to="/configuracoes"
            class="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
            </svg>
          </router-link>
        </div>
      </header>

      <!-- Page Content -->
      <main class="p-4 md:p-6">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const sidebarOpen = ref(false)

const menuItems = [
  { path: '/dashboard', icon: '📊', label: 'Dashboard', roles: ['all'] },
  { path: '/gcs', icon: '🏠', label: 'GCs', roles: ['all'] },
  { path: '/tribes', icon: '🏕️', label: 'Tribos', roles: ['tribe_leader', 'lider_tribo', 'ivv_admin', 'coordenador_ivv'] },
  { path: '/members', icon: '👥', label: 'Membros', roles: ['all'] },
  { path: '/frequency', icon: '📅', label: 'Frequência', roles: ['all'] },
  { path: '/visitors', icon: '🧾', label: 'Visitantes', roles: ['all'] },
  { path: '/ivv', icon: '💰', label: 'IVV', roles: ['all'] },
  { path: '/volunteer', icon: '🙌', label: 'Voluntariado', roles: ['all'] },
  { path: '/announcements', icon: '📢', label: 'Avisos', roles: ['all'] },
  { path: '/admin', icon: '⚙️', label: 'Gerenciar', roles: ['tribe_leader', 'lider_tribo', 'ivv_admin', 'coordenador_ivv'] },
]

const filteredMenuItems = computed(() => {
  const userRole = authStore.userRole
  return menuItems.filter(item => {
    if (item.roles.includes('all')) return true
    return item.roles.includes(userRole)
  })
})

const currentPageTitle = computed(() => {
  const item = menuItems.find(i => route.path.startsWith(i.path))
  return item?.label || 'Sistema A13'
})

const currentDate = computed(() => {
  const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 
                  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
  const now = new Date()
  return `${months[now.getMonth()]} ${now.getFullYear()}`
})

function isActivePath(path) {
  return route.path === path || route.path.startsWith(path + '/')
}

function getUserInitials() {
  const name = authStore.user?.name || 'User'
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

async function handleLogout() {
  await authStore.logout()
  router.push('/login')
}

function goToAnnouncements() {
  router.push('/announcements')
}
</script>
