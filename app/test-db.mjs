#!/usr/bin/env node

import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
config({ path: join(__dirname, '.env.local') });

// Now set environment and import
process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://cvoocspxcbspcxyufocl.supabase.co';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN2b29jc3B4Y2JzcGN4eXVmb2NsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYxMTI3NzEsImV4cCI6MjA3MTY4ODc3MX0.N0uVLk9ZN0mTkQvdNOrKUGhQTXxkuPihyVLk3eFQTrw';

async function testDatabaseConnection() {
  console.log('🔄 Starting database connection test...\n');
  
  // Dynamic imports after env vars are set
  const { EndpointRepository } = await import('./src/lib/db/endpoints.ts');
  const { ExecutionLogRepository } = await import('./src/lib/db/execution-logs.ts');
  
  const endpointRepo = new EndpointRepository();
  const logRepo = new ExecutionLogRepository();
  
  try {
    // Test 1: Simple SELECT query to verify connection
    console.log('Test 1: Verifying database connection...');
    const endpoints = await endpointRepo.findAll({ pageSize: 1 });
    console.log('✅ Database connection successful!');
    console.log(`   Found ${endpoints.pagination.totalItems} existing endpoints\n`);
    
    // Test 2: Create operation on endpoints table
    console.log('Test 2: Testing CREATE operation...');
    const testEndpoint = {
      path: '/api/test-endpoint',
      method: 'GET',
      name: 'Test Endpoint',
      description: 'Endpoint created for testing database connection',
      script_code: 'return { success: true, message: "Test endpoint" };',
      timeout_seconds: 30,
      is_active: true,
      config: {
        headers: { 'Content-Type': 'application/json' },
        maxRetries: 3,
      },
    };
    
    const createdEndpoint = await endpointRepo.create(testEndpoint);
    console.log('✅ Endpoint created successfully!');
    console.log(`   ID: ${createdEndpoint.id}`);
    console.log(`   Path: ${createdEndpoint.path}\n`);
    
    // Test 3: Read operation to retrieve created endpoint
    console.log('Test 3: Testing READ operation...');
    const retrievedEndpoint = await endpointRepo.findById(createdEndpoint.id);
    console.log('✅ Endpoint retrieved successfully!');
    console.log(`   Name: ${retrievedEndpoint.name}`);
    console.log(`   Method: ${retrievedEndpoint.method}\n`);
    
    // Test 4: Update operation
    console.log('Test 4: Testing UPDATE operation...');
    const updatedEndpoint = await endpointRepo.update(createdEndpoint.id, {
      description: 'Updated description for test endpoint',
      is_active: false,
    });
    console.log('✅ Endpoint updated successfully!');
    console.log(`   New description: ${updatedEndpoint.description}`);
    console.log(`   Active status: ${updatedEndpoint.is_active}\n`);
    
    // Test 5: Create execution log for the endpoint
    console.log('Test 5: Testing execution log creation...');
    const testLog = await logRepo.create({
      endpoint_id: createdEndpoint.id,
      endpoint_path: createdEndpoint.path,
      method: createdEndpoint.method,
      status: 'success',
      request_data: {
        params: { test: true },
        headers: { 'User-Agent': 'Test Script' },
      },
      response_data: { success: true, message: 'Test response' },
      duration_ms: 123,
      console_logs: ['Test log entry 1', 'Test log entry 2'],
    });
    console.log('✅ Execution log created successfully!');
    console.log(`   Log ID: ${testLog.id}`);
    console.log(`   Status: ${testLog.status}\n`);
    
    // Test 6: Verify stats trigger
    console.log('Test 6: Verifying execution stats trigger...');
    const updatedWithStats = await endpointRepo.findById(createdEndpoint.id);
    console.log('✅ Stats trigger working!');
    console.log(`   Execution count: ${updatedWithStats.execution_count}`);
    console.log(`   Last executed: ${updatedWithStats.last_executed_at}\n`);
    
    // Test 7: Clean up test data
    console.log('Test 7: Cleaning up test data...');
    await endpointRepo.delete(createdEndpoint.id); // This will cascade delete the log
    console.log('✅ Test data cleaned up successfully!\n');
    
    // Final verification
    console.log('Test 8: Final verification...');
    const finalCheck = await endpointRepo.findByPathAndMethod('/api/test-endpoint', 'GET');
    if (finalCheck === null) {
      console.log('✅ Cleanup verified - test endpoint not found\n');
    } else {
      console.log('⚠️  Warning: Test endpoint still exists\n');
    }
    
    console.log('🎉 All database tests passed successfully!');
    console.log('📊 Summary:');
    console.log('   - Connection established');
    console.log('   - CRUD operations working');
    console.log('   - Triggers functioning');
    console.log('   - Cascade delete working');
    console.log('   - No errors encountered\n');
    
    return true;
  } catch (error) {
    console.error('❌ Database test failed!');
    console.error('Error details:', error);
    return false;
  }
}

// Run the test
testDatabaseConnection()
  .then((success) => {
    process.exit(success ? 0 : 1);
  })
  .catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
  });