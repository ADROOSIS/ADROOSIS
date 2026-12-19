/*
 * Vademécum tal como lo muestra la app: datos de js/data.js más las
 * verificaciones por lotes de js/app.js. Lo usan build-guias.js y check-guias.js.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const lee = (f) => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');

module.exports = function vademecum() {
  const app = lee('app.js');
  const ini = app.indexOf('vademecumData.push(...vademecumTanda2);');
  const fin = app.indexOf('let vadPoblacion');
  if (ini < 0 || fin < ini) throw new Error('No se encontró el tramo de verificación del vademécum en js/app.js');
  const ctx = vm.createContext({ window: {}, document: {}, console });
  return vm.runInContext(lee('data.js') + '\n' + app.slice(ini, fin) + '\nvademecumData;', ctx, { timeout: 15000 });
};
