/**
 * Manual test file for validation schemas
 * Run with: npx tsx app/src/app/api/__tests__/validation.test.ts
 */

import {
  CreateEndpointSchema,
  UpdateEndpointSchema,
  QueryParamsSchema,
  ExecutionLogQuerySchema
} from '../_lib/validation';

// Test helper
function testSchema(name: string, schema: any, validData: any, invalidData: any[]) {
  console.log(`\n=== Testing ${name} ===`);
  
  // Test valid data
  try {
    const result = schema.parse(validData);
    console.log('✅ Valid data passed:', JSON.stringify(result, null, 2));
  } catch (error: any) {
    console.error('❌ Valid data failed:', error.errors);
  }
  
  // Test invalid data
  invalidData.forEach((data, index) => {
    try {
      schema.parse(data);
      console.error(`❌ Invalid data #${index + 1} should have failed but passed`);
    } catch (error) {
      console.log(`✅ Invalid data #${index + 1} correctly failed`);
    }
  });
}

// Test CreateEndpointSchema
testSchema(
  'CreateEndpointSchema',
  CreateEndpointSchema,
  {
    path: '/api/test-endpoint',
    method: 'GET',
    name: 'Test Endpoint',
    description: 'A test endpoint',
    scriptCode: 'console.log("test");',
    timeoutSeconds: 30,
    isActive: true,
    config: {
      headers: { 'X-Custom': 'value' },
      maxRetries: 3,
      rateLimit: 100
    }
  },
  [
    // Invalid path
    { path: 'invalid-path', method: 'GET', name: 'Test', scriptCode: 'test' },
    // Invalid method
    { path: '/api/test', method: 'INVALID', name: 'Test', scriptCode: 'test' },
    // Missing required fields
    { path: '/api/test' },
    // Name too long
    { path: '/api/test', method: 'GET', name: 'a'.repeat(256), scriptCode: 'test' },
    // Invalid timeout
    { path: '/api/test', method: 'GET', name: 'Test', scriptCode: 'test', timeoutSeconds: 301 }
  ]
);

// Test UpdateEndpointSchema
testSchema(
  'UpdateEndpointSchema',
  UpdateEndpointSchema,
  {
    name: 'Updated Name',
    description: 'Updated description',
    isActive: false
  },
  [
    // Invalid path when provided
    { path: 'invalid-path' },
    // Invalid method when provided
    { method: 'INVALID' },
    // Name too long when provided
    { name: 'a'.repeat(256) }
  ]
);

// Test QueryParamsSchema
testSchema(
  'QueryParamsSchema',
  QueryParamsSchema,
  {
    page: '2',
    pageSize: '50',
    isActive: 'true',
    method: 'POST',
    search: 'test',
    sortBy: 'name',
    sortOrder: 'asc'
  },
  [
    // Invalid page
    { page: '0' },
    // Page size too large
    { pageSize: '101' },
    // Invalid method
    { method: 'INVALID' },
    // Invalid sort order
    { sortOrder: 'invalid' }
  ]
);

// Test ExecutionLogQuerySchema
testSchema(
  'ExecutionLogQuerySchema',
  ExecutionLogQuerySchema,
  {
    page: '1',
    pageSize: '20',
    endpointId: '550e8400-e29b-41d4-a716-446655440000',
    status: 'success',
    startDate: '2024-01-01T00:00:00Z',
    endDate: '2024-12-31T23:59:59Z'
  },
  [
    // Invalid UUID
    { endpointId: 'not-a-uuid' },
    // Invalid status
    { status: 'invalid' },
    // Invalid date format
    { startDate: 'not-a-date' }
  ]
);

console.log('\n=== Validation tests completed ===');