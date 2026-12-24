// Teaching calculations only; no measured series or fitted mechanism.
export const FARADAY=96485;
export function coProduction(current,faradaicPercent,seconds=600){
 if(![current,faradaicPercent,seconds].every(Number.isFinite)||current<0||seconds<0||faradaicPercent<0||faradaicPercent>100)throw new RangeError('Invalid teaching inputs');
 const charge=current*seconds,partialCurrent=current*faradaicPercent/100;
 return {charge,partialCurrent,coMmol:partialCurrent*seconds/(2*FARADAY)*1000};
}
