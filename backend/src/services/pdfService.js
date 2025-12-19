const PDFDocument = require('pdfkit');
const { getFirestore } = require('firebase-admin/firestore');
const axios = require('axios');

const db = getFirestore();

class PDFService {
  /**
   * Gera PDF de um relatório individual
   */
  async generateReportPDF(reportId) {
    try {
      // Buscar relatório
      const reportDoc = await db.collection('reports').doc(reportId).get();
      if (!reportDoc.exists) {
        throw new Error('Relatório não encontrado');
      }

      const report = { id: reportDoc.id, ...reportDoc.data() };

      // Buscar GC
      let gcName = 'GC não encontrado';
      if (report.gc_id) {
        const gcDoc = await db.collection('gcs').doc(report.gc_id).get();
        if (gcDoc.exists) {
          gcName = gcDoc.data().name;
        }
      }

      // Buscar Tribo
      let tribeName = 'Tribo não encontrada';
      if (report.tribe_id) {
        const tribeDoc = await db.collection('tribes').doc(report.tribe_id).get();
        if (tribeDoc.exists) {
          tribeName = tribeDoc.data().name;
        }
      }

      // Criar PDF
      const doc = new PDFDocument({ margin: 50 });
      const chunks = [];

      doc.on('data', chunk => chunks.push(chunk));

      // Header
      doc.fontSize(20).font('Helvetica-Bold').text('RELATÓRIO IVV', { align: 'center' });
      doc.moveDown();
      doc.fontSize(12).font('Helvetica').text('Investimento da Vida com Vida', { align: 'center' });
      doc.moveDown(2);

      // Linha separadora
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown();

      // Informações do Relatório
      doc.fontSize(14).font('Helvetica-Bold').text('Informações do Relatório');
      doc.moveDown(0.5);

      const infoY = doc.y;
      doc.fontSize(10).font('Helvetica');
      
      // Coluna esquerda
      doc.text('GC:', 50, infoY);
      doc.text('Tribo:', 50, infoY + 20);
      doc.text('Mês:', 50, infoY + 40);
      doc.text('Status:', 50, infoY + 60);
      
      // Coluna direita
      doc.font('Helvetica-Bold');
      doc.text(gcName, 150, infoY);
      doc.text(tribeName, 150, infoY + 20);
      doc.text(this.formatMonth(report.month), 150, infoY + 40);
      doc.text(this.getStatusLabel(report.status), 150, infoY + 60);

      doc.moveDown(5);

      // Valor Total
      doc.fontSize(12).font('Helvetica').text('Valor Total Arrecadado:', 50);
      doc.fontSize(24).font('Helvetica-Bold').fillColor('#10b981').text(
        this.formatCurrency(report.total),
        50,
        doc.y + 5
      );
      doc.fillColor('#000000');
      doc.moveDown(2);

      // Observações
      if (report.observations) {
        doc.fontSize(12).font('Helvetica-Bold').text('Observações:');
        doc.moveDown(0.5);
        doc.fontSize(10).font('Helvetica').text(report.observations, {
          width: 500,
          align: 'justify'
        });
        doc.moveDown();
      }

      // Comprovantes
      if (report.files && report.files.length > 0) {
        doc.moveDown();
        doc.fontSize(12).font('Helvetica-Bold').text('Comprovantes Anexados:');
        doc.moveDown(0.5);
        doc.fontSize(10).font('Helvetica');
        
        report.files.forEach((file, index) => {
          const fileType = file.mimetype?.includes('pdf') ? '📄 PDF' : '🖼️ Imagem';
          doc.text(`${index + 1}. ${fileType} - ${file.name || 'Arquivo ' + (index + 1)}`);
        });
      }

      // Footer
      doc.fontSize(8).font('Helvetica').fillColor('#666666').text(
        `Gerado em ${new Date().toLocaleString('pt-BR')}`,
        50,
        doc.page.height - 50,
        { align: 'center' }
      );

      doc.end();

      return new Promise((resolve, reject) => {
        doc.on('end', () => {
          const pdfBuffer = Buffer.concat(chunks);
          resolve(pdfBuffer);
        });
        doc.on('error', reject);
      });

    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      throw error;
    }
  }

