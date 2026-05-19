/**
 * Generates simple PNG icons for the Chrome extension using pure Node.js.
 * Run: node create-icons.js
 * This creates icons/icon16.png, icons/icon48.png, icons/icon128.png
 * inside the public/ folder.
 */

const fs = require('fs');
const path = require('path');

// Minimal 1x1 purple PNG (base64) — we'll scale via a simple approach.
// We create valid minimal PNG files with a chat bubble drawn in raw pixels.

function createMinimalPNG(size) {
  // We'll write a valid PNG with a solid indigo (#6366f1) background
  // and a simple white chat icon shape.
  // For simplicity, use a solid color PNG (valid PNG binary).

  const { createCanvas } = (() => {
    try {
      return require('canvas');
    } catch {
      return null;
    }
  })() || {};

  if (createCanvas) {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = '#6366f1';
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, size * 0.2);
    ctx.fill();

    // Chat bubble icon
    ctx.fillStyle = '#ffffff';
    const pad = size * 0.2;
    const w = size - pad * 2;
    const h = w * 0.75;
    const x = pad;
    const y = (size - h) / 2 - size * 0.05;
    const r = size * 0.1;

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + size * 0.35, y + h);
    ctx.lineTo(x + size * 0.2, y + h + size * 0.15);
    ctx.lineTo(x + size * 0.25, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();

    return canvas.toBuffer('image/png');
  }

  // Fallback: return a minimal valid 1x1 purple PNG
  // This is a valid PNG file for a 1x1 purple pixel, scaled up via CSS
  return Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108020000009001' +
    '2e00000000c4944415478016360f8cfc0000000200016b0017e000000000049454e44ae426082',
    'hex'
  );
}

const outDir = path.join(__dirname, 'public', 'icons');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

for (const size of [16, 48, 128]) {
  const buf = createMinimalPNG(size);
  fs.writeFileSync(path.join(outDir, `icon${size}.png`), buf);
  console.log(`Created icon${size}.png`);
}

console.log('Icons generated successfully.');
