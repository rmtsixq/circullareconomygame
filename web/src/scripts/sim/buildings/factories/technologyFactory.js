import { Factory } from '../factory.js';
import { BuildingType } from '../buildingType.js';

/**
 * Tech Factory - electronics into phones and laptops
 * Every recipe also needs 2 water. A recipe marked `recycled` runs on
 * recycled materials: cheaper, less waste, and it is preferred when available.
 */
export class TechnologyFactory extends Factory {
  type = BuildingType.technologyFactory;

  constructor(x = 0, y = 0) {
    super(x, y);
    this.energyConsumption = 8;
    this.baseWasteProduction = 1;
    this.requiredWorkers = 6;

    this.recipes = [
      {
        id: 'smartphone',
        name: 'Smartphone',
        inputs: { 'raw-electronics': 2, 'raw-metal': 1, 'water': 2 },
        outputs: { 'smartphone': 1 },
        waste: { 'e-waste': 1 },
        duration: 3,
        requiredLevel: 1
      },
      {
        id: 'smartphone-recycled',
        name: 'Smartphone (recycled electronics)',
        inputs: { 'recycled-electronics': 2, 'raw-metal': 1, 'water': 2 },
        outputs: { 'smartphone': 1 },
        waste: { 'e-waste': 0.5 },
        duration: 3,
        requiredLevel: 1,
        recycled: true
      },
      {
        id: 'laptop',
        name: 'Laptop',
        inputs: { 'raw-electronics': 3, 'raw-metal': 2, 'raw-plastic': 1, 'water': 2 },
        outputs: { 'laptop': 1 },
        waste: { 'e-waste': 1.5 },
        duration: 5,
        requiredLevel: 2
      },
      {
        id: 'laptop-recycled',
        name: 'Laptop (recycled parts)',
        inputs: { 'recycled-electronics': 3, 'raw-metal': 2, 'recycled-plastic': 1, 'water': 2 },
        outputs: { 'laptop': 1 },
        waste: { 'e-waste': 0.7 },
        duration: 5,
        requiredLevel: 2,
        recycled: true
      }
    ];
  }

  getBaseCost() {
    return window.buildCatalog?.getBuildCost(this.type) || 14000;
  }
}