  /**
   * Gera PDF consolidado de vários relatórios
   */
  async generateConsolidatedPDF(month) {
    try {
      // Buscar todos os relatórios do mês
      const reportsSnapshot = await db.collection('reports')
        .where('month', '==', month)
        .where('status', '==', 'approved')
        .get();

      const reports = [];
      for (const doc of reportsSnapshot.docs) {
        const report = { id: doc.id, ...doc.data() };
        
        // Buscar nome do GC
        if (report.gc_id) {
          const gcDoc = await db.collection('gcs').doc(report.gc_id).get();
          if (gcDoc.exists) {
            report.gcName = gcDoc.data().name;
          }
        }

        // Buscar nome da Tribo
        if (report.tribe_id) {
          const tribeDoc = await db.collection('tribes').doc(report.tribe_id).get();
          if (tribeDoc.exists) {
            report.tribeName = tribeDoc.data().name;
          }
        }

        reports.push(report);
      }

      // Calcular total geral
      const totalGeral = reports.reduce((sum, r) => sum + (r.total || 0), 0);

      // Criar PDF
      const doc = new PDFDocument({ margin: 50 });
      const chunks = [];

      doc.on('data', chunk => chunks.push(chunk));

      // Header
      doc.fontSize(22).font('Helvetica-Bold').text('RELATÓRIO CONSOLIDADO IVV', { align: 'center' });
      doc.moveDown();
      doc.fontSize(14).font('Helvetica').text(this.formatMonth(month), { align: 'center' });
      doc.moveDown(2);

      // Resumo
      doc.fontSize(16).font('Helvetica-Bold').text('Resumo Geral');
      doc.moveDown();

      doc.fontSize(12).font('Helvetica');
      doc.text(`Total de Relatórios Aprovados: ${reports.length}`);
      doc.moveDown(0.5);
      
      doc.fontSize(14).font('Helvetica').text('Valor Total Arrecadado:');
      doc.fontSize(28).font('Helvetica-Bold').fillColor('#10b981').text(
        this.formatCurrency(totalGeral),
        { align: 'left' }
      );
      doc.fillColor('#000000');
      doc.moveDown(2);

      // Tabela de relatórios
      doc.fontSize(16).font('Helvetica-Bold').text('Detalhamento por GC');
      doc.moveDown();

      // Cabeçalho da tabela
      const tableTop = doc.y;
      doc.fontSize(10).font('Helvetica-Bold');
      doc.text('GC', 50, tableTop);
      doc.text('Tribo', 200, tableTop);
      doc.text('Valor', 350, tableTop);
      
      doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();

      let currentY = tableTop + 25;
      doc.font('Helvetica').fontSize(9);

      // Linhas da tabela
      reports.forEach((report, index) => {
        if (currentY > 700) {
          doc.addPage();
          currentY = 50;
        }

        doc.text(report.gcName || 'N/A', 50, currentY, { width: 140 });
        doc.text(report.tribeName || 'N/A', 200, currentY, { width: 140 });
        doc.text(this.formatCurrency(report.total), 350, currentY);

        currentY += 20;
      });

      // Linha total
      doc.moveTo(50, currentY).lineTo(550, currentY).stroke();
      currentY += 10;
      doc.fontSize(11).font('Helvetica-Bold');
      doc.text('TOTAL GERAL:', 200, currentY);
      doc.fillColor('#10b981').text(this.formatCurrency(totalGeral), 350, currentY);
      doc.fillColor('#000000');

      // Footer
      doc.fontSize(8).font('Helvetica').fillColor('#666666').text(
        `Gerado em ${new Date().toLocaleString('pt-BR')}`,
        50,
        doc.page.height - 50,
        { align: 'center' }
      );

      doc.end();

      return new Promise((resolve, reject) => {
        doc.on('end', () => {
          const pdfBuffer = Buffer.concat(chunks);
          resolve(pdfBuffer);
        });
        doc.on('error', reject);
      });

    } catch (error) {
      console.error('Erro ao gerar PDF consolidado:', error);
      throw error;
    }
  }

