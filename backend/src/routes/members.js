const express = require('express');
const router = express.Router();
const { getFirestore } = require('firebase-admin/firestore');
const { authenticate } = require('../middlewares/auth.middleware');

const db = getFirestore();

// GET - Estatísticas de membros
router.get('/stats', authenticate, async (req, res) => {
  try {
    const totalSnapshot = await db.collection('members').get();
    const activeSnapshot = await db.collection('members').where('active', '==', true).get();
    
    res.json({
      total: totalSnapshot.size,
      active: activeSnapshot.size,
      inactive: totalSnapshot.size - activeSnapshot.size
    });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar estatísticas', message: error.message });
  }
});

// GET - Listar membros
router.get('/', authenticate, async (req, res) => {
  try {
    const { gc_id, tribe_id, active } = req.query;
    let query = db.collection('members');

    if (gc_id) query = query.where('gc_id', '==', gc_id);
    if (tribe_id) query = query.where('tribe_id', '==', tribe_id);
    if (active !== undefined) query = query.where('active', '==', active === 'true');

    const snapshot = await query.get();
    const members = [];
    snapshot.forEach(doc => members.push({ id: doc.id, ...doc.data() }));

    res.json({ members, total: members.length });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar membros', message: error.message });
  }
});

// POST - Adicionar membro
router.post('/', authenticate, async (req, res) => {
  try {
    const { name, email, phone, gc_id, tribe_id, role } = req.body;
    const member = {
      name,
      email: email || null,
      phone: phone || null,
      gc_id: gc_id || null,
      tribe_id: tribe_id || null,
      role: role || 'member',
      active: true,
      created_at: new Date().toISOString()
    };

    const docRef = await db.collection('members').add(member);
    res.status(201).json({ message: 'Membro adicionado', memberId: docRef.id, member: { id: docRef.id, ...member } });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao adicionar membro', message: error.message });
  }
});

// GET - Buscar membro por ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const doc = await db.collection('members').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: 'Membro não encontrado' });
    res.json({ member: { id: doc.id, ...doc.data() } });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar membro', message: error.message });
  }
});

// PUT - Atualizar membro
router.put('/:id', authenticate, async (req, res) => {
  try {
    const updates = req.body;
    updates.updated_at = new Date().toISOString();
    await db.collection('members').doc(req.params.id).update(updates);
    res.json({ message: 'Membro atualizado' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar membro', message: error.message });
  }
});

// DELETE - Deletar membro
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await db.collection('members').doc(req.params.id).delete();
    res.json({ message: 'Membro deletado' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao deletar membro', message: error.message });
  }
});

module.exports = router;
