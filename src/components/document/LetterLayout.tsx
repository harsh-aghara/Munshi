'use client';

import React from 'react';
import type { DraftBlock } from '@/contracts';
import { EditableBlock } from './EditableBlock';

interface LetterLayoutProps {
  blocks: DraftBlock[];
  groundingPolicy: 'strict' | 'facts' | 'creative';
  lang?: string;
}

/** Check if text already starts with a prefix to prevent duplicate label slop */
const hasExistingSubjectPrefix = (txt: string): boolean =>
  /^(subject|विषय|વિષય|பொருள்|విషయం|ವಿಷಯ|വിഷയം|ਵਿਸ਼ਾ|বিষয়|বিষয়)\s*[:\-—]/i.test(
    txt.trim()
  );

const hasExistingEnclosurePrefix = (txt: string): boolean =>
  /^(enclosure|enclosures|संलग्नक|બીડાણ|બિડાણ|இணைப்பு|সংযুক্তি)\s*[:\-—]/i.test(
    txt.trim()
  );

/** Language-aware subject prefix without hardcoding English */
const getLocalizedSubjectLabel = (lang?: string): string => {
  const code = (lang || 'en').toLowerCase().split('-')[0];
  switch (code) {
    case 'hi':
      return 'विषय';
    case 'gu':
      return 'વિષય';
    case 'mr':
      return 'विषय';
    case 'bn':
      return 'বিষয়';
    case 'ta':
      return 'பொருள்';
    case 'te':
      return 'విషయం';
    case 'kn':
      return 'ವಿಷಯ';
    case 'ml':
      return 'വിഷയം';
    case 'pa':
      return 'ਵਿਸ਼ਾ';
    case 'or':
      return 'ବିଷୟ';
    case 'en':
    default:
      return 'Subject';
  }
};

/** Language-aware enclosures prefix without hardcoding English */
const getLocalizedEnclosuresLabel = (lang?: string): string => {
  const code = (lang || 'en').toLowerCase().split('-')[0];
  switch (code) {
    case 'hi':
      return 'संलग्नक';
    case 'gu':
      return 'બીડાણ';
    case 'mr':
      return 'संलग्नक';
    case 'bn':
      return 'সংযুক্তি';
    case 'ta':
      return 'இணைப்பு';
    case 'en':
    default:
      return 'Enclosures';
  }
};

