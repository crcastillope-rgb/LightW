// Movilidad y postura: ejercicios de espalda y hombros que se hacen de pie, en el piso o de lado.
// Van con poses libres en 3D (ver freepose.ts): X = adelante, Y = arriba, Z = lado derecho; piso en y = 0.
// Las dosis y cuidados salen de guías clínicas: ver src/core/espalda.ts, que tiene las fuentes.

const MAT = (x = 0, len = 176, w = 64) => [x, 0, 0, len, 2, w];
/* apoyo en cuatro puntos: rodillas bajo la cadera, manos bajo los hombros */
const KNEE = 46.8, down = [1, 0, 0, 0, 1, 0], HX = 31, PALM = 4.4;
/* pie estirado: el empeine mira al piso */
const KN = [-1, -0.12, 0, 0, -1, 0], TOE = [-0.25, -1, 0, 1, -0.25, 0];
const four = o => ({ p: [-20, KNEE, 0], r: [0, 77.5, 0], c: [0, 1, 0], h: [0, -6, 0], hw: [[HX, PALM, 17], [HX, PALM, -17]], ho: [down, down], ed: [[-0.4, 0, 1], [-0.4, 0, -1]], fw: [[-60, 3.6, 9], [-60, 3.6, -9]], td: [KN, KN], kd: [[1, -1, 0], [1, -1, 0]], ...o });

