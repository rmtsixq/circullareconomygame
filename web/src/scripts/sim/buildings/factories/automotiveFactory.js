import { Factory } from '../factory.js';
import { BuildingType } from '../buildingType.js';

/**
 * Car Factory - steel, plastic, glass and electronics into e-bikes and cars
 * Every recipe also needs 2 water. A recipe marked `recycled` runs on
 * recycled materials: cheaper, less waste, and it is preferred when available.
 */
export class AutomotiveFactory extends Factory {
  type = BuildingType.automotiveFactory;

  constructor(x = 0, y = 0) {
    super(x, y);
    this.energyConsumption = 12;
    this.baseWasteProduction = 1;
    this.requiredWorkers = 10;

    this.recipes = [
      {
        id: 'electric-bike',
        name: 'E-Bike',
        inputs: { 'steel-beam': 2, 'raw-plastic': 2, 'raw-electronics': 1, 'water': 2 },
        outputs: { 'electric-bike': 1 },
        waste: { 'scrap-metal': 1 },
        duration: 4,
        requiredLevel: 1
      },
      {
        id: 'electric-bike-recycled',
        name: 'E-Bike (recycled plastic)',
        inputs: { 'steel-beam': 2, 'recycled-plastic': 2, 'raw-electronics': 1, 'water': 2 },
        outputs: { 'electric-bike': 1 },
        waste: { 'scrap-metal': 0.5 },
        duration: 4,
        requiredLevel: 1,
        recycled: true
      },
      {
        id: 'electric-car',
        name: 'Electric Car',
        inputs: { 'steel-structure': 2, 'raw-plastic': 3, 'raw-electronics': 2, 'raw-glass': 2, 'water': 2 },
        outputs: { 'electric-car': 1 },
        waste: { 'scrap-metal': 2 },
        duration: 6,
        requiredLevel: 2
      },
      {
        id: 'electric-car-recycled',
        name: 'Electric Car (recycled parts)',
        inputs: { 'steel-structure': 2, 'recycled-plastic': 3, 'recycled-electronics': 2, 'raw-glass': 2, 'water': 2 },
        outputs: { 'electric-car': 1 },
        waste: { 'scrap-metal': 1 },
        duration: 6,
        requiredLevel: 2,
        recycled: true
      }
    ];
  }

  getBaseCost() {
    return window.buildCatalog?.getBuildCost(this.type) || 30000;
  }
}
