/**
 * JWT Parser & Debugger Tool
 * Decodes, colorizes, inspects claims, and verifies HMAC signatures for JWTs client-side.
 */

// UTF-8 safe Base64Url Decoding
function base64UrlDecode(str) {
  try {
    let output = str.replace(/-/g, '+').replace(/_/g, '/');
    switch (output.length % 4) {
      case 0:
        break;
      case 2:
        output += '==';
        break;
      case 3:
        output += '=';
        break;
      default:
        throw new Error('Illegal base64url string!');
    }
    const raw = atob(output);
    const decoded = decodeURIComponent(
      raw
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return decoded;
  } catch (err) {
    // Fallback if decodeURIComponent fails on non-UTF8 sequences
    let output = str.replace(/-/g, '+').replace(/_/g, '/');
    while (output.length % 4) {
      output += '=';
    }
    return atob(output);
  }
}

// Convert Base64Url to Uint8Array for binary data comparison / crypto operations
function base64UrlToUint8Array(str) {
  let output = str.replace(/-/g, '+').replace(/_/g, '/');
  while (output.length % 4) {
    output += '=';
  }
  const raw = atob(output);
  const u8 = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    u8[i] = raw.charCodeAt(i);
  }
  return u8;
}

// Sample JWT Token with standard claims and HMAC-SHA256 signature
// Secret for sample: "secret"
const SAMPLE_JWT = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFsZXggRG9lIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNTE2MjM5MDIyLCJleHAiOjI1Mzc4OTIwMDB9.P8H5r9Xf99mvwgSvh3_B5eXG9jH7S_f9011_X1-Y3kM";

