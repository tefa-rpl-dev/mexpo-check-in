/**
 * Minimal QR Code encoder (Mode: Byte, ECC: M, Versions 1-10)
 * Generates a boolean matrix suitable for canvas rendering.
 * No external dependencies.
 */

// Galois-field tables for GF(256) with polynomial 0x11d
const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)
;(() => {
  let x = 1
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x = x << 1
    if (x >= 256) x ^= 0x11d
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255]
  }
})()

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return GF_EXP[GF_LOG[a] + GF_LOG[b]]
}

function polyMul(a: number[], b: number[]): number[] {
  const result = new Array(a.length + b.length - 1).fill(0)
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      result[i + j] ^= gfMul(a[i], b[j])
    }
  }
  return result
}

function rsEncode(data: number[], eccCount: number): number[] {
  let gen = [1]
  for (let i = 0; i < eccCount; i++) {
    gen = polyMul(gen, [1, GF_EXP[i]])
  }
  const msg = [...data, ...new Array(eccCount).fill(0)]
  for (let i = 0; i < data.length; i++) {
    const coef = msg[i]
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        msg[i + j] ^= gfMul(gen[j], coef)
      }
    }
  }
  return msg.slice(data.length)
}

// Version info: [version, size, dataCodewords(M), eccPerBlock(M), numBlocks(M)]
const VERSION_TABLE: [number, number, number, number, number, number][] = [
  // [ver, size, totalDataCW, eccPerBlock, numBlocksG1, numBlocksG2?]
  [1, 21, 16, 10, 1, 0],
  [2, 25, 28, 16, 1, 0],
  [3, 29, 44, 26, 1, 0],
  [4, 33, 64, 18, 2, 0],
  [5, 37, 86, 24, 2, 0],
  [6, 41, 108, 16, 4, 0],
  [7, 45, 124, 18, 4, 0],
  [8, 49, 152, 22, 4, 1],
  [9, 53, 180, 22, 3, 3],
  [10, 57, 213, 26, 4, 3],
]

// Actual total codewords per version (data + ecc)
const TOTAL_CW = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346]

// Alignment pattern locations
const ALIGN_POS: number[][] = [
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 52],
]

function selectVersion(byteLen: number): number {
  for (let i = 0; i < VERSION_TABLE.length; i++) {
    // Mode indicator(4) + char count indicator(8 for byte mode v1-9, 16 for v10+)
    const cciBits = i < 9 ? 8 : 16
    const dataBits = VERSION_TABLE[i][2] * 8
    const needed = 4 + cciBits + byteLen * 8
    if (needed <= dataBits) return i + 1
  }
  throw new Error("Data too long for QR code (max version 10)")
}

function createMatrix(size: number): boolean[][] {
  return Array.from({ length: size }, () => new Array(size).fill(false))
}

function setModule(matrix: boolean[][], row: number, col: number, val: boolean) {
  if (row >= 0 && row < matrix.length && col >= 0 && col < matrix.length) {
    matrix[row][col] = val
  }
}

function placeFinderPattern(matrix: boolean[][], reserved: boolean[][], row: number, col: number) {
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const rr = row + r
      const cc = col + c
      if (rr < 0 || rr >= matrix.length || cc < 0 || cc >= matrix.length) continue
      const inOuter = r === 0 || r === 6 || c === 0 || c === 6
      const inInner = r >= 2 && r <= 4 && c >= 2 && c <= 4
      const isSep = r === -1 || r === 7 || c === -1 || c === 7
      const dark = !isSep && (inOuter || inInner)
      matrix[rr][cc] = dark
      reserved[rr][cc] = true
    }
  }
}

function placeAlignmentPattern(matrix: boolean[][], reserved: boolean[][], row: number, col: number) {
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const rr = row + r
      const cc = col + c
      if (reserved[rr]?.[cc]) continue
      const dark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0)
      matrix[rr][cc] = dark
      reserved[rr][cc] = true
    }
  }
}

function placeTimingPatterns(matrix: boolean[][], reserved: boolean[][], size: number) {
  for (let i = 8; i < size - 8; i++) {
    const dark = i % 2 === 0
    if (!reserved[6][i]) {
      matrix[6][i] = dark
      reserved[6][i] = true
    }
    if (!reserved[i][6]) {
      matrix[i][6] = dark
      reserved[i][6] = true
    }
  }
}

