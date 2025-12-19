const { db } = require('../config/firebase');
const admin = require('firebase-admin');
const FieldValue = admin.firestore.FieldValue;
const { auditLog } = 

// Listar avisos
exports.listAnnouncements = async (req, res) => {
  try {
    const { scope, limit = 50 } = req.query;
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    console.log('📢 Listando avisos - Role:', userRole);

    let query = db.collection('announcements').orderBy('criadoEm', 'desc').limit(parseInt(limit));

    // Filtrar por escopo
    if (scope) {
      query = query.where('scope', '==', scope);
    } else {
      // Buscar avisos relevantes para o usuário
      const scopes = ['global'];
      if (userTribeId) scopes.push(`tribe:${userTribeId}`);
      if (userGcId) scopes.push(`gc:${userGcId}`);
      
      query = query.where('scope', 'in', scopes);
    }

    const snapshot = await query.get();
    
    const announcements = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        criadoEm: data.criadoEm?.toDate ? data.criadoEm.toDate().toISOString() : data.criadoEm,
        expiresAt: data.expiresAt?.toDate ? data.expiresAt.toDate().toISOString() : data.expiresAt,
        readByMe: data.readBy?.includes(req.user.uid) || false,
        readCount: data.readBy?.length || 0,
        commentCount: data.comments?.length || 0
      };
    });

    console.log('✅ Total de avisos retornados:', announcements.length);

    res.json({ announcements, total: announcements.length });

  } catch (error) {
    console.error('❌ Erro ao listar avisos:', error);
    res.status(500).json({ error: error.message });
  }
};

// Criar aviso
exports.createAnnouncement = async (req, res) => {
  try {
    const { titulo, mensagem, scope, fixado, expiresAt, attachments } = req.body;
    const userRole = req.user.role;
    const userTribeId = req.user.tribeId;

    console.log('📝 Criando aviso - Role:', userRole);

    if (!titulo || !mensagem || !scope) {
      return res.status(400).json({ error: 'Título, mensagem e escopo são obrigatórios' });
    }

    // Validar permissões de escopo
    if (scope === 'global') {
      if (userRole !== 'coordenador' && userRole !== 'coordenador_ivv' && userRole !== 'ivv_admin') {
        return res.status(403).json({ error: 'Apenas coordenadores podem criar avisos globais' });
      }
    } else if (scope.startsWith('tribe:')) {
      const tribeId = scope.split(':')[1];
      if (userRole === 'lider_tribo' || userRole === 'tribe_leader' || userRole === 'supervisor') {
        if (tribeId !== userTribeId) {
          return res.status(403).json({ error: 'Você só pode criar avisos para sua tribo' });
        }
      } else if (userRole !== 'coordenador' && userRole !== 'coordenador_ivv' && userRole !== 'ivv_admin') {
        return res.status(403).json({ error: 'Sem permissão para criar avisos de tribo' });
      }
    }

    const announcementData = {
      titulo,
      mensagem,
      autorUid: req.user.uid,
      autorNome: req.user.nome || req.user.email,
      scope,
      fixado: fixado || false,
      expiresAt: expiresAt || null,
      attachments: attachments || [],
      readBy: [],
      comments: [],
      criadoEm: FieldValue.serverTimestamp(),
      atualizadoEm: FieldValue.serverTimestamp()
    };

    const announcementRef = await db.collection('announcements').add(announcementData);

    console.log('✅ Aviso criado:', announcementRef.id);

    // Auditoria
    await auditLog('create', 'announcement', announcementRef.id, null, announcementData, req);

    res.status(201).json({
      message: 'Aviso criado com sucesso',
      announcementId: announcementRef.id,
      announcement: { id: announcementRef.id, ...announcementData }
    });

  } catch (error) {
    console.error('❌ Erro ao criar aviso:', error);
    res.status(500).json({ error: error.message });
  }
};

