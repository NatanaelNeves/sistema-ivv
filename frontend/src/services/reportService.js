import api from './api'

export const reportService = {
  async getReports(filters = {}) {
    const response = await api.get('/reports', { params: filters })
    return response.data.reports
  },

  async getReport(id) {
    const response = await api.get(`/reports/${id}`)
    return response.data.report
  },

  async createReport(data) {
    const response = await api.post('/reports', data)
    return response.data
  },

  async updateReport(id, data) {
    const response = await api.put(`/reports/${id}`, data)
    return response.data
  },

  async generateTribePDF(tribeId, month) {
    const response = await api.get(`/reports/tribe/${tribeId}/pdf`, {
      params: { month },
      responseType: 'blob'
    })
    return response.data
  },

  async generateIVVPDF(month) {
    const response = await api.get('/reports/ivv/pdf', {
      params: { month },
      responseType: 'blob'
    })
    return response.data
  },

  async downloadIVVZip(month) {
    const response = await api.get('/reports/ivv/zip', {
      params: { month },
      responseType: 'blob'
    })
    return response.data
  }
}
