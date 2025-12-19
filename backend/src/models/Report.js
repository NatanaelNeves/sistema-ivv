/**
 * Model: Report (Relatório Mensal)
 * Documento consolidado de comprovantes de um GC
 */
class Report {
  constructor(data) {
    this.id = data.id || null;
    this.gc_id = data.gc_id;
    this.tribe_id = data.tribe_id;
    this.month = data.month; // formato: YYYY-MM
    this.total = data.total || 0;
    this.files = data.files || []; // Array de { url, name, size }
    this.status = data.status || 'pending'; // pending, sent, approved
    this.created_at = data.created_at || new Date().toISOString();
    this.updated_at = data.updated_at || new Date().toISOString();
  }

  toJSON() {
    return {
      id: this.id,
      gc_id: this.gc_id,
      tribe_id: this.tribe_id,
      month: this.month,
      total: this.total,
      files: this.files,
      status: this.status,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }
}

module.exports = Report;
