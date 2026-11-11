/**
 * Citation Formatting Utility for Bugsnip Citation Builder
 * Supports APA (7th ed), MLA (9th ed), and Chicago (17th ed Notes-Bibliography)
 * 100% Client-side execution.
 * 
 * Note: These are robust implementations of official style guidelines for common source types.
 */

export type CitationStyle = 'apa' | 'mla' | 'chicago';
export type SourceType = 'book' | 'journal' | 'website' | 'newspaper' | 'video';

export interface Author {
  firstName: string;
  middleName?: string;
  lastName: string;
}

export interface CitationData {
  style: CitationStyle;
  sourceType: SourceType;
  authors: Author[];
  title: string;           // Book Title, Article Title, Page Title, Video Title
  containerTitle?: string; // Journal Name, Site Name, Newspaper Name, Platform (YouTube)
  publisher?: string;      // Publisher name
  year?: string;           // Year (e.g. 2023) or Date
  date?: string;           // Specific date (e.g. Oct 12, 2023 or 2023-10-12)
  accessDate?: string;     // Access date for websites/online sources
  volume?: string;         // Volume number
  issue?: string;          // Issue number
  pages?: string;          // Page range (e.g. 12-34)
  edition?: string;        // Edition (e.g. 2nd)
  city?: string;           // Publication city (for Chicago)
  url?: string;            // URL or DOI link
  doi?: string;            // Digital Object Identifier
}

export interface CitationResult {
  fullReferenceHtml: string;   // HTML with <em> tags for titles
  fullReferenceText: string;   // Plain text with *asterisks* for italics
  inTextCitation: string;      // Parenthetical / in-text preview
}

/**
 * Helper: Sanitizes text and strips extra whitespace.
 */
function clean(str: string | undefined): string {
  return (str || '').trim();
}

/**
 * Helper: Ensures URLs have protocol.
 */
