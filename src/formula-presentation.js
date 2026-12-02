// Explicit, reviewed display overrides. Source equations remain searchable and unchanged.
// No automatic algebra rewriting or symbol inference.
export const formulaPresentations=new Map([
 ['ΔN/N ≈ 4π(Mw/(2πRT))^(3/2)·v²   ·exp(−Mwv²/(2RT))·Δv','frac{ΔN}{N} ≈ 4π(frac{Mw}{2πRT})^(3/2)   ·v²·e^(−frac{Mwv²}{2RT})·Δv'],
 ["ρ = m/V","ρ = frac{m}{V}"],
 ["M = mRT/(PV)","M = frac{mRT}{PV}"],
 ["M = n_solute/V_solution","M = frac{n_solute}{V_solution}"],
 ["xᵢ = nᵢ / Σn","xᵢ = frac{nᵢ}{Σn}"],
 ["Ēₖ = 3kT/2","Ēₖ = frac{3kT}{2}"],
 ["ΔN/N ≈ 4π(Mw/(2πRT))^(3/2)·v²·exp(−Mwv²/(2RT))·Δv","frac{ΔN}{N} ≈ 4π(frac{Mw}{2πRT})^(3/2)   ·v²·e^(−frac{Mwv²}{2RT})·Δv"],
 ["r_A/r_B = √(M_B/M_A)","frac{r_A}{r_B} = √(M_B/M_A)"],
 ["Z = PV/(nRT)","Z = frac{PV}{nRT}"],
 ["(P + a·n²/V²)(V − nb) = nRT","(P + frac{a·n²}{V²})   (V − nb) = nRT"],
 ["T_B = a/(Rb)","T_B = frac{a}{Rb}"],
 ["z = v_avg/λ","z = frac{v_avg}{λ}"],
 ["t½ = ln2/λ","t½ = frac{ln2}{λ}"],
]);
export const formulaPresentation=text=>formulaPresentations.get(text)||text;
