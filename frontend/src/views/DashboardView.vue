<template>
  <div>
    <!-- Header -->
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-900">📊 Dashboard</h1>
      <p class="text-sm text-gray-500 mt-1">Visão geral do seu {{ scopeName }}</p>
    </div>

    <!-- Cards de KPIs -->
    <div v-if="!loading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <!-- Membros Totais -->
      <div class="card bg-gradient-to-br from-blue-500 to-blue-600 text-white">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm opacity-90">Membros Totais</p>
            <p class="text-3xl font-bold mt-2">{{ kpis.membros.total }}</p>
            <p class="text-xs mt-1 opacity-75">{{ kpis.membros.ativos }} ativos</p>
          </div>
          <div class="text-5xl opacity-50">👥</div>
        </div>
      </div>

      <!-- GCs Ativos -->
      <div class="card bg-gradient-to-br from-green-500 to-green-600 text-white">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm opacity-90">GCs Ativos</p>
            <p class="text-3xl font-bold mt-2">{{ kpis.gcs.ativos }}</p>
            <p class="text-xs mt-1 opacity-75">de {{ kpis.gcs.total }} total</p>
          </div>
          <div class="text-5xl opacity-50">🏠</div>
        </div>
      </div>

      <!-- Visitantes -->
      <div class="card bg-gradient-to-br from-purple-500 to-purple-600 text-white">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm opacity-90">Visitantes</p>
            <p class="text-3xl font-bold mt-2">{{ kpis.visitantes.total }}</p>
            <p class="text-xs mt-1 opacity-75">{{ kpis.visitantes.taxaConversao }}% convertidos</p>
          </div>
          <div class="text-5xl opacity-50">👋</div>
        </div>
      </div>

      <!-- IVV do Mês -->
      <div class="card bg-gradient-to-br from-orange-500 to-orange-600 text-white">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm opacity-90">IVV do Mês</p>
            <p class="text-3xl font-bold mt-2">R$ {{ formatCurrency(kpis.ivv.totalMes) }}</p>
            <p class="text-xs mt-1 opacity-75">{{ kpis.ivv.pendentes }} pendentes</p>
          </div>
          <div class="text-5xl opacity-50">💰</div>
        </div>
      </div>
    </div>

    <!-- Cards Secundários -->
    <div v-if="!loading" class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <div class="card">
        <div class="flex items-center">
          <div class="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-2xl mr-4">✅</div>
          <div>
            <p class="text-sm text-gray-600">Novos Membros (30d)</p>
            <p class="text-2xl font-bold text-gray-900">{{ kpis.membros.novos30d }}</p>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="flex items-center">
          <div class="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center text-2xl mr-4">📈</div>
          <div>
            <p class="text-sm text-gray-600">Frequência Média (7d)</p>
            <p class="text-2xl font-bold text-gray-900">{{ kpis.frequencia.ultimaSemana }}</p>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="flex items-center">
          <div class="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center text-2xl mr-4">🎯</div>
          <div>
            <p class="text-sm text-gray-600">Visitantes Novos</p>
            <p class="text-2xl font-bold text-gray-900">{{ kpis.visitantes.novos }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-12">
      <p class="text-gray-500">Carregando estatísticas...</p>
    </div>

    <!-- Gráficos -->
    <div v-if="!loading" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="card">
        <h3 class="text-lg font-bold text-gray-900 mb-4">📈 Crescimento de Membros (6 meses)</h3>
        <canvas ref="growthChart"></canvas>
      </div>

      <div class="card">
        <h3 class="text-lg font-bold text-gray-900 mb-4">📊 Frequência por Tipo (30 dias)</h3>
        <canvas ref="frequencyChart"></canvas>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { Chart, registerables } from 'chart.js'
import axios from 'axios'

Chart.register(...registerables)

const authStore = useAuthStore()
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const loading = ref(true)
const kpis = ref({
  membros: { total: 0, ativos: 0, inativos: 0, novos30d: 0 },
  gcs: { total: 0, ativos: 0 },
  visitantes: { total: 0, novos: 0, convertidos: 0, taxaConversao: 0 },
  frequencia: { mediaGeral: 0, ultimaSemana: 0 },
  ivv: { totalMes: 0, pendentes: 0 }
})

const growthChart = ref(null)
const frequencyChart = ref(null)
let growthChartInstance = null
let frequencyChartInstance = null

const scopeName = computed(() => {
  const role = authStore.userRole
  if (role === 'lider_gc' || role === 'gc_leader') return 'GC'
  if (role === 'lider_tribo' || role === 'tribe_leader' || role === 'supervisor') return 'Tribo'
  return 'Sistema'
})

async function loadKPIs() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    
    // Buscar dados das APIs existentes em paralelo
    const [membersRes, gcsRes, visitorsRes, reportsRes] = await Promise.all([
      axios.get(`${API_URL}/members`, { headers }).catch(() => ({ data: { members: [] } })),
      axios.get(`${API_URL}/gcs`, { headers }).catch(() => ({ data: { gcs: [] } })),
      axios.get(`${API_URL}/visitors`, { headers }).catch(() => ({ data: { visitors: [] } })),
      axios.get(`${API_URL}/reports`, { headers }).catch(() => ({ data: { reports: [] } }))
    ])

    const members = membersRes.data.members || []
    const gcs = gcsRes.data.gcs || []
    const visitors = visitorsRes.data.visitors || []
    const reports = reportsRes.data.reports || []

    // Data de 30 dias atrás
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    // Data de 7 dias atrás
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    // Mês atual
    const currentMonth = new Date().toISOString().slice(0, 7)

    // Calcular KPIs
    kpis.value = {
      membros: {
        total: members.length,
        ativos: members.filter(m => m.ativo).length,
        inativos: members.filter(m => !m.ativo).length,
        novos30d: members.filter(m => {
          const createdAt = m.created_at || m.createdAt
          return createdAt && new Date(createdAt) >= thirtyDaysAgo
        }).length
      },
      gcs: {
        total: gcs.length,
        ativos: gcs.filter(g => g.active).length
      },
      visitantes: {
        total: visitors.length,
        novos: visitors.filter(v => {
          const visitDate = v.created_at || v.data_visita
          return visitDate && new Date(visitDate) >= thirtyDaysAgo
        }).length,
        convertidos: visitors.filter(v => v.convertido || v.membro_id).length,
        taxaConversao: visitors.length > 0 
          ? Math.round((visitors.filter(v => v.convertido || v.membro_id).length / visitors.length) * 100)
          : 0
      },
      frequencia: {
        mediaGeral: 75, // Placeholder - calcular depois com dados reais
        ultimaSemana: 80 // Placeholder
      },
      ivv: {
        totalMes: reports
          .filter(r => r.month === currentMonth && r.status === 'approved')
          .reduce((sum, r) => sum + (r.total || 0), 0),
        pendentes: reports.filter(r => r.status === 'sent' || r.status === 'pending').length
      }
    }
  } catch (error) {
    console.error('Erro ao carregar KPIs:', error)
    // Manter valores padrão em caso de erro
  }
}