  /**
   * Gerar PDF de um GC individual COM comprovantes anexados
   */
  async generateGCPDF(gc, report) {
    return new Promise(async (resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 50, size: 'A4' });
        const chunks = [];

        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        // Cabeçalho
        this.addHeader(doc, 'RELATÓRIO MENSAL - GRUPO DE CRESCIMENTO');
        
        // Informações do GC
        doc.fontSize(16).text(gc.name, { align: 'center' });
        doc.fontSize(12).text(this.formatMonth(report.month), { align: 'center' });
        doc.moveDown(2);

        // Dados do Relatório
        this.addSection(doc, 'INFORMAÇÕES DO RELATÓRIO');
        doc.fontSize(10);
        doc.text(`Data de Envio: ${this.formatDate(report.created_at)}`);
        doc.text(`Status: ${this.getStatusLabel(report.status)}`);
        doc.moveDown();

        // Valor Total
        this.addSection(doc, 'VALOR ARRECADADO');
        doc.fontSize(20).fillColor('#0369a1').text(this.formatCurrency(report.total), { align: 'center' });
        doc.fillColor('#000000');
        doc.moveDown(2);

        // Observações
        if (report.observations) {
          this.addSection(doc, 'OBSERVAÇÕES');
          doc.fontSize(10).text(report.observations);
          doc.moveDown();
        }

        // Comprovantes (incluir imagens no PDF)
        if (report.files && report.files.length > 0) {
          doc.addPage();
          this.addHeader(doc, 'COMPROVANTES ANEXADOS');
          
          for (let i = 0; i < report.files.length; i++) {
            const file = report.files[i];
            
            try {
              // Se for imagem, incluir no PDF
              if (file.mimetype && file.mimetype.includes('image')) {
                if (i > 0) doc.addPage();
                
                doc.fontSize(12).text(`Comprovante ${i + 1} - ${file.name}`, { align: 'center' });
                doc.moveDown();

                // Baixar e adicionar imagem
                const imageBuffer = await this.downloadFile(file.url);
                doc.image(imageBuffer, {
                  fit: [500, 650],
                  align: 'center',
                  valign: 'center'
                });
              } else {
                // Se for PDF, apenas listar
                doc.fontSize(10).text(`${i + 1}. ${file.name} (PDF) - ${this.formatFileSize(file.size)}`);
                doc.fontSize(8).fillColor('#666').text(`   Link: ${file.url}`);
                doc.fillColor('#000');
                doc.moveDown(0.5);
              }
            } catch (error) {
              console.error('Erro ao adicionar comprovante:', error);
              doc.fontSize(10).text(`${i + 1}. ${file.name} - Erro ao carregar`);
              doc.moveDown(0.5);
            }
          }
        }

        // Rodapé
        this.addFooter(doc);

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Gerar PDF consolidado de uma Tribo COM comprovantes de todos os GCs
   */
  async generateTribePDF(tribe, gcs, reports) {
    return new Promise(async (resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 50, size: 'A4' });
        const chunks = [];

        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        // Cabeçalho
        this.addHeader(doc, 'RELATÓRIO CONSOLIDADO DA TRIBO');
        
        doc.fontSize(18).text(tribe.name, { align: 'center' });
        doc.fontSize(12).text(this.formatMonth(reports[0]?.month || new Date().toISOString()), { align: 'center' });
        doc.moveDown(2);

        // Resumo Geral
        const totalGeral = reports.reduce((sum, r) => sum + (r.total || 0), 0);
        const totalComprovantes = reports.reduce((sum, r) => sum + (r.files?.length || 0), 0);

        this.addSection(doc, 'RESUMO GERAL');
        doc.fontSize(10);
        doc.text(`Total de GCs: ${gcs.length}`);
        doc.text(`GCs com relatório: ${reports.length}`);
        doc.text(`Total arrecadado: ${this.formatCurrency(totalGeral)}`);
        doc.text(`Total de comprovantes: ${totalComprovantes}`);
        doc.moveDown(2);

        // Tabela de GCs
        this.addSection(doc, 'DETALHAMENTO POR GC');
        
        const tableTop = doc.y;
        const colWidths = { nome: 200, valor: 100, status: 100 };
        
        // Cabeçalho da tabela
        doc.fontSize(9).fillColor('#666666');
        doc.text('GC', 50, tableTop, { width: colWidths.nome });
        doc.text('Valor', 250, tableTop, { width: colWidths.valor });
        doc.text('Status', 350, tableTop, { width: colWidths.status });
        doc.moveDown();

        // Linha horizontal
        doc.moveTo(50, doc.y).lineTo(500, doc.y).stroke();
        doc.moveDown(0.5);

        // Dados da tabela
        doc.fillColor('#000000');
        gcs.forEach(gc => {
          const report = reports.find(r => r.gc_id === gc.id);
          const y = doc.y;

          if (y > 700) {
            doc.addPage();
            doc.y = 50;
          }

          doc.fontSize(9);
          doc.text(gc.name, 50, doc.y, { width: colWidths.nome });
          doc.text(report ? this.formatCurrency(report.total) : '-', 250, y);
          doc.text(this.getStatusLabel(report?.status || 'no_report'), 350, y);
          doc.moveDown();
        });

        // Total
        doc.moveDown();
        doc.fontSize(12).fillColor('#0369a1');
        doc.text(`TOTAL GERAL: ${this.formatCurrency(totalGeral)}`, { align: 'right' });
        doc.fillColor('#000000');

        // Comprovantes de cada GC
        for (const gc of gcs) {
          const report = reports.find(r => r.gc_id === gc.id);
          
          if (report && report.files && report.files.length > 0) {
            doc.addPage();
            this.addHeader(doc, `COMPROVANTES - ${gc.name}`);
            
            doc.fontSize(12).text(gc.name, { align: 'center' });
            doc.fontSize(10).text(`Valor: ${this.formatCurrency(report.total)}`, { align: 'center' });
            doc.moveDown();

            for (let i = 0; i < report.files.length; i++) {
              const file = report.files[i];
              
              try {
                if (file.mimetype && file.mimetype.includes('image')) {
                  if (i > 0) doc.addPage();
                  
                  doc.fontSize(10).text(`Comprovante ${i + 1} - ${file.name}`, { align: 'center' });
                  doc.moveDown(0.5);

                  const imageBuffer = await this.downloadFile(file.url);
                  doc.image(imageBuffer, {
                    fit: [500, 600],
                    align: 'center',
                    valign: 'center'
                  });
                  doc.moveDown();
                }
              } catch (error) {
                console.error('Erro ao adicionar comprovante:', error);
              }
            }
          }
        }

        // Rodapé
        this.addFooter(doc);

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Gerar PDF geral do IVV
   */
  async generateIVVPDF(tribes, allGCs, allReports, month) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 50, size: 'A4' });
        const chunks = [];

        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        // Cabeçalho
        this.addHeader(doc, 'RELATÓRIO GERAL - IVV');
        
