import { Factory } from '../factory.js';
import { BuildingType } from '../buildingType.js';

/**
 * Textile Factory - fabric into clothing and sports gear
 * Every recipe also needs 2 water. A recipe marked `recycled` runs on
 * recycled materials: cheaper, less waste, and it is preferred when available.
 */
export class TextileFactory extends Factory {
  type = BuildingType.textileFactory;

  constructor(x = 0, y = 0) {
    super(x, y);
    this.energyConsumption = 5;
    this.baseWasteProduction = 1;
    this.requiredWorkers = 4;

    this.recipes = [
      {
        id: 'clothing',
        name: 'Clothing',
        inputs: { 'raw-fabric': 2, 'water': 2 },
        outputs: { 'clothing': 1 },
        waste: { 'textile-waste': 1 },
        duration: 2,
        requiredLevel: 1
      },
      {
        id: 'clothing-recycled',
        name: 'Clothing (recycled fabric)',
        inputs: { 'recycled-fabric': 2, 'water': 2 },
        outputs: { 'clothing': 1 },
        waste: { 'textile-waste': 0.5 },
        duration: 2,
        requiredLevel: 1,
        recycled: true
      },
      {
        id: 'sports-gear',
        name: 'Sports Gear',
        inputs: { 'raw-fabric': 2, 'raw-plastic': 2, 'water': 2 },
        outputs: { 'sports-gear': 1 },
        waste: { 'textile-waste': 1 },
        duration: 3,
        requiredLevel: 2
      },
      {
        id: 'sports-gear-recycled',
        name: 'Sports Gear (recycled plastic)',
        inputs: { 'raw-fabric': 2, 'recycled-plastic': 2, 'water': 2 },
        outputs: { 'sports-gear': 1 },
        waste: { 'textile-waste': 0.5 },
        duration: 3,
        requiredLevel: 2,
        recycled: true
      }
    ];
  }

  getBaseCost() {
    return window.buildCatalog?.getBuildCost(this.type) || 5000;
  }
}
