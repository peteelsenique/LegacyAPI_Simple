# Epic 1: Architectural Foundation Setup

## Epic Overview
**Epic ID:** EPIC-001  
**Title:** Architectural Foundation Setup  
**Priority:** P0 - Critical  
**Status:** Not Started  
**Target Sprint:** Sprint 1  
**Estimated Effort:** 13 Story Points  

## Business Value
Establish the technical infrastructure required for the Simple API Endpoint Manager. This epic focuses on setting up all dependencies, libraries, and foundational components needed before implementing user-facing features.

## Success Criteria
- [ ] All required NPM packages installed and configured
- [ ] Database schema created and accessible
- [ ] API route structure established
- [ ] Script execution sandbox operational
- [ ] Development environment fully functional

## Dependencies
- Next.js 15.5.0 already installed in `./app`
- Access to Supabase account for database setup
- Windows development environment

## Technical Requirements
- Node.js 18+ 
- NPM/Yarn package manager
- Supabase CLI (optional but recommended)
- Git for version control

---

## User Stories

### Story 1.1: Initialize Shadcn UI Components
**Story Points:** 2  
**Priority:** P0  
**Status:** Not Started

**Description:**  
Set up Shadcn UI component library with Next.js to provide consistent, accessible UI components.

**Acceptance Criteria:**
- [ ] Run `npx shadcn@latest init` successfully
- [ ] Configure components.json with appropriate settings
- [ ] Set up CSS variables for theming
- [ ] Install initial components (Button, Card, Table, Form, Dialog)
- [ ] Verify components render correctly

**Technical Tasks:**
1. Initialize Shadcn UI in `./app` directory
2. Configure Tailwind CSS integration
3. Set up component aliases in tsconfig.json
4. Install core components needed for UI
5. Create component showcase page for testing

**Commands:**
```bash
cd app
npx shadcn@latest init
npx shadcn@latest add button card table form dialog input label
```

---

### Story 1.2: Set Up Supabase Integration
**Story Points:** 3  
**Priority:** P0  
**Status:** Not Started

**Description:**  
Configure Supabase client library and establish database connection with proper environment variables.

**Acceptance Criteria:**
- [ ] Supabase client library installed
- [ ] Environment variables configured in .env.local
- [ ] Database tables created from schema
- [ ] Connection utility functions created
- [ ] Test query executes successfully

**Technical Tasks:**
1. Install @supabase/supabase-js
2. Create .env.local with Supabase credentials
3. Create lib/supabase.ts client singleton
4. Execute database schema SQL in Supabase dashboard
5. Create database helper functions
6. Test connection with simple query

**Required Environment Variables:**
```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_KEY=
```

**Database Schema:**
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
  config JSONB DEFAULT '{}', -- For headers, maxRetries, rateLimit
  last_executed_at TIMESTAMPTZ,
  execution_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(path, method),
  CHECK (path ~ '^/api/[a-z0-9\-/]+$') -- Path validation regex
);

-- Execution logs table (aligned with API specification)
CREATE TABLE execution_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint_id UUID REFERENCES endpoints(id) ON DELETE CASCADE,
  endpoint_path VARCHAR(255) NOT NULL, -- Denormalized for query performance
  method VARCHAR(10) NOT NULL,
  status VARCHAR(50) CHECK (status IN ('success', 'failed', 'timeout')),
  request_data JSONB, -- Contains params, body, headers
  response_data JSONB,
  error_message TEXT,
  error_code VARCHAR(50), -- For standardized error codes
  duration_ms INTEGER,
  console_logs TEXT[], -- Array of console log messages
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add indexes for performance
CREATE INDEX idx_endpoints_path ON endpoints(path);
CREATE INDEX idx_endpoints_active ON endpoints(is_active);
CREATE INDEX idx_endpoints_method ON endpoints(method);
CREATE INDEX idx_endpoints_last_executed ON endpoints(last_executed_at);
CREATE INDEX idx_logs_endpoint ON execution_logs(endpoint_id);
CREATE INDEX idx_logs_created ON execution_logs(created_at);
CREATE INDEX idx_logs_status ON execution_logs(status);
CREATE INDEX idx_logs_endpoint_path ON execution_logs(endpoint_path);

