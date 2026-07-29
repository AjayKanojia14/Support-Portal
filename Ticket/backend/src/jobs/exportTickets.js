// Run daily as a Kubernetes CronJob (see k8s/cronjob-export.yaml).
// Exports every ticket to an .xlsx and uploads it to Azure Blob Storage
// under reports/YYYY-MM-DD.xlsx. The frontend's Reports tab lists blobs
// in that container and hands out short-lived SAS URLs for download.
import 'dotenv/config';
import ExcelJS from 'exceljs';
import { BlobServiceClient } from '@azure/storage-blob';
import { pool } from '../db.js';

async function main() {
  const { rows: tickets } = await pool.query(`
    SELECT t.id, t.title, t.status, t.priority, t.category,
           t.requester_email, u1.email AS assigned_to_email,
           t.created_at, t.updated_at, t.due_date, t.closed_at
    FROM tickets t
    LEFT JOIN users u1 ON u1.id = t.assigned_to
    ORDER BY t.id
  `);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Tickets');
  sheet.columns = [
    { header: 'ID', key: 'id', width: 8 },
    { header: 'Title', key: 'title', width: 40 },
    { header: 'Status', key: 'status', width: 14 },
    { header: 'Priority', key: 'priority', width: 12 },
    { header: 'Category', key: 'category', width: 18 },
    { header: 'Requester', key: 'requester_email', width: 28 },
    { header: 'Assigned To', key: 'assigned_to_email', width: 28 },
    { header: 'Created', key: 'created_at', width: 22 },
    { header: 'Updated', key: 'updated_at', width: 22 },
    { header: 'Due Date', key: 'due_date', width: 22 },
    { header: 'Closed At', key: 'closed_at', width: 22 }
  ];
  sheet.addRows(tickets);
  sheet.getRow(1).font = { bold: true };

  const buffer = await workbook.xlsx.writeBuffer();
  const dateStr = new Date().toISOString().slice(0, 10);

  const blobServiceClient = BlobServiceClient.fromConnectionString(
    process.env.AZURE_STORAGE_CONNECTION_STRING
  );
  const containerClient = blobServiceClient.getContainerClient(
    process.env.REPORTS_CONTAINER || 'reports'
  );
  await containerClient.createIfNotExists();

  const blobClient = containerClient.getBlockBlobClient(`${dateStr}.xlsx`);
  await blobClient.uploadData(buffer, {
    blobHTTPHeaders: { blobContentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
  });

  console.log(`Exported ${tickets.length} tickets to reports/${dateStr}.xlsx`);
  await pool.end();
}

main().catch((err) => {
  console.error('Export job failed:', err);
  process.exit(1);
});
