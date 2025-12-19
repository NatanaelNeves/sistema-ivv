const express = require('express');
const router = express.Router();
const { getFirestore } = require('firebase-admin/firestore');
const pdfService = require('../services/pdfService');
const { authenticate } = require('../middlewares/auth.middleware');

const db = getFirestore();

// POST - Criar relatório
router.post('/', authenticate, async (req, res) => {
  try {
    const { gc_id, tribe_id, month, total, observations, files, status } = req.body;
    const report = {
      gc_id,
      tribe_id,
      month,
      total: parseFloat(total) || 0,
      observations: observations || '',
      files: files || [],
      status: status || 'sent',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    const docRef = await db.collection('reports').add(report);
    res.status(201).json({ message: 'Relatório criado', reportId: docRef.id, report: { id: docRef.id, ...report } });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar relatório', message: error.message });
  }
});

// GET - Listar relatórios
router.get('/', authenticate, async (req, res) => {
  try {
    const { gc_id, tribe_id, month, status } = req.query;
    let query = db.collection('reports');
    if (gc_id) query = query.where('gc_id', '==', gc_id);
    if (tribe_id) query = query.where('tribe_id', '==', tribe_id);
    if (month) query = query.where('month', '==', month);
    if (status) query = query.where('status', '==', status);
    const snapshot = await query.orderBy('created_at', 'desc').get();
    const reports = [];
    snapshot.forEach(doc => reports.push({ id: doc.id, ...doc.data() }));
    res.json({ reports, total: reports.length });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar relatórios', message: error.message });
  }
});

// GET - PDF consolidado (ANTES de /:id)
router.get('/consolidated/pdf', authenticate, async (req, res) => {
  try {
    const { month } = req.query;
    if (!month) return res.status(400).json({ error: 'month é obrigatório' });
    const pdfBuffer = await pdfService.generateConsolidatedPDF(month);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=consolidado-${month}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    res.status(500).json({ error: 'Erro PDF consolidado', message: error.message });
  }
});

// GET - Buscar por ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const doc = await db.collection('reports').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: 'Não encontrado' });
    res.json({ report: { id: doc.id, ...doc.data() } });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar', message: error.message });
  }
});

// GET - PDF individual
router.get('/:id/pdf', authenticate, async (req, res) => {
  try {
    const pdfBuffer = await pdfService.generateReportPDF(req.params.id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=relatorio-${req.params.id}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    res.status(500).json({ error: 'Erro PDF', message: error.message });
  }
});

// PUT - Atualizar
router.put('/:id', authenticate, async (req, res) => {
  try {
    const updates = req.body;
    updates.updated_at = new Date().toISOString();
    await db.collection('reports').doc(req.params.id).update(updates);
    res.json({ message: 'Atualizado' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar', message: error.message });
  }
});

// DELETE - Deletar
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await db.collection('reports').doc(req.params.id).delete();
    res.json({ message: 'Deletado' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao deletar', message: error.message });
  }
});

module.exports = router;