-- Add update trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_endpoints_updated_at BEFORE UPDATE ON endpoints
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Add trigger to update execution stats
CREATE OR REPLACE FUNCTION update_execution_stats()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE endpoints 
  SET 
    last_executed_at = NEW.created_at,
    execution_count = execution_count + 1
  WHERE id = NEW.endpoint_id;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_endpoint_stats AFTER INSERT ON execution_logs
  FOR EACH ROW EXECUTE FUNCTION update_execution_stats();
```

---

### Story 1.3: Install Playwright and Dependencies
**Story Points:** 2  
**Priority:** P0  
**Status:** Not Started

**Description:**  
Set up Playwright for headless browser automation with proper configuration for Windows environment.

**Acceptance Criteria:**
- [ ] Playwright package installed
- [ ] Browser binaries downloaded
- [ ] Basic test script executes successfully
- [ ] Memory and timeout limits configured
- [ ] Helper utilities created

**Technical Tasks:**
1. Install playwright package
2. Download Chromium browser binary
3. Create playwright config file
4. Test basic page navigation
5. Create execution wrapper functions

**Commands:**
```bash
cd app
npm install playwright
npx playwright install chromium
```

---

### Story 1.4: Create Base API Structure
**Story Points:** 3  
**Priority:** P0  
**Status:** Not Started

**Description:**  
Establish Next.js API route structure with proper error handling, validation, and response formatting.

**Acceptance Criteria:**
- [ ] API route folders created
- [ ] Error handling middleware implemented
- [ ] Request/response formatters created
- [ ] Validation utilities operational
- [ ] Standard response types defined

**Technical Tasks:**
1. Create app/api folder structure
2. Implement error handling wrapper
3. Create response formatter utilities
4. Set up request validation with Zod/Yup
5. Define TypeScript interfaces for API contracts
6. Create API route templates

**File Structure:**
```
app/src/
├── app/api/
│   ├── endpoints/
│   │   ├── route.ts
│   │   └── [id]/
│   │       └── route.ts
│   ├── execute/
│   │   └── [...path]/
│   │       └── route.ts
│   └── logs/
│       └── route.ts
├── lib/
│   ├── api/
│   │   ├── errors.ts
│   │   ├── responses.ts
│   │   └── validation.ts
│   └── types/
│       └── api.ts
```

---

### Story 1.5: Implement Script Sandbox
**Story Points:** 3  
**Priority:** P0  
**Status:** Not Started

**Description:**  
Create secure JavaScript execution environment for user scripts with proper isolation and resource limits.

**Acceptance Criteria:**
- [ ] VM2 or alternative sandbox installed
- [ ] Memory limits enforced (256MB)
- [ ] Timeout limits working (5-300 seconds)
- [ ] Context injection functional
- [ ] Error capture and reporting

**Technical Tasks:**
1. Research and select sandbox solution (VM2, isolated-vm, or custom)
2. Install and configure sandbox library
3. Create execution wrapper with context injection
4. Implement timeout mechanism
5. Add memory limit enforcement
6. Create error handling for script failures
7. Test with various script scenarios

**Security Requirements:**
- No file system access
- No network access except through Playwright
- No process or OS access
- Limited memory usage
- Execution timeout enforcement

---

## Definition of Done
- [ ] All story acceptance criteria met
- [ ] Code reviewed and approved
- [ ] Unit tests written (where applicable)
- [ ] Documentation updated
- [ ] No critical security vulnerabilities
- [ ] Development environment fully functional

## Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Supabase connection issues | High | Test connection early, have local PostgreSQL backup plan |
| Playwright compatibility on Windows | Medium | Test on target Windows version, use Docker if needed |
| VM2 deprecation/security issues | High | Research alternatives like isolated-vm or quickjs |
| Package version conflicts | Low | Lock versions in package.json, test thoroughly |

## Notes
- This epic must be completed before Epic 2 can begin
- Consider creating a setup script to automate installation
- Document all environment variables needed
- Create troubleshooting guide for common setup issues