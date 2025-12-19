import { defineStore } from 'pinia'
import { ref } from 'vue'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

export const useGCStore = defineStore('gc', () => {
  const gcs = ref([])
  const currentGC = ref(null)
  const loading = ref(false)
  const error = ref(null)

  async function fetchGCs(token) {
    loading.value = true
    error.value = null
    try {
      const response = await axios.get(`${API_URL}/gcs`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      gcs.value = response.data.gcs || []
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  async function fetchGC(id, token) {
    loading.value = true
    error.value = null
    try {
      const response = await axios.get(`${API_URL}/gcs/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      currentGC.value = response.data.gc
      return response.data.gc
    } catch (err) {
      error.value = err.message
      return null
    } finally {
      loading.value = false
    }
  }

  async function createGC(data, token) {
    loading.value = true
    error.value = null
    try {
      const response = await axios.post(`${API_URL}/gcs`, data, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      gcs.value.push(response.data.gc)
      return response.data.gc
    } catch (err) {
      error.value = err.message
      return null
    } finally {
      loading.value = false
    }
  }

  return {
    gcs,
    currentGC,
    loading,
    error,
    fetchGCs,
    fetchGC,
    createGC
  }
})