// Atualizar aviso
exports.updateAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const userRole = req.user.role;

    const announcementDoc = await db.collection('announcements').doc(id).get();
    if (!announcementDoc.exists) {
      return res.status(404).json({ error: 'Aviso não encontrado' });
    }

    const announcementData = announcementDoc.data();

    // Validar permissões
    const isAuthor = announcementData.autorUid === req.user.uid;
    const isCoordenador = userRole === 'coordenador' || userRole === 'coordenador_ivv' || userRole === 'ivv_admin';

    if (!isAuthor && !isCoordenador) {
      return res.status(403).json({ error: 'Você não tem permissão para editar este aviso' });
    }

    updates.atualizadoEm = FieldValue.serverTimestamp();
    await db.collection('announcements').doc(id).update(updates);

    console.log('✅ Aviso atualizado:', id);

    // Auditoria
    await auditLog('update', 'announcement', id, announcementData, updates, req);

    res.json({ message: 'Aviso atualizado com sucesso' });

  } catch (error) {
    console.error('❌ Erro ao atualizar aviso:', error);
    res.status(500).json({ error: error.message });
  }
};

// Deletar aviso
exports.deleteAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    const userRole = req.user.role;

    const announcementDoc = await db.collection('announcements').doc(id).get();
    if (!announcementDoc.exists) {
      return res.status(404).json({ error: 'Aviso não encontrado' });
    }

    const announcementData = announcementDoc.data();

    // Validar permissões
    const isAuthor = announcementData.autorUid === req.user.uid;
    const isCoordenador = userRole === 'coordenador' || userRole === 'coordenador_ivv' || userRole === 'ivv_admin';

    if (!isAuthor && !isCoordenador) {
      return res.status(403).json({ error: 'Você não tem permissão para deletar este aviso' });
    }

    await db.collection('announcements').doc(id).delete();

    console.log('✅ Aviso deletado:', id);

    // Auditoria
    await auditLog('delete', 'announcement', id, announcementData, null, req);

    res.json({ message: 'Aviso deletado com sucesso' });

  } catch (error) {
    console.error('❌ Erro ao deletar aviso:', error);
    res.status(500).json({ error: error.message });
  }
};

// Marcar como lido
exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    const announcementDoc = await db.collection('announcements').doc(id).get();
    if (!announcementDoc.exists) {
      return res.status(404).json({ error: 'Aviso não encontrado' });
    }

    const readBy = announcementDoc.data().readBy || [];

    if (!readBy.includes(req.user.uid)) {
      await db.collection('announcements').doc(id).update({
        readBy: FieldValue.arrayUnion(req.user.uid)
      });

      console.log('✅ Aviso marcado como lido:', id);
    }

    res.json({ message: 'Marcado como lido' });

  } catch (error) {
    console.error('❌ Erro ao marcar como lido:', error);
    res.status(500).json({ error: error.message });
  }
};

// Adicionar comentário
exports.addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { texto } = req.body;

    if (!texto) {
      return res.status(400).json({ error: 'Texto do comentário é obrigatório' });
    }

    const novoComentario = {
      uid: req.user.uid,
      nome: req.user.nome || req.user.email,
      texto,
      criadoEm: new Date().toISOString()
    };

    await db.collection('announcements').doc(id).update({
      comments: FieldValue.arrayUnion(novoComentario),
      atualizadoEm: FieldValue.serverTimestamp()
    });

    console.log('✅ Comentário adicionado ao aviso:', id);

    res.json({ message: 'Comentário adicionado com sucesso', comment: novoComentario });

  } catch (error) {
    console.error('❌ Erro ao adicionar comentário:', error);
    res.status(500).json({ error: error.message });
  }
};

// Estatísticas de leitura
exports.getReadStats = async (req, res) => {
  try {
    const { id } = req.params;

    const announcementDoc = await db.collection('announcements').doc(id).get();
    if (!announcementDoc.exists) {
      return res.status(404).json({ error: 'Aviso não encontrado' });
    }

    const data = announcementDoc.data();
    const readBy = data.readBy || [];

    // Buscar nomes dos usuários que leram
    const readers = [];
    for (const uid of readBy) {
      const userDoc = await db.collection('users').doc(uid).get();
      if (userDoc.exists) {
        const userData = userDoc.data();
        readers.push({
          uid,
          nome: userData.nome || userData.name,
          email: userData.email
        });
      }
    }

    res.json({
      total: readers.length,
      readers
    });

  } catch (error) {
    console.error('❌ Erro ao buscar estatísticas:', error);
    res.status(500).json({ error: error.message });
  }
};