const { auth, db } = require('../config/firebase');
const User = require('../models/User');

class AuthController {
  /**
   * Registrar novo usuário
   */
  async register(req, res) {
    try {
      const { email, password, name, role, gc_id, tribe_id } = req.body;

      // Criar usuário no Firebase Auth
      const userRecord = await auth.createUser({
        email,
        password,
        displayName: name
      });

      // Criar documento no Firestore
      const userData = new User({
        id: userRecord.uid,
        name,
        email,
        role: role || 'gc_leader',
        gc_id,
        tribe_id
      });

            await db.collection('users').doc(userRecord.uid).set({
        nome,
        email,
        role: funcao_solicitada,
        gcId: gc || null,
        gc_id: gc || null,
        tribeId: tribo || null, 
        tribe_id: tribo || null,
        status: 'pendente',
        criadoEm: admin.firestore.FieldValue.serverTimestamp()
      });

      // Gerar custom token
      const token = await auth.createCustomToken(userRecord.uid);

      res.status(201).json({
        message: 'Usuário registrado com sucesso',
        user: userData.toJSON(),
        token
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Login de usuário
   */
  async login(req, res) {
    try {
      const { email, idToken } = req.body;

      // Se veio com idToken (do Firebase Auth no frontend)
      if (idToken) {
        const decodedToken = await auth.verifyIdToken(idToken);
        const userId = decodedToken.uid;

        const userDoc = await db.collection('users').doc(userId).get();

        if (!userDoc.exists) {
          return res.status(404).json({ error: 'Usuário não encontrado' });
        }

        const userData = userDoc.data();

        return res.json({
          message: 'Login realizado com sucesso',
          user: userData,
          token: idToken
        });
      }

      // Fallback: Buscar usuário por email e gerar custom token
      const usersSnapshot = await db.collection('users')
        .where('email', '==', email)
        .limit(1)
        .get();

      if (usersSnapshot.empty) {
        return res.status(404).json({ error: 'Usuário não encontrado' });
      }

      const userDoc = usersSnapshot.docs[0];
      const userData = { id: userDoc.id, ...userDoc.data() };
      
      // Gerar custom token
      const token = await auth.createCustomToken(userData.id);

      res.json({
        message: 'Login realizado com sucesso',
        user: userData,
        token
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Obter dados do usuário autenticado
   */
  async getMe(req, res) {
    try {
      const userId = req.user.uid;
      const userDoc = await db.collection('users').doc(userId).get();
      
      if (!userDoc.exists) {
        return res.status(404).json({ error: 'Usuário não encontrado' });
      }

      const userData = userDoc.data();
      res.json({ 
        user: {
          id: userDoc.id,
          name: userData.name || userData.nome,
          email: userData.email,
          role: userData.role || userData.papel,
          gc_id: userData.gc_id || userData.gc,
          tribe_id: userData.tribe_id || userData.tribo,
          created_at: userData.created_at || userData.data_cadastro,
          updated_at: userData.updated_at
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Logout de usuário
   */
  async logout(req, res) {
    try {
      // Apenas responde com sucesso (o Firebase Auth gerencia tokens no client)
      res.json({ message: 'Logout realizado com sucesso' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Listar todos os usuários
   */
  async listUsers(req, res) {
    try {
      const usersSnapshot = await db.collection('users').get();
      const users = usersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      res.json({ users });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Associar líder a um GC
   */
  async assignLeaderToGC(req, res) {
    try {
      const { userId, gcId } = req.body;

      // Apenas coordenador pode fazer isso
      if (req.user.role !== 'coordenador' && req.user.role !== 'coordenador_ivv' && req.user.role !== 'ivv_admin') {
        return res.status(403).json({ error: 'Apenas coordenadores podem associar líderes' });
      }

      if (!userId || !gcId) {
        return res.status(400).json({ error: 'userId e gcId são obrigatórios' });
      }

      // Buscar GC para pegar o tribe_id
      const gcDoc = await db.collection('gcs').doc(gcId).get();
      if (!gcDoc.exists) {
        return res.status(404).json({ error: 'GC não encontrado' });
      }

      const gcData = gcDoc.data();
      const tribeId = gcData.tribe_id;

      if (!tribeId) {
        return res.status(400).json({ error: 'GC não está associado a uma tribo' });
      }

      // Atualizar usuário
      await db.collection('users').doc(userId).update({
        gcId: gcId,
        tribeId: tribeId,
        atualizadoEm: FieldValue.serverTimestamp()
      });

      console.log(`✅ Líder ${userId} associado ao GC ${gcId} (Tribo: ${tribeId})`);

      res.json({ 
        message: 'Líder associado com sucesso',
        gcId,
        tribeId
      });

    } catch (error) {
      console.error('❌ Erro ao associar líder:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new AuthController();
