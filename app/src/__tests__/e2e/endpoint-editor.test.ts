import { test, expect } from '@playwright/test';

test.describe('Endpoint Editor E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the endpoints page
    await page.goto('http://localhost:3000/endpoints');
  });

  test('should create a new endpoint', async ({ page }) => {
    // Click on Create Endpoint button
    await page.click('text=Create Endpoint');
    
    // Wait for navigation to new endpoint page
    await expect(page).toHaveURL(/\/endpoints\/new/);
    
    // Fill in the form
    await page.fill('input[name="name"]', 'Test Web Scraper');
    await page.fill('input[name="path"]', '/api/test-scraper');
    await page.selectOption('select[name="method"]', 'GET');
    await page.fill('textarea[name="description"]', 'A test endpoint for web scraping');
    
    // Set timeout using slider
    const slider = page.locator('input[type="range"]');
    await slider.fill('60');
    
    // Add script code in Monaco editor
    const editor = page.locator('.monaco-editor');
    await editor.click();
    await page.keyboard.type(`
async function execute(context) {
  const { page } = context;
  await page.goto('https://example.com');
  const title = await page.title();
  return { success: true, data: { title } };
}
return execute(context);
    `.trim());
    
    // Save the endpoint
    await page.click('button:has-text("Create Endpoint")');
    
    // Verify success toast
    await expect(page.locator('text=Endpoint created successfully')).toBeVisible();
    
    // Verify redirect to edit page
    await expect(page).toHaveURL(/\/endpoints\/[a-zA-Z0-9-]+$/);
  });

  test('should validate form fields', async ({ page }) => {
    await page.click('text=Create Endpoint');
    
    // Try to submit empty form
    await page.click('button:has-text("Create Endpoint")');
    
    // Check for validation errors
    await expect(page.locator('text=Name is required')).toBeVisible();
    await expect(page.locator('text=Script code is required')).toBeVisible();
    
    // Test invalid path format
    await page.fill('input[name="path"]', 'invalid-path');
    await page.click('button:has-text("Create Endpoint")');
    await expect(page.locator('text=Path must start with /api/')).toBeVisible();
  });

  test('should warn about unsaved changes', async ({ page, context }) => {
    await page.click('text=Create Endpoint');
    
    // Make changes to form
    await page.fill('input[name="name"]', 'Test Endpoint');
    
    // Try to navigate away
    page.on('dialog', dialog => {
      expect(dialog.message()).toContain('unsaved changes');
      dialog.dismiss();
    });
    
    await page.click('text=Cancel');
    
    // Verify we're still on the same page
    await expect(page).toHaveURL(/\/endpoints\/new/);
  });

  test('should load and use script templates', async ({ page }) => {
    await page.click('text=Create Endpoint');
    
    // Select a template
    await page.click('text=Select a template');
    await page.click('text=Basic Web Scraper');
    
    // Verify template code is loaded
    const editorContent = await page.locator('.monaco-editor').textContent();
    expect(editorContent).toContain('Basic Web Scraper');
    expect(editorContent).toContain('await page.goto');
  });

  test('should validate JavaScript syntax in real-time', async ({ page }) => {
    await page.click('text=Create Endpoint');
    
    // Enter invalid JavaScript
    const editor = page.locator('.monaco-editor');
    await editor.click();
    await page.keyboard.type('function invalid() {');
    
    // Wait for validation
    await page.waitForTimeout(600); // Debounce delay
    
    // Check for syntax error display
    await expect(page.locator('text=/Line.*Syntax error/i')).toBeVisible();
    
    // Verify save button is disabled
    const saveButton = page.locator('button:has-text("Create Endpoint")');
    await expect(saveButton).toBeDisabled();
  });

  test('should edit existing endpoint', async ({ page }) => {
    // Create a mock endpoint first (in a real scenario, this would exist)
    // For testing, we'll navigate directly to an edit page
    await page.goto('http://localhost:3000/endpoints/test-endpoint-id');
    
    // Verify form is pre-populated
    await expect(page.locator('input[name="name"]')).toHaveValue(/./);
    
    // Make changes
    await page.fill('input[name="name"]', 'Updated Endpoint Name');
    
    // Save changes
    await page.click('button:has-text("Save Changes")');
    
    // Verify success
    await expect(page.locator('text=Endpoint updated successfully')).toBeVisible();
  });

  test('should test endpoint execution', async ({ page }) => {
    await page.click('text=Create Endpoint');
    
    // Add minimal valid data
    await page.fill('input[name="name"]', 'Test Endpoint');
    await page.fill('input[name="path"]', '/api/test');
    
    // Add test script
    const editor = page.locator('.monaco-editor');
    await editor.click();
    await page.keyboard.type('return { success: true, data: "test" };');
    
    // Open test panel
    await page.click('text=Show Test Panel');
    
    // Add test data
    await page.fill('textarea[placeholder*="test data"]', '{"params": {"test": true}}');
    
    // Run test
    await page.click('button:has-text("Run Test")');
    
    // Check for results
    await expect(page.locator('text=Success')).toBeVisible();
    await expect(page.locator('text="test"')).toBeVisible();
  });

  test('should handle responsive design on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    await page.goto('http://localhost:3000/endpoints/new');
    
    // Verify mobile layout
    const formFields = page.locator('.grid');
    const classes = await formFields.getAttribute('class');
    expect(classes).toContain('grid-cols-1');
    
    // Verify buttons are stacked on mobile
    const buttonContainer = page.locator('button:has-text("Create Endpoint")').locator('..');
    const buttonClasses = await buttonContainer.getAttribute('class');
    expect(buttonClasses).toContain('flex-col');
  });
});

test.describe('Endpoint Editor Accessibility', () => {
  test('should have proper ARIA labels and keyboard navigation', async ({ page }) => {
    await page.goto('http://localhost:3000/endpoints/new');
    
    // Check for form labels
    await expect(page.locator('label:has-text("Endpoint Name")')).toBeVisible();
    await expect(page.locator('label:has-text("Path")')).toBeVisible();
    
    // Test keyboard navigation
    await page.keyboard.press('Tab');
    const focusedElement = await page.evaluate(() => document.activeElement?.tagName);
    expect(focusedElement).toBeTruthy();
    
    // Test form submission with Enter key
    await page.fill('input[name="name"]', 'Test');
    await page.fill('input[name="path"]', '/api/test');
    await page.keyboard.press('Enter');
    
    // Should trigger validation for missing script code
    await expect(page.locator('text=Script code is required')).toBeVisible();
  });

  test('should support keyboard shortcuts', async ({ page }) => {
    await page.goto('http://localhost:3000/endpoints/new');
    
    // Fill in required fields
    await page.fill('input[name="name"]', 'Test');
    await page.fill('input[name="path"]', '/api/test');
    
    // Add script code
    const editor = page.locator('.monaco-editor');
    await editor.click();
    await page.keyboard.type('return { success: true };');
    
    // Test Ctrl+S shortcut for save
    await page.keyboard.press('Control+s');
    
    // Should attempt to save
    await expect(page.locator('text=/Creating|Saving/i')).toBeVisible();
  });
});