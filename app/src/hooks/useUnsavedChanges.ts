'use client';

import { useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';

interface UseUnsavedChangesOptions {
  message?: string;
  enabled?: boolean;
}

/**
 * Hook to detect and warn about unsaved changes
 * @param isDirty Whether the form has unsaved changes
 * @param message Optional custom warning message
 * @returns Object with isDirty state and setIsDirty function
 */
export default function useUnsavedChanges(
  isDirty: boolean,
  messageOrOptions?: string | UseUnsavedChangesOptions
) {
  const router = useRouter();
  const isDirtyRef = useRef(isDirty);
  const isNavigatingRef = useRef(false);

  const options: UseUnsavedChangesOptions =
    typeof messageOrOptions === 'string'
      ? { message: messageOrOptions, enabled: true }
      : { 
          message: messageOrOptions?.message || 'You have unsaved changes. Are you sure you want to leave?',
          enabled: messageOrOptions?.enabled !== false
        };

  // Update ref when isDirty changes
  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  // Handle browser beforeunload event
  useEffect(() => {
    if (!options.enabled) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirtyRef.current && !isNavigatingRef.current) {
        e.preventDefault();
        e.returnValue = options.message || '';
        return options.message;
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [options.enabled, options.message]);

  // Handle Next.js navigation
  useEffect(() => {
    if (!options.enabled) return;

    const handleRouteChange = (url: string) => {
      if (isDirtyRef.current && !isNavigatingRef.current) {
        const shouldLeave = window.confirm(options.message);
        if (!shouldLeave) {
          // Prevent navigation
          throw 'Route change aborted by user.';
        } else {
          isNavigatingRef.current = true;
        }
      }
    };

    // Listen for route changes
    const originalPush = router.push;
    const originalReplace = router.replace;
    const originalBack = router.back;

    router.push = async (...args) => {
      if (isDirtyRef.current && !isNavigatingRef.current) {
        const shouldLeave = window.confirm(options.message);
        if (!shouldLeave) {
          return Promise.resolve(false);
        }
        isNavigatingRef.current = true;
      }
      return originalPush.apply(router, args);
    };

    router.replace = async (...args) => {
      if (isDirtyRef.current && !isNavigatingRef.current) {
        const shouldLeave = window.confirm(options.message);
        if (!shouldLeave) {
          return Promise.resolve(false);
        }
        isNavigatingRef.current = true;
      }
      return originalReplace.apply(router, args);
    };

    router.back = () => {
      if (isDirtyRef.current && !isNavigatingRef.current) {
        const shouldLeave = window.confirm(options.message);
        if (!shouldLeave) {
          return;
        }
        isNavigatingRef.current = true;
      }
      return originalBack.apply(router);
    };

    return () => {
      router.push = originalPush;
      router.replace = originalReplace;
      router.back = originalBack;
    };
  }, [router, options.enabled, options.message]);

  const setIsDirty = useCallback((dirty: boolean) => {
    isDirtyRef.current = dirty;
    if (!dirty) {
      isNavigatingRef.current = false;
    }
  }, []);

  return {
    isDirty: isDirtyRef.current,
    setIsDirty,
  };
}