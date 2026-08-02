// Markdown Live Editor & Preview Tool Implementation

export function initMarkdown() {
  const editor = document.getElementById('md-editor');
  const preview = document.getElementById('md-preview');
  const templateSelect = document.getElementById('md-template-select');

  // Toolbar buttons
  const btnBold = document.getElementById('md-btn-bold');
  const btnItalic = document.getElementById('md-btn-italic');
  const btnHeading = document.getElementById('md-btn-heading');
  const btnLink = document.getElementById('md-btn-link');
  const btnCode = document.getElementById('md-btn-code');
  const btnCodeBlock = document.getElementById('md-btn-codeblock');
  const btnQuote = document.getElementById('md-btn-quote');
  const btnList = document.getElementById('md-btn-list');
  const btnTask = document.getElementById('md-btn-task');
  const btnTable = document.getElementById('md-btn-table');
  const btnHr = document.getElementById('md-btn-hr');

  // Stats
  const statWords = document.getElementById('md-stat-words');
  const statChars = document.getElementById('md-stat-chars');
  const statLines = document.getElementById('md-stat-lines');
  const statReadTime = document.getElementById('md-stat-readtime');

  // Action buttons
  const btnCopyMd = document.getElementById('md-copy-md');
  const btnCopyHtml = document.getElementById('md-copy-html');
  const btnDownload = document.getElementById('md-download-md');

  if (!editor || !preview) return;

  function updatePreview() {
    const text = editor.value;
    preview.innerHTML = parseMarkdown(text);
    updateStats(text);
  }

  function updateStats(text) {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    const lines = text ? text.split('\n').length : 0;
    const readTimeMinutes = Math.max(1, Math.ceil(words / 200));

    if (statWords) statWords.textContent = `${words} words`;
    if (statChars) statChars.textContent = `${chars} chars`;
    if (statLines) statLines.textContent = `${lines} lines`;
    if (statReadTime) statReadTime.textContent = words > 0 ? `~${readTimeMinutes} min read` : '0 min read';
  }

  // Insert helper for toolbar actions
  function insertText(before, after = '', defaultText = '') {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selected = editor.value.substring(start, end) || defaultText;
    const replacement = before + selected + after;

    editor.value = editor.value.substring(0, start) + replacement + editor.value.substring(end);
    editor.focus();
    editor.setSelectionRange(start + before.length, start + before.length + selected.length);
    updatePreview();
  }

  // Tab key support in textarea
  editor.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      insertText('  ', '', '');
    }
  });

  // Editor live input listener
  editor.addEventListener('input', updatePreview);

  // Formatting button listeners
  btnBold?.addEventListener('click', () => insertText('**', '**', 'bold text'));
  btnItalic?.addEventListener('click', () => insertText('*', '*', 'italic text'));
  btnHeading?.addEventListener('click', () => insertText('### ', '', 'Heading'));
  btnLink?.addEventListener('click', () => insertText('[', '](https://example.com)', 'link text'));
  btnCode?.addEventListener('click', () => insertText('`', '`', 'code'));
  btnCodeBlock?.addEventListener('click', () => insertText('```javascript\n', '\n```', '// Your code here'));
  btnQuote?.addEventListener('click', () => insertText('> ', '', 'Blockquote note'));
  btnList?.addEventListener('click', () => insertText('- ', '', 'List item'));
  btnTask?.addEventListener('click', () => insertText('- [ ] ', '', 'Task item'));
  btnHr?.addEventListener('click', () => insertText('\n---\n', '', ''));
  btnTable?.addEventListener('click', () => {
    const tableTemplate = `\n| Feature | Status | Description |\n| :--- | :---: | :--- |\n| Fast Build | ✅ | Built with Vite |\n| Client Side | 🔒 | 100% In-Browser |\n`;
    insertText(tableTemplate, '', '');
  });

  // Templates selector
  templateSelect?.addEventListener('change', (e) => {
    const val = e.target.value;
    if (val && templates[val]) {
      editor.value = templates[val];
      updatePreview();
      window.showToast(`Loaded ${val.toUpperCase()} template`, 'info');
    }
  });

  // Actions
  btnCopyMd?.addEventListener('click', () => {
    if (!editor.value) return;
    navigator.clipboard.writeText(editor.value);
    window.showToast('Markdown copied to clipboard!', 'success');
  });

  btnCopyHtml?.addEventListener('click', () => {
    if (!editor.value) return;
    navigator.clipboard.writeText(preview.innerHTML);
    window.showToast('Rendered HTML copied to clipboard!', 'success');
  });

  btnDownload?.addEventListener('click', () => {
    if (!editor.value) return;
    const blob = new Blob([editor.value], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'document.md';
    a.click();
    URL.revokeObjectURL(url);
  });

  // Initial load
  if (!editor.value) {
    editor.value = templates['readme'];
  }
  updatePreview();
}

