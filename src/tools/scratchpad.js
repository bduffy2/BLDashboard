// Dev Scratchpad & Notes Tool Implementation

const STORAGE_KEY = 'bldash_scratchpad_notes_v1';

export function initScratchpad() {
  const notesList = document.getElementById('sp-notes-list');
  const searchInput = document.getElementById('sp-search-input');
  const btnNewNote = document.getElementById('sp-btn-new');

  const titleInput = document.getElementById('sp-note-title');
  const syntaxSelect = document.getElementById('sp-note-syntax');
  const editor = document.getElementById('sp-note-body');

  const btnPin = document.getElementById('sp-btn-pin');
  const btnCopy = document.getElementById('sp-btn-copy');
  const btnDownload = document.getElementById('sp-btn-download');
  const btnDelete = document.getElementById('sp-btn-delete');

  const statWords = document.getElementById('sp-stat-words');
  const statLines = document.getElementById('sp-stat-lines');
  const statUpdated = document.getElementById('sp-stat-updated');

  if (!notesList || !editor) return;

  let notes = loadNotes();
  let activeNoteId = notes[0]?.id || null;

  function loadNotes() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        return JSON.parse(data);
      }
    } catch (e) {
      console.error('Failed to load notes from localStorage', e);
    }
    return [createDefaultNote()];
  }

  function saveNotes() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch (e) {
      window.showToast('LocalStorage full or unavailable', 'error');
    }
  }

  function createDefaultNote() {
    return {
      id: 'note_' + Date.now(),
      title: '👋 Welcome to Dev Scratchpad',
      syntax: 'markdown',
      pinned: true,
      updatedAt: new Date().toISOString(),
      content: `# Dev Scratchpad & Quick Notes

Welcome! This is your local scratchpad for developer notes, code snippets, and draft ideas.

### ✨ Features
- **100% Persistent**: Automatically saved to your browser's \`localStorage\`.
- **Syntax Mode**: Select Plain Text, JavaScript, JSON, SQL, Markdown, Bash, etc.
- **Pin & Organize**: Pin your most important snippets to the top.
- **Export & Download**: Instant 1-click download as raw files.

### 📌 Quick Snippet Example
\`\`\`javascript
// Quick JSON parse helper
const parseSafe = (jsonStr, fallback = null) => {
  try { return JSON.parse(jsonStr); }
  catch (e) { return fallback; }
};
\`\`\`
`
    };
  }

  function renderNotesList(filterQuery = '') {
    notesList.innerHTML = '';

    // Sort notes: Pinned first, then by updatedAt desc
    const sorted = [...notes].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });

    const filtered = sorted.filter(n =>
      n.title.toLowerCase().includes(filterQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(filterQuery.toLowerCase())
    );

    if (filtered.length === 0) {
      notesList.innerHTML = `<div class="sp-empty-list">No notes found</div>`;
      return;
    }

    filtered.forEach(note => {
      const item = document.createElement('div');
      item.className = `sp-note-item ${note.id === activeNoteId ? 'active' : ''} ${note.pinned ? 'pinned' : ''}`;
      
      const timeStr = formatRelativeTime(note.updatedAt);

      item.innerHTML = `
        <div class="sp-note-item-header">
          <span class="sp-note-item-title">${escapeHtml(note.title || 'Untitled Note')}</span>
          ${note.pinned ? `<span class="sp-pin-icon">📌</span>` : ''}
        </div>
        <div class="sp-note-item-meta">
          <span class="badge badge-tag">${note.syntax || 'txt'}</span>
          <span>${timeStr}</span>
        </div>
      `;

      item.addEventListener('click', () => {
        selectNote(note.id);
      });

      notesList.appendChild(item);
    });
  }

  function selectNote(id) {
    activeNoteId = id;
    const note = notes.find(n => n.id === id);
    if (!note) return;

    titleInput.value = note.title;
    syntaxSelect.value = note.syntax || 'markdown';
    editor.value = note.content;

    updatePinButton(note.pinned);
    updateStats(note);
    renderNotesList(searchInput.value);
  }

  function updatePinButton(isPinned) {
    if (!btnPin) return;
    if (isPinned) {
      btnPin.classList.add('active');
      btnPin.title = 'Unpin Note';
    } else {
      btnPin.classList.remove('active');
      btnPin.title = 'Pin Note to Top';
    }
  }

  function updateStats(note) {
    const text = editor.value;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lines = text ? text.split('\n').length : 0;

    if (statWords) statWords.textContent = `${words} words`;
    if (statLines) statLines.textContent = `${lines} lines`;
    if (statUpdated) statUpdated.textContent = `Saved ${formatRelativeTime(note.updatedAt)}`;
  }

  // Active note change handler
  function onNoteContentChange() {
    const note = notes.find(n => n.id === activeNoteId);
    if (!note) return;

    note.title = titleInput.value.trim() || 'Untitled Note';
    note.syntax = syntaxSelect.value;
    note.content = editor.value;
    note.updatedAt = new Date().toISOString();

    saveNotes();
    updateStats(note);
    renderNotesList(searchInput.value);
  }

  // Debounced input updates
  let timeout = null;
  editor.addEventListener('input', () => {
    clearTimeout(timeout);
    timeout = setTimeout(onNoteContentChange, 200);
  });

  titleInput.addEventListener('input', onNoteContentChange);
  syntaxSelect.addEventListener('change', onNoteContentChange);

  // New Note
  btnNewNote?.addEventListener('click', () => {
    const newNote = {
      id: 'note_' + Date.now(),
      title: 'New Note',
      syntax: 'plaintext',
      pinned: false,
      updatedAt: new Date().toISOString(),
      content: ''
    };
    notes.unshift(newNote);
    saveNotes();
    selectNote(newNote.id);
    titleInput.focus();
    window.showToast('Created new note', 'success');
  });

  // Pin Toggle
  btnPin?.addEventListener('click', () => {
    const note = notes.find(n => n.id === activeNoteId);
    if (!note) return;

    note.pinned = !note.pinned;
    saveNotes();
    updatePinButton(note.pinned);
    renderNotesList(searchInput.value);
    window.showToast(note.pinned ? 'Note pinned!' : 'Note unpinned', 'info');
  });

  // Delete Note
  btnDelete?.addEventListener('click', () => {
    if (notes.length <= 1) {
      window.showToast('Cannot delete the last note!', 'warning');
      return;
    }
    if (!confirm('Are you sure you want to delete this note?')) return;

    notes = notes.filter(n => n.id !== activeNoteId);
    saveNotes();
    selectNote(notes[0].id);
    window.showToast('Note deleted', 'info');
  });

  // Copy Content
  btnCopy?.addEventListener('click', () => {
    if (!editor.value) return;
    navigator.clipboard.writeText(editor.value);
    window.showToast('Note content copied!', 'success');
  });

  // Download Note
  btnDownload?.addEventListener('click', () => {
    const note = notes.find(n => n.id === activeNoteId);
    if (!note || !note.content) return;

    const extMap = {
      plaintext: '.txt',
      markdown: '.md',
      javascript: '.js',
      json: '.json',
      html: '.html',
      sql: '.sql',
      bash: '.sh'
    };
    const ext = extMap[note.syntax] || '.txt';
    const safeTitle = (note.title || 'note').replace(/[^a-z0-9_-]/gi, '_').toLowerCase();

    const blob = new Blob([note.content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeTitle}${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    window.showToast(`Downloaded ${safeTitle}${ext}`, 'success');
  });

  // Search input
  searchInput?.addEventListener('input', (e) => {
    renderNotesList(e.target.value);
  });

  // Init selection
  selectNote(activeNoteId);
}

function formatRelativeTime(isoString) {
  try {
    const date = new Date(isoString);
    const now = new Date();
    const diffSecs = Math.floor((now - date) / 1000);

    if (diffSecs < 10) return 'just now';
    if (diffSecs < 60) return `${diffSecs}s ago`;
    if (diffSecs < 3600) return `${Math.floor(diffSecs / 60)}m ago`;
    if (diffSecs < 86400) return `${Math.floor(diffSecs / 3600)}h ago`;
    return date.toLocaleDateString();
  } catch (e) {
    return 'recently';
  }
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
