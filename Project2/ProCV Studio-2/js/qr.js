const BLOCKS_L = {
  1: [{ count: 1, total: 26, data: 19 }],
  2: [{ count: 1, total: 44, data: 34 }],
  3: [{ count: 1, total: 70, data: 55 }],
  4: [{ count: 1, total: 100, data: 80 }],
  5: [{ count: 1, total: 134, data: 108 }],
  6: [{ count: 2, total: 86, data: 68 }],
  7: [{ count: 2, total: 98, data: 78 }],
  8: [{ count: 2, total: 121, data: 97 }],
  9: [{ count: 2, total: 146, data: 116 }]
};
const ALIGNMENT_POSITIONS = {
  1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30],
  6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46]
};
export const QR_MAX_BYTES = 230;

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let value = 1, index = 0; index < 255; index++) {
  EXP[index] = value;
  LOG[value] = index;
  value <<= 1;
  if (value & 0x100) value ^= 0x11d;
}
for (let index = 255; index < EXP.length; index++) EXP[index] = EXP[index - 255];

function multiply(left, right) {
  if (!left || !right) return 0;
  return EXP[LOG[left] + LOG[right]];
}

function makeGenerator(degree) {
  let polynomial = [1];
  for (let index = 0; index < degree; index++) {
    const next = new Array(polynomial.length + 1).fill(0);
    polynomial.forEach((coefficient, position) => {
      next[position] ^= coefficient;
      next[position + 1] ^= multiply(coefficient, EXP[index]);
    });
    polynomial = next;
  }
  return polynomial;
}

function errorCorrection(data, count) {
  const generator = makeGenerator(count);
  const remainder = [...data, ...new Array(count).fill(0)];
  for (let index = 0; index < data.length; index++) {
    const factor = remainder[index];
    if (!factor) continue;
    for (let offset = 0; offset < generator.length; offset++) {
      remainder[index + offset] ^= multiply(generator[offset], factor);
    }
  }
  return remainder.slice(data.length);
}

function appendBits(bits, value, width) {
  for (let bit = width - 1; bit >= 0; bit--) bits.push((value >>> bit) & 1);
}

function makeCodewords(bytes, version) {
  const blocks = BLOCKS_L[version];
  const dataLength = blocks.reduce((sum, block) => sum + block.count * block.data, 0);
  const bits = [];
  appendBits(bits, 0b0100, 4);
  appendBits(bits, bytes.length, 8);
  for (const byte of bytes) appendBits(bits, byte, 8);
  const capacity = dataLength * 8;
  for (let i = 0; i < Math.min(4, capacity - bits.length); i++) bits.push(0);
  while (bits.length % 8) bits.push(0);

  const data = [];
  for (let index = 0; index < bits.length; index += 8) {
    data.push(bits.slice(index, index + 8).reduce((value, bit) => (value << 1) | bit, 0));
  }
  for (let pad = 0; data.length < dataLength; pad++) data.push(pad % 2 ? 0x11 : 0xec);

  const dataBlocks = [];
  const eccBlocks = [];
  let offset = 0;
  for (const block of blocks) {
    for (let count = 0; count < block.count; count++) {
      const blockData = data.slice(offset, offset + block.data);
      offset += block.data;
      dataBlocks.push(blockData);
      eccBlocks.push(errorCorrection(blockData, block.total - block.data));
    }
  }
  const interleaved = [];
  const maxDataLength = Math.max(...dataBlocks.map(block => block.length));
  for (let index = 0; index < maxDataLength; index++) {
    dataBlocks.forEach(block => { if (index < block.length) interleaved.push(block[index]); });
  }
  const maxEccLength = Math.max(...eccBlocks.map(block => block.length));
  for (let index = 0; index < maxEccLength; index++) {
    eccBlocks.forEach(block => { if (index < block.length) interleaved.push(block[index]); });
  }
  return interleaved;
}

function bchRemainder(value, polynomial) {
  let remainder = value;
  const polynomialDegree = 31 - Math.clz32(polynomial);
  while (remainder && 31 - Math.clz32(remainder) >= polynomialDegree) {
    remainder ^= polynomial << (31 - Math.clz32(remainder) - polynomialDegree);
  }
  return remainder;
}

function drawFinder(matrix, top, left) {
  const size = matrix.length;
  for (let row = -1; row <= 7; row++) {
    for (let col = -1; col <= 7; col++) {
      const y = top + row;
      const x = left + col;
      if (y < 0 || y >= size || x < 0 || x >= size) continue;
      const inside = row >= 0 && row <= 6 && col >= 0 && col <= 6;
      const dark = inside && (row === 0 || row === 6 || col === 0 || col === 6 || (row >= 2 && row <= 4 && col >= 2 && col <= 4));
      matrix[y][x] = dark ? 1 : 0;
    }
  }
}

