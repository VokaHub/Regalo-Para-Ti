export interface GiftBoxSpec {
  id: string;
  label: string;
  sizeLabel: string;
  boxColor: string;
  ribbonColor: string;
  width: number;
  height: number;
  depth: number;
  position: [number, number, number];
  rotationY: number;
  message: string;
}

export const GIFT_BOXES: GiftBoxSpec[] = [
  {
    id: 'box-1',
    label: 'Cajita Salvia',
    sizeLabel: 'Mediana',
    boxColor: '#88BFA1',
    ribbonColor: '#F4EFE4',
    width: 0.62,
    height: 0.52,
    depth: 0.62,
    position: [-0.88, 0, 0.72],
    rotationY: 0.34,
    message:
      'Te deseo mucha paz y tranquilidad este año que viene porque es lo que alguien como tú se merece.',
  },
  {
    id: 'box-2',
    label: 'Cajita Rosa',
    sizeLabel: 'Ancha',
    boxColor: '#DBA59F',
    ribbonColor: '#CFA355',
    width: 0.78,
    height: 0.38,
    depth: 0.58,
    position: [0.18, 0, 0.96],
    rotationY: -0.18,
    message:
      'En tan poco tiempo te he tomado demasiado cariño con tus maneras de estar presente.',
  },
  {
    id: 'box-3',
    label: 'Cajita Crema',
    sizeLabel: 'Pequeña',
    boxColor: '#E6D9C3',
    ribbonColor: '#4E8769',
    width: 0.44,
    height: 0.42,
    depth: 0.44,
    position: [0.95, 0, 0.54],
    rotationY: -0.52,
    message:
      'Aunque no te pueda dar un regalo físico, con esto quiero recordarte que estoy pensando en ti y que espero el otro año podamos compartir juntos un árbol lleno de regalos como este.',
  },
  {
    id: 'box-4',
    label: 'Cajita Arena',
    sizeLabel: 'Alta',
    boxColor: '#C5B39E',
    ribbonColor: '#4A7F63',
    width: 0.52,
    height: 0.68,
    depth: 0.52,
    position: [-0.95, 0, -0.34],
    rotationY: 0.75,
    message: 'Te mando muchos besos y abrazos a la distancia.',
  },
  {
    id: 'box-5',
    label: 'Cajita Eucalipto',
    sizeLabel: 'Grande',
    boxColor: '#9AC4B0',
    ribbonColor: '#BD867D',
    width: 0.72,
    height: 0.58,
    depth: 0.68,
    position: [0.76, 0, -0.44],
    rotationY: -0.78,
    message:
      'Que este viaje a tu país te ayude a recordar momentos de amor, felicidad y que cuando vuelvas puedas tener un nuevo inicio que quiero compartir contigo.',
  },
];

export const GIFT_MESSAGES: Record<string, string> = Object.fromEntries(
  GIFT_BOXES.map((box) => [box.id, box.message]),
);
