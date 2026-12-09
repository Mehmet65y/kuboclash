import { Piece } from '../engine/types';

export const SAMPLE_PIECES: Piece[] = [
  {
    id: 'shop_l',
    shapeId: 'l4_a',
    colorIndex: 0,
    width: 2,
    height: 3,
    cells: [
      { r: 0, c: 0 },
      { r: 1, c: 0 },
      { r: 2, c: 0 },
      { r: 2, c: 1 },
    ],
  },
  {
    id: 'shop_sq',
    shapeId: 'sq2',
    colorIndex: 2,
    width: 2,
    height: 2,
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
    ],
  },
  {
    id: 'shop_t',
    shapeId: 't_up',
    colorIndex: 1,
    width: 3,
    height: 2,
    cells: [
      { r: 0, c: 1 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
      { r: 1, c: 2 },
    ],
  },
];
