const { getFirestore } = require('firebase-admin/firestore');
const db = getFirestore();

// Criar relatório
exports.createReport = async (req, res) => {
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
      user_id: req.user.uid,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const docRef = await db.collection('reports').add(report);

    res.status(201).json({
      message: 'Relatório criado com sucesso',
      reportId: docRef.id,
      report: { id: docRef.id, ...report }
    });
  } catch (error) {
    console.error('Erro ao criar relatório:', error);
    res.status(500).json({ error: 'Erro ao criar relatório', message: error.message });
  }
};

// Listar relatórios
exports.getReports = async (req, res) => {
  try {
    const { gc_id, tribe_id, month, status } = req.query;
    
    let query = db.collection('reports');

    // Filtros
    if (gc_id) query = query.where('gc_id', '==', gc_id);
    if (tribe_id) query = query.where('tribe_id', '==', tribe_id);
    if (month) query = query.where('month', '==', month);
    if (status) query = query.where('status', '==', status);

    // Permissões por role
    if (req.user.role === 'gc_leader' || req.user.role === 'lider_gc') {
      query = query.where('user_id', '==', req.user.uid);
    }

    const snapshot = await query.orderBy('created_at', 'desc').get();

    const reports = [];
    snapshot.forEach(doc => {
      reports.push({ id: doc.id, ...doc.data() });
    });

    res.json({ reports, total: reports.length });
  } catch (error) {
    console.error('Erro ao buscar relatórios:', error);
    res.status(500).json({ error: 'Erro ao buscar relatórios', message: error.message });
  }
};

// Buscar relatório por ID
exports.getReportById = async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await db.collection('reports').doc(id).get();

    if (!doc.exists) {
      return res.status(404).json({ error: 'Relatório não encontrado' });
    }

    res.json({ report: { id: doc.id, ...doc.data() } });
  } catch (error) {
    console.error('Erro ao buscar relatório:', error);
    res.status(500).json({ error: 'Erro ao buscar relatório', message: error.message });
  }
};

// Atualizar relatório
exports.updateReport = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    updates.updated_at = new Date().toISOString();

    await db.collection('reports').doc(id).update(updates);

    res.json({ message: 'Relatório atualizado com sucesso' });
  } catch (error) {
    console.error('Erro ao atualizar relatório:', error);
    res.status(500).json({ error: 'Erro ao atualizar relatório', message: error.message });
  }
};

// Deletar relatório
exports.deleteReport = async (req, res) => {
  try {
    const { id } = req.params;
    await db.collection('reports').doc(id).delete();

    res.json({ message: 'Relatório deletado com sucesso' });
  } catch (error) {
    console.error('Erro ao deletar relatório:', error);
    res.status(500).json({ error: 'Erro ao deletar relatório', message: error.message });
  }
};
