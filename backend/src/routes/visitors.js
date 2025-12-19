const express = require('express');
const router = express.Router();
const { getFirestore } = require('firebase-admin/firestore');
const { authenticate } = require('../middlewares/auth.middleware');

const db = getFirestore();

// GET - Estatísticas de visitantes
router.get('/stats', authenticate, async (req, res) => {
  try {
    const totalSnapshot = await db.collection('visitors').get();
    const convertedSnapshot = await db.collection('visitors').where('converted', '==', true).get();
    
    res.json({
      total: totalSnapshot.size,
      converted: convertedSnapshot.size,
      pending: totalSnapshot.size - convertedSnapshot.size
    });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar estatísticas', message: error.message });
  }
});

// GET - Listar visitantes
router.get('/', authenticate, async (req, res) => {
  try {
    const { converted, date } = req.query;
    let query = db.collection('visitors');
    
    if (converted !== undefined) query = query.where('converted', '==', converted === 'true');
    if (date) query = query.where('visit_date', '==', date);
    
    const snapshot = await query.get(); // SEM orderBy
    const visitors = [];
    snapshot.forEach(doc => visitors.push({ id: doc.id, ...doc.data() }));
    
    // Ordenar no código
    visitors.sort((a, b) => new Date(b.visit_date || 0) - new Date(a.visit_date || 0));
    
    res.json({ visitors, total: visitors.length });
  } catch (error) {
    console.error('❌ Erro ao buscar visitantes:', error);
    res.status(500).json({ error: 'Erro ao buscar visitantes', message: error.message });
  }
});

// POST - Criar visitante
router.post('/', authenticate, async (req, res) => {
  try {
    const { name, phone, email, visit_date, notes, converted } = req.body;
    const visitor = {
      name,
      phone: phone || null,
      email: email || null,
      visit_date: visit_date || new Date().toISOString(),
      notes: notes || '',
      converted: converted || false,
      created_at: new Date().toISOString()
    };
    
    const docRef = await db.collection('visitors').add(visitor);
    res.status(201).json({ message: 'Visitante registrado', visitorId: docRef.id, visitor: { id: docRef.id, ...visitor } });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao registrar visitante', message: error.message });
  }
});

// GET - Buscar visitante por ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const doc = await db.collection('visitors').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: 'Visitante não encontrado' });
    res.json({ visitor: { id: doc.id, ...doc.data() } });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar visitante', message: error.message });
  }
});

// PUT - Atualizar visitante
router.put('/:id', authenticate, async (req, res) => {
  try {
    const updates = req.body;
    updates.updated_at = new Date().toISOString();
    await db.collection('visitors').doc(req.params.id).update(updates);
    res.json({ message: 'Visitante atualizado' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar visitante', message: error.message });
  }
});

// DELETE - Deletar visitante
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await db.collection('visitors').doc(req.params.id).delete();
    res.json({ message: 'Visitante deletado' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao deletar visitante', message: error.message });
  }
});

module.exports = router;