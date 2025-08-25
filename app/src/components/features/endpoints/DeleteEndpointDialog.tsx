'use client';

import { FC, useState } from 'react';
import { useEndpointStore } from '@/stores/endpoint.store';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Endpoint } from '@legacyapi/shared/types';
import { toast } from 'sonner';

interface DeleteEndpointDialogProps {
  endpoint: Endpoint | null;
  onClose: () => void;
}

const DeleteEndpointDialog: FC<DeleteEndpointDialogProps> = ({ 
  endpoint, 
  onClose 
}) => {
  const { deleteEndpoint } = useEndpointStore();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!endpoint) return;
    
    setIsDeleting(true);
    try {
      await deleteEndpoint(endpoint.id);
      toast.success(`Endpoint "${endpoint.name}" deleted successfully`);
      onClose();
    } catch (error) {
      toast.error(`Failed to delete endpoint "${endpoint.name}"`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog open={!!endpoint} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Endpoint</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete the endpoint <strong>"{endpoint?.name}"</strong>? 
            This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction 
            onClick={handleDelete}
            disabled={isDeleting}
            className="bg-red-600 hover:bg-red-700"
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default DeleteEndpointDialog;