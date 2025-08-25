'use client';

import { FC, useState } from 'react';
import { useEndpointStore } from '@/stores/endpoint.store';
import { Button } from '@/components/ui/button';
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
import { cn } from '@/lib/utils';
import { X, ToggleLeft, ToggleRight } from 'lucide-react';
import { toast } from 'sonner';

interface BulkActionBarProps {
  className?: string;
}

const BulkActionBar: FC<BulkActionBarProps> = ({ className }) => {
  const { selectedIds, bulkUpdateStatus, clearSelection } = useEndpointStore();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingAction, setPendingAction] = useState<'enable' | 'disable' | null>(null);

  const handleBulkAction = (action: 'enable' | 'disable') => {
    setPendingAction(action);
    setShowConfirmDialog(true);
  };

  const confirmBulkAction = async () => {
    if (!pendingAction) return;
    
    const isActive = pendingAction === 'enable';
    const ids = Array.from(selectedIds);
    
    try {
      await bulkUpdateStatus(ids, isActive);
      toast.success(
        `Successfully ${pendingAction}d ${ids.length} endpoint${ids.length > 1 ? 's' : ''}`
      );
    } catch (error) {
      toast.error(`Failed to ${pendingAction} endpoints`);
    }
    
    setShowConfirmDialog(false);
    setPendingAction(null);
  };

  const selectedCount = selectedIds.size;

  return (
    <>
      <div className={cn(
        'flex items-center justify-between px-4 py-2 bg-muted rounded-lg',
        className
      )}>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium">
            {selectedCount} item{selectedCount !== 1 ? 's' : ''} selected
          </span>
          
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkAction('enable')}
            >
              <ToggleRight className="mr-2 h-4 w-4" />
              Enable
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkAction('disable')}
            >
              <ToggleLeft className="mr-2 h-4 w-4" />
              Disable
            </Button>
          </div>
        </div>
        
        <Button
          size="sm"
          variant="ghost"
          onClick={clearSelection}
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Clear selection</span>
        </Button>
      </div>

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction === 'enable' ? 'Enable' : 'Disable'} {selectedCount} endpoint{selectedCount !== 1 ? 's' : ''}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will {pendingAction === 'enable' 
                ? 'activate' 
                : 'deactivate'} the selected endpoints. {pendingAction === 'disable' 
                ? 'Disabled endpoints will not respond to API calls.' 
                : 'Enabled endpoints will start responding to API calls.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmBulkAction}>
              {pendingAction === 'enable' ? 'Enable' : 'Disable'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default BulkActionBar;