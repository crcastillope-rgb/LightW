// Ejercicios agregados en la versión 4.1: cuello y los más comunes que faltaban en cada grupo.
// Mismo formato que library.js; el movimiento de cada uno está en rigs/. `one`: se hace un lado y después el otro.

const MORE = [
// ---- cuello ----
{id:'neck_flex',n:'Flexión de cuello con disco',g:'cuello',q:'Disco y banco plano',m:['cuello'],m2:[],
 al:['flexion de cuello','flexion de cuello acostado','flexion de cuello acostado (con peso)','flexion de cuello tumbado','curl de cuello','curl de cuello con disco','cuello adelante','neck curl','neck curls','lying neck curls','lying neck curls (weighted)','plate neck curl','neck flexion','lying neck flexion'],
 a:{c:['Lleva el mentón al pecho, lento','Baja la cabeza despacio y controlado'],d:[1.7,2.2],hold:[.5,.6]},
 s:['Acuéstate boca arriba con los hombros en el borde del banco y la cabeza afuera.','Pon una toalla doblada en la frente y encima un disco liviano. Sujétalo todo el tiempo con las dos manos.','Dobla solo el cuello hasta llevar el mentón al pecho.','Baja despacio hasta quedar con la cabeza apenas más abajo que el banco.'],
 e:['Empezar con mucho peso: parte sin disco o con 1 a 2,5 kg.','Hacerlo rápido o con tirones.','Soltar el disco con las manos.']},
{id:'neck_ext',n:'Extensión de cuello con disco',g:'cuello',q:'Disco y banco plano',m:['cuello'],m2:['trapecio'],
 al:['extension de cuello','extension de cuello acostado','extension de cuello acostado (con peso)','extension de cuello tumbado','cuello atras','nuca con disco','lying neck extension','lying neck extension (weighted)','plate neck extension','neck extension'],
 a:{dn:1,c:['Baja la cabeza mirando el piso, lento','Sube hasta dejarla en línea con la espalda'],d:[2.2,1.7],hold:[.6,.5]},
 s:['Acuéstate boca abajo con el pecho en el banco y la cabeza afuera.','Apoya una toalla y un disco liviano detrás de la cabeza y sujétalo con las dos manos.','Baja la cabeza despacio, como mirando tu pecho.','Sube hasta dejarla en línea con la espalda, o apenas más arriba.'],
 e:['Tirar la cabeza muy atrás.','Levantar el pecho del banco para ayudarte.','Subir el peso cada semana: el cuello se adapta más lento.']},
{id:'neck_side',n:'Inclinación lateral de cuello con disco',g:'cuello',q:'Disco y banco plano',one:1,m:['cuello'],m2:['trapecio'],
 al:['flexion lateral de cuello','flexion lateral de cuello (con peso)','inclinacion lateral de cuello','cuello de lado','lateral neck flexion','side neck raise','lying side neck raise','side neck curl','lateral neck raise (weighted)'],
 a:{c:['Sube la oreja hacia el hombro de arriba','Baja despacio hacia el piso'],d:[1.7,2.2],hold:[.5,.6]},
 s:['Acuéstate de lado en el banco, con la cabeza afuera y el hombro de abajo un poco adelante.','Apoya una toalla y un disco liviano sobre la oreja y sujétalo con la mano de arriba.','Sube la cabeza acercando la oreja al hombro de arriba, sin girar la cara.','Baja despacio y después cambia de lado.'],
 e:['Girar la cabeza en vez de inclinarla.','Subir el hombro para encontrarse con la oreja.','Usar el mismo peso que hacia adelante: de lado se levanta menos.']},
{id:'neck_harness',n:'Extensión de cuello con arnés',g:'cuello',q:'Arnés y disco',m:['cuello'],m2:['trapecio'],
 al:['arnes de cuello','extension de cuello con arnes','cuello con arnes','neck harness','neck harness extension','seated weighted neck extension','head harness neck extension','weighted neck harness'],
 a:{c:['Levanta la cabeza hasta mirar al frente','Baja lento llevando el mentón al pecho'],d:[1.5,2.2],hold:[.5,.6]},
 s:['Ajusta el arnés en la cabeza y cuelga un disco liviano de la cadena.','Siéntate, inclina el tronco hacia adelante y apoya las manos en los muslos.','Levanta la cabeza hasta mirar al frente, con la espalda quieta.','Baja lento, llevando el mentón hacia el pecho.'],
 e:['Balancear el tronco para subir el disco.','Echar la cabeza atrás de golpe.','Colgar tanto peso que el disco se balancee.']},
{id:'neck_iso',n:'Isométrico de cuello con las manos',g:'cuello',q:'Peso corporal',ty:'t',m:['cuello'],m2:['trapecio'],
 al:['isometrico de cuello','isometricos de cuello','cuello isometrico','resistencia manual de cuello','cuello con las manos','isometric neck','isometric neck hold','neck isometrics','manual neck resistance','isometric neck exercise'],
 a:{seq:1,kp:.05,c:['Empuja la frente contra las manos, sin moverte','Pasa las manos a los costados','Empuja hacia un lado y después hacia el otro','Pasa las manos atrás','Empuja la cabeza hacia atrás','Vuelve al frente'],d:[1.8,1.3,2.2,1.3,1.8,2.2]},
 s:['Siéntate o párate derecho, mirando al frente.','Pon las manos en la frente y empuja con la cabeza, mientras las manos no la dejan moverse. Aguanta de 5 a 10 segundos.','Haz lo mismo a cada lado y con las manos detrás de la cabeza.','Parte empujando suave, como a la mitad de tu fuerza, y respira normal.'],
 e:['Empujar al máximo de una: sube la fuerza de a poco.','Aguantar la respiración.','Dejar que la cabeza se mueva.']},
];

const MORE_ROLES = {
 neck_side:{m:['cuello_ant','cuello_post'],m2:['trap_sup'],m3:['oblicuos']},
 neck_harness:{m:['cuello_post'],m2:['trap_sup'],m3:['trap_med','lumbar']},
 neck_iso:{m:['cuello_ant','cuello_post'],m2:['trap_sup'],m3:['delt_ant','biceps']},
 neck_flex:{m:['cuello_ant'],m2:[],m3:[]},
 neck_ext:{m:['cuello_post'],m2:['trap_sup'],m3:['trap_med']},
};
export { MORE, MORE_ROLES };