// Built-in Markdown Templates
const templates = {
  readme: `# Project Title

> A fast, lightweight, and modern web application built for seamless developer productivity.

## 🚀 Key Features

- **⚡ Lightning Fast**: Built with modern Vite and zero server overhead.
- **🔒 Privacy First**: 100% client-side data processing.
- **🎨 Dark Mode**: Beautiful aesthetic with glassmorphism UI.

## 🛠️ Stack Overview

| Component | Technology | Version |
| :--- | :---: | :--- |
| **Bundler** | Vite | v8.0+ |
| **Styling** | Modern CSS | Vanilla |
| **Language** | ES Modules | Modern JS |

## 📋 Quick Start Checklist

- [x] Clone the repository
- [x] Run \`npm install\`
- [ ] Run \`npm run dev\`
- [ ] Explore all developer tools!

## 💡 Code Snippet

\`\`\`javascript
function calculateScore(items) {
  return items.reduce((acc, item) => acc + item.value, 0);
}
console.log("System initialized!");
\`\`\`
`,
  api: `# API Specification

### Endpoint: \`POST /api/v1/user/update\`

#### Request Headers
- \`Authorization\`: \`Bearer <jwt_token>\`
- \`Content-Type\`: \`application/json\`

#### Request Body
\`\`\`json
{
  "username": "alex_dev",
  "email": "alex@example.com",
  "role": "admin"
}
\`\`\`

#### Response \`200 OK\`
\`\`\`json
{
  "success": true,
  "data": {
    "id": "usr_99812",
    "updatedAt": "2026-08-02T13:30:00Z"
  }
}
\`\`\`
`,
  releasenotes: `# Release Notes - v2.4.0

### 🎉 What's New
- Added **Base64 / URL / HTML Entity Converter** tool.
- Added **Markdown Live Editor & Previewer** with live word counts.
- Added **Image Resizer & Converter** with WebP output support.
- Added **Dev Scratchpad & Notes** with local persistence.

### 🐛 Bug Fixes
- Resolved issue with character offset calculations.
- Fixed clipboard toast notifications in Firefox.
`
};

// Safe, comprehensive Markdown parser
function parseMarkdown(md) {
  if (!md) return '';

  let html = md;

  // Escape raw HTML tags except basic safe formatting to prevent XSS
  html = html.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // Code blocks ```lang ... ```
  html = html.replace(/```([a-z0-9_-]*)\n([\s\S]*?)```/gim, (match, lang, code) => {
    return `<pre><code class="language-${lang}">${code.trim()}</code></pre>`;
  });

  // Inline Code `code`
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Blockquotes > text
  html = html.replace(/^\&gt;\s?(.*)$/gim, '<blockquote>$1</blockquote>');

  // Headings (# h1, ## h2, ### h3, etc.)
  html = html.replace(/^###### (.*$)/gim, '<h6>$1</h6>');
  html = html.replace(/^##### (.*$)/gim, '<h5>$1</h5>');
  html = html.replace(/^#### (.*$)/gim, '<h4>$1</h4>');
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // Horizontal rules
  html = html.replace(/^---$/gim, '<hr>');

  // Bold & Italic & Strikethrough
  html = html.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  html = html.replace(/~~([^~]+)~~/g, '<del>$1</del>');

  // Task lists - [x] and - [ ]
  html = html.replace(/^- \[x\] (.*)$/gim, '<li class="task-item checked"><input type="checkbox" checked disabled> $1</li>');
  html = html.replace(/^- \[ \] (.*)$/gim, '<li class="task-item"><input type="checkbox" disabled> $1</li>');

  // Unordered Lists (- or *)
  html = html.replace(/^[-*] (.*)$/gim, '<li>$1</li>');

  // Images ![alt](url)
  html = html.replace(/!\[([^\]]+)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" style="max-width:100%; border-radius:8px;">');

  // Links [text](url)
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  // Simple Markdown Table parsing (| col | col |)
  const lines = html.split('\n');
  let inTable = false;
  let tableHtml = '';
  let newLines = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('|') && line.endsWith('|')) {
      // Check if divider line like | :--- | :---: |
      if (line.includes('---')) {
        continue;
      }
      const cells = line.split('|').slice(1, -1).map(c => c.trim());
      if (!inTable) {
        inTable = true;
        tableHtml = '<div class="table-container"><table><thead><tr>' + cells.map(c => `<th>${c}</th>`).join('') + '</tr></thead><tbody>';
      } else {
        tableHtml += '<tr>' + cells.map(c => `<td>${c}</td>`).join('') + '</tr>';
      }
    } else {
      if (inTable) {
        inTable = false;
        tableHtml += '</tbody></table></div>';
        newLines.push(tableHtml);
        tableHtml = '';
      }
      newLines.push(line);
    }
  }
  if (inTable) {
    tableHtml += '</tbody></table></div>';
    newLines.push(tableHtml);
  }

  html = newLines.join('\n');

  // Wrap loose lines in <p> tags
  const paragraphs = html.split(/\n{2,}/);
  html = paragraphs.map(p => {
    p = p.trim();
    if (!p) return '';
    if (p.startsWith('<h') || p.startsWith('<pre') || p.startsWith('<blockquote') || p.startsWith('<hr') || p.startsWith('<li') || p.startsWith('<div')) {
      return p;
    }
    return `<p>${p.replace(/\n/g, '<br>')}</p>`;
  }).join('\n');

  // Wrap contiguous <li> tags in <ul>
  html = html.replace(/(<li[\s\S]*?<\/li>\n?)+/g, (match) => `<ul class="md-list">${match}</ul>`);

  return html;
}
