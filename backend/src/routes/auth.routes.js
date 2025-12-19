const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getFirestore } = require('firebase-admin/firestore');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const authController = require('../controllers/auth.controller');

const db = getFirestore();
const JWT_SECRET = process.env.JWT_SECRET || 'sua-chave-secreta-super-segura';

/**
 * POST /api/auth/register
 * Registrar novo usuário
 */
router.post('/register', authController.register);

/**
 * POST /api/auth/login
 * Login de usuário
 */
router.post('/login', authController.login);

/**
 * GET /api/auth/me
 * Obter dados do usuário autenticado
 */
router.get('/me', authenticate, authController.getMe);

/**
 * POST /api/auth/logout
 * Logout
 */
router.post('/logout', authenticate, authController.logout);

/**
 * GET /api/auth/users
 * Listar todos os usuários (apenas admin)
 */
router.get('/users', authenticate, authorize(['ivv_admin', 'coordenador_ivv', 'tribe_leader', 'lider_tribo']), authController.listUsers);

/**
 * POST /api/auth/assign-leader
 * Associar líder a GC (apenas coordenador)
 */
router.post('/assign-leader', authenticate, authController.assignLeaderToGC);

/**
 * GET /api/auth/users
 * Listar usuários (para selecionar líderes)
 */
router.get('/users', authenticate, async (req, res) => {
  try {
    // Verificar se é admin ou coordenador
    const userDoc = await db.collection('users').doc(req.user.uid).get();
    const userRole = userDoc.data()?.role || 'member';
    
    if (!['ivv_admin', 'coordenador_ivv', 'lider_tribo', 'tribe_leader'].includes(userRole)) {
      return res.status(403).json({ error: 'Sem permissão para listar usuários' });
    }
    
    const snapshot = await db.collection('users').get();
    const users = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      users.push({
        id: doc.id,
        name: data.name || data.nome || 'Sem nome',
        nome: data.name || data.nome || 'Sem nome',
        email: data.email,
        role: data.role
      });
    });
    
    // Ordenar por nome
    users.sort((a, b) => a.name.localeCompare(b.name));
    
    console.log('✅ Retornando', users.length, 'usuários');
    
    res.json({ users, total: users.length });
  } catch (error) {
    console.error('❌ Erro ao listar usuários:', error);
    res.status(500).json({ error: 'Erro ao listar usuários', message: error.message });
  }
});

// GET - Buscar perfil do usuário logado
router.get('/profile', authenticate, async (req, res) => {
  try {
    const userDoc = await db.collection('users').doc(req.user.uid).get();
    
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }
    
    const userData = userDoc.data();
    
    res.json({
      id: userDoc.id,
      name: userData.name || userData.nome,
      email: userData.email,
      phone: userData.phone || userData.telefone || '',
      photoURL: userData.photoURL || '',
      role: userData.role
    });
  } catch (error) {
    console.error('❌ Erro ao buscar perfil:', error);
    res.status(500).json({ error: 'Erro ao buscar perfil', message: error.message });
  }
});

// PUT - Atualizar perfil do usuário logado
router.put('/profile', authenticate, async (req, res) => {
  try {
    const { name, phone, photoURL } = req.body;
    
    const updates = {};
    
    if (name !== undefined) {
      updates.name = name;
      updates.nome = name; // Compatibilidade
    }
    
    if (phone !== undefined) {
      updates.phone = phone;
      updates.telefone = phone; // Compatibilidade
    }
    
    if (photoURL !== undefined) {
      updates.photoURL = photoURL;
    }
    
    updates.updated_at = new Date().toISOString();
    
    await db.collection('users').doc(req.user.uid).update(updates);
    
    console.log('✅ Perfil atualizado:', req.user.uid);
    
    res.json({
      success: true,
      message: 'Perfil atualizado com sucesso'
    });
  } catch (error) {
    console.error('❌ Erro ao atualizar perfil:', error);
    res.status(500).json({ error: 'Erro ao atualizar perfil', message: error.message });
  }
});

module.exports = router;
