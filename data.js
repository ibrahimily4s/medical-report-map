/* Reference data and pure logic. No DOM here, so it can be tested on its own.
   Fallback ranges: ABIM Laboratory Test Reference Ranges (adult). Used only when a report prints no range. */
const RX = {};
{
  /* Unit families. Each key's first unit is canonical; the others convert to it. */
  const K = { 'k/ul': 1, '/ul': 1 / 1000, 'lakh/ul': 100 };
  const M = { 'm/ul': 1 };
  const CH = { 'mg/dl': 1, 'mmol/l': 38.67 };
  const EL = { 'meq/l': 1, 'mmol/l': 1 };
  const U = { 'u/l': 1 };
  /* key: [name, group, units, fallback range (string or [female, male]), aliases, what it is, high, low] */
  const C = {
    hgb: ['Hemoglobin', 'blood', { 'g/dl': 1, 'g/l': .1 }, ['12-16', '14-18'], 'hb|hgb|haemoglobin|hemoglobin blood|hemoglobin hb|haemoglobin hb|hb hemoglobin|hemoglobin hgb|hgb hemoglobin|haemoglobin estimation', 'The protein in red blood cells that carries oxygen around your body.', 'can come from dehydration, smoking, living at altitude, or the body making extra red cells.', 'is called anemia. Low iron, low B12, blood loss and long-term illness are common reasons.'],
    hct: ['Hematocrit', 'blood', { '%': 1, 'l/l': 100 }, ['37-47', '42-50'], 'hct|haematocrit|pcv|packed cell volume', 'The share of your blood that is made of red cells.', 'has similar causes to a high hemoglobin, including dehydration.', 'usually goes along with a low hemoglobin.'],
    rbc: ['Red blood cells', 'blood', M, '4.2-5.9', 'rbc|red blood cell count|red blood cells|rbc count|erythrocytes|total rbc count', 'How many red cells are in your blood.', 'can come from dehydration, smoking, or an inherited trait with many small cells.', 'can go with anemia.'],
    mcv: ['MCV', 'blood', { 'fl': 1 }, '80-98', 'mean corpuscular volume|mean cell volume', 'The average size of your red blood cells.', 'means larger cells. Low B12 or folate, alcohol, thyroid or liver problems and some medicines can do this.', 'means smaller cells. Low iron and inherited traits such as thalassemia are the usual reasons.'],
    mch: ['MCH', 'blood', { 'pg': 1 }, '28-32', 'mean corpuscular hemoglobin|mean cell hemoglobin|mean corpuscular haemoglobin', 'The average amount of hemoglobin in each red cell.', 'usually goes with larger cells.', 'usually goes with smaller cells, often from low iron.'],
    mchc: ['MCHC', 'blood', { 'g/dl': 1, 'g/l': .1, '%': 1 }, '33-36', 'mean corpuscular hemoglobin concentration|mean corpuscular haemoglobin concentration', 'How densely hemoglobin is packed in your red cells.', 'can be a sample problem or an inherited red cell shape.', 'is often seen with low iron.'],
    rdw: ['RDW', 'blood', { '%': 1 }, '9.0-14.5', 'rdw cv|red cell distribution width|rdw-cv', 'How much your red cells vary in size.', 'means a mix of sizes, often seen with low iron, B12 or folate.', 'is rarely important.'],
    wbc: ['White blood cells', 'blood', K, '4.0-11.0', 'wbc|white blood cell count|white blood cells|wbc count|leukocytes|total leucocyte count|tlc|total wbc count', 'The cells that fight infection.', 'is commonly from infection, inflammation, stress, smoking or steroid medicines.', 'can follow a viral infection or some medicines, and is lower for some people all their life.'],
    plt: ['Platelets', 'blood', K, '150-450', 'platelet count|plt', 'Small cell pieces that help blood clot.', 'can follow infection, inflammation or low iron.', 'can come from viral illness, medicines, liver disease or immune causes. Very low counts raise bleeding risk.'],
    neut: ['Neutrophils', 'blood', K, '2.0-8.25', 'absolute neutrophils|neutrophils absolute|neutrophils|absolute neutrophil count|anc|abs neutrophil count|abs neutrophils|neutrophil absolute count', 'White cells that fight bacteria first.', 'is commonly from bacterial infection, inflammation or steroids.', 'raises infection risk when it is very low.'],
    lymph: ['Lymphocytes', 'blood', K, '1.2-4.95', 'absolute lymphocytes|lymphocytes absolute|lymphocytes|lymphs absolute|absolute lymphocyte count|abs lymphocyte count|abs lymphocytes|alc', 'White cells that handle viruses and immune memory.', 'often follows a viral infection.', 'can come with acute illness, steroids or immune conditions.'],
    mono: ['Monocytes', 'blood', K, '0-0.66', 'absolute monocytes|monocytes absolute|monocytes|absolute monocyte count|abs monocyte count|abs monocytes|amc', 'White cells that clear debris and germs.', 'can come with recovery from infection or long-term inflammation.', 'is rarely important alone.'],
    eos: ['Eosinophils', 'blood', K, '0-0.33', 'absolute eosinophils|eosinophils absolute|eosinophils|absolute eosinophil count|abs eosinophil count|abs eosinophils|aec', 'White cells active in allergy and parasite infection.', 'is commonly from allergy, asthma, eczema, medicines or parasites.', 'is rarely important.'],
    baso: ['Basophils', 'blood', K, '0-0.11', 'absolute basophils|basophils absolute|basophils|absolute basophil count|abs basophil count|abs basophils|abc', 'The rarest white cells, involved in allergy.', 'can come with allergy or, rarely, a bone marrow condition.', 'is rarely important.'],
    ferr: ['Ferritin', 'iron', { 'ng/ml': 1, 'ug/l': 1 }, ['24-307', '24-336'], 'serum ferritin', 'Your iron stores.', 'can come from inflammation, liver problems, or too much iron.', 'means iron stores are running down, even before anemia shows.'],
    iron: ['Iron', 'iron', { 'ug/dl': 1, 'umol/l': 5.587 }, '50-150', 'serum iron|iron total|iron serum', 'Iron moving through your blood right now. It swings during the day.', 'can follow iron tablets or iron overload.', 'can come from low iron stores or inflammation.'],
    tibc: ['TIBC', 'iron', { 'ug/dl': 1, 'umol/l': 5.587 }, '250-310', 'iron binding capacity|total iron binding capacity', 'How much iron your blood could carry if it were full.', 'usually means the body is looking for more iron.', 'can come with inflammation, liver disease or iron overload.'],
    tsat: ['Transferrin saturation', 'iron', { '%': 1 }, '20-50', 'iron saturation|% saturation|% iron saturation|tsat|transferrin sat', 'How full your iron carriers are.', 'can point to too much iron.', 'supports low iron supply.'],
    b12: ['Vitamin B12', 'iron', { 'pg/ml': 1, 'pmol/l': 1.355 }, '200-800', 'b12|cobalamin|vit b12', 'A vitamin needed for nerves and for making blood.', 'is common with supplements.', 'can cause anemia, numbness, tingling and tiredness. Diet, metformin and absorption problems are common reasons.'],
    fol: ['Folate', 'iron', { 'ng/ml': 1, 'nmol/l': .4413 }, '1.8-9.0', 'folic acid|serum folate|folate serum', 'A B vitamin needed to make blood cells.', 'is common with supplements or fortified food.', 'can cause large red cells and anemia.'],
    a1c: ['Hemoglobin A1c', 'sugar', { '%': 1, 'mmol/mol': x => .0915 * x + 2.15 }, '4.0-5.6', 'a1c|hba1c|hb a1c|glycated hemoglobin|glycosylated hemoglobin|hemoglobin a1c with eag|glycated haemoglobin', 'Your average blood sugar over about the last 3 months.', 'means blood sugar has been running above the usual range.', 'can come from low sugars, or from conditions that shorten red cell life.'],
    gluf: ['Glucose, fasting', 'sugar', { 'mg/dl': 1, 'mmol/l': 18.016 }, '70-99', 'fasting glucose|fasting blood sugar|fbs|fasting plasma glucose|fpg|glucose fasting|blood sugar fasting', 'Your blood sugar after not eating for at least 8 hours.', 'means sugar is above the usual fasting range.', 'can cause shakiness, sweating or confusion, and matters most if you take diabetes medicine.'],
    glu: ['Glucose', 'sugar', { 'mg/dl': 1, 'mmol/l': 18.016 }, null, 'glucose serum|blood glucose|random blood sugar|rbs|glucose random|plasma glucose', 'Your blood sugar at the moment of the test. Eating changes it.', 'is expected after eating, so it depends on when you last ate.', 'can cause shakiness, sweating or confusion, and matters most if you take diabetes medicine.'],
    tc: ['Total cholesterol', 'lipid', CH, '<200', 'cholesterol|cholesterol total|serum cholesterol', 'All the cholesterol in your blood added together.', 'needs the LDL and HDL split to know what it means.', 'is usually not a concern.'],
    ldl: ['LDL cholesterol', 'lipid', CH, '<100', 'ldl|ldl c|ldl cholesterol calc|ldl chol calc nih|ldl cholesterol direct|ldl calculated|ldl-c|ldl-cholesterol|ldl chol calc', 'The cholesterol that builds up in artery walls.', 'raises the chance of heart attack and stroke over time. Your personal goal depends on your overall risk.', 'is generally good for arteries.'],
    hdl: ['HDL cholesterol', 'lipid', CH, ['≥50', '≥40'], 'hdl|hdl c|hdl-c|hdl-cholesterol', 'Cholesterol being carried away from arteries.', 'is usually fine.', 'goes with higher heart risk, often alongside high triglycerides.'],
    tg: ['Triglycerides', 'lipid', { 'mg/dl': 1, 'mmol/l': 88.57 }, '<150', 'triglyceride|tg|serum triglycerides', 'Fat in your blood, strongly affected by food, alcohol and sugar.', 'is common after eating, with weight gain, high sugar or alcohol. Very high levels can inflame the pancreas.', 'is usually not a concern.'],
    apob: ['Apolipoprotein B', 'lipid', { 'mg/dl': 1, 'g/l': 100 }, '<90', 'apob|apo b', 'A count of the particles that carry cholesterol into artery walls.', 'means more artery-clogging particles.', 'is generally good for arteries.'],
    lpa: ['Lipoprotein(a)', 'lipid', { 'mg/dl': 1 }, '<30', 'lp(a)|lipoprotein a|lpa', 'An inherited cholesterol particle. It barely changes through life.', 'is inherited and adds to heart risk. It is useful for family members to know.', 'is good.'],
    alt: ['ALT', 'liver', U, '10-40', 'alanine aminotransferase|sgpt|alt sgpt|sgpt alt|alt (sgpt)|sgpt/alt|alt/sgpt|sgpt / alt|alt / sgpt|s g p t|sgpt (alt)', 'An enzyme that leaks from liver cells when they are irritated.', 'is common with fatty liver, alcohol, medicines and viral hepatitis.', 'is not a concern.'],
    ast: ['AST', 'liver', U, '10-40', 'aspartate aminotransferase|sgot|ast sgot|sgot ast|ast (sgot)|sgot/ast|ast/sgot|sgot / ast|ast / sgot|s g o t|sgot (ast)', 'An enzyme found in liver and muscle.', 'can come from liver irritation or hard exercise.', 'is not a concern.'],
    alp: ['Alkaline phosphatase', 'liver', U, '30-120', 'alp|alk phos', 'An enzyme from bile ducts and bone.', 'can come from bile duct problems or active bone. It is normally high in pregnancy and growing teenagers.', 'is rarely important.'],
    ggt: ['GGT', 'liver', U, ['8-40', '9-50'], 'gamma gt|gamma glutamyl transferase|gamma glutamyl transpeptidase', 'A sensitive liver and bile duct enzyme.', 'can come from alcohol, fatty liver, medicines or bile duct problems.', 'is not a concern.'],
    bili: ['Bilirubin, total', 'liver', { 'mg/dl': 1, 'umol/l': 1 / 17.1 }, '0.3-1.0', 'total bilirubin|bilirubin total|bilirubin|serum bilirubin total', 'A yellow waste product from old red cells, cleared by the liver.', 'can be a harmless inherited trait (Gilbert), or a sign of liver, bile duct or red cell problems.', 'is not a concern.'],
    alb: ['Albumin', 'liver', { 'g/dl': 1, 'g/l': .1 }, '3.5-5.5', 'serum albumin|albumin serum', 'The main protein in blood, made by the liver.', 'usually means dehydration.', 'can come from illness, inflammation, liver or kidney protein loss, or poor nutrition.'],
    tp: ['Total protein', 'liver', { 'g/dl': 1, 'g/l': .1 }, '5.5-9.0', 'protein total|total proteins|serum protein', 'All the protein in your blood.', 'can come from dehydration or long-term inflammation.', 'can come from protein loss or poor nutrition.'],
    crea: ['Creatinine', 'kidney', { 'mg/dl': 1, 'umol/l': 1 / 88.4 }, ['0.50-1.10', '0.70-1.30'], 'serum creatinine|creatinine serum', 'Muscle waste that healthy kidneys clear.', 'can mean the kidneys are filtering less, or reflect dehydration, large muscles or creatine use.', 'usually reflects lower muscle mass.'],
    egfr: ['eGFR', 'kidney', { 'ml/min/1.73m2': 1, 'ml/min/1.73': 1, 'ml/min': 1, 'ml/min/1.73m^2': 1 }, '≥60', 'estimated gfr|gfr estimated|egfr ckd epi|egfr cr|egfr ckd-epi 2021|gfr', 'An estimate of how well your kidneys filter, worked out from creatinine.', 'is fine.', 'means less filtering. It has to stay low for more than 3 months before it counts as long-term kidney disease.'],
    bun: ['Urea nitrogen (BUN)', 'kidney', { 'mg/dl': 1 }, '8-20', 'bun|blood urea nitrogen|urea nitrogen', 'Protein waste that kidneys clear.', 'is common with dehydration, high protein intake or reduced kidney filtering.', 'is rarely important.'],
    uacr: ['Urine albumin/creatinine', 'kidney', { 'mg/g': 1, 'mg/gcreat': 1, 'ug/mg': 1, 'mg/mmol': 8.84 }, '<30', 'acr|uacr|albumin creatinine ratio|microalbumin creatinine ratio|albumin/creatinine ratio|urine albumin creatinine ratio|alb/creat ratio|microalbumin/creatinine ratio|microalbumin/creatinine ratio|albumin creatinine ratio (acr)', 'Protein leaking through the kidney filters into urine.', 'can be an early sign of kidney strain. Exercise, fever or infection can raise it briefly, so it is repeated.', 'is good.'],
    uric: ['Uric acid', 'kidney', { 'mg/dl': 1, 'umol/l': 1 / 59.48 }, '3.0-7.0', 'serum uric acid|urate', 'A waste product that can form crystals in joints.', 'can lead to gout or kidney stones in some people.', 'is rarely important.'],
    na: ['Sodium', 'salts', EL, '136-145', 'serum sodium|na', 'The main salt that controls water balance.', 'usually means not enough water.', 'can come from medicines, heart, kidney or liver problems, or too much water.'],
    k: ['Potassium', 'salts', EL, '3.5-5.0', 'serum potassium|k', 'A salt that keeps your heartbeat and muscles working.', 'can affect heart rhythm. It can also be false if the blood sample was damaged.', 'can cause weakness or heart rhythm problems. Water pills, vomiting and diarrhea are common reasons.'],
    cl: ['Chloride', 'salts', EL, '98-106', 'serum chloride|cl', 'A salt that travels with sodium.', 'often follows dehydration or salt fluids.', 'can follow vomiting or water pills.'],
    co2: ['Bicarbonate (CO2)', 'salts', EL, '23-30', 'co2|carbon dioxide|carbon dioxide total|bicarbonate|total co2|hco3', 'Shows the acid balance of your blood.', 'can follow vomiting, water pills or lung disease.', 'can come from kidney problems, diarrhea or uncontrolled diabetes.'],
    ca: ['Calcium', 'salts', { 'mg/dl': 1, 'mmol/l': 4.008 }, '8.6-10.2', 'serum calcium|calcium total|calcium serum', 'A mineral for bones, nerves and muscles.', 'is often from an overactive parathyroid gland or supplements, and should be rechecked.', 'can come with low albumin, low vitamin D or kidney disease.'],
    mg: ['Magnesium', 'salts', { 'mg/dl': 1, 'mmol/l': 2.431 }, '1.6-2.6', 'serum magnesium', 'A mineral for muscles, nerves and heart rhythm.', 'is mostly seen with kidney disease or magnesium products.', 'can come from water pills, acid reflux medicines, alcohol or diarrhea.'],
    phos: ['Phosphorus', 'salts', { 'mg/dl': 1, 'mmol/l': 3.097 }, '3.0-4.5', 'phosphate|serum phosphorus|inorganic phosphorus', 'A mineral that works with calcium in bone.', 'is mostly seen with reduced kidney function.', 'can come from low vitamin D or poor intake.'],
    vitd: ['Vitamin D, 25-hydroxy', 'bone', { 'ng/ml': 1, 'nmol/l': 1 / 2.496 }, '30-60', 'vitamin d|vitamin d3 25-oh|vitamin d3 (25-oh)|vitamin d3|25 oh vitamin d3|vitamin d total|vitamin d 25 oh|vitamin d 25-oh|25-oh vitamin d total|25(oh) vitamin d|25-hydroxy vitamin d|vitamin d 25-hydroxy|vitamin d 25 hydroxy|25-oh vitamin d|vit d|25 hydroxyvitamin d|25-hydroxyvitamin d|vitamin d 25-oh total', 'Your vitamin D stores, which help the body use calcium.', 'is usually from high-dose supplements.', 'is common with little sun, darker skin, or covered clothing. It matters most for bones.'],
    tsh: ['TSH', 'thyroid', { 'miu/l': 1, 'uiu/ml': 1, 'mu/l': 1, 'uu/ml': 1 }, '0.5-4.0', 'thyroid stimulating hormone|thyrotropin|tsh ultrasensitive|tsh 3rd generation', 'The signal your brain sends to the thyroid.', 'usually means the thyroid is slow and the brain is pushing it harder.', 'usually means the thyroid is overactive, or thyroid medicine is a bit strong.'],
    ft4: ['Free T4', 'thyroid', { 'ng/dl': 1, 'pmol/l': 1 / 12.87 }, '0.8-1.8', 't4 free|free thyroxine|ft4|t4 free direct', 'The main thyroid hormone, ready for use.', 'can mean an overactive thyroid.', 'can mean a slow thyroid.'],
    ft3: ['Free T3', 'thyroid', { 'pg/ml': 1, 'pmol/l': .651 }, '2.3-4.2', 't3 free|free triiodothyronine|ft3', 'The most active thyroid hormone.', 'can mean an overactive thyroid.', 'is common during other illness.'],
    crp: ['CRP', 'inflam', { 'mg/dl': 1, 'mg/l': .1 }, '≤0.8', 'c reactive protein|c-reactive protein|crp quantitative|crp (quantitative)|c reactive protein quantitative|c-reactive protein quantitative', 'A general marker of inflammation.', 'means inflammation somewhere, such as infection or injury. It does not say where.', 'is good.'],
    hscrp: ['hs-CRP', 'inflam', { 'mg/l': 1, 'mg/dl': 10 }, '<1.0', 'hscrp|high sensitivity crp|c-reactive protein cardiac|hs crp|high sensitivity c-reactive protein', 'A very sensitive inflammation marker, used for heart risk.', 'adds to heart risk if it stays up. A recent cold can raise it.', 'is good.'],
    esr: ['ESR', 'inflam', { 'mm/hr': 1, 'mm/h': 1, 'mm/1sthr': 1, 'mm/1sthour': 1 }, ['0-20', '0-15'], 'sed rate|erythrocyte sedimentation rate|sedimentation rate', 'A slow-changing marker of inflammation.', 'can come from inflammation, infection, anemia, pregnancy or older age.', 'is not a concern.'],
    inr: ['INR', 'clot', { '': 1, 'ratio': 1 }, null, 'pt inr|international normalized ratio|pt/inr', 'How long blood takes to clot, on a standard scale.', 'means slower clotting. This is the goal if you take warfarin.', 'is usually not a concern.'],
    ddim: ['D-dimer', 'clot', { 'ug/ml': 1, 'mg/l': 1 }, '<0.5', 'd dimer', 'A fragment left when clots break down.', 'has many causes, including age, infection, surgery and pregnancy. It cannot prove a clot by itself.', 'makes a clot less likely.'],
    trop: ['Troponin', 'heart', { 'ng/ml': 1, 'ng/l': 1 }, null, 'troponin i|troponin t|hs-troponin i|hs-troponin t|high sensitivity troponin i|high sensitivity troponin t', 'A protein released when heart muscle is injured.', 'can mean heart muscle injury and needs medical review the same day.', 'is good.'],
    bnp: ['BNP', 'heart', { 'pg/ml': 1, 'ng/l': 1 }, '<100', 'brain natriuretic peptide|b type natriuretic peptide', 'A hormone released when the heart is stretched.', 'can mean the heart is under strain.', 'makes heart failure less likely.'],
    ck: ['Creatine kinase', 'heart', U, ['30-135', '55-170'], 'ck|cpk|cpk total|total cpk|ck total|ck nac|creatine phosphokinase|creatinine phosphokinase|cpk nac', 'An enzyme from muscle.', 'is common after hard exercise, injury or some medicines, including statins.', 'is not a concern.'],
    lip: ['Lipase', 'sugar', U, '10-140', 'serum lipase', 'An enzyme from the pancreas.', 'can mean an irritated pancreas, especially with belly pain.', 'is rarely important.']
  };
  const G = {
    blood: ['Blood cells', 'marrow'], iron: ['Iron and B vitamins', 'marrow'], sugar: ['Blood sugar', 'pancreas'],
    lipid: ['Cholesterol and arteries', 'heart'], heart: ['Heart and muscle', 'heart'], liver: ['Liver', 'liver'],
    kidney: ['Kidneys', 'kidneys'], salts: ['Salts and minerals', 'vessels'], thyroid: ['Thyroid', 'thyroid'],
    bone: ['Bone health', 'bones'], inflam: ['Inflammation', 'spleen'], clot: ['Clotting', 'vessels'],
    urine: ['Urine test', 'bladder'], horm: ['Hormones', 'brain'], infect: ['Infection tests', 'spleen'], gut: ['Digestion', 'bowel'], pros: ['Prostate', 'prostate'], vit: ['Vitamins and minerals', 'vessels'], mark: ['Marker tests', 'vessels'], other: ['Other results', 'vessels']
  };
  /* Values labs phone through. Canonical units, adults. Published lists: Mayo Clinic Laboratories, University of Iowa. */
  const CRIT = { na: ['≤120', '≥160'], k: ['<2.8', '>6.2'], ca: ['≤6.5', '≥13'], glu: ['<50', '>450'], gluf: ['<50', '>450'], hgb: ['≤6', '≥20'], plt: ['≤40', '≥1000'], wbc: ['', '≥100'], neut: ['≤0.5', ''], inr: ['', '≥5'] };
  const BANDS = {
    a1c: [[0, 5.7, 'Below 5.7'], [5.7, 6.5, 'Prediabetes range'], [6.5, 14, 'Diabetes range'], 'ADA'],
    gluf: [[0, 100, 'Below 100'], [100, 126, 'Prediabetes range'], [126, 300, 'Diabetes range'], 'ADA'],
    egfr: [[0, 15, 'G5'], [15, 30, 'G4'], [30, 45, 'G3b'], [45, 60, 'G3a'], [60, 90, 'G2'], [90, 200, 'G1'], 'KDIGO'],
    uacr: [[0, 30, 'A1'], [30, 300.0001, 'A2'], [300.0001, 1e6, 'A3'], 'KDIGO'],
    hscrp: [[0, 1, 'Low risk'], [1, 3.0001, 'Average risk'], [3.0001, 1e4, 'High risk'], 'ABIM']
  };
  /* Tests without a full entry: [name pattern, group, organ, what it is]. First match wins. */
  const WHERE = [
    [/\bpsa\b|prostate.?specific/i, 'pros', 'prostate', 'A protein made by the prostate. It can rise with age, an enlarged gland, infection or cancer, so it is read together with an exam.'],
    [/amylase/i, 'gut', 'pancreas', 'An enzyme from the pancreas and the spit glands.'],
    [/\ba\s?[/:.]\s?g\b|\bag ratio|alb\w*\s?[/: ]\s?glob/i, 'liver', 'liver', 'Compares two blood proteins, albumin and globulin.'],
    [/(ast|sgot)\s?[/: ]\s?(alt|sgpt)|de ?ritis/i, 'liver', 'liver', 'Compares two liver enzymes, AST and ALT.'],
    [/fib.?4|\bapri\b/i, 'liver', 'liver', 'A score worked out from other results. Doctors use it to judge the chance of liver scarring.'],
    [/neutrophil\s?[/: -]\s?lymphocyte|\bnlr\b|\bplr\b|mentzer/i, 'blood', 'marrow', 'A number worked out from your blood count. It is read together with the count itself.'],
    [/p.?c\s?o2|p\s?o2|s[ap]o2|oxygen sat|o2 sat|carboxyh|meth(a)?emoglobin/i, 'salts', 'lungs', 'Shows how well your lungs and blood carry oxygen and carbon dioxide.'],
    [/base (excess|deficit)|^ph$/i, 'salts', 'vessels', 'Shows the acid balance of your body.'],
    [/\bldh\b|lactate dehydrogenase/i, 'other', 'vessels', 'An enzyme found in many parts of the body. It rises when cells are damaged, and does not say where.'],
    [/post.?prandial|\bppbs\b|\bppg\b/i, 'sugar', 'pancreas', 'Your blood sugar about 2 hours after eating.'],
    [/semen|sperm|motility|liquefaction/i, 'other', 'prostate', 'Part of a semen test, which looks at fertility.'],
    [/protein\s?[/: ]\s?creat|24 ?-?h.*urine|urine (protein|creatinine|sodium|potassium)/i, 'kidney', 'kidneys', 'Part of the picture of how your kidneys are working.'],
    [/insulin|c.?peptide|homa|fructosamine|(average|mean).*glucose|\beag\b|glucose|sugar/i, 'sugar', 'pancreas', 'Shows how the pancreas and your body handle sugar and food.'],
    [/hepatitis|hbs|\bhcv|\bhbv|\bhav\b|anti.?hb/i, 'infect', 'liver', 'Checks for a virus that infects the liver, or for protection from a vaccine.'],
    [/pylori/i, 'gut', 'stomach', 'Checks for a stomach germ that can cause ulcers.'],
    [/transglutaminase|\bttg\b|gliadin|endomysial|celiac|calprotectin|elastase|stool|fecal|faecal|\bfit\b/i, 'gut', 'bowel', 'Looks at how your gut is working, or for signs of irritation there.'],
    [/parathyroid|\bpth\b/i, 'bone', 'thyroid', 'Made by four tiny glands behind the thyroid. It controls calcium.'],
    [/thyro|\btpo\b|\btsi\b|\btrab\b|\bt3\b|\bt4\b/i, 'thyroid', 'thyroid', 'Looks at your thyroid gland, or at antibodies that affect it.'],
    [/cortisol|dhea|aldosterone|renin|metaneph/i, 'horm', 'kidneys', 'Linked to the adrenal glands, which sit on top of the kidneys and help control stress, salt and blood pressure.'],
    [/estradiol|estrogen|progesterone|\bamh\b|mullerian|\bhcg\b|pregnan/i, 'horm', 'uterus', 'A hormone linked to the ovaries, womb or pregnancy.'],
    [/\blh\b|luteini|\bfsh\b|follicle|prolactin|\bacth\b|\bigf|growth hormone/i, 'horm', 'brain', 'Linked to the pituitary, a small gland under the brain that directs other glands.'],
    [/testosterone|\bshbg\b|androgen/i, 'horm', 'vessels', 'A sex hormone carried in your blood. It changes with age and time of day.'],
    [/ca.?125/i, 'mark', 'uterus', 'A marker doctors sometimes follow over time. Many harmless conditions can raise it.'], [/ca.?19.?9/i, 'mark', 'pancreas', 'A marker doctors sometimes follow over time. Many harmless conditions can raise it.'], [/ca.?15.?3|ca.?27/i, 'mark', 'breast', 'A marker doctors sometimes follow over time. Many harmless conditions can raise it.'], [/\bcea\b|carcinoembry/i, 'mark', 'bowel', 'A marker doctors sometimes follow over time. Smoking and harmless conditions can raise it.'], [/\bafp\b|fetoprotein/i, 'mark', 'liver', 'A marker linked to the liver, and to pregnancy.'],
    [/homocyst|non.?hdl|vldl|chol|\bapo|ldl|hdl|lipid/i, 'lipid', 'heart', 'Part of the picture of fats in your blood and your artery health.'],
    [/ck.?mb|probnp|natriuretic|myoglobin|troponin/i, 'heart', 'heart', 'Shows strain on, or injury to, heart muscle.'],
    [/bilirubin|globulin|a\/g|ammonia|alanine|aspartate|alk|gamma/i, 'liver', 'liver', 'Part of the picture of how your liver is working.'],
    [/rheumatoid|\bra factor|\brf\b|\bccp\b|citrull|hla.?b27/i, 'inflam', 'joints', 'Looks for antibodies linked to joint inflammation. It can be positive in people without disease.'],
    [/\bana\b|antinuclear|dsdna|complement|\bc3\b|\bc4\b|procalcitonin|interleukin|\banca\b/i, 'inflam', 'spleen', 'Looks at how your immune system is behaving.'],
    [/specific gravity|ketone|nitrite|leuk\w* esterase|urobilin|epithelial|bacteria|\bcasts?\b|crystal|mucus|urine|urinal|pus cells|clarity|appearance|colou?r\b/i, 'urine', 'bladder', 'Part of a urine test. It can point to infection, dehydration, or kidney and sugar problems.'],
    [/bun.?\/|cystatin|\burea\b|microalbumin|creat/i, 'kidney', 'kidneys', 'Part of the picture of how well your kidneys filter.'],
    [/plateletcrit|\bpct\b|p.?lcr|\bhb ?[afscde]2?\b|neutro|lympho|mono(cyte|s)\b|eosino|baso|\bband|blast|granul|nrbc|retic|\bmpv\b|\bpdw\b|sickle|electrophoresis|h(a)?emoglobin|blood (group|type)|\babo\b|\brh\b|platelet|\bcells?\b/i, 'blood', 'marrow', 'Part of the picture of your blood cells, which are made in bone marrow.'],
    [/prothrombin|\bpt\b|ptt|\bmnpt\b|thrombin time|thromboplastin|bleeding time|clotting time|fibrinogen|factor|protein [cs]\b|antithrombin/i, 'clot', 'vessels', 'Shows how your blood clots.'],
    [/transferrin|\biron\b|uibc/i, 'iron', 'marrow', 'Part of the picture of your iron.'],
    [/\baso|hiv|vdrl|syphil|\brpr\b|trepon|covid|sars|influenza|dengue|malaria|widal|typh|\big[gmae]\b|immunoglob|\bebv\b|\bcmv\b|lyme|chlamyd|gonorr|tubercul|quantiferon|rubella|varicella|measles|herpes|culture|toxoplas/i, 'infect', 'spleen', 'Checks for an infection, or for your body’s defence against one.'],
    [/osmol|anion|lactate|lactic|chloride|sodium|potassium|calcium/i, 'salts', 'vessels', 'Part of the balance of salts and acids in your blood.'],
    [/vitamin|zinc|copper|selenium|\blead\b|manganese|chromium|carotene/i, 'vit', 'vessels', 'A vitamin or mineral carried in your blood.']
  ];
  const where = (n, s) => { if (/urine/i.test(s || '') && !/creat|albumin/i.test(n)) return ['urine', 'bladder', 'Part of a urine test. It can point to infection, dehydration, or kidney and sugar problems.']; const w = WHERE.find(w => w[0].test(n)); return w ? w.slice(1) : ['other', /stool/i.test(s || '') ? 'bowel' : 'vessels', '']; };
  const nk = s => String(s || '').toLowerCase().replace(/[,.:]/g, ' ').replace(/\s+/g, ' ').trim();
  const AL = {};
  for (const k in C) for (const a of [C[k][0], ...C[k][4].split('|')]) AL[nk(a)] = k;
  /* More ways labs print the same names, from sample reports of labs in the US, India and the Gulf */
  const MORE = { hgb: 'hemoglobin (hb)|hb (hemoglobin)|haemoglobin hgb|blood hemoglobin|hemoglobin concentration|haemoglobin concentration|hemoglobin estimation|haemoglobin level', hct: 'hematocrit value|haematocrit value|haematocrit pcv|hematocrit pcv|packed cell volume pcv|pcv hct', rbc: 'r b c|r b c count|red blood cell|total rbc|red cell count|erythrocyte count|erythrocyte rbc count|rbc total count|rbc erythrocyte count|total red blood cell count', mcv: 'mean cell volume mcv|mean corpuscular volume mcv|mean red cell volume', mch: 'mean cell haemoglobin|mean corpuscular hb|mean cell hb|mean corp hgb|mean corp hb|mean corpus hb', mchc: 'mean cell hemoglobin concentration|mean cell haemoglobin concentration|mean cell hb conc|mean corpuscular hb conc|mean corpuscular hb concn|mean corp hgb conc|mean corpuscular hemoglobin conc|mean corpuscular haemoglobin conc|mean cell haemoglobin con|mean cell hemoglobin con|mean corp hb conc', rdw: 'red cell dist width|rbc distribution width|rbc distrib width|rbc distribution width cv|red cell distribution width cv|red blood cell distribution width', wbc: 'w b c|w b c count|wcc|white blood cell|total leukocyte count|total leucocytes count|total leucocytes|leucocytes|leucocyte count|leukocyte count|total white blood cell count|total white cell count|white cell count|total leucocytes wbc count|total wbc|wbc total count|wbc total', plt: 'plts|platelet|plt count|platelets count|thrombocytes|thrombocyte count|total platelet count', neut: 'neutrophil|neutrophils count|neutrophil count|absolute neutrophils count|neutro abs|neutrophils abs|neut abs|neutrophil absolute', lymph: 'lymphocyte|lymphocyte count|absolute lymphocytes count|lymphs|lymphocyte absolute|lymph abs|lymphocytes abs|lymphocyte absolute count', mono: 'monocyte|monocyte count|absolute monocytes count|monocyte absolute|mono abs|monocytes abs|monos abs|monos', eos: 'eosinophil|eosinophil count|absolute eosinophils count|eosinophil absolute|eos abs|eosinophils abs|eos', baso: 'basophil|basophil count|absolute basophils count|basophil absolute|baso abs|basophils abs|basos|baso', ferr: 'ferritin serum|ferritin level', iron: 'iron level|iron fe', tibc: 'tibc total iron binding capacity|total iron binding capacity tibc|iron bind cap', tsat: 'transferrin saturation index|percent saturation|iron % saturation', b12: 'vitamin b12 level|vitamin b-12|cyanocobalamin|vitamin b12 cyanocobalamin|vitamin b12 cobalamin', fol: 'folate folic acid|folic acid serum', a1c: 'hba1c glycosylated hemoglobin|hba1c glycated hemoglobin|glycosylated hemoglobin hba1c|glycated hemoglobin hba1c|glycated haemoglobin hba1c|glyco hemoglobin|glycohemoglobin|hemoglobin a1c hba1c|hb a1c level|hba1c level|a1c hemoglobin|glycosylated haemoglobin', gluf: 'glucose fasting f|fasting glucose level|glucose f|plasma glucose fasting|glucose fasting plasma|fasting blood glucose|blood glucose fasting|sugar fasting', glu: 'glucose random|random blood sugar|rbs|blood glucose|glucose serum|serum glucose|plasma glucose|random glucose|blood sugar|blood sugar random|glucose level|glucose plasma', tc: 'total cholesterol level|cholesterol serum|s cholesterol|chol total|t cholesterol|cholesterol level', ldl: 'calculated ldl|cholesterol ldl|cholesterol ldl calculated|cholesterol ldl direct|ldl cholesterol calculated|ldl cholesterol level|low density lipoprotein|low density lipoprotein ldl|ldl cholesterol calculation|calculated ldl cholesterol|ldl c nih calc|ldl chol|ldl cholesterol calculated nih|ldl direct|direct ldl|ldl c calculated', hdl: 'cholesterol hdl|cholesterol hdl direct|hdl cholesterol direct|high density lipoprotein|hdl cholesterol level|hdl chol|hdl direct', tg: 'triglycerides level|triglycerides serum|trigs', apob: 'apolipoprotein b 100|apo b 100', lpa: 'lipoprotein (a)|lp a', alt: 'alanine transaminase|alanine aminotransferase alt|sgpt alanine transaminase|alanine transaminase sgpt|alt sgpt level|alanine aminotransferase sgpt|alanine aminotransferase alt sgpt|sgpt alt level', ast: 'aspartate transaminase|aspartate aminotransferase ast|aspartate transaminase sgot|aspartate aminotransferase sgot|sgot ast level|aspartate aminotransferase ast sgot', alp: 'alkaline phosphatase alp|alkaline phosphatase s|alkaline phosphatase total|alk phosphatase|serum alkaline phosphatase', ggt: 'ggtp|gamma gt ggt|gamma glutamyl transferase ggt|gamma glutamyltransferase|gamma glutamyl transferase ggtp|gamma-glutamyl transferase|ggt gamma gt', bili: 'bilirubin total serum|t bilirubin|total bilirubin serum|bilirubin total level|bili total', alb: 'albumin level|s albumin', tp: 'protein total serum|total protein serum|total protein level', crea: 'creatinine level|s creatinine|creat|cr|creatinine with egfr', egfr: 'egfr creatinine|estimated glomerular filtration rate|glomerular filtration rate|egfr non-afr american|egfr if nonafricn am|glomerular filtration rate estimated|estimated glomerular filtration rate egfr|egfr by ckd epi|egfr by ckd-epi|gfr est|est gfr|egfr ckd epi 2021', bun: 'urea nitrogen blood|blood urea nitrogen bun|urea nitrogen bun|bun urea nitrogen|blood urea nitrogen level', uacr: 'urine albumin/creatinine ratio|albumin/creat ratio|alb/creat ratio random urine|uacr ratio', uric: 'uric acid serum|uric acid level|s uric acid', na: 'sodium na|sodium na+|sodium level|sodium serum', k: 'potassium k|potassium k+|potassium level|potassium serum', cl: 'chloride cl|chloride cl-|chloride level|chloride serum', co2: 'bicarbonate|co2 total|co2 content|bicarbonate hco3|hco3-|carbon dioxide co2|carbon dioxide level|bicarb', ca: 'calcium level|calcium ca|total calcium', mg: 'magnesium mg|magnesium level|magnesium serum', phos: 'phosphorus inorganic|phosphorus level|serum phosphate|phosphorous|phosphorus serum|inorganic phosphate', vitd: '25-hydroxy vitamin d total|vitamin d 25 hydroxy total|vitamin d 25-hydroxy total|25-oh vitamin d3|vitamin d 25-oh|vitamin d level|vitamin d 25 oh total|25 oh vitamin d|25-hydroxy vitamin d3|25 hydroxy vitamin d', tsh: 'thyroid stimulating hormone tsh|tsh thyroid stimulating hormone|tsh level|tsh serum|tsh ultra sensitive|ultrasensitive tsh|ultra tsh|thyroid stimulating hormone ultrasensitive|tsh w reflex to ft4|s tsh', ft4: 'free t4 level|free thyroxine ft4|thyroxine free|t4 free ft4|t4 free level|free t4 ft4', ft3: 'free t3 level|free triiodothyronine ft3|triiodothyronine free|t3 free ft3|free t3 ft3', crp: 'crp level|c reactive protein crp|c-reactive protein crp|c reactive protein level', hscrp: 'crp hs|hs c reactive protein|hs-crp level|high sensitive crp|c reactive protein high sensitivity|c-reactive protein high sensitivity|c-reactive protein hs|cardio crp', esr: 'esr westergren|erythrocyte sedimentation rate esr|esr 1 hr|esr 1st hour|esr 1 hour|sedimentation rate westergren|sed rate by modified westergren', inr: 'pt inr|inr pt|inr value|international normalized ratio|international normalised ratio|inr ratio|prothrombin time inr', ddim: 'd-dimer quantitative|d dimer quantitative', trop: 'troponin i|troponin t|hs troponin|hs-troponin i|high sensitivity troponin|high sensitivity troponin i|troponin i high sensitivity', bnp: 'bnp level|b-type natriuretic peptide', ck: 'creatine kinase ck|creatine kinase total|ck total level|creatinine kinase|cpk creatine phosphokinase', lip: 'lipase level|lipase serum' };
  for (const k in MORE) for (const a of MORE[k].split('|')) AL[nk(a)] ??= k;
  const keyOf = (n, spec) => {
    const z = nk(n).replace(/[*†#]+/g, '').replace(/^(.{5,}?) (?:s|p|b)$/, '$1').replace(/\){2,}/g, ')').replace(/\s+/g, ' ').trim(), bare = z.replace(/\s*\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim(), q = x => x.replace(/^(s|serum|plasma|blood)[ -]+/, '').replace(/[ -]+(serum or plasma|serum|plasma|whole blood|edta|calculated|calc|value|level|automated|photometric|direct method|\(?cal\)?)$/, '').trim();
    let k = AL[z] || AL[bare] || AL[q(z)] || AL[q(bare)] || '';
    /* "ESR - Erythrocyte Sedimentation Rate": both halves must mean the same test */
    if (!k && / - /.test(z)) { const h = z.split(' - '), a = h.map(x => AL[x.trim()]); if (h.length === 2 && a[0] && a[0] === a[1]) k = a[0]; }
    /* "PCV (Packed Cell Volume)" or "Hematocrit Value, Hct": the short form beside an unusual long form */
    if (!k && !/free|fetal|foetal|urine|ratio|anti|index|absolute|\//.test(z)) { const m = z.match(/^(.{3,}?)\s*\(([a-z0-9]{2,6}(?:\s?count)?)\)(?:\s*count)?$/) || String(n).match(/^(.{5,}?),\s*([A-Z][A-Za-z0-9]{1,4})\s*$/); if (m) k = AL[nk(m[2])] || ''; if (k && /^(k|na|cl|ca|cr|tg)$/.test(nk(m[2]))) k = ''; }
    if (/urine|csf|stool|fluid|saliva/i.test(spec || '') && k !== 'uacr') return '';
    return k;
  };
  const SUP = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };
  const unit = u => {
    let s = String(u || '').toLowerCase().replace(/[µμ]/g, 'u').replace(/[⁰¹²³⁴-⁹]/g, c => SUP[c]).replace(/\s+/g, '')
      .replace(/mcg/g, 'ug').replace(/mcmol/g, 'umol').replace(/mciu/g, 'uiu').replace(/mcl|mm\^?3|cu\.?mm|cumm|cmm|c\.mm/g, 'ul').replace(/^[x×*](?=10)/, '');
    if (s === 'ul' && /c/i.test(u)) s = '/ul';
    const m = s.match(/^10[\^ex×*(]*(\d{1,2})\)?\/(ul|l)$/);
    if (m) { const p = +m[1] - (m[2] === 'l' ? 6 : 0); s = p === 3 ? 'k/ul' : p === 6 ? 'm/ul' : s; }
    return s.replace(/^(thou|thousand|thousands)\/ul$/, 'k/ul').replace(/^(mil|mill|million|millions)\/ul$/, 'm/ul').replace(/^cells?\/ul$/, '/ul')
      .replace(/^lakhs?\/ul$/, 'lakh/ul').replace(/^iu\/l$/, 'u/l').replace(/^gm\/dl$|^g%$|^gms\/dl$/, 'g/dl');
  };
  const canon = (k, v, u) => {
    if (!k || v == null) return null;
    const c = C[k][2][unit(u)];
    return c == null ? null : typeof c === 'function' ? c(v) : v * c;
  };
  const clean = s => String(s == null ? '' : s).replace(/[\u2010-\u2015\u2212]/g, '-').replace(/[≤]|<\s*(or)?\s*=/gi, '≤').replace(/[≥]|>\s*(or)?\s*=/gi, '≥').trim();
  /* 5,4 is 5.4 and 0,125 is 0.125. 7,200 and 2,45,000 are thousands. */
  const num = s => parseFloat(/^\d+,(\d{1,2}|\d{4,})$|^0,\d+$/.test(s) ? s.replace(',', '.') : s.replace(/,/g, ''));
  const value = s => {
    const m = clean(s).match(/^([<>≤≥])?\s*(-?\d[\d,]*(?:\.\d+)?|-?\.\d+)$/);
    return m ? { op: m[1] || '', v: num(m[2]) } : null;
  };
  const range = s => {
    s = clean(s).replace(/\s*\([^)]*\)\s*$/, '');
    const ng = s.match(/^(-\s?\d+\.?\d*)\s*(?:to|-)\s*([+-]?\s?\d+\.?\d*)$/); if (ng) { const a = parseFloat(ng[1].replace(/\s/g, '')), b = parseFloat(ng[2].replace(/[\s+]/g, '')); return a < b ? { lo: a, hi: b } : null; }
    const n = s.match(/\d[\d,]*(?:\.\d+)?|\.\d+/g);
    if (!n || n.length > 2) return null;
    if (n.length === 2) {
      if (!/\d\s*(-|to)\s*[.\d]/i.test(s)) return null;
      const [a, b] = n.map(num); return a < b ? { lo: a, hi: b } : null;
    }
    const v = num(n[0]);
    if (/≤|up to|upto|max/i.test(s)) return { hi: v };
    if (/≥|or (more|above|higher)/i.test(s)) return { lo: v };
    if (/<|less|below|under/i.test(s)) return { hi: v, hx: 1 };
    if (/>|greater|above|over/i.test(s)) return { lo: v, lx: 1 };
    return null;
  };
  /* Works out, from the whole report, whether commas are decimal points, and writes every number one way. */
  const tidy = rows => {
    const all = rows.map(r => r.v + ' ' + r.r).join(' '), eu = (all.match(/\d,\d{1,2}(?![\d,])/g) || []).length > (all.match(/\d\.\d/g) || []).length; let n = 0;
    const fix = (t, dec) => { let z = t; if (/^\d{1,3}(\.\d{3})+,\d+$/.test(t)) z = t.replace(/\./g, '').replace(',', '.'); else if (/^\d+,(\d{1,2}|\d{4,})$|^0,\d+$/.test(t) || ((eu || dec) && /^\d{1,3},\d{3}$/.test(t))) z = t.replace(',', '.'); else if (eu && /^\d{1,3}(\.\d{3})+$/.test(t) && !/^0/.test(t)) z = t.replace(/\./g, ','); if (z !== t) n++; return z; };
    const T = /\d[\d.,]*\d|\d/g;
    rows.forEach(r => {
      const sg = /gravity|\bs\.?g\b/i.test(r.n); r.v = String(r.v || '').replace(T, t => fix(t, sg)); r.r = String(r.r || '').replace(T, t => fix(t, sg));
      /* 7.200 beside a range of 4,000 to 11,000 can only be 7,200 */
      if (/^\d{1,3}\.\d{3}$/.test(r.v) && /\d,\d{3}/.test(r.r)) { const g = range(r.r), v = parseFloat(r.v), m = g && (g.hi ?? g.lo); if (m && v < m / 100 && v * 1000 < m * 30) { r.v = r.v.replace('.', ','); n++; } }
    });
    return n;
  };
  const place = (x, r) => {
    const { v, op } = x, lo = r.lo, hi = r.hi;
    const above = hi != null && (r.hx ? v >= hi : v > hi), below = lo != null && (r.lx ? v <= lo : v < lo);
    if (!op) return above ? 'high' : below ? 'low' : 'in';
    if (op === '<' || op === '≤') return lo != null && v <= lo ? 'low' : hi != null && v <= hi && lo == null ? 'in' : 'unk';
    return hi != null && v >= hi ? 'high' : lo != null && v >= lo && hi == null ? 'in' : 'unk';
  };
  const hit = (v, t) => { if (!t) return false; const n = parseFloat(t.slice(1)); return t[0] === '≤' ? v <= n : t[0] === '≥' ? v >= n : t[0] === '<' ? v < n : v > n; };
  /* Turn one stored row into everything the screen needs. */
  /* A number the reader is unsure of is shown, but never called high or low until someone confirms it. */
  const read = (r, rep) => { const o = read0(r, rep); if (r.hold && o.x) { o.hc = o.crit || ''; o.crit = ''; o.st = 'ask'; o.c = null; o.near = false; delete o.band; } return o; };
  const read0 = (r, rep) => {
    const k = keyOf(r.n, r.s), x = value(r.v), adult = !(rep.age !== '' && rep.age != null && +rep.age < 18);
    const w = k ? null : where(String(r.n || ''), r.s), g0 = k ? C[k][1] : w[0], o = { ...r, k, x, g: g0, org: k ? G[g0][1] : w[1], what: k ? C[k][5] : w[2], name: k ? C[k][0] : r.n, src: '', rg: null, st: 'text' };
    if (!x) { o.st = /^(a|abn|abnormal|h|l|hh|ll|\*)$/i.test((r.f || '').trim()) ? 'flag' : 'text'; return o; }
    o.c = canon(k, x.v, r.u);
    o.rg = range(r.r); o.src = o.rg ? 'lab' : ''; o.rt = o.rg ? r.r : '';
    if (!o.rg && !r.r && k && o.c != null && adult && C[k][3]) {
      const fb = C[k][3], t = Array.isArray(fb) ? (rep.sex === 'F' ? fb[0] : rep.sex === 'M' ? fb[1] : null) : fb;
      /* Fallback applies in the canonical unit only, so no range is silently rescaled. */
      const conv = C[k][2][unit(r.u)];
      if (t && conv === 1) { o.rg = range(t); o.rt = t; o.src = 'gen'; }
    }
    o.st = o.rg ? place(x, o.rg) : 'unk';
    if (adult && o.c != null && CRIT[k] && !(x.op)) {
      if (hit(o.c, CRIT[k][0])) { o.crit = 'low'; } else if (hit(o.c, CRIT[k][1])) { o.crit = 'high'; }
      if (o.crit) o.st = o.crit;
    }
    if (k === 'trop' && o.st === 'high') o.crit = 'high';
    if (o.st === 'unk' && /^(h|l|hh|ll|a|abnormal|high|low)$/i.test((r.f || '').trim())) o.st = 'flag';
    if (BANDS[k] && o.c != null && adult && !x.op) { const b = BANDS[k].find(b => Array.isArray(b) && o.c >= b[0] && o.c < b[1]); if (b) o.band = [b[2], BANDS[k][BANDS[k].length - 1]]; }
    if (o.rg && (o.st === 'high' || o.st === 'low') && !o.crit) {
      const { lo, hi } = o.rg, w = lo != null && hi != null ? hi - lo : (hi ?? lo), d = o.st === 'high' ? x.v - hi : lo - x.v;
      o.near = d <= w * .1 && d <= Math.abs(o.st === 'high' ? hi : lo) * .1;
    }
    return o;
  };
  const out = o => o.st === 'high' || o.st === 'low' || o.st === 'flag';
  /* Problems worth a human look before anything is shown. */
  const checks = (rows, srcText) => {
    const flat = s => clean(s).toLowerCase().replace(/\s+/g, ' '), T = srcText ? flat(srcText) : '';
    const R = rows.map(r => ({ ...read0(r, { sex: '', age: '' }), is: [], soft: 0 }));
    R.forEach((o, i) => {
      const r = rows[i];
      if (!String(r.n || '').trim()) o.is.push('Name is missing.');
      if (!String(r.v || '').trim()) o.is.push('Value is missing.');
      if (r.r && !range(r.r) && ++o.soft) o.is.push('This range could not be read as one low and high limit, so it will not be used.');
      if (T && r.q) {
        const q = flat(r.q);
        if (!T.includes(q)) o.is.push('The quoted line was not found word for word in your report.');
        else if (!q.replace(/[,\s]/g, '.').includes(flat(r.v).replace(/[,\s]/g, '.'))) o.is.push('This value is not in the quoted line.');
      }
      if (r.dbl) o.is.push(r.dbl);
      if (o.k && o.x && o.c == null && !(o.g === 'blood' && unit(r.u) === '%') && ++o.soft) o.is.push(r.u ? 'This unit is not recognised, so safety checks are off for this line.' : 'Add the unit. Without it, safety checks are off for this line.');
      if (o.x && o.rg && o.src === 'lab') {
        const f = /^(h|hh|high|l|ll|low)$/i.test((r.f || '').trim()) ? r.f.trim()[0].toLowerCase() : '';
        const m = { high: 'h', low: 'l', in: '' }[place(o.x, o.rg)];
        if (m != null && f && f !== m) o.is.push('The lab printed ' + (f === 'h' ? 'High' : 'Low') + ', but the value and range say otherwise.');
        if (m && !f && !r.sure && rows.some(z => z.f)) o.is.push('Outside its range, but no High or Low mark was read. Check the numbers.');
        if (r.sure != null && /^\d{3,}$/.test(r.v) && /\.\d/.test(r.r) && o.rg.hi && o.x.v > o.rg.hi * 3 && [10, 100].some(k => o.x.v / k > (o.rg.lo || 0) / 2 && o.x.v / k < o.rg.hi * 2)) o.is.push('A decimal point may be missing here. Check it against the picture.');
        const top = o.rg.hi ?? o.rg.lo * 3;
        if (o.x.v > top * 20 || (o.rg.lo > 0 && o.x.v < o.rg.lo / 20)) o.is.push('Very far from its range. Check the decimal point and unit.');
      }
    });
    const one = k => { const a = R.filter(o => o.k === k && o.c != null && !o.x.op); return a.length === 1 ? a[0] : null; };
    const tie = (ks, calc, k, tol, msg) => { const a = ks.map(one), t = one(k); if (a.every(Boolean) && t) { const e = calc(...a.map(o => o.c)); if (Math.abs(e - t.c) > Math.abs(t.c) * tol) t.is.push(msg + ' works out near ' + e.toFixed(1) + '. One of these numbers may be misread.'); } };
    tie(['hct', 'rbc'], (h, r) => h * 10 / r, 'mcv', .06, 'From hematocrit and red cells, MCV');
    tie(['hgb', 'rbc'], (h, r) => h * 10 / r, 'mch', .06, 'From hemoglobin and red cells, MCH');
    tie(['ldl', 'hdl', 'tg'], (l, h, t) => l + h + (t < 400 ? t / 5 : 0), 'tc', .15, 'From the parts, total cholesterol');
    tie(['iron', 'tibc'], (i, t) => i / t * 100, 'tsat', .1, 'From iron and TIBC, saturation');
    return R;
  };
  const egfr = (cr, age, f) => { const q = cr / (f ? .7 : .9); return 142 * Math.min(q, 1) ** (f ? -.241 : -.302) * Math.max(q, 1) ** -1.2 * .9938 ** age * (f ? 1.012 : 1); };
  const pick = R => k => R.find(o => o.k === k && o.c != null && !o.x.op) || null;
  const derived = (R, rep) => {
    const g = pick(R), a = +rep.age, adult = a >= 18, D = [], n = (x, d) => x.toFixed(d);
    const add = (n2, v, u, f, note) => D.push({ n: n2, v, u, f, note });
    const cr = g('crea');
    if (cr && adult && rep.sex) add('eGFR, CKD-EPI 2021', Math.round(egfr(cr.c, a, rep.sex === 'F')), 'mL/min/1.73 m²', 'creatinine ' + n(cr.c, 2) + ', age ' + a + ', ' + (rep.sex === 'F' ? 'female' : 'male'), 'Assumes steady state. Unreliable in acute kidney injury, pregnancy, or extremes of muscle mass.');
    const tc = g('tc'), h = g('hdl'); if (tc && h) add('Non-HDL cholesterol', Math.round(tc.c - h.c), 'mg/dL', 'total ' + n(tc.c, 0) + ' minus HDL ' + n(h.c, 0), 'Goals sit about 30 mg/dL above the matching LDL goal.');
    const fe = g('iron'), ti = g('tibc'); if (fe && ti && !g('tsat')) add('Transferrin saturation', n(fe.c / ti.c * 100, 1), '%', 'iron ' + n(fe.c, 0) + ' / TIBC ' + n(ti.c, 0), 'Below 20% supports reduced iron supply. Iron varies through the day.');
    const as = g('ast'), al = g('alt'), p = g('plt'); if (as && al && p && adult) add('FIB-4', n(a * as.c / (p.c * Math.sqrt(al.c)), 2), '', '(age ' + a + ' × AST ' + n(as.c, 0) + ') / (platelets ' + n(p.c, 0) + ' × √ALT ' + n(al.c, 0) + ')', 'Under 1.3 makes advanced fibrosis unlikely; over 2.67 raises concern. Validated mainly at ages 35 to 65.' + (a < 35 || a > 65 ? ' This patient is outside that age band.' : ''));
    const s = g('na'), cl = g('cl'), b = g('co2'); if (s && cl && b) add('Anion gap', n(s.c - cl.c - b.c, 0), 'mEq/L', n(s.c, 0) + ' minus ' + n(cl.c, 0) + ' minus ' + n(b.c, 0), 'Compare with the reporting lab’s own range. Low albumin lowers it.');
    const ca = g('ca'), ab = g('alb'); if (ca && ab && ab.c < 4) add('Albumin-corrected calcium', n(ca.c + .8 * (4 - ab.c), 1), 'mg/dL', n(ca.c, 1) + ' + 0.8 × (4.0 minus ' + n(ab.c, 1) + ')', 'An approximation. Ionized calcium is preferred if the result matters.');
    return D;
  };
  /* Results that belong together. Each states what the numbers show, never a diagnosis. */
  const patterns = (R, rep) => {
    const g = pick(R), P = [], adult = !(rep.age !== '' && +rep.age < 18), s = k => g(k)?.st, L = (...k) => k.map(g).filter(Boolean);
    const add = (t, p, d, q, rows) => P.push({ t, p, d, q, rows });
    const fe = s('ferr') === 'low', small = s('mcv') === 'low', hb = s('hgb') === 'low', sat = s('tsat') === 'low';
    if (fe) add(hb ? 'Low iron stores with low hemoglobin' : 'Low iron stores', 'Your body’s iron reserve is low' + (hb ? ', and your blood is carrying less oxygen than usual. That can cause tiredness, breathlessness or feeling cold.' : ', though your hemoglobin is not low.') + ' The next step is finding out why: diet, periods, blood loss in the gut or poor absorption are the usual reasons.', 'Low ferritin' + [small && ' with microcytosis', sat && ' and reduced transferrin saturation'].filter(Boolean).join('') + ': consistent with iron deficiency' + (hb ? ' anemia' : '') + '. Look for a source of loss or malabsorption; GI evaluation is commonly considered in men and postmenopausal women.', 'Why is my iron low, and do I need tests to find the cause?', L('ferr', 'hgb', 'mcv', 'tsat', 'rdw'));
    else if (hb) add('Low hemoglobin', 'Your hemoglobin is below its range, which is called anemia. The size of your red cells and your iron and B12 levels help show why.', (small ? 'Microcytic' : s('mcv') === 'high' ? 'Macrocytic' : g('mcv') ? 'Normocytic' : 'Unclassified') + ' anemia by the reported range. ' + (g('ferr') ? 'Ferritin is not low; note that inflammation can raise it.' : 'No ferritin on this report.') + (g('b12') ? '' : ' No B12 on this report.'), 'What is causing my anemia, and which test comes next?', L('hgb', 'mcv', 'ferr', 'b12'));
    if (s('b12') === 'low') add('Low vitamin B12', 'Your B12 is below its range. If you have numbness, tingling or balance trouble, tell your doctor soon.', 'Low B12' + (s('mcv') === 'high' ? ' with macrocytosis' : '') + '. Consider methylmalonic acid if borderline, and review metformin, acid suppression, diet and pernicious anemia.', 'Do I need B12 treatment, and what made it low?', L('b12', 'mcv', 'hgb'));
    if (adult) {
      const a = g('a1c')?.c, f = (g('gluf') || (rep.fasting ? g('glu') : null))?.c, dm = a >= 6.5 || f >= 126, pre = a >= 5.7 || f >= 100;
      if (dm || pre) add(dm ? 'Blood sugar in the diabetes range' : 'Blood sugar in the prediabetes range', dm ? 'At least one sugar test is at a level used to diagnose diabetes. It usually has to be confirmed with a second result, so book a visit soon.' : 'Your sugar is higher than usual but below the diabetes level. This is the stage where food, activity and sleep make the most difference.', (dm ? 'Meets an ADA threshold (A1c ≥6.5% or fasting glucose ≥126 mg/dL). ' + (a >= 6.5 && f >= 126 ? 'Both tests are above threshold, which confirms the diagnosis without a repeat if from the same sample.' : 'Without unequivocal hyperglycemia, confirm with a second abnormal result.') : 'ADA prediabetes band (A1c 5.7 to 6.4% or fasting glucose 100 to 125 mg/dL).') + (fe || hb ? ' Caution: iron deficiency and anemia can shift A1c independently of glucose, so weigh the glucose value.' : ''), dm ? 'Do I need a repeat test to confirm diabetes?' : 'What changes would lower my sugar most, and when should I retest?', L('a1c', 'gluf', 'glu'));
    }
    const tg = s('tg') === 'high', ld = s('ldl') === 'high', hd = s('hdl') === 'low';
    if (ld || tg || hd) add('Cholesterol to review', [ld && 'Your LDL is above the range used here', tg && 'triglycerides are high', hd && 'HDL is low'].filter(Boolean).join(', ').replace(/^t/, 'T') + '. What to do depends on your whole picture: age, blood pressure, smoking, diabetes and family history.', (ld ? 'LDL-C ' + Math.round(g('ldl').c) + ' mg/dL. ' + (g('ldl').c >= 190 ? 'At 190 or above, evaluate for familial hypercholesterolemia. ' : '') : '') + (tg ? 'Triglycerides ' + Math.round(g('tg').c) + ' mg/dL' + (g('tg').c >= 500 ? ', a level where pancreatitis risk matters. ' : '. ') : '') + '2026 ACC/AHA LDL-C goals: under 100 at borderline or intermediate risk, under 70 at high risk, under 55 with ASCVD at very high risk. Risk by PREVENT needs data not on this report.' + (g('lpa') ? '' : ' Lp(a) is advised once in adulthood; none here.'), 'What is my heart risk, and what should my LDL goal be?', L('ldl', 'hdl', 'tg', 'tc'));
    const cr = g('crea'), e = g('egfr')?.c ?? (cr && +rep.age >= 18 && rep.sex ? egfr(cr.c, +rep.age, rep.sex === 'F') : null), u = g('uacr')?.c;
    if (adult && ((e != null && e < 60) || u >= 30)) add('Kidney results to repeat', 'A kidney test is outside the usual range. One test is not enough to say you have kidney disease. It is repeated over about 3 months, and dehydration or some painkillers can affect it.', [e != null && e < 60 && 'eGFR ' + Math.round(e), u >= 30 && 'uACR ' + Math.round(u) + ' mg/g'].filter(Boolean).join(', ') + '. CKD needs persistence for more than 3 months (KDIGO 2024). Exclude acute kidney injury, compare with earlier creatinine, and review NSAIDs and other nephrotoxins.', 'When should my kidney tests be repeated, and are any of my medicines hard on kidneys?', L('crea', 'egfr', 'uacr', 'k'));
    if (['alt', 'ast', 'alp', 'ggt', 'bili'].some(k => s(k) === 'high')) {
      const hep = s('alt') === 'high' || s('ast') === 'high', cho = s('alp') === 'high' || s('ggt') === 'high';
      add('Liver tests to review', 'A liver test is above its range. Fatty liver, alcohol, medicines and supplements are common reasons, and many are reversible. Tell your doctor everything you take, including herbal products.', (hep && cho ? 'Mixed' : hep ? 'Predominantly hepatocellular' : cho ? 'Predominantly cholestatic' : 'Isolated bilirubin') + ' pattern by the reported limits. ' + (hep || cho ? 'Review alcohol, drugs, metabolic risk and viral hepatitis status; repeat to confirm persistence.' : 'Fractionate bilirubin; consider Gilbert syndrome or hemolysis.'), 'Why is my liver test raised, and when should we repeat it?', L('alt', 'ast', 'alp', 'ggt', 'bili'));
    }
    const t = s('tsh'), f4 = s('ft4');
    if (t === 'high' || t === 'low') add(t === 'high' ? 'Thyroid may be slow' : 'Thyroid may be overactive', t === 'high' ? 'Your brain is sending a stronger signal to your thyroid. ' + (f4 === 'in' ? 'The thyroid hormone itself is still in range, so this may be mild.' : 'The free T4 result helps show how much it matters.') : 'Your thyroid signal is low, which can happen with an overactive thyroid, thyroid medicine or biotin supplements.', t === 'high' ? (f4 === 'low' ? 'Raised TSH with low free T4: consistent with primary hypothyroidism.' : f4 === 'in' ? 'Raised TSH with free T4 in range: subclinical pattern. Repeat in 2 to 3 months, consider TPO antibodies.' : 'Raised TSH. Free T4 is needed to classify.') : (f4 === 'high' ? 'Suppressed TSH with raised free T4: consistent with thyrotoxicosis.' : 'Low TSH. Check free T4 and T3; consider levothyroxine excess, biotin interference, nonthyroidal illness.'), 'Should my thyroid test be repeated, and do I need other thyroid tests?', L('tsh', 'ft4', 'ft3'));
    if (s('vitd') === 'low') add('Low vitamin D', 'Your vitamin D is below the range used on this report. It is very common and matters most for bones. Ask before taking high doses.', '25-OH vitamin D ' + Math.round(g('vitd').c) + ' ng/mL. Thresholds differ between bodies: under 20 is widely treated as deficient, while 20 to 30 is debated.', 'Do I need a vitamin D supplement, and how much is right for me?', L('vitd', 'ca'));
    return P;
  };
  const sizes = q => [...clean(q).matchAll(/(\d+(?:\.\d+)?)(?:\s*[x×]\s*(\d+(?:\.\d+)?))?(?:\s*[x×]\s*\d+(?:\.\d+)?)?\s*(mm|cm)\b/gi)].map(m => ({ a: +m[1] * (/cm/i.test(m[3]) ? 10 : 1), b: +(m[2] || m[1]) * (/cm/i.test(m[3]) ? 10 : 1), t: m[0] }));
  Object.assign(RX, { AL, tidy, C, G, BANDS, keyOf, unit, canon, value, range, place, read, out, checks, egfr, derived, patterns, sizes, pick, clean });
}
/* Invented reports so the app opens working. */
RX.SAMPLES = (() => {
  const row = a => ({ n: a[0], v: a[1], u: a[2], r: a[3], f: a[4] || '', s: a[5] || 'blood', q: a.slice(0, 5).filter(Boolean).join('  ') });
  const base = { sample: 1, person: 'Sample patient', sex: 'F', finds: [], fasting: true, src: 'text' };
  return [
    { ...base, id: 's3', title: 'Annual blood tests', date: '2026-12-14', age: 52, rows: [
      ['Hemoglobin', '11.2', 'g/dL', '12.0-15.5', 'L'], ['Hematocrit', '34.9', '%', '36.0-46.0', 'L'], ['RBC', '4.59', 'M/uL', '3.90-5.20'], ['MCV', '76', 'fL', '80-100', 'L'], ['MCH', '24.4', 'pg', '27.0-33.0', 'L'], ['MCHC', '32.1', 'g/dL', '32.0-36.0'], ['RDW', '16.1', '%', '11.5-14.5', 'H'], ['WBC', '6.8', 'K/uL', '4.0-11.0'], ['Platelets', '318', 'K/uL', '150-400'],
      ['Ferritin', '9', 'ng/mL', '16-232', 'L'], ['Iron', '32', 'ug/dL', '45-160', 'L'], ['TIBC', '452', 'ug/dL', '250-450', 'H'], ['Vitamin B12', '412', 'pg/mL', '200-1100'],
      ['Glucose, fasting', '112', 'mg/dL', '70-99', 'H'], ['Hemoglobin A1c', '6.1', '%', '<5.7', 'H'],
      ['Total cholesterol', '229', 'mg/dL', '<200', 'H'], ['LDL cholesterol', '148', 'mg/dL', '<100', 'H'], ['HDL cholesterol', '44', 'mg/dL', '>=50', 'L'], ['Triglycerides', '186', 'mg/dL', '<150', 'H'],
      ['ALT', '46', 'U/L', '6-40', 'H'], ['AST', '34', 'U/L', '10-40'], ['Alkaline phosphatase', '78', 'U/L', '37-153'], ['Bilirubin, total', '0.6', 'mg/dL', '0.2-1.2'], ['Albumin', '4.3', 'g/dL', '3.6-5.1'],
      ['Creatinine', '0.82', 'mg/dL', '0.50-1.03'], ['BUN', '14', 'mg/dL', '7-25'], ['Urine albumin/creatinine', '18', 'mg/g', '<30', '', 'urine'],
      ['Sodium', '139', 'mmol/L', '135-146'], ['Potassium', '4.3', 'mmol/L', '3.5-5.3'], ['Chloride', '103', 'mmol/L', '98-110'], ['CO2', '25', 'mmol/L', '20-32'], ['Calcium', '9.4', 'mg/dL', '8.6-10.4'],
      ['Vitamin D, 25-hydroxy', '22', 'ng/mL', '30-100', 'L'], ['TSH', '2.1', 'mIU/L', '0.40-4.50']].map(row) },
    { ...base, id: 's4', title: 'Abdominal ultrasound', date: '2026-12-16', age: 52, rows: [], finds: [
      { o: 'liver', side: '', ok: false, q: 'Liver demonstrates mildly increased echogenicity, compatible with mild hepatic steatosis.', p: 'The liver looks a little brighter than usual on the scan, which fits with some extra fat in it.' },
      { o: 'kidneys', side: 'left', ok: false, q: 'Simple cyst in the left kidney measuring 1.8 x 1.6 cm.', p: 'A small fluid-filled pocket in the left kidney. Simple cysts are common with age and are usually harmless.' },
      { o: 'gallbladder', side: '', ok: true, q: 'Gallbladder is normal without stones or wall thickening.', p: 'The gallbladder looks normal, with no stones.' },
      { o: 'pancreas', side: '', ok: true, q: 'Visualized pancreas is unremarkable.', p: 'The part of the pancreas that could be seen looks normal.' },
      { o: 'spleen', side: '', ok: true, q: 'Spleen measures 10.2 cm, normal in size.', p: 'The spleen is a normal size.' }] },
    { ...base, id: 's2', title: 'Blood tests', date: '2026-01-19', age: 51, rows: [['Hemoglobin', '12.1', 'g/dL', '12.0-15.5'], ['MCV', '81', 'fL', '80-100'], ['Ferritin', '18', 'ng/mL', '16-232'], ['Hemoglobin A1c', '5.9', '%', '<5.7', 'H'], ['Glucose, fasting', '106', 'mg/dL', '70-99', 'H'], ['LDL cholesterol', '139', 'mg/dL', '<100', 'H'], ['Triglycerides', '171', 'mg/dL', '<150', 'H'], ['HDL cholesterol', '46', 'mg/dL', '>=50', 'L'], ['ALT', '39', 'U/L', '6-40'], ['Creatinine', '0.80', 'mg/dL', '0.50-1.03'], ['TSH', '1.9', 'mIU/L', '0.40-4.50']].map(row) },
    { ...base, id: 's1', title: 'Blood tests', date: '2025-06-09', age: 50, rows: [['Hemoglobin', '12.9', 'g/dL', '12.0-15.5'], ['MCV', '85', 'fL', '80-100'], ['Ferritin', '31', 'ng/mL', '16-232'], ['Hemoglobin A1c', '5.6', '%', '<5.7'], ['Glucose, fasting', '98', 'mg/dL', '70-99'], ['LDL cholesterol', '131', 'mg/dL', '<100', 'H'], ['Triglycerides', '149', 'mg/dL', '<150'], ['HDL cholesterol', '47', 'mg/dL', '>=50', 'L'], ['ALT', '31', 'U/L', '6-40'], ['Creatinine', '0.79', 'mg/dL', '0.50-1.03']].map(row) }
  ];
})();
if (typeof module !== 'undefined') module.exports = RX;
