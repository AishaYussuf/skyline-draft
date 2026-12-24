import React, { useEffect, useRef, useState } from 'react';

interface BriefModalProps {
  open: boolean;
  markdown: string;
  onClose: () => void;
}

export const BriefModal: React.FC<BriefModalProps> = ({ open, markdown, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      setCopied(false);
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cloud9-fearless-draft-brief.md';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog modal-wide"
      aria-labelledby="brief-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="modal-header">
        <div>
          <h2 id="brief-modal-title">Coach Scouting &amp; Fearless Draft Brief</h2>
          <p className="modal-subtitle">
            Shareable Markdown brief for between-game Bo3/Bo5 coaching huddles.
          </p>
        </div>
        <button type="button" className="btn-ghost" onClick={onClose}>
          Close
        </button>
      </div>

      <pre className="brief-preview">{markdown}</pre>

      <div className="modal-actions">
        <button type="button" className="btn-secondary" onClick={handleCopy}>
          {copied ? 'Copied to Clipboard' : 'Copy Markdown'}
        </button>
        <button type="button" className="btn-primary" onClick={handleDownload}>
          Download .md Brief
        </button>
      </div>
    </dialog>
  );
};
