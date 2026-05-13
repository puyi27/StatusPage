-- NOTA: Neon no soporta la extensión 'timescaledb'.
-- Esta versión usa PostgreSQL puro optimizado con índices.

-- 1. Tabla de Servicios (Metadatos)
CREATE TABLE IF NOT EXISTS services (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    is_up BOOLEAN DEFAULT true,
    last_checked TIMESTAMPTZ DEFAULT NOW(),
    validation_rules JSONB DEFAULT '[]'::jsonb,
    headers JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 1.1 Migración para tablas existentes
ALTER TABLE services ADD COLUMN IF NOT EXISTS validation_rules JSONB DEFAULT '[]'::jsonb;
ALTER TABLE services ADD COLUMN IF NOT EXISTS headers JSONB DEFAULT '{}'::jsonb;
ALTER TABLE services ALTER COLUMN last_checked SET DATA TYPE TIMESTAMPTZ;

-- 2. Tabla de Logs (Métricas)
CREATE TABLE IF NOT EXISTS service_logs (
    id SERIAL PRIMARY KEY,
    service_id INTEGER REFERENCES services(id) ON DELETE CASCADE,
    is_up BOOLEAN NOT NULL,
    latency_ms INTEGER NOT NULL,
    status_code INTEGER,
    error_message TEXT,
    response_payload JSONB,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.1 Migración para logs existentes
ALTER TABLE service_logs ADD COLUMN IF NOT EXISTS latency_ms INTEGER DEFAULT 0;
ALTER TABLE service_logs ADD COLUMN IF NOT EXISTS response_payload JSONB;
ALTER TABLE service_logs ALTER COLUMN checked_at SET DATA TYPE TIMESTAMPTZ;

-- 3. Índices críticos para rendimiento en Neon (B-Tree en tiempo)
CREATE INDEX IF NOT EXISTS idx_logs_service_time ON service_logs (service_id, checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_logs_checked_at ON service_logs (checked_at);

-- 4. Vista de Agregación (Simula Continuous Aggregates de Timescale)
-- En Neon usamos una vista normal. Para pocos millones de filas el rendimiento es excelente.
CREATE OR REPLACE VIEW latency_buckets_1m AS
SELECT
    date_trunc('minute', checked_at) AS bucket,
    service_id,
    AVG(latency_ms)::INTEGER as avg_latency,
    MIN(latency_ms) as min_latency,
    MAX(latency_ms) as max_latency,
    COUNT(*) FILTER (WHERE is_up = true) as successful_checks,
    COUNT(*) as total_checks
FROM service_logs
GROUP BY 1, 2;