async function loadGrowthChart() {
  try {
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    const res = await axios.get(`${API_URL}/members`, { headers }).catch(() => ({ data: { members: [] } }))
    const members = res.data.members || []
    
    // Calcular crescimento dos últimos 6 meses
    const months = []
    const counts = []
    
    for (let i = 5; i >= 0; i--) {
      const date = new Date()
      date.setMonth(date.getMonth() - i)
      const monthStr = date.toISOString().slice(0, 7)
      
      const count = members.filter(m => {
        const createdAt = m.created_at || m.createdAt
        return createdAt && createdAt.slice(0, 7) === monthStr
      }).length
      
      months.push(monthStr)
      counts.push(count)
    }
    
    await nextTick()
    
    if (!growthChart.value) return
    
    if (growthChartInstance) growthChartInstance.destroy()

    const ctx = growthChart.value.getContext('2d')
    growthChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: months.map(m => {
          const [year, month] = m.split('-')
          return `${month}/${year}`
        }),
        datasets: [{
          label: 'Novos Membros',
          data: counts,
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          tension: 0.4,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
      }
    })
  } catch (error) {
    console.error('Erro ao carregar gráfico de crescimento:', error)
  }
}

async function loadFrequencyChart() {
  try {
    // Por enquanto, usar dados simulados já que o endpoint não existe
    const headers = { 'Authorization': `Bearer ${authStore.token}` }
    
    // Tentar buscar eventos para calcular frequência
    const eventsRes = await axios.get(`${API_URL}/events`, { headers }).catch(() => ({ data: { events: [] } }))
    const events = eventsRes.data.events || []
    
    // Calcular últimos 30 dias
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const recentEvents = events.filter(e => e.data && new Date(e.data) >= thirtyDaysAgo)
    
    // Contar por tipo
    const gcCount = recentEvents.filter(e => e.tipo === 'gc').length
    const a13Count = recentEvents.filter(e => e.tipo === 'culto_a13').length
    const domingoCount = recentEvents.filter(e => e.tipo === 'domingo').length
    
    await nextTick()
    
    if (!frequencyChart.value) return
    
    if (frequencyChartInstance) frequencyChartInstance.destroy()

    const ctx = frequencyChart.value.getContext('2d')
    
    frequencyChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['GCs', 'Culto A13', 'Domingo'],
        datasets: [{
          label: 'Reuniões',
          data: [gcCount, a13Count, domingoCount],
          backgroundColor: [
            'rgba(59, 130, 246, 0.8)',
            'rgba(16, 185, 129, 0.8)',
            'rgba(251, 146, 60, 0.8)'
          ]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
      }
    })
  } catch (error) {
    console.error('Erro ao carregar gráfico de frequência:', error)
  }
}

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR').format(value)
}

onMounted(async () => {
  loading.value = true
  await loadKPIs()
  loading.value = false
  
  // Aguardar o DOM renderizar os gráficos
  await nextTick()
  await loadGrowthChart()
  await loadFrequencyChart()
})
</script>