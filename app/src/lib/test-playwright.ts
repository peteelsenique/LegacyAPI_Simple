/**
 * Test script for Playwright browser automation
 * Verifies browser launch, page creation, navigation, and cleanup
 */

import { playwrightExecutor } from './playwright-executor';
import { chromium } from 'playwright';
import { playwrightConfig } from './config/playwright-config';

async function testBasicNavigation() {
  console.log('🧪 Starting Playwright test suite...\n');
  
  let allTestsPassed = true;
  
  // Test 1: Direct browser launch
  console.log('Test 1: Direct browser launch');
  try {
    const browser = await chromium.launch({ 
      headless: playwrightConfig.isHeadless() 
    });
    console.log('✅ Browser launched successfully');
    
    const page = await browser.newPage();
    console.log('✅ Page created successfully');
    
    await browser.close();
    console.log('✅ Browser closed successfully\n');
  } catch (error) {
    console.error('❌ Direct browser launch failed:', error);
    allTestsPassed = false;
  }
  
  // Test 2: Navigation to sample URL
  console.log('Test 2: Navigation test');
  try {
    const browser = await chromium.launch({ 
      headless: playwrightConfig.isHeadless() 
    });
    const page = await browser.newPage();
    
    await page.goto('https://example.com');
    console.log('✅ Navigation to example.com successful');
    
    const title = await page.title();
    console.log(`✅ Page title retrieved: "${title}"`);
    
    if (title === 'Example Domain') {
      console.log('✅ Title matches expected value');
    } else {
      console.error('❌ Title mismatch');
      allTestsPassed = false;
    }
    
    await browser.close();
    console.log('✅ Browser closed after navigation\n');
  } catch (error) {
    console.error('❌ Navigation test failed:', error);
    allTestsPassed = false;
  }
  
  // Test 3: PlaywrightExecutor initialization
  console.log('Test 3: PlaywrightExecutor initialization');
  try {
    await playwrightExecutor.initialize();
    console.log('✅ PlaywrightExecutor initialized');
    
    const stats = playwrightExecutor.getPoolStats();
    console.log(`✅ Browser pool stats: ${JSON.stringify(stats)}`);
    
    if (stats.total >= 1) {
      console.log('✅ At least one browser in pool');
    } else {
      console.error('❌ No browsers in pool');
      allTestsPassed = false;
    }
    console.log('');
  } catch (error) {
    console.error('❌ PlaywrightExecutor initialization failed:', error);
    allTestsPassed = false;
  }
  
  // Test 4: Memory cleanup
  console.log('Test 4: Memory cleanup test');
  try {
    // Get initial memory usage
    const initialMemory = process.memoryUsage();
    console.log(`Initial heap used: ${Math.round(initialMemory.heapUsed / 1024 / 1024)}MB`);
    
    // Create and close multiple browsers
    for (let i = 0; i < 3; i++) {
      const browser = await chromium.launch({ 
        headless: playwrightConfig.isHeadless() 
      });
      const page = await browser.newPage();
      await page.goto('https://example.com');
      await browser.close();
    }
    
    // Force garbage collection if available
    if (global.gc) {
      global.gc();
    }
    
    // Check memory after cleanup
    const finalMemory = process.memoryUsage();
    console.log(`Final heap used: ${Math.round(finalMemory.heapUsed / 1024 / 1024)}MB`);
    
    const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed;
    const increaseInMB = Math.round(memoryIncrease / 1024 / 1024);
    
    if (increaseInMB < 50) {
      console.log(`✅ Memory properly released (increase: ${increaseInMB}MB)`);
    } else {
      console.log(`⚠️ Higher memory usage detected (increase: ${increaseInMB}MB) - may be normal`);
    }
    console.log('');
  } catch (error) {
    console.error('❌ Memory cleanup test failed:', error);
    allTestsPassed = false;
  }
  
  // Test 5: Executor cleanup
  console.log('Test 5: Executor cleanup');
  try {
    await playwrightExecutor.cleanup();
    console.log('✅ PlaywrightExecutor cleanup successful');
    
    const finalStats = playwrightExecutor.getPoolStats();
    if (finalStats.total === 0) {
      console.log('✅ All browsers cleaned up');
    } else {
      console.error('❌ Browsers still in pool after cleanup');
      allTestsPassed = false;
    }
    console.log('');
  } catch (error) {
    console.error('❌ Executor cleanup failed:', error);
    allTestsPassed = false;
  }
  
  // Test 6: Configuration validation
  console.log('Test 6: Configuration validation');
  try {
    const config = playwrightConfig.getConfig();
    console.log('Configuration loaded:');
    console.log(`  Memory limit: ${config.memoryLimitMB}MB`);
    console.log(`  Timeout range: ${config.minTimeoutSeconds}-${config.maxTimeoutSeconds}s`);
    console.log(`  Default timeout: ${config.defaultTimeoutSeconds}s`);
    console.log(`  Max browsers: ${config.maxBrowsers}`);
    console.log(`  Headless mode: ${config.headless}`);
    
    // Validate timeout calculation
    const timeoutMs = playwrightConfig.getTimeoutMs(60);
    if (timeoutMs === 60000) {
      console.log('✅ Timeout calculation correct');
    } else {
      console.error('❌ Timeout calculation incorrect');
      allTestsPassed = false;
    }
    
    // Validate timeout bounds
    const minValidated = playwrightConfig.validateTimeout(2);
    const maxValidated = playwrightConfig.validateTimeout(400);
    
    if (minValidated === config.minTimeoutSeconds && maxValidated === config.maxTimeoutSeconds) {
      console.log('✅ Timeout validation working correctly');
    } else {
      console.error('❌ Timeout validation failed');
      allTestsPassed = false;
    }
    console.log('');
  } catch (error) {
    console.error('❌ Configuration validation failed:', error);
    allTestsPassed = false;
  }
  
  // Final summary
  console.log('========================================');
  if (allTestsPassed) {
    console.log('✅ ALL TESTS PASSED!');
    console.log('Playwright is properly configured and working.');
  } else {
    console.log('❌ SOME TESTS FAILED');
    console.log('Please review the errors above.');
  }
  console.log('========================================');
  
  return allTestsPassed;
}

// Run tests if this file is executed directly
if (require.main === module) {
  testBasicNavigation()
    .then(success => process.exit(success ? 0 : 1))
    .catch(error => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

export { testBasicNavigation };