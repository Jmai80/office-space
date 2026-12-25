import { plasterMat, carpetMat, vinylMat } from './grafik/Ytor.js'

// Husets stora ytor. Själva ritandet bor i grafik/Ytor.js.
export const wallMaterial = (baseColor) => plasterMat(baseColor)
export const floorMaterial = (baseColor = '#8b9199') => carpetMat(baseColor)
export const corridorFloorMaterial = (baseColor = '#a39c8d') => vinylMat(baseColor)
