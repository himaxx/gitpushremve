/**
 * classical-cv.ts
 * Implements pixel manipulation logic for inpainting and cloning.
 * NO generative AI. Pure math/pixel logic.
 */

/**
 * Fast Inpaint using an "Onion Peel" / Iterative Boundary Filling approach.
 * This ensures that original pixels inside the mask are NEVER used, 
 * completely removing watermarks rather than just blurring them.
 */
export const fastInpaint = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  maskData: Uint8ClampedArray
) => {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // Grid state: 0 = KNOWN (Valid Source), 1 = UNKNOWN (Target), 2 = QUEUED (Processing)
  const grid = new Uint8Array(width * height);
  let queue: number[] = [];
  
  // 8-way connectivity for smoother propagation
  const offsets = [
    { dx: 0, dy: -1 }, { dx: 0, dy: 1 },
    { dx: -1, dy: 0 }, { dx: 1, dy: 0 },
    { dx: -1, dy: -1 }, { dx: 1, dy: -1 },
    { dx: -1, dy: 1 }, { dx: 1, dy: 1 }
  ];

  let hasWork = false;

  // 1. Initialization Phase
  // Map mask pixels to Grid and Queue initial boundary
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      // Check Red channel of mask
      if (maskData[idx * 4] > 10) { 
        grid[idx] = 1; // UNKNOWN
        hasWork = true;
      } else {
        grid[idx] = 0; // KNOWN
      }
    }
  }

  if (!hasWork) return;

  // 2. Identify Initial Boundary
  // Find UNKNOWN pixels that have at least one KNOWN neighbor
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (grid[idx] === 1) {
        let hasKnownNeighbor = false;
        for (const { dx, dy } of offsets) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            const nIdx = ny * width + nx;
            if (grid[nIdx] === 0) {
              hasKnownNeighbor = true;
              break;
            }
          }
        }
        if (hasKnownNeighbor) {
          grid[idx] = 2; // Mark as QUEUED
          queue.push(idx);
        }
      }
    }
  }

  // 3. Iterative Propagation
  // Process layer by layer (Onion Peel)
  while (queue.length > 0) {
    const nextQueue: number[] = [];
    
    for (const idx of queue) {
      const x = idx % width;
      const y = Math.floor(idx / width);
      
      let rSum = 0, gSum = 0, bSum = 0, count = 0;

      // Sample only KNOWN neighbors
      for (const { dx, dy } of offsets) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          const nIdx = ny * width + nx;
          if (grid[nIdx] === 0) { 
             const pIdx = nIdx * 4;
             rSum += data[pIdx];
             gSum += data[pIdx + 1];
             bSum += data[pIdx + 2];
             count++;
          }
        }
      }

      // Fill pixel
      if (count > 0) {
        const pIdx = idx * 4;
        data[pIdx] = rSum / count;
        data[pIdx + 1] = gSum / count;
        data[pIdx + 2] = bSum / count;
        data[pIdx + 3] = 255;
        
        // Mark as KNOWN immediately so it can support its inner neighbors in the next batch
        // Note: For stricter "Level Set" accuracy we would defer this, but for inpainting, 
        // using the newly filled pixel helps propagate gradients better.
        grid[idx] = 0; 
        
        // Check neighbors to add to next layer
        for (const { dx, dy } of offsets) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                const nIdx = ny * width + nx;
                if (grid[nIdx] === 1) { // If UNKNOWN and not yet queued
                    grid[nIdx] = 2; // Mark QUEUED
                    nextQueue.push(nIdx);
                }
            }
        }
      } else {
        // If isolated (shouldn't happen with correct boundary logic), retry next pass
        nextQueue.push(idx);
      }
    }
    
    queue = nextQueue;
  }
  
  // 4. Texture Synthesis / Noise Injection
  // Add noise to the healed area to mimic natural image grain and hide the blur
  for (let i = 0; i < width * height; i++) {
    // Check original mask to identify healed regions
    if (maskData[i * 4] > 10) {
       const pIdx = i * 4;
       // Simple noise
       const noise = (Math.random() - 0.5) * 20;
       
       data[pIdx] = Math.max(0, Math.min(255, data[pIdx] + noise));
       data[pIdx+1] = Math.max(0, Math.min(255, data[pIdx+1] + noise));
       data[pIdx+2] = Math.max(0, Math.min(255, data[pIdx+2] + noise));
    }
  }

  ctx.putImageData(imgData, 0, 0);
};

export const getFeatheredBrush = (size: number, hardness: number) => {
  // Create an offscreen canvas for the brush tip
  const brushCanvas = document.createElement('canvas');
  brushCanvas.width = size;
  brushCanvas.height = size;
  const ctx = brushCanvas.getContext('2d');
  if (!ctx) return brushCanvas;

  const center = size / 2;
  const radius = size / 2;
  
  const gradient = ctx.createRadialGradient(center, center, radius * hardness, center, center, radius);
  gradient.addColorStop(0, 'rgba(0,0,0,1)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.fill();

  return brushCanvas;
};