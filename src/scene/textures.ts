import * as THREE from 'three';

export function createGiftTagTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 300;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Crisp warm cotton paper
    ctx.fillStyle = '#FAF5EC';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle paper texture
    ctx.fillStyle = 'rgba(150, 132, 110, 0.05)';
    for (let i = 0; i < 600; i += 1) {
      const x = (i * 73) % canvas.width;
      const y = (i * 137) % canvas.height;
      ctx.fillRect(x, y, 2, 2);
    }

    // Crisp inner border
    ctx.strokeStyle = '#C9B599';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

    // Eyelet hole on left side
    ctx.beginPath();
    ctx.arc(52, canvas.height / 2, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#E4D8C5';
    ctx.fill();
    ctx.strokeStyle = '#B89E7A';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Recipient: José Gabriel
    ctx.fillStyle = '#26231F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 600 72px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('José Gabriel', canvas.width / 2 + 22, canvas.height / 2 - 22);

    // Sender: de Carol (with C)
    ctx.fillStyle = '#6A6156';
    ctx.font = 'italic 500 46px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('de Carol', canvas.width / 2 + 22, canvas.height / 2 + 44);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(32, 42, 36, 0.30)');
    grad.addColorStop(0.45, 'rgba(32, 42, 36, 0.13)');
    grad.addColorStop(1, 'rgba(32, 42, 36, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