export function initJwt() {
  const inputEl = document.getElementById('jwt-input');
  const sampleBtn = document.getElementById('jwt-sample-btn');
  const clearBtn = document.getElementById('jwt-clear-btn');
  const secretInputEl = document.getElementById('jwt-secret-input');
  
  const tokenDisplayEl = document.getElementById('jwt-token-display');
  const headerOutputEl = document.getElementById('jwt-header-output');
  const payloadOutputEl = document.getElementById('jwt-payload-output');
  const signatureOutputEl = document.getElementById('jwt-signature-output');
  const claimsContainerEl = document.getElementById('jwt-claims-container');
  const statusBadgeEl = document.getElementById('jwt-status-badge');
  const sigStatusEl = document.getElementById('jwt-sig-status');

  const copyTokenBtn = document.getElementById('jwt-copy-token');
  const copyHeaderBtn = document.getElementById('jwt-copy-header');
  const copyPayloadBtn = document.getElementById('jwt-copy-payload');

  if (!inputEl) return;

  function parseJwt() {
    const rawJwt = inputEl.value.trim();
    
    // Clear display if input is empty
    if (!rawJwt) {
      if (tokenDisplayEl) tokenDisplayEl.innerHTML = '<span class="jwt-placeholder">Paste a JWT above to parse...</span>';
      if (headerOutputEl) headerOutputEl.textContent = 'Waiting for input...';
      if (payloadOutputEl) payloadOutputEl.textContent = 'Waiting for input...';
      if (signatureOutputEl) signatureOutputEl.textContent = 'Waiting for input...';
      if (claimsContainerEl) claimsContainerEl.innerHTML = '<div class="jwt-claim-empty">No claims to display</div>';
      if (statusBadgeEl) {
        statusBadgeEl.className = 'jwt-badge jwt-badge-neutral';
        statusBadgeEl.textContent = 'No Token';
      }
      if (sigStatusEl) {
        sigStatusEl.className = 'jwt-badge jwt-badge-neutral';
        sigStatusEl.textContent = 'Unverified';
      }
      return;
    }

    const parts = rawJwt.split('.');
    if (parts.length !== 3) {
      if (tokenDisplayEl) tokenDisplayEl.innerHTML = `<span class="jwt-error-text">Invalid JWT format. JWT must contain exactly 3 parts separated by dots (Header.Payload.Signature). Found ${parts.length} part(s).</span>`;
      if (headerOutputEl) headerOutputEl.textContent = 'Error parsing Header';
      if (payloadOutputEl) payloadOutputEl.textContent = 'Error parsing Payload';
      if (signatureOutputEl) signatureOutputEl.textContent = parts[2] || 'Missing signature';
      if (claimsContainerEl) claimsContainerEl.innerHTML = '<div class="jwt-claim-empty">Invalid token structure</div>';
      if (statusBadgeEl) {
        statusBadgeEl.className = 'jwt-badge jwt-badge-invalid';
        statusBadgeEl.textContent = 'Invalid Structure';
      }
      if (sigStatusEl) {
        sigStatusEl.className = 'jwt-badge jwt-badge-neutral';
        sigStatusEl.textContent = 'Unverified';
      }
      return;
    }

    const [headerB64, payloadB64, signatureB64] = parts;

    // Render Color-Coded Token Display
    if (tokenDisplayEl) {
      tokenDisplayEl.innerHTML = `
        <span class="jwt-part-header" title="Header">${escapeHtml(headerB64)}</span><span class="jwt-part-dot">.</span><span class="jwt-part-payload" title="Payload">${escapeHtml(payloadB64)}</span><span class="jwt-part-dot">.</span><span class="jwt-part-sig" title="Signature">${escapeHtml(signatureB64)}</span>
      `;
    }

    // Render Raw Signature
    if (signatureOutputEl) {
      signatureOutputEl.textContent = signatureB64;
    }

    let parsedHeader = null;
    let parsedPayload = null;

    // Decode Header
    try {
      const decodedHeaderStr = base64UrlDecode(headerB64);
      parsedHeader = JSON.parse(decodedHeaderStr);
      if (headerOutputEl) headerOutputEl.textContent = JSON.stringify(parsedHeader, null, 2);
    } catch (e) {
      if (headerOutputEl) headerOutputEl.textContent = `Error decoding Header: ${e.message}`;
    }

    // Decode Payload
    try {
      const decodedPayloadStr = base64UrlDecode(payloadB64);
      parsedPayload = JSON.parse(decodedPayloadStr);
      if (payloadOutputEl) payloadOutputEl.textContent = JSON.stringify(parsedPayload, null, 2);
    } catch (e) {
      if (payloadOutputEl) payloadOutputEl.textContent = `Error decoding Payload: ${e.message}`;
    }

    // Evaluate Claims & Expiration Status
    evaluateClaims(parsedPayload, statusBadgeEl, claimsContainerEl);

    // Verify Signature if Secret provided or Algorithm supported
    verifySignature(parsedHeader, `${headerB64}.${payloadB64}`, signatureB64, secretInputEl ? secretInputEl.value : '', sigStatusEl);
  }

  function evaluateClaims(payload, badgeEl, containerEl) {
    if (!payload || typeof payload !== 'object') {
      if (badgeEl) {
        badgeEl.className = 'jwt-badge jwt-badge-invalid';
        badgeEl.textContent = 'Malformed Payload';
      }
      if (containerEl) containerEl.innerHTML = '<div class="jwt-claim-empty">Payload is not valid JSON</div>';
      return;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    let isExpired = false;
    let isNotYetValid = false;
    let expText = null;

    const claimsList = [];

    // Check exp
    if ('exp' in payload && typeof payload.exp === 'number') {
      const expDate = new Date(payload.exp * 1000);
      const diffSec = payload.exp - nowSec;
      if (diffSec < 0) {
        isExpired = true;
        expText = `Expired ${formatTimeDistance(Math.abs(diffSec))} ago`;
      } else {
        expText = `Expires in ${formatTimeDistance(diffSec)}`;
      }

      claimsList.push({
        name: 'exp (Expiration Time)',
        value: `${payload.exp} (${expDate.toLocaleString()})`,
        status: isExpired ? 'expired' : 'valid',
        detail: expText
      });
    }

    // Check iat
    if ('iat' in payload && typeof payload.iat === 'number') {
      const iatDate = new Date(payload.iat * 1000);
      const diffSec = nowSec - payload.iat;
      const iatText = diffSec >= 0 ? `Issued ${formatTimeDistance(diffSec)} ago` : `Issued in ${formatTimeDistance(Math.abs(diffSec))}`;
      
      claimsList.push({
        name: 'iat (Issued At)',
        value: `${payload.iat} (${iatDate.toLocaleString()})`,
        status: 'info',
        detail: iatText
      });
    }

    // Check nbf
    if ('nbf' in payload && typeof payload.nbf === 'number') {
      const nbfDate = new Date(payload.nbf * 1000);
      const diffSec = payload.nbf - nowSec;
      if (diffSec > 0) {
        isNotYetValid = true;
      }
      claimsList.push({
        name: 'nbf (Not Before)',
        value: `${payload.nbf} (${nbfDate.toLocaleString()})`,
        status: isNotYetValid ? 'warning' : 'valid',
        detail: isNotYetValid ? `Active in ${formatTimeDistance(diffSec)}` : `Active since ${formatTimeDistance(Math.abs(diffSec))} ago`
      });
    }

    // Standard metadata claims
    ['iss', 'sub', 'aud', 'jti'].forEach(claimKey => {
      if (claimKey in payload) {
        const claimNames = {
          iss: 'iss (Issuer)',
          sub: 'sub (Subject)',
          aud: 'aud (Audience)',
          jti: 'jti (JWT ID)'
        };
        claimsList.push({
          name: claimNames[claimKey] || claimKey,
          value: typeof payload[claimKey] === 'object' ? JSON.stringify(payload[claimKey]) : String(payload[claimKey]),
          status: 'info',
          detail: null
        });
      }
    });

    // Update Overall Token Status Badge
    if (badgeEl) {
      if (isExpired) {
        badgeEl.className = 'jwt-badge jwt-badge-invalid';
        badgeEl.textContent = 'Token Expired';
      } else if (isNotYetValid) {
        badgeEl.className = 'jwt-badge jwt-badge-warning';
        badgeEl.textContent = 'Not Yet Active';
      } else if ('exp' in payload) {
        badgeEl.className = 'jwt-badge jwt-badge-valid';
        badgeEl.textContent = 'Token Active';
      } else {
        badgeEl.className = 'jwt-badge jwt-badge-neutral';
        badgeEl.textContent = 'No Expiration Set';
      }
    }

    // Render Claims Table/List
    if (containerEl) {
      if (claimsList.length === 0) {
        containerEl.innerHTML = '<div class="jwt-claim-empty">No standard claims found (exp, iat, sub, iss, etc.)</div>';
      } else {
        containerEl.innerHTML = claimsList.map(c => `
          <div class="jwt-claim-item jwt-claim-${c.status}">
            <div class="jwt-claim-header">
              <span class="jwt-claim-name">${escapeHtml(c.name)}</span>
              ${c.detail ? `<span class="jwt-claim-detail">${escapeHtml(c.detail)}</span>` : ''}
            </div>
            <div class="jwt-claim-val">${escapeHtml(c.value)}</div>
          </div>
        `).join('');
      }
    }
  }

  async function verifySignature(header, headerAndPayloadStr, signatureB64, secret, sigStatusEl) {
    if (!sigStatusEl) return;

    if (!header || !header.alg) {
      sigStatusEl.className = 'jwt-badge jwt-badge-neutral';
      sigStatusEl.textContent = 'Unverified (Missing alg)';
      return;
    }

    const alg = header.alg.toUpperCase();

    if (alg === 'NONE') {
      sigStatusEl.className = 'jwt-badge jwt-badge-warning';
      sigStatusEl.textContent = 'Algorithm is "none"';
      return;
    }

    if (!alg.startsWith('HS')) {
      sigStatusEl.className = 'jwt-badge jwt-badge-neutral';
      sigStatusEl.textContent = `Unsupported Verification (${header.alg})`;
      return;
    }

    if (!secret) {
      sigStatusEl.className = 'jwt-badge jwt-badge-neutral';
      sigStatusEl.textContent = 'Enter secret to verify';
      return;
    }

    // HMAC Verification via Web Crypto API
    const hashMap = {
      'HS256': 'SHA-256',
      'HS384': 'SHA-384',
      'HS512': 'SHA-512'
    };

    const hashName = hashMap[alg];
    if (!hashName) {
      sigStatusEl.className = 'jwt-badge jwt-badge-neutral';
      sigStatusEl.textContent = `Unsupported Alg (${alg})`;
      return;
    }

    try {
      const encoder = new TextEncoder();
      const secretData = encoder.encode(secret);
      const key = await window.crypto.subtle.importKey(
        'raw',
        secretData,
        { name: 'HMAC', hash: { name: hashName } },
        false,
        ['verify']
      );

      const signatureBytes = base64UrlToUint8Array(signatureB64);
      const tokenData = encoder.encode(headerAndPayloadStr);

      const isValid = await window.crypto.subtle.verify(
        'HMAC',
        key,
        signatureBytes,
        tokenData
      );

      if (isValid) {
        sigStatusEl.className = 'jwt-badge jwt-badge-valid';
        sigStatusEl.textContent = 'Signature Verified';
      } else {
        sigStatusEl.className = 'jwt-badge jwt-badge-invalid';
        sigStatusEl.textContent = 'Invalid Signature';
      }
    } catch (err) {
      sigStatusEl.className = 'jwt-badge jwt-badge-invalid';
      sigStatusEl.textContent = 'Verification Failed';
    }
  }

  // Event Listeners
  inputEl.addEventListener('input', parseJwt);
  if (secretInputEl) {
    secretInputEl.addEventListener('input', parseJwt);
  }

  if (sampleBtn) {
    sampleBtn.addEventListener('click', () => {
      inputEl.value = SAMPLE_JWT;
      if (secretInputEl) secretInputEl.value = 'secret';
      parseJwt();
      if (window.showToast) window.showToast('Sample JWT loaded (Secret: "secret")', 'success');
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      inputEl.value = '';
      if (secretInputEl) secretInputEl.value = '';
      parseJwt();
      if (window.showToast) window.showToast('Cleared input', 'info');
    });
  }

  // Copy Buttons
  if (copyTokenBtn) {
    copyTokenBtn.addEventListener('click', () => {
      if (!inputEl.value.trim()) return;
      navigator.clipboard.writeText(inputEl.value.trim());
      if (window.showToast) window.showToast('Copied raw token to clipboard!', 'success');
    });
  }

  if (copyHeaderBtn) {
    copyHeaderBtn.addEventListener('click', () => {
      if (!headerOutputEl || !headerOutputEl.textContent) return;
      navigator.clipboard.writeText(headerOutputEl.textContent);
      if (window.showToast) window.showToast('Copied header to clipboard!', 'success');
    });
  }

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener('click', () => {
      if (!payloadOutputEl || !payloadOutputEl.textContent) return;
      navigator.clipboard.writeText(payloadOutputEl.textContent);
      if (window.showToast) window.showToast('Copied payload to clipboard!', 'success');
    });
  }

  // Initialize parsing on load if input has default text
  parseJwt();
}

// Helpers
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatTimeDistance(seconds) {
  if (seconds < 60) return `${Math.floor(seconds)} seconds`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins} minute${mins > 1 ? 's' : ''}`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''}`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''}`;
}
