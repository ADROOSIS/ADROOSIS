/* =========================================================
   ADROOSIS - Dosis pediátrica en mL
   Datos y cálculo puro (sin DOM) para poder probarlo con Node:
   node tools/check-dosis-ped.js
   Rangos pediátricos habituales de referencia. Revisados por el autor el 19 dic 2026;
   confirma con la guía institucional y la etiqueta del producto antes de usar.
   ========================================================= */

const PED_MEDS = [
    {
        id: 'acetaminofen', nombre: 'Acetaminofén', grupo: 'Analgésico / antipirético',
        mgkg: 15, mgkgMin: 10, mgkgMax: 15, dosisDia: 4, intervalo: 'c/6 h',
        maxDosis: 1000, maxDiaMgKg: 75, maxDia: 4000,
        nota: 'Revisar que no reciba otro producto con acetaminofén.',
        presentaciones: [
            { label: 'Jarabe 150 mg / 5 mL', mgPorMl: 30 },
            { label: 'Gotas 100 mg / mL', mgPorMl: 100 }
        ]
    },
    {
        id: 'ibuprofeno', nombre: 'Ibuprofeno', grupo: 'AINE',
        mgkg: 10, mgkgMin: 5, mgkgMax: 10, dosisDia: 3, intervalo: 'c/8 h',
        maxDosis: 400, maxDiaMgKg: 40, maxDia: 1200,
        nota: 'Mayores de 6 meses. Evitar en deshidratación, dengue o sospecha de dengue, y en sangrado.',
        presentaciones: [
            { label: 'Suspensión 100 mg / 5 mL', mgPorMl: 20 },
            { label: 'Suspensión 200 mg / 5 mL', mgPorMl: 40 }
        ]
    },
    {
        id: 'amoxi_alta', nombre: 'Amoxicilina (dosis alta)', grupo: 'Antibiótico',
        mgkg: 45, mgkgMin: 40, mgkgMax: 45, dosisDia: 2, intervalo: 'c/12 h',
        maxDosis: 2000, maxDiaMgKg: 90, maxDia: 4000,
        nota: '80-90 mg/kg/día: otitis media y neumonía adquirida en la comunidad.',
        presentaciones: [
            { label: 'Suspensión 250 mg / 5 mL', mgPorMl: 50 },
            { label: 'Suspensión 500 mg / 5 mL', mgPorMl: 100 }
        ]
    },
    {
        id: 'amoxi_std', nombre: 'Amoxicilina (dosis estándar)', grupo: 'Antibiótico',
        mgkg: 25, mgkgMin: 12.5, mgkgMax: 25, dosisDia: 2, intervalo: 'c/12 h',
        maxDosis: 500, maxDiaMgKg: 50, maxDia: 1000,
        nota: '25-50 mg/kg/día: faringoamigdalitis estreptocócica y otras infecciones leves.',
        presentaciones: [
            { label: 'Suspensión 250 mg / 5 mL', mgPorMl: 50 },
            { label: 'Suspensión 500 mg / 5 mL', mgPorMl: 100 }
        ]
    },
    {
        id: 'amoxi_clav', nombre: 'Amoxicilina + clavulanato', grupo: 'Antibiótico',
        mgkg: 45, mgkgMin: 40, mgkgMax: 45, dosisDia: 2, intervalo: 'c/12 h',
        maxDosis: 2000, maxDiaMgKg: 90, maxDia: 4000,
        nota: 'Dosis calculada sobre el componente amoxicilina. Usar presentaciones 7:1 o 14:1 para no exceder el clavulanato.',
        presentaciones: [
            { label: 'Suspensión 400/57 mg / 5 mL', mgPorMl: 80 },
            { label: 'Suspensión ES 600/42,9 mg / 5 mL', mgPorMl: 120 }
        ]
    },
    {
        id: 'azitromicina', nombre: 'Azitromicina', grupo: 'Antibiótico',
        mgkg: 10, mgkgMin: 10, mgkgMax: 10, dosisDia: 1, intervalo: 'c/24 h',
        maxDosis: 500, maxDiaMgKg: 10, maxDia: 500,
        nota: 'Esquema habitual: 10 mg/kg/día por 3 días.',
        presentaciones: [
            { label: 'Suspensión 200 mg / 5 mL', mgPorMl: 40 }
        ]
    },
    {
        id: 'cefalexina', nombre: 'Cefalexina', grupo: 'Antibiótico',
        mgkg: 12.5, mgkgMin: 6.25, mgkgMax: 25, dosisDia: 4, intervalo: 'c/6 h',
        maxDosis: 1000, maxDiaMgKg: 100, maxDia: 4000,
        nota: '25-50 mg/kg/día; hasta 100 mg/kg/día en infecciones graves de piel u osteoarticulares.',
        presentaciones: [
            { label: 'Suspensión 250 mg / 5 mL', mgPorMl: 50 }
        ]
    },
    {
        id: 'tmp_smx', nombre: 'Trimetoprim-sulfametoxazol', grupo: 'Antibiótico',
        mgkg: 4, mgkgMin: 3, mgkgMax: 5, dosisDia: 2, intervalo: 'c/12 h',
        maxDosis: 160, maxDiaMgKg: 10, maxDia: 320,
        nota: 'Dosis calculada sobre trimetoprim (TMP). Mayores de 2 meses.',
        presentaciones: [
            { label: 'Suspensión 40/200 mg / 5 mL (TMP 8 mg/mL)', mgPorMl: 8 }
        ]
    },
    {
        id: 'metronidazol', nombre: 'Metronidazol', grupo: 'Antiparasitario / antibiótico',
        mgkg: 7.5, mgkgMin: 5, mgkgMax: 10, dosisDia: 3, intervalo: 'c/8 h',
        maxDosis: 500, maxDiaMgKg: 30, maxDia: 1500,
        nota: 'Infecciones por anaerobios y giardiasis. Para amebiasis usa la opción específica.',
        presentaciones: [
            { label: 'Suspensión 125 mg / 5 mL', mgPorMl: 25 },
            { label: 'Suspensión 250 mg / 5 mL', mgPorMl: 50 }
        ]
    },
    {
        id: 'metronidazol_ameb', nombre: 'Metronidazol (amebiasis)', grupo: 'Antiparasitario / antibiótico',
        mgkg: 12.5, mgkgMin: 10, mgkgMax: 15, dosisDia: 3, intervalo: 'c/8 h',
        maxDosis: 750, maxDiaMgKg: 45, maxDia: 2250,
        nota: 'Solo para amebiasis; para otras infecciones usa la opción general (tope de 500 mg por dosis).',
        presentaciones: [
            { label: 'Suspensión 125 mg / 5 mL', mgPorMl: 25 },
            { label: 'Suspensión 250 mg / 5 mL', mgPorMl: 50 }
        ]
    },
    {
        id: 'prednisolona', nombre: 'Prednisolona', grupo: 'Corticoide',
        mgkg: 1, mgkgMin: 1, mgkgMax: 2, dosisDia: 1, intervalo: 'c/24 h',
        maxDosis: 40, maxDiaMgKg: 2, maxDia: 40,
        nota: 'Crisis asmática: 1-2 mg/kg/día por 3-5 días.',
        presentaciones: [
            { label: 'Solución 15 mg / 5 mL', mgPorMl: 3 }
        ]
    },
    {
        id: 'dexametasona_crup', nombre: 'Dexametasona (crup)', grupo: 'Corticoide',
        mgkg: 0.6, mgkgMin: 0.15, mgkgMax: 0.6, dosisDia: 1, intervalo: 'dosis única',
        maxDosis: 10, maxDiaMgKg: 0.6, maxDia: 10,
        nota: 'Dosis única VO o IM. La ampolla de 4 mg/mL puede darse por vía oral.',
        presentaciones: [
            { label: 'Ampolla 4 mg / mL', mgPorMl: 4 }
        ]
    },
    {
        id: 'ondansetron', nombre: 'Ondansetrón', grupo: 'Antiemético',
        mgkg: 0.15, mgkgMin: 0.1, mgkgMax: 0.15, dosisDia: 3, intervalo: 'c/8 h',
        maxDosis: 4, maxDiaMgKg: 0.45, maxDia: 12,
        nota: 'Mayores de 6 meses. Precaución con QT largo.',
        presentaciones: [
            { label: 'Solución oral 4 mg / 5 mL', mgPorMl: 0.8 },
            { label: 'Ampolla 2 mg / mL', mgPorMl: 2 }
        ]
    }
];

/* Dosis por toma limitada por el máximo por dosis y por el máximo diario. */
function pedDose(med, pesoKg, mgkg, mgPorMl) {
    const porPeso = mgkg * pesoKg;
    const topeDia = Math.min(med.maxDiaMgKg * pesoKg, med.maxDia);
    const topeDosis = Math.min(med.maxDosis, topeDia / med.dosisDia);
    const mgDosis = Math.min(porPeso, topeDosis);
    const ml = mgDosis / mgPorMl;
    const pasos = ml < 1 ? 100 : 10; // por debajo de 1 mL, precisión de jeringa de 1 mL (0,01)
    return {
        mgDosis: mgDosis,
        ml: Math.round(ml * pasos) / pasos,
        mgDia: mgDosis * med.dosisDia,
        topado: porPeso > topeDosis,
        motivoTope: porPeso <= topeDosis ? '' : (med.maxDosis <= topeDia / med.dosisDia ? 'dosis' : 'dia')
    };
}

if (typeof module !== 'undefined') module.exports = { PED_MEDS, pedDose };
