// Prompt Templates for Quick-Tap Chips
const PROMPT_TEMPLATES = {
  formulas: "Generate ONLY direct formula, dimensional, and unit-based MCQs for {exam} on {subject} ({chapter}) at {difficulty} level. Keep options crisp and give the exact formula in the explanation.",
  statements: "Generate ONLY Statement-I & Statement-II or Assertion-Reason MCQs for {exam} on {subject} ({chapter}) at {difficulty} level. Test conceptual traps.",
  numericals: "Generate ONLY numerical calculation-based MCQs for {exam} on {subject} ({chapter}) at {difficulty} level. Include step-by-step math in the explanation.",
  pyq: "Generate Previous Year Question (PYQ) style mixed MCQs matching {exam} standard for {subject} ({chapter}) at {difficulty} level."
};

// Built-in Offline Question Bank (expandable anytime)
const LOCAL_QUESTIONS = [
  // FLUID MECHANICS
  {
    id: "fm-1",
    subject: "Fluid Mechanics",
    chapter: "Fluid Properties",
    type: "formulas",
    difficulty: "easy",
    q: "Which of the following is the SI unit of dynamic viscosity (μ)?",
    options: ["N·s/m²", "m²/s", "N/m", "N/m²"],
    ans: 0,
    exp: "Dynamic viscosity μ = τ / (du/dy). Unit = (N/m²) / (1/s) = N·s/m² (also Pa·s). m²/s is kinematic viscosity (ν)."
  },
  {
    id: "fm-2",
    subject: "Fluid Mechanics",
    chapter: "Fluid Properties",
    type: "numerical",
    difficulty: "moderate",
    q: "A liquid has a specific gravity of 0.85 and dynamic viscosity of 0.0034 Pa·s. What is its kinematic viscosity (ν)?",
    options: ["4 × 10⁻⁶ m²/s", "2.89 × 10⁻⁶ m²/s", "4 × 10⁻³ m²/s", "3.4 × 10⁻⁶ m²/s"],
    ans: 0,
    exp: "Density ρ = 0.85 × 1000 = 850 kg/m³. ν = μ / ρ = 0.0034 / 850 = 4 × 10⁻⁶ m²/s."
  },
  {
    id: "fm-3",
    subject: "Fluid Mechanics",
    chapter: "Bernoulli's Theorem",
    type: "statement",
    difficulty: "moderate",
    q: "Consider the following statements regarding Bernoulli's equation:\nStatement I: It assumes the fluid is inviscid and incompressible.\nStatement II: It is derived from the conservation of angular momentum.",
    options: [
      "Both Statement I and II are true",
      "Statement I is true, Statement II is false",
      "Statement I is false, Statement II is true",
      "Both Statement I and II are false"
    ],
    ans: 1,
    exp: "Bernoulli's equation assumes steady, incompressible, inviscid (frictionless) flow along a streamline and is derived from conservation of energy (linear momentum / Euler's equation)."
  },
  // HYDRAULIC MACHINES
  {
    id: "hm-1",
    subject: "Hydraulic Machines",
    chapter: "Centrifugal Pumps",
    type: "formulas",
    difficulty: "easy",
    q: "The specific speed (Ns) of a centrifugal pump is given by:",
    options: [
      "Ns = (N √Q) / H^(3/4)",
      "Ns = (N √P) / H^(5/4)",
      "Ns = (N √H) / Q^(3/4)",
      "Ns = (N √Q) / H^(5/4)"
    ],
    ans: 0,
    exp: "For pumps, specific speed uses discharge Q: Ns = (N√Q)/H^(3/4). For turbines, it uses power P: Ns = (N√P)/H^(5/4)."
  },
  {
    id: "hm-2",
    subject: "Hydraulic Machines",
    chapter: "Reciprocating Pumps",
    type: "numerical",
    difficulty: "tough",
    q: "A single-acting reciprocating pump has a stroke length of 0.3 m, piston area 0.04 m², and runs at 60 rpm. What is its theoretical discharge?",
    options: ["0.012 m³/s", "0.024 m³/s", "0.006 m³/s", "0.72 m³/s"],
    ans: 0,
    exp: "Q_th = (A × L × N) / 60 = (0.04 × 0.3 × 60) / 60 = 0.012 m³/s."
  },
  // STRENGTH OF MATERIALS
  {
    id: "som-1",
    subject: "Strength of Materials",
    chapter: "Elastic Constants",
    type: "formulas",
    difficulty: "easy",
    q: "What is the correct relation between Young's modulus (E), Shear modulus (G), and Poisson's ratio (μ)?",
    options: ["E = 2G(1 + μ)", "E = 3G(1 - 2μ)", "E = 2G(1 - μ)", "G = 2E(1 + μ)"],
    ans: 0,
    exp: "The standard relations are E = 2G(1 + μ) and E = 3K(1 - 2μ)."
  },
  {
    id: "som-2",
    subject: "Strength of Materials",
    chapter: "SFD & BMD",
    type: "statement",
    difficulty: "moderate",
    q: "Consider the statements for a simply supported beam carrying a uniformly distributed load (UDL) over the entire span:\nStatement I: The Shear Force Diagram (SFD) is linear.\nStatement II: Bending moment is maximum where shear force is zero.",
    options: [
      "Both Statement I and II are true",
      "Statement I is true, Statement II is false",
      "Statement I is false, Statement II is true",
      "Both Statement I and II are false"
    ],
    ans: 0,
    exp: "For UDL, dV/dx = -w (constant), so SFD is linear. dM/dx = V, so bending moment is maximum where V = 0 (at mid-span)."
  },
  {
    id: "som-3",
    subject: "Strength of Materials",
    chapter: "Torsion",
    type: "numerical",
    difficulty: "moderate",
    q: "A simply supported beam of span 4 m carries a central point load of 20 kN. What is the maximum bending moment?",
    options: ["20 kN·m", "40 kN·m", "10 kN·m", "80 kN·m"],
    ans: 0,
    exp: "M_max = WL / 4 = (20 × 4) / 4 = 20 kN·m."
  },
  // GEOTECHNICAL ENGINEERING
  {
    id: "geo-1",
    subject: "Geotechnical Engineering",
    chapter: "Soil Properties",
    type: "formulas",
    difficulty: "easy",
    q: "The relation between void ratio (e) and porosity (n) is:",
    options: ["e = n / (1 - n)", "e = n / (1 + n)", "n = e / (1 - e)", "e = (1 - n) / n"],
    ans: 0,
    exp: "e = n / (1 - n) and n = e / (1 + e)."
  },
  {
    id: "geo-2",
    subject: "Geotechnical Engineering",
    chapter: "Compaction",
    type: "statement",
    difficulty: "easy",
    q: "Statement I: Increasing compactive effort increases Maximum Dry Density (MDD).\nStatement II: Increasing compactive effort increases Optimum Moisture Content (OMC).",
    options: [
      "Both are true",
      "Statement I is true, Statement II is false",
      "Statement I is false, Statement II is true",
      "Both are false"
    ],
    ans: 1,
    exp: "Higher compactive effort shifts the compaction curve up and to the left: MDD increases, while OMC decreases."
  },
  // SURVEYING
  {
    id: "sur-1",
    subject: "Surveying",
    chapter: "Levelling",
    type: "formulas",
    difficulty: "moderate",
    q: "The combined correction for curvature and refraction (in meters) for a distance d (in km) is:",
    options: ["-0.0673 d²", "-0.0785 d²", "+0.0112 d²", "-0.0561 d²"],
    ans: 0,
    exp: "Curvature correction = -0.0785 d², refraction correction = +0.0112 d². Combined = -0.0673 d²."
  },
  // RCC & STEEL
  {
    id: "rcc-1",
    subject: "RCC",
    chapter: "Limit State Method",
    type: "formulas",
    difficulty: "easy",
    q: "According to IS 456:2000, the short-term modulus of elasticity of concrete (Ec in N/mm²) is:",
    options: ["5000 √fck", "5700 √fck", "0.7 √fck", "0.67 fck"],
    ans: 0,
    exp: "IS 456:2000 gives Ec = 5000√fck. Flexural tensile strength fcr = 0.7√fck."
  },
  {
    id: "stl-1",
    subject: "Steel Structures",
    chapter: "Connections",
    type: "statement",
    difficulty: "moderate",
    q: "Statement I: In Limit State Method (IS 800:2007), the partial safety factor for material yielding (γ_m0) is 1.10.\nStatement II: The partial safety factor for resistance governed by ultimate stress (γ_m1) is 1.25.",
    options: [
      "Both Statement I and II are true",
      "Statement I is true, Statement II is false",
      "Statement I is false, Statement II is true",
      "Both Statement I and II are false"
    ],
    ans: 0,
    exp: "As per IS 800:2007 Table 5, γ_m0 = 1.10 (yielding/buckling) and γ_m1 = 1.25 (ultimate stress)."
  },
  // GENERAL STUDIES
  {
    id: "gs-1",
    subject: "General Studies",
    chapter: "Chemistry",
    type: "formulas",
    difficulty: "easy",
    q: "Which of the following is the chemical formula of washing soda?",
    options: ["Na2CO3·10H2O", "NaHCO3", "NaOH", "CaOCl2"],
    ans: 0,
    exp: "Washing soda is sodium carbonate decahydrate (Na2CO3·10H2O). Baking soda is NaHCO3."
  }
];
