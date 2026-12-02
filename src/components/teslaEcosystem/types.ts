export interface HerbalRemedy {
  id: string;
  name: string;
  historicalUse: string;
  benefits: string[];
  aiModernApplication: string;
  activeBioactiveCompounds: string[];
  preparationType: 'Infusion Tea' | 'Decoction' | 'Tincture' | 'Poultice' | 'Essential Vapor';
  synergyPairings: string[];
}

export interface EcoSubsystem {
  id: string;
  name: string;
  category: 'energy' | 'water' | 'architecture' | 'ai' | 'security';
  status: 'ACTIVE' | 'OPTIMAL' | 'RECHARGING';
  outputMetric: string;
  description: string;
  techSpecs: string[];
}

export interface SystemFlowStep {
  stepNumber: number;
  title: string;
  iconName: string;
  description: string;
  efficiency: string;
}