export const LetterLayout: React.FC<LetterLayoutProps> = ({
  blocks,
  groundingPolicy,
  lang = 'en-IN',
}) => {
  // Extract header row items (sender & date)
  const sender = blocks.find((b) => b.role === 'sender');
  const date = blocks.find((b) => b.role === 'date');
  const hasHeader = Boolean(sender || date);

  // All remaining blocks in their authentic logical sequence (never drop any block)
  const sequentialBlocks = blocks.filter(
    (b) => b.role !== 'sender' && b.role !== 'date' && b.role !== 'disclaimer'
  );

  return (
    <div className="layout-letter w-full text-sm sm:text-base text-munshi-foreground font-normal">
      {/* 1. Sender and Date Header Row (Only render divider if sender or date exists) */}
      {hasHeader && (
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b border-munshi-border-subtle pb-3 mb-6">
          {sender ? (
            <div className="font-medium text-munshi-foreground max-w-xs flex-1">
              <EditableBlock
                block={sender}
                groundingPolicy={groundingPolicy}
                textareaClassName="font-medium text-munshi-foreground"
                placeholder="Sender details / Name..."
              />
            </div>
          ) : (
            <div className="flex-1" />
          )}

          {date && (
            <div className="sm:text-right font-medium text-munshi-muted ml-auto max-w-xs shrink-0">
              <EditableBlock
                block={date}
                groundingPolicy={groundingPolicy}
                textareaClassName="sm:text-right font-medium text-munshi-muted"
                placeholder="Date..."
              />
            </div>
          )}
        </div>
      )}

      {/* 2. Sequential Document Blocks (Fully dynamic for all doctypes without hardcoding) */}
      <div className="flex flex-col">
        {sequentialBlocks.map((block) => {
          switch (block.role) {
            case 'title':
              return (
                <div key={block.id} className="mb-5">
                  <EditableBlock
                    block={block}
                    groundingPolicy={groundingPolicy}
                    textareaClassName="font-editorial font-bold text-lg sm:text-xl text-center text-munshi-foreground tracking-tight"
                    placeholder="Document Title..."
                  />
                </div>
              );

            case 'recipient':
              return (
                <div key={block.id} className="mb-5 max-w-md">
                  <EditableBlock
                    block={block}
                    groundingPolicy={groundingPolicy}
                    textareaClassName="font-medium text-munshi-foreground"
                    placeholder="Recipient office & designation..."
                  />
                </div>
              );

            case 'subject': {
              const alreadyHasPrefix = hasExistingSubjectPrefix(block.text);
              const subjectPrefix = !alreadyHasPrefix ? (
                <span className="font-editorial font-bold text-munshi-foreground text-sm sm:text-base mr-1.5 select-none">
                  {getLocalizedSubjectLabel(lang)}:
                </span>
              ) : undefined;

              return (
                <div key={block.id} className="mb-5 font-semibold text-munshi-foreground">
                  <EditableBlock
                    block={block}
                    groundingPolicy={groundingPolicy}
                    prefix={subjectPrefix}
                    textareaClassName="font-editorial font-bold text-sm sm:text-base text-munshi-foreground"
                    placeholder="Subject line..."
                  />
                </div>
              );
            }

            case 'salutation':
              return (
                <div key={block.id} className="mb-4 font-semibold text-munshi-foreground">
                  <EditableBlock
                    block={block}
                    groundingPolicy={groundingPolicy}
                    textareaClassName="font-semibold text-munshi-foreground"
                    placeholder="Salutation (e.g. Respected Sir/Madam,)..."
                  />
                </div>
              );

            case 'heading':
              return (
                <div key={block.id} className="mt-5 mb-2.5 font-bold text-sm sm:text-base text-munshi-foreground">
                  <EditableBlock
                    block={block}
                    groundingPolicy={groundingPolicy}
                    textareaClassName="font-bold text-sm sm:text-base text-munshi-foreground tracking-tight"
                    placeholder="Section Heading..."
                  />
                </div>
              );

            case 'body':
              return (
                <div key={block.id} className="mb-4">
                  <EditableBlock
                    block={block}
                    groundingPolicy={groundingPolicy}
                    textareaClassName="text-munshi-foreground text-justify sm:text-left leading-relaxed text-sm sm:text-base"
                    placeholder="Body paragraph..."
                  />
                </div>
              );

            case 'stanza':
              return (
                <div key={block.id} className="my-3">
                  <EditableBlock
                    block={block}
                    groundingPolicy={groundingPolicy}
                    textareaClassName="italic text-center text-munshi-foreground leading-loose"
                    placeholder="Stanza..."
                  />
                </div>
              );

            case 'closing':
              return (
                <div key={block.id} className="mt-6 mb-4 max-w-xs font-medium text-munshi-foreground">
                  <EditableBlock
                    block={block}
                    groundingPolicy={groundingPolicy}
                    textareaClassName="font-medium text-munshi-foreground"
                    placeholder="Closing..."
                  />
                </div>
              );

            case 'enclosures': {
              const alreadyHasEnclosurePrefix = hasExistingEnclosurePrefix(block.text);
              const enclosurePrefix = !alreadyHasEnclosurePrefix ? (
                <span className="font-semibold text-[11px] uppercase tracking-wider text-munshi-muted mr-1.5 select-none">
                  {getLocalizedEnclosuresLabel(lang)}:
                </span>
              ) : undefined;

              return (
                <div key={block.id} className="mt-6 pt-3 text-xs text-munshi-muted border-t border-munshi-border-subtle">
                  <EditableBlock
                    block={block}
                    groundingPolicy={groundingPolicy}
                    prefix={enclosurePrefix}
                    textareaClassName="text-xs text-munshi-muted"
                    placeholder="Enclosures..."
                  />
                </div>
              );
            }

            default:
              return (
                <div key={block.id} className="mb-4">
                  <EditableBlock
                    block={block}
                    groundingPolicy={groundingPolicy}
                    textareaClassName="text-munshi-foreground"
                    placeholder="Content..."
                  />
                </div>
              );
          }
        })}
      </div>
    </div>
  );
};