function reserveFormatInfo(reserved: boolean[][], size: number) {
  // Horizontal strip near top-left finder
  for (let i = 0; i <= 8; i++) {
    reserved[8][i] = true
    reserved[i][8] = true
  }
  // Vertical strip near bottom-left finder
  for (let i = 0; i < 7; i++) {
    reserved[size - 1 - i][8] = true
  }
  // Horizontal strip near top-right finder
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = true
  }
  // Dark module
  reserved[size - 8][8] = true
}

// Format info for mask patterns 0-7, ECC level M (binary, pre-computed with BCH)
const FORMAT_BITS_M = [
  0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0,
]

function placeFormatInfo(matrix: boolean[][], size: number, maskPattern: number) {
  const bits = FORMAT_BITS_M[maskPattern]
  // Place around top-left finder
  const positions: [number, number][] = []
  for (let i = 0; i <= 5; i++) positions.push([8, i])
  positions.push([8, 7], [8, 8], [7, 8])
  for (let i = 5; i >= 0; i--) positions.push([i, 8])

  for (let i = 0; i < 15; i++) {
    const dark = ((bits >> (14 - i)) & 1) === 1
    const [r, c] = positions[i]
    matrix[r][c] = dark
  }

  // Place around other finders
  // Bottom-left (vertical, column 8)
  for (let i = 0; i < 7; i++) {
    const dark = ((bits >> (14 - i)) & 1) === 1
    matrix[size - 1 - i][8] = dark
  }
  // Top-right (horizontal, row 8)
  for (let i = 7; i < 15; i++) {
    const dark = ((bits >> (14 - i)) & 1) === 1
    matrix[8][size - 15 + i] = dark
  }

  // Dark module
  matrix[size - 8][8] = true
}

const MASK_FNS: ((row: number, col: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
]

function placeData(matrix: boolean[][], reserved: boolean[][], bits: boolean[]) {
  const size = matrix.length
  let bitIdx = 0
  let upward = true
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col = 5 // skip timing column
    const rows = upward
      ? Array.from({ length: size }, (_, i) => size - 1 - i)
      : Array.from({ length: size }, (_, i) => i)
    for (const row of rows) {
      for (const dc of [0, -1]) {
        const c = col + dc
        if (c < 0 || reserved[row][c]) continue
        matrix[row][c] = bitIdx < bits.length ? bits[bitIdx] : false
        bitIdx++
      }
    }
    upward = !upward
  }
}

function scoreMask(matrix: boolean[][]): number {
  const size = matrix.length
  let penalty = 0

  // Rule 1: runs of 5+
  for (let r = 0; r < size; r++) {
    let run = 1
    for (let c = 1; c < size; c++) {
      if (matrix[r][c] === matrix[r][c - 1]) {
        run++
      } else {
        if (run >= 5) penalty += run - 2
        run = 1
      }
    }
    if (run >= 5) penalty += run - 2
  }
  for (let c = 0; c < size; c++) {
    let run = 1
    for (let r = 1; r < size; r++) {
      if (matrix[r][c] === matrix[r - 1][c]) {
        run++
      } else {
        if (run >= 5) penalty += run - 2
        run = 1
      }
    }
    if (run >= 5) penalty += run - 2
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = matrix[r][c]
      if (v === matrix[r][c + 1] && v === matrix[r + 1][c] && v === matrix[r + 1][c + 1]) {
        penalty += 3
      }
    }
  }

  return penalty
}

