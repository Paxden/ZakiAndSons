import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';
import { docConfig } from '../docTypes.js';

// The list's Send dialog: send the document by WhatsApp or email. It is a bottom sheet on phones.
export default function SendDialog({ doc, busy, onClose, onWhatsApp, onEmail }) {
  const first = useRef(null);
  const noun = docConfig(doc).noun;

  useEffect(() => {
    first.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <div className="sheet-head">
          <div>
            <h2 id="sheet-title">Send {noun}</h2>
            <p className="muted">
              {doc.receiptNumber} for {doc.customerName}
            </p>
          </div>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>

        <div className="sheet-options">
          <button ref={first} type="button" className="sheet-opt" disabled={busy} onClick={() => onWhatsApp(doc)}>
            <Icon name="whatsapp" size={22} />
            <span>
              <b>WhatsApp</b>
              <small>Send the PDF to the customer's chat</small>
            </span>
          </button>
          <button
            type="button"
            className="sheet-opt"
            disabled={busy || !doc.customerEmail}
            onClick={() => onEmail(doc)}
          >
            <Icon name="mail" size={22} />
            <span>
              <b>Email</b>
              <small>{doc.customerEmail ? `To ${doc.customerEmail}` : 'No email saved for this customer'}</small>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
