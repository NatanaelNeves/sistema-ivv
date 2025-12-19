const express = require('express');
const router = express.Router();
const { getFirestore } = require('firebase-admin/firestore');
const { authenticate } = require('../middlewares/auth.middleware');

const db = getFirestore();

// GET - Estatísticas de voluntariado
router.get('/stats', authenticate, async (req, res) => {
  try {
    const departmentsSnapshot = await db.collection('departments').get();
    const volunteersSnapshot = await db.collection('volunteers').get();
    const rostersSnapshot = await db.collection('rosters').get();
    
    res.json({
      totalDepartments: departmentsSnapshot.size,
      totalVolunteers: volunteersSnapshot.size,
      totalRosters: rostersSnapshot.size
    });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar estatísticas', message: error.message });
  }
});

// GET - Listar ministérios (alias para departamentos)
router.get('/ministries', authenticate, async (req, res) => {
  try {
    const snapshot = await db.collection('departments').get();
    const ministries = [];
    snapshot.forEach(doc => ministries.push({ id: doc.id, ...doc.data() }));
    res.json({ ministries });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar ministérios', message: error.message });
  }
});

// GET - Listar departamentos
router.get('/departments', authenticate, async (req, res) => {
  try {
    const snapshot = await db.collection('departments').get();
    const departments = [];
    snapshot.forEach(doc => departments.push({ id: doc.id, ...doc.data() }));
    res.json({ departments });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar departamentos', message: error.message });
  }
});

// POST - Criar departamento
router.post('/departments', authenticate, async (req, res) => {
  try {
    const { name, description } = req.body;
    const department = {
      name,
      description: description || '',
      created_at: new Date().toISOString()
    };
    const docRef = await db.collection('departments').add(department);
    res.status(201).json({ message: 'Departamento criado', departmentId: docRef.id });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar departamento', message: error.message });
  }
});

// GET - Listar voluntários
router.get('/volunteers', authenticate, async (req, res) => {
  try {
    const { department_id } = req.query;
    let query = db.collection('volunteers');
    
    if (department_id) query = query.where('department_id', '==', department_id);
    
    const snapshot = await query.get();
    const volunteers = [];
    snapshot.forEach(doc => volunteers.push({ id: doc.id, ...doc.data() }));
    res.json({ volunteers });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar voluntários', message: error.message });
  }
});

// POST - Criar voluntário
router.post('/volunteers', authenticate, async (req, res) => {
  try {
    const { name, department_id, skills } = req.body;
    const volunteer = {
      name,
      department_id,
      skills: skills || [],
      created_at: new Date().toISOString()
    };
    const docRef = await db.collection('volunteers').add(volunteer);
    res.status(201).json({ message: 'Voluntário cadastrado', volunteerId: docRef.id });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao cadastrar voluntário', message: error.message });
  }
});

// GET - Listar escalas (rosters)
router.get('/rosters', authenticate, async (req, res) => {
  try {
    const { department_id } = req.query;
    let query = db.collection('rosters');
    
    if (department_id) query = query.where('department_id', '==', department_id);
    
    const snapshot = await query.get(); // SEM orderBy
    const rosters = [];
    snapshot.forEach(doc => rosters.push({ id: doc.id, ...doc.data() }));
    
    // Ordenar no código
    rosters.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    
    res.json({ rosters });
  } catch (error) {
    console.error('❌ Erro ao buscar escalas:', error);
    res.status(500).json({ error: 'Erro ao buscar escalas', message: error.message });
  }
});

// POST - Criar escala (roster)
router.post('/rosters', authenticate, async (req, res) => {
  try {
    const { department_id, date, volunteers } = req.body;
    const roster = {
      department_id,
      date,
      volunteers: volunteers || [],
      created_at: new Date().toISOString()
    };
    const docRef = await db.collection('rosters').add(roster);
    res.status(201).json({ message: 'Escala criada', rosterId: docRef.id });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar escala', message: error.message });
  }
});

module.exports = router;