// Image Resizer & Converter Tool Implementation

export function initImageResizer() {
  const dropzone = document.getElementById('img-dropzone');
  const fileInput = document.getElementById('img-file-picker');
  const workspace = document.getElementById('img-workspace');

  // Input & Info elements
  const origPreview = document.getElementById('img-orig-preview');
  const origName = document.getElementById('img-orig-name');
  const origDimensions = document.getElementById('img-orig-dimensions');
  const origSize = document.getElementById('img-orig-size');
  const origType = document.getElementById('img-orig-type');

  // Settings
  const widthInput = document.getElementById('img-width');
  const heightInput = document.getElementById('img-height');
  const aspectLock = document.getElementById('img-aspect-lock');
  const formatSelect = document.getElementById('img-format');
  const qualitySlider = document.getElementById('img-quality');
  const qualityVal = document.getElementById('img-quality-val');
  const qualityGroup = document.getElementById('img-quality-group');

  // Presets
  const presetBtns = document.querySelectorAll('.img-preset-btn');

  // Output elements
  const outputPreview = document.getElementById('img-out-preview');
  const outDimensions = document.getElementById('img-out-dimensions');
  const outSize = document.getElementById('img-out-size');
  const outSavedBadge = document.getElementById('img-out-saved');
  const btnDownload = document.getElementById('img-download');

  if (!dropzone || !fileInput) return;

  let loadedImg = null;
  let originalFile = null;
  let originalWidth = 0;
  let originalHeight = 0;
  let aspectRatio = 1;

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
      loadImage(e.dataTransfer.files[0]);
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length) {
      loadImage(e.target.files[0]);
    }
  });

  function loadImage(file) {
    if (!file.type.startsWith('image/')) {
      window.showToast('Please select a valid image file', 'error');
      return;
    }

    originalFile = file;
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        loadedImg = img;
        originalWidth = img.width;
        originalHeight = img.height;
        aspectRatio = originalWidth / originalHeight;

        // Display Original Info
        origPreview.src = e.target.result;
        origName.textContent = file.name;
        origDimensions.textContent = `${originalWidth} × ${originalHeight} px`;
        origSize.textContent = formatBytes(file.size);
        origType.textContent = file.type.split('/')[1]?.toUpperCase() || 'IMAGE';

        // Set default controls
        widthInput.value = originalWidth;
        heightInput.value = originalHeight;

        workspace.style.display = 'grid';
        processImage();
        window.showToast(`Loaded ${file.name}`, 'success');
      };
      img.src = e.target.result;
    };

    reader.readAsDataURL(file);
  }

  // Dimension Change Handling with Aspect Ratio Lock
  widthInput?.addEventListener('input', () => {
    if (!loadedImg) return;
    let w = parseInt(widthInput.value) || 0;
    if (w <= 0) return;
    if (aspectLock?.checked) {
      heightInput.value = Math.round(w / aspectRatio);
    }
    processImage();
  });

  heightInput?.addEventListener('input', () => {
    if (!loadedImg) return;
    let h = parseInt(heightInput.value) || 0;
    if (h <= 0) return;
    if (aspectLock?.checked) {
      widthInput.value = Math.round(h * aspectRatio);
    }
    processImage();
  });

  // Quality slider listener
  qualitySlider?.addEventListener('input', () => {
    if (qualityVal) qualityVal.textContent = `${qualitySlider.value}%`;
    processImage();
  });

  // Format selection listener
  formatSelect?.addEventListener('change', () => {
    const isLossy = formatSelect.value === 'image/jpeg' || formatSelect.value === 'image/webp';
    if (qualityGroup) {
      qualityGroup.style.opacity = isLossy ? '1' : '0.5';
      qualityGroup.style.pointerEvents = isLossy ? 'auto' : 'none';
    }
    processImage();
  });

  // Presets click handling
  presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (!loadedImg) return;
      const scale = btn.getAttribute('data-scale');
      const fixedW = btn.getAttribute('data-width');
      const fixedH = btn.getAttribute('data-height');

      if (scale) {
        const factor = parseFloat(scale);
        widthInput.value = Math.round(originalWidth * factor);
        heightInput.value = Math.round(originalHeight * factor);
      } else if (fixedW && fixedH) {
        widthInput.value = fixedW;
        heightInput.value = fixedH;
      }
      processImage();
    });
  });

  let currentBlob = null;
  let currentBlobUrl = '';

  function processImage() {
    if (!loadedImg) return;

    const targetW = Math.max(1, parseInt(widthInput.value) || originalWidth);
    const targetH = Math.max(1, parseInt(heightInput.value) || originalHeight);
    const mimeType = formatSelect?.value || 'image/png';
    const quality = (parseInt(qualitySlider?.value) || 90) / 100;

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // If JPEG output, fill white background for transparency
    if (mimeType === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
    }

    ctx.drawImage(loadedImg, 0, 0, targetW, targetH);

    canvas.toBlob((blob) => {
      if (!blob) return;

      currentBlob = blob;
      if (currentBlobUrl) URL.revokeObjectURL(currentBlobUrl);
      currentBlobUrl = URL.createObjectURL(blob);

      outputPreview.src = currentBlobUrl;
      outDimensions.textContent = `${targetW} × ${targetH} px`;
      outSize.textContent = formatBytes(blob.size);

      // Savings calculation badge
      const diff = originalFile.size - blob.size;
      const percent = Math.round((diff / originalFile.size) * 100);

      if (diff > 0) {
        outSavedBadge.textContent = `${percent}% Smaller`;
        outSavedBadge.className = 'badge badge-success';
      } else if (diff < 0) {
        outSavedBadge.textContent = `${Math.abs(percent)}% Larger`;
        outSavedBadge.className = 'badge badge-warning';
      } else {
        outSavedBadge.textContent = 'Same Size';
        outSavedBadge.className = 'badge badge-info';
      }
    }, mimeType, quality);
  }

  btnDownload?.addEventListener('click', () => {
    if (!currentBlobUrl || !originalFile) return;

    const extMap = {
      'image/png': '.png',
      'image/jpeg': '.jpg',
      'image/webp': '.webp'
    };
    const mimeType = formatSelect?.value || 'image/png';
    const ext = extMap[mimeType] || '.png';

    const baseName = originalFile.name.substring(0, originalFile.name.lastIndexOf('.')) || originalFile.name;
    const downloadName = `${baseName}_resized_${widthInput.value}x${heightInput.value}${ext}`;

    const a = document.createElement('a');
    a.href = currentBlobUrl;
    a.download = downloadName;
    a.click();
    window.showToast(`Downloaded ${downloadName}`, 'success');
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
