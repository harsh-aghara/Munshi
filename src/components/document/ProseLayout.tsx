'use client';

import React from 'react';
import type { DraftBlock } from '@/contracts';
import { EditableBlock } from './EditableBlock';

interface ProseLayoutProps {
  blocks: DraftBlock[];
  groundingPolicy: 'strict' | 'facts' | 'creative';
}

export const ProseLayout: React.FC<ProseLayoutProps> = ({
  blocks,
  groundingPolicy,
}) => {
  const getBlock = (role: string) => blocks.find((b) => b.role === role);
  const title = getBlock('title');
  const otherBlocks = blocks.filter((b) => b.role !== 'title' && b.role !== 'disclaimer');

  return (
    <div className="layout-prose w-full text-sm sm:text-base leading-relaxed text-munshi-foreground font-normal">
      {title && (
        <div className="border-b border-munshi-border-subtle pb-3 mb-5">
          <EditableBlock
            block={title}
            groundingPolicy={groundingPolicy}
            textareaClassName="text-lg sm:text-xl font-editorial font-bold text-munshi-foreground text-center tracking-tight"
            placeholder="Document Title..."
          />
        </div>
      )}

      <div className="flex flex-col">
        {otherBlocks.map((b) => (
          <div key={b.id} className={b.role === 'heading' ? 'mt-5 mb-2.5' : 'mb-4'}>
            <EditableBlock
              block={b}
              groundingPolicy={groundingPolicy}
              textareaClassName={
                b.role === 'heading'
                  ? 'text-sm sm:text-base font-bold text-munshi-foreground tracking-tight'
                  : 'leading-relaxed text-munshi-foreground text-justify sm:text-left'
              }
              placeholder={
                b.role === 'heading' ? 'Heading...' : 'Type paragraph here...'
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
};
