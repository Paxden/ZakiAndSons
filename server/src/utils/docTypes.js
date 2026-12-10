// The two documents a business can write. Everything that differs between them lives here,
// so the PDF, messages, numbering and screens all read the same wording.
export const DOC_TYPE_KEYS = ['receipt', 'invoice'];
export const THEME_KEYS = ['classic', 'modern', 'minimal'];

export const DOC_TYPES = {
  receipt: {
    label: 'Receipt',
    noun: 'receipt',
    title: 'RECEIPT',
    toLabel: 'BILLED TO',
    totalLabel: 'TOTAL PAID',
    signLabel: 'CUSTOMER SIGNATURE',
    dateLabel: null,
  },
  invoice: {
    label: 'Invoice',
    noun: 'invoice',
    title: 'INVOICE',
    toLabel: 'BILL TO',
    totalLabel: 'AMOUNT DUE',
    signLabel: 'CUSTOMER SIGNATURE',
    dateLabel: 'DUE DATE',
  },
};

// Old receipts were saved before document types existed and have no docType.
export const docTypeOf = (doc) => (DOC_TYPES[doc?.docType] ? doc.docType : 'receipt');
export const docConfig = (doc) => DOC_TYPES[docTypeOf(doc)];

export const themeOf = (business) => (THEME_KEYS.includes(business?.theme) ? business.theme : 'classic');

// One prefix per company (up to 9 letters or digits). Numbers read PREFIX-YEAR-00001; the year fills itself in
// and the count restarts at 1 each year.
export const MAX_PREFIX = 9;
export const prefixFor = (business) => business?.numberPrefix || 'DOC';

export const formatNumber = (prefix, year, n) => `${prefix}-${year}-${String(n).padStart(5, '0')}`;

export const pdfFilename = (doc) => `${docConfig(doc).label}-${doc.receiptNumber}.pdf`;
