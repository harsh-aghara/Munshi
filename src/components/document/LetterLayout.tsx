'use client';

import React, { useState } from 'react';
import type { DraftBlock } from '@/contracts';
import { EditableBlock } from './EditableBlock';
import { useMunshiStore } from '@/store/useMunshiStore';
import { UserCheck, UserX, ChevronDown } from 'lucide-react';

interface LetterLayoutProps {
  blocks: DraftBlock[];
  groundingPolicy: 'strict' | 'facts' | 'creative';
}

export const LetterLayout: React.FC<LetterLayoutProps> = ({
  blocks,
  groundingPolicy,
}) => {
  const { userProfile, updateDraftBlock, commitDraftBlockEdit, setShowProfileModal } =
    useMunshiStore();
  const [senderMode, setSenderMode] = useState<'profile' | 'custom' | null>(null);

  const getBlock = (role: string) => blocks.find((b) => b.role === role);
  const getBlocks = (role: string) => blocks.filter((b) => b.role === role);

  const sender = getBlock('sender');
  const date = getBlock('date');
  const recipient = getBlock('recipient');
  const subject = getBlock('subject');
  const salutation = getBlock('salutation');
  const bodyBlocks = getBlocks('body');
  const closing = getBlock('closing');
  const enclosures = getBlock('enclosures');
  const disclaimer = getBlock('disclaimer');

  const handleUseMyProfile = () => {
    if (!sender) return;
    if (!userProfile.fullName) {
      setShowProfileModal(true);
      return;
    }

    const formattedProfile = [
      userProfile.fullName,
      userProfile.designation,
      userProfile.organization,
      userProfile.address,
      userProfile.phone ? `Phone: ${userProfile.phone}` : null,
      userProfile.email ? `Email: ${userProfile.email}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    setSenderMode('profile');
    updateDraftBlock(sender.id, formattedProfile);
    commitDraftBlockEdit(sender.id, formattedProfile);
  };

  const handleSwitchToCustom = () => {
    setSenderMode('custom');
  };

  return (
    <div className="layout-letter mx-auto max-w-2xl space-y-3.5 sm:space-y-4 text-xs sm:text-sm text-slate-900 leading-relaxed font-normal">
      {/* Sender and Date row */}
      <div className="flex flex-col sm:flex-row justify-between items-start gap-3 border-b border-slate-100 pb-2.5">
        {sender && (
          <div className="font-medium text-slate-700 max-w-xs flex-1 space-y-1">
            {/* Sender Selection Options */}
            <div className="flex flex-wrap items-center gap-1.5 no-print text-[10px]">
              <button
                type="button"
                onClick={handleUseMyProfile}
                title="Fill sender details from your stored profile"
                className={`flex items-center gap-1 px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                  senderMode === 'profile'
                    ? 'bg-munshi-accent text-white font-semibold'
                    : 'bg-munshi-accent-soft text-munshi-accent-strong hover:bg-munshi-accent hover:text-white'
                }`}
              >
                <UserCheck className="h-3 w-3" />
                <span>
                  {userProfile.fullName ? `Fill: ${userProfile.fullName.split(' ')[0]}` : 'Set Up Profile'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleSwitchToCustom}
                title="Write on behalf of someone else (e.g. client, friend, family)"
                className={`flex items-center gap-1 px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                  senderMode === 'custom'
                    ? 'bg-slate-700 text-white font-semibold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                <UserX className="h-3 w-3" />
                <span>On behalf of someone else</span>
              </button>
            </div>

            <EditableBlock
              block={sender}
              groundingPolicy={groundingPolicy}
              textareaClassName="font-medium text-slate-700"
              placeholder="Sender details / Name..."
            />
          </div>
        )}
        {date && (
          <div className="sm:text-right font-medium text-slate-600 ml-auto max-w-xs">
            <EditableBlock
              block={date}
              groundingPolicy={groundingPolicy}
              textareaClassName="sm:text-right font-medium text-slate-600"
              placeholder="Date..."
            />
          </div>
        )}
      </div>

      {/* Recipient */}
      {recipient && (
        <div className="max-w-md font-medium text-slate-800">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5 px-1.5">
            To:
          </div>
          <EditableBlock
            block={recipient}
            groundingPolicy={groundingPolicy}
            textareaClassName="font-medium text-slate-800"
            placeholder="Recipient details..."
          />
        </div>
      )}

      {/* Subject Line */}
      {subject && (
        <div className="rounded-xl bg-slate-50/90 p-1 border-l-4 border-munshi-600 shadow-soft-sm">
          <EditableBlock
            block={subject}
            groundingPolicy={groundingPolicy}
            prefix={<span className="text-slate-500 font-semibold mr-1">Subject:</span>}
            textareaClassName="font-bold text-slate-900"
            placeholder="Subject line..."
          />
        </div>
      )}

      {/* Salutation */}
      {salutation && (
        <div className="font-semibold text-slate-900 pt-0.5">
          <EditableBlock
            block={salutation}
            groundingPolicy={groundingPolicy}
            textareaClassName="font-semibold text-slate-900"
            placeholder="Salutation (e.g., Respected Sir/Madam,)..."
          />
        </div>
      )}

      {/* Body Blocks */}
      <div className="space-y-2.5 sm:space-y-3">
        {bodyBlocks.map((block) => (
          <EditableBlock
            key={block.id}
            block={block}
            groundingPolicy={groundingPolicy}
            textareaClassName="leading-relaxed text-slate-900 text-justify sm:text-left"
            placeholder="Type body paragraph here..."
          />
        ))}
      </div>

      {/* Closing */}
      {closing && (
        <div className="pt-2 sm:pt-3 max-w-xs font-medium text-slate-800">
          <EditableBlock
            block={closing}
            groundingPolicy={groundingPolicy}
            textareaClassName="font-medium text-slate-800"
            placeholder="Closing (e.g., Yours faithfully,)..."
          />
        </div>
      )}

      {/* Enclosures */}
      {enclosures && (
        <div className="pt-2 sm:pt-3 text-xs text-slate-600 border-t border-slate-100">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5 px-1.5">
            Enclosures:
          </div>
          <EditableBlock
            block={enclosures}
            groundingPolicy={groundingPolicy}
            textareaClassName="text-xs text-slate-600"
            placeholder="Enclosures..."
          />
        </div>
      )}

      {/* Disclaimer block (locked official notice) */}
      {disclaimer && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 text-xs text-slate-500 italic">
          <div className="text-slate-600 font-semibold mb-1">Official Notice</div>
          <EditableBlock
            block={disclaimer}
            groundingPolicy={groundingPolicy}
            readOnly={true}
            textareaClassName="italic text-slate-500 text-xs"
          />
        </div>
      )}
    </div>
  );
};
