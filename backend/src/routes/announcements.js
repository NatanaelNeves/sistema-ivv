const express = require('express');
const router = express.Router();
const { getFirestore } = require('firebase-admin/firestore');
const { authenticate } = require('../middlewares/auth.middleware');

const db = getFirestore();

// GET - Listar avisos
router.get('/', authenticate, async (req, res) => {
  try {
    const snapshot = await db.collection('announcements').get(); // SEM orderBy
    const announcements = [];
    snapshot.forEach(doc => announcements.push({ id: doc.id, ...doc.data() }));
    
    // Ordenar no código
    announcements.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    
    res.json({ announcements });
  } catch (error) {
    console.error('❌ Erro ao buscar avisos:', error);
    res.status(500).json({ error: 'Erro ao buscar avisos', message: error.message });
  }
});

// POST - Criar aviso
router.post('/', authenticate, async (req, res) => {
  try {
    const { title, content, priority } = req.body;
    const announcement = {
      title,
      content,
      priority: priority || 'normal',
      created_by: req.user.uid,
      created_at: new Date().toISOString()
    };
    const docRef = await db.collection('announcements').add(announcement);
    res.status(201).json({ message: 'Aviso criado', announcementId: docRef.id });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar aviso', message: error.message });
  }
});

// DELETE - Deletar aviso
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await db.collection('announcements').doc(req.params.id).delete();
    res.json({ message: 'Aviso deletado' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao deletar aviso', message: error.message });
  }
});

module.exports = router;