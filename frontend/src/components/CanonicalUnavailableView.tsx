import React from 'react';
import { Database } from 'lucide-react';
import { EmptyState } from './data-state';

interface CanonicalUnavailableViewProps {
  title: string;
  description: string;
  onGoToMap?: () => void;
}

/**
 * Explicitly marks UI areas whose canonical backend contract is not available.
 * This prevents legacy components from presenting local fixtures as live data.
 */
export const CanonicalUnavailableView: React.FC<CanonicalUnavailableViewProps> = ({
  title,
  description,
  onGoToMap,
}) => (
  <div className="w-full max-w-[1536px] mx-auto px-3.5 sm:px-6 lg:px-8 py-8">
    <EmptyState
      icon={<Database className="w-7 h-7" />}
      title={title}
      description={description}
      actionLabel={onGoToMap ? 'Open live risk map' : undefined}
      onAction={onGoToMap}
    />
  </div>
);
