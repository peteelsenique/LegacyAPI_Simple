/**
 * Manual test suite for SandboxExecutor
 * Run with: node -r esbuild-register src/lib/__tests__/script-sandbox.test.ts
 */

import { SandboxExecutor } from '../script-sandbox';
import { ScriptExecutionOptions } from '@/types/sandbox';

// Test runner helper
let testCount = 0;
let passedTests = 0;
let failedTests = 0;

function test(name: string, fn: () => Promise<void>) {
  testCount++;
  return fn()
    .then(() => {
      passedTests++;
      console.log(`✅ ${name}`);
    })
    .catch((error) => {
      failedTests++;
      console.error(`❌ ${name}`);
      console.error(`   Error: ${error.message}`);
    });
}

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(message);
  }
}

async function runTests() {
  console.log('🧪 Running SandboxExecutor Tests...\n');

  const sandbox = new SandboxExecutor({
    memoryLimitMB: 256,
    timeoutSeconds: 5,
  });

  // Test 1: Basic script execution
  await test('Basic script execution', async () => {
    const result = await sandbox.executeScript(
      'return 42;',
      {},
      5000
    );
    assert(result.success === true, 'Execution should succeed');
    assert(result.data === 42, 'Should return correct value');
    assert(result.status === 'success', 'Status should be success');
  });

  // Test 2: Context injection
  await test('Context injection', async () => {
    const context = {
      request: {
        method: 'GET',
        params: { id: '123' },
      },
      config: {
        endpoint: {
          name: 'test-endpoint',
        },
      },
    };
    
    const result = await sandbox.executeScript(
      'return context.request.params.id;',
      context,
      5000
    );
    assert(result.success === true, 'Execution should succeed');
    assert(result.data === '123', 'Should access context values');
  });

  // Test 3: Console.log capture
  await test('Console.log capture', async () => {
    const result = await sandbox.executeScript(
      'console.log("test message"); return "done";',
      {},
      5000
    );
    assert(result.success === true, 'Execution should succeed');
    assert(result.logs?.includes('test message'), 'Should capture console.log');
  });

  // Test 4: Timeout enforcement
  await test('Timeout enforcement', async () => {
    const result = await sandbox.executeScript(
      'while(true) {}',
      {},
      1000 // 1 second timeout
    );
    assert(result.success === false, 'Execution should fail');
    assert(result.status === 'timeout', 'Status should be timeout');
    assert(result.error?.code === 'TIMEOUT_ERROR', 'Should have timeout error code');
  });

  // Test 5: Memory limit enforcement
  await test('Memory limit enforcement', async () => {
    const result = await sandbox.executeScript(
      `
      const huge = [];
      for (let i = 0; i < 100000000; i++) {
        huge.push(new Array(1000).fill('x'));
      }
      return huge.length;
      `,
      {},
      5000
    );
    assert(result.success === false, 'Execution should fail');
    assert(result.error?.code === 'MEMORY_LIMIT_ERROR' || result.error?.code === 'SCRIPT_ERROR', 
      'Should have memory or script error');
  });

  // Test 6: Security - Block fs access
  await test('Security - Block fs access', async () => {
    const result = await sandbox.executeScript(
      'return typeof fs;',
      {},
      5000
    );
    assert(result.success === true, 'Execution should complete');
    assert(result.data === 'undefined', 'fs should be undefined');
  });

  // Test 7: Security - Block require
  await test('Security - Block require', async () => {
    const result = await sandbox.executeScript(
      'return typeof require;',
      {},
      5000
    );
    assert(result.success === true, 'Execution should complete');
    assert(result.data === 'undefined', 'require should be undefined');
  });

  // Test 8: Security - Block process
  await test('Security - Block process', async () => {
    const result = await sandbox.executeScript(
      'return typeof process;',
      {},
      5000
    );
    assert(result.success === true, 'Execution should complete');
    assert(result.data === 'undefined', 'process should be undefined');
  });

  // Test 9: Security - Block network access
  await test('Security - Block network access', async () => {
    const result = await sandbox.executeScript(
      'return typeof fetch;',
      {},
      5000
    );
    assert(result.success === false || result.data === 'function', 
      'fetch should be blocked or throw error when used');
    
    if (result.data === 'function') {
      // Try to use fetch
      const fetchResult = await sandbox.executeScript(
        'try { fetch("http://example.com"); } catch(e) { return e.message; }',
        {},
        5000
      );
      assert(fetchResult.data?.includes('not allowed'), 'fetch usage should be blocked');
    }
  });

  // Test 10: Syntax error handling
  await test('Syntax error handling', async () => {
    const result = await sandbox.executeScript(
      'this is not valid javascript',
      {},
      5000
    );
    assert(result.success === false, 'Execution should fail');
    assert(result.error?.code === 'SCRIPT_ERROR', 'Should have script error code');
  });

  // Test 11: Runtime error handling
  await test('Runtime error handling', async () => {
    const result = await sandbox.executeScript(
      'throw new Error("Custom error");',
      {},
      5000
    );
    assert(result.success === false, 'Execution should fail');
    assert(result.error?.message?.includes('Custom error'), 'Should include error message');
  });

  // Test 12: Result capture for objects
  await test('Result capture for objects', async () => {
    const result = await sandbox.executeScript(
      'return { name: "test", value: 123 };',
      {},
      5000
    );
    assert(result.success === true, 'Execution should succeed');
    assert(result.data?.name === 'test', 'Should return object property');
    assert(result.data?.value === 123, 'Should return object value');
  });

  // Test 13: Result capture for arrays
  await test('Result capture for arrays', async () => {
    const result = await sandbox.executeScript(
      'return [1, 2, 3];',
      {},
      5000
    );
    assert(result.success === true, 'Execution should succeed');
    assert(Array.isArray(result.data), 'Should return array');
    assert(result.data?.length === 3, 'Should have correct length');
  });

  // Test 14: Execution time tracking
  await test('Execution time tracking', async () => {
    const result = await sandbox.executeScript(
      'return "quick";',
      {},
      5000
    );
    assert(result.success === true, 'Execution should succeed');
    assert(typeof result.executionTime === 'number', 'Should track execution time');
    assert(result.executionTime > 0, 'Execution time should be positive');
    assert(result.executionTime < 5000, 'Execution time should be less than timeout');
  });

  // Test 15: Multiple executions
  await test('Multiple executions', async () => {
    const result1 = await sandbox.executeScript('return 1;', {}, 5000);
    const result2 = await sandbox.executeScript('return 2;', {}, 5000);
    const result3 = await sandbox.executeScript('return 3;', {}, 5000);
    
    assert(result1.data === 1, 'First execution should return 1');
    assert(result2.data === 2, 'Second execution should return 2');
    assert(result3.data === 3, 'Third execution should return 3');
  });

  // Clean up
  await sandbox.dispose();

  // Print summary
  console.log('\n📊 Test Summary:');
  console.log(`   Total: ${testCount}`);
  console.log(`   Passed: ${passedTests}`);
  console.log(`   Failed: ${failedTests}`);
  
  if (failedTests === 0) {
    console.log('\n✨ All tests passed!');
  } else {
    console.log('\n⚠️ Some tests failed. Please review the errors above.');
    process.exit(1);
  }
}

// Run tests
runTests().catch((error) => {
  console.error('Test runner failed:', error);
  process.exit(1);
});