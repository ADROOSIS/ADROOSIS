/* Qué algoritmos y calculadoras tienen página pública en guias/. */

// Solo los algoritmos contrastados con fuentes concretas (lote del 1 nov 2026).
// Los demás quedan dentro de la app hasta revisar sus dosis.
const ALGORITMOS = [
  'anafilaxia', 'estatus', 'deshidratacion', 'hipo_cad', 'preeclampsia', 'hpp',
  'dolor_toracico', 'fiebre_lactante', 'ofidismo', 'organofosforados', 'rabia_tetanos',
  'hiperpotasemia',
];

const doi = (d, t) => ({ t, url: 'https://doi.org/' + d });
const pubmed = (id, t) => ({ t, url: `https://pubmed.ncbi.nlm.nih.gov/${id}/` });

// fijos: valores para los campos numéricos, o listas acotadas. extra: criterios que la app calcula a partir de un número.
const CALCULADORAS = {
  glasgow: { slug: 'escala-de-glasgow', titulo: 'Escala de coma de Glasgow', fijos: { 'gcs-v': ['5', '4', '3', '2', '1'] },
    ref: doi('10.1016/S0140-6736(74)91639-0', 'Teasdale y Jennett, Lancet 1974') },
  apgar: { slug: 'test-de-apgar', titulo: 'Test de Apgar', fijos: { 'ap-min': ['5'] }, tabla: 'Interpretación a los 5 minutos',
    ref: doi('10.1542/peds.2015-2651', 'The Apgar Score, Pediatrics 2015') },
  silverman: { slug: 'silverman-andersen', titulo: 'Test de Silverman-Andersen', ref: pubmed(13353856, 'Silverman y Andersen, Pediatrics 1956') },
  centor: { slug: 'centor-mcisaac', titulo: 'Criterios de Centor modificados (McIsaac)', ref: pubmed(9475915, 'McIsaac y cols., CMAJ 1998') },
  chads: { slug: 'cha2ds2-vasc', titulo: 'CHA₂DS₂-VASc y CHA₂DS₂-VA', fijos: { 'ch-edad': [50, 65, 75], 'ch-sexo': ['m'] }, tabla: 'Interpretación',
    extra: ['A₂ (+2): edad de 75 años o más', 'A (+1): edad de 65 a 74 años', 'Sc (+1): sexo femenino. Solo suma en CHA₂DS₂-VASc, no en CHA₂DS₂-VA'],
    nota: 'La tabla corresponde a pacientes de sexo masculino, en quienes ambos puntajes coinciden. En las mujeres, CHA₂DS₂-VASc suma 1 punto más.',
    ref: doi('10.1093/eurheartj/ehae176', 'Guía ESC 2024 de fibrilación auricular') },
  hasbled: { slug: 'has-bled', titulo: 'Escala HAS-BLED', ref: doi('10.1378/chest.10-0134', 'Pisters y cols., Chest 2010') },
  curb65: { slug: 'curb-65', titulo: 'CURB-65', ref: doi('10.1136/thorax.58.5.377', 'Lim y cols., Thorax 2003') },
  qsofa: { slug: 'qsofa', titulo: 'qSOFA', ref: doi('10.1001/jama.2016.0287', 'Sepsis-3, JAMA 2016') },
  childpugh: { slug: 'child-pugh', titulo: 'Escala de Child-Pugh', ref: doi('10.1002/bjs.1800600817', 'Pugh y cols., Br J Surg 1973') },
  alvarado: { slug: 'escala-de-alvarado', titulo: 'Escala de Alvarado', ref: doi('10.1016/S0196-0644(86)80993-3', 'Alvarado, Ann Emerg Med 1986') },
  wellstvp: { slug: 'wells-tvp', titulo: 'Escala de Wells para TVP', ref: doi('10.1056/NEJMoa023153', 'Wells y cols., N Engl J Med 2003') },
  findrisc: { slug: 'findrisc', titulo: 'FINDRISC', fijos: { 'fd-perim': [70, 90, 110] },
    extra: ['Perímetro abdominal en hombres: < 94 cm (0) · 94 a 102 cm (3) · > 102 cm (4)', 'Perímetro abdominal en mujeres: < 80 cm (0) · 80 a 88 cm (3) · > 88 cm (4)'],
    ref: doi('10.2337/diacare.26.3.725', 'Lindström y Tuomilehto, Diabetes Care 2003') },
  perc: { slug: 'regla-perc', titulo: 'Regla PERC', nota: 'Aplica solo si la probabilidad clínica de TEP ya es baja (< 15%). Es negativa cuando no se cumple ninguno de los 8 criterios.',
    ref: doi('10.1111/j.1538-7836.2004.00790.x', 'Kline y cols., J Thromb Haemost 2004') },
};

module.exports = { ALGORITMOS, CALCULADORAS };