function drawAlignment(matrix, centerRow, centerCol) {
  for (let row = -2; row <= 2; row++) {
    for (let col = -2; col <= 2; col++) {
      matrix[centerRow + row][centerCol + col] = Math.max(Math.abs(row), Math.abs(col)) !== 1 ? 1 : 0;
    }
  }
}

function drawFormat(matrix, maskPattern) {
  const size = matrix.length;
  const formatData = (1 << 3) | maskPattern;
  const formatBits = ((formatData << 10) | bchRemainder(formatData << 10, 0x537)) ^ 0x5412;
  for (let index = 0; index < 15; index++) {
    const dark = (formatBits >>> index) & 1;
    const first = index < 6 ? [index, 8] : index < 8 ? [index + 1, 8] : [size - 15 + index, 8];
    const second = index < 8 ? [8, size - index - 1] : index < 9 ? [8, 15 - index] : [8, 15 - index - 1];
    matrix[first[0]][first[1]] = dark;
    matrix[second[0]][second[1]] = dark;
  }
  matrix[size - 8][8] = 1;
}

function drawVersion(matrix, version) {
  if (version < 7) return;
  const size = matrix.length;
  const bits = (version << 12) | bchRemainder(version << 12, 0x1f25);
  for (let index = 0; index < 18; index++) {
    const dark = (bits >>> index) & 1;
    const row = Math.floor(index / 3);
    const col = index % 3 + size - 11;
    matrix[row][col] = dark;
    matrix[col][row] = dark;
  }
}

function makeMatrix(codewords, version) {
  const size = 17 + version * 4;
  const matrix = Array.from({ length: size }, () => new Array(size).fill(null));
  drawFinder(matrix, 0, 0);
  drawFinder(matrix, size - 7, 0);
  drawFinder(matrix, 0, size - 7);
  const alignments = ALIGNMENT_POSITIONS[version];
  for (let row = 0; row < alignments.length; row++) {
    for (let col = 0; col < alignments.length; col++) {
      if (matrix[alignments[row]][alignments[col]] === null) drawAlignment(matrix, alignments[row], alignments[col]);
    }
  }
  for (let index = 8; index < size - 8; index++) {
    if (matrix[index][6] === null) matrix[index][6] = index % 2 === 0 ? 1 : 0;
    if (matrix[6][index] === null) matrix[6][index] = index % 2 === 0 ? 1 : 0;
  }
  drawFormat(matrix, 0);
  drawVersion(matrix, version);

  const dataBits = codewords.flatMap(byte => Array.from({ length: 8 }, (_, bit) => (byte >>> (7 - bit)) & 1));
  let bitIndex = 0;
  let upward = true;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right--;
    for (let rowOffset = 0; rowOffset < size; rowOffset++) {
      const row = upward ? size - 1 - rowOffset : rowOffset;
      for (let colOffset = 0; colOffset < 2; colOffset++) {
        const col = right - colOffset;
        if (matrix[row][col] !== null) continue;
        const bit = bitIndex < dataBits.length ? dataBits[bitIndex++] : 0;
        matrix[row][col] = (row + col) % 2 === 0 ? bit ^ 1 : bit;
      }
    }
    upward = !upward;
  }
  drawFormat(matrix, 0);
  drawVersion(matrix, version);
  return matrix;
}

export function normalizeQrUrl(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url;
  try {
    url = new URL(candidate);
  } catch {
    throw new TypeError("Enter a valid website URL.");
  }
  if (!["http:", "https:"].includes(url.protocol) || !url.hostname.includes(".")) {
    throw new TypeError("Enter a valid HTTP or HTTPS website URL.");
  }
  return url.href;
}

export function createQrSvg(value) {
  const url = normalizeQrUrl(value);
  if (!url) return "";
  const bytes = [...new TextEncoder().encode(url)];
  if (bytes.length > QR_MAX_BYTES) {
    throw new RangeError(`QR links can contain up to ${QR_MAX_BYTES} UTF-8 bytes.`);
  }
  const version = Object.keys(BLOCKS_L).map(Number).find(candidate => {
    const dataLength = BLOCKS_L[candidate].reduce((sum, block) => sum + block.count * block.data, 0);
    return 12 + bytes.length * 8 <= dataLength * 8;
  });
  if (!version) throw new RangeError("QR link is too long.");

  const matrix = makeMatrix(makeCodewords(bytes, version), version);
  const quietZone = 4;
  const viewSize = matrix.length + quietZone * 2;
  let path = "";
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) path += `M${x + quietZone},${y + quietZone}h1v1h-1z`;
  }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewSize} ${viewSize}" role="img" aria-label="QR code for portfolio link" shape-rendering="crispEdges"><rect width="${viewSize}" height="${viewSize}" fill="#fff"/><path d="${path}" fill="#17233c"/></svg>`;
}
