const { db } = require('../config/firebase');
const Tribe = require('../models/Tribe');

class TribeController {
  /**
   * Listar tribos
   */
  async list(req, res) {
    try {
      const userRole = req.user.role;
      const userId = req.user.uid;

      let query = db.collection('tribes');

      // Filtrar por permissão
      if (userRole === 'tribe_leader') {
        const userDoc = await db.collection('users').doc(userId).get();
        const tribeId = userDoc.data().tribe_id;
        query = query.where('id', '==', tribeId);
      }

      const snapshot = await query.get();
      const tribes = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      res.json({ tribes });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Obter detalhes de uma tribo
   */
  async getById(req, res) {
    try {
      const { id } = req.params;
      const tribeDoc = await db.collection('tribes').doc(id).get();
      
      if (!tribeDoc.exists) {
        return res.status(404).json({ error: 'Tribo não encontrada' });
      }

      // Buscar GCs da tribo
      const gcsSnapshot = await db.collection('gcs').where('tribe_id', '==', id).get();
      const gcs = gcsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      const tribeData = {
        id: tribeDoc.id,
        ...tribeDoc.data(),
        gc_list: gcs,
        gc_count: gcs.length
      };

      res.json({ tribe: tribeData });
    } catch (error) {
      console.error('Erro ao buscar tribo:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Listar GCs de uma tribo
   */
  async getGCs(req, res) {
    try {
      const { id } = req.params;

      const gcsSnapshot = await db.collection('gcs')
        .where('tribe_id', '==', id)
        .get();

      const gcs = gcsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      res.json({ gcs });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Criar nova tribo
   */
  async create(req, res) {
    try {
      const { name, leader_id } = req.body;

      const tribeData = new Tribe({ name, leader_id, gc_list: [] });
      const docRef = await db.collection('tribes').add(tribeData.toJSON());
      // Atualiza o campo id no documento
      await docRef.update({ id: docRef.id });
      const tribeDoc = await docRef.get();

      res.status(201).json({
        message: 'Tribo criada com sucesso',
        tribe: { id: docRef.id, ...tribeDoc.data() }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Excluir tribo
   */
  async delete(req, res) {
    try {
      const { id } = req.params;
      const tribeDoc = await db.collection('tribes').doc(id).get();
      if (!tribeDoc.exists) {
        return res.status(404).json({ error: 'Tribo não encontrada' });
      }
      await db.collection('tribes').doc(id).delete();
      res.json({ message: 'Tribo excluída com sucesso' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Listar todas as tribos
   */
  async getAll(req, res) {
    try {
      const tribesSnapshot = await db.collection('tribes').get();
      
      // Buscar todos os GCs de uma vez
      const allGCsSnapshot = await db.collection('gcs').get();
      const allGCs = allGCsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      console.log('Total de GCs no Firestore:', allGCs.length);
      console.log('GCs encontrados:', allGCs.map(gc => ({ id: gc.id, name: gc.name, tribe_id: gc.tribe_id })));

      const tribes = [];

      for (const doc of tribesSnapshot.docs) {
        const tribeId = doc.id;
        console.log(`\nProcessando tribo ${tribeId} (${doc.data().name})`);
        
        // Filtrar GCs desta tribo
        const gcs = allGCs.filter(gc => gc.tribe_id === tribeId);
        console.log(`GCs filtrados para tribo ${tribeId}:`, gcs.length);

        tribes.push({
          id: tribeId,
          ...doc.data(),
          gc_list: gcs,
          gc_count: gcs.length
        });
      }

      console.log('\nTribos retornadas:', tribes.map(t => ({ id: t.id, name: t.name, gc_count: t.gc_count })));
      res.json({ tribes });
    } catch (error) {
      console.error('Erro ao listar tribos:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Obter GCs de uma tribo
   */
  async getGCsByTribe(req, res) {
    try {
      const { id } = req.params;
      
      const gcsSnapshot = await db.collection('gcs').where('tribe_id', '==', id).get();
      const gcs = gcsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      res.json({ gcs });
    } catch (error) {
      console.error('Erro ao buscar GCs da tribo:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new TribeController();
