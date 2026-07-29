import pg from 'pg';

const { Pool } = pg;

// Connection details come from env vars, which in AKS are injected from
// Azure Key Vault via the CSI driver (see k8s/secret-provider-class.yaml)
// rather than stored as plain Kubernetes secrets.
export const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: { rejectUnauthorized: true }, // Azure PostgreSQL Flexible Server requires SSL
  max: 10
});
