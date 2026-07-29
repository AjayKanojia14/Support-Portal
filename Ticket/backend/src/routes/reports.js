import express from 'express';
import { BlobServiceClient, generateBlobSASQueryParameters, BlobSASPermissions, StorageSharedKeyCredential } from '@azure/storage-blob';

export const router = express.Router();

// GET /api/reports — lists the daily export blobs with short-lived (1hr) SAS URLs.
router.get('/', async (req, res) => {
  const connStr = process.env.AZURE_STORAGE_CONNECTION_STRING;
  const containerName = process.env.REPORTS_CONTAINER || 'reports';
  const blobServiceClient = BlobServiceClient.fromConnectionString(connStr);
  const containerClient = blobServiceClient.getContainerClient(containerName);

  const accountName = blobServiceClient.accountName;
  const accountKeyMatch = connStr.match(/AccountKey=([^;]+)/);
  const credential = new StorageSharedKeyCredential(accountName, accountKeyMatch[1]);

  const reports = [];
  for await (const blob of containerClient.listBlobsFlat()) {
    const sas = generateBlobSASQueryParameters(
      {
        containerName,
        blobName: blob.name,
        permissions: BlobSASPermissions.parse('r'),
        expiresOn: new Date(Date.now() + 60 * 60 * 1000)
      },
      credential
    ).toString();
    reports.push({
      name: blob.name,
      url: `${containerClient.getBlockBlobClient(blob.name).url}?${sas}`
    });
  }

  reports.sort((a, b) => (a.name < b.name ? 1 : -1));
  res.json(reports);
});
