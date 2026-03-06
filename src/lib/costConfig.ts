export const costConfig = {
  baseRate: {
    Kochi: 2200,
    Trivandrum: 2100,
    Bangalore: 2500,
  } as Record<string, number>,
  
  soilImpact: {
    Normal: 1.0,
    Soft: 1.15,
    Rocky: 1.10,
  } as Record<string, number>,
  
  finishingMultiplier: {
    Basic: 0.8,
    Standard: 1.0,
    Premium: 1.3,
    Luxury: 1.6,
  } as Record<string, number>,
  
  addOnCosts: {
    lift: 500000,
    solar: 250000,
    generator: 150000,
    landscaping: 100000,
  } as Record<string, number>,
};
