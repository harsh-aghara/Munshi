'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { getDocTypeById } from '@/config/doctypes';
import { buildMailtoUrl, buildGmailUrl } from '@/lib/mailto';
import {
  validateSendEmail,
  validateSendEmailField,
  type SendEmailFieldErrors,
} from '@/lib/validation';
import { t } from '@/lib/i18n';
import {
  X,
  Mail,
  Send,
  ExternalLink,
  Copy,
  Check,
  ShieldCheck,
  ShieldAlert,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import type { Contact } from '@/contracts';

export const SendModal: React.FC = () => {
  const {
    showSendModal,
    setShowSendModal,
    draft,
    contacts,
    prefs,
    caseState,
  } = useMunshiStore();

  const [toEmail, setToEmail] = useState('');
  const [subjectText, setSubjectText] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [copied, setCopied] = useState(false);
  const [clipboardFallbackNotice, setClipboardFallbackNotice] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [fieldErrors, setFieldErrors] = useState<SendEmailFieldErrors>({});

  const toEmailRef = useRef<HTMLInputElement | null>(null);
  const subjectRef = useRef<HTMLInputElement | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);

  const activeDocTypeId = draft?.docType || caseState?.docType || prefs.lastDocType || '';
  const docTypeDef = getDocTypeById(activeDocTypeId);

  useEffect(() => {
    if (showSendModal && draft) {
      const subjectBlock = draft.blocks.find((b) => b.role === 'subject');
      const subject = subjectBlock ? subjectBlock.text : `${docTypeDef?.id || 'Letter'} Draft`;

      const body = draft.blocks
        .filter((b) => b.role !== 'subject' && b.role !== 'disclaimer')
        .map((b) => b.text)
        .join('\n\n');

      setSubjectText(subject);
      setBodyText(body);

      if (contacts && contacts.length > 0) {
        setSelectedContact(contacts[0]);
        setToEmail(contacts[0].email);
      } else {
        setSelectedContact(null);
        setToEmail('');
      }
      setClipboardFallbackNotice(false);
      setFieldErrors({});
    }
  }, [showSendModal, draft, contacts, docTypeDef]);

  if (!showSendModal || !draft) return null;

  const validateBeforeSend = () => {
    const result = validateSendEmail({
      to: toEmail,
      subject: subjectText,
      body: bodyText,
    });
    if (!result.success || !result.data) {
      setFieldErrors(result.fieldErrors);
      if (result.fieldErrors.to) toEmailRef.current?.focus();
      else if (result.fieldErrors.subject) subjectRef.current?.focus();
      else if (result.fieldErrors.body) bodyRef.current?.focus();
      return null;
    }
    setFieldErrors({});
    return result.data;
  };

  const handleOpenMailApp = async () => {
    const valid = validateBeforeSend();
    if (!valid) return;

    const res = await buildMailtoUrl({
      to: valid.to,
      subject: valid.subject,
      body: valid.body,
    });

    if (res.type === 'clipboard_fallback') {
      setClipboardFallbackNotice(true);
    }

    window.location.href = res.url;
  };

  const handleOpenGmail = async () => {
    const valid = validateBeforeSend();
    if (!valid) return;

    const res = await buildGmailUrl({
      to: valid.to,
      subject: valid.subject,
      body: valid.body,
    });

    if (res.type === 'clipboard_fallback') {
      setClipboardFallbackNotice(true);
    }

    window.open(res.url, '_blank', 'noopener,noreferrer');
  };

  const handleCopyBody = async () => {
    try {
      await navigator.clipboard.writeText(bodyText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.warn('Copy failed', e);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 modal-backdrop animate-in fade-in duration-150">
      <div className="w-full max-w-xl max-h-[90dvh] overflow-y-auto scrollbar-thin rounded-2xl bg-munshi-surface p-4 sm:p-6 shadow-modal border border-munshi-border animate-in zoom-in-95 duration-150 text-munshi-foreground">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-munshi-border">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-munshi-accent-soft text-munshi-accent-strong">
              <Mail className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-munshi-foreground">
                {t('send.modal_title', prefs.uiLang)}
              </h3>
              <p className="text-xs text-munshi-muted">
                Review details before opening in your email client
              </p>
            </div>
          </div>
          <IconButton
            label="Close"
            size="sm"
            variant="ghost"
            onClick={() => setShowSendModal(false)}
          >
            <X className="h-4 w-4" />
          </IconButton>
        </div>

        {/* Form fields */}
        <div className="mt-4 space-y-4">
          {/* Recipient Input & Source Badge */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="send-to-email" className="text-xs font-semibold text-munshi-foreground">
                {t('send.recipient_label', prefs.uiLang)}
              </label>

              {/* Source Badge */}
              {selectedContact && (
                <div className="flex items-center gap-1">
                  {selectedContact.origin === 'document' ? (
                    <span className="flex items-center gap-1 rounded bg-munshi-surface-subtle px-2 py-0.5 text-[10px] font-medium text-munshi-muted">
                      <FileText className="h-2.5 w-2.5" />
                      {t('send.source_doc', prefs.uiLang)}
                    </span>
                  ) : selectedContact.trust === 'official' ? (
                    <span className="flex items-center gap-1 rounded bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-[10px] font-medium text-munshi-success border border-emerald-200 dark:border-emerald-800/40">
                      <ShieldCheck className="h-2.5 w-2.5 text-munshi-success" />
                      {t('send.source_official', prefs.uiLang)}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 rounded bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40">
                      <ShieldAlert className="h-2.5 w-2.5 text-amber-600 dark:text-amber-400" />
                      {t('send.source_third_party', prefs.uiLang)}
                    </span>
                  )}
                </div>
              )}
            </div>

            <Input
              ref={toEmailRef}
              id="send-to-email"
              type="email"
              aria-invalid={Boolean(fieldErrors.to)}
              error={fieldErrors.to}
              value={toEmail}
              onChange={(e) => {
                setToEmail(e.target.value);
                if (fieldErrors.to) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    to: validateSendEmailField('to', e.target.value),
                  }));
                }
              }}
              onBlur={() =>
                setFieldErrors((prev) => ({
                  ...prev,
                  to: validateSendEmailField('to', toEmail),
                }))
              }
              placeholder={t('send.recipient_placeholder', prefs.uiLang)}
              className="font-mono text-xs"
            />
          </div>

          {/* Subject Field */}
          <div>
            <label htmlFor="send-subject" className="text-xs font-semibold text-munshi-foreground block mb-1.5">
              {t('send.subject_label', prefs.uiLang)}
            </label>
            <Input
              ref={subjectRef}
              id="send-subject"
              type="text"
              aria-invalid={Boolean(fieldErrors.subject)}
              error={fieldErrors.subject}
              value={subjectText}
              onChange={(e) => {
                setSubjectText(e.target.value);
                if (fieldErrors.subject) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    subject: validateSendEmailField('subject', e.target.value),
                  }));
                }
              }}
              onBlur={() =>
                setFieldErrors((prev) => ({
                  ...prev,
                  subject: validateSendEmailField('subject', subjectText),
                }))
              }
            />
          </div>

          {/* Body Preview */}
          <div>
            <label htmlFor="send-body" className="text-xs font-semibold text-munshi-foreground block mb-1.5">
              {t('send.body_label', prefs.uiLang)}
            </label>
            <Textarea
              ref={bodyRef}
              id="send-body"
              rows={5}
              aria-invalid={Boolean(fieldErrors.body)}
              error={fieldErrors.body}
              value={bodyText}
              onChange={(e) => {
                setBodyText(e.target.value);
                if (fieldErrors.body) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    body: validateSendEmailField('body', e.target.value),
                  }));
                }
              }}
              onBlur={() =>
                setFieldErrors((prev) => ({
                  ...prev,
                  body: validateSendEmailField('body', bodyText),
                }))
              }
              className="text-xs"
            />
          </div>

          {/* Fallback Warning */}
          {clipboardFallbackNotice && (
            <div className="flex items-center gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{t('send.clipboard_copied', prefs.uiLang)}</span>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-munshi-border">
            <Button
              variant="secondary"
              size="sm"
              icon={copied ? <Check className="h-3.5 w-3.5 text-munshi-success" /> : <Copy className="h-3.5 w-3.5 text-munshi-muted" />}
              onClick={handleCopyBody}
            >
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </Button>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={<ExternalLink className="h-3.5 w-3.5 text-munshi-accent" />}
                onClick={handleOpenGmail}
              >
                <span>{t('send.open_gmail', prefs.uiLang)}</span>
              </Button>

              <Button
                variant="primary"
                size="sm"
                icon={<Send className="h-3.5 w-3.5" />}
                onClick={handleOpenMailApp}
              >
                <span>{t('send.open_mail_app', prefs.uiLang)}</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
