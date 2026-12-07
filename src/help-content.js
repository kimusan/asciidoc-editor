import { escapeHtml } from "./utils.js";

export const MARKUP_REFERENCE = [
  // Document structure
  { title: "Document Title", syntax: "= Project Notes", detail: "Top-level document title. Use this once at the top of the file.", tags: ["header", "title", "document"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/document/title/" },
  { title: "Author and Revision", syntax: "= Project Notes\nKim Schulz\nv1.0, 2026-12-03", detail: "The lines under the title set the author and a version line, shown beneath the document title.", tags: ["header", "author", "revision", "document"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/document/header/" },
  { title: "Document Attribute", syntax: ":toc: left\n:description: What this file is about", detail: "Define document attributes for features such as tables of contents, icons, or custom values.", tags: ["attributes", "toc", "settings", "header"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/toc/" },
  { title: "Section Heading", syntax: "== Implementation Notes\n=== Deeper detail", detail: "Create sections with repeated equals signs. More equals means deeper nesting.", tags: ["heading", "sections", "outline"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/sections/titles-and-levels/" },
  { title: "Numbered Sections", syntax: ":sectnums:", detail: "Number sections automatically (1., 1.1., 1.1.1., ...). Place with the other document attributes.", tags: ["sectnums", "sections", "numbering", "attributes"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/sections/numbers/" },
  { title: "Discrete Heading", syntax: "[discrete]\n== A heading outside the outline", detail: "A heading that is styled like a section title but does not join the document outline or numbering.", tags: ["discrete", "heading", "sections"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/blocks/discrete-headings/" },
  { title: "Part and Part Intro", syntax: "= Part I: The Journey\n\nFirst words of the part,\nwritten right after the title.\n\n== First Chapter", detail: "In book doctypes, a level-0 heading starts a part. A paragraph right below the part title becomes its introduction.", tags: ["part", "partintro", "book", "sections"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/sections/parts/" },
  { title: "Table of Contents", syntax: ":toc:\n:toclevels: 3", detail: "Show a table of contents; toclevels controls how deep it goes. With :toc: left it sits beside the content.", tags: ["toc", "contents", "attributes"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/toc/" },
  { title: "Manual TOC Placement", syntax: ":toc:\n\nintro text\n\ntoc::[]", detail: "Omit the toc value (or use :toc: macro) and place the table of contents anywhere in the document with this macro.", tags: ["toc", "macro", "contents"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/toc/" },

  // Inline text
  { title: "Bold and Italic", syntax: "*bold* and _italic_", detail: "Inline emphasis for strong or subtle emphasis.", tags: ["inline", "formatting", "emphasis", "bold", "italic"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/text/" },
  { title: "Inline Monospace", syntax: "Use the `--safe` flag", detail: "Backticks render text verbatim, in a monospace font.", tags: ["inline", "monospace", "code", "literal", "backtick"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/text/" },
  { title: "Highlight and Custom Roles", syntax: "#mark this# and [.wild]#wild text#", detail: "Hash pairs highlight text; a role prefix wraps it in a named span you can style with a custom stylesheet.", tags: ["mark", "highlight", "role", "inline", "styles"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/text/" },
  { title: "Subscript and Superscript", syntax: "H~2~O and e = mc^2^", detail: "Tildes subscript the enclosed text; carets superscript it.", tags: ["subscript", "superscript", "inline", "math"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/text/" },
  { title: "Curly Quotes", syntax: "\"`double quoted`\" and '`single quoted`'", detail: "Type straight quotes and Asciidoctor converts them to typographic curly quotes.", tags: ["quotes", "typography", "inline"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/text/" },
  { title: "Escaping Markup", syntax: "\\*not bold* and \\{not-an-attribute}", detail: "A backslash before the opening mark keeps it literal. Escape only the opening mark; the closing one is plain text on its own.", tags: ["escape", "backslash", "literal", "inline"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/text/" },
  { title: "Line Break in Paragraph", syntax: "first line +\nsecond line", detail: "A trailing + breaks the line inside the paragraph without starting a new one. (A trailing backslash instead continues attribute entry values in the header.)", tags: ["line break", "hardbreak", "plus", "inline"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/blocks/hard-line-breaks/" },
  { title: "Hard Breaks Paragraph", syntax: "[%hardbreaks]\nline one\nline two\nline three", detail: "The hardbreaks option turns every source line of the paragraph into a line break, poem-style.", tags: ["hardbreaks", "line break", "paragraph", "poem"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/blocks/hard-line-breaks/" },
  { title: "Keyboard, Menu, Button", syntax: "Hit kbd:[Ctrl,S] or menu:File[Save] — btn:[OK]?", detail: "Render keyboard keys, menu paths, and button labels. Requires :experimental: among the document attributes.", tags: ["kbd", "menu", "btn", "ui", "experimental", "inline"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/macros/keyboard-macro/" },
  { title: "Footnote", syntax: "Werewolvesfootnote:[Fully documented ones.] are loose.", detail: "Add inline footnotes that render automatically in preview and export.", tags: ["footnote", "notes", "references"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/macros/footnote/" },

  // Lists
  { title: "Bullet List", syntax: "* first item\n* second item\n** nested under second", detail: "Asterisks make bullet lists; more asterisks nest deeper. A single dash also starts a top-level bullet.", tags: ["list", "bullet", "unordered", "ul"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/lists/unordered/" },
  { title: "Numbered List", syntax: ". first step\n. second step\n.. nested step", detail: "Periods make numbered lists. Nest with more periods; restart or restyle with attributes.", tags: ["list", "numbered", "ordered", "ol"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/lists/ordered/" },
  { title: "List Numbering Styles", syntax: "[lowerroman]\n. i\n. ii\n\n[start=10]\n. ten\n. eleven", detail: "Choose arabic, lowerroman, upperroman, loweralpha, upperalpha, or start counting at any number.", tags: ["list", "numbering", "roman", "alpha", "start"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/lists/ordered/" },
  { title: "Checklist", syntax: "* [x] Done\n* [ ] Still to do", detail: "A bullet list whose items start with a checkbox renders as a checklist.", tags: ["checklist", "checkbox", "todo", "list"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/lists/checklist/" },
  { title: "Definition List", syntax: "term:: its definition\nanother term::\n  a longer, indented definition", detail: "Lines ending in a double colon pair terms with definitions.", tags: ["definition", "dl", "list", "terms"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/lists/description/" },
  { title: "Horizontal Definition List", syntax: "[horizontal]\nterm:: definition sits beside the term", detail: "The horizontal style puts each term and its definition on the same row, like a property sheet.", tags: ["horizontal", "definition", "dl", "list"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/lists/horizontal/" },
  { title: "Q&A List", syntax: "[qanda]\nWhat is AsciiDoc?::\nA light, semantic markup language.", detail: "Question-and-answer lists pair an emphasized question with its answer.", tags: ["qanda", "question", "answer", "list", "faq"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/lists/qanda/" },
  { title: "Glossary List", syntax: "[glossary]\nWolpertinger::\n  A beast with strong opinions about markup.", detail: "Glossary style presents terms and definitions like an encyclopedia entry list.", tags: ["glossary", "definition", "list", "terms"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/lists/description/" },
  { title: "Bibliography", syntax: "[bibliography]\n* [[[asciidoc]]] _The AsciiDoc Language_.", detail: "A bibliography list of sources; the [[[label]]] entries become reference anchors for xrefs.", tags: ["bibliography", "references", "citations", "list"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/sections/bibliography/" },

  // Blocks
  { title: "Admonition", syntax: "NOTE: Remember to save before export.\n\nIMPORTANT: Both paragraphs above and\nblock admonitions below are supported.", detail: "NOTE, TIP, IMPORTANT, WARNING, and CAUTION callouts. A paragraph style and a full block style both work.", tags: ["note", "warning", "caution", "important", "tip", "admonition"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/blocks/admonitions/" },
  { title: "Quote Block", syntax: "[quote, Mark Tobey]\n____\nOn pavements I have found whole worlds.\n____", detail: "An attributed quotation block, indented and italicized.", tags: ["quote", "quotation", "blockquote", "attribution"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/blocks/" },
  { title: "Verse Block", syntax: "[verse]\n____\n    Indentation is\n      preserved.\n____", detail: "Like a quote, but whitespace and line breaks are preserved - for poetry and lyrics.", tags: ["verse", "poem", "quote", "preformatted"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/blocks/" },
  { title: "Sidebar", syntax: "****\nRelated aside: the beast was fine.\n****", detail: "A visually set-off aside, framed apart from the main flow.", tags: ["sidebar", "aside", "box"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/blocks/" },
  { title: "Example Block", syntax: ".An example\n====\nDeliberately boxed content.\n====", detail: "A labeled, boxed container - also the base for collapsible blocks.", tags: ["example", "box", "container"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/blocks/" },
  { title: "Open Block", syntax: "--\nA container with no visual styling.\n--", detail: "Groups content without changing how it looks; handy with roles or admonition styles.", tags: ["open", "container", "group"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/blocks/" },
  { title: "Literal Block", syntax: "....\n  text   appears\n    exactly  as  typed\n....", detail: "Shows content verbatim - no markup, no highlighting, whitespace preserved.", tags: ["literal", "verbatim", "preformatted", "block"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/verbatim/literal-blocks/" },
  { title: "Code Block", syntax: "[source,js]\n----\nconsole.log('hello')\n----", detail: "Source blocks with an optional language get syntax highlighting in preview and export.", tags: ["code", "listing", "source", "highlight"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/verbatim/source-blocks/" },
  { title: "Fenced Code Block", syntax: "```js\nconsole.log('hello')\n```", detail: "Backtick fences are shorthand for source blocks - the language goes on the opening fence.", tags: ["fenced", "code", "backticks", "source", "markdown"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/verbatim/source-blocks/" },
  { title: "Collapsible Block", syntax: "[%collapsible]\n.Details inside\n====\nHidden until the reader opens it.\n====", detail: "Renders as a disclosure the reader can expand. Use an example block (====), not an open block.", tags: ["collapsible", "details", "expand", "spoiler", "summary"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/blocks/" },
  { title: "Comment Block", syntax: "////\nNever reaches the output.\n////", detail: "Block comments are removed entirely. Line comments (//) are dropped too, but only cover their own line.", tags: ["comment", "notes", "ignore", "block"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/comments/" },
  { title: "Page Break", syntax: "content before\n\n<<<\n\ncontent after", detail: "Force a page break when printing or exporting to PDF. HTML preview shows no break - it is a print concept.", tags: ["page break", "print", "pdf", "pagination"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/blocks/breaks/" },
  { title: "Passthrough", syntax: "++++\n<div class=\"custom\">HTML</div>\n++++", detail: "Pass raw HTML or other markup through unchanged.", tags: ["passthrough", "raw", "html"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/pass/pass-block/" },

  // Tables
  { title: "Table", syntax: "|===\n|Name |Role\n|Kim |Editor\n|===", detail: "Pipe-delimited tables support formatting, widths, and nested content.", tags: ["table", "grid", "columns", "rows"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/tables/build-a-basic-table/" },
  { title: "Table Columns and Stripes", syntax: "[cols=\"2,3\",stripes=even,frame=all,grid=all]\n|===", detail: "Set per-column widths and alignment, zebra striping, and frame and grid rules with table attributes.", tags: ["table", "cols", "stripes", "frame", "grid", "width"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/tables/adjust-column-widths/" },
  { title: "Table Cell Spans and Alignment", syntax: "|===\n|plain\n2+^e|spans two columns, centered\n|===", detail: "A cell prefix like 2+ spans columns (3+ for rows); ^ centers, > right-aligns, and e marks header emphasis.", tags: ["table", "span", "colspan", "alignment", "cell"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/tables/span-cells/" },
  { title: "Table Cell with Blocks", syntax: "|===\n|text cell\na|cell holding a list:\n\n* one\n* two\n|===", detail: "The a| cell delimiter holds block content - lists, code blocks, even nested tables.", tags: ["table", "cell", "blocks", "nested", "list"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/tables/format-cell-content/" },

  // Links, references, media
  { title: "Link", syntax: "https://docs.asciidoctor.org[Docs]", detail: "External links open in the default browser from preview.", tags: ["link", "url", "external", "anchor"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/macros/links/" },
  { title: "Cross Reference", syntax: "xref:chapter-two.adoc#tables[Tables chapter]", detail: "Link to sections in the same document or another AsciiDoc file.", tags: ["xref", "reference", "anchors", "link"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/macros/xref/" },
  { title: "Anchor and Index Term", syntax: "[[bier-central, Bier Central]]\n\n(((Antwerp, City)))", detail: "Give any section a custom ID to xref, and register index terms for generated indexes.", tags: ["anchor", "id", "indexterm", "index", "xref"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/sections/custom-ids/" },
  { title: "Image", syntax: "image::diagrams/flow.png[Flow, width=640]", detail: "Embed local or remote images with alt text and attributes.", tags: ["image", "media", "figures", "picture", "block"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/macros/images/" },
  { title: "Inline Image", syntax: "An inline image: image:wolpertinger.jpg[Beast, 24]", detail: "A single-colon image macro flows inside a paragraph; the optional width sizes it.", tags: ["image", "inline", "media", "picture"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/macros/images/" },
  { title: "Icon", syntax: "Made with icon:heart[set=fas]", detail: "Font Awesome icons render inline. Requires :icons: font among the document attributes (the editor sets it by default).", tags: ["icon", "font awesome", "symbol", "inline"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/macros/icon-macro/" },
  { title: "Audio and Video", syntax: "video::demo.mp4[width=640]\n\naudio::chime.ogg[]", detail: "Embeds an HTML5 player for a media file next to the document.", tags: ["video", "audio", "media", "player", "embed"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/macros/audio-and-video/" },
  { title: "Stem and Math", syntax: "[stem]\n++++\n\\sqrt{x^2 + y^2}\n++++\n\n[latexmath]\n++++\nC = \\alpha + \\beta^2\n++++", detail: "Math blocks are typeset with KaTeX. Write TeX inside [stem] and [latexmath] blocks; if the TeX does not parse, the block falls back to its source text. Inline math (stem:[x^2]) is shown as text.", tags: ["math", "stem", "latex", "formula", "equation", "katex"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/stem/" },
  { title: "MSC Diagram", syntax: "[msc]\n----\nmsc {\n  a,b;\n  a=>b[label=\"hello\"];\n}\n----", detail: "Render message sequence charts inline from MscGen syntax using the built-in MSC renderer.", tags: ["msc", "mscgen", "diagram", "sequence"], docsUrl: "https://docs.asciidoctor.org/diagram-extension/latest/diagram_types/msc/" },
  { title: "Mermaid Diagram", syntax: "[mermaid]\n----\nflowchart TD\n  A[Start] --> B{Choice}\n  B -->|yes| C[Done]\n----", detail: "Render flowcharts, sequence diagrams, class and state diagrams from Mermaid syntax, inline in preview and export.", tags: ["mermaid", "diagram", "flowchart", "sequence", "graph"], docsUrl: "https://mermaid.js.org/intro/" },

  // Includes and conditionals
  { title: "Include", syntax: "include::partials/header.adoc[]", detail: "Reuse content from other files. The editor preview resolves includes relative to the current document.", tags: ["include", "imports", "reuse", "partial"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/directives/include/" },
  { title: "Include by Tag", syntax: "// tag::snippet[]\nshared lines\n// end::snippet[]\n\ninclude::file.adoc[tags=snippet]", detail: "Mark regions in a file with tag directives, then include only those regions by name.", tags: ["include", "tags", "region", "snippet", "reuse"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/directives/include/" },
  { title: "Include with Leveloffset", syntax: "include::chapter.adoc[leveloffset=+2]", detail: "Shift the included file's headings down so they nest under the current section instead of competing with it.", tags: ["include", "leveloffset", "heading", "nesting"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/directives/include/" },
  { title: "Conditional", syntax: "ifdef::backend-pdf[]\nPDF-only content\nendif::[]", detail: "Conditionally render content based on attributes or backend. ifndef:: is the negation and ifeval:: compares attribute values.", tags: ["ifdef", "ifndef", "ifeval", "conditions", "preprocessor"], docsUrl: "https://docs.asciidoctor.org/asciidoc/latest/directives/ifdef-ifndef/" }
];

export const SHORTCUT_SECTIONS = [
  {
    title: "Document",
    items: [
      {
        title: "New document",
        detail: "Open a fresh unsaved draft in a new tab.",
        shortcuts: [["Ctrl", "N"], ["Cmd", "N"]]
      },
      {
        title: "Save current document",
        detail: "Write changes to the open file or prompt for a destination when needed.",
        shortcuts: [["Ctrl", "S"], ["Cmd", "S"]]
      },
      {
        title: "Open document",
        detail: "Browse for an AsciiDoc file and open it in a new tab.",
        shortcuts: [["Ctrl", "O"], ["Cmd", "O"]]
      },
      {
        title: "Close document",
        detail: "Close the active tab. You can also close a tab with middle-click, or with Delete while it is focused in the tab strip.",
        shortcuts: [["Ctrl", "W"], ["Cmd", "W"]]
      },
      {
        title: "Switch tabs",
        detail: "Cycle through open documents. The tab strip also supports arrow keys and Enter.",
        shortcuts: [["Ctrl", "Tab"], ["Ctrl", "Shift", "Tab"]]
      },
      {
        title: "Open keyboard help",
        detail: "Show this shortcuts guide from anywhere in the app.",
        shortcuts: [["F1"], ["Ctrl", "/"], ["Cmd", "/"]]
      },
      {
        title: "Close active panel",
        detail: "Dismiss the topmost overlay, the in-editor search bar, or leave focus mode.",
        shortcuts: [["Esc"]]
      }
    ]
  },
  {
    title: "Search and Replace",
    items: [
      {
        title: "Find in document",
        detail: "Open the editor search bar and prefill from the current selection when possible.",
        shortcuts: [["Ctrl", "F"], ["Cmd", "F"]]
      },
      {
        title: "Reformat table",
        detail: "Align the pipe table around the cursor: every column pads to its widest cell. One undo step reverts the whole table.",
        shortcuts: [["Shift", "Alt", "F"]]
      },
      {
        title: "Replace in document",
        detail: "Open the search bar with replace controls visible.",
        shortcuts: [["Ctrl", "H"], ["Cmd", "H"]]
      },
      {
        title: "Next match",
        detail: "Jump to the next search hit in the current document.",
        shortcuts: [["F3"], ["Enter"]]
      },
      {
        title: "Previous match",
        detail: "Jump to the previous search hit.",
        shortcuts: [["Shift", "F3"], ["Shift", "Enter"]]
      },
      {
        title: "Replace current match",
        detail: "When the replace field is focused, replace the current match and move on.",
        shortcuts: [["Enter"]]
      },
      {
        title: "Find in workspace",
        detail: "Search recursively across files in the current workspace.",
        shortcuts: [["Ctrl", "Shift", "F"], ["Cmd", "Shift", "F"]]
      },
      {
        title: "Replace in all open files",
        detail: "Open replace and target every open tab instead of the current file only.",
        shortcuts: [["Ctrl", "Shift", "H"], ["Cmd", "Shift", "H"]]
      }
    ]
  },
  {
    title: "Editor",
    items: [
      {
        title: "Trigger AsciiDoc autocomplete",
        detail: "Complete block attributes, document attributes, section levels, macros, and attribute references. Suggestions also appear while typing AsciiDoc syntax.",
        shortcuts: [["Ctrl", "Space"], ["Cmd", "Space"]]
      },
      {
        title: "Follow a reference",
        detail: "Ctrl+click (Cmd+click) an include::, xref:, link:, or <<...>> reference to open its target document and jump to the referenced section.",
        shortcuts: [["Ctrl", "Click"], ["Cmd", "Click"]]
      },
      {
        title: "Accept completion",
        detail: "Insert the highlighted suggestion. Arrow keys move through the list and Esc dismisses it.",
        shortcuts: [["Enter"]]
      },
      {
        title: "Fix a misspelled word",
        detail: "With spell check enabled (Settings > Spell Check), misspelled words are underlined in the editor. Right-click one to replace it with a suggestion, ignore it for this session, or add it to your personal dictionary. Code blocks, comments, attributes, and URLs are never checked.",
        shortcuts: [["Right-click"]]
      },
      {
        title: "Switch spell check language",
        detail: "The statusbar shows the active spell check language (for example “Spell: Danish”). Click it to switch between the dictionaries already on this machine; “More languages…” opens Settings, where any of the 30 downloadable languages can be fetched once and cached for offline use. Entries marked “— downloaded” are already available.",
        shortcuts: []
      },
      {
        title: "Insert a snippet",
        detail: "Type a snippet name and press Ctrl+Space to offer your user-defined snippets, then Enter to insert. Snippets live in snippets.json (global, editable via Settings > Snippets) or in the project (.adp) file. A ${cursor} marker in a snippet body places the caret after inserting. The command palette also lists “Insert snippet: …” actions.",
        shortcuts: [["Ctrl+Space"]]
      }
    ]
  },
  {
    title: "Panels",
    items: [
      {
        title: "Open settings",
        detail: "Adjust theme, preview typography, PDF settings, and custom stylesheets.",
        shortcuts: [["Ctrl", ","], ["Cmd", ","]]
      },
      {
        title: "Open markup reference",
        detail: "Browse searchable AsciiDoc examples and snippets.",
        shortcuts: [["Ctrl", "Shift", "K"], ["Cmd", "Shift", "K"]]
      },
      {
        title: "Focus mode",
        detail: "Hide all chrome for distraction-free writing. Esc (or the floating button) brings everything back.",
        shortcuts: [["Ctrl", "Shift", "F11"], ["Cmd", "Shift", "F11"], ["Esc"]]
      },
      {
        title: "Toggle outline panel",
        detail: "Show or hide the document outline beside the editor.",
        shortcuts: [["Ctrl", "Shift", "O"], ["Cmd", "Shift", "O"]]
      },
      {
        title: "Expand preview",
        detail: "Open the preview as a full-window overlay. Press again or Esc to return.",
        shortcuts: [["Ctrl", "Shift", "E"], ["Cmd", "Shift", "E"]]
      },
      {
        title: "Zoom in / out / reset",
        detail: "Scale the whole app - chrome, editor, and preview together. The editor's own text size has a separate setting in Settings.",
        shortcuts: [["Ctrl", "+ / - / 0"], ["Cmd", "+ / - / 0"]]
      }
    ]
  },
  {
    title: "Command Palette and Menu",
    items: [
      {
        title: "Open the command palette",
        detail: "Fuzzy-search every action, open tab, outline heading, and workspace file.",
        shortcuts: [["Ctrl", "K"], ["Cmd", "K"], ["Ctrl", "Shift", "P"]]
      },
      {
        title: "Open a file",
        detail: "Pick any AsciiDoc document through the native menu dialog.",
        shortcuts: [["Ctrl", "O"], ["Cmd", "O"]]
      },
      {
        title: "Reveal the classic menu bar",
        detail: "Press Alt to show File / Edit / View / Help at the top of the window. Every relocated button also lives in the ⋯ menu and the palette.",
        shortcuts: [["Alt"]]
      }
    ]
  }
];

export function renderOptionMarkup(options) {
  return options.map((option) => `<option value="${escapeHtml(option.value)}">${escapeHtml(option.label)}</option>`).join("");
}

export function renderShortcutSequence(sequence) {
  return `
    <span class="shortcut-sequence">
      ${sequence.map((part) => `<kbd class="shortcut-key">${escapeHtml(part)}</kbd>`).join('<span class="shortcut-plus">+</span>')}
    </span>
  `;
}

export function renderShortcutSections() {
  return SHORTCUT_SECTIONS.map((section) => `
    <article class="shortcut-card">
      <div class="shortcut-card-header">
        <h3>${escapeHtml(section.title)}</h3>
      </div>
      <div class="shortcut-list">
        ${section.items.map((item) => `
          <div class="shortcut-row">
            <div class="shortcut-copy">
              <strong>${escapeHtml(item.title)}</strong>
              <p>${escapeHtml(item.detail)}</p>
            </div>
            <div class="shortcut-keyset">
              ${item.shortcuts.map((sequence) => renderShortcutSequence(sequence)).join('<span class="shortcut-or">or</span>')}
            </div>
          </div>
        `).join("")}
      </div>
    </article>
  `).join("");
}