const MOB = [
{id:'side_stretch',n:'Estiramiento lateral de pie',g:'movilidad',q:'Peso corporal',ty:'t',one:1,m:['espalda'],m2:['abdomen'],
 al:['estiramiento lateral','estiramiento del dorsal ancho','estiramiento de dorsal','standing side stretch','lat stretch','side bend stretch'],
 a:{v:'x',k:[{p:[0,88,0],f:[[0,7.1,13],[0,7.1,13]],t:[[0,10],[0,10]],a:[[3,47,-21,60],[5,53,-15,60]],e:[[.3,0,1],[.2,0,1]],s:[[0,4,-3],[0,5,-3]]},
   {p:[0,87.4,-7],r:[0,0,5],c:[0,2,27],h:[0,0,6],f:[[0,7.1,20],[0,7.1,6]],s:[[0,2,-2],[0,8,-4]]}],
  d:[1.8,1.5],hold:[.4,1.8],c:['Toma tu muñeca e inclínate hacia ese lado','Vuelve al centro despacio']},
 s:['De pie, pies al ancho de la cadera y brazos arriba.','Toma una muñeca con la otra mano.','Inclínate hacia el lado de la mano que tira, hasta sentir que se estira el costado.','Aguanta respirando normal, vuelve al centro y cambia de lado.'],
 e:['Irte hacia adelante o girar el tronco.','Tirar con fuerza: se tiene que sentir estirado, no doler.']},
{id:'open_book',n:'Libro abierto (giro de espalda)',g:'movilidad',q:'Colchoneta',ty:'bw',one:1,m:['espalda_media','oblicuos'],m2:['pecho','lumbar'],
 al:['libro abierto','rotación torácica','rotacion toracica acostado','open book','thoracic rotation','book opening'],
 a:{v:'x',mat:2,pr:[[-4,0,9,176,2,122],[48,11,-3,25,11,44,'plate2']],
  k:[{p:[-22,16.2,0],r:[-90,0,-90],c:[0,0,9],h:[0,-4,-4],s:[[2,0,0],[5,0,-6]],
    ap:[[-29,6,57,75],null],hw:[null,[28,4.3,60]],ho:[null,[.08,0,1,0,-1,0]],ed:[null,[-1,.12,0]],
    fw:[[-60,16.8,41],[-60,6.6,41]],td:[[-.45,-.1,.9],[-.45,0,.9]],kd:[[1,0,1],[1,0,1]]},
   {r:[-94,0,-90],c:[-66,-10,18],h:[-16,14,-4],ap:[[103,5,57,75],null],s:[[-3,0,0],[-3,0,-5]]}],
  d:[2.2,2],hold:[.4,1.2],c:['Abre el brazo de arriba y síguelo con la mirada','Vuelve despacio a juntar las manos']},
 s:['Acuéstate de lado con la cabeza apoyada y las rodillas dobladas en 90°.','Estira los dos brazos adelante, con las palmas juntas.','Abre el brazo de arriba hacia atrás, girando el pecho y siguiendo la mano con la mirada.','Llega hasta donde puedas sin dolor y vuelve despacio. Después cambia de lado.'],
 e:['Despegar las rodillas o girar la cadera.','Forzar para tocar el piso: no hace falta.']},
{id:'cat_camel',n:'Gato y camello',g:'movilidad',q:'Colchoneta',ty:'bw',m:['lumbar'],m2:['abdomen','espalda_media'],
 al:['gato-camello','gato camello','gato vaca','cat camel','cat cow','cat-cow','cat stretch','estiramiento del gato'],
 a:{v:'x',mat:2,pr:[MAT(-8,170,64)],
  k:[four({p:[-20,KNEE,0],r:[0,102,0],c:[0,-36,0],h:[0,-30,0],s:[[-3,0,0],[-3,0,0]]}),{p:[-19,KNEE+.4,0],r:[0,50,0],c:[0,62,0],h:[0,34,0],s:[[5,0,0],[5,0,0]]}],
  d:[2,2],hold:[.6,.6],c:['Redondea la espalda y baja la cabeza','Hunde la espalda y levanta la mirada']},
 s:['Ponte en cuatro apoyos: manos bajo los hombros y rodillas bajo la cadera.','Redondea la espalda hacia el techo y deja caer la cabeza.','Después baja la guata, levanta el pecho y mira un poco hacia adelante.','Pasa de una posición a otra lento, al ritmo de tu respiración.'],
 e:['Llegar al tope con fuerza: el rango tiene que ser cómodo.','Doblar los codos.']},
{id:'bird_dog',n:'Pájaro-perro (bird dog)',g:'movilidad',q:'Colchoneta',ty:'bw',one:1,m:['lumbar','gluteo_mayor'],m2:['abdomen','hombro'],
 al:['pajaro perro','bird dog','bird-dog','perro de caza','superman en cuatro apoyos','quadruped arm and leg raise'],
 a:{v:'x',mat:2,pr:[MAT(6,186,64)],seq:1,kp:.3,
  k:[four(),{p:[-20,KNEE,1.5],hw:[[85,60,15],[HX,PALM,-17]],ho:[[1,.05,0,0,.35,1],down],fw:[[-60,3.6,9],[-101,49,-9]],td:[KN,TOE],h:[0,-12,0]},{},four(),{p:[-20,KNEE,-1.5],hw:[[HX,PALM,17],[85,60,-15]],ho:[down,[1,.05,0,0,.35,-1]],fw:[[-101,49,9],[-60,3.6,-9]],td:[TOE,KN],h:[0,-12,0]},{}],
  d:[1.4,1.6,1.3,1.4,1.6,1.3],c:['Estira un brazo y la pierna contraria','Aguanta 5 segundos sin mover la cadera','Vuelve lento','Ahora el otro lado','Aguanta 5 segundos sin mover la cadera','Vuelve lento']},
 s:['Ponte en cuatro apoyos con la espalda derecha.','Aprieta el abdomen y estira un brazo adelante y la pierna contraria atrás.','Aguanta 5 segundos con la cadera quieta, vuelve lento y cambia de lado.'],
 e:['Arquear la espalda por subir mucho la pierna.','Dejar que la cadera gire.']},
{id:'scap_squeeze',n:'Juntar escápulas',g:'movilidad',q:'Peso corporal',ty:'bw',m:['espalda_media','trap_med'],m2:['trap_inf','delt_post'],
 al:['retracción escapular','retraccion escapular','apretar escápulas','shoulder blade squeeze','scapular retraction','scapular squeeze'],
 a:{v:'x',k:[{p:[0,88,0],c:[0,7,0],h:[0,-4,0],s:[[4,.6,1],[4,.6,1]],a:[[19,-47,3,35],[19,-47,3,35]],e:[[-1,-.2,.35],[-1,-.2,.35]],f:[[0,7.1,10],[0,7.1,10]],t:[[0,8],[0,8]]},
   {c:[0,-3,0],h:[0,0,0],s:[[-7,-1.6,-3.6],[-7,-1.6,-3.6]],a:[[4,-49,9,30],[4,-49,9,30]]}],
  d:[1.3,1.3],hold:[.4,1.8],c:['Junta las escápulas atrás y abajo','Suelta despacio']},
 s:['Siéntate o párate derecho, con los brazos sueltos.','Lleva los hombros atrás y abajo, como si apretaras un lápiz entre las escápulas.','Aguanta 5 segundos y suelta despacio.'],
 e:['Subir los hombros hacia las orejas.','Sacar el pecho arqueando la espalda baja.']},
{id:'band_er',n:'Rotación externa con banda',g:'movilidad',q:'Banda elástica',ty:'bw',m:['delt_post','espalda_media'],m2:['trap_med','trap_inf'],
 al:['rotación externa con banda elástica','rotacion externa','rotación externa de hombros','band external rotation','band pull external rotation','shoulder external rotation'],
 a:{v:'x',eq:'band',k:[{p:[0,88,0],c:[0,0,0],a:[[29,-29,-5,-90],[29,-29,-5,-90]],e:[[-1,-.35,.12],[-1,-.35,.12]],f:[[0,7.1,10],[0,7.1,10]],t:[[0,8],[0,8]]},
   {a:[[20,-29,21,-90],[20,-29,21,-90]],s:[[-3,-.6,-1],[-3,-.6,-1]],c:[0,-2,0]}],
  d:[1.2,1.7],hold:[.3,.7],c:['Separa las manos sin despegar los codos','Vuelve lento, sin soltar la banda']},
 s:['Toma la banda con las palmas hacia arriba y los codos doblados en 90°, pegados al cuerpo.','Separa las manos girando los brazos hacia afuera, mientras juntas las escápulas.','Vuelve lento, sin que la banda te gane.'],
 e:['Despegar los codos del cuerpo.','Usar una banda tan dura que tengas que doblar las muñecas.']},
{id:'pelvic_tilt',n:'Inclinación de pelvis',g:'movilidad',q:'Colchoneta',ty:'bw',m:['recto_abd'],m2:['gluteo_mayor','oblicuos'],
 al:['inclinaciones pélvicas','inclinacion pelvica','báscula pélvica','bascula pelvica','pelvic tilt','basculación pélvica'],
 a:{v:'x',mat:2,pr:[MAT(0,176,64)],
  k:[{p:[10,11,0],r:[0,-80,0],c:[0,-18,0],h:[0,9,0],fw:[[56,7.1,11],[56,7.1,-11]],td:[[1,0,.08],[1,0,-.08]],kd:[[0,1,.05],[0,1,-.05]],hw:[[14,PALM,31],[14,PALM,-31]],ho:[[1,0,.1,0,1,0],[1,0,-.1,0,1,0]],ed:[[0,.1,1],[0,.1,-1]]},
   {p:[10,13.6,0],r:[0,-95,0],c:[0,8,0],h:[0,-2,0]}],
  d:[1.3,1.3],hold:[.4,1.8],c:['Aprieta el abdomen y pega la espalda baja al piso','Suelta despacio']},
 s:['Acuéstate boca arriba con las rodillas dobladas y los pies apoyados.','Aprieta el abdomen y lleva la pelvis hacia ti, hasta pegar la espalda baja al piso.','Aguanta 5 segundos respirando y suelta.'],
 e:['Aguantar la respiración.','Empujar con las piernas en vez del abdomen.']},
];
const MOB_ROLES = {
 side_stretch:{m:['dorsal'],m2:['oblicuos','lumbar'],m3:['tri_larga']},
 open_book:{m:['espalda_media','oblicuos'],m2:['pecho_med','pecho_sup','lumbar'],m3:['delt_post']},
 cat_camel:{m:['lumbar'],m2:['recto_abd','espalda_media','oblicuos'],m3:['serrato']},
 bird_dog:{m:['lumbar','gluteo_mayor'],m2:['abdomen','delt_ant','trap_inf'],m3:['espalda_media','femoral','serrato']},
 scap_squeeze:{m:['espalda_media','trap_med'],m2:['trap_inf','delt_post'],m3:[]},
 band_er:{m:['delt_post','espalda_media'],m2:['trap_med','trap_inf'],m3:['antebrazo']},
 pelvic_tilt:{m:['recto_abd'],m2:['gluteo_mayor','oblicuos'],m3:[]},
};
export { MOB, MOB_ROLES };
