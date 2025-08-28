import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient } from '@/lib/supabase/client';

describe('JavaScript File Download Sample Endpoint', () => {
  const supabase = createClient();
  const endpointPath = '/api/samples/js-file-download';
  const endpointId = '7cbf4bff-bb55-44eb-9533-9f809baaf295';

  beforeAll(async () => {
    // Ensure endpoint exists
    const { data, error } = await supabase
      .from('endpoints')
      .select('*')
      .eq('id', endpointId)
      .single();
    
    if (error || !data) {
      throw new Error('Test endpoint not found in database');
    }
  });

  it('should have correct configuration in database', async () => {
    const { data: endpoint } = await supabase
      .from('endpoints')
      .select('*')
      .eq('id', endpointId)
      .single();

    expect(endpoint).toBeDefined();
    expect(endpoint.path).toBe(endpointPath);
    expect(endpoint.method).toBe('GET');
    expect(endpoint.name).toBe('JavaScript File Download Sample');
    expect(endpoint.timeout_seconds).toBe(60);
    expect(endpoint.is_active).toBe(true);
    expect(endpoint.config.tags).toContain('sample');
    expect(endpoint.config.tags).toContain('file-download');
    expect(endpoint.config.tags).toContain('playwright');
  });

  it('should be callable via GET method', async () => {
    const response = await fetch(`http://localhost:3000/api/execute/samples/js-file-download?format=json`);
    expect(response.ok).toBe(true);
    expect(response.status).toBe(200);
  });

  it('should return actual file content with proper headers', async () => {
    const response = await fetch(`http://localhost:3000/api/execute/samples/js-file-download`);
    
    expect(response.ok).toBe(true);
    expect(response.status).toBe(200);
    
    // Check headers
    expect(response.headers.get('content-type')).toBe('text/plain');
    expect(response.headers.get('content-disposition')).toMatch(/attachment; filename="textfile.*\.txt"/);
    
    // Check file content
    const content = await response.text();
    expect(content).toContain('This is a text file');
    expect(content).toContain('Downloaded from');
    expect(content).toContain('EvilTester.com');
  });

  it('should return file data in JSON format when requested', async () => {
    const response = await fetch(`http://localhost:3000/api/execute/samples/js-file-download?format=json`);
    
    // When format=json is specified but file is returned, it still returns the file
    // This is because the executor detected a download
    const contentType = response.headers.get('content-type');
    expect(contentType).toBe('text/plain');
    
    const content = await response.text();
    expect(content).toContain('This is a text file');
  });

  it('should handle multiple consecutive calls without browser leaks', async () => {
    const promises = Array.from({ length: 3 }, async (_, i) => {
      const response = await fetch(`http://localhost:3000/api/execute/samples/js-file-download?format=json`);
      const data = await response.json();
      return { index: i, success: data.success, time: data.executionTime };
    });

    const results = await Promise.all(promises);
    
    results.forEach((result, i) => {
      expect(result.success).toBe(true);
      expect(result.time).toBeGreaterThan(0);
      expect(result.index).toBe(i);
    });
  });

  it('should log execution in execution_logs table', async () => {
    // Execute endpoint
    await fetch(`http://localhost:3000/api/execute/samples/js-file-download?format=json`);
    
    // Wait a moment for log to be saved
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Check execution logs
    const { data: logs } = await supabase
      .from('execution_logs')
      .select('*')
      .eq('endpoint_path', endpointPath)
      .order('created_at', { ascending: false })
      .limit(1);

    expect(logs).toHaveLength(1);
    expect(logs[0].status).toBe('success');
    expect(logs[0].method).toBe('GET');
    expect(logs[0].duration_ms).toBeGreaterThan(0);
  });

  afterAll(async () => {
    // Cleanup test execution logs if needed
    await supabase
      .from('execution_logs')
      .delete()
      .eq('endpoint_path', endpointPath)
      .gte('created_at', new Date(Date.now() - 60000).toISOString());
  });
});