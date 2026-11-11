export interface FaqItem {
  question: string;
  answer: string;
}

export interface Tool {
  id: string;
  slug: string;
  category: 'dev' | 'student' | 'media' | 'ai';
  subCategory?: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  keywords: string[];
  icon: string;
  featured?: boolean;
  faqs?: FaqItem[];
  status?: 'client' | 'server-pending';
  href?: string;
}

export const toolsConfig: Tool[] = [
  // ==========================================
  // DEV SUITE (Category 1: Developer Core Utilities)
  // ==========================================

  // --- JSON Suite ---
  {
    id: 'json-formatter',
    slug: 'json-formatter',
    category: 'dev',
    subCategory: 'JSON Suite',
    title: 'JSON Formatter, Validator & TS Converter',
    shortDescription: 'Format, validate, inspect tree structures, and convert JSON to TypeScript interfaces offline.',
    fullDescription: 'Format, validate, beautify, and convert JSON into TypeScript interfaces instantly in your browser. 100% private, client-side execution with zero server uploads.',
    keywords: [
      'JSON Formatter',
      'JSON Validator',
      'JSON to TypeScript Converter',
      'JSON Pretty Printer',
      'Format JSON',
      'Validate JSON',
      'JSON Formatter Online',
      'JSON to TS',
      'JSON to TypeScript',
      'beautify json',
      'json tree view',
      'json validator online'
    ],
    icon: 'Code2',
    featured: true,
    faqs: [
      {
        question: 'Is my JSON data secure and private on Bugsnip?',
        answer: 'Yes, 100% private and secure. All JSON formatting, syntax validation, collapsible tree rendering, and TypeScript interface generation execute entirely inside your local browser memory using client-side JavaScript. Your raw data, API responses, authorization tokens, and configuration files are never transmitted to or stored on any external server.'
      },
      {
        question: 'How does the JSON syntax validation and error detection work?',
        answer: 'As you type or paste JSON into the editor, the validator automatically parses the payload and checks for syntax violations such as trailing commas, unquoted keys, unclosed brackets, or invalid literals. If an error is detected, an alert banner displays the exact parse error description and highlights the error line number in real time.'
      },
      {
        question: 'How do I convert JSON objects into TypeScript interfaces?',
        answer: 'Click the "Type" tab in either the left or right editor toolbar. The built-in generator automatically parses your JSON structure, infers appropriate TypeScript primitive types, arrays, and nested sub-interfaces, and generates exportable TypeScript code with customizable root interface naming.'
      },
      {
        question: 'Can I view nested JSON objects as an interactive tree or table?',
        answer: 'Yes. Switch to the "Tree" tab to explore deeply nested JSON data with collapsible, color-coded node branches, or select the "Table" tab to inspect arrays of objects in a structured, spreadsheet-like tabular grid with sortable columns.'
      },
      {
        question: 'Can I format or minify JSON offline without an internet connection?',
        answer: 'Yes. Because Bugsnip is built as a client-side web application, all formatting, beautification, minification, tree rendering, and TypeScript code generation happen locally in your browser. Once loaded, the tool works completely offline with zero network latency.'
      },
      {
        question: 'Does this tool support file upload and download?',
        answer: 'Yes. You can upload .json and .txt files directly into the editor using the upload button, and download your formatted JSON (.json), minified payloads, or generated TypeScript definitions (.ts) with a single click.'
      }
    ]
  },
  {
    id: 'json-minifier',
    slug: 'json-minifier',
    category: 'dev',
    subCategory: 'JSON Suite',
    title: 'JSON Minifier',
    shortDescription: 'Minify JSON online by removing unnecessary whitespace and line breaks to reduce payload size.',
    fullDescription: 'Minify JSON payloads instantly in your browser. Strip whitespace, indentation, and newlines to optimize JSON file size for APIs and network requests with zero server uploads.',
    keywords: [
      'JSON Minifier',
      'Minify JSON',
      'JSON Minifier Online',
      'JSON Minify',
      'Minify JSON Online',
      'JSON Compressor',
      'JSON Minification Tool',
      'Compress JSON',
      'minify json string',
      'compact json online',
      'json whitespace remover',
      'client side json minifier'
    ],
    icon: 'Minimize2',
    featured: true,
    faqs: [
      {
        question: 'What is a JSON Minifier and what does it do?',
        answer: 'A JSON Minifier parses structured JSON data and removes all redundant whitespace characters, including indentation spaces, tabs, and newlines. The resulting compact string contains the exact same data structure and values in fewer bytes, optimizing it for network transmission, storage, and API payload delivery.'
      },
      {
        question: 'Does minifying JSON change its structure, keys, or data types?',
        answer: 'No. JSON minification is a completely lossless transformation. It preserves every object key, array index, boolean, number, string value, and null literal without altering data types or precision. Valid JSON parsers parse minified JSON identically to formatted JSON.'
      },
      {
        question: 'What is the difference between JSON minification and JSON compression?',
        answer: 'Minification is text-level whitespace stripping that reduces character count while keeping valid JSON text. Compression (such as Gzip, Brotli, or Deflate) uses binary algorithms to encode repetitive patterns across HTTP payloads. Minifying JSON before compression yields the smallest possible payload size over the wire.'
      },
      {
        question: 'Is my JSON data uploaded or stored on any server?',
        answer: 'No. Bugsnip processes all JSON minification 100% client-side inside your browser\'s JavaScript runtime engine. Your JSON payloads, configuration files, authentication tokens, and API records are never transmitted across the network or stored on any external server.'
      },
      {
        question: 'How much file size reduction can I expect from minifying JSON?',
        answer: 'The percentage reduction depends on the formatting style and nesting depth of your source JSON. Deeply nested JSON files with extensive 2-space or 4-space indentations and line breaks typically experience a 20% to 50% decrease in raw text size when minified.'
      },
      {
        question: 'Can I upload files and download the minified JSON result?',
        answer: 'Yes. You can upload any local .json or .txt file into the editor, view real-time size metrics, and click the download button to export the minified output as a .json file instantly.'
      }
    ]
  },
  {
    id: 'json-to-csv',
    slug: 'json-to-csv',
    category: 'dev',
    subCategory: 'JSON Suite',
    title: 'JSON to CSV & CSV to JSON Converter',
    shortDescription: 'Convert JSON to CSV and CSV to JSON online with real-time table preview, custom delimiters, and dot-notation flattening.',
    fullDescription: 'Convert JSON array payloads to CSV spreadsheets and parse CSV back into JSON objects instantly in your browser. Features live table preview, custom delimiter selection (comma, tab, semicolon, pipe), object flattening, and automatic data type inference with 100% private client-side processing.',
    keywords: [
      'JSON to CSV',
      'CSV to JSON',
      'JSON to CSV Converter',
      'CSV to JSON Converter',
      'JSON to CSV Converter Online',
      'CSV to JSON Converter Online',
      'Convert JSON to CSV',
      'Convert CSV to JSON',
      'JSON CSV Converter',
      'CSV JSON Converter',
      'JSON to CSV Online',
      'CSV to JSON Online',
      'Convert JSON into CSV',
      'Convert CSV into JSON',
      'Free JSON to CSV Converter',
      'Free CSV to JSON Converter',
      'json to excel',
      'csv to json parser',
      'json array to csv',
      'client side json to csv'
    ],
    icon: 'ArrowLeftRight',
    featured: true,
    faqs: [
      {
        question: 'What is a JSON to CSV and CSV to JSON converter?',
        answer: 'A JSON to CSV and CSV to JSON converter is a bidirectional data transformation utility that translates structured JSON objects and arrays into tabular CSV (comma-separated values) spreadsheets and vice versa. It enables developers and data analysts to export API payloads into Excel or Google Sheets and convert spreadsheet exports into JSON for backend databases or frontend applications.'
      },
      {
        question: 'How does the converter handle nested JSON objects and arrays during CSV export?',
        answer: 'When converting JSON to CSV with the "Flatten Nested Objects" option enabled, nested object keys are recursively flattened into dot-notation column headers (e.g. user.address.city). Nested arrays are converted into comma-delimited strings within the cell, ensuring full compatibility with spreadsheet software.'
      },
      {
        question: 'How does CSV to JSON conversion infer numbers, booleans, and null values?',
        answer: 'When the "Parse Types" option is checked, the CSV to JSON parser automatically evaluates cell values and converts numeric text into numbers (e.g. 125000), "true"/"false" into boolean primitives, and empty or "null" cells into JavaScript null literals, rather than treating every value as a raw string.'
      },
      {
        question: 'Which CSV delimiters and separators are supported?',
        answer: 'Bugsnip supports standard Comma (,), Tab (\\t for TSV files), Semicolon (; common in European spreadsheet locales), and Pipe (|) delimiters. You can switch delimiters instantly using the dropdown selector.'
      },
      {
        question: 'Is my JSON or CSV data uploaded to any server during conversion?',
        answer: 'No. All JSON and CSV parsing, dot-notation flattening, type inference, table rendering, and file exports execute 100% locally inside your web browser memory using client-side JavaScript. Your sensitive customer records, API tokens, and database exports are never transmitted over the network.'
      },
      {
        question: 'What JSON structure is required for CSV conversion?',
        answer: 'The converter expects either an array of objects (e.g. [{"id": 1, "name": "Alex"}]) or a single object. Each object in the array represents a row in the CSV spreadsheet, and unique object property keys become the CSV column headers.'
      },
      {
        question: 'Can I preview my data in a table and export files directly?',
        answer: 'Yes. The converter features a real-time "Table Preview" tab that renders your parsed rows and columns in an interactive spreadsheet grid. You can also view the raw output, copy it to your clipboard with one click, or download the converted result as a .csv or .json file.'
      },
      {
        question: 'Can I upload existing files from my computer?',
        answer: 'Yes. You can upload local .json, .csv, .tsv, or .txt files directly into the editor using the Upload button or by dragging and dropping them into the input area. The tool automatically detects file extensions and configures the appropriate conversion direction.'
      }
    ]
  },
  {
    id: 'csv-to-excel',
    slug: 'csv-to-excel',
    category: 'dev',
    subCategory: 'JSON Suite',
    title: 'CSV to Excel Converter',
    shortDescription: 'Convert CSV files and text to Excel spreadsheets (.xlsx) with live table preview and client-side processing.',
    fullDescription: 'Convert CSV and TSV files or raw text into proper Microsoft Excel (.xlsx) spreadsheets instantly in your browser. Features RFC-4180 parsing, live table preview, quote handling, and 100% private client-side processing.',
    keywords: [
      'CSV to Excel',
      'Convert CSV to Excel',
      'CSV to XLSX',
      'CSV to Excel Converter',
      'Convert CSV to XLSX Online',
      'CSV to Excel Online',
      'Free CSV to Excel Converter',
      'TSV to Excel',
      'CSV Spreadsheet Converter',
      'Client side CSV to Excel'
    ],
    icon: 'FileSpreadsheet',
    featured: true,
    faqs: [
      {
        question: 'How does the CSV to Excel converter work?',
        answer: 'The converter parses your uploaded CSV or pasted text locally in browser memory using a robust parser that handles commas inside quotes and multiline fields, then generates a binary Excel workbook (.xlsx) ready for instant download.'
      },
      {
        question: 'Is my CSV data uploaded to any server?',
        answer: 'No. Processing happens 100% client-side inside your browser JavaScript engine. Your files and spreadsheets are never transmitted over network servers.'
      },
      {
        question: 'Does it support TSV and different delimiters?',
        answer: 'Yes. You can convert comma-separated (CSV), tab-separated (TSV), semicolon, or pipe-delimited text into proper Excel spreadsheets.'
      },
      {
        question: 'Can I preview my CSV data before converting to Excel?',
        answer: 'Yes. The interactive table preview shows the parsed rows and columns so you can verify data formatting before downloading your .xlsx file.'
      }
    ]
  },
  {
    id: 'excel-to-csv',
    slug: 'excel-to-csv',
    category: 'dev',
    subCategory: 'JSON Suite',
    title: 'Excel to CSV Converter',
    shortDescription: 'Convert Excel workbooks (.xlsx, .xls) to CSV text with multi-sheet selection, live table preview, and client-side privacy.',
    fullDescription: 'Convert Microsoft Excel spreadsheets (.xlsx, .xls) to CSV plain text directly in your browser. Supports multi-sheet selection, live preview, instant clipboard copying, and .csv export.',
    keywords: [
      'Excel to CSV',
      'Convert Excel to CSV',
      'XLSX to CSV',
      'XLS to CSV',
      'Excel to CSV Converter',
      'Excel to CSV Online',
      'Free Excel to CSV Converter',
      'Spreadsheet to CSV',
      'Multi sheet Excel to CSV'
    ],
    icon: 'FileSpreadsheet',
    featured: true,
    faqs: [
      {
        question: 'Can I convert multi-sheet Excel workbooks to CSV?',
        answer: 'Yes! If your uploaded workbook contains multiple worksheets, a sheet dropdown selector lets you pick which worksheet to preview and convert to CSV.'
      },
      {
        question: 'Can password-protected Excel files be converted?',
        answer: 'Password-protected Excel files cannot be processed client-side without decrypting first. Please remove password protection before uploading.'
      },
      {
        question: 'Are my Excel files sent to external servers?',
        answer: 'No. Parsing happens entirely in your local browser memory using client-side JavaScript. Your confidential financial reports and datasets remain private.'
      }
    ]
  },
  {
    id: 'xml-to-json',
    slug: 'xml-to-json',
    category: 'dev',
    subCategory: 'JSON Suite',
    title: 'XML to JSON Converter',
    shortDescription: 'Convert XML documents to formatted JSON structures online with syntax highlighting, attribute preservation, and client-side privacy.',
    fullDescription: 'Convert XML documents and snippets into clean, structured JSON objects instantly. Features attribute preservation, automatic data type parsing, formatted JSON output, and 100% private in-browser conversion.',
    keywords: [
      'XML to JSON',
      'Convert XML to JSON',
      'XML to JSON Converter',
      'XML to JSON Converter Online',
      'XML to JSON Online',
      'Free XML to JSON Converter',
      'Parse XML to JSON',
      'XML parser to JSON'
    ],
    icon: 'FileCode',
    featured: true,
    faqs: [
      {
        question: 'How are XML attributes handled in the JSON output?',
        answer: 'XML element attributes are preserved as object keys prefixed with "@_" (e.g. @_id), ensuring attribute data is retained alongside child elements.'
      },
      {
        question: 'Does this converter handle XML namespaces and CDATA?',
        answer: 'Yes, namespaces and CDATA sections are parsed gracefully into standard JSON properties without crashing.'
      },
      {
        question: 'Is my XML payload secure on Bugsnip?',
        answer: 'Yes, 100% client-side execution. Your XML files, API responses, and configuration payloads are parsed locally in browser memory.'
      }
    ]
  },
  {
    id: 'json-to-xml',
    slug: 'json-to-xml',
    category: 'dev',
    subCategory: 'JSON Suite',
    title: 'JSON to XML Converter',
    shortDescription: 'Convert JSON payloads and object arrays into well-formed XML documents with syntax highlighting and client-side privacy.',
    fullDescription: 'Convert structured JSON objects and arrays into clean, well-formed XML text. Features customizable root tag conventions, automatic tag name sanitization, pretty-printed formatting, and instant export.',
    keywords: [
      'JSON to XML',
      'Convert JSON to XML',
      'JSON to XML Converter',
      'JSON to XML Converter Online',
      'JSON to XML Online',
      'Free JSON to XML Converter',
      'JSON array to XML'
    ],
    icon: 'FileCode',
    featured: true,
    faqs: [
      {
        question: 'How are JSON arrays converted to XML?',
        answer: 'JSON arrays are converted into repeated XML elements enclosed within parent tags, ensuring valid and readable XML structures.'
      },
      {
        question: 'What happens if a JSON key contains characters invalid in XML tag names?',
        answer: 'Keys with spaces or invalid tag characters are automatically sanitized (e.g. spaces replaced with underscores) to produce valid XML.'
      },
      {
        question: 'Is my JSON data uploaded or stored anywhere?',
        answer: 'No. All validation and XML building execute locally inside your web browser with zero server roundtrips.'
      }
    ]
  },
  {
    id: 'split-csv',
    slug: 'split-csv',
    category: 'dev',
    subCategory: 'JSON Suite',
    title: 'Split CSV File Online',
    shortDescription: 'Split large CSV files into smaller files by row count or file count, with preserved headers and ZIP download.',
    fullDescription: 'Split large CSV datasets into smaller chunk files client-side. Choose to split by rows per file or total file count, preserve header rows, preview output stats, and download all parts in a single ZIP archive.',
    keywords: [
      'Split CSV',
      'CSV Splitter',
      'Split CSV File Online',
      'Split Large CSV',
      'CSV File Splitter',
      'Split CSV by Rows',
      'Split CSV into Multiple Files',
      'Free CSV Splitter Online'
    ],
    icon: 'Scissors',
    featured: true,
    faqs: [
      {
        question: 'Can I preserve column headers in all split CSV files?',
        answer: 'Yes! The "Preserve Header Row" option ensures that the header line from the original CSV is automatically prepended to every split output file.'
      },
      {
        question: 'How are the split files delivered for download?',
        answer: 'All generated CSV files are packaged client-side into a single compressed .zip file so you can download every part with one click.'
      },
      {
        question: 'Can I split very large CSV files?',
        answer: 'Yes! Because processing runs in local browser memory, large CSV files can be split quickly. A progress indicator is shown while processing heavy files.'
      }
    ]
  },

  // --- Text & Code Comparison ---
  {
    id: 'diff-checker',
    slug: 'diff-checker',
    category: 'dev',
    subCategory: 'Text & Code Comparison',
    title: 'Text & Code Diff Checker',
    shortDescription: 'Compare text and code side-by-side online to highlight additions, deletions, and line changes.',
    fullDescription: 'Visual side-by-side and unified inline difference checker for source code and plain text. Spot line and character-level additions and deletions with synchronized scrolling, whitespace filtering, and 100% client-side privacy.',
    keywords: [
      'Text Diff Checker',
      'Code Diff Checker',
      'Text Compare',
      'Diff Checker',
      'Compare Text',
      'Compare Code',
      'Text Comparison Tool',
      'Code Comparison Tool',
      'Online Diff Checker',
      'Text Diff Tool',
      'Code Diff Tool',
      'Text Compare Online',
      'Code Compare Online',
      'Compare Two Texts',
      'Compare Two Files',
      'Online Text Comparison',
      'Online Code Comparison',
      'git diff checker',
      'side by side diff',
      'inline diff viewer'
    ],
    icon: 'GitCompare',
    featured: true,
    faqs: [
      {
        question: 'What is a Diff Checker and how does it work?',
        answer: 'A Diff Checker is a comparison tool that analyzes two pieces of text or source code (Original vs. Modified) and identifies exact additions, deletions, and modifications. It uses a Longest Common Subsequence (LCS) algorithm to compute the minimal set of line and character edits required to transform the original text into the modified version.'
      },
      {
        question: 'Can I compare both plain text and programming source code?',
        answer: 'Yes. Bugsnip\'s Diff Checker supports any plain text or programming language, including JavaScript, TypeScript, Python, HTML, CSS, JSON, YAML, SQL, C++, Java, Go, Rust, and Markdown. It accurately highlights structural changes across both prose documents and code snippets.'
      },
      {
        question: 'What is the difference between Side-by-Side (Split) and Unified (Inline) diff views?',
        answer: 'Side-by-Side (Split) view displays the Original and Modified texts in two parallel, synchronized columns, making it easy to compare corresponding lines side by side. Unified (Inline) view merges both texts into a single sequential git-style stream with + (green) and - (red) line indicators, ideal for mobile screens or compact reviews.'
      },
      {
        question: 'How does character-level difference highlighting work?',
        answer: 'When a line is modified rather than completely deleted and replaced, the Diff Checker performs a secondary character-level comparison on that specific line. It highlights the exact words, characters, or punctuation marks that were added or removed within the line.'
      },
      {
        question: 'Is my text or source code uploaded to any external server?',
        answer: 'No. All diff computations, character-level analyses, and view renderings execute 100% locally inside your web browser memory using client-side JavaScript. Your confidential source code, configuration files, API tokens, and private notes never leave your device.'
      },
      {
        question: 'What does the "Ignore Whitespace" option do?',
        answer: 'Enabling "Ignore Whitespace" normalizes tabs, multiple consecutive spaces, and trailing whitespace across lines before running the comparison. This allows you to focus purely on meaningful logic, syntax, or content changes without being distracted by indentation differences.'
      },
      {
        question: 'How is the similarity percentage score calculated?',
        answer: 'The similarity score measures the proportion of unchanged lines relative to the total number of lines across both documents using the formula: (2 * unchangedLines) / (linesOriginal + linesModified) * 100. A 100% score indicates identical content, while lower percentages reflect greater variation.'
      },
      {
        question: 'Can I upload files and export a Git-formatted diff patch?',
        answer: 'Yes. You can upload local files using the Upload buttons in either panel. After reviewing the differences, click "Copy Diff Summary" to copy a complete overview report along with a standard Git-formatted unified diff patch directly to your clipboard.'
      }
    ]
  },

  // --- Data Encoding & Security ---
  {
    id: 'base64',
    slug: 'base64-encoder-decoder',
    category: 'dev',
    subCategory: 'Data Encoding & Security',
    title: 'Base64 Encoder & Decoder',
    shortDescription: 'Encode plain text, images, and binary files to Base64 strings and decode back with 100% client-side privacy.',
    fullDescription: 'Encode text or files to Base64 and decode Base64 strings instantly online. 100% client-side and free — your data never leaves your browser.',
    keywords: [
      'base64 encoder decoder',
      'base64 encode online',
      'base64 decode text',
      'online base64 tool',
      'Base64 Encoder',
      'Base64 Decoder',
      'base64 encode',
      'base64 decode',
      'image to base64',
      'base64 to image',
      'url safe base64',
      'base64 converter online',
      'utf8 base64',
      'client side base64'
    ],
    icon: 'Type',
    featured: true,
    faqs: [
      {
        question: 'What is Base64 encoding and what is it used for?',
        answer: 'Base64 is a binary-to-text encoding scheme that represents binary data in an ASCII string format using a radix-64 representation. It is widely used across web applications to embed image assets directly into HTML/CSS Data URLs, transfer binary attachments in email protocols (MIME), serialize complex data structures for REST APIs, and transmit cryptographic keys or authentication credentials safely over text-based networks.'
      },
      {
        question: 'Is my text, file, or image data uploaded to any server?',
        answer: 'No. Bugsnip processes all Base64 encoding and decoding 100% client-side inside your browser\'s local JavaScript runtime memory. Your text strings, confidential API keys, passwords, documents, and uploaded image files are never transmitted across the network or stored on any external server.'
      },
      {
        question: 'What is the difference between standard Base64 and URL-Safe Base64?',
        answer: 'Standard Base64 encoding uses the "+" and "/" characters with "=" padding, which have reserved syntactic meanings in URL query strings and URI components. URL-Safe Base64 (RFC 4648 §5) replaces "+" with "-" (minus) and "/" with "_" (underscore), and omits the trailing "=" padding characters so the resulting string can be safely embedded directly into URLs and JWT tokens without percent-encoding.'
      },
      {
        question: 'How does Bugsnip handle UTF-8 multi-byte characters and emojis?',
        answer: 'Standard JavaScript atob() and btoa() functions fail when encountering characters outside the Latin1 range (code point > 255). Bugsnip uses modern TextEncoder and TextDecoder Web APIs to convert UTF-8 strings into raw byte buffers before encoding, ensuring complete, error-free support for international languages, mathematical symbols, and emojis.'
      },
      {
        question: 'Can I encode images or binary files and preview the decoded output?',
        answer: 'Yes. You can drag and drop or upload any local image (PNG, JPG, WebP, SVG, GIF) or binary document (PDF, TXT) to generate standard Base64 strings or complete Data URLs (e.g. data:image/png;base64,...). When decoding a Base64 string representing an image, the tool automatically detects the binary signature and renders a live visual thumbnail preview.'
      },
      {
        question: 'What is double Base64 encoding and how does Bugsnip detect it?',
        answer: 'Double Base64 encoding occurs when a string that is already Base64-encoded is accidentally or intentionally passed through an encoder a second time. Bugsnip automatically inspects the first decoded output; if it detects another valid Base64 payload, an alert banner appears offering a one-click "Decode Inner Layer" button to extract the original underlying content immediately.'
      }
    ]
  },
  {
    id: 'jwt-decoder',
    slug: 'jwt-decoder-encoder',
    category: 'dev',
    subCategory: 'Data Encoding & Security',
    title: 'Token Decoder & Debugger',
    shortDescription: 'Decode, inspect, and debug JWT token headers, payload claims, and expiry timestamps with 100% client-side privacy.',
    fullDescription: 'Decode and debug JSON Web Tokens (JWT) safely in your browser. Inspect header algorithms, payload claims, expiry dates (exp, iat, nbf), and verify HMAC-SHA256 signatures with zero server uploads.',
    keywords: [
      'jwt token decoder',
      'token debugger',
      'decode jwt online',
      'parse jwt payload',
      'JWT Token Decoder',
      'Token Debugger',
      'JWT Decoder Online',
      'JWT Debugger',
      'decode jwt',
      'jwt claims inspector',
      'jwt expiry checker',
      'jwt signature verifier',
      'hmac sha256 jwt verification',
      'client side jwt decoder',
      'parse jwt header'
    ],
    icon: 'KeyRound',
    featured: true,
    faqs: [
      {
        question: 'Are my JWT tokens sent to any backend server?',
        answer: 'No. Bugsnip processes all JWT decoding, payload parsing, and cryptographic verification 100% client-side inside your browser runtime. Your bearer tokens, payload claims, and HMAC secret keys never touch an external server or leave your local device memory.'
      },
      {
        question: 'What is a JSON Web Token (JWT) and what are its three parts?',
        answer: 'A JSON Web Token (RFC 7519) is a compact, URL-safe container format for securely transmitting claims between parties. A JWT consists of three Base64Url-encoded parts separated by periods (.): the Header (specifying token type and cryptographic algorithm like HS256), the Payload (containing claims such as user ID, role, and expiration timestamp), and the Signature (used to verify that the message wasn\'t changed along the way).'
      },
      {
        question: 'How does token expiration (exp) and issued-at (iat) timestamp checking work?',
        answer: 'The token payload contains numeric UNIX timestamp claims such as "exp" (expiration time), "iat" (issued at time), and "nbf" (not before time). Bugsnip automatically compares these values against your local system clock in real time, calculating whether the token is currently active or expired, along with exact remaining duration or elapsed time.'
      },
      {
        question: 'Can this tool verify signatures without transmitting the secret key?',
        answer: 'Yes. Bugsnip leverages the native Web Crypto API (crypto.subtle) built directly into your browser to compute HMAC-SHA256 signatures locally. When you input your secret key, the signature calculation is executed entirely inside your device\'s browser sandbox without any network transmission.'
      },
      {
        question: 'Can Bugsnip decode expired or malformed JWT tokens?',
        answer: 'Yes. Since JSON Web Token headers and payloads are Base64Url-encoded strings rather than encrypted ciphertext, Bugsnip can parse and inspect header parameters and claims even if the token has expired, contains invalid signatures, or lacks signature verification.'
      },
      {
        question: 'What is the difference between Base64 and Base64Url encoding in JWTs?',
        answer: 'Standard Base64 encoding includes characters like "+" and "/" and uses "=" padding, which have special meanings in URL query strings and HTTP headers. Base64Url (RFC 4648 §5) replaces "+" with "-" and "/" with "_", and omits padding characters, making JWT strings safe to transmit in URLs, headers, and web tokens without URI encoding.'
      }
    ]
  },
  {
    id: 'hash-generator',
    slug: 'hash-generator',
    category: 'dev',
    subCategory: 'Data Encoding & Security',
    title: 'Hash Generator (MD5, SHA-1, SHA-256, SHA-512)',
    shortDescription: 'Generate MD5, SHA-1, SHA-256, SHA-512, and HMAC cryptographic hashes online with 100% client-side security.',
    fullDescription: 'Generate MD5, SHA-1, SHA-256, SHA-512, and CRC32 hashes instantly in your browser. 100% client-side and secure — your text never leaves your device.',
    keywords: [
      'hash generator',
      'online hash generator',
      'sha256 generator',
      'md5 hash online',
      'sha512 generator',
      'hash generator online',
      'md5 hash generator',
      'sha256 checksum tool',
      'sha512 checksum generator',
      'sha1 generator',
      'hmac hash generator',
      'file checksum generator client side',
      'cryptographic hash generator',
      'client side hash generator'
    ],
    icon: 'Hash',
    featured: true,
    faqs: [
      {
        question: 'Is my text or file uploaded to a remote server to generate hashes?',
        answer: 'No. All MD5, SHA-1, SHA-256, and SHA-512 cryptographic calculations and file checksum audits run 100% locally inside your browser memory using the native Web Crypto API (window.crypto.subtle) and client-side JavaScript. Your text strings, secret keys, passwords, and uploaded files are never transmitted across the network or stored on any external server.'
      },
      {
        question: 'What is the difference between MD5, SHA-1, SHA-256, and SHA-512?',
        answer: 'MD5 produces a 128-bit (32-character hex) digest and SHA-1 produces a 160-bit (40-character hex) digest; both are legacy algorithms widely used for non-cryptographic checksum verification but deprecated for cryptographic security due to known collision vulnerabilities. SHA-256 (256-bit / 64-character hex) and SHA-512 (512-bit / 128-character hex) are modern members of the SHA-2 family, providing robust, collision-resistant security for digital signatures, blockchain transactions, and data integrity validation.'
      },
      {
        question: 'Which hashing algorithm should I use for passwords and sensitive credentials?',
        answer: 'Fast cryptographic hashes like MD5, SHA-1, SHA-256, and SHA-512 are designed to be fast, which makes them vulnerable to brute-force and dictionary attacks if used directly for password storage without key stretching. For password storage, modern applications use adaptive key-derivation functions such as Argon2, bcrypt, or PBKDF2 with unique salts. However, SHA-256 and SHA-512 are excellent for API authentication tokens, message digests, and digital signatures.'
      },
      {
        question: 'What is a hash collision and why is MD5 considered broken for security?',
        answer: 'A hash collision occurs when two distinct input messages produce the exact same hash output digest. Researchers have demonstrated practical collision attacks against MD5 and SHA-1 where specially crafted different inputs produce matching hashes. Because of this, MD5 and SHA-1 should never be used for digital certificates or cryptographic security, though MD5 remains useful for quick file integrity checks and legacy checksum comparisons.'
      },
      {
        question: 'How does HMAC secret key hashing work and when should I use it?',
        answer: 'HMAC (Hash-based Message Authentication Code) combines a cryptographic hash function (such as SHA-256) with a secret shared key. HMAC verifies both the data integrity (that the payload has not been modified) and the authenticity of the sender (that whoever generated the hash holds the shared secret key). It is widely used in API request signing (e.g. AWS Signature Version 4, GitHub webhooks) and JSON Web Tokens (JWT HS256).'
      },
      {
        question: 'Can I verify file integrity and checksums for downloaded software or ISOs?',
        answer: 'Yes. Switch to the "File Checksum" tab and drop or browse any local file from your computer. Bugsnip reads the file as an ArrayBuffer directly in browser memory and computes MD5, SHA-1, SHA-256, and SHA-512 checksums simultaneously so you can compare them against the publisher\'s published verification hashes.'
      },
      {
        question: 'Is cryptographic hashing the same as data encryption or encoding?',
        answer: 'No. Hashing is a one-way mathematical function that transforms arbitrary-length input into a fixed-length digest that cannot be reversed. Encryption is a two-way function intended to conceal data that can be decrypted with a corresponding key. Encoding (like Base64) is a reversible data representation format designed to ensure binary data survives transmission over text-based protocols.'
      }
    ]
  },

  // --- Markdown & Docs Helpers ---
  {
    id: 'pdf-to-markdown',
    slug: 'pdf-to-markdown',
    category: 'dev',
    subCategory: 'Markdown & Docs Helpers',
    title: 'PDF to Markdown Converter',
    shortDescription: 'Convert PDF documents to clean Markdown (.md) text instantly in your browser with zero server uploads.',
    fullDescription: 'Extract formatted text, headings, bullet lists, and paragraphs from PDF files into clean Markdown format locally in your browser. 100% free and client-side with zero server uploads.',
    keywords: [
      'pdf to markdown',
      'convert pdf to md',
      'pdf to markdown converter online',
      'pdf to md',
      'pdf text extractor',
      'extract pdf to markdown',
      'pdf to md online',
      'convert pdf to markdown free',
      'client side pdf to markdown',
      'pdf to markdown converter'
    ],
    icon: 'FileType2',
    featured: true,
    faqs: [
      {
        question: 'Are my PDF files uploaded to a server?',
        answer: 'No. All PDF text extraction, font size calculations, and Markdown conversions run 100% locally inside your web browser memory. Your confidential PDF contracts, financial reports, technical documentation, and personal files are never uploaded to any remote server or third-party cloud.'
      },
      {
        question: 'Does it preserve headers, lists, and formatting?',
        answer: 'Yes. The parser analyzes text block font height ratios, line coordinates, and structural markers to accurately reconstruct headings (#, ##, ###), standard paragraphs, and bullet lists (-, *) in clean GitHub-flavored Markdown.'
      },
      {
        question: 'Can I convert scanned PDF documents or image-only files?',
        answer: 'This tool extracts native digital vector text streams and font glyphs embedded inside standard PDFs. Scanned image-only PDFs without an embedded OCR text layer will yield empty output because optical character recognition (OCR) requires pixel-level image processing.'
      },
      {
        question: 'What is the maximum PDF file size supported?',
        answer: 'You can convert PDF documents up to 20MB directly in your browser. Because processing executes client-side using device memory, extraction is fast for typical ebooks, whitepapers, meeting notes, and technical specifications.'
      },
      {
        question: 'Can I copy the Markdown or download it as a .md file?',
        answer: 'Yes. Once conversion completes, you can copy the full Markdown text directly to your clipboard with a single click or click "Download .md" to save a clean, formatted Markdown file ready for Notion, GitHub, Obsidian, or static site generators.'
      },
      {
        question: 'How does client-side PDF parsing work in the browser?',
        answer: 'The converter reads the PDF binary stream into browser memory, iterates through the document page tree, and parses glyph positions and font metadata using JavaScript. It then reconstructs structured Markdown elements locally without server round-trip latency.'
      }
    ]
  },
  {
    id: 'html-to-markdown',
    slug: 'html-to-markdown',
    category: 'dev',
    subCategory: 'Markdown & Docs Helpers',
    title: 'HTML to Markdown Converter',
    shortDescription: 'Convert HTML code and web snippets into clean Markdown text instantly in your browser. 100% free and client-side — no code uploaded to servers.',
    fullDescription: 'Convert HTML markup, web code snippets, tables, and rich formatting into clean Markdown (.md) text instantly in your browser. 100% client-side with zero server uploads.',
    keywords: [
      'html to markdown',
      'convert html to md',
      'html to markdown converter online',
      'code to markdown',
      'html to md',
      'convert html to markdown',
      'html to markdown online',
      'html to md converter',
      'html markdown parser',
      'client side html to markdown',
      'clean html to md',
      'turndown markdown converter'
    ],
    icon: 'Code',
    featured: true,
    faqs: [
      {
        question: 'What is an HTML to Markdown Converter and how does it work?',
        answer: 'An HTML to Markdown Converter parses HyperText Markup Language (HTML) elements — including headings, paragraphs, links, images, tables, lists, and code blocks — and translates them into equivalent lightweight Markdown (.md) syntax. It strips unnecessary boilerplate tags and inline styles while preserving semantic structure, making content ready for documentation wikis, GitHub READMEs, Notion, and static site generators.'
      },
      {
        question: 'Is my HTML code sent to any remote server?',
        answer: 'No. Bugsnip processes all HTML to Markdown conversions 100% client-side inside your browser\'s JavaScript runtime memory. Your raw HTML snippets, private source code, web pages, and confidential documentation are never transmitted across the network or stored on any external server.'
      },
      {
        question: 'Does the converter preserve code blocks and syntax highlighting?',
        answer: 'Yes! HTML <pre> and <code> tags containing programming language classes (e.g. class="language-typescript" or class="language-python") are automatically converted into fenced Markdown code blocks (```typescript ... ```), preserving exact indentation, line breaks, and language identifiers.'
      },
      {
        question: 'How are HTML tables converted to Markdown?',
        answer: 'HTML <table>, <thead>, <tbody>, <tr>, <th>, and <td> elements are converted into standard GitHub-flavored Markdown grid tables with pipe (|) column separators and hyphens (---) dividing the header row from table data rows.'
      },
      {
        question: 'Can I strip unsafe script and style tags automatically?',
        answer: 'Yes. The built-in "Strip <script> & <style>" parser toggle automatically removes <script>, <style>, <iframe>, and HTML comment blocks before conversion, ensuring that your generated Markdown contains only clean, sanitized text and structural content.'
      },
      {
        question: 'How are inline styles, CSS classes, and generic <div> or <span> tags handled?',
        answer: 'Markdown is designed for clean, semantic typography rather than presentation styling. Cosmetic CSS classes and inline style attributes are stripped during conversion, while semantic formatting like <strong>, <em>, <a>, and <code> tags are preserved as standard bold (**text**), italic (*text*), link ([text](url)), and inline code (`code`) syntax.'
      },
      {
        question: 'Which Markdown heading and list styles can I configure?',
        answer: 'You can customize your output using the parser options toolbar: choose between ATX headers (# Heading) or Setext underlines, select dash (-), asterisk (*), or plus (+) list markers, and switch between fenced (```) or 4-space indented code block styles.'
      }
    ]
  },
  {
    id: 'readme-generator',
    slug: 'readme-generator',
    category: 'dev',
    subCategory: 'Markdown & Docs Helpers',
    title: 'README.md Previewer & Generator',
    shortDescription: 'Create, edit, and preview GitHub README.md files live in your browser. 100% client-side and free — build professional project documentation instantly.',
    fullDescription: 'Interactive GitHub-flavored Markdown README editor with pre-built documentation templates, Shields.io badge shortcuts, live side-by-side preview, and instant export — 100% private in-browser.',
    keywords: [
      'readme generator',
      'readme previewer',
      'github readme editor',
      'markdown readme generator online',
      'readme builder online',
      'github markdown previewer',
      'readme template generator',
      'shields io badge generator',
      'client side markdown editor',
      'online readme creator',
      'readme maker github'
    ],
    icon: 'BookOpen',
    featured: true,
    faqs: [
      {
        question: 'Does this generator support GitHub Flavored Markdown (GFM)?',
        answer: 'Yes! Bugsnip’s live preview engine fully supports GitHub Flavored Markdown (GFM) specifications, including task list checkboxes, fenced code blocks with syntax highlighting classes, autolinked URLs, strikethroughs (~text~), blockquotes, and Markdown grid tables.'
      },
      {
        question: 'Are my README drafts or project files saved on a server?',
        answer: 'No. Bugsnip operates 100% client-side inside your local browser memory. Your documentation text, repository secrets, environment variables, and proprietary code architecture notes are never transmitted over the internet or stored on external servers.'
      },
      {
        question: 'Can I upload an existing README.md file to edit and preview?',
        answer: 'Yes! Click the "Upload .md" button in the action toolbar or select a local .md or .txt file from your device. The editor instantly loads your existing documentation for real-time previewing, editing, and formatting enhancements.'
      },
      {
        question: 'Which Shields.io badges and tech stack icons can I insert?',
        answer: 'The quick-insert toolbar includes one-click snippets for MIT and Apache License badges, release version tags, build passing indicators, and high-visibility technology stack badges (React, TypeScript, TailwindCSS, Next.js, Node.js, Python, and more).'
      },
      {
        question: 'What view modes are available in the editor?',
        answer: 'You can switch between three responsive layout modes: "Split View" (side-by-side raw input and rendered preview), "Edit Only" (distraction-free full-width Markdown editor), and "Preview Only" (full-width rendered documentation view).'
      },
      {
        question: 'How do I export my finished README for GitHub?',
        answer: 'You can click "Copy Raw" to copy the raw Markdown syntax directly to your clipboard to paste into GitHub, GitLab, or Bitbucket, or click "Download README.md" to save a ready-to-commit Markdown file directly to your project root.'
      },
      {
        question: 'Can I include custom HTML elements, collapsed details, and images?',
        answer: 'Yes. GitHub-flavored Markdown permits embedded HTML tags such as <details><summary>, <img> with width/height attributes, aligned <div> tags, and custom badge anchors. The live previewer renders standard HTML markup faithfully.'
      }
    ]
  },

  // --- Regex & Strings ---
  {
    id: 'regex-tester',
    slug: 'regex-tester',
    category: 'dev',
    subCategory: 'Regex & Strings',
    title: 'Regex Tester & Live Match Highlighter',
    shortDescription: 'Test regular expressions and highlight matching text in real time with 100% client-side privacy.',
    fullDescription: 'Test regular expressions and highlight matching text in real time. 100% client-side and free — debug JS, Python, and PCRE regex patterns instantly with capture groups, presets, and flag controls.',
    keywords: [
      'Regex Tester',
      'Online Regex Tester',
      'Regex Match Highlighter',
      'Test Regular Expression',
      'Regex Tester Online',
      'Regex Debugger',
      'JavaScript Regex Tester',
      'PCRE Regex Tester',
      'Python Regex Tester',
      'Regex Capture Groups',
      'Regex Flags Tester',
      'Regex Cheat Sheet',
      'Real Time Regex Tester',
      'Regex Validator',
      'Regex Parser Online'
    ],
    icon: 'Regex',
    featured: true,
    faqs: [
      {
        question: 'Which regular expression engine does Bugsnip Regex Tester use?',
        answer: 'Bugsnip runs on your web browser\'s native ECMAScript JavaScript RegExp engine (V8 on Chrome/Edge/Node, SpiderMonkey on Firefox, and JavaScriptCore on Safari). It supports standard modern regex features including lookaheads (?=...), lookbehinds (?<=...), non-capturing groups (?:...), named capture groups (?<name>...), Unicode property escapes (\\p{...}), and standard flags (g, i, m, s, u, y).'
      },
      {
        question: 'Which regex flags (g, i, m, s, u, y) are supported and how do they work?',
        answer: 'The tester supports all standard flags: "g" (Global) matches all occurrences instead of stopping after the first match; "i" (Case-Insensitive) matches lowercase and uppercase letters interchangeably; "m" (Multiline) causes "^" and "$" to match the beginning and end of each individual line; "s" (DotAll/Single-Line) allows "." to match newline characters (\\n); "u" (Unicode) enables full UTF-16 surrogate pairs and Unicode property escapes (\\p{Letter}); and "y" (Sticky) matches only from the exact index indicated by the lastIndex property.'
      },
      {
        question: 'Is my test data or regex pattern sent to a backend server?',
        answer: 'No. Bugsnip is 100% client-side. All regex compilation, pattern execution, visual text highlighting, and capture group extraction occur purely inside your local browser memory. No sensitive log files, authentication credentials, customer records, or regex strings are ever transmitted over the network.'
      },
      {
        question: 'How does client-side execution protect against ReDoS (Regular Expression Denial of Service)?',
        answer: 'ReDoS occurs when poorly structured regular expressions with nested quantifiers cause catastrophic backtracking on servers, locking up backend worker threads. Because Bugsnip executes regular expressions strictly on your local device, complex patterns cannot crash remote server infrastructures. Furthermore, execution timeouts and iteration caps prevent browser tab freezing.'
      },
      {
        question: 'How do capturing groups and non-capturing groups work in this tester?',
        answer: 'Parentheses "()" create numbered capturing groups that extract specific sub-patterns from a matched string (e.g. extracting the domain from an email). Non-capturing groups "(?:...)" group elements for repetition or alternation without storing the sub-match in memory, optimizing performance and keeping group indexes clean.'
      },
      {
        question: 'Can I copy extracted regex matches or the full expression with flags?',
        answer: 'Yes. You can click "Copy Regex" to copy the formatted regular expression with all active flags (e.g. /pattern/gi) or click "Copy Matches" to copy the list of every highlighted match text string directly to your clipboard.'
      }
    ]
  },
  {
    id: 'uuid-generator',
    slug: 'uuid-generator',
    category: 'dev',
    subCategory: 'Regex & Strings',
    title: 'UUID & API Key Generator',
    shortDescription: 'Generate cryptographically secure UUID v4 strings, secret API keys, and random tokens.',
    fullDescription: 'Create cryptographically secure v4 UUIDs, random API secrets, alphanumeric strings, and hex keys in bulk using crypto.getRandomValues(). 100% private client-side CSPRNG.',
    keywords: [
      'uuid generator',
      'api key generator',
      'generate uuid v4 online',
      'random secret key generator',
      'uuid v4 bulk generator',
      'crypto secure uuid',
      'guid generator online',
      'high entropy token generator',
      'hex secret generator',
      'base64 key generator',
      'random string generator'
    ],
    icon: 'Key',
    featured: true,
    faqs: [
      {
        question: 'Are the generated UUIDs and API keys truly random and secure?',
        answer: 'Yes. All UUIDs and random keys are generated using your web browser\'s native Web Crypto API (crypto.getRandomValues), providing hardware-level high entropy suitable for secret keys and authentication tokens.'
      },
      {
        question: 'Are any generated keys stored or logged on a server?',
        answer: 'No. Random token generation happens 100% locally in your browser memory. Bugsnip does not log, track, or transmit your generated secrets over the network.'
      },
      {
        question: 'What is the probability of a UUID v4 collision?',
        answer: 'A UUID v4 contains 122 bits of random entropy with 5.3x10^36 possible combinations. To reach a 50% collision probability, you would need to generate approximately 2.71 quintillion UUIDs.'
      },
      {
        question: 'What is the difference between Web Crypto API crypto.getRandomValues() and Math.random()?',
        answer: 'Math.random() uses deterministic pseudo-random algorithms unsuitable for cryptographic keys. crypto.getRandomValues() uses OS-level hardware entropy sources to produce true cryptographically secure random values.'
      },
      {
        question: 'What format standards do UUID v4 and GUID follow?',
        answer: 'UUID v4 conforms to RFC 4122 / RFC 9562 standards with 32 hexadecimal digits separated by hyphens (8-4-4-4-12 pattern). GUID is Microsoft\'s term for the same standard.'
      },
      {
        question: 'How do custom key formats and prefixes (like sk_live_ or pk_test_) work?',
        answer: 'You can define custom prefixes in the options panel. The generator automatically prepends your prefix to all batch items, creating production-ready keys for Stripe, AWS, or custom auth services.'
      },
      {
        question: 'How can I bulk generate and export UUIDs or API keys to JSON and TXT?',
        answer: 'Select any batch quantity up to 100 items and click Copy All, .TXT, or .JSON to export your secrets directly into your development workflow, .env files, or database seeds.'
      }
    ]
  },
  {
    id: 'color-converter',
    slug: 'color-converter',
    category: 'dev',
    subCategory: 'Regex & Strings',
    title: 'Color Converter & WCAG Contrast Checker',
    shortDescription: 'Convert HEX, RGB, HSL, HSV, and OKLCH colors instantly while checking WCAG 2.1 AA & AAA accessibility contrast ratios.',
    fullDescription: 'Convert HEX, RGB, HSL, and HSB colors instantly while checking WCAG 2.1 AA & AAA accessibility contrast ratios. 100% free and client-side.',
    keywords: [
      'color converter',
      'wcag contrast checker',
      'hex to rgb converter',
      'color accessibility checker',
      'hsl to hex',
      'rgb to hex converter',
      'hex to hsl',
      'hsv to hex converter',
      'hsb color converter',
      'oklch color converter',
      'color contrast ratio calculator',
      'wcag 2.1 accessibility checker',
      'wcag aa aaa compliance tool',
      'relative luminance calculator',
      'online color converter'
    ],
    icon: 'Zap',
    featured: true,
    faqs: [
      {
        question: 'What contrast ratios are required for WCAG 2.1 Level AA and AAA compliance?',
        answer: 'Under WCAG 2.1 guidelines, Level AA requires a minimum contrast ratio of 4.5:1 for normal body text and 3.0:1 for large text (18pt / 24px regular, or 14pt / 18.5px bold) and user interface components. Level AAA requires enhanced contrast of 7.0:1 for normal text and 4.5:1 for large text.'
      },
      {
        question: 'How is relative luminance calculated in the WCAG specification?',
        answer: 'Relative luminance (L) measures the perceived brightness of any point in a color space, normalized between 0 for darkest black and 1 for lightest white. The sRGB color channels (R, G, B) are converted to linear values and weighted according to human spectral sensitivity: L = 0.2126 * R_lin + 0.7152 * G_lin + 0.0722 * B_lin. The contrast ratio is computed as (L1 + 0.05) / (L2 + 0.05).'
      },
      {
        question: 'Which color spaces can I convert between using Bugsnip?',
        answer: 'You can convert bi-directionally between HEX (3-digit and 6-digit hex codes), RGB (red, green, blue 0-255 channels), HSL (hue, saturation, lightness), HSV/HSB (hue, saturation, value/brightness), and modern CSS OKLCH (perceptually uniform lightness, chroma, hue).'
      },
      {
        question: 'What is OKLCH and why is it superior for accessible design systems?',
        answer: 'OKLCH is a modern perceptually uniform color space supported natively in all major browsers. Unlike HEX, RGB, or HSL, changing hue in OKLCH keeps consistent visual brightness (lightness), eliminating sudden perceptual darkening or brightening and making palette generation much more predictable for accessibility.'
      },
      {
        question: 'What counts as "Large Text" under WCAG accessibility rules?',
        answer: 'WCAG defines large text as at least 18 points (typically 24 CSS pixels) for normal weight font, or at least 14 points (typically 18.66 CSS pixels) for bold font with a font-weight of 700 or higher.'
      },
      {
        question: 'Is my color and palette data sent to any remote server?',
        answer: 'No. Bugsnip is 100% client-side. All color math, format transformations, relative luminance calculations, and WCAG contrast evaluations execute entirely within your browser engine. Zero data is uploaded or logged.'
      }
    ]
  },

  // ==========================================
  // STUDENT TOOLS
  // ==========================================
  // ==========================================
  // STUDENT TOOLS (Category 2: Student & Academic Utilities)
  // ==========================================

  // --- Document / PDF Tools ---
  {
    id: 'pdf-merger',
    slug: 'merge-split-pdf',
    category: 'student',
    subCategory: 'Document / PDF Tools',
    title: 'Merge PDF & Split PDF',
    shortDescription: 'Combine multiple PDF assignments into one document or split pages effortlessly.',
    fullDescription: 'Merge assignment files, lab reports, and lecture slides into a single PDF or extract specific pages. 100% private, client-side WebAssembly processing with zero server uploads.',
    keywords: [
      'merge pdf',
      'merge pdfs online',
      'pdf merger',
      'combine pdf files',
      'split pdf',
      'split pdf online',
      'pdf splitter',
      'extract pages from pdf',
      'merge and split pdf',
      'combine assignment pdfs',
      'pdf joiner browser',
      'pdf page splitter',
      'free pdf merger no upload'
    ],
    icon: 'FileType2',
    featured: true,
    faqs: [
      {
        question: 'How do I combine multiple PDF files into a single document?',
        answer: 'Upload or drag and drop two or more PDF files into the Merge PDFs tab, use the up and down arrow controls to arrange the documents in your preferred order, and click "Merge & Download PDF". The combined document is assembled instantly in your browser memory for immediate download.'
      },
      {
        question: 'How do I split a PDF or extract specific pages?',
        answer: 'Switch to the Split PDF tab and select your PDF file. Choose between "Extract All Pages" (which exports each page as an individual PDF inside a ZIP archive) or "Extract Custom Page Range" (where you can enter specific page numbers or ranges like 1, 3-5). Click "Download ZIP" to save the extracted pages.'
      },
      {
        question: 'Are my uploaded PDF documents sent to any server?',
        answer: 'No. All PDF parsing, merging, splitting, and ZIP packaging operate 100% client-side in your web browser using WebAssembly and local JavaScript. Your files and data never leave your computer and are never uploaded to any remote server or cloud database.'
      },
      {
        question: 'Can I reorder PDF files before merging them?',
        answer: 'Yes. Once you add multiple PDF files to the merge queue, use the up (↑) and down (↓) buttons next to each file to arrange them in the exact order you want them combined.'
      },
      {
        question: 'Does Bugsnip support password-protected or encrypted PDF files?',
        answer: 'The tool can load unencrypted or standard PDFs. Encrypted or password-protected PDF files that require an access key must be unlocked prior to merging or page extraction.'
      },
      {
        question: 'Is there a file size or document limit for merging and splitting PDFs?',
        answer: 'Bugsnip does not impose arbitrary file size limits or paywalls. Processing capacity depends on your device\'s available memory and browser resources, allowing you to combine and extract multi-page documents smoothly without sign-ups.'
      },
      {
        question: 'How do I extract odd, even, or first/last pages quickly?',
        answer: 'In the Split PDF tab under Custom Page Range mode, use the one-click preset buttons for "Pages 1-3", "Pages 1-5", "Odd Pages", "Even Pages", "First Page", or "Last Page" to instantly populate the extraction sequence.'
      }
    ]
  },
  {
    id: 'pdf-compressor',
    slug: 'compress-pdf',
    category: 'student',
    subCategory: 'Document / PDF Tools',
    title: 'Compress PDF Size',
    shortDescription: 'Reduce PDF file sizes directly in your browser to meet Canvas, Moodle, and LMS upload limits.',
    fullDescription: 'Compress PDF assignment files, research papers, and lecture slides with in-browser page resampling. 100% private, client-side processing with zero server uploads.',
    keywords: [
      'compress pdf',
      'compress pdf size',
      'reduce pdf size',
      'pdf compressor',
      'compress pdf online',
      'shrink pdf for canvas',
      'moodle assignment pdf upload limit',
      'pdf shrinker browser',
      'reduce pdf file size free',
      'compress pdf offline'
    ],
    icon: 'Minimize2',
    featured: true,
    faqs: [
      {
        question: 'How do I compress a PDF file size online?',
        answer: 'Upload or drag and drop your PDF into the tool, choose your preferred compression preset (Low, Medium, or High), and click "Compress & Download PDF". The compressed document is processed in your browser and downloaded immediately.'
      },
      {
        question: 'What compression presets are available?',
        answer: 'Bugsnip offers three compression presets: Low Compression (best for keeping high visual fidelity), Medium Compression (recommended balance between file size reduction and image clarity), and High Compression (maximum size reduction for strict LMS upload bounds).'
      },
      {
        question: 'Are my PDF documents uploaded to any remote server?',
        answer: 'No. All PDF page rendering, canvas image resampling, and file reconstruction run 100% locally in your web browser. Your files and data never leave your device.'
      },
      {
        question: 'Will compressing my PDF degrade document text readability?',
        answer: 'No. High-contrast text remains sharp and legible. The compressor optimizes embedded raster graphics and resamples page visual dimensions without removing underlying page content.'
      },
      {
        question: 'What determines how much a PDF file can be compressed?',
        answer: 'The amount of size reduction depends primarily on the number and resolution of embedded images, graphics, and uncompressed streams inside the PDF. Documents with large uncompressed images typically see 30% to 70% reduction.'
      },
      {
        question: 'What happens if my PDF is already fully optimized?',
        answer: 'If the input document is already heavily optimized and further compression would increase the file size or offer negligible savings, Bugsnip automatically detects this and preserves your original file without bloating it.'
      },
      {
        question: 'Is this PDF compressor free with file size limits?',
        answer: 'Bugsnip\'s PDF Compressor is 100% free with no account registration or artificial document limits. Processing capability depends on your device\'s local memory and browser performance.'
      }
    ]
  },
  {
    id: 'pdf-word-converter',
    slug: 'pdf-word-converter',
    category: 'student',
    subCategory: 'Document / PDF Tools',
    title: 'PDF to Word & DOCX Converter',
    shortDescription: 'Convert PDF files to editable Microsoft Word (.docx) documents or turn Word drafts into PDF files offline.',
    fullDescription: 'Convert PDF files to editable Microsoft Word (.docx) documents and turn Word drafts into PDFs online for free. 100% private, client-side document conversion with zero server uploads.',
    keywords: [
      'pdf to word',
      'pdf to docx',
      'pdf to word converter',
      'pdf to docx converter',
      'convert PDF to Word',
      'convert PDF to DOCX',
      'word to pdf',
      'docx to pdf',
      'convert pdf to editable word',
      'free pdf to word converter',
      'client side pdf to word',
      'online pdf converter',
      'pdf text extractor'
    ],
    icon: 'ArrowLeftRight',
    featured: true,
    faqs: [
      {
        question: 'How do I convert a PDF to an editable Word (.docx) document?',
        answer: 'Upload or drag and drop your PDF file into the PDF to Word tab. Bugsnip extracts text streams, headings, and paragraph blocks locally in your browser and opens them in an editable workspace. Review or modify your content, then click "Download as .docx" to save the Microsoft Word file.'
      },
      {
        question: 'Can I convert Word (.docx) documents back to PDF?',
        answer: 'Yes! Switch to the Word (.docx) to PDF tab, select your .docx document, review the formatted HTML layout preview rendered by Mammoth, and click "Download as PDF" to generate a printable PDF document directly in your browser.'
      },
      {
        question: 'Is this PDF to Word converter completely free with no usage limits?',
        answer: 'Yes, Bugsnip\'s PDF to Word and DOCX converter is 100% free with no registration, subscriptions, watermarks, or artificial document conversion limits. Processing capacity depends on your local device memory and browser performance.'
      },
      {
        question: 'Are my uploaded PDF and Word documents sent to an external server?',
        answer: 'No. All PDF text parsing, docx generation, and PDF export execute 100% locally inside your web browser using WebAssembly and client-side JavaScript APIs (PDF.js, docx.js, Mammoth, jsPDF). Your documents and sensitive data never leave your device.'
      },
      {
        question: 'Can I edit the extracted text before downloading the Word document?',
        answer: 'Yes! Once text extraction completes, all detected paragraphs and page sections populate an interactive text editor. You can edit, copy, format, or clean up text directly in the browser before exporting as a .docx file.'
      },
      {
        question: 'Does the converter preserve the exact visual formatting of complex PDFs?',
        answer: 'The converter extracts raw text streams, structural line breaks, heading hierarchies, font weights, and hyperlinks into standard editable Word paragraphs. Complex multi-column newspaper layouts or floating graphic layers are linearized into sequential text blocks for optimal word processor editing.'
      },
      {
        question: 'Can scanned PDFs or image-based documents be converted to editable text?',
        answer: 'This tool extracts native digital text embedded within standard PDF files. Scanned documents or image-only PDFs that do not contain selectable text require Optical Character Recognition (OCR), which is not performed by this client-side extractor.'
      },
      {
        question: 'What Word format does the tool output?',
        answer: 'The tool generates standard modern Microsoft Word (.docx) XML documents compatible with Microsoft Word, Office 365, Google Docs, LibreOffice, Apple Pages, and WPS Office.'
      }
    ]
  },

  // --- Text & Content Utilities ---
  {
    id: 'word-counter',
    slug: 'word-counter',
    category: 'student',
    subCategory: 'Text & Content Utilities',
    title: 'Word Counter & Character Count',
    shortDescription: 'Count words, characters, sentences, paragraphs, lines, and estimate reading time in real-time.',
    fullDescription: 'Count words, characters (with and without spaces), sentences, paragraphs, lines, and reading time online for free. 100% private, real-time client-side text analysis with zero server uploads.',
    keywords: [
      'word counter',
      'word count',
      'word count tool',
      'online word counter',
      'free word counter',
      'character counter',
      'count words online',
      'online word count checker',
      'text counter',
      'word counter tool',
      'count words in text',
      'free online word counter',
      'text statistics',
      'reading time calculator',
      'sentence counter',
      'paragraph counter'
    ],
    icon: 'CaseSensitive',
    featured: true,
    faqs: [
      {
        question: 'How does the Bugsnip Word Counter count words?',
        answer: 'The Word Counter splits your text across whitespace sequences (spaces, tabs, and line breaks). Consecutive spaces or empty lines are filtered automatically to ensure exact, reliable word counts without overcounting.'
      },
      {
        question: 'Does this tool count characters with and without spaces?',
        answer: 'Yes! Bugsnip provides dual character metrics: Total Characters (including all spaces, tabs, and line breaks) and Characters (No Spaces) which counts only visible text characters.'
      },
      {
        question: 'How are reading time and speaking time calculated?',
        answer: 'Estimated reading time is calculated using an industry-standard benchmark of 200 words per minute (WPM) for silent reading, while speaking time is estimated at 130 words per minute for speeches and presentations.'
      },
      {
        question: 'How does the counter handle emojis and Unicode characters?',
        answer: 'Standard JavaScript length properties miscount multi-byte Unicode characters and emojis as two or more units. Bugsnip uses ES6 Unicode code point iterators to accurately count emojis (such as 👨‍👩‍👧‍👦 or 🚀) as single characters.'
      },
      {
        question: 'How does the Target Word Count Goal feature work?',
        answer: 'Type your assignment limit or goal (e.g. 500, 1000, or 2500 words) into the Target Word Count Goal box. The tool displays a real-time progress bar, percentage completion, and the remaining word count needed to reach your target.'
      },
      {
        question: 'What is Word Frequency and Keyword Density analysis?',
        answer: 'The Word Frequency card identifies your top 5 most repeated words while filtering out common English stopwords (such as "the", "is", "and"). It shows exact occurrence counts and percentage density to help you avoid repetitive phrasing.'
      },
      {
        question: 'Can I export my text statistics and analysis report?',
        answer: 'Yes! Click the "Export .txt" button in the toolbar to download a formatted text summary report containing all word, character, sentence, line, paragraph, reading time, and keyword frequency metrics along with your raw text.'
      },
      {
        question: 'Is my text uploaded to a server or stored anywhere?',
        answer: 'No. 100% of the counting, line parsing, frequency analysis, and statistics calculations execute locally in your web browser memory. Your drafts, essays, and notes are never transmitted over the network.'
      }
    ]
  },
  {
    id: 'text-case-converter',
    slug: 'text-case-converter',
    category: 'student',
    subCategory: 'Text & Content Utilities',
    title: 'Text Case Converter',
    shortDescription: 'Convert text between UPPERCASE, lowercase, Title Case, Sentence case, camelCase, snake_case & more in real-time.',
    fullDescription: 'Instantly convert your text, code variables, or essays between 12 distinct case formats: UPPERCASE, lowercase, Sentence case, Title Case, Capitalized Case, camelCase, PascalCase, snake_case, SCREAMING_SNAKE_CASE, kebab-case, Alternating Case, and Inverse Case. 100% private in-browser text transformation.',
    keywords: [
      'text case converter',
      'case converter',
      'text converter',
      'uppercase lowercase converter',
      'convert text to uppercase',
      'convert text to lowercase',
      'title case converter',
      'sentence case converter',
      'camelcase converter',
      'pascalcase converter',
      'snake case converter',
      'kebab case converter',
      'screaming snake case',
      'alternating case generator',
      'change text case',
      'online case converter',
      'free text case converter'
    ],
    icon: 'Type',
    featured: true,
    faqs: [
      {
        question: 'What is the difference between Title Case and Capitalized Case?',
        answer: 'Title Case capitalizes major words while keeping minor English words (such as "a", "an", "the", "of", "in", "and") in lowercase unless they start or end a line. Capitalized Case (Start Case) capitalizes the first letter of every single word unconditionally.'
      },
      {
        question: 'Which text case formats are supported by this converter?',
        answer: 'Bugsnip supports 12 distinct case formats: UPPERCASE, lowercase, Sentence case, Title Case, Capitalized Case, camelCase, PascalCase, snake_case, SCREAMING_SNAKE_CASE, kebab-case, Alternating cAsE, and Inverse Case.'
      },
      {
        question: 'Can I convert code identifiers (like camelCase or snake_case) into plain text or other formats?',
        answer: 'Yes! Our intelligent tokenizer recognizes word boundaries from camelCase, PascalCase, snake_case, kebab-case, acronyms (such as HTMLParser), and underscores, enabling seamless conversions between coding and prose formats.'
      },
      {
        question: 'How does Sentence case handle punctuation and multiple lines?',
        answer: 'Sentence case capitalizes the initial letter of every sentence following period (.), exclamation point (!), or question mark (?) boundaries, as well as the first word of every new paragraph and line.'
      },
      {
        question: 'How does the tool handle emojis, numbers, and international characters?',
        answer: 'The conversion engine uses Unicode-aware regex matching (\\p{L} and \\p{N}). International alphabets with accents (like é, ü, ñ), numerical digits, math symbols, and multi-byte emojis pass through safely without corruption.'
      },
      {
        question: 'What does the "Swap" button do?',
        answer: 'The Swap button moves your converted output back into the input editor instantly. This allows you to perform chained transformations or secondary case modifications without retyping or manually cutting and pasting.'
      },
      {
        question: 'Can I copy the results or export them to a file?',
        answer: 'Yes! Click "Copy Result" to copy converted text directly to your clipboard, or click "Export .txt" to download your transformed text as a plain text file.'
      },
      {
        question: 'Is my text uploaded to a server or stored anywhere?',
        answer: 'No. 100% of text tokenization and case transformation processes run entirely in your web browser memory using client-side JavaScript. Your notes, sensitive code, and documents never leave your device.'
      }
    ]
  },
  {
    id: 'clean-text',
    slug: 'clean-text',
    category: 'student',
    subCategory: 'Text & Content Utilities',
    title: 'Clean Text & Extra Space Remover',
    shortDescription: 'Remove extra spaces, tabs, empty lines, HTML tags & broken formatting in real-time.',
    fullDescription: 'Sanitize copied notes, messy PDFs, and web text by collapsing extra spaces, stripping tabs, removing duplicate lines, decoding HTML entities, and normalizing smart quotes. 100% private in-browser text cleaner.',
    keywords: [
      'remove extra spaces',
      'remove extra spaces from text',
      'text cleaner',
      'clean text online',
      'remove whitespace from text',
      'extra space remover',
      'whitespace remover',
      'remove unnecessary spaces',
      'clean up text',
      'text cleaning tool',
      'online text cleaner',
      'clean copied text',
      'remove multiple spaces',
      'normalize whitespace',
      'trim whitespace',
      'strip html tags',
      'remove duplicate lines'
    ],
    icon: 'Code2',
    featured: true,
    faqs: [
      {
        question: 'What does the Clean Text & Extra Space Remover do?',
        answer: 'The tool normalizes and cleans messy text by collapsing consecutive spaces into single spaces, stripping tabs, deleting empty lines, removing duplicate lines, converting smart quotes to ASCII, and stripping HTML tags.'
      },
      {
        question: 'How does the tool remove extra spaces without breaking words or sentences?',
        answer: 'The cleaner uses a horizontal whitespace regex to collapse two or more consecutive spaces or tabs into a single space while preserving line structure and punctuation boundaries.'
      },
      {
        question: 'What is the difference between collapsing blank lines and removing all empty lines?',
        answer: 'Collapsing blank lines preserves readable paragraph separation (e.g. limiting 3+ blank lines to a single blank line), whereas removing empty lines deletes all blank lines completely to produce a dense block of text.'
      },
      {
        question: 'How does the HTML stripping rule sanitize text?',
        answer: 'It converts block elements (<p>, <br>, <div>, <li>) into natural line breaks first, strips all remaining HTML tags, and decodes HTML entities (such as &nbsp;, &amp;, &lt;, &gt;, &quot;) into clean text.'
      },
      {
        question: 'What does "Normalize smart quotes and dashes" do?',
        answer: 'It converts curly quotes (“ ”), smart apostrophes (‘ ’), em/en dashes (— –), ellipsis (…), and non-breaking spaces into standard ASCII characters (" \' - ... and space) for universal compatibility with coding editors and databases.'
      },
      {
        question: 'Does text cleaning preserve emojis, accents, and non-English alphabets?',
        answer: 'Yes! All regular expressions in our engine are configured with Unicode-aware flags (\\p{L} and \\p{N}), ensuring accented characters (é, ü, ñ), Asian scripts, Cyrillic, and multi-byte emojis remain untouched.'
      },
      {
        question: 'What is the Visual Diff feature?',
        answer: 'The Visual Diff tab shows a line-by-line comparison between your original raw text and the cleaned result, highlighting added lines in green and removed lines or extra whitespace in red.'
      },
      {
        question: 'Is my text uploaded or stored on any server?',
        answer: 'No. 100% of the text sanitization, diff computation, and whitespace removal execute directly in your web browser memory via client-side JavaScript. Your confidential notes and text never touch a server.'
      }
    ]
  },
  {
    id: 'lorem-ipsum-generator',
    slug: 'lorem-ipsum-generator',
    category: 'student',
    subCategory: 'Text & Content Utilities',
    title: 'Lorem Ipsum & Dummy Data Generator',
    shortDescription: 'Generate placeholder text paragraphs, fake names, emails, and dummy JSON/CSV tables offline.',
    fullDescription: 'Generate classic Lorem Ipsum placeholder paragraphs or structured dummy student mock datasets (names, emails, addresses, dates, UUIDs) in JSON, CSV, or plain text for school projects, coding assignments, and design presentations.',
    keywords: [
      'lorem ipsum generator',
      'dummy data generator',
      'placeholder text generator',
      'mock json generator',
      'student dummy data',
      'fake data generator',
      'synthetic data generator'
    ],
    icon: 'BookOpen',
    featured: true,
    faqs: [
      {
        question: 'What is Lorem Ipsum and why do students use it?',
        answer: 'Lorem Ipsum is standard placeholder text used to mock up web pages, slide decks, and design layouts before final written copy is available.'
      },
      {
        question: 'Is the generated dummy student data safe and private?',
        answer: 'Yes, 100%. All generation runs completely client-side in your web browser memory. No text strings, names, or addresses are ever transmitted to or stored on external servers.'
      },
      {
        question: 'How can I use this for coding and school projects?',
        answer: 'You can generate placeholder paragraph text for UI designs, or export structured JSON arrays and CSV tables for mock databases, API testing, and presentation prototypes.'
      },
      {
        question: 'Are generated emails and phone numbers real?',
        answer: 'No. All generated names, emails, and phone numbers are purely synthetic and fake. Email domains use safe test domains (@examplemail.com) and phone numbers use reserved non-real 555 prefixes.'
      }
    ]
  },
  {
    id: 'citation-builder',
    slug: 'citation-builder',
    category: 'student',
    subCategory: 'Text & Content Utilities',
    title: 'Citation Builder',
    shortDescription: 'Generate APA 7th, MLA 9th & Chicago 17th citations for books, journals, websites, and more.',
    fullDescription: 'Generate accurately formatted bibliography citations and in-text references for books, journal articles, websites, newspaper articles, and YouTube videos in APA 7th, MLA 9th, and Chicago 17th (Notes-Bibliography) style. Real-time client-side citation formatting with zero server uploads.',
    keywords: [
      'citation builder',
      'citation generator',
      'citation maker',
      'citation generator online',
      'online citation builder',
      'free citation generator',
      'apa citation generator',
      'mla citation generator',
      'chicago citation generator',
      'bibliography generator',
      'reference generator',
      'in text citation generator',
      'works cited generator',
      'reference list generator',
      'citation formatter',
      'academic citation generator',
      'citation tool',
      'source citation generator'
    ],
    icon: 'BookOpen',
    featured: true,
    faqs: [
      {
        question: 'Which citation styles are supported?',
        answer: 'The Citation Builder supports APA 7th Edition, MLA 9th Edition, and Chicago 17th Edition (Notes-Bibliography style) for books, journal articles, websites, newspaper articles, and YouTube videos.'
      },
      {
        question: 'Is my source information uploaded to a server?',
        answer: 'No. 100% of the citation formatting engine runs locally inside your web browser. No source metadata, author names, or bibliographic information is ever transmitted to or stored on an external server.'
      },
      {
        question: 'How are missing dates or missing authors handled?',
        answer: "Following official style rules: missing dates automatically format as 'n.d.' (no date), and missing authors shift the source title to the primary author position in the reference."
      },
      {
        question: 'How does the bibliography alphabetization work?',
        answer: "When you build your bibliography list using 'Add to Bibliography List', entries are automatically alphabetized by author last name or source title, ignoring leading articles like 'A', 'An', or 'The', matching official style guide requirements."
      }
    ]
  },

  // ==========================================
  // MEDIA TOOLS (Category 3: Media & Web Utilities)
  // ==========================================

  // --- Image Utilities ---
  {
    id: 'image-compressor',
    slug: 'image-compressor',
    category: 'media',
    subCategory: 'Image Utilities',
    title: 'Image Compressor (PNG / JPG / WebP)',
    shortDescription: 'Shrink PNG, JPG & WebP image sizes up to 80% with batch compression and zero quality loss.',
    fullDescription: 'Compress PNG, JPG, and WebP images online for free. Shrink image file size up to 80% with instant in-browser batch compression and zero server uploads.',
    keywords: [
      'image compressor',
      'compress image online',
      'shrink png',
      'jpg compression',
      'webp optimizer',
      'reduce image size',
      'batch image compressor',
      'compress png to webp',
      'client side image optimizer',
      'free image compressor'
    ],
    icon: 'Image',
    status: 'client',
    featured: true,
    faqs: [
      {
        question: 'How much file size reduction can I expect from the image compressor?',
        answer: 'JPEG and WebP image compression typically reduce file sizes by 40% to 80% while retaining high visual fidelity. For PNG images, converting to modern WebP delivers significant size savings while preserving full alpha transparency.'
      },
      {
        question: 'Are my photos or graphic files uploaded to any remote server?',
        answer: 'No. All image decoding, canvas processing, format conversion, and ZIP archive packaging execute 100% locally in your web browser. Your images never leave your device.'
      },
      {
        question: 'How does multi-file batch image compression work?',
        answer: 'You can drag and drop up to 20 images at once (up to 100 MB combined). The tool processes files sequentially in browser memory, displays individual progress, and lets you download individual files or a single bundled ZIP archive.'
      },
      {
        question: 'How does PNG compression work compared to JPG and WebP?',
        answer: 'PNG is a lossless format where standard compression quality sliders do not discard pixel data. To achieve substantial compression for PNG graphics, you can convert them to modern WebP format or adjust resolution.'
      },
      {
        question: 'Can I convert image formats (e.g. PNG to WebP or JPG) while compressing?',
        answer: 'Yes! Select your desired target format (Keep Original, PNG, JPG, or WebP) in the Output Format sidebar. When converting transparent PNGs to JPG, transparent pixels are automatically filled with a clean white background.'
      },
      {
        question: 'What are the file size and batch upload limits?',
        answer: 'You can upload up to 20 image files per batch with a combined maximum total size of 100 MB. This limit ensures smooth, responsive browser performance without exhausting device memory.'
      }
    ]
  },
  {
    id: 'image-format-converter',
    slug: 'image-format-converter',
    category: 'media',
    subCategory: 'Image Utilities',
    title: 'Image Format Converter (PNG, JPG, WebP, AVIF)',
    shortDescription: 'Convert PNG to WEBP, JPG to PNG, WebP to JPG, and AVIF offline with batch downloads.',
    fullDescription: 'Convert PNG, JPG, WebP, and AVIF images online for free. Batch convert image formats with live quality controls, transparency support, and zero server uploads.',
    keywords: [
      'image format converter',
      'image formatter',
      'png to webp',
      'jpg to png',
      'webp to jpg',
      'avif converter',
      'convert image online',
      'batch image converter',
      'client side image converter',
      'free image format converter'
    ],
    icon: 'ArrowLeftRight',
    featured: true,
    faqs: [
      {
        question: 'Are my images uploaded to any remote server for format conversion?',
        answer: 'No. All image decoding, canvas format re-encoding, and ZIP file generation execute 100% locally in your web browser. Your files never leave your device.'
      },
      {
        question: 'What happens to transparent PNG or WebP images when converting to JPG?',
        answer: 'Because the JPEG format does not support alpha transparency, transparent background pixels are automatically flattened onto a clean, solid white background (#FFFFFF).'
      },
      {
        question: 'Can I convert multiple images at once and download a ZIP file?',
        answer: 'Yes! You can upload multiple images simultaneously, choose your desired target export format (JPG, PNG, WebP, or AVIF), and click "Download All (ZIP)" to download all converted files in a single archive.'
      },
      {
        question: 'Which image formats are supported for conversion?',
        answer: 'You can input and convert between JPG/JPEG, PNG (including transparency), WebP, and AVIF image formats directly in browser memory.'
      },
      {
        question: 'Does converting from PNG to WebP reduce file size?',
        answer: 'Yes! WebP offers advanced modern predictive compression that typically reduces PNG file sizes by 30% to 80% while fully preserving alpha transparency and crisp detail.'
      }
    ]
  },
  {
    id: 'crop-resize-image',
    slug: 'crop-resize-image',
    category: 'media',
    subCategory: 'Image Utilities',
    title: 'Crop & Resize Image (PNG, JPG, WebP, SVG)',
    shortDescription: 'Crop photo regions, resize pixel dimensions, and lock aspect ratios offline.',
    fullDescription: 'Crop and resize images online for free. Adjust pixel dimensions, lock aspect ratios, and crop photos directly in your browser with zero server uploads.',
    keywords: [
      'crop image',
      'resize image',
      'image cropper',
      'image resizer',
      'crop image online',
      'resize image online',
      'crop and resize images',
      'aspect ratio cropper',
      'passport photo cropper',
      'free image resizer'
    ],
    icon: 'Scissors',
    featured: true,
    faqs: [
      {
        question: 'Can I lock the aspect ratio while resizing an image?',
        answer: 'Yes! Toggle the "Ratio Lock" switch in the Resize Settings panel to automatically preserve proportional width and height when modifying pixel dimensions.'
      },
      {
        question: 'How do aspect ratio presets (like Passport Photo or 16:9) work?',
        answer: 'Click any aspect ratio preset button (1:1 Square, 16:9 Widescreen, 4:3, 3:2, 9:16 Story, or Passport Photo 3.5x4.5cm) to instantly lock the cropping box to standard proportions.'
      },
      {
        question: 'Are my photos or graphic files uploaded to an external server?',
        answer: 'No. 100% of image cropping, scaling, rotation, and canvas encoding happen locally inside your web browser. Your private images never leave your computer.'
      },
      {
        question: 'Which image formats can I upload and export?',
        answer: 'You can upload PNG, JPEG, WebP, and SVG files. Exports can be saved in PNG (with transparency preservation), JPEG (custom quality), or modern WebP format.'
      },
      {
        question: 'Can I rotate or flip images before cropping and resizing?',
        answer: 'Yes! Use the Transform buttons to rotate images 90° clockwise/counter-clockwise or flip them horizontally and vertically before downloading.'
      }
    ]
  },
  {
    id: 'combine-images',
    slug: 'combine-images',
    category: 'media',
    subCategory: 'Image Utilities',
    title: 'Combine Images Online',
    shortDescription: 'Merge & stack PNG, JPG, and WebP images horizontally or vertically with custom gap spacing and background colors.',
    fullDescription: 'Merge multiple JPG, PNG, and WebP images side-by-side or stacked vertically. Features gap spacing controls, background color picker, alignment options, image reordering, and 100% private in-browser canvas rendering.',
    keywords: [
      'combine images',
      'combine images online',
      'merge images',
      'merge images online',
      'image combiner',
      'free image combiner',
      'join images',
      'stack photos side by side',
      'horizontal image merger',
      'vertical image merger',
      'combine png',
      'combine jpg',
      'combine photos into one'
    ],
    icon: 'Layers',
    featured: true,
    faqs: [
      {
        question: 'How do I combine images horizontally or vertically online?',
        answer: 'Upload two or more PNG, JPG, or WebP images, select "Horizontal" for side-by-side positioning or "Vertical" for top-to-bottom stacking, adjust gap spacing and background color, and click "Download Combined Image".'
      },
      {
        question: 'How does image alignment work for photos of different sizes?',
        answer: 'When combining images of unequal heights or widths, smaller images are aligned (Top, Center, Bottom for horizontal; Left, Center, Right for vertical) and padded with your selected background color or transparency without stretching or distortion.'
      },
      {
        question: 'Are my images uploaded to any server or stored remotely?',
        answer: 'No. All image stitching, canvas positioning, and file encoding happen 100% client-side in your local browser memory using HTML5 Canvas. Your files are never uploaded to any server.'
      },
      {
        question: 'Which image formats are supported for combining and exporting?',
        answer: 'You can upload PNG, JPG/JPEG, and WebP images. Combined results can be exported and downloaded in lossless PNG format (preserving transparency) or JPEG format with customizable quality settings.'
      },
      {
        question: 'Is there a limit on file size or the number of images?',
        answer: 'You must upload at least 2 images to combine. Bugsnip imposes no fixed limit on file size or image count, though combined canvas dimensions exceeding 10,000px will show a performance warning due to web browser memory limits.'
      },
      {
        question: 'Can I reorder or remove images after uploading them?',
        answer: 'Yes. You can drag and drop thumbnail items to change their order, or click the up/down arrows and delete buttons next to each image to adjust your queue before downloading.'
      }
    ]
  },
  {
    id: 'collage-maker',
    slug: 'collage-maker',
    category: 'media',
    subCategory: 'Image Utilities',
    title: 'Photo Collage Maker',
    shortDescription: 'Create custom photo collages with grid templates, cell spacing, corner rounding, and center-cropping.',
    fullDescription: 'Create modern photo collages in your browser. Choose preset grid templates (2x2 grid, 3-row, 1 large + 2 small, etc.), customize border spacing, apply corner rounding, and download high-resolution PNG/JPG collages.',
    keywords: [
      'photo collage maker',
      'photo collage',
      'collage maker',
      'photo collage maker online',
      'collage maker online',
      'free photo collage maker',
      'online photo collage maker',
      'grid collage maker',
      'make a photo collage',
      'create photo collage online',
      'picture collage creator',
      'photo layout generator'
    ],
    icon: 'LayoutGrid',
    featured: true,
    faqs: [
      {
        question: 'What is the Photo Collage Maker and how does it work?',
        answer: 'The Photo Collage Maker is a free, browser-based utility that lets you combine 2 or more photos into a clean grid collage. You can choose from preset layout templates, customize cell spacing and corner rounding, adjust gap border colors, and download high-resolution PNG or JPG output without installing software or uploading files.'
      },
      {
        question: 'Which grid layout templates are supported?',
        answer: 'The tool features 6 preset grid layout templates: 2×2 Grid (4 slots), 3 Across (3 horizontal slots), 3 Down (3 vertical slots), 2×3 Grid (6 slots), 1 Large + 2 Small (featured left slot with 2 stacked right slots), and 1 Large + 3 Small (featured left slot with 3 stacked right slots).'
      },
      {
        question: 'How does center-cropping work in collage grid cells?',
        answer: 'Each template cell automatically center-crops assigned images using a cover rendering algorithm (object-fit: cover logic). This ensures every photo completely fills its grid slot without stretching, squishing, or distorting its natural aspect ratio.'
      },
      {
        question: 'Can I customize cell spacing, rounded corners, and background border colors?',
        answer: 'Yes! You can adjust the Cell Gap slider (0 to 50px) to set spacing between images, use the Corner Radius slider (0 to 50px) to smooth individual cell edges, and choose any background/gap color using the color picker, hex input, or preset swatches (including transparent gap fills).'
      },
      {
        question: 'Can I reorder or swap photos between collage slots?',
        answer: 'Yes. You can assign any uploaded photo to specific template slots using slot dropdown menus or click the "Swap" button on any slot to interchange images between two grid positions seamlessly.'
      },
      {
        question: 'Which image formats can I upload and export?',
        answer: 'You can upload PNG, JPG, JPEG, and WebP images. For export, you can download your final collage as a high-quality PNG (which preserves transparent gap fills) or compressed JPEG with adjustable quality settings (10% to 100%).'
      },
      {
        question: 'Is my photo collage private and processed locally?',
        answer: 'Yes. All image decoding, cell layout calculation, center-cropping, and canvas rendering take place 100% locally inside your web browser. Your photos are never sent to external servers or cloud storage.'
      }
    ]
  },
  {
    id: 'heic-to-jpg-png',
    slug: 'heic-to-jpg-png',
    category: 'media',
    subCategory: 'Image Utilities',
    title: 'HEIC to JPG / PNG Converter',
    shortDescription: 'Convert Apple iPhone HEIC/HEIF photos to JPG or PNG images offline in your browser.',
    fullDescription: 'Convert HEIC and HEIF photos taken on Apple iPhones to standard JPEG or PNG image formats directly in your browser. Features client-side WebAssembly HEIC decoding, JPEG quality controls, and instant download.',
    keywords: [
      'heic to jpg converter',
      'heic to png converter',
      'heic converter',
      'convert heic to jpg',
      'convert heic to png',
      'heic to jpg online',
      'heic to png online',
      'heic converter online',
      'free heic converter',
      'convert HEIC images',
      'iphone photo converter',
      'heif to jpg'
    ],
    icon: 'FileType2',
    featured: true,
    faqs: [
      {
        question: 'What is HEIC and why do I need to convert it to JPG or PNG?',
        answer: 'HEIC (High Efficiency Image Container) is the default image format used by Apple iPhones and iPads to save high-quality photos at smaller file sizes. Because many Windows PCs, Android devices, websites, and older photo editing software do not natively support HEIC, converting HEIC to standard JPG or PNG ensures universal compatibility across all devices and apps.'
      },
      {
        question: 'How do I convert HEIC photos to JPG or PNG in my browser?',
        answer: 'Drag and drop your .heic or .heif photo into the converter dropzone, choose your preferred export format (JPG or PNG), adjust the JPEG quality slider if desired, wait a brief moment for in-browser WebAssembly conversion, and click "Download Converted Image".'
      },
      {
        question: 'What is the difference between converting HEIC to JPG vs PNG?',
        answer: 'Converting HEIC to JPG creates a universally compatible, lightweight image file with customizable compression settings (10% to 100% quality), ideal for web sharing and storage savings. Converting to PNG creates an uncompressed, lossless graphic that preserves maximum image detail.'
      },
      {
        question: 'Are my private iPhone photos uploaded to external servers?',
        answer: 'No, 100% private. Binary HEIC decoding and canvas image encoding execute locally inside your web browser using client-side JavaScript and WebAssembly. Your photos, personal metadata, and documents are never uploaded to remote servers or cloud storage.'
      },
      {
        question: 'Why do some Apple Live Photos or burst HEIC files fail to convert?',
        answer: 'Certain multi-frame HEIC containers (such as Apple Live Photos, burst shots, or depth-map portrait captures) use complex container encodings that may not be supported by browser decoders. If an image fails binary validation, try exporting it as JPEG directly from your Apple Photos app.'
      },
      {
        question: 'Is this HEIC to JPG / PNG Converter free to use?',
        answer: 'Yes, 100% free with no sign-ups, subscriptions, watermarks, or file conversion limits. You can convert your HEIC photos directly on desktop or mobile browsers anytime.'
      }
    ]
  },

  // --- Audio & Media ---
  {
    id: 'audio-trimmer',
    slug: 'audio-trimmer',
    category: 'media',
    subCategory: 'Audio & Media',
    title: 'Audio Trimmer & Cutter',
    shortDescription: 'Cut, trim, and split MP3, WAV, and AAC audio tracks for quick editing.',
    fullDescription: 'Free online audio trimmer and cutter. Trim, cut, and split MP3, WAV, and AAC audio files with millisecond precision in your browser. Fast, free, and easy.',
    keywords: [
      'audio trimmer',
      'audio cutter',
      'trim audio online',
      'cut audio online',
      'trim mp3 online',
      'audio clip cutter',
      'mp3 trimmer',
      'wav cutter',
      'free audio trimmer',
      'audio splitter online'
    ],
    icon: 'Scissors',
    featured: true,
    faqs: [
      {
        question: 'How do I trim or cut an audio file on Bugsnip?',
        answer: 'Simply drag and drop or browse your audio file (MP3, WAV, AAC, M4A, OGG, or FLAC up to 50MB). Once loaded, drag the dual-handle timeline slider or type exact start and end timestamps in seconds. Click "Play Selected Clip" to preview your selection, choose your preferred output format (MP3, WAV, or AAC), and click "Trim Audio" to generate and download your trimmed track.'
      },
      {
        question: 'Is this online audio trimmer free to use?',
        answer: 'Yes, Bugsnip\'s Audio Trimmer & Cutter is 100% free with no registration, subscriptions, or hidden watermarks. You can trim and export as many audio clips as you need.'
      },
      {
        question: 'Which audio formats are supported for trimming and export?',
        answer: 'You can upload audio files in MP3, WAV, AAC, M4A, OGG, and FLAC formats up to 50MB. The trimmed clip can be exported in MP3, WAV, or AAC format with high fidelity.'
      },
      {
        question: 'Can I preview the selected audio segment before trimming?',
        answer: 'Yes! The tool includes an integrated preview player with a "Play Selected Clip" feature that automatically starts playback at your chosen start point and stops when it reaches your designated end point.'
      },
      {
        question: 'How does stream cutting preserve audio quality?',
        answer: 'When exporting to the same audio format as your source file, Bugsnip leverages FFmpeg stream copy mode to extract your selected range without re-encoding, ensuring lossless audio fidelity. When converting across formats, it applies high-bitrate codecs (such as libmp3lame or 192kbps AAC) for pristine sound quality.'
      },
      {
        question: 'Are there any file size or duration restrictions?',
        answer: 'You can upload audio tracks up to 50MB in size. Files are processed securely through temporary isolated processing buffers and removed immediately after trimming.'
      }
    ]
  },
  {
    id: 'video-to-gif',
    slug: 'video-to-gif',
    category: 'media',
    subCategory: 'Audio & Media',
    title: 'Video to GIF Converter',
    shortDescription: 'Convert MP4 and WebM video clips into animated GIF files.',
    fullDescription: 'Free online video to GIF converter. Convert MP4 and WebM videos into animated GIFs with custom FPS, resolution presets, and fast 2-step palette generation.',
    keywords: [
      'video to gif converter',
      'video to gif',
      'convert video to gif',
      'mp4 to gif converter',
      'mp4 to gif',
      'video gif maker',
      'create gif from video',
      'webm to gif',
      'video to animated gif',
      'clip to gif online',
      'free video to gif'
    ],
    icon: 'Film',
    featured: true,
    faqs: [
      {
        question: 'How do I convert a video into an animated GIF on Bugsnip?',
        answer: 'Drag and drop or browse your video file (MP4, WebM, MOV, or MKV up to 100MB). Once loaded, use the dual-handle timeline slider or type exact start and end timestamps to choose a clip up to 20 seconds. Select your preferred resolution (320px, 480px, or 720px) and frame rate (10, 12, 15, or 20 FPS), click "Convert to GIF", and download your generated GIF.'
      },
      {
        question: 'Is the Video to GIF Converter free to use?',
        answer: 'Yes, Bugsnip\'s Video to GIF Converter is 100% free with no registration, subscriptions, or watermarks. You can convert video clips into GIFs as often as you need.'
      },
      {
        question: 'Which video formats are supported?',
        answer: 'You can upload MP4, WebM, MOV, and MKV video files up to 100MB in size.'
      },
      {
        question: 'How does the 2-step palette generation engine work?',
        answer: 'Bugsnip utilizes a specialized two-step FFmpeg palette generation process (palettegen and paletteuse) that extracts an optimal custom color palette for each clip, producing crisp colors and smooth gradients without heavy dithering artifacts.'
      },
      {
        question: 'Can I preview the source video and select an exact clip range?',
        answer: 'Yes! The tool includes an integrated HTML5 video player along with a "Play Selected Clip" feature that auditions your exact start and end range before initiating conversion.'
      },
      {
        question: 'Are there clip length or file size limitations?',
        answer: 'Uploaded video files can be up to 100MB, and converted GIF clips are capped at a maximum duration of 20 seconds to prevent oversized output files and guarantee fast rendering.'
      },
      {
        question: 'How are video files processed?',
        answer: 'Video clips are processed securely using temporary in-memory processing buffers and are removed immediately after conversion. We do not store or retain your uploaded media.'
      }
    ]
  },

  // --- Design & Frontend Utilities ---
  {
    id: 'color-picker-gradient',
    slug: 'color-picker-gradient-generator',
    category: 'media',
    subCategory: 'Design & Frontend Utilities',
    title: 'Color Picker & CSS Gradient Generator',
    shortDescription: 'Pick HEX/RGB/HSL/OKLCH colors, generate harmonic palettes, and create multi-stop CSS linear and radial gradients.',
    fullDescription: 'Free online color picker and gradient generator. Pick colors, create modern CSS gradients, and copy color values directly in your browser with zero uploads.',
    keywords: [
      'color picker',
      'color picker online',
      'gradient generator',
      'css gradient generator',
      'color palette generator',
      'pick hex color',
      'create css gradient',
      'hex to rgb',
      'hsl color converter',
      'oklch color converter',
      'linear gradient',
      'radial gradient',
      'gradient color picker',
      'css background generator',
      'color shades generator',
      'shades and tints',
      'complementary color palette',
      'triadic color scheme',
      'eyedropper color picker',
      'web design colors'
    ],
    icon: 'Zap',
    featured: true,
    faqs: [
      {
        question: 'What is Bugsnip\'s Color Picker & Gradient Generator?',
        answer: 'Bugsnip\'s Color Picker & Gradient Generator is a free browser-based utility that lets you inspect colors, convert values across HEX, RGB, HSL, and OKLCH, generate harmonious palettes, and design multi-stop CSS linear and radial gradients with instant code export.'
      },
      {
        question: 'How do I sample colors from my screen using the EyeDropper?',
        answer: 'Click the "EyeDropper" button on supported desktop browsers (such as Chrome, Edge, and Opera) to activate the magnifying glass sampler and click any pixel on your screen to load its exact HEX color.'
      },
      {
        question: 'Which color formats are supported for real-time conversion?',
        answer: 'The tool supports HEX, RGB (rgb(r, g, b)), HSL (hsl(h, s%, l%)), and modern CSS OKLCH (oklch(L C H)). Each format card includes a one-click copy button.'
      },
      {
        question: 'How do I build and customize multi-stop CSS gradients?',
        answer: 'Switch to the "CSS Gradient Generator" tab, select Linear or Radial gradient mode, adjust the angle slider or click an angle preset, and customize color stops along the interactive preview bar. You can add stops, change colors, and adjust position percentages.'
      },
      {
        question: 'Can I copy generated CSS gradient code and color values?',
        answer: 'Yes! The generated CSS rule (e.g., background: linear-gradient(...);) updates in real-time as you tweak stops and angles. Click the "Copy CSS" button to copy the snippet directly to your clipboard.'
      },
      {
        question: 'How are harmonic color palettes (Complementary, Triadic) calculated?',
        answer: 'Harmonious palettes are computed algorithmically in HSL color space: Complementary uses a 180° hue offset, Analogous uses ±30° offsets, and Triadic uses 120° and 240° hue rotations.'
      },
      {
        question: 'Is this color picker and gradient tool free and private?',
        answer: 'Yes, it is 100% free with no registration or limits. All color calculations, conversions, and gradient rendering happen entirely client-side in your browser, meaning zero data is sent to external servers.'
      }
    ]
  },
  {
    id: 'svg-png-converter',
    slug: 'svg-png-converter',
    category: 'media',
    subCategory: 'Design & Frontend Utilities',
    title: 'SVG to PNG / PNG to SVG Converter',
    shortDescription: 'Convert SVG to PNG or PNG to SVG online for free. Rasterize vectors or trace bitmap images into scalable SVG paths with custom sizes.',
    fullDescription: 'Convert SVG to PNG or PNG to SVG online for free. Rasterize vector SVG files into crisp high-resolution PNG images with transparency or trace bitmap PNG graphics into scalable SVG bezier vector paths.',
    keywords: [
      'svg to png converter',
      'png to svg converter',
      'svg to png',
      'png to svg',
      'convert svg to png',
      'convert png to svg',
      'svg converter',
      'png converter',
      'svg to png online',
      'png to svg online',
      'vectorize png',
      'svg rasterizer',
      'raster to vector',
      'convert svg to image',
      'png to vector converter',
      'free svg converter',
      'high resolution svg to png'
    ],
    icon: 'FileType2',
    featured: true,
    faqs: [
      {
        question: 'What is Bugsnip\'s SVG to PNG & PNG to SVG Converter?',
        answer: 'Bugsnip\'s SVG to PNG / PNG to SVG Converter is a bidirectional image utility that converts vector SVG markup into high-resolution transparent PNG images and traces raster PNG graphics into scalable SVG vector paths.'
      },
      {
        question: 'How do I convert an SVG file to PNG?',
        answer: 'Select the "SVG to PNG" tab, upload your .svg file (up to 15MB), optionally set custom pixel width/height or choose a preset like 512px, 1024px, or 2048px, and click "Convert to PNG". Your crisp, high-DPI PNG image will be generated for instant preview and download.'
      },
      {
        question: 'How does PNG to SVG vector tracing work?',
        answer: 'Select the "PNG to SVG" tab, upload your PNG graphic (up to 20MB), adjust the luminance threshold slider (0–255) to control edge contrast, select an optional fill color, and click "Trace to SVG". The Potrace vector engine traces bitmap pixels into smooth bezier curves and scalable vector paths.'
      },
      {
        question: 'Does PNG to SVG conversion produce a true vector image?',
        answer: 'Yes! Unlike tools that simply wrap a raster PNG inside an <image> SVG container, Bugsnip uses the Potrace vector engine to trace bitmap contours into true <path> vector elements. Vector tracing works best on logos, icons, line art, and high-contrast silhouettes. Photographic or multi-color gradients will be rendered as stylized monochrome vector shapes based on luminance.'
      },
      {
        question: 'Can I export high-resolution PNGs from SVG files without pixelation?',
        answer: 'Yes! Vector SVG files are rendered using a high-density 300 DPI engine. You can specify exact pixel dimensions up to 4096px or choose high-resolution presets (up to 2048px) to produce sharp PNG graphics with preserved transparency.'
      },
      {
        question: 'Is this SVG and PNG converter free to use?',
        answer: 'Yes, it is 100% free with no registration, subscriptions, usage limits, or watermarks. You can convert vectors and raster graphics as often as needed.'
      },
      {
        question: 'How are my graphic files processed and are they private?',
        answer: 'Conversions run in isolated temporary memory buffers with zero persistent disk storage or database logging. All temporary buffers are cleared immediately after processing to guarantee your privacy.'
      }
    ]
  },

  // ==========================================
  // AI TOOLS (Category 4: AI & Smart Utilities)
  // ==========================================
  {
    id: 'email-signature-generator',
    slug: 'email-signature-generator',
    category: 'ai',
    subCategory: 'AI Suite',
    title: 'Email Signature Generator',
    shortDescription: 'Create professional, responsive HTML email signatures with customizable layouts, fonts, brand colors, social links, and privacy-first local processing.',
    fullDescription: 'Create clean, professional HTML email signatures for Gmail, Outlook, Apple Mail, and Yahoo Mail with customizable templates, social links, brand colors, and zero server uploads.',
    keywords: [
      'Email Signature Generator',
      'email signature generator free',
      'free email signature generator',
      'email signature maker',
      'email signature creator',
      'create email signature',
      'email signature generator online',
      'professional email signature generator',
      'email signature maker online',
      'HTML email signature generator',
      'email signature template generator',
      'free email signature maker',
      'Gmail signature generator',
      'Outlook signature generator',
      'business email signature generator',
      'personal email signature generator',
      'email signature with photo',
      'email signature with logo'
    ],
    icon: 'Mail',
    featured: true,
    faqs: [
      {
        question: 'What is an email signature generator?',
        answer: 'An email signature generator is a tool that formats your personal contact details, job title, company information, profile photo, company logo, and social media links into a professional HTML signature block that can be added to your email client.'
      },
      {
        question: 'Is the Email Signature Generator free to use?',
        answer: 'Yes, Bugsnip\'s Email Signature Generator is 100% free with no registration, subscriptions, limitations, or hidden fees.'
      },
      {
        question: 'Is my personal contact information stored or uploaded to remote servers?',
        answer: 'No. All input parsing, photo Data URI encoding, design rendering, and HTML code generation happen 100% client-side inside your browser memory. Your personal details and images are never uploaded or saved to any external server.'
      },
      {
        question: 'Which email clients are compatible with generated signatures?',
        answer: 'Signatures created with this tool are compatible with major email providers including Gmail, Microsoft Outlook (Web & Desktop), Apple Mail, Thunderbird, and Yahoo Mail.'
      },
      {
        question: 'Can I add a profile photo or company logo to my email signature?',
        answer: 'Yes. You can paste public image URLs or upload local image files directly. Uploaded images are converted into browser-compatible base64 Data URIs so they display cleanly in signature previews and HTML exports.'
      },
      {
        question: 'How do I add social media icons and links to my signature?',
        answer: 'Enter your profile links for LinkedIn, Twitter/X, Instagram, Facebook, or GitHub in Section 4 of the generator. Vector SVG icons will automatically render with your selected brand accent color.'
      },
      {
        question: 'How do I copy or download my generated email signature?',
        answer: 'Click "Copy Signature to Clipboard" to copy rich text formatting directly for pasting into Gmail or Outlook settings. You can also click "Copy Raw HTML" to get the raw source code or "Download .html File" to save the signature locally.'
      }
    ]
  },
  {
    id: 'chatbot-roi-calculator',
    slug: 'chatbot-roi-calculator',
    category: 'ai',
    subCategory: 'AI Suite',
    title: 'Chatbot ROI Calculator',
    shortDescription: 'Calculate expected financial return, support cost savings, and payback timelines from deploying AI chatbots.',
    fullDescription: 'Estimate your organization’s net monthly savings, support ticket cost reduction, automated deflection ROI %, and payback period when deploying AI chatbots with zero server uploads.',
    keywords: [
      'chatbot ROI calculator',
      'chatbot ROI calculator free',
      'chatbot ROI calculator online',
      'AI chatbot ROI calculator',
      'chatbot return on investment calculator',
      'chatbot cost savings calculator',
      'chatbot ROI calculator tool',
      'calculate chatbot ROI',
      'chatbot investment calculator',
      'chatbot business ROI calculator',
      'AI chatbot ROI calculator free',
      'chatbot ROI estimator',
      'customer support automation ROI',
      'chatbot payback period calculator'
    ],
    icon: 'Calculator',
    featured: true,
    faqs: [
      {
        question: 'What is chatbot ROI and how is it calculated?',
        answer: 'Chatbot ROI (Return on Investment) measures the net financial return generated by deploying an AI chatbot relative to its costs. In this calculator, Gross Monthly Savings = (Deflected Tickets × Handling Time in Mins / 60) × Hourly Labor Cost. Net Monthly Savings = Gross Savings − Monthly Chatbot Subscription. Estimated ROI % = (Net Monthly Savings / Monthly Chatbot Subscription) × 100.'
      },
      {
        question: 'Is the Chatbot ROI Calculator free to use?',
        answer: 'Yes, Bugsnip\'s Chatbot ROI Calculator is 100% free with no registration, subscriptions, limitations, or hidden costs.'
      },
      {
        question: 'What is customer support chatbot deflection rate?',
        answer: 'Deflection rate is the percentage of incoming customer support inquiries, live chat messages, or help desk tickets resolved autonomously by an AI chatbot without human agent intervention. Industry benchmarks typically range from 40% to 70%.'
      },
      {
        question: 'How is the payback period calculated?',
        answer: 'The payback period estimates how many months it takes for net monthly savings to recover your one-time initial chatbot setup and implementation cost (Payback Period = One-Time Setup Cost / Net Monthly Savings). If setup cost is zero and net savings are positive, payback is immediate.'
      },
      {
        question: 'What happens if net savings are negative?',
        answer: 'If monthly chatbot subscription costs exceed the labor savings generated by ticket deflection, net savings become negative. Our calculator detects negative ROI and calculates the minimum deflection rate required to break even.'
      },
      {
        question: 'Are my financial inputs or business metrics stored on remote servers?',
        answer: 'No. All calculations, unit conversions, preset loading, and chart rendering execute 100% client-side inside your browser memory. Your support volumes, hourly rates, and cost assumptions never leave your device.'
      },
      {
        question: 'Are the calculator results guaranteed financial outcomes?',
        answer: 'No. The calculator provides mathematical estimates based on user-provided operational assumptions and inputs. Actual business outcomes may vary based on ticket complexity, customer adoption, and actual platform costs.'
      }
    ]
  },
  {
    id: 'ai-chatbot-name-generator',
    slug: 'ai-chatbot-name-generator',
    category: 'ai',
    subCategory: 'AI Suite',
    title: 'AI Chatbot & SaaS Brand Name Generator',
    shortDescription: 'Brainstorm creative, brandable names for AI chatbots, virtual assistants, SaaS platforms, and tech startups.',
    fullDescription: 'Generate memorable, modern name suggestions for AI chatbots, SaaS platforms, software products, and tech startups with client-side linguistic algorithms and zero server uploads.',
    keywords: [
      'AI chatbot name generator',
      'SaaS name generator',
      'SaaS brand name generator',
      'AI startup name generator',
      'AI business name generator',
      'chatbot name generator',
      'AI company name generator',
      'software name generator',
      'SaaS brand name generator free',
      'AI chatbot name generator free',
      'startup name generator',
      'SaaS company name generator',
      'AI product name generator',
      'AI brand name generator'
    ],
    icon: 'Sparkles',
    featured: true,
    faqs: [
      {
        question: 'How does the AI Chatbot & SaaS Brand Name Generator work?',
        answer: 'The generator uses curated linguistic word matrices, tech prefixes/suffixes, category keyword mapping, and portmanteau blending algorithms. It runs 100% client-side inside your browser memory to compute brandable name suggestions without sending data to remote servers.'
      },
      {
        question: 'Is the AI Chatbot & SaaS Name Generator free to use?',
        answer: 'Yes, Bugsnip\'s name generator is 100% free with no registration, subscriptions, generation limits, or hidden fees.'
      },
      {
        question: 'What is the difference between AI Chatbot and SaaS Startup mode?',
        answer: 'AI Chatbot mode focuses on conversational, assistant, and intelligence themes (e.g. Chat, Convo, Mind, Bot, Agent), while SaaS Startup mode emphasizes platforms, engines, work suites, and infrastructure terms (e.g. Stack, Cloud, Hub, Forge, HQ, Grid).'
      },
      {
        question: 'Are domain names and trademarks automatically checked?',
        answer: 'No network calls are made to domain registries or trademark databases to guarantee 100% privacy and instant offline performance. We recommend verifying domain availability (.com, .ai, .io) and trademark registries before finalizing your choice.'
      },
      {
        question: 'Are generated brand names guaranteed to be unique or trademark-safe?',
        answer: 'No. The tool is a creative brainstorming generator. Generated names should be independently researched for domain availability, business registration, and trademark conflicts before commercial adoption.'
      },
      {
        question: 'Is my keyword input or generated name list uploaded or stored?',
        answer: 'No. All name generation algorithms, keyword mapping, style filters, and session favoriting execute locally in your web browser memory. Bugsnip does not log, track, or upload your brand ideas.'
      },
      {
        question: 'How do I save and copy my favorite generated brand names?',
        answer: 'Click the star icon (★) on any generated name card to save it to your Favorites drawer. You can copy individual names or click "Copy All" to export your entire list of saved favorites to your clipboard.'
      }
    ]
  },
  {
    id: 'exif-viewer',
    slug: 'exif-viewer',
    category: 'media',
    subCategory: 'Image Utilities',
    title: 'View Metadata (EXIF Viewer)',
    shortDescription: 'Inspect camera settings, exposure specs, dimensions, location data, and EXIF metadata embedded in photos.',
    fullDescription: 'Extract and view comprehensive EXIF metadata embedded in JPG, PNG, TIFF, and WebP images including aperture, ISO, shutter speed, camera model, and GPS location.',
    keywords: [
      'exif viewer',
      'exif reader',
      'view exif data',
      'exif data viewer',
      'image metadata viewer',
      'photo metadata viewer',
      'view image metadata',
      'image metadata checker',
      'exif viewer online',
      'free exif viewer',
      'camera metadata inspector',
      'photo GPS location viewer'
    ],
    icon: 'FileSearch',
    featured: true,
    faqs: [
      {
        question: 'What is EXIF data and what does an EXIF Viewer do?',
        answer: 'EXIF (Exchangeable Image File Format) is embedded metadata stored inside photo files captured by digital cameras, iPhones, and smartphones. An EXIF Viewer reads and displays this hidden information, including camera make and model, aperture, shutter speed, ISO sensitivity, focal length, capture timestamp, and GPS coordinates.'
      },
      {
        question: 'How do I view EXIF metadata from a photo?',
        answer: 'Drag and drop any supported image file (JPG, JPEG, PNG, WEBP, TIFF, or HEIC) into the upload dropzone, or click "Try with sample photo". The EXIF Viewer will immediately parse the binary header structure and display organized metadata categories in your browser.'
      },
      {
        question: 'What camera settings and metadata fields can I inspect?',
        answer: 'Depending on what information was embedded by your camera or phone, you can inspect camera specs (Make, Model, Lens), exposure settings (Aperture/F-number, Shutter Speed, ISO, Focal Length, Flash mode, Metering mode), capture timestamp, image dimensions (Width, Height), color profile, and embedded GPS location data.'
      },
      {
        question: 'Does the tool show GPS location data where the photo was taken?',
        answer: 'If your smartphone or camera had location services enabled when taking the photo, embedded GPS coordinates (Latitude, Longitude, Altitude) will be extracted and displayed alongside an interactive Google Maps link for location inspection.'
      },
      {
        question: 'Are my photos uploaded to an external server when viewing EXIF data?',
        answer: 'No, 100% private. All binary header parsing and EXIF extraction happen locally in your web browser memory using client-side JavaScript libraries (exifr). Your photos and sensitive metadata are never uploaded to or stored on remote servers.'
      },
      {
        question: 'Can this tool remove or edit EXIF metadata?',
        answer: 'This utility is a read-only metadata inspector designed to display embedded photo data cleanly. It does not alter or re-save your original image file.'
      },
      {
        question: 'Why do some images show no EXIF data or camera settings?',
        answer: 'Many social media platforms (like WhatsApp, Instagram, Facebook, or Twitter) and web optimization tools automatically strip EXIF metadata from uploaded photos to protect user privacy and reduce file sizes. If an image shows minimal metadata, the EXIF headers were likely removed before you saved the file.'
      }
    ]
  },
  {
    id: 'flip-image',
    slug: 'flip-image',
    category: 'media',
    subCategory: 'Image Utilities',
    title: 'Flip Image',
    shortDescription: 'Flip images horizontally or vertically instantly with high quality client-side canvas rendering.',
    fullDescription: 'Mirror and flip photos, graphics, or logos horizontally or vertically with instant browser-based processing and format preservation.',
    keywords: [
      'flip image',
      'flip image online',
      'image flipper',
      'flip photo',
      'flip picture',
      'flip image horizontally',
      'flip image vertically',
      'mirror image',
      'image mirror online',
      'free image flipper'
    ],
    icon: 'FlipHorizontal',
    featured: true,
    faqs: [
      {
        question: 'What does it mean to flip an image?',
        answer: 'Flipping an image creates a mirrored version of the graphic along a specific axis. Flipping horizontally reverses the image from left to right (like looking in a mirror), while flipping vertically inverts the image upside down from top to bottom.'
      },
      {
        question: 'How do I flip an image horizontally or vertically online?',
        answer: 'Upload any PNG, JPG, JPEG, or WebP photo into the Flip Image tool dropzone. Click "Flip Horizontally" or "Flip Vertically" to apply instant transformation on the HTML5 canvas, preview the result, and click "Download Flipped Image".'
      },
      {
        question: 'What is the difference between flipping and rotating an image?',
        answer: 'Flipping mirrors the image along a vertical or horizontal plane, swapping left-to-right or top-to-bottom features. Rotating turns the image clockwise or counter-clockwise by 90° or 180° without mirroring the underlying content.'
      },
      {
        question: 'Does flipping an image reduce its visual quality?',
        answer: 'No. All image pixel transformations are calculated directly on high-precision HTML5 canvas elements in your browser, maintaining full resolution, sharpness, and color accuracy without degradation.'
      },
      {
        question: 'Which image formats are supported for input and export?',
        answer: 'You can upload PNG, JPG, JPEG, and WebP images. Flipped output files preserve your original file format (or export as crisp PNGs/JPEGs) with alpha transparency support.'
      },
      {
        question: 'Are my uploaded photos kept private and secure?',
        answer: 'Yes, 100% private. All image flipping, mirroring, and file rendering execute locally inside your web browser using client-side JavaScript. Your photos are never sent to external servers or cloud storage.'
      }
    ]
  },
  {
    id: 'black-white-filter',
    slug: 'black-white-filter',
    category: 'media',
    subCategory: 'Image Utilities',
    title: 'Black & White Filter',
    shortDescription: 'Convert color photos to stunning high-contrast monochrome and vintage grayscale images.',
    fullDescription: 'Transform color images into dramatic black and white or subtle grayscale with real-time contrast, brightness, and tone adjustments.',
    keywords: [
      'black and white filter',
      'black and white photo filter',
      'black and white image filter',
      'black and white filter online',
      'make image black and white',
      'make photo black and white',
      'turn image black and white',
      'convert image to black and white',
      'grayscale image filter',
      'free black and white filter'
    ],
    icon: 'Moon',
    featured: true,
    faqs: [
      {
        question: 'What is a black and white image filter?',
        answer: 'A black and white filter removes color information (saturation) from digital photos, converting color pixels into shades of gray ranging from pure black to bright white. It produces timeless monochrome, high-contrast, or vintage grayscale aesthetics.'
      },
      {
        question: 'How do I make an image black and white online?',
        answer: 'Drag and drop any PNG, JPG, JPEG, or WebP photo into the Black & White Filter tool dropzone, select your preferred filter algorithm (Classic Grayscale, High Contrast Monochrome, Warm Vintage Sepia, or Threshold B&W), adjust the intensity slider, and click "Download Filtered Image".'
      },
      {
        question: 'What is the difference between black & white, grayscale, and monochrome?',
        answer: 'Grayscale renders images using a smooth gradient of gray tones (from 0% black to 100% white). High-contrast monochrome emphasizes deep blacks and crisp whites. Sepia applies a warm reddish-brown monochrome tint to mimic vintage film photographs.'
      },
      {
        question: 'Can I adjust the filter strength and intensity?',
        answer: 'Yes! You can use the Filter Intensity slider (0% to 100%) to seamlessly blend the black and white effect with your original photo for subtle monochrome desaturation.'
      },
      {
        question: 'Which image formats are supported for input and export?',
        answer: 'You can upload PNG, JPG, JPEG, and WebP photos. Output files preserve your original file format (or export as high-quality PNGs or JPEGs) while maintaining alpha transparency.'
      },
      {
        question: 'Are my photos uploaded to external servers when applying filters?',
        answer: 'No, 100% private. Pixel luminance calculations and canvas filter rendering execute locally inside your web browser using client-side JavaScript. Your images are never sent to external servers or remote databases.'
      }
    ]
  },
  {
    id: 'add-border-to-image',
    slug: 'add-border-to-image',
    category: 'media',
    subCategory: 'Image Utilities',
    title: 'Add Border to Image',
    shortDescription: 'Add stylish custom borders, frames, margins, and padding around images with custom colors.',
    fullDescription: 'Enhance your images with customizable frame borders, outer margins, padding, border colors, rounded corners, and shadow effects.',
    keywords: [
      'add border to image',
      'add border to image online',
      'image border tool',
      'add border to photo',
      'add border to picture',
      'add a border to a photo',
      'add frame to image',
      'image border maker',
      'photo border maker',
      'add frame to photo',
      'free image border tool',
      'add border to image free'
    ],
    icon: 'Square',
    featured: true,
    faqs: [
      {
        question: 'What does adding a border to an image do?',
        answer: 'Adding a border places a customizable frame, margin, or padding around your image canvas. It enhances photo presentation for social media, portfolios, or print by creating visual separation with custom colors, thickness, or corner rounding.'
      },
      {
        question: 'How do I add a border to an image online?',
        answer: 'Upload any PNG, JPG, JPEG, or WebP photo into the Add Border to Image tool dropzone. Choose a border preset (Simple Frame, Polaroid Style, Rounded Frame, or Double Line), pick your border color, adjust width sliders, and click "Download Bordered Image".'
      },
      {
        question: 'Can I customize the border color, width, and corner radius?',
        answer: 'Yes! You can choose any custom color using the HEX color picker or preset color swatches, adjust border thickness (in pixels), control inner padding, and round the outer frame corners.'
      },
      {
        question: 'Does adding a border expand the image dimensions or reduce quality?',
        answer: 'Adding a border expands the canvas output size proportionally to accommodate your requested frame width while keeping 100% of your original image pixels intact without resizing or quality loss.'
      },
      {
        question: 'Which image formats are supported for input and export?',
        answer: 'You can upload PNG, JPG, JPEG, and WebP graphics. Output files preserve your original file format (or export as crisp PNGs/JPEGs) with alpha transparency support for rounded frames.'
      },
      {
        question: 'Are my uploaded photos kept private and secure?',
        answer: 'Yes, 100% private. All frame generation, canvas rendering, and color calculations happen locally inside your web browser using HTML5 Canvas. Your photos are never uploaded to remote servers.'
      }
    ]
  }
];

export function getToolBySlug(category: string, slug: string): Tool | undefined {
  return toolsConfig.find((t) => t.category === category && t.slug === slug);
}
