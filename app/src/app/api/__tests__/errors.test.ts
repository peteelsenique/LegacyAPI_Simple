/**
 * Manual test file for error handling
 * Run with: npx tsx app/src/app/api/__tests__/errors.test.ts
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ApiError,
  ErrorCodes,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  BadRequestError,
  withErrorHandler,
  generateRequestId
} from '../_lib/errors';

// Test ApiError class
console.log('\n=== Testing ApiError Class ===');
const apiError = new ApiError(ErrorCodes.VALIDATION_ERROR, 400, 'Test error', { field: 'test' });
console.log('✅ ApiError created:', {
  code: apiError.code,
  statusCode: apiError.statusCode,
  message: apiError.message,
  details: apiError.details
});

// Test error factory functions
console.log('\n=== Testing Error Factories ===');
const errors = [
  ValidationError('Invalid input', { field: 'test' }),
  NotFoundError('User'),
  UnauthorizedError(),
  BadRequestError('Bad request', { reason: 'test' })
];

errors.forEach(error => {
  console.log(`✅ ${error.code}:`, {
    statusCode: error.statusCode,
    message: error.message
  });
});

// Test request ID generation
console.log('\n=== Testing Request ID Generation ===');
const requestIds = Array.from({ length: 5 }, () => generateRequestId());
const allUnique = new Set(requestIds).size === requestIds.length;
console.log('✅ Generated request IDs:', requestIds);
console.log(`✅ All IDs unique: ${allUnique}`);

// Test withErrorHandler middleware
console.log('\n=== Testing Error Handler Middleware ===');

async function testErrorHandler() {
  // Test successful response
  const successHandler = withErrorHandler(async (req: NextRequest) => {
    return NextResponse.json({ success: true, data: 'test' });
  });

  // Test ApiError handling
  const apiErrorHandler = withErrorHandler(async (req: NextRequest) => {
    throw new ApiError(ErrorCodes.NOT_FOUND, 404, 'Resource not found');
  });

  // Test Zod error handling
  const zodErrorHandler = withErrorHandler(async (req: NextRequest) => {
    const schema = z.object({ name: z.string() });
    schema.parse({ name: 123 }); // This will throw
  });

  // Test generic error handling
  const genericErrorHandler = withErrorHandler(async (req: NextRequest) => {
    throw new Error('Something went wrong');
  });

  // Create a mock request
  const mockRequest = new NextRequest('http://localhost:3000/api/test');

  try {
    // Test success
    const successResponse = await successHandler(mockRequest);
    const successData = await successResponse.json();
    console.log('✅ Success handler:', successData);
    console.log('✅ Request ID header:', successResponse.headers.get('X-Request-Id'));
  } catch (error) {
    console.error('❌ Success handler failed:', error);
  }

  try {
    // Test ApiError
    const apiErrorResponse = await apiErrorHandler(mockRequest);
    const apiErrorData = await apiErrorResponse.json();
    console.log('✅ ApiError handler:', {
      status: apiErrorResponse.status,
      error: apiErrorData.error
    });
  } catch (error) {
    console.error('❌ ApiError handler failed:', error);
  }

  try {
    // Test Zod error
    const zodErrorResponse = await zodErrorHandler(mockRequest);
    const zodErrorData = await zodErrorResponse.json();
    console.log('✅ Zod error handler:', {
      status: zodErrorResponse.status,
      error: zodErrorData.error
    });
  } catch (error) {
    console.error('❌ Zod error handler failed:', error);
  }

  try {
    // Test generic error
    const genericErrorResponse = await genericErrorHandler(mockRequest);
    const genericErrorData = await genericErrorResponse.json();
    console.log('✅ Generic error handler:', {
      status: genericErrorResponse.status,
      error: genericErrorData.error
    });
  } catch (error) {
    console.error('❌ Generic error handler failed:', error);
  }
}

// Run tests
testErrorHandler().then(() => {
  console.log('\n=== Error handling tests completed ===');
}).catch(error => {
  console.error('Test failed:', error);
});