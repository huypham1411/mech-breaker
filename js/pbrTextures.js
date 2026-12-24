import * as THREE from "three";

/**
 * High-contrast procedural PBR textures:
 * - Bump map: crisp recessed panel lines, armor seam cutouts, bolts, louvers
 * - Roughness map: satin painted armor plates vs matte recessed grooves
 */
export function createMechaPBRTextures() {
  const size = 512;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext("2d");

  bctx.fillStyle = "#8c8c8c";
  bctx.fillRect(0, 0, size, size);

  // Fine satin micro-grain
  for (let y = 0; y < size; y += 2) {
    const v = 138 + Math.floor((Math.random() - 0.5) * 10);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(0, y, size, 1);
  }

  // Subtle recessed armor sub-panels
  bctx.fillStyle = "#7a7a7a";
  bctx.fillRect(24, 24, 180, 96);
  bctx.fillRect(300, 180, 180, 140);

  const seam = (x1, y1, x2, y2, w = 2.5) => {
    bctx.strokeStyle = "#1c1c1c";
    bctx.lineWidth = w;
    bctx.beginPath();
    bctx.moveTo(x1, y1);
    bctx.lineTo(x2, y2);
    bctx.stroke();

    bctx.strokeStyle = "#c8c8c8";
    bctx.lineWidth = 1;
    bctx.beginPath();
    bctx.moveTo(x1 + 1, y1 + 1);
    bctx.lineTo(x2 + 1, y2 + 1);
    bctx.stroke();
  };

  // Asymmetric panel lines
  seam(0, 140, 210, 140);
  seam(210, 140, 250, 180);
  seam(250, 180, size, 180);
  seam(0, 360, 160, 360);
  seam(160, 360, 200, 320);
  seam(200, 320, size, 320);
  seam(220, 0, 220, 140);
  seam(340, 180, 340, 320);
  seam(120, 360, 120, size);

  // Recessed micro-vents
  for (let i = 0; i < 5; i++) {
    bctx.fillStyle = "#1e1e1e";
    bctx.fillRect(390, 36 + i * 14, 84, 6);
  }

  // Maintenance hatches & micro-screws
  const dots = [
    [16, 16], [204, 16], [16, 124], [204, 124],
    [264, 194], [326, 194], [356, 194], [496, 194],
    [16, 376], [104, 376], [136, 376], [496, 496],
  ];
  dots.forEach(([x, y]) => {
    bctx.fillStyle = "#222";
    bctx.beginPath();
    bctx.arc(x, y, 3.8, 0, Math.PI * 2);
    bctx.fill();
  });

  // Roughness map (satin panels + matte grooves)
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext("2d");

  rctx.fillStyle = "#6e6e6e";
  rctx.fillRect(0, 0, size, size);

  rctx.fillStyle = "#565656";
  rctx.fillRect(0, 0, 220, 140);
  rctx.fillStyle = "#848484";
  rctx.fillRect(340, 180, 172, 140);

  rctx.strokeStyle = "#e0e0e0";
  rctx.lineWidth = 3.5;
  rctx.beginPath();
  rctx.moveTo(0, 140); rctx.lineTo(210, 140); rctx.lineTo(250, 180); rctx.lineTo(size, 180);
  rctx.moveTo(0, 360); rctx.lineTo(160, 360); rctx.lineTo(200, 320); rctx.lineTo(size, 320);
  rctx.stroke();

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.2, 1.2);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1.2, 1.2);

  return { bumpMap, roughnessMap };
}
