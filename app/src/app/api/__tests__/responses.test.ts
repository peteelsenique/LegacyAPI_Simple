/**
 * Manual test file for response formatters
 * Run with: npx tsx app/src/app/api/__tests__/responses.test.ts
 */

import {
  successResponse,
  paginatedResponse,
  createdResponse,
  noContentResponse,
  acceptedResponse,
  isSuccessResponse,
  isErrorResponse,
  isPaginatedResponse,
  getCorsHeaders,
  getCacheHeaders,
  mergeHeaders
} from '../_lib/responses';

console.log('\n=== Testing Response Formatters ===');

// Test success response
const success = successResponse({ id: 1, name: 'Test' });
success.json().then(data => {
  console.log('✅ Success response:', data);
  console.log('  Status:', success.status);
});

// Test paginated response
const paginated = paginatedResponse(
  [{ id: 1 }, { id: 2 }],
  1,
  10,
  25
);
paginated.json().then(data => {
  console.log('✅ Paginated response:', data);
  console.log('  Status:', paginated.status);
});

// Test created response
const created = createdResponse({ id: 1, name: 'New Item' });
created.json().then(data => {
  console.log('✅ Created response:', data);
  console.log('  Status:', created.status);
});

// Test accepted response
const accepted = acceptedResponse({ status: 'processing' });
accepted.json().then(data => {
  console.log('✅ Accepted response:', data);
  console.log('  Status:', accepted.status);
});

// Test no content response
const noContent = noContentResponse();
console.log('✅ No content response:');
console.log('  Status:', noContent.status);
console.log('  Body:', noContent.body);

// Test type guards
console.log('\n=== Testing Type Guards ===');

const testData = [
  { success: true, data: 'test' },
  { success: false, error: { code: 'ERROR', message: 'Test' } },
  { success: true, data: [], pagination: { page: 1, pageSize: 10, totalPages: 1, totalItems: 0 } },
  { invalid: 'data' }
];

testData.forEach((data, index) => {
  console.log(`Test data #${index + 1}:`);
  console.log('  isSuccessResponse:', isSuccessResponse(data));
  console.log('  isErrorResponse:', isErrorResponse(data));
  console.log('  isPaginatedResponse:', isPaginatedResponse(data));
});

// Test header helpers
console.log('\n=== Testing Header Helpers ===');

const corsHeaders = getCorsHeaders('https://example.com');
console.log('✅ CORS headers:', corsHeaders);

const noCacheHeaders = getCacheHeaders();
console.log('✅ No-cache headers:', noCacheHeaders);

const cacheHeaders = getCacheHeaders(3600, 7200);
console.log('✅ Cache headers:', cacheHeaders);

const merged = mergeHeaders(
  corsHeaders,
  cacheHeaders,
  { 'X-Custom': 'value' }
);
console.log('✅ Merged headers:', merged);

console.log('\n=== Response formatter tests completed ===');