# Technical Architecture (Simplified)

## Technology Stack
- **Frontend Framework:** Next.js 15.5.0 with TypeScript (already installed in `./app`)
- **Styling:** Tailwind CSS v4 (pre-configured with PostCSS)
- **UI Components:** Shadcn UI (to be added via CLI)
- **Script Editor:** Monaco Editor for React (JavaScript mode)
- **Script Language:** Plain JavaScript (no TypeScript for user scripts)
- **Database:** Supabase (PostgreSQL) - cloud hosted
- **Automation:** Playwright (to be installed)
- **API Routes:** Next.js App Router API routes (`app/api/`)
- **Deployment:** Windows Server with Node.js runtime

## Database Schema

```sql
-- Endpoints table (aligned with API specification)
CREATE TABLE endpoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  path VARCHAR(255) NOT NULL,
  method VARCHAR(10) NOT NULL CHECK (method IN ('GET', 'POST', 'PUT', 'DELETE', 'PATCH')),
  name VARCHAR(255) NOT NULL CHECK (LENGTH(name) >= 1 AND LENGTH(name) <= 255),
  description TEXT CHECK (description IS NULL OR LENGTH(description) <= 1000),
  script_code TEXT NOT NULL,
  timeout_seconds INTEGER DEFAULT 30 CHECK (timeout_seconds >= 5 AND timeout_seconds <= 300),
  is_active BOOLEAN DEFAULT TRUE,
  config JSONB DEFAULT '{}',                -- Headers, maxRetries, rateLimit configuration
  last_executed_at TIMESTAMPTZ,             -- Track last execution time
  execution_count INTEGER DEFAULT 0,        -- Track total executions
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(path, method),                     -- Unique path per method
  CHECK (path ~ '^/api/[a-z0-9\-/]+$')     -- Path validation regex
);

-- Execution logs table
CREATE TABLE execution_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint_id UUID REFERENCES endpoints(id) ON DELETE CASCADE,
  endpoint_path VARCHAR(255) NOT NULL,      -- Denormalized for performance
  method VARCHAR(10) NOT NULL,              -- HTTP method used
  status VARCHAR(50) CHECK (status IN ('success', 'failed', 'timeout')),
  request_data JSONB,                       -- Params, body, headers
  response_data JSONB,                      -- Script output
  error_message TEXT,                       -- Error details if failed
  error_code VARCHAR(50),                   -- Standardized error code
  duration_ms INTEGER,                      -- Execution time
  console_logs TEXT[],                      -- Console output from script
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Performance indexes
CREATE INDEX idx_endpoints_path ON endpoints(path);
CREATE INDEX idx_endpoints_active ON endpoints(is_active);
CREATE INDEX idx_logs_endpoint ON execution_logs(endpoint_id);
CREATE INDEX idx_logs_status ON execution_logs(status);
```
