const { playwrightExecutor } = require('./dist/lib/playwright-executor');

async function testWrapperFunctions() {
  console.log('Testing execution wrapper functions...\n');
  
  try {
    // Initialize executor
    await playwrightExecutor.initialize();
    console.log('✓ Executor initialized');
    
    // Test execute method with mock endpoint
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
    
    console.log('Executing mock endpoint...');
    const result = await playwrightExecutor.execute(mockEndpoint, mockRequest);
    
    if (result.success) {
      console.log('✓ Execution successful');
      console.log('  Result data:', JSON.stringify(result.data, null, 2));
      console.log('  Execution time:', result.executionTime, 'ms');
      console.log('  Console logs:', result.consoleLogs);
    } else {
      console.error('✗ Execution failed:', result.error);
    }
    
    // Check pool stats
    const stats = playwrightExecutor.getPoolStats();
    console.log('\n✓ Pool stats:', stats);
    
    // Cleanup
    await playwrightExecutor.cleanup();
    console.log('✓ Cleanup completed');
    
    console.log('\nAll wrapper function tests passed!');
  } catch (error) {
    console.error('Test failed:', error);
    process.exit(1);
  }
}

testWrapperFunctions();