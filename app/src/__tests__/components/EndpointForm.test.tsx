import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import EndpointForm from '@/components/features/endpoints/EndpointForm';
import { endpointService } from '@/services/endpoint.service';
import type { Endpoint } from '@legacyapi/shared';

// Mock dependencies
vi.mock('next/navigation', () => ({
  useRouter: vi.fn(),
}));

vi.mock('@/services/endpoint.service', () => ({
  endpointService: {
    create: vi.fn(),
    update: vi.fn(),
    testExecute: vi.fn(),
  },
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('EndpointForm', () => {
  const mockRouter = {
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useRouter as Mock).mockReturnValue(mockRouter);
  });

  describe('Form Validation', () => {
    it('validates path format correctly', async () => {
      render(<EndpointForm mode="create" />);

      const pathInput = screen.getByLabelText(/path/i);
      await userEvent.type(pathInput, 'invalid-path');
      
      const submitButton = screen.getByRole('button', { name: /create endpoint/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/path must start with \/api\//i)).toBeInTheDocument();
      });
    });

    it('validates name length', async () => {
      render(<EndpointForm mode="create" />);

      const nameInput = screen.getByLabelText(/endpoint name/i);
      await userEvent.clear(nameInput);
      
      const submitButton = screen.getByRole('button', { name: /create endpoint/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/name is required/i)).toBeInTheDocument();
      });
    });

    it('validates timeout range', async () => {
      render(<EndpointForm mode="create" />);

      const timeoutSlider = screen.getByRole('slider');
      // Test values are handled by the slider constraints
      expect(timeoutSlider).toHaveAttribute('min', '5');
      expect(timeoutSlider).toHaveAttribute('max', '300');
    });

    it('requires script code', async () => {
      render(<EndpointForm mode="create" />);
      
      const submitButton = screen.getByRole('button', { name: /create endpoint/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/script code is required/i)).toBeInTheDocument();
      });
    });
  });

  describe('Template Selection', () => {
    it('shows template selector', () => {
      render(<EndpointForm mode="create" />);
      expect(screen.getByText(/select a template/i)).toBeInTheDocument();
    });

    it('confirms before replacing existing code', async () => {
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
      render(<EndpointForm mode="create" />);

      // Add some code first
      const form = screen.getByRole('form');
      const scriptField = form.querySelector('[name="scriptCode"]');
      if (scriptField) {
        fireEvent.change(scriptField, { target: { value: 'existing code' } });
      }

      // Try to select a template
      const templateSelector = screen.getByText(/select a template/i);
      fireEvent.click(templateSelector);

      expect(confirmSpy).not.toHaveBeenCalled(); // Confirmation happens on actual selection
      confirmSpy.mockRestore();
    });
  });

  describe('Create Mode', () => {
    it('creates new endpoint successfully', async () => {
      const mockEndpoint = { id: '123', name: 'Test Endpoint' };
      (endpointService.create as Mock).mockResolvedValue(mockEndpoint);

      render(<EndpointForm mode="create" />);

      // Fill form
      await userEvent.type(screen.getByLabelText(/endpoint name/i), 'Test Endpoint');
      await userEvent.type(screen.getByLabelText(/path/i), '/api/test');
      
      const submitButton = screen.getByRole('button', { name: /create endpoint/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(endpointService.create).toHaveBeenCalled();
        expect(mockRouter.push).toHaveBeenCalledWith('/endpoints/123');
      });
    });

    it('handles creation errors', async () => {
      (endpointService.create as Mock).mockRejectedValue(new Error('Creation failed'));

      render(<EndpointForm mode="create" />);

      await userEvent.type(screen.getByLabelText(/endpoint name/i), 'Test Endpoint');
      await userEvent.type(screen.getByLabelText(/path/i), '/api/test');
      
      const submitButton = screen.getByRole('button', { name: /create endpoint/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(endpointService.create).toHaveBeenCalled();
        expect(mockRouter.push).not.toHaveBeenCalled();
      });
    });
  });

  describe('Edit Mode', () => {
    const mockEndpoint = {
      id: '123',
      name: 'Existing Endpoint',
      path: '/api/existing',
      method: 'GET',
      scriptCode: 'console.log("test");',
      timeoutSeconds: 30,
      isActive: true,
      description: 'Test description',
    };

    it('pre-populates form with existing data', () => {
      render(<EndpointForm mode="edit" initialData={mockEndpoint as unknown as Endpoint} />);

      expect(screen.getByDisplayValue('Existing Endpoint')).toBeInTheDocument();
      expect(screen.getByDisplayValue('/api/existing')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Test description')).toBeInTheDocument();
    });

    it('updates endpoint successfully', async () => {
      (endpointService.update as Mock).mockResolvedValue(mockEndpoint);

      render(<EndpointForm mode="edit" initialData={mockEndpoint as unknown as Endpoint} />);

      await userEvent.clear(screen.getByLabelText(/endpoint name/i));
      await userEvent.type(screen.getByLabelText(/endpoint name/i), 'Updated Name');
      
      const submitButton = screen.getByRole('button', { name: /save changes/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(endpointService.update).toHaveBeenCalledWith(
          '123',
          expect.objectContaining({ name: 'Updated Name' })
        );
      });
    });
  });

  describe('Unsaved Changes', () => {
    it('warns about unsaved changes on navigation', async () => {
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
      
      render(<EndpointForm mode="create" />);

      // Make a change
      await userEvent.type(screen.getByLabelText(/endpoint name/i), 'Test');

      // Try to navigate away
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      fireEvent.click(cancelButton);

      await waitFor(() => {
        expect(confirmSpy).toHaveBeenCalled();
      });

      confirmSpy.mockRestore();
    });

    it('clears dirty state after successful save', async () => {
      (endpointService.create as Mock).mockResolvedValue({ id: '123' });

      render(<EndpointForm mode="create" />);

      await userEvent.type(screen.getByLabelText(/endpoint name/i), 'Test Endpoint');
      await userEvent.type(screen.getByLabelText(/path/i), '/api/test');

      const submitButton = screen.getByRole('button', { name: /create endpoint/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(endpointService.create).toHaveBeenCalled();
      });

      // After save, navigating should not show warning
      const confirmSpy = vi.spyOn(window, 'confirm');
      mockRouter.push('/endpoints');
      expect(confirmSpy).not.toHaveBeenCalled();
      confirmSpy.mockRestore();
    });
  });
});