export function generateQR(text: string): boolean[][] {
  const data = new TextEncoder().encode(text)
  const version = selectVersion(data.length)
  const vtIdx = version - 1
  const vt = VERSION_TABLE[vtIdx]
  const size = vt[1]
  const totalDataCW = vt[2]
  const eccPerBlock = vt[3]
  const numBlocksG1 = vt[4]
  const numBlocksG2 = vt[5]
  const totalBlocks = numBlocksG1 + numBlocksG2
  const totalCW = TOTAL_CW[vtIdx]
  const totalECC = totalBlocks * eccPerBlock
  const totalDataCWActual = totalCW - totalECC

  // Encode data
  const cciBits = version <= 9 ? 8 : 16
  const dataBits: number[] = []

  // Mode indicator: byte mode = 0100
  dataBits.push(0, 1, 0, 0)

  // Character count
  for (let i = cciBits - 1; i >= 0; i--) {
    dataBits.push((data.length >> i) & 1)
  }

  // Data bits
  for (const byte of data) {
    for (let i = 7; i >= 0; i--) {
      dataBits.push((byte >> i) & 1)
    }
  }

  // Terminator (up to 4 zeros)
  const maxBits = totalDataCWActual * 8
  const termLen = Math.min(4, maxBits - dataBits.length)
  for (let i = 0; i < termLen; i++) dataBits.push(0)

  // Byte-align
  while (dataBits.length % 8 !== 0) dataBits.push(0)

  // Pad codewords
  const padBytes = [0xec, 0x11]
  let padIdx = 0
  while (dataBits.length < maxBits) {
    for (let i = 7; i >= 0; i--) {
      dataBits.push((padBytes[padIdx] >> i) & 1)
    }
    padIdx = (padIdx + 1) % 2
  }

  // Convert to codeword array
  const codewords: number[] = []
  for (let i = 0; i < dataBits.length; i += 8) {
    let byte = 0
    for (let j = 0; j < 8; j++) byte = (byte << 1) | (dataBits[i + j] || 0)
    codewords.push(byte)
  }

  // Split into blocks and compute ECC
  const dataCWPerBlockG1 = Math.floor(totalDataCWActual / totalBlocks)
  const dataCWPerBlockG2 = dataCWPerBlockG1 + (numBlocksG2 > 0 ? 1 : 0)

  const dataBlocks: number[][] = []
  const eccBlocks: number[][] = []
  let offset = 0
  for (let i = 0; i < numBlocksG1; i++) {
    const block = codewords.slice(offset, offset + dataCWPerBlockG1)
    dataBlocks.push(block)
    eccBlocks.push(rsEncode(block, eccPerBlock))
    offset += dataCWPerBlockG1
  }
  for (let i = 0; i < numBlocksG2; i++) {
    const block = codewords.slice(offset, offset + dataCWPerBlockG2)
    dataBlocks.push(block)
    eccBlocks.push(rsEncode(block, eccPerBlock))
    offset += dataCWPerBlockG2
  }

  // Interleave
  const interleaved: number[] = []
  const maxDataLen = Math.max(dataCWPerBlockG1, dataCWPerBlockG2)
  for (let i = 0; i < maxDataLen; i++) {
    for (const block of dataBlocks) {
      if (i < block.length) interleaved.push(block[i])
    }
  }
  for (let i = 0; i < eccPerBlock; i++) {
    for (const block of eccBlocks) {
      if (i < block.length) interleaved.push(block[i])
    }
  }

  // Convert to bit array
  const finalBits: boolean[] = []
  for (const byte of interleaved) {
    for (let i = 7; i >= 0; i--) {
      finalBits.push(((byte >> i) & 1) === 1)
    }
  }
  // Remainder bits (versions 2-6: 7 bits)
  if (version >= 2 && version <= 6) {
    for (let i = 0; i < 7; i++) finalBits.push(false)
  }

  // Build matrix with all masks, pick best
  let bestMatrix: boolean[][] | null = null
  let bestScore = Infinity

  for (let mask = 0; mask < 8; mask++) {
    const matrix = createMatrix(size)
    const reserved = createMatrix(size)

    // Place function patterns
    placeFinderPattern(matrix, reserved, 0, 0)
    placeFinderPattern(matrix, reserved, 0, size - 7)
    placeFinderPattern(matrix, reserved, size - 7, 0)

    placeTimingPatterns(matrix, reserved, size)

    // Alignment patterns
    const positions = ALIGN_POS[vtIdx]
    if (positions.length > 0) {
      for (const r of positions) {
        for (const c of positions) {
          if (reserved[r]?.[c]) continue
          placeAlignmentPattern(matrix, reserved, r, c)
        }
      }
    }

    reserveFormatInfo(reserved, size)

    // Place data
    placeData(matrix, reserved, [...finalBits])

    // Apply mask
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!reserved[r][c] && MASK_FNS[mask](r, c)) {
          matrix[r][c] = !matrix[r][c]
        }
      }
    }

    // Place format info
    placeFormatInfo(matrix, size, mask)

    const score = scoreMask(matrix)
    if (score < bestScore) {
      bestScore = score
      bestMatrix = matrix
    }
  }

  return bestMatrix!
}
