// Base64, URL & HTML Entity Converter Tool Implementation

export function initEncoder() {
  // Tab switching inside Encoder tool
  const tabs = document.querySelectorAll('.encoder-tab');
  const panels = document.querySelectorAll('.encoder-panel');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-encoder-tab');
      tabs.forEach(t => t.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      const panel = document.getElementById(`encoder-panel-${target}`);
      if (panel) panel.classList.add('active');
    });
  });

  initBase64Text();
  initBase64File();
  initUrlEncoder();
  initHtmlEncoder();
}

// 1. Base64 Text Converter
function initBase64Text() {
  const input = document.getElementById('b64-text-input');
  const output = document.getElementById('b64-text-output');
  const btnEncode = document.getElementById('b64-text-encode');
  const btnDecode = document.getElementById('b64-text-decode');
  const btnSwap = document.getElementById('b64-text-swap');
  const btnClear = document.getElementById('b64-text-clear');
  const btnCopyInput = document.getElementById('b64-input-copy');
  const btnCopyOutput = document.getElementById('b64-output-copy');
  const liveToggle = document.getElementById('b64-text-live');

  if (!input || !output) return;

  function utf8ToBase64(str) {
    try {
      return btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (match, p1) =>
        String.fromCharCode('0x' + p1)
      ));
    } catch (e) {
      throw new Error('Failed to encode text to Base64');
    }
  }

  function base64ToUtf8(str) {
    try {
      // Clean whitespace/newlines
      const cleaned = str.trim().replace(/\s+/g, '');
      return decodeURIComponent(
        Array.prototype.map
          .call(atob(cleaned), c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
    } catch (e) {
      throw new Error('Invalid Base64 string');
    }
  }

  function performEncode() {
    const val = input.value;
    if (!val) {
      output.value = '';
      return;
    }
    try {
      output.value = utf8ToBase64(val);
    } catch (err) {
      window.showToast(err.message, 'error');
    }
  }

  function performDecode() {
    const val = input.value;
    if (!val) {
      output.value = '';
      return;
    }
    try {
      output.value = base64ToUtf8(val);
    } catch (err) {
      window.showToast(err.message, 'error');
    }
  }

  btnEncode?.addEventListener('click', performEncode);
  btnDecode?.addEventListener('click', performDecode);

  input.addEventListener('input', () => {
    if (liveToggle?.checked) {
      performEncode();
    }
  });

  btnSwap?.addEventListener('click', () => {
    const temp = input.value;
    input.value = output.value;
    output.value = temp;
    window.showToast('Swapped input and output', 'info');
  });

  btnClear?.addEventListener('click', () => {
    input.value = '';
    output.value = '';
  });

  btnCopyInput?.addEventListener('click', () => {
    if (!input.value) return;
    navigator.clipboard.writeText(input.value);
    window.showToast('Input copied to clipboard', 'success');
  });

  btnCopyOutput?.addEventListener('click', () => {
    if (!output.value) return;
    navigator.clipboard.writeText(output.value);
    window.showToast('Output copied to clipboard', 'success');
  });
}

// 2. Base64 File / Image Converter
function initBase64File() {
  const dropzone = document.getElementById('b64-file-dropzone');
  const fileInput = document.getElementById('b64-file-picker');
  const previewCard = document.getElementById('b64-file-result');
  const imgPreview = document.getElementById('b64-file-img');
  const fileNameEl = document.getElementById('b64-file-name');
  const fileSizeEl = document.getElementById('b64-file-size');
  const fileTypeEl = document.getElementById('b64-file-type');
  const dataUrlTextarea = document.getElementById('b64-data-url');
  const rawBase64Textarea = document.getElementById('b64-raw-data');

  const btnCopyDataUrl = document.getElementById('b64-copy-data-url');
  const btnCopyRaw = document.getElementById('b64-copy-raw');
  const btnDownload = document.getElementById('b64-download-file');

  if (!dropzone || !fileInput) return;

  dropzone.addEventListener('click', () => fileInput.click());

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('drag-over');
  });

  ['dragleave', 'dragend'].forEach(evt => {
    dropzone.addEventListener(evt, () => dropzone.classList.remove('drag-over'));
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    if (e.dataTransfer.files.length) {
      processFile(e.dataTransfer.files[0]);
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length) {
      processFile(e.target.files[0]);
    }
  });

  let currentFile = null;
  let currentDataUrl = '';

  function processFile(file) {
    currentFile = file;
    fileNameEl.textContent = file.name;
    fileSizeEl.textContent = formatBytes(file.size);
    fileTypeEl.textContent = file.type || 'Unknown Type';

    const reader = new FileReader();
    reader.onload = (evt) => {
      currentDataUrl = evt.target.result;
      dataUrlTextarea.value = currentDataUrl;

      // Extract raw Base64 string after comma
      const commaIdx = currentDataUrl.indexOf(',');
      const rawB64 = commaIdx >= 0 ? currentDataUrl.substring(commaIdx + 1) : currentDataUrl;
      rawBase64Textarea.value = rawB64;

      if (file.type.startsWith('image/')) {
        imgPreview.src = currentDataUrl;
        imgPreview.style.display = 'block';
      } else {
        imgPreview.style.display = 'none';
      }

      previewCard.style.display = 'block';
      window.showToast(`Converted ${file.name} to Base64`, 'success');
    };
    reader.readAsDataURL(file);
  }

  btnCopyDataUrl?.addEventListener('click', () => {
    if (!dataUrlTextarea.value) return;
    navigator.clipboard.writeText(dataUrlTextarea.value);
    window.showToast('Data URL copied to clipboard!', 'success');
  });

  btnCopyRaw?.addEventListener('click', () => {
    if (!rawBase64Textarea.value) return;
    navigator.clipboard.writeText(rawBase64Textarea.value);
    window.showToast('Raw Base64 copied to clipboard!', 'success');
  });

  btnDownload?.addEventListener('click', () => {
    if (!currentDataUrl || !currentFile) return;
    const a = document.createElement('a');
    a.href = currentDataUrl;
    a.download = currentFile.name;
    a.click();
  });
}

