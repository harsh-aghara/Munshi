'use client';

import React from 'react';
import type { DraftBlock } from '@/contracts';
import { EditableBlock } from './EditableBlock';

interface VerseLayoutProps {
  blocks: DraftBlock[];
  groundingPolicy: 'strict' | 'facts' | 'creative';
}

export const VerseLayout: React.FC<VerseLayoutProps> = ({
  blocks,
  groundingPolicy,
}) => {
  const title = blocks.find((b) => b.role === 'title');
  const stanzas = blocks.filter((b) => b.role !== 'title' && b.role !== 'disclaimer');

  return (
    <div className="layout-verse mx-auto w-full max-w-xl py-3 text-center text-munshi-foreground font-serif">
      {title && (
        <div className="space-y-2 mb-6">
          <EditableBlock
            block={title}
            groundingPolicy={groundingPolicy}
            textareaClassName="text-xl sm:text-2xl font-bold text-munshi-foreground tracking-wide font-sans text-center"
            placeholder="Poem Title..."
          />
          <div className="mx-auto h-0.5 w-12 bg-munshi-accent/50 rounded-full" />
        </div>
      )}

      <div className="space-y-6">
        {stanzas.map((stanza) => (
          <div key={stanza.id} className="py-1">
            <EditableBlock
              block={stanza}
              groundingPolicy={groundingPolicy}
              textareaClassName="text-sm sm:text-base text-munshi-foreground leading-loose italic text-center"
              placeholder="Type stanza here..."
            />
          </div>
        ))}
      </div>
    </div>
  );
};