        doc.fontSize(16).text('Instituto de Visão e Valores', { align: 'center' });
        doc.fontSize(12).text(this.formatMonth(month), { align: 'center' });
        doc.moveDown(2);

        // Resumo Executivo
        const totalGeral = allReports.reduce((sum, r) => sum + (r.total || 0), 0);
        const totalComprovantes = allReports.reduce((sum, r) => sum + (r.files?.length || 0), 0);

        this.addSection(doc, 'RESUMO EXECUTIVO');
        doc.fontSize(10);
        doc.text(`Total de Tribos: ${tribes.length}`);
        doc.text(`Total de GCs: ${allGCs.length}`);
        doc.text(`GCs com relatório: ${allReports.length}`);
        doc.text(`Taxa de envio: ${Math.round((allReports.length / allGCs.length) * 100)}%`);
        doc.moveDown();

        doc.fontSize(14).fillColor('#0369a1');
        doc.text(`TOTAL ARRECADADO: ${this.formatCurrency(totalGeral)}`, { align: 'center' });
        doc.fillColor('#000000');
        doc.moveDown(2);

        // Detalhamento por Tribo
        this.addSection(doc, 'DETALHAMENTO POR TRIBO');

        tribes.forEach(tribe => {
          if (doc.y > 650) {
            doc.addPage();
          }

          const tribeGCs = allGCs.filter(gc => gc.tribe_id === tribe.id);
          const tribeReports = allReports.filter(r => 
            tribeGCs.some(gc => gc.id === r.gc_id)
          );
          const tribeTotal = tribeReports.reduce((sum, r) => sum + (r.total || 0), 0);

          doc.fontSize(12).fillColor('#0369a1');
          doc.text(tribe.name, { underline: true });
          doc.fillColor('#000000');
          doc.fontSize(9);
          doc.text(`GCs: ${tribeGCs.length} | Relatórios: ${tribeReports.length} | Total: ${this.formatCurrency(tribeTotal)}`);
          doc.moveDown(0.5);
        });

        // Rodapé
        this.addFooter(doc);

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  // Métodos auxiliares
  
  /**
   * Baixar arquivo de uma URL
   */
  async downloadFile(url) {
    try {
      const response = await axios.get(url, { responseType: 'arraybuffer' });
      return Buffer.from(response.data);
    } catch (error) {
      console.error('Erro ao baixar arquivo:', error);
      throw error;
    }
  }

  addHeader(doc, title) {
    doc.fontSize(20).fillColor('#0369a1').text(title, { align: 'center' });
    doc.fillColor('#000000');
    doc.moveDown();
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown(2);
  }

  addSection(doc, title) {
    doc.fontSize(12).fillColor('#0369a1').text(title, { underline: true });
    doc.fillColor('#000000');
    doc.moveDown(0.5);
  }

  addFooter(doc, footerText) {
    const range = doc.bufferedPageRange(); // { start: 0, count: N }
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      doc.fontSize(8).fillColor('gray');
      doc.text(footerText, 40, doc.page.height - 40, { align: 'center', width: doc.page.width - 80 });
    }
  }

  formatCurrency(value) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value || 0);
  }

  formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('pt-BR');
  }

  formatMonth(monthString) {
    const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
                    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    const [year, month] = monthString.split('-');
    return `${months[parseInt(month) - 1]} de ${year}`;
  }

  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  getStatusLabel(status) {
    const labels = {
      'pending': 'Pendente',
      'sent': 'Enviado',
      'approved': 'Aprovado',
      'rejected': 'Reprovado',
      'no_report': 'Sem relatório'
    };
    return labels[status] || status;
  }
}

module.exports = new PDFService();