function formatUrl(urlStr: string | undefined): string {
  const url = clean(urlStr);
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url}`;
}

/**
 * Helper: Extract initials from first and middle names (e.g., "John Paul" -> "J. P.")
 */
function getInitials(firstName: string, middleName?: string): string {
  const f = clean(firstName);
  const m = clean(middleName);
  const fInitial = f ? `${f.charAt(0).toUpperCase()}.` : '';
  const mInitial = m ? ` ${m.charAt(0).toUpperCase()}.` : '';
  return `${fInitial}${mInitial}`.trim();
}

/**
 * Helper: Full name in normal order (e.g. "John P. Smith")
 */
function getFullNameNormal(author: Author): string {
  const f = clean(author.firstName);
  const m = clean(author.middleName);
  const l = clean(author.lastName);
  const mStr = m ? ` ${m.charAt(0).toUpperCase()}.` : '';
  return `${f}${mStr} ${l}`.trim();
}

/**
 * Helper: Short title for in-text citations when no author is present
 */
function getShortTitle(title: string): string {
  const t = clean(title);
  if (!t) return 'Untitled';
  const words = t.split(/\s+/);
  return words.slice(0, 3).join(' ') + (words.length > 3 ? '...' : '');
}

// ============================================================================
// AUTHOR FORMATTING HELPERS
// ============================================================================

export function formatAuthorsAPA(authors: Author[]): string {
  const valid = authors.filter(a => clean(a.lastName));
  if (valid.length === 0) return '';

  const formatted = valid.map(a => {
    const last = clean(a.lastName);
    const initials = getInitials(a.firstName, a.middleName);
    return initials ? `${last}, ${initials}` : last;
  });

  if (formatted.length === 1) return `${formatted[0]}.`;
  if (formatted.length === 2) return `${formatted[0]}, & ${formatted[1]}.`;
  
  if (formatted.length <= 20) {
    const allButLast = formatted.slice(0, -1).join(', ');
    return `${allButLast}, & ${formatted[formatted.length - 1]}.`;
  }

  // 21+ authors: list first 19, then ellipsis, then last
  const first19 = formatted.slice(0, 19).join(', ');
  const lastAuthor = formatted[formatted.length - 1];
  return `${first19}, ... ${lastAuthor}.`;
}

export function formatAuthorsMLA(authors: Author[]): string {
  const valid = authors.filter(a => clean(a.lastName));
  if (valid.length === 0) return '';

  if (valid.length === 1) {
    const a = valid[0];
    const rest = clean(a.firstName) + (a.middleName ? ` ${clean(a.middleName)}` : '');
    return rest ? `${clean(a.lastName)}, ${rest}.` : `${clean(a.lastName)}.`;
  }

  if (valid.length === 2) {
    const a1 = valid[0];
    const rest1 = clean(a1.firstName) + (a1.middleName ? ` ${clean(a1.middleName)}` : '');
    const name1 = rest1 ? `${clean(a1.lastName)}, ${rest1}` : clean(a1.lastName);
    const name2 = getFullNameNormal(valid[1]);
    return `${name1}, and ${name2}.`;
  }

  // 3+ authors: First, et al.
  const a1 = valid[0];
  const rest1 = clean(a1.firstName) + (a1.middleName ? ` ${clean(a1.middleName)}` : '');
  const name1 = rest1 ? `${clean(a1.lastName)}, ${rest1}` : clean(a1.lastName);
  return `${name1}, et al.`;
}

export function formatAuthorsChicago(authors: Author[]): string {
  const valid = authors.filter(a => clean(a.lastName));
  if (valid.length === 0) return '';

  if (valid.length === 1) {
    const a = valid[0];
    const rest = clean(a.firstName) + (a.middleName ? ` ${clean(a.middleName)}` : '');
    return rest ? `${clean(a.lastName)}, ${rest}.` : `${clean(a.lastName)}.`;
  }

  if (valid.length === 2) {
    const a1 = valid[0];
    const rest1 = clean(a1.firstName) + (a1.middleName ? ` ${clean(a1.middleName)}` : '');
    const name1 = rest1 ? `${clean(a1.lastName)}, ${rest1}` : clean(a1.lastName);
    const name2 = getFullNameNormal(valid[1]);
    return `${name1}, and ${name2}.`;
  }

  if (valid.length <= 7) {
    const a1 = valid[0];
    const rest1 = clean(a1.firstName) + (a1.middleName ? ` ${clean(a1.middleName)}` : '');
    const name1 = rest1 ? `${clean(a1.lastName)}, ${rest1}` : clean(a1.lastName);
    const middleNames = valid.slice(1, -1).map(a => getFullNameNormal(a)).join(', ');
    const lastAuthor = getFullNameNormal(valid[valid.length - 1]);
    return middleNames ? `${name1}, ${middleNames}, and ${lastAuthor}.` : `${name1}, and ${lastAuthor}.`;
  }

  // 8+ authors: First author et al.
  const a1 = valid[0];
  const rest1 = clean(a1.firstName) + (a1.middleName ? ` ${clean(a1.middleName)}` : '');
  const name1 = rest1 ? `${clean(a1.lastName)}, ${rest1}` : clean(a1.lastName);
  return `${name1}, et al.`;
}

// ============================================================================
// IN-TEXT CITATION GENERATORS
// ============================================================================

export function generateInTextCitation(data: CitationData): string {
  const style = data.style;
  const validAuthors = (data.authors || []).filter(a => clean(a.lastName));
  const year = clean(data.year) || (clean(data.date) ? clean(data.date).substring(0, 4) : 'n.d.');
  const page = clean(data.pages);

  if (style === 'apa') {
    if (validAuthors.length === 0) {
      const shortTitle = getShortTitle(data.title);
      return `("${shortTitle}", ${year})`;
    }
    if (validAuthors.length === 1) {
      return `(${clean(validAuthors[0].lastName)}, ${year})`;
    }
    if (validAuthors.length === 2) {
      return `(${clean(validAuthors[0].lastName)} & ${clean(validAuthors[1].lastName)}, ${year})`;
    }
    return `(${clean(validAuthors[0].lastName)} et al., ${year})`;
  }

  if (style === 'mla') {
    const pStr = page ? ` ${page}` : '';
    if (validAuthors.length === 0) {
      const shortTitle = getShortTitle(data.title);
      return `("${shortTitle}"${pStr})`;
    }
    if (validAuthors.length === 1) {
      return `(${clean(validAuthors[0].lastName)}${pStr})`;
    }
    if (validAuthors.length === 2) {
      return `(${clean(validAuthors[0].lastName)} and ${clean(validAuthors[1].lastName)}${pStr})`;
    }
    return `(${clean(validAuthors[0].lastName)} et al.${pStr})`;
  }

  // Chicago Footnote Style Preview
  if (style === 'chicago') {
    const authorStr = validAuthors.length > 0 
      ? (validAuthors.length === 1 
          ? getFullNameNormal(validAuthors[0])
          : validAuthors.length === 2
            ? `${getFullNameNormal(validAuthors[0])} and ${getFullNameNormal(validAuthors[1])}`
            : `${getFullNameNormal(validAuthors[0])} et al.`)
      : clean(data.title) || 'Untitled';

    const t = clean(data.title);
    const pub = clean(data.publisher);
    const y = year !== 'n.d.' ? year : '';
    const pStr = page ? `, ${page}` : '';

    if (data.sourceType === 'book') {
      const placePub = [clean(data.city), pub].filter(Boolean).join(': ');
      const pubInfo = [placePub, y].filter(Boolean).join(', ');
      const parenthetical = pubInfo ? ` (${pubInfo})` : '';
      return `1. ${authorStr}, <em>${t || 'Book Title'}</em>${parenthetical}${pStr}.`;
    }

    if (data.sourceType === 'journal') {
      const jName = clean(data.containerTitle);
      const vol = clean(data.volume);
      const issue = clean(data.issue) ? `no. ${clean(data.issue)}` : '';
      const volIssue = [vol, issue].filter(Boolean).join(', ');
      return `1. ${authorStr}, "${t || 'Article Title'}," <em>${jName || 'Journal'}</em> ${volIssue} (${y}): ${page || '1'}.`;
    }

    return `1. ${authorStr}, "${t || 'Title'}," ${clean(data.containerTitle) ? `<em>${clean(data.containerTitle)}</em>, ` : ''}${y ? `${y}, ` : ''}${formatUrl(data.url) || ''}.`;
  }

  return '';
}

// ============================================================================
// APA (7TH EDITION) FORMATTERS
// ============================================================================

function formatAPABook(data: CitationData): string {
  const authorStr = formatAuthorsAPA(data.authors);
  const title = clean(data.title);
  const year = clean(data.year) || 'n.d.';
  const edition = clean(data.edition);
  const publisher = clean(data.publisher);

  const titleFormatted = title ? `<em>${title}</em>` : '<em>[Title of book]</em>';
  const edStr = edition ? ` (${edition} ed.)` : '';

  if (authorStr) {
    return `${authorStr} (${year}). ${titleFormatted}${edStr}.${publisher ? ` ${publisher}.` : ''}`;
  } else {
    return `${titleFormatted}${edStr}. (${year}).${publisher ? ` ${publisher}.` : ''}`;
  }
}

function formatAPAJournal(data: CitationData): string {
  const authorStr = formatAuthorsAPA(data.authors);
  const title = clean(data.title);
  const journal = clean(data.containerTitle);
  const year = clean(data.year) || 'n.d.';
  const vol = clean(data.volume);
  const issue = clean(data.issue);
  const pages = clean(data.pages);
  const url = formatUrl(data.url || data.doi);

  const titleStr = title ? `${title}.` : '[Title of article].';
  const journalStr = journal ? `<em>${journal}</em>` : '';
  const volStr = vol ? `, <em>${vol}</em>` : '';
  const issueStr = issue ? `(${issue})` : '';
  const pageStr = pages ? `, ${pages}` : '';
  const urlStr = url ? ` ${url}` : '';

  if (authorStr) {
    return `${authorStr} (${year}). ${titleStr} ${journalStr}${volStr}${issueStr}${pageStr}.${urlStr}`.replace(/\.\./g, '.');
  } else {
    return `${titleStr} (${year}). ${journalStr}${volStr}${issueStr}${pageStr}.${urlStr}`.replace(/\.\./g, '.');
  }
}

function formatAPAWebsite(data: CitationData): string {
  const authorStr = formatAuthorsAPA(data.authors);
  const title = clean(data.title);
  const siteName = clean(data.containerTitle);
  const date = clean(data.date) || clean(data.year) || 'n.d.';
  const url = formatUrl(data.url);

  const titleFormatted = title ? `<em>${title}</em>.` : '<em>[Title of page]</em>.';
  const siteStr = siteName ? ` ${siteName}.` : '';
  const urlStr = url ? ` ${url}` : '';

  if (authorStr) {
    return `${authorStr} (${date}). ${titleFormatted}${siteStr}${urlStr}`;
  } else {
    return `${titleFormatted} (${date}).${siteStr}${urlStr}`;
  }
}

function formatAPANewspaper(data: CitationData): string {
  const authorStr = formatAuthorsAPA(data.authors);
  const title = clean(data.title);
  const pub = clean(data.containerTitle);
  const date = clean(data.date) || clean(data.year) || 'n.d.';
  const pages = clean(data.pages);
  const url = formatUrl(data.url);

  const titleStr = title ? `${title}.` : '[Article title].';
  const pubStr = pub ? `<em>${pub}</em>` : '';
  const pageStr = pages ? `, ${pages}` : '';
  const urlStr = url ? ` ${url}` : '';

  if (authorStr) {
    return `${authorStr} (${date}). ${titleStr} ${pubStr}${pageStr}.${urlStr}`.replace(/\.\./g, '.');
  } else {
    return `${titleStr} (${date}). ${pubStr}${pageStr}.${urlStr}`.replace(/\.\./g, '.');
  }
}

function formatAPAVideo(data: CitationData): string {
  const authorStr = formatAuthorsAPA(data.authors) || clean(data.publisher);
  const title = clean(data.title);
  const platform = clean(data.containerTitle) || 'YouTube';
  const date = clean(data.date) || clean(data.year) || 'n.d.';
  const url = formatUrl(data.url);

  const titleFormatted = title ? `<em>${title}</em> [Video].` : '<em>[Video title]</em> [Video].';
  const platformStr = ` ${platform}.`;
  const urlStr = url ? ` ${url}` : '';

  if (authorStr) {
    return `${authorStr} (${date}). ${titleFormatted}${platformStr}${urlStr}`;
  } else {
    return `${titleFormatted} (${date}).${platformStr}${urlStr}`;
  }
}

// ============================================================================
// MLA (9TH EDITION) FORMATTERS
// ============================================================================

function formatMLABook(data: CitationData): string {
  const authorStr = formatAuthorsMLA(data.authors);
  const title = clean(data.title);
  const edition = clean(data.edition);
  const publisher = clean(data.publisher);
  const year = clean(data.year);

  const titleStr = title ? `<em>${title}</em>.` : '<em>[Book Title]</em>.';
  const edStr = edition ? ` ${edition} ed.,` : '';
  const pubStr = publisher ? ` ${publisher},` : '';
  const yearStr = year ? ` ${year}.` : '';

  if (authorStr) {
    return `${authorStr} ${titleStr}${edStr}${pubStr}${yearStr}`;
  } else {
    return `${titleStr}${edStr}${pubStr}${yearStr}`;
  }
}

function formatMLAJournal(data: CitationData): string {
  const authorStr = formatAuthorsMLA(data.authors);
  const title = clean(data.title);
  const journal = clean(data.containerTitle);
  const vol = clean(data.volume);
  const issue = clean(data.issue);
  const year = clean(data.year);
  const pages = clean(data.pages);
  const url = formatUrl(data.url || data.doi);

  const titleStr = title ? `"${title}."` : '"[Article Title]."';
  const journalStr = journal ? ` <em>${journal}</em>` : '';
  const volStr = vol ? `, vol. ${vol}` : '';
  const issueStr = issue ? `, no. ${issue}` : '';
  const yearStr = year ? `, ${year}` : '';
  const pageStr = pages ? `, pp. ${pages}` : '';
  const urlStr = url ? `, ${url}.` : '.';

  const body = `${journalStr}${volStr}${issueStr}${yearStr}${pageStr}${urlStr}`;

  if (authorStr) {
    return `${authorStr} ${titleStr}${body}`;
  } else {
    return `${titleStr}${body}`;
  }
}

function formatMLAWebsite(data: CitationData): string {
  const authorStr = formatAuthorsMLA(data.authors);
  const title = clean(data.title);
  const site = clean(data.containerTitle);
  const date = clean(data.date) || clean(data.year);
  const access = clean(data.accessDate);
  const url = formatUrl(data.url);

  const titleStr = title ? `"${title}."` : '"[Page Title]."';
  const siteStr = site ? ` <em>${site}</em>,` : '';
  const dateStr = date ? ` ${date},` : '';
  const urlStr = url ? ` ${url}.` : '';
  const accessStr = access ? ` Accessed ${access}.` : '';

  if (authorStr) {
    return `${authorStr} ${titleStr}${siteStr}${dateStr}${urlStr}${accessStr}`;
  } else {
    return `${titleStr}${siteStr}${dateStr}${urlStr}${accessStr}`;
  }
}

function formatMLANewspaper(data: CitationData): string {
  const authorStr = formatAuthorsMLA(data.authors);
  const title = clean(data.title);
  const pub = clean(data.containerTitle);
  const date = clean(data.date) || clean(data.year);
  const pages = clean(data.pages);
  const url = formatUrl(data.url);

  const titleStr = title ? `"${title}."` : '"[Article Title]."';
  const pubStr = pub ? ` <em>${pub}</em>,` : '';
  const dateStr = date ? ` ${date},` : '';
  const pageStr = pages ? ` pp. ${pages},` : '';
  const urlStr = url ? ` ${url}.` : '.';

  if (authorStr) {
    return `${authorStr} ${titleStr}${pubStr}${dateStr}${pageStr}${urlStr}`;
  } else {
    return `${titleStr}${pubStr}${dateStr}${pageStr}${urlStr}`;
  }
}

function formatMLAVideo(data: CitationData): string {
  const authorStr = formatAuthorsMLA(data.authors);
  const title = clean(data.title);
  const platform = clean(data.containerTitle) || 'YouTube';
  const date = clean(data.date) || clean(data.year);
  const url = formatUrl(data.url);

  const titleStr = title ? `"${title}."` : '"[Video Title]."';
  const platformStr = ` <em>${platform}</em>,`;
  const uploadedByStr = authorStr ? ` uploaded by ${authorStr.replace(/\.$/, '')},` : '';
  const dateStr = date ? ` ${date},` : '';
  const urlStr = url ? ` ${url}.` : '.';

  return `${titleStr}${platformStr}${uploadedByStr}${dateStr}${urlStr}`;
}

// ============================================================================
// CHICAGO (17TH EDITION - NOTES & BIBLIOGRAPHY) FORMATTERS
// ============================================================================

function formatChicagoBook(data: CitationData): string {
  const authorStr = formatAuthorsChicago(data.authors);
  const title = clean(data.title);
  const edition = clean(data.edition);
  const city = clean(data.city);
  const publisher = clean(data.publisher);
  const year = clean(data.year);

  const titleStr = title ? `<em>${title}</em>.` : '<em>[Book Title]</em>.';
  const edStr = edition ? ` ${edition} ed.` : '';
  
  const pubDetails = [city, publisher].filter(Boolean).join(': ');
  const pubInfo = [pubDetails, year].filter(Boolean).join(', ');
  const pubStr = pubInfo ? ` ${pubInfo}.` : '';

  if (authorStr) {
    return `${authorStr} ${titleStr}${edStr}${pubStr}`;
  } else {
    return `${titleStr}${edStr}${pubStr}`;
  }
}

function formatChicagoJournal(data: CitationData): string {
  const authorStr = formatAuthorsChicago(data.authors);
  const title = clean(data.title);
  const journal = clean(data.containerTitle);
  const vol = clean(data.volume);
  const issue = clean(data.issue);
  const year = clean(data.year);
  const pages = clean(data.pages);
  const url = formatUrl(data.url || data.doi);

  const titleStr = title ? `"${title}."` : '"[Article Title]."';
  const journalStr = journal ? ` <em>${journal}</em>` : '';
  const volStr = vol ? ` ${vol}` : '';
  const issueStr = issue ? `, no. ${issue}` : '';
  const yearStr = year ? ` (${year})` : '';
  const pageStr = pages ? `: ${pages}` : '';
  const urlStr = url ? `. ${url}.` : '.';

  const body = `${journalStr}${volStr}${issueStr}${yearStr}${pageStr}${urlStr}`;

  if (authorStr) {
    return `${authorStr} ${titleStr}${body}`;
  } else {
    return `${titleStr}${body}`;
  }
}

function formatChicagoWebsite(data: CitationData): string {
  const authorStr = formatAuthorsChicago(data.authors);
  const title = clean(data.title);
  const site = clean(data.containerTitle);
  const date = clean(data.date) || clean(data.year);
  const access = clean(data.accessDate);
  const url = formatUrl(data.url);

  const titleStr = title ? `"${title}."` : '"[Page Title]."';
  const siteStr = site ? ` <em>${site}</em>.` : '';
  const modOrAcc = date ? ` Last modified ${date}.` : (access ? ` Accessed ${access}.` : '');
  const urlStr = url ? ` ${url}.` : '';

  if (authorStr) {
    return `${authorStr} ${titleStr}${siteStr}${modOrAcc}${urlStr}`;
  } else {
    return `${titleStr}${siteStr}${modOrAcc}${urlStr}`;
  }
}

function formatChicagoNewspaper(data: CitationData): string {
  const authorStr = formatAuthorsChicago(data.authors);
  const title = clean(data.title);
  const pub = clean(data.containerTitle);
  const date = clean(data.date) || clean(data.year);
  const url = formatUrl(data.url);

  const titleStr = title ? `"${title}."` : '"[Article Title]."';
  const pubStr = pub ? ` <em>${pub}</em>,` : '';
  const dateStr = date ? ` ${date}.` : '.';
  const urlStr = url ? ` ${url}.` : '';

  if (authorStr) {
    return `${authorStr} ${titleStr}${pubStr}${dateStr}${urlStr}`;
  } else {
    return `${titleStr}${pubStr}${dateStr}${urlStr}`;
  }
}

function formatChicagoVideo(data: CitationData): string {
  const authorStr = formatAuthorsChicago(data.authors);
  const title = clean(data.title);
  const platform = clean(data.containerTitle) || 'YouTube';
  const date = clean(data.date) || clean(data.year);
  const url = formatUrl(data.url);

  const titleStr = title ? `"${title}."` : '"[Video Title]."';
  const platformStr = ` ${platform} video.`;
  const dateStr = date ? ` ${date}.` : '';
  const urlStr = url ? ` ${url}.` : '';

  if (authorStr) {
    return `${authorStr} ${titleStr}${platformStr}${dateStr}${urlStr}`;
  } else {
    return `${titleStr}${platformStr}${dateStr}${urlStr}`;
  }
}

// ============================================================================
// MAIN DISPATCH & PUBLIC UTILITIES
// ============================================================================

const formatters: Record<CitationStyle, Record<SourceType, (data: CitationData) => string>> = {
  apa: {
    book: formatAPABook,
    journal: formatAPAJournal,
    website: formatAPAWebsite,
    newspaper: formatAPANewspaper,
    video: formatAPAVideo
  },
  mla: {
    book: formatMLABook,
    journal: formatMLAJournal,
    website: formatMLAWebsite,
    newspaper: formatMLANewspaper,
    video: formatMLAVideo
  },
  chicago: {
    book: formatChicagoBook,
    journal: formatChicagoJournal,
    website: formatChicagoWebsite,
    newspaper: formatChicagoNewspaper,
    video: formatChicagoVideo
  }
};

/**
 * Converts HTML italics (<em>...</em>) to Markdown asterisks (*...*) or plain text.
 */
export function htmlToPlainText(html: string): string {
  if (!html) return '';
  return html
    .replace(/<\/?em>/gi, '*')
    .replace(/<[^>]+>/g, '') // Strip remaining HTML tags if any
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Main Citation Generation Function
 */
export function generateCitation(data: CitationData): CitationResult {
  const style = data.style || 'apa';
  const sourceType = data.sourceType || 'book';
  
  const formatter = formatters[style]?.[sourceType] || formatters.apa.book;
  const fullHtml = formatter(data);
  const fullText = htmlToPlainText(fullHtml);
  const inText = generateInTextCitation(data);

  return {
    fullReferenceHtml: fullHtml,
    fullReferenceText: fullText,
    inTextCitation: inText
  };
}

/**
 * Helper to determine sort key for alphabetizing bibliographies.
 * Ignores leading articles "A", "An", "The".
 */
export function getBibliographySortKey(item: { authors?: Author[]; title?: string }): string {
  const validAuthors = (item.authors || []).filter(a => clean(a.lastName));
  if (validAuthors.length > 0) {
    const a = validAuthors[0];
    return `${clean(a.lastName)} ${clean(a.firstName)}`.toLowerCase();
  }
  const title = clean(item.title).toLowerCase().replace(/^(a|an|the)\s+/i, '');
  return title || 'zzz';
}

/**
 * Sorts array of citations alphabetized by author last name or title (ignoring "A", "An", "The")
 */
export function sortBibliography<T extends { authors?: Author[]; title?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const keyA = getBibliographySortKey(a);
    const keyB = getBibliographySortKey(b);
    return keyA.localeCompare(keyB);
  });
}
