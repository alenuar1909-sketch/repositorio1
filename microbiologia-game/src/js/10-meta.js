/* ===== Metadatos: categorías, razonamiento, niveles, logros ===== */
MG.meta.cats = {
  bact: 'Bacteriología', viro: 'Virología', mico: 'Micología', para: 'Parasitología',
  inmu: 'Inmunología de las infecciones', diag: 'Diagnóstico microbiológico', trat: 'Tratamiento antimicrobiano',
  resi: 'Resistencia antimicrobiana', viru: 'Factores de virulencia', pato: 'Patogenia y mecanismos de enfermedad'
};
MG.meta.skills = {
  org: 'Identificación del microorganismo', clin: 'Interpretación de manifestaciones clínicas', met: 'Selección del método diagnóstico',
  res: 'Interpretación de resultados', tx: 'Selección del tratamiento', mol: 'Comprensión de mecanismos moleculares', comp: 'Identificación de complicaciones'
};
MG.meta.groups = {
  resp: 'Virus respiratorios', gi: 'Virus gastrointestinales', exan: 'Exantemáticos y congénitos', herp: 'Herpesvirus', neuro: 'Neurotropos y priones',
  hemo: 'Fiebres hemorrágicas', arbo: 'Arbovirus', hep: 'Hepatitis virales', vih: 'VIH y VPH', mico: 'Micosis', bact: 'Bacterias', para: 'Parásitos'
};
MG.meta.nonViral = ['mico', 'bact', 'para'];
MG.meta.areas = {
  urg: { n: 'Urgencias', c: '#ff6b6b' }, ce: { n: 'Consulta externa', c: '#2dd4bf' }, ped: { n: 'Pediatría', c: '#fbbf24' },
  hosp: { n: 'Hospitalización', c: '#60a5fa' }, uci: { n: 'Cuidados intensivos', c: '#c084fc' }
};
MG.meta.titles = ['Interno de pregrado', 'Médico residente R1', 'Médico residente R2', 'Médico residente R3', 'Médico adscrito', 'Infectólogo', 'Infectólogo senior', 'Jefe de servicio', 'Maestro clínico'];
MG.meta.levelXP = n => Math.round(120 * Math.pow(n, 1.55));            // XP acumulada para alcanzar el nivel n+1
MG.meta.levelOf = function (xp) { let n = 1; while (xp >= MG.meta.levelXP(n)) n++; return n; };
MG.meta.titleOf = lv => MG.meta.titles[Math.min(MG.meta.titles.length - 1, Math.floor((lv - 1) / 2))];
MG.meta.outcomes = {
  rec: { n: 'Paciente recuperado', c: '#34d399' }, sec: { n: 'Recuperado con complicaciones', c: '#fbbf24' },
  comp: { n: 'Complicación grave', c: '#fb923c' }, over: { n: 'GAME OVER', c: '#ef4444' }
};
MG.meta.ach = [
  { id: 'first', n: 'Primera guardia', d: 'Completa tu primer caso.', t: s => s.n >= 1 },
  { id: 'dx5', n: 'Diagnóstico preciso', d: 'Acierta el diagnóstico a la primera en 5 casos.', t: s => s.dxFirst >= 5 },
  { id: 'streak8', n: 'Racha clínica', d: 'Encadena 8 decisiones correctas seguidas.', t: s => s.best >= 8 },
  { id: 'perfect', n: 'Sin margen de error', d: 'Completa un caso sin ningún error.', t: s => s.perfect >= 1 },
  { id: 'perfect3', n: 'Mano firme', d: 'Completa 3 casos sin errores.', t: s => s.perfect >= 3 },
  { id: 'vir', n: 'Especialista en virología', d: 'Completa 8 casos de virología con ≥70 % de aciertos.', t: s => s.virDone >= 8 },
  { id: 'mic', n: 'Cazador de hongos', d: 'Completa 5 casos de micosis.', t: s => s.micDone >= 5 },
  { id: 'lab', n: 'Ojo de microscopista', d: 'Interpreta bien 10 resultados de laboratorio.', t: s => s.labGood >= 10 },
  { id: 'rx', n: 'Resistencia y tratamiento dominados', d: 'Acierta 10 decisiones de tratamiento.', t: s => s.txGood >= 10 },
  { id: 'rescue', n: 'Segunda oportunidad', d: 'Corrige un error y salva al paciente.', t: s => s.rescued >= 1 },
  { id: 'lvl5', n: 'Residente senior', d: 'Alcanza el nivel 5.', t: s => s.level >= 5 },
  { id: 'half', n: 'Mitad del temario', d: 'Completa la mitad de los casos disponibles.', t: s => s.n >= Math.ceil(s.total / 2) },
  { id: 'all', n: 'Hospital completo', d: 'Completa todos los casos disponibles.', t: s => s.n >= s.total && s.total > 0 }
];