// 3. URL Encoder / Decoder
function initUrlEncoder() {
  const input = document.getElementById('url-input');
  const output = document.getElementById('url-output');
  const btnEncode = document.getElementById('url-encode');
  const btnDecode = document.getElementById('url-decode');
  const btnSwap = document.getElementById('url-swap');
  const btnClear = document.getElementById('url-clear');
  const btnCopyInput = document.getElementById('url-input-copy');
  const btnCopyOutput = document.getElementById('url-output-copy');
  const liveToggle = document.getElementById('url-live');

  if (!input || !output) return;

  function performEncode() {
    const val = input.value;
    if (!val) { output.value = ''; return; }
    output.value = encodeURIComponent(val);
  }

  function performDecode() {
    const val = input.value;
    if (!val) { output.value = ''; return; }
    try {
      output.value = decodeURIComponent(val);
    } catch (e) {
      window.showToast('Malformed URL string', 'error');
    }
  }

  btnEncode?.addEventListener('click', performEncode);
  btnDecode?.addEventListener('click', performDecode);

  input.addEventListener('input', () => {
    if (liveToggle?.checked) performEncode();
  });

  btnSwap?.addEventListener('click', () => {
    const temp = input.value;
    input.value = output.value;
    output.value = temp;
  });

  btnClear?.addEventListener('click', () => {
    input.value = '';
    output.value = '';
  });

  btnCopyInput?.addEventListener('click', () => {
    if (input.value) {
      navigator.clipboard.writeText(input.value);
      window.showToast('URL input copied', 'success');
    }
  });

  btnCopyOutput?.addEventListener('click', () => {
    if (output.value) {
      navigator.clipboard.writeText(output.value);
      window.showToast('URL output copied', 'success');
    }
  });
}

// 4. HTML Entity Encoder / Decoder
function initHtmlEncoder() {
  const input = document.getElementById('html-input');
  const output = document.getElementById('html-output');
  const btnEncode = document.getElementById('html-encode');
  const btnDecode = document.getElementById('html-decode');
  const btnSwap = document.getElementById('html-swap');
  const btnClear = document.getElementById('html-clear');
  const btnCopyInput = document.getElementById('html-input-copy');
  const btnCopyOutput = document.getElementById('html-output-copy');
  const liveToggle = document.getElementById('html-live');

  if (!input || !output) return;

  function encodeHTML(str) {
    return str.replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function decodeHTML(str) {
    const textarea = document.createElement('textarea');
    textarea.innerHTML = str;
    return textarea.value;
  }

  function performEncode() {
    const val = input.value;
    if (!val) { output.value = ''; return; }
    output.value = encodeHTML(val);
  }

  function performDecode() {
    const val = input.value;
    if (!val) { output.value = ''; return; }
    output.value = decodeHTML(val);
  }

  btnEncode?.addEventListener('click', performEncode);
  btnDecode?.addEventListener('click', performDecode);

  input.addEventListener('input', () => {
    if (liveToggle?.checked) performEncode();
  });

  btnSwap?.addEventListener('click', () => {
    const temp = input.value;
    input.value = output.value;
    output.value = temp;
  });

  btnClear?.addEventListener('click', () => {
    input.value = '';
    output.value = '';
  });

  btnCopyInput?.addEventListener('click', () => {
    if (input.value) {
      navigator.clipboard.writeText(input.value);
      window.showToast('HTML input copied', 'success');
    }
  });

  btnCopyOutput?.addEventListener('click', () => {
    if (output.value) {
      navigator.clipboard.writeText(output.value);
      window.showToast('HTML output copied', 'success');
    }
  });
}

function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}
