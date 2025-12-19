import { defineStore } from 'pinia'
import { ref } from 'vue'
import { reportService } from '@/services/reportService'

export const useReportStore = defineStore('report', () => {
  const reports = ref([])
  const currentReport = ref(null)
  const loading = ref(false)
  const error = ref(null)

  async function fetchReports(filters = {}) {
    loading.value = true
    error.value = null
    try {
      reports.value = await reportService.getReports(filters)
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  async function fetchReport(id) {
    loading.value = true
    error.value = null
    try {
      currentReport.value = await reportService.getReport(id)
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  async function createReport(data) {
    loading.value = true
    error.value = null
    try {
      const newReport = await reportService.createReport(data)
      reports.value.push(newReport)
      return newReport
    } catch (err) {
      error.value = err.message
      return null
    } finally {
      loading.value = false
    }
  }

  async function updateReport(id, data) {
    loading.value = true
    error.value = null
    try {
      const updated = await reportService.updateReport(id, data)
      const index = reports.value.findIndex(r => r.id === id)
      if (index !== -1) {
        reports.value[index] = updated
      }
      return updated
    } catch (err) {
      error.value = err.message
      return null
    } finally {
      loading.value = false
    }
  }

  return {
    reports,
    currentReport,
    loading,
    error,
    fetchReports,
    fetchReport,
    createReport,
    updateReport
  }
})
