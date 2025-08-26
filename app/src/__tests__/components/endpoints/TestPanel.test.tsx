import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import TestPanel from '@/components/features/endpoints/TestPanel';
import type { TestResult, TestExample } from '@legacyapi/shared';

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('TestPanel', () => {
  const mockOnTestExecute = vi.fn();
  const mockOnSaveExample = vi.fn();
  
  const defaultProps = {
    scriptCode: 'console.log("test");',
    timeoutSeconds: 30,
    onTestExecute: mockOnTestExecute,
    onSaveExample: mockOnSaveExample,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should render test panel with collapsed state initially', () => {
    render(<TestPanel {...defaultProps} />);
    
    expect(screen.getByText('Test Execution Panel')).toBeInTheDocument();
    expect(screen.queryByText('Test Data Input')).not.toBeInTheDocument();
  });

  it('should expand panel when clicked', async () => {
    render(<TestPanel {...defaultProps} />);
    
    const header = screen.getByText('Test Execution Panel');
    fireEvent.click(header.parentElement!.parentElement!);
    
    await waitFor(() => {
      expect(screen.getByText('Test Data Input')).toBeInTheDocument();
      expect(screen.getByText('Run Test')).toBeInTheDocument();
    });
  });

  it('should validate JSON in test data fields', async () => {
    const { toast } = await import('sonner');
    render(<TestPanel {...defaultProps} />);
    
    // Expand panel
    const header = screen.getByText('Test Execution Panel');
    fireEvent.click(header.parentElement!.parentElement!);
    
    // Enter invalid JSON
    const paramsTab = await screen.findByRole('tab', { name: /Parameters/i });
    fireEvent.click(paramsTab);
    
    const paramsInput = screen.getByPlaceholderText(/id.*123/);
    await userEvent.clear(paramsInput);
    await userEvent.type(paramsInput, 'invalid json');
    
    // Try to run test
    const runButton = screen.getByRole('button', { name: /Run Test/i });
    fireEvent.click(runButton);
    
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('Invalid JSON'));
    expect(mockOnTestExecute).not.toHaveBeenCalled();
  });

  it('should execute test with valid data', async () => {
    const testResult: TestResult = {
      status: 'success',
      responseData: { message: 'Test passed' },
      durationMs: 100,
      consoleLogs: ['Test log'],
      httpStatus: 200,
    };
    
    mockOnTestExecute.mockResolvedValueOnce(testResult);
    
    render(<TestPanel {...defaultProps} />);
    
    // Expand panel
    const header = screen.getByText('Test Execution Panel');
    fireEvent.click(header.parentElement!.parentElement!);
    
    // Run test
    const runButton = await screen.findByRole('button', { name: /Run Test/i });
    fireEvent.click(runButton);
    
    await waitFor(() => {
      expect(mockOnTestExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          scriptCode: 'console.log("test");',
          timeoutSeconds: 30,
          testData: expect.objectContaining({
            params: {},
            body: {},
            headers: {},
          }),
        })
      );
    });
    
    // Check result display
    await waitFor(() => {
      expect(screen.getByText('Test Results')).toBeInTheDocument();
      expect(screen.getByText('success')).toBeInTheDocument();
      expect(screen.getByText('100ms')).toBeInTheDocument();
    });
  });

  it('should load test example when selected', async () => {
    const testExamples: TestExample[] = [
      {
        id: 'example-1',
        name: 'Example Test',
        description: 'Test description',
        testData: {
          params: { id: '123' },
          body: { name: 'Test' },
          headers: { 'X-Test': 'value' },
        },
        createdAt: new Date().toISOString(),
      },
    ];
    
    render(<TestPanel {...defaultProps} testExamples={testExamples} />);
    
    // Expand panel
    const header = screen.getByText('Test Execution Panel');
    fireEvent.click(header.parentElement!.parentElement!);
    
    // Select example
    const selector = await screen.findByText('Load an example...');
    fireEvent.click(selector);
    
    const exampleOption = await screen.findByText('Example Test');
    fireEvent.click(exampleOption);
    
    // Check if data is loaded into fields
    const paramsTab = screen.getByRole('tab', { name: /Parameters/i });
    fireEvent.click(paramsTab);
    
    await waitFor(() => {
      const paramsInput = screen.getByPlaceholderText(/id.*123/) as HTMLTextAreaElement;
      expect(paramsInput.value).toContain('"id": "123"');
    });
  });

  it('should save test as example on successful test', async () => {
    const testResult: TestResult = {
      status: 'success',
      responseData: { message: 'Test passed' },
      durationMs: 100,
      consoleLogs: [],
      httpStatus: 200,
    };
    
    mockOnTestExecute.mockResolvedValueOnce(testResult);
    mockOnSaveExample.mockResolvedValueOnce(undefined);
    
    // Mock prompt
    const originalPrompt = window.prompt;
    window.prompt = vi.fn()
      .mockReturnValueOnce('My Example')
      .mockReturnValueOnce('Example description');
    
    render(<TestPanel {...defaultProps} />);
    
    // Expand and run test
    const header = screen.getByText('Test Execution Panel');
    fireEvent.click(header.parentElement!.parentElement!);
    
    const runButton = await screen.findByRole('button', { name: /Run Test/i });
    fireEvent.click(runButton);
    
    // Wait for results
    await waitFor(() => {
      expect(screen.getByText('Test Results')).toBeInTheDocument();
    });
    
    // Save as example
    const saveButton = screen.getByRole('button', { name: /Save as Example/i });
    fireEvent.click(saveButton);
    
    await waitFor(() => {
      expect(mockOnSaveExample).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'My Example',
          description: 'Example description',
          expectedStatus: 200,
        })
      );
    });
    
    // Restore prompt
    window.prompt = originalPrompt;
  });

  it('should display console logs in result', async () => {
    const testResult: TestResult = {
      status: 'success',
      responseData: { message: 'Test passed' },
      durationMs: 100,
      consoleLogs: [
        'Regular log',
        '[WARN] Warning message',
        '[ERROR] Error message',
      ],
      httpStatus: 200,
    };
    
    mockOnTestExecute.mockResolvedValueOnce(testResult);
    
    render(<TestPanel {...defaultProps} />);
    
    // Expand and run test
    const header = screen.getByText('Test Execution Panel');
    fireEvent.click(header.parentElement!.parentElement!);
    
    const runButton = await screen.findByRole('button', { name: /Run Test/i });
    fireEvent.click(runButton);
    
    // Wait for results
    await waitFor(() => {
      expect(screen.getByText('Test Results')).toBeInTheDocument();
    });
    
    // Check console tab
    const consoleTab = screen.getByRole('tab', { name: /Console/i });
    fireEvent.click(consoleTab);
    
    expect(screen.getByText('Regular log')).toBeInTheDocument();
    expect(screen.getByText('[WARN] Warning message')).toBeInTheDocument();
    expect(screen.getByText('[ERROR] Error message')).toBeInTheDocument();
  });

  it('should display error details on failed test', async () => {
    const testResult: TestResult = {
      status: 'failed',
      errorMessage: 'Test execution failed',
      errorCode: 'EXECUTION_ERROR',
      durationMs: 50,
      consoleLogs: [],
    };
    
    mockOnTestExecute.mockResolvedValueOnce(testResult);
    
    render(<TestPanel {...defaultProps} />);
    
    // Expand and run test
    const header = screen.getByText('Test Execution Panel');
    fireEvent.click(header.parentElement!.parentElement!);
    
    const runButton = await screen.findByRole('button', { name: /Run Test/i });
    fireEvent.click(runButton);
    
    // Wait for results
    await waitFor(() => {
      expect(screen.getByText('Test Results')).toBeInTheDocument();
      expect(screen.getByText('failed')).toBeInTheDocument();
    });
    
    // Check error tab
    const errorTab = screen.getByRole('tab', { name: /Errors/i });
    fireEvent.click(errorTab);
    
    expect(screen.getByText(/Test execution failed/)).toBeInTheDocument();
  });

  it('should handle keyboard shortcut for test execution', async () => {
    const testResult: TestResult = {
      status: 'success',
      responseData: { message: 'Test passed' },
      durationMs: 100,
      consoleLogs: [],
    };
    
    mockOnTestExecute.mockResolvedValueOnce(testResult);
    
    render(<TestPanel {...defaultProps} />);
    
    // Expand panel first
    const header = screen.getByText('Test Execution Panel');
    fireEvent.click(header.parentElement!.parentElement!);
    
    // Trigger keyboard shortcut
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    
    await waitFor(() => {
      expect(mockOnTestExecute).toHaveBeenCalled();
    });
  });
});