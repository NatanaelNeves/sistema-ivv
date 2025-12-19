const express = require('express');
const router = express.Router();
const { getFirestore } = require('firebase-admin/firestore');
const { authenticate } = require('../middlewares/auth.middleware');

const db = getFirestore();

// GET - Listar frequências
router.get('/', authenticate, async (req, res) => {
  try {
    const { event_id, member_id, type, date } = req.query;
    let query = db.collection('attendance');

    if (event_id) query = query.where('event_id', '==', event_id);
    if (member_id) query = query.where('member_id', '==', member_id);
    if (type) query = query.where('type', '==', type);
    if (date) query = query.where('date', '==', date);

    const snapshot = await query.get(); // SEM orderBy para evitar erro de índice
    const attendances = [];
    snapshot.forEach(doc => attendances.push({ id: doc.id, ...doc.data() }));

    res.json({ attendances, total: attendances.length });
  } catch (error) {
    console.error('❌ Erro ao buscar frequências:', error);
    res.status(500).json({ error: 'Erro ao buscar frequências', message: error.message });
  }
});

// POST - Registrar frequência
router.post('/', authenticate, async (req, res) => {
  try {
    const { event_id, member_id, type, present, date } = req.body;
    const attendance = {
      event_id: event_id || null,
      member_id,
      type: type || 'gc',
      present: present !== false,
      date: date || new Date().toISOString(),
      created_at: new Date().toISOString()
    };

    const docRef = await db.collection('attendance').add(attendance);
    res.status(201).json({ message: 'Frequência registrada', attendanceId: docRef.id });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao registrar frequência', message: error.message });
  }
});

module.exports = router;
