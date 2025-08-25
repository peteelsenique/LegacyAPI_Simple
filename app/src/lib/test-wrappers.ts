/**
 * Test execution wrapper functions
 */

import { playwrightExecutor } from './playwright-executor';
import * as utils from './playwright-utils';

async function testWrapperFunctions() {
  console.log('🧪 Testing execution wrapper functions...\n');
  
  let allPassed = true;
  
  try {
    // Test 1: Sleep utility
    console.log('Test 1: Sleep utility');
    const start = Date.now();
    await utils.sleep(100);
    const elapsed = Date.now() - start;
    if (elapsed >= 100 && elapsed < 150) {
      console.log('✅ Sleep utility works correctly\n');
    } else {
      console.error('❌ Sleep utility timing incorrect\n');
      allPassed = false;
    }
    
    // Test 2: Timeout wrapper
    console.log('Test 2: Timeout wrapper');
    try {
      await utils.withTimeout(
        utils.sleep(100),
        50,
        'Should timeout'
      );
      console.error('❌ Timeout should have triggered\n');
      allPassed = false;
    } catch (error: any) {
      if (error.message === 'Should timeout') {
        console.log('✅ Timeout wrapper works correctly\n');
      } else {
        console.error('❌ Wrong timeout error\n');
        allPassed = false;
      }
    }
    
    // Test 3: Console utilities
    console.log('Test 3: Console utilities');
    const logs: string[] = [];
    const execUtils = utils.createExecutionUtils(logs);
    
    execUtils.log('Test log');
    execUtils.info('Test info');
    execUtils.warn('Test warning');
    execUtils.error('Test error');
    
    if (logs.length === 4 &&
        logs[0] === '[log] Test log' &&
        logs[1] === '[info] Test info' &&
        logs[2] === '[warn] Test warning' &&
        logs[3] === '[error] Test error') {
      console.log('✅ Console utilities work correctly\n');
    } else {
      console.error('❌ Console utilities failed\n');
      allPassed = false;
    }
    
    // Test 4: Memory monitoring
    console.log('Test 4: Memory monitoring');
    const memoryMB = utils.getMemoryUsageMB();
    console.log(`  Current memory: ${memoryMB}MB`);
    
    const isExceeded = utils.isMemoryExceeded();
    console.log(`  Memory exceeded (>256MB): ${isExceeded}`);
    
    if (typeof memoryMB === 'number' && memoryMB > 0) {
      console.log('✅ Memory monitoring works\n');
    } else {
      console.error('❌ Memory monitoring failed\n');
      allPassed = false;
    }
    
    // Test 5: Executor with wrapper functions
    console.log('Test 5: Executor with wrapper functions');
    await playwrightExecutor.initialize();
    
    const mockEndpoint = {
      id: 'test-123',
      path: '/api/test',
      method: 'GET',
      name: 'Test Endpoint',
      scriptCode: '// Test script',
      timeoutSeconds: 30,
    };
    
    const mockRequest = {
      method: 'GET',
      params: { test: 'value' },
      headers: { 'Content-Type': 'application/json' },
    };
    
    const result = await playwrightExecutor.execute(mockEndpoint, mockRequest);
    
    if (result.success) {
      console.log('✅ Execution with wrappers successful');
      console.log(`  Execution time: ${result.executionTime}ms`);
      console.log(`  Has context data: ${!!result.data}`);
      console.log(`  Has console logs array: ${Array.isArray(result.consoleLogs)}\n`);
    } else {
      console.error('❌ Execution failed:', result.error, '\n');
      allPassed = false;
    }
    
    // Test 6: Cleanup with safety wrapper
    console.log('Test 6: Safe cleanup');
    const cleanupExecuted = await utils.executeWithSafety(
      5,
      async () => {
        await playwrightExecutor.cleanup();
        return true;
      },
      async () => {
        console.log('  Cleanup callback executed');
      }
    );
    
    if (cleanupExecuted) {
      console.log('✅ Safe cleanup executed successfully\n');
    } else {
      console.error('❌ Safe cleanup failed\n');
      allPassed = false;
    }
    
    // Final summary
    console.log('========================================');
    if (allPassed) {
      console.log('✅ ALL WRAPPER FUNCTION TESTS PASSED!');
    } else {
      console.log('❌ SOME WRAPPER TESTS FAILED');
    }
    console.log('========================================');
    
    return allPassed;
    
  } catch (error) {
    console.error('Fatal test error:', error);
    return false;
  }
}

// Run if executed directly
if (require.main === module) {
  testWrapperFunctions()
    .then(success => process.exit(success ? 0 : 1))
    .catch(error => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

export { testWrapperFunctions };