const express = require('express');
const router = express.Router();
const { getFirestore } = require('firebase-admin/firestore');
const { authenticate } = require('../middlewares/auth.middleware');

const db = getFirestore();

// GET - Estatísticas de eventos
router.get('/stats', authenticate, async (req, res) => {
  try {
    const snapshot = await db.collection('events').get();
    res.json({ total: snapshot.size });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar estatísticas', message: error.message });
  }
});

// GET - Listar eventos
router.get('/', authenticate, async (req, res) => {
  try {
    const { gc_id, gcId, type, tipo } = req.query;
    let query = db.collection('events');
    
    const searchGcId = gc_id || gcId;
    const searchType = type || tipo;
    
    if (searchGcId) {
      console.log('🔍 Filtrando eventos por GC:', searchGcId);
      query = query.where('gc_id', '==', searchGcId);
    }
    if (searchType) {
      query = query.where('type', '==', searchType);
    }
    
    const snapshot = await query.get();
    console.log('📊 Total de eventos encontrados:', snapshot.size);
    
    const events = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      
      // Normalizar data para ISO string
      let normalizedDate = data.date || data.data;
      try {
        if (normalizedDate && typeof normalizedDate === 'string') {
          const dateObj = new Date(normalizedDate);
          if (!isNaN(dateObj.getTime())) {
            normalizedDate = dateObj.toISOString();
          }
        }
      } catch (e) {
        console.warn('⚠️ Erro ao normalizar data do evento:', doc.id, normalizedDate);
      }
      
      events.push({ 
        id: doc.id,
        ...data,
        // Garantir que campos em PT e EN existam com data normalizada
        nome: data.nome || data.title || 'Sem nome',
        title: data.title || data.nome || 'Sem nome',
        data: normalizedDate,
        date: normalizedDate,
        tipo: data.tipo || data.type || 'gc',
        type: data.type || data.tipo || 'gc',
        gcId: data.gcId || data.gc_id,
        gc_id: data.gc_id || data.gcId,
        local: data.local || '',
        descricao: data.descricao || data.description || '',
        description: data.description || data.descricao || ''
      });
    });
    
    // Ordenar no código (não no Firestore)
    events.sort((a, b) => {
      const dateA = new Date(a.date || a.data || 0);
      const dateB = new Date(b.date || b.data || 0);
      return dateB - dateA;
    });
    
    console.log('✅ Retornando', events.length, 'eventos');
    
    res.json({ events, total: events.length });
  } catch (error) {
    console.error('❌ Erro ao buscar eventos:', error);
    res.status(500).json({ error: 'Erro ao buscar eventos', message: error.message });
  }
});

// POST - Criar evento
router.post('/', authenticate, async (req, res) => {
  try {
    // Aceitar campos em português e inglês
    const { 
      title, nome,
      description, descricao,
      date, data,
      type, tipo,
      gc_id, gcId,
      local
    } = req.body;
    
    const eventDate = date || data;
    const eventTitle = title || nome;
    const eventType = type || tipo || 'gc';
    const eventGcId = gc_id || gcId || null;
    
    if (!eventDate || !eventTitle) {
      return res.status(400).json({ 
        error: 'Campos obrigatórios faltando', 
        message: 'Nome e data são obrigatórios' 
      });
    }
    
    // Converter data para timestamp ISO para garantir compatibilidade
    let formattedDate = eventDate;
    try {
      const dateObj = new Date(eventDate);
      if (!isNaN(dateObj.getTime())) {
        formattedDate = dateObj.toISOString();
      }
    } catch (e) {
      console.warn('⚠️ Erro ao formatar data, usando valor original:', eventDate);
    }
    
    const event = {
      title: eventTitle,
      nome: eventTitle,
      description: description || descricao || '',
      descricao: description || descricao || '',
      date: formattedDate,
      data: formattedDate,
      type: eventType,
      tipo: eventType,
      gc_id: eventGcId,
      gcId: eventGcId,
      local: local || '',
      created_at: new Date().toISOString(),
      created_by: req.user.uid
    };
    
    console.log('📝 Criando evento:', event);
    
    const docRef = await db.collection('events').add(event);
    
    console.log('✅ Evento criado com ID:', docRef.id);
    
    res.status(201).json({ 
      success: true,
      message: 'Evento criado', 
      eventId: docRef.id,
      id: docRef.id,
      event: { id: docRef.id, ...event } 
    });
  } catch (error) {
    console.error('❌ Erro ao criar evento:', error);
    res.status(500).json({ 
      error: 'Erro ao criar evento', 
      message: error.message,
      details: error.toString()
    });
  }
});

// GET - Buscar evento por ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const doc = await db.collection('events').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: 'Evento não encontrado' });
    res.json({ event: { id: doc.id, ...doc.data() } });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar evento', message: error.message });
  }
});

module.exports = router;
