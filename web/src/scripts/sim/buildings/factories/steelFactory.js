import { Factory } from '../factory.js';
import { BuildingType } from '../buildingType.js';

/**
 * Steel Mill - metal into beams and structures
 * Every recipe also needs 2 water. A recipe marked `recycled` runs on
 * recycled materials: cheaper, less waste, and it is preferred when available.
 */
export class SteelFactory extends Factory {
  type = BuildingType.steelFactory;

  constructor(x = 0, y = 0) {
    super(x, y);
    this.energyConsumption = 10;
    this.baseWasteProduction = 1;
    this.requiredWorkers = 8;

    this.recipes = [
      {
        id: 'steel-beam',
        name: 'Steel Beam',
        inputs: { 'raw-metal': 3, 'water': 2 },
        outputs: { 'steel-beam': 1 },
        waste: { 'scrap-metal': 1.5 },
        duration: 3,
        requiredLevel: 1
      },
      {
        id: 'steel-beam-recycled',
        name: 'Steel Beam (scrap metal)',
        inputs: { 'recycled-metal': 3, 'water': 2 },
        outputs: { 'steel-beam': 1 },
        waste: { 'scrap-metal': 0.5 },
        duration: 3,
        requiredLevel: 1,
        recycled: true
      },
      {
        id: 'steel-structure',
        name: 'Steel Structure',
        inputs: { 'raw-metal': 5, 'water': 2 },
        outputs: { 'steel-structure': 1 },
        waste: { 'scrap-metal': 2 },
        duration: 4,
        requiredLevel: 2
      },
      {
        id: 'steel-structure-recycled',
        name: 'Steel Structure (scrap metal)',
        inputs: { 'recycled-metal': 5, 'water': 2 },
        outputs: { 'steel-structure': 1 },
        waste: { 'scrap-metal': 0.7 },
        duration: 4,
        requiredLevel: 2,
        recycled: true
      }
    ];
  }

  getBaseCost() {
    return window.buildCatalog?.getBuildCost(this.type) || 18000;
  }
}
