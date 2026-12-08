import React from 'react';
import { ResumeModal } from './modals/ResumeModal';

interface ModalsProps {
  readonly isResumeOpen: boolean;
  readonly onCloseResume: () => void;
}

export const Modals: React.FC<ModalsProps> = React.memo(({ isResumeOpen, onCloseResume }) => (
  <ResumeModal isOpen={isResumeOpen} onClose={onCloseResume} />
));

Modals.displayName = 'Modals';
