import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AppLayout from '@/components/AppLayout.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: '/dashboard'
    },
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/LoginView.vue'),
      meta: { requiresAuth: false }
    },
    {
      path: '/cadastro',
      name: 'Cadastro',
      component: () => import('@/views/RegisterView.vue'),
      meta: { requiresAuth: false }
    },
    // Rotas com Layout
    {
      path: '/',
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: 'dashboard',
          name: 'Dashboard',
          component: () => import('@/views/DashboardView.vue')
        },
        {
          path: 'gcs',
          name: 'GCs',
          component: () => import('@/views/GCsView.vue')
        },
        {
          path: 'gcs/:id',
          name: 'GCDetail',
          component: () => import('@/views/GCDetailView.vue'),
          meta: { roles: ['gc_leader', 'lider_gc', 'tribe_leader', 'lider_tribo', 'ivv_admin', 'coordenador_ivv'] }
        },
        {
          path: 'tribes',
          name: 'Tribes',
          component: () => import('@/views/TribesView.vue'),
          meta: { roles: ['tribe_leader', 'lider_tribo', 'ivv_admin', 'coordenador_ivv'] }
        },
        {
          path: 'tribes/:id',
          name: 'TribeDetail',
          component: () => import('@/views/TribeDetailView.vue'),
          meta: { roles: ['tribe_leader', 'lider_tribo', 'ivv_admin', 'coordenador_ivv'] }
        },
        {
          path: 'members',
          name: 'Members',
          component: () => import('@/views/MembersView.vue')
        },
        {
          path: 'frequency',
          name: 'Frequency',
          component: () => import('@/views/FrequencyView.vue')
        },
        {
          path: 'visitors',
          name: 'Visitors',
          component: () => import('@/views/VisitorsView.vue')
        },
        {
          path: 'ivv',
          name: 'IVV',
          component: () => import('@/views/IVVView.vue')
        },
        {
          path: 'volunteer',
          name: 'Volunteer',
          component: () => import('@/views/VolunteerView.vue')
        },
        {
          path: 'announcements',
          name: 'Announcements',
          component: () => import('@/views/AnnouncementsView.vue')
        },
        {
          path: 'admin',
          name: 'Manage',
          component: () => import('@/views/ManageView.vue'),
          meta: { roles: ['coordenador_ivv', 'ivv_admin', 'lider_tribo', 'tribe_leader'] }
        },
        {
          path: 'admin/aprovacoes',
          name: 'AdminApproval',
          component: () => import('@/views/AdminPanelView.vue'),
          meta: { roles: ['coordenador_ivv', 'ivv_admin'] }
        },
        {
          path: 'configuracoes',
          name: 'Settings',
          component: () => import('@/views/SettingsView.vue')
        }
      ]
    }
  ]
})

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  const requiresAuth = to.meta.requiresAuth !== false
  const requiredRoles = to.meta.roles

  if (requiresAuth && !authStore.isAuthenticated) {
    next('/login')
  } else if (requiredRoles && !requiredRoles.includes(authStore.user?.role)) {
    next('/dashboard')
  } else {
    next()
  }
})

export default router