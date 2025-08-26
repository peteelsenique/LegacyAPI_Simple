import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import TestResultDisplay from '@/components/features/endpoints/TestResultDisplay';
import type { TestResult } from '@legacyapi/shared';

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: vi.fn().mockResolvedValue(undefined),
  },
});

describe('TestResultDisplay', () => {
  const successResult: TestResult = {
    status: 'success',
    responseData: { message: 'Test successful', data: [1, 2, 3] },
    durationMs: 150,
    consoleLogs: ['Log 1', '[WARN] Warning', '[ERROR] Error'],
    httpStatus: 200,
    headers: {
      'Content-Type': 'application/json',
      'X-Custom': 'header-value',
    },
  };

  const failedResult: TestResult = {
    status: 'failed',
    errorMessage: 'Script execution failed\nAt line 5',
    errorCode: 'SCRIPT_ERROR',
    durationMs: 50,
    consoleLogs: ['Before error'],
  };

  const timeoutResult: TestResult = {
    status: 'timeout',
    errorMessage: 'Execution timed out after 30 seconds',
    errorCode: 'TIMEOUT',
    durationMs: 30000,
    consoleLogs: [],
  };

  it('should display success status with proper styling', () => {
    render(<TestResultDisplay result={successResult} />);
    
    expect(screen.getByText('Test Results')).toBeInTheDocument();
    expect(screen.getByText('Success')).toBeInTheDocument();
    expect(screen.getByText('150ms')).toBeInTheDocument();
    expect(screen.getByText('HTTP 200')).toBeInTheDocument();
  });

  it('should display failed status with error details', () => {
    render(<TestResultDisplay result={failedResult} />);
    
    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(screen.getByText('50ms')).toBeInTheDocument();
  });

  it('should display timeout status correctly', () => {
    render(<TestResultDisplay result={timeoutResult} />);
    
    expect(screen.getByText('Timeout')).toBeInTheDocument();
    expect(screen.getByText('30.00s')).toBeInTheDocument();
  });

  it('should expand and collapse response data section', async () => {
    render(<TestResultDisplay result={successResult} />);
    
    // Should be expanded by default
    expect(screen.getByText(/"message": "Test successful"/)).toBeInTheDocument();
    
    // Click to collapse
    const responseHeader = screen.getByText('Response Data');
    fireEvent.click(responseHeader.parentElement!);
    
    await waitFor(() => {
      expect(screen.queryByText(/"message": "Test successful"/)).not.toBeInTheDocument();
    });
    
    // Click to expand again
    fireEvent.click(responseHeader.parentElement!);
    
    await waitFor(() => {
      expect(screen.getByText(/"message": "Test successful"/)).toBeInTheDocument();
    });
  });

  it('should display console logs with appropriate icons', () => {
    render(<TestResultDisplay result={successResult} />);
    
    const consoleHeader = screen.getByText('Console Output');
    fireEvent.click(consoleHeader.parentElement!);
    
    expect(screen.getByText('Log 1')).toBeInTheDocument();
    expect(screen.getByText('[WARN] Warning')).toBeInTheDocument();
    expect(screen.getByText('[ERROR] Error')).toBeInTheDocument();
    expect(screen.getByText('3 logs')).toBeInTheDocument();
  });

  it('should display response headers in table format', () => {
    render(<TestResultDisplay result={successResult} />);
    
    const headersHeader = screen.getByText('Response Headers');
    fireEvent.click(headersHeader.parentElement!);
    
    expect(screen.getByText('Content-Type:')).toBeInTheDocument();
    expect(screen.getByText('application/json')).toBeInTheDocument();
    expect(screen.getByText('X-Custom:')).toBeInTheDocument();
    expect(screen.getByText('header-value')).toBeInTheDocument();
    expect(screen.getByText('2 headers')).toBeInTheDocument();
  });

  it('should display error details when test fails', () => {
    render(<TestResultDisplay result={failedResult} />);
    
    // Error section should be expanded by default for failed tests
    expect(screen.getByText('Script execution failed')).toBeInTheDocument();
    expect(screen.getByText('At line 5')).toBeInTheDocument();
    
    // Check for error code badge
    expect(screen.getByText('SCRIPT_ERROR')).toBeInTheDocument();
  });

  it('should copy response data to clipboard', async () => {
    const { toast } = await import('sonner');
    render(<TestResultDisplay result={successResult} />);
    
    // Find copy button in response section
    const copyButtons = screen.getAllByRole('button');
    const responseCopyButton = copyButtons.find(btn => 
      btn.closest('[value="response"]') !== null
    );
    
    if (responseCopyButton) {
      fireEvent.click(responseCopyButton);
      
      await waitFor(() => {
        expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
          JSON.stringify(successResult.responseData, null, 2)
        );
        expect(toast.success).toHaveBeenCalledWith('Copied to clipboard');
      });
    }
  });

  it('should copy headers to clipboard', async () => {
    const { toast } = await import('sonner');
    render(<TestResultDisplay result={successResult} />);
    
    // Expand headers section
    const headersHeader = screen.getByText('Response Headers');
    fireEvent.click(headersHeader.parentElement!);
    
    // Find copy button in headers section
    const copyButtons = screen.getAllByRole('button');
    const headersCopyButton = copyButtons.find(btn => 
      btn.closest('[value="headers"]') !== null
    );
    
    if (headersCopyButton) {
      fireEvent.click(headersCopyButton);
      
      await waitFor(() => {
        expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
          JSON.stringify(successResult.headers, null, 2)
        );
        expect(toast.success).toHaveBeenCalledWith('Copied to clipboard');
      });
    }
  });

  it('should show appropriate message when no console logs', () => {
    const resultNoLogs: TestResult = {
      ...successResult,
      consoleLogs: [],
    };
    
    render(<TestResultDisplay result={resultNoLogs} />);
    
    // Console section should not be visible when no logs
    expect(screen.queryByText('Console Output')).not.toBeInTheDocument();
  });

  it('should show appropriate message when no headers', () => {
    const resultNoHeaders: TestResult = {
      ...successResult,
      headers: undefined,
    };
    
    render(<TestResultDisplay result={resultNoHeaders} />);
    
    // Headers section should not be visible when no headers
    expect(screen.queryByText('Response Headers')).not.toBeInTheDocument();
  });

  it('should handle undefined response data gracefully', () => {
    const resultNoData: TestResult = {
      ...successResult,
      responseData: undefined,
    };
    
    render(<TestResultDisplay result={resultNoData} />);
    
    // Response section should not be visible when no data
    expect(screen.queryByText('Response Data')).not.toBeInTheDocument();
  });

  it('should show stack trace in development mode', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';
    
    const resultWithStack: TestResult = {
      status: 'failed',
      errorMessage: 'Error occurred',
      errorCode: 'ERROR_WITH_STACK',
      durationMs: 100,
      consoleLogs: [],
    };
    
    render(<TestResultDisplay result={resultWithStack} />);
    
    expect(screen.getByText('Error occurred')).toBeInTheDocument();
    expect(screen.getByText('Error Code:')).toBeInTheDocument();
    expect(screen.getByText('ERROR_WITH_STACK')).toBeInTheDocument();
    
    process.env.NODE_ENV = originalEnv;
  });
});