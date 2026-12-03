// One-off authoring helper for the per-equation fraction pass. Every pair is
// reviewed by hand; the script only guarantees exact source matches and that
// multi-line blocks keep their line structure. Not committed.
import catalogueSource from '#catalogue';
import {readFileSync,writeFileSync} from 'node:fs';

const pairs = [
// 84102
["rₙ = n²·a₀        Eₙ = −R_H / n²        R_H = 13.6 eV","rₙ = n²·a₀        Eₙ = −frac{R_H}{n²}        R_H = 13.6 eV"],
["Eₙ = −Z²·R_H / n²","Eₙ = −frac{Z²·R_H}{n²}"],
["E = h·ν = h·c/λ        h = 6.626×10⁻³⁴ J·s","E = h·ν = frac{h·c}{λ}        h = 6.626×10⁻³⁴ J·s"],
["Eₙ = −Z_eff²·R_H / n²        R_H = 13.6 eV = 2.18×10⁻¹⁸ J","Eₙ = −frac{Z_eff²·R_H}{n²}        R_H = 13.6 eV = 2.18×10⁻¹⁸ J"],
["λ = h/p = h/(m·v)","λ = frac{h}{p} = frac{h}{m·v}"],
["δ = μ/d","δ = frac{μ}{d}"],
// 84101 G1-G9
["ρ = m/V        m = ρV        V = m/ρ","ρ = frac{m}{V}        m = ρV        V = frac{m}{ρ}"],
["d = (m_full − m_empty) / V","d = frac{m_full − m_empty}{V}"],
["Eₖ = mv²/2","Eₖ = frac{mv²}{2}"],
["n = m/M        N = nNₐ","n = frac{m}{M}        N = nNₐ"],
["n = m/M        m = nM","n = frac{m}{M}        m = nM"],
["C = n_solute / V_solution        b = n_solute / m_solvent        xᵢ = nᵢ/Σn        mass% = 100·m_solute / m_solution","C = frac{n_solute}{V_solution}        b = frac{n_solute}{m_solvent}        xᵢ = frac{nᵢ}{Σn}        mass% = frac{100·m_solute}{m_solution}"],
["n(A)/ν(A) = n(B)/ν(B)","frac{n(A)}{ν(A)} = frac{n(B)}{ν(B)}"],
["P₁V₁/T₁ = P₂V₂/T₂","frac{P₁V₁}{T₁} = frac{P₂V₂}{T₂}"],
["xᵢ = nᵢ/nₜ = Pᵢ/Pₜ","xᵢ = frac{nᵢ}{nₜ} = frac{Pᵢ}{Pₜ}"],
["Pᵢ,f = Pᵢ,i Vᵢ/Vₜ","Pᵢ,f = Pᵢ,i·frac{Vᵢ}{Vₜ}"],
["ρ = PM/(RT)","ρ = frac{PM}{RT}"],
// G10
["Ēₖ = 3RT/2","Ēₖ = frac{3RT}{2}"],
["Ēₖ = 3kT/2        k = R/Nₐ","Ēₖ = frac{3kT}{2}        k = frac{R}{Nₐ}"],
["r_A/r_B = (P_A/P_B)·√(M_B/M_A)","frac{r_A}{r_B} = frac{P_A}{P_B}·√(M_B/M_A)"],
["(P + an²/V²)(V − nb) = nRT","(P + frac{an²}{V²})(V − nb) = nRT"],
["(P + a/Vₘ²)(Vₘ − b) = RT","(P + frac{a}{Vₘ²})(Vₘ − b) = RT"],
["A = M/(2πRT)        f(v) = 4πA√A·v² × exp(−πAv²)","A = frac{M}{2πRT}        f(v) = 4πA√A·v² × exp(−πAv²)"],
["Ē_particle = 3k_B T/2        Ē_mole = 3RT/2        E_total = 3nRT/2 = 3PV/2","Ē_particle = frac{3k_B T}{2}        Ē_mole = frac{3RT}{2}        E_total = frac{3nRT}{2} = frac{3PV}{2}"],
["t = n/r","t = frac{n}{r}"],
["λ = R·T/(√2·π·ρ²·Nₐ·P)","λ = frac{R·T}{√2·π·ρ²·Nₐ·P}"],
["C_v = 3R/2","C_v = frac{3R}{2}"],
["C_v = 5R/2","C_v = frac{5R}{2}"],
["P = nRT/(V − nb) − an²/V²","P = frac{nRT}{V − nb} − frac{an²}{V²}"],
["Z = V/(V − nb) − an/(VRT)","Z = frac{V}{V − nb} − frac{an}{VRT}"],
["Vₘ = V/n","Vₘ = frac{V}{n}"],
["Vₘ/(Vₘ − b)","frac{Vₘ}{Vₘ − b}"],
["a/(RTVₘ)","frac{a}{RTVₘ}"],
["c = n/V","c = frac{n}{V}"],
["1/(1 − bc) ≈ 1 + bc","frac{1}{1 − bc} ≈ 1 + bc"],
["Z ≈ 1 + [b − a/(RT)]·c","Z ≈ 1 + [b − frac{a}{RT}]·c"],
["T_B = a/(Rb)        Z(T_B) − 1 = (bc)²/(1 − bc)","T_B = frac{a}{Rb}        Z(T_B) − 1 = frac{(bc)²}{1 − bc}"],
["a = (VRT/n)·[V/(V − nb) − Z]","a = frac{VRT}{n}·[frac{V}{V − nb} − Z]"],
["ΔP = nRΔT/(V − nb)","ΔP = frac{nRΔT}{V − nb}"],
["D = V − nb = nR(T₁ − T₂)/(P₁ − P₂)","D = V − nb = frac{nR(T₁ − T₂)}{P₁ − P₂}"],
["b = (V − D)/n        a = [nRT₁/D − P₁]V²/n²","b = frac{V − D}{n}        a = [frac{nRT₁}{D} − P₁]·frac{V²}{n²}"],
// G11-G16
["|F| = k_e |q₁q₂|/r²        U = k_e q₁q₂/r","|F| = frac{k_e |q₁q₂|}{r²}        U = frac{k_e q₁q₂}{r}"],
["ρ = zM/(Nₐa³)","ρ = frac{zM}{Nₐa³}"],
["z = 2        a = 4r/√3","z = 2        a = frac{4r}{√3}"],
["ρ = zM/(Nₐa³)        a = [zM/(Nₐρ)]^(1/3)","ρ = frac{zM}{Nₐa³}        a = [frac{zM}{Nₐρ}]^(1/3)"],
["ln(P₂/P₁) = (ΔH_vap/R)·(1/T₁ − 1/T₂)","ln(P₂/P₁) = frac{ΔH_vap}{R}·(1/T₁ − 1/T₂)"],
["slope = −ΔH_vap/R","slope = −frac{ΔH_vap}{R}"],
["1/T₂ = 1/T₁ − (R/ΔH_vap)·ln(P₂/P₁)","1/T₂ = 1/T₁ − frac{R}{ΔH_vap}·ln(P₂/P₁)"],
["RH = 100·P_water/P_sat(T)","RH = 100·frac{P_water}{P_sat(T)}"],
["P_A = x_A·P°_A        P_total = ΣP_i        y_A = P_A/P_total","P_A = x_A·P°_A        P_total = ΣP_i        y_A = frac{P_A}{P_total}"],
["x_A = n_A/(n_A + n_B)","x_A = frac{n_A}{n_A + n_B}"],
["y_A = P_A/P_total","y_A = frac{P_A}{P_total}"],
["m = n_solute / kg_solvent        M = n_solute / L_solution","m = frac{n_solute}{kg_solvent}        M = frac{n_solute}{L_solution}"],
["Π = (R·T/V̄_solvent)·ln(P°/P)","Π = frac{R·T}{V̄_solvent}·ln(P°/P)"],
["M_molar = mass·i·R·T/(Π·V_solution)","M_molar = frac{mass·i·R·T}{Π·V_solution}"],
["m = ΔT_f/(i·K_f)","m = frac{ΔT_f}{i·K_f}"],
["ΔT_f = K_f·Σ(iⱼnⱼ)/m_solvent(kg)        Π = RT·Σ(iⱼnⱼ)/V_solution(L)","ΔT_f = frac{K_f·Σ(iⱼnⱼ)}{m_solvent(kg)}        Π = frac{RT·Σ(iⱼnⱼ)}{V_solution(L)}"],
["P_solvent/P° = n_solvent/[n_solvent + Σ(iⱼnⱼ)]","frac{P_solvent}{P°} = frac{n_solvent}{n_solvent + Σ(iⱼnⱼ)}"],
["E_b = Δm·c²        E_per_nucleon = E_b/A","E_b = Δm·c²        E_per_nucleon = frac{E_b}{A}"],
["E_b/A","frac{E_b}{A}"],
["N(t) = N₀·2^(−t/t½)        t½ = ln2/λ","N(t) = N₀·2^(−t/t½)        t½ = frac{ln2}{λ}"],
["t = ln(R₀/R)/λ","t = frac{ln(R₀/R)}{λ}"],
// nuclear
["T½ = ln2/λ ≈ 0.693/λ","T½ = frac{ln2}{λ} ≈ frac{0.693}{λ}"],
["Tα ≈ Q · (A − 4) / A","Tα ≈ frac{Q·(A − 4)}{A}"],
["E′ = E / [1 + (E / 511 keV)(1 − cos θ)]","E′ = frac{E}{1 + (frac{E}{511 keV})(1 − cos θ)}"],
];

