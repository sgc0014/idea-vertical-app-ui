import React, { createContext, useContext, useState, ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';

interface AttachmentMeta {
  name: string;
  type: string;
  s3Path: string;
  url: string;
}

interface AttachmentContextType {
  attachmentIds: string[];
  setAttachmentIds: (ids: string[]) => void;
  attachmentDetails: AttachmentMeta[];
  setAttachmentDetails: (details: AttachmentMeta[]) => void;
}

const AttachmentContext = createContext<AttachmentContextType | undefined>(undefined);

export const AttachmentProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();

  // Initialize state from React Query cache if available
  const [attachmentIds, setAttachmentIds] = useState<string[]>(() => {
    const cached = queryClient.getQueryData(['attachmentIds']);
    return cached ? (cached as string[]) : [];
  });

  const [attachmentDetails, setAttachmentDetails] = useState<AttachmentMeta[]>(() => {
    const cached = queryClient.getQueryData(['attachmentDetails']);
    return cached ? (cached as AttachmentMeta[]) : [];
  });

  // Update React Query cache when state changes
  const handleSetAttachmentIds = (ids: string[]) => {
    setAttachmentIds(ids);
    queryClient.setQueryData(['attachmentIds'], ids);
  };

  const handleSetAttachmentDetails = (details: AttachmentMeta[]) => {
    setAttachmentDetails(details);
    queryClient.setQueryData(['attachmentDetails'], details);
  };

  return (
    <AttachmentContext.Provider
      value={{
        attachmentIds,
        setAttachmentIds: handleSetAttachmentIds,
        attachmentDetails,
        setAttachmentDetails: handleSetAttachmentDetails,
      }}
    >
      {children}
    </AttachmentContext.Provider>
  );
};

export const useAttachmentIds = () => {
  const context = useContext(AttachmentContext);
  if (!context) {
    throw new Error('useAttachmentIds must be used within an AttachmentProvider');
  }
  return context;
};
