const { db } = require('../config/firebase');
const GC = require('../models/GC');

class GCController {
  /**
   * Listar GCs (filtrado por permissão)
   */
  async list(req, res) {
    try {
      const userRole = req.user.role;
      const userId = req.user.uid;

      let query = db.collection('gcs');

      // Filtrar por permissão
      if (userRole === 'gc_leader') {
        query = query.where('leader_id', '==', userId);
      } else if (userRole === 'tribe_leader') {
        const userDoc = await db.collection('users').doc(userId).get();
        const tribeId = userDoc.data().tribe_id;
        query = query.where('tribe_id', '==', tribeId);
      }
      // ivv_admin vê todos

      const snapshot = await query.get();
      const gcs = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id, // ID limpo do Firestore
          ...data
        };
      });

      console.log('GCs retornados:', gcs.map(gc => ({ id: gc.id, name: gc.name })));
      res.json({ gcs });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Obter detalhes de um GC
   */
  async getById(req, res) {
    try {
      const { id } = req.params;

      const gcDoc = await db.collection('gcs').doc(id).get();

      if (!gcDoc.exists) {
        return res.status(404).json({ error: 'GC não encontrado' });
      }

      res.json({ gc: { id: gcDoc.id, ...gcDoc.data() } });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Criar novo GC
   */
  async create(req, res) {
    try {
      const { name, tribe_id, leader_id } = req.body;

      const gcData = new GC({ name, tribe_id, leader_id });
      const docRef = await db.collection('gcs').add(gcData.toJSON());

      res.status(201).json({
        message: 'GC criado com sucesso',
        gc: { id: docRef.id, ...gcData.toJSON() }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Atualizar GC
   */
  async update(req, res) {
    try {
      const { id } = req.params;
      const updateData = { ...req.body, updated_at: new Date().toISOString() };

      await db.collection('gcs').doc(id).update(updateData);

      res.json({ message: 'GC atualizado com sucesso' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Deletar GC
   */
  async delete(req, res) {
    try {
      const { id } = req.params;

      await db.collection('gcs').doc(id).delete();

      res.json({ message: 'GC deletado com sucesso' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Obter todos os GCs (sem filtro de permissão)
   */
  async getAllGCs(req, res) {
    try {
      const gcsSnapshot = await db.collection('gcs').get();
      const gcs = [];
      
      gcsSnapshot.forEach(doc => {
        const data = doc.data();
        gcs.push({
          id: doc.id, // ID limpo do documento
          ...data
        });
      });

      res.json({ gcs });
    } catch (error) {
      console.error('Erro ao buscar GCs:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new GCController();
