const { db, bucket, admin } = require('../config/firebase-admin');
const multer = require('multer');
const path = require('path');

// Configurar multer para upload
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Apenas arquivos PDF, PNG, JPG e JPEG são permitidos!'));
    }
  }
});

class UploadController {
  async uploadComprovantes(req, res) {
    try {
      const files = req.files;
      const { gc_id, valor, observacoes, month } = req.body;

      if (!files || files.length === 0) {
        return res.status(400).json({ error: 'Nenhum arquivo enviado' });
      }

      if (!gc_id || !valor) {
        return res.status(400).json({ error: 'GC ID e valor são obrigatórios' });
      }

      const uploadedFiles = [];

      // Upload para Firebase Storage
      for (const file of files) {
        const fileName = `comprovantes/${gc_id}/${Date.now()}_${file.originalname}`;
        const fileUpload = bucket.file(fileName);

        await fileUpload.save(file.buffer, {
          metadata: { contentType: file.mimetype },
          public: true
        });

        const publicUrl = `https://storage.googleapis.com/${bucket.name}/${fileName}`;
        
        uploadedFiles.push({
          name: file.originalname,
          url: publicUrl,
          size: file.size,
          mimetype: file.mimetype,
          uploaded_at: new Date().toISOString()
        });
      }

      const reportData = {
        gc_id,
        month: month || new Date().toISOString().substring(0, 7),
        total: parseFloat(valor),
        files: uploadedFiles,
        observations: observacoes || '',
        status: 'sent',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const reportRef = await db.collection('reports').add(reportData);

      // Atualiza documento do GC para referenciar este relatório (SEM sobrescrever valor total)
      try {
        await db.collection('gcs').doc(gc_id).set({
          reports: admin.firestore.FieldValue.arrayUnion(reportRef.id),
          last_report: reportRef.id,
          last_report_date: new Date().toISOString()
        }, { merge: true });
      } catch (err) {
        console.warn('Não foi possível atualizar o documento do GC:', err.message);
      }

      res.json({
        success: true,
        report_id: reportRef.id,
        files: uploadedFiles,
        message: 'Relatório enviado com sucesso!'
      });

    } catch (error) {
      console.error('Erro ao fazer upload:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = { upload, uploadController: new UploadController() };
