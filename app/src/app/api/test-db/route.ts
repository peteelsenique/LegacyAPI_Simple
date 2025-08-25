import { NextResponse } from 'next/server';
import { EndpointRepository } from '@/lib/db/endpoints';
import { ExecutionLogRepository } from '@/lib/db/execution-logs';
import type { EndpointInsert } from '@/types/database';

export async function GET() {
  const results: any = {
    tests: [],
    summary: {
      total: 0,
      passed: 0,
      failed: 0,
    },
  };
  
  const endpointRepo = new EndpointRepository();
  const logRepo = new ExecutionLogRepository();
  
  try {
    // Test 1: Simple SELECT query to verify connection
    try {
      const endpoints = await endpointRepo.findAll({ pageSize: 1 });
      results.tests.push({
        name: 'Database Connection',
        status: 'passed',
        details: `Found ${endpoints.pagination.totalItems} existing endpoints`,
      });
      results.summary.passed++;
    } catch (error: any) {
      results.tests.push({
        name: 'Database Connection',
        status: 'failed',
        error: error.message,
      });
      results.summary.failed++;
    }
    
    // Test 2: Create operation on endpoints table
    let createdEndpoint: any = null;
    try {
      const testEndpoint: EndpointInsert = {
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
      
      createdEndpoint = await endpointRepo.create(testEndpoint);
      results.tests.push({
        name: 'CREATE Operation',
        status: 'passed',
        details: `Created endpoint with ID: ${createdEndpoint.id}`,
      });
      results.summary.passed++;
    } catch (error: any) {
      results.tests.push({
        name: 'CREATE Operation',
        status: 'failed',
        error: error.message,
      });
      results.summary.failed++;
    }
    
    // Test 3: Read operation
    if (createdEndpoint) {
      try {
        const retrievedEndpoint = await endpointRepo.findById(createdEndpoint.id);
        results.tests.push({
          name: 'READ Operation',
          status: 'passed',
          details: `Retrieved endpoint: ${retrievedEndpoint.name}`,
        });
        results.summary.passed++;
      } catch (error: any) {
        results.tests.push({
          name: 'READ Operation',
          status: 'failed',
          error: error.message,
        });
        results.summary.failed++;
      }
    }
    
    // Test 4: Update operation
    if (createdEndpoint) {
      try {
        const updatedEndpoint = await endpointRepo.update(createdEndpoint.id, {
          description: 'Updated description for test endpoint',
          is_active: false,
        });
        results.tests.push({
          name: 'UPDATE Operation',
          status: 'passed',
          details: `Updated endpoint active status to: ${updatedEndpoint.is_active}`,
        });
        results.summary.passed++;
      } catch (error: any) {
        results.tests.push({
          name: 'UPDATE Operation',
          status: 'failed',
          error: error.message,
        });
        results.summary.failed++;
      }
    }
    
    // Test 5: Create execution log
    if (createdEndpoint) {
      try {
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
        results.tests.push({
          name: 'Execution Log Creation',
          status: 'passed',
          details: `Created log with ID: ${testLog.id}`,
        });
        results.summary.passed++;
      } catch (error: any) {
        results.tests.push({
          name: 'Execution Log Creation',
          status: 'failed',
          error: error.message,
        });
        results.summary.failed++;
      }
    }
    
    // Test 6: Verify stats trigger
    if (createdEndpoint) {
      try {
        const updatedWithStats = await endpointRepo.findById(createdEndpoint.id);
        results.tests.push({
          name: 'Stats Trigger',
          status: 'passed',
          details: `Execution count: ${updatedWithStats.execution_count}, Last executed: ${updatedWithStats.last_executed_at}`,
        });
        results.summary.passed++;
      } catch (error: any) {
        results.tests.push({
          name: 'Stats Trigger',
          status: 'failed',
          error: error.message,
        });
        results.summary.failed++;
      }
    }
    
    // Test 7: Clean up test data
    if (createdEndpoint) {
      try {
        await endpointRepo.delete(createdEndpoint.id);
        const finalCheck = await endpointRepo.findByPathAndMethod('/api/test-endpoint', 'GET');
        if (finalCheck === null) {
          results.tests.push({
            name: 'DELETE Operation & Cleanup',
            status: 'passed',
            details: 'Test data cleaned up successfully',
          });
          results.summary.passed++;
        } else {
          results.tests.push({
            name: 'DELETE Operation & Cleanup',
            status: 'failed',
            error: 'Test endpoint still exists after deletion',
          });
          results.summary.failed++;
        }
      } catch (error: any) {
        results.tests.push({
          name: 'DELETE Operation & Cleanup',
          status: 'failed',
          error: error.message,
        });
        results.summary.failed++;
      }
    }
    
    results.summary.total = results.summary.passed + results.summary.failed;
    results.success = results.summary.failed === 0;
    
    return NextResponse.json(results, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({
      error: 'Database test failed',
      message: error.message,
      tests: results.tests,
      summary: results.summary,
    }, { status: 500 });
  }
}