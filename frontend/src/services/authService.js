import api from './api'
import { auth } from '@/config/firebase'
import { signInWithEmailAndPassword, signOut } from 'firebase/auth'

export const authService = {
  async login(email, password) {
    // Login com Firebase Auth
    const userCredential = await signInWithEmailAndPassword(auth, email, password)
    const idToken = await userCredential.user.getIdToken()

    // Buscar dados do usuário no backend
    const response = await api.post('/auth/login', { email, idToken })
    
    return {
      ...response.data,
      token: idToken
    }
  },

  async register(userData) {
    const response = await api.post('/auth/register', userData)
    return response.data
  },

  async getUser() {
    const response = await api.get('/auth/me')
    return response.data.user
  },

  async logout() {
    await signOut(auth)
  }
}