// Validate: exact authored theory-equation strings, one line-structure each.
const authored=new Set();
for(const c of catalogueSource.courses)for(const t of c.topics)for(const b of t.content.theory)if(b.layout==='equation')authored.add(b.text);
const seen=new Set();
for(const [src,dst] of pairs){
 if(!authored.has(src))throw Error('not an authored theory equation: '+JSON.stringify(src));
 if(seen.has(src))throw Error('duplicate key: '+JSON.stringify(src));
 seen.add(src);
 if(src.split(/ {3,}/).length!==dst.split(/ {3,}/).length)throw Error('line-structure drift: '+JSON.stringify(src));
 if(!dst.includes('frac{'))throw Error('no fraction in display: '+JSON.stringify(dst));
}

const path='src/formula-presentation.js';
let text=readFileSync(path,'utf8');
const marker=']);\nexport const formulaPresentation';
if(!text.includes(marker))throw Error('map close not found');
const lines=pairs.map(([s,d])=>` [${JSON.stringify(s)},${JSON.stringify(d)}],`);
text=text.replace(/,\n\]\);\nexport const formulaPresentation/, ',\n'+lines.join('\n')+'\n]);\nexport const formulaPresentation');
writeFileSync(path,text);
console.log('added',pairs.length,'theory overrides');
