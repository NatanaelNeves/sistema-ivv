const express = require('express');
const router = express.Router();
const { getFirestore } = require('firebase-admin/firestore');
const { authenticate } = require('../middlewares/auth.middleware');

const db = getFirestore();

// GET - Dashboard stats
router.get('/stats', authenticate, async (req, res) => {
  try {
    const gcsSnapshot = await db.collection('gcs').where('active', '==', true).get();
    const membersSnapshot = await db.collection('members').where('active', '==', true).get();
    const tribesSnapshot = await db.collection('tribes').where('active', '==', true).get();
    const reportsSnapshot = await db.collection('reports').where('status', '==', 'approved').get();
    
    let totalIVV = 0;
    reportsSnapshot.forEach(doc => {
      totalIVV += doc.data().total || 0;
    });
    
    res.json({
      totalGCs: gcsSnapshot.size,
      totalMembers: membersSnapshot.size,
      totalTribes: tribesSnapshot.size,
      totalIVV
    });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar estatísticas', message: error.message });
  }
});

module.exports = router;