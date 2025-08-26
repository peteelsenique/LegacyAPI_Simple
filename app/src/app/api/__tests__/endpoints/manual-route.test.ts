/**
 * Manual test file for endpoint API routes
 * Run with: npx tsx app/src/app/api/__tests__/endpoints/manual-route.test.ts
 */

import { CreateEndpointSchema, UpdateEndpointSchema, QueryParamsSchema } from '../../_lib/validation';

// Test helper
function testValidation(name: string, testFn: () => void) {
  console.log(`\n=== Testing ${name} ===`);
  try {
    testFn();
    console.log('✅ Test passed');
  } catch (error: any) {
    console.error('❌ Test failed:', error.message || error);
  }
}

// Test CreateEndpointSchema
testValidation('CreateEndpointSchema - valid data', () => {
  const validData = {
    path: '/api/test-endpoint',
    method: 'GET',
    name: 'Test Endpoint',
    description: 'A test endpoint',
    scriptCode: 'return { success: true };',
    timeoutSeconds: 30,
    isActive: true,
    config: {
      headers: { 'X-Custom': 'value' },
      maxRetries: 3,
      rateLimit: 100
    }
  };
  
  const result = CreateEndpointSchema.parse(validData);
  if (result.path !== '/api/test-endpoint') throw new Error('Path not parsed correctly');
});

testValidation('CreateEndpointSchema - invalid path', () => {
  const invalidData = {
    path: 'invalid-path', // Should start with /api/
    method: 'GET',
    name: 'Test',
    scriptCode: 'return {};'
  };
  
  try {
    CreateEndpointSchema.parse(invalidData);
    throw new Error('Should have failed validation');
  } catch (error: any) {
    if (!error.message.includes('Invalid')) throw new Error('Wrong error type');
  }
});

testValidation('UpdateEndpointSchema - partial update', () => {
  const partialData = {
    name: 'Updated Name',
    description: null // Should be allowed
  };
  
  const result = UpdateEndpointSchema.parse(partialData);
  if (result.name !== 'Updated Name') throw new Error('Name not parsed correctly');
  if (result.description !== null) throw new Error('Null description not preserved');
});

testValidation('QueryParamsSchema - with defaults', () => {
  const emptyParams = {};
  
  const result = QueryParamsSchema.parse(emptyParams);
  // Defaults should be applied but are optional
  console.log('Parsed query params:', result);
});

testValidation('QueryParamsSchema - with pagination', () => {
  const params = {
    page: '2',
    pageSize: '50',
    method: 'POST',
    search: 'test'
  };
  
  const result = QueryParamsSchema.parse(params);
  if (result.page !== 2) throw new Error('Page not coerced to number');
  if (result.pageSize !== 50) throw new Error('PageSize not coerced to number');
});

testValidation('QueryParamsSchema - max pageSize', () => {
  const params = {
    pageSize: '150' // Max is 100
  };
  
  try {
    QueryParamsSchema.parse(params);
    throw new Error('Should have failed validation');
  } catch (error: any) {
    if (!error.message.includes('100')) throw new Error('Wrong validation error');
  }
});

// Test JavaScript validation scenarios
testValidation('JavaScript validation - valid code', () => {
  const validCode = `
    async function handler(context) {
      const { page } = context;
      await page.goto('https://example.com');
      return { success: true };
    }
  `;
  
  // This would normally call validationService.validateJavaScript
  console.log('Would validate:', validCode.substring(0, 50) + '...');
});

testValidation('JavaScript validation - syntax error', () => {
  const invalidCode = `
    function handler(context {  // Missing closing paren
      return { success: true };
    }
  `;
  
  // This would normally call validationService.validateJavaScript
  console.log('Would validate:', invalidCode.substring(0, 50) + '...');
});

// Summary
console.log('\n=== Test Summary ===');
console.log('All manual validation tests completed');
console.log('To test actual API routes, run the development server and use curl or Postman');
console.log('\nExample curl commands:');
console.log('GET:    curl http://localhost:3000/api/endpoints');
console.log('POST:   curl -X POST http://localhost:3000/api/endpoints -H "Content-Type: application/json" -d \'{"path":"/api/test","method":"GET","name":"Test","scriptCode":"return {}"}\'');
console.log('PUT:    curl -X PUT http://localhost:3000/api/endpoints/{id} -H "Content-Type: application/json" -d \'{"name":"Updated"}\'');
console.log('DELETE: curl -X DELETE http://localhost:3000/api/endpoints/{id}');