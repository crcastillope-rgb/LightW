/* Registro de ingesta 2.1.0, como extensión para otra app. Lo genera armar.mjs desde src/: no editar a mano.
   import { crearIngesta } from './ingesta.js'; const ingesta = crearIngesta(); contenedor.append(ingesta.el);
   No usa librerías, no pide nada a internet y no toca la dirección ni el historial de la página. Opciones: ingesta.d.ts y CONTEXTO.md */
export const VERSION = '2.1.0';
/* ---------- alimentos ----------
   Una línea por alimento: id | nombre | otros nombres | unidad | valores por 100 g o ml | marcas | sellos | porciones
   Valores: kcal, proteínas, carbohidratos, grasas, grasas saturadas, azúcar añadido, fibra, sodio (mg), cafeína (mg)
   Marcas: V proteína de alto valor biológico · I carbohidrato entero · R refinado · F fruta o verdura · L legumbre
           P pescado o marisco · E bebida energética · A alcohol
   Sellos: c calorías · z azúcares · g grasas saturadas · n sodio
   Porciones: "2*huevo=50" quiere decir que se agregan 2 huevos de 50 g */
const NU = ['kcal', 'p', 'c', 'f', 'sat', 'az', 'fib', 'na', 'caf'];
const TABLA = `
# Proteínas
pollo|Pechuga de pollo cocida|pollo,pollo a la plancha,filete de pollo,pechuga|g|165 31 0 3.6 1 0 0 74 0|V||filete=150,trozo chico=100
trutro|Trutro de pollo cocido, sin piel|trutro,muslo de pollo,pierna de pollo|g|195 26 0 9.5 2.6 0 0 90 0|V||trutro=110
polloasado|Pollo asado con piel|pollo asado,pollo a las brasas,pollo frito|g|239 27 0 13.6 3.8 0 0 350 0|V||presa=130
pavo|Pechuga de pavo cocida|pavo|g|147 30 0 2.1 0.6 0 0 99 0|V||filete=150
posta|Vacuno magro cocido (posta)|carne,posta,vacuno,bistec,bife,lomo liso,carne a la plancha|g|170 29 0 6 2.3 0 0 60 0|V||bistec=150,trozo chico=100
molida|Carne molida 10 % grasa, cocida|carne molida,molida|g|217 26 0 11.8 4.6 0 0 68 0|V||porción=120
asado|Asado de vacuno con grasa|asado,lomo vetado,costillar,entraña|g|280 25 0 20 8 0 0 65 0|V||trozo=150
cerdo|Lomo de cerdo cocido|cerdo,chancho,chuleta,lomo centro|g|190 28 0 8 2.8 0 0 55 0|V||chuleta=130
atun|Atún en agua, escurrido|atun,lomitos de atun|g|110 25 0 0.9 0.2 0 0 300 0|VP||lata=120
jurel|Jurel en conserva, escurrido|jurel|g|156 23.2 0 6.3 1.9 0 0 379 0|VP||taza=150
salmon|Salmón cocido|salmon|g|206 22 0 12.4 2.5 0 0 61 0|VP||filete=150
pescado|Pescado blanco cocido (merluza, reineta)|pescado,merluza,reineta,congrio|g|105 22 0 1.8 0.4 0 0 110 0|VP||filete=150
choritos|Choritos cocidos|choritos,mejillones,mariscos,almejas,machas|g|172 23.8 7.4 4.5 0.9 0 0 369 0|VP||taza=150
huevo|Huevo|huevos,huevo duro,huevo revuelto,huevos revueltos,huevo a la copa,huevo frito|g|143 12.6 0.7 9.5 3.1 0 0 142 0|V||2*huevo=50
clara|Clara de huevo|claras,claras de huevo|g|52 10.9 0.7 0.2 0 0 0 166 0|V||3*clara=33
jamonpavo|Jamón de pavo|jamon,jamon de pavo,fiambre|g|105 17 3.5 2.5 0.8 0.5 0 950 0|V|n|2*lámina=20
vienesa|Vienesa|salchicha,vienesas|g|240 12 4 19 6.5 1 0 950 0|V|gn|vienesa=50
longaniza|Longaniza o chorizo cocido|longaniza,chorizo,embutido|g|330 17 2 28.5 10.5 0.5 0 1000 0|V|cgn|trozo=80
whey|Proteína whey|whey,proteina en polvo,batido de proteina,proteina,shake|g|400 80 8 6 3.5 0 0 200 0|V||scoop=30
soya|Carne de soya cocida|soya,carne de soya,soya texturizada|g|112 17 11 0.4 0.1 0 6 5 0|VI||taza=150
tofu|Tofu firme|tofu|g|130 14 2.5 8 1.2 0 1.5 10 0|V||porción=120
# Lácteos
leche0|Leche descremada|leche,leche descremada|ml|34 3.3 4.7 0.1 0.1 0 0 40 0|VI||vaso=200,taza=250
leche2|Leche semidescremada|leche semidescremada,leche semi|ml|46 3.2 4.7 1.6 1 0 0 42 0|VI||vaso=200,taza=250
leche3|Leche entera|leche entera|ml|61 3.2 4.7 3.2 1.9 0 0 43 0|VI||vaso=200,taza=250
lechep|Leche con proteína extra|leche proteica,leche con proteina,leche protein|ml|55 6 4.3 1.5 1 0 0 60 0|VI||vaso=200,taza=250
yogurp|Yogur proteico sin azúcar|yogur,yogurt,yoghurt,yogur proteico,yogurt proteico,yogur protein|g|65 10 5.5 0.3 0.2 0 0 50 0|VI||pote=150
griego|Yogur griego natural|yogur griego,yogurt griego|g|97 9 3.9 5 3.2 0 0 36 0|VI||pote=150
yogura|Yogur con azúcar|yogur con azucar,yogurt con azucar,yogur batido|g|88 3.5 14 1.9 1.2 8 0 50 0|V|z|pote=125
quesillo|Quesillo|queso fresco|g|138 13 4.5 7.5 4.8 0 0 373 0|V||tajada=50
quesillo0|Quesillo light|quesillo light,quesillo descremado|g|85 13.9 4 1.3 0.8 0 0 265 0|V||tajada=50
gauda|Queso gauda o mantecoso|queso,gauda,queso laminado,queso mantecoso,queso chanco|g|359 23.6 1 26.3 18 0 0 650 0|V|n|lámina=21
mantequilla|Mantequilla|mantequilla|g|730 0.7 0.5 81 51 0 0 500 0||cg|cucharadita=5
manjar|Manjar|dulce de leche|g|315 7 55 7.5 4.7 43 0 110 0||czg|cucharada=20
# Panes
marraqueta|Pan marraqueta|marraqueta,pan,pan batido,pan frances|g|270 8 56 1 0.2 0 2.6 600 0|R||marraqueta=100
hallulla|Pan hallulla|hallulla|g|300 8 54 6 2.5 1 2.5 600 0|R||hallulla=100
amasado|Pan amasado|pan amasado,amasado,churrasca|g|320 8 54 8 3 1 2.2 520 0|R||pan=90
integral|Pan integral de molde|pan integral,pan de molde,pan de molde integral,tostada,tostada integral|g|250 10 42 4 0.8 4 7 390 0|I||2*rebanada=30
moldeb|Pan de molde blanco|pan de molde blanco,pan de miga|g|265 8.5 50 3.3 0.8 5 2.7 480 0|R|n|2*rebanada=28
pita|Pan pita integral|pita,pan pita,wrap,tortilla integral|g|265 9.5 50 3 0.6 1 6.5 420 0|I||pan=60
sopaipilla|Sopaipilla frita|sopaipilla,sopaipillas|g|360 6 47 16.5 3.5 1 2.5 450 0|R||sopaipilla=60
# Cereales y masas
avena|Avena en hojuelas|avena|g|379 13.2 67.7 6.5 1.1 0 10.1 6 0|I||0.5*taza=80,cucharada=10
arroz|Arroz blanco cocido|arroz|g|130 2.7 28.2 0.3 0.1 0 0.4 1 0|R||taza=150
arrozi|Arroz integral cocido|arroz integral|g|123 2.7 25.6 1 0.3 0 1.6 4 0|I||taza=160
fideos|Fideos cocidos|fideos,pasta,tallarines,espagueti,spaghetti|g|158 5.8 30.9 0.9 0.2 0 1.8 1 0|R||taza=140,plato=220
fideosi|Fideos integrales cocidos|fideos integrales,pasta integral|g|149 6 30 1.7 0.3 0 3.9 4 0|I||taza=140,plato=220
quinoa|Quinoa cocida|quinoa,quinua|g|120 4.4 21.3 1.9 0.2 0 2.8 7 0|I||taza=180
choclo|Choclo cocido|choclo,maiz|g|96 3.4 21 1.5 0.2 0 2.4 1 0|I||choclo=100,taza=150
galarroz|Galletas de arroz|galletas de arroz,galleta de arroz|g|387 8 81.5 2.8 0.6 0 4.2 60 0|R||2*galleta=9
cereal|Cereal de desayuno azucarado|cereal,cereales|g|380 6 82 2.8 0.9 28 4 420 0|R|czn|taza=40
granola|Granola|granola|g|460 10 62 18 4 18 7 100 0|I|cz|0.5*taza=100
# Papas y legumbres
papa|Papa cocida|papa,papas,papas cocidas|g|87 1.9 20.1 0.1 0 0 1.8 4 0|I||papa=150
pure|Puré de papas|pure,pure de papas|g|105 2 16.5 3.6 1.9 0 1.5 200 0|I||taza=200
papasf|Papas fritas|papas fritas|g|312 3.4 41 15 2.5 0 3.8 210 0|R||porción=120
lentejas|Lentejas cocidas|lentejas|g|116 9 20.1 0.4 0.1 0 7.9 2 0|IL||taza=200,plato=300
porotos|Porotos cocidos|porotos,frijoles,porotos negros|g|130 8.9 23.5 0.5 0.1 0 7 2 0|IL||taza=180,plato=300
garbanzos|Garbanzos cocidos|garbanzos|g|164 8.9 27.4 2.6 0.3 0 7.6 7 0|IL||taza=160
# Frutas
platano|Plátano|platano,banana|g|89 1.1 22.8 0.3 0.1 0 2.6 1 0|FI||plátano=120
manzana|Manzana|manzana|g|52 0.3 13.8 0.2 0 0 2.4 1 0|FI||manzana=160
naranja|Naranja|naranja,mandarina|g|47 0.9 11.8 0.1 0 0 2.4 0 0|FI||naranja=150
pera|Pera|pera|g|57 0.4 15.2 0.1 0 0 3.1 1 0|FI||pera=160
frutillas|Frutillas|frutillas,frutilla,fresas|g|32 0.7 7.7 0.3 0 0 2 1 0|FI||taza=150
arandanos|Arándanos|arandanos,arandano,frambuesas|g|57 0.7 14.5 0.3 0 0 2.4 1 0|FI||taza=145,puñado=50
cerezas|Cerezas|cerezas,cereza|g|63 1.1 16 0.2 0 0 2.1 0 0|FI||taza=140
uvas|Uvas|uvas,uva|g|69 0.7 18.1 0.2 0.1 0 0.9 2 0|FI||taza=150
kiwi|Kiwi|kiwi,kiwis|g|61 1.1 14.7 0.5 0 0 3 3 0|FI||2*kiwi=75
durazno|Durazno|durazno,nectarin,damasco|g|39 0.9 9.5 0.3 0 0 1.5 0 0|FI||durazno=150
sandia|Sandía|sandia|g|30 0.6 7.6 0.2 0 0 0.4 1 0|FI||tajada=300
melon|Melón|melon|g|34 0.8 8.2 0.2 0.1 0 0.9 16 0|FI||tajada=200
palta|Palta|palta,aguacate|g|160 2 8.5 14.7 2.1 0 6.7 7 0|FI||0.5*palta=160,cucharada=30
# Verduras
ensalada|Ensalada mixta sin aceite|ensalada,ensalada surtida,ensalada mixta|g|20 1.2 4 0.2 0 0 1.6 15 0|FI||plato=150
chilena|Ensalada chilena|ensalada chilena|g|62 0.9 5 4.3 0.6 0 1.3 5 0|FI||plato=150
tomate|Tomate|tomate,tomates|g|18 0.9 3.9 0.2 0 0 1.2 5 0|FI||tomate=120
lechuga|Lechuga|lechuga|g|15 1.4 2.9 0.2 0 0 1.3 28 0|FI||plato=80
pepino|Pepino|pepino|g|15 0.7 3.6 0.1 0 0 0.5 2 0|FI||taza=100
zanahoria|Zanahoria|zanahoria|g|41 0.9 9.6 0.2 0 0 2.8 69 0|FI||zanahoria=70,taza=110
brocoli|Brócoli cocido|brocoli|g|35 2.4 7.2 0.4 0.1 0 3.3 41 0|FI||taza=150
coliflor|Coliflor cocida|coliflor|g|23 1.8 4.1 0.5 0.1 0 2.3 15 0|FI||taza=125
repollo|Repollo|repollo|g|25 1.3 5.8 0.1 0 0 2.5 18 0|FI||taza=80
betarraga|Betarraga cocida|betarraga|g|44 1.7 10 0.2 0 0 2 77 0|FI||taza=130
zapalloi|Zapallo italiano cocido|zapallo italiano,zapallito|g|17 1.2 3.1 0.3 0.1 0 1 8 0|FI||taza=150
zapallo|Zapallo camote cocido|zapallo|g|34 0.9 8 0.2 0 0 2 2 0|FI||trozo=100
acelga|Acelga o espinaca cocida|acelga,espinaca,espinacas|g|23 2.7 4 0.3 0 0 2.3 120 0|FI||taza=170
porotosv|Porotos verdes cocidos|porotos verdes,poroto verde|g|35 1.9 7.9 0.3 0.1 0 3.2 1 0|FI||taza=125
cebolla|Cebolla|cebolla|g|40 1.1 9.3 0.1 0 0 1.7 4 0|FI||0.5*cebolla=110
# Grasas, semillas y sal
aceiteo|Aceite de oliva|aceite de oliva|g|884 0 0 100 13.8 0 0 2 0|||cucharadita=5,cucharada=13
aceite|Aceite vegetal|aceite,aceite de maravilla,aceite de canola|g|884 0 0 100 9 0 0 0 0|||cucharadita=5,cucharada=13
mani|Maní sin sal|mani|g|585 25.8 18 50 7 0 8.5 6 0|||puñado=30
nueces|Nueces|nueces,nuez|g|654 15.2 13.7 65.2 6.1 0 6.7 2 0|||puñado=30
almendras|Almendras|almendras,almendra,frutos secos|g|579 21.2 21.6 49.9 3.8 0 12.5 1 0|||puñado=30
mantemani|Mantequilla de maní|mantequilla de mani,crema de mani|g|595 24 21 50 9 2 6.5 150 0|||cucharada=16
chia|Semillas de chía o linaza|chia,linaza,semillas|g|486 16.5 42 30.7 3.3 0 34.4 16 0|I||cucharada=12
mayo|Mayonesa|mayonesa,mayo|g|680 1 1 75 8 1 0 650 0||cgn|cucharada=14
mayol|Mayonesa light|mayonesa light,mayo light|g|300 0.8 7 30 3 2 0 750 0||cn|cucharada=15
ketchup|Kétchup|ketchup|g|105 1.2 26 0.1 0 21 0.3 900 0||zn|cucharada=15
sal|Sal|sal|g|0 0 0 0 0 0 0 39000 0|||pizca=0.5,cucharadita=5
# Dulces y picoteo
azucar|Azúcar|azucar|g|387 0 100 0 0 100 0 1 0|||cucharadita=5
miel|Miel|miel|g|304 0.3 82.4 0 0 82 0.2 4 0|||cucharadita=7
mermelada|Mermelada|mermelada|g|250 0.4 62 0.1 0 55 1 25 0||z|cucharada=20
chocolate|Chocolate de leche|chocolate|g|535 7.7 59 30 18 50 3 80 20||czg|3*cuadrito=8
chocoamargo|Chocolate 70 % cacao o más|chocolate amargo,chocolate negro|g|590 8 43 42 24 28 11 20 80||czg|2*cuadrito=10
galletas|Galletas dulces o rellenas|galletas,galleta,galletas dulces|g|475 5.5 69 19.5 9 36 2.5 300 0|R|czg|4*galleta=11
alfajor|Alfajor|alfajor|g|430 5 62 18 9 38 1.5 150 0|R|czg|alfajor=50
helado|Helado de crema|helado|g|205 3.5 24 11 7 20 0.5 70 0||zg|2*bola=60
helagua|Helado de agua|helado de agua,paleta de agua|g|85 0 21 0 0 20 0 5 0||z|paleta=70
snack|Papas fritas de bolsa|papas fritas de bolsa,papas de bolsa,ramitas,chips|g|540 6 52 34 4.5 1 4 550 0|R|cgn|bolsa chica=40
barrap|Barra de proteína|barra de proteina,barra proteica|g|360 33 35 12 6 3 8 300 0|V|cg|barra=50
barrac|Barra de cereal|barra de cereal,barrita|g|400 6 70 11 5 28 5 200 0|R|czg|barra=20
queque|Queque|queque|g|370 5.5 53 15 4 28 1.2 300 0|R||trozo=70
torta|Torta o kuchen|torta,kuchen,pastel|g|330 4.5 45 15 8 30 1 200 0|R||trozo=120
panpascua|Pan de pascua|pan de pascua|g|363 6 54 13 4.3 26 2.3 350 0|R|czg|rebanada=60
# Comida chilena y rápida
cazuela|Cazuela de pollo o vacuno|cazuela|g|87 6.3 10 2.6 0.7 0 1 140 0|VI||plato=500
porotosr|Porotos con riendas|porotos con riendas,porotos granados|g|120 6.3 17.5 3.1 0.7 0 4.1 150 0|IL||plato=400
charquican|Charquicán|charquican|g|95 6 12 2.6 0.9 0 2 160 0|VI||plato=350
pastelc|Pastel de choclo|pastel de choclo|g|150 7.5 17 6 2 1 2 220 0|VI||porción=350
humita|Humita|humita,humitas|g|140 3.3 20 5.5 1.5 0.5 2.5 250 0|I||humita=180
empanada|Empanada de pino al horno|empanada,empanada de pino|g|230 9.5 24 10.5 4 0.5 1.5 420 0|R||empanada=230
empanadaq|Empanada de queso frita|empanada de queso|g|330 11 30 18 8 0.5 1.2 450 0|R||empanada=90
completo|Completo italiano|completo,italiano,completo italiano|g|241 5.8 22 14.4 2.7 1.6 2.5 416 0|R|gn|completo=250
choripan|Choripán|choripan|g|320 12 29 17 6 1 1.5 780 0|R|gn|choripán=130
churrasco|Churrasco italiano|churrasco,churrasco italiano,chacarero,barros luco|g|235 12 20 12 3 1 2 380 0|R||sándwich=320
hamburguesa|Hamburguesa de local|hamburguesa,burger|g|255 13 23 12.5 4.8 4 1.3 430 0|R||hamburguesa=220
pizza|Pizza|pizza|g|266 11.4 33 10 4.5 3 2.3 600 0|R||2*trozo=100
sushi|Sushi|sushi,rolls,roll|g|170 6.5 27 4 1.2 2.5 1 350 0|R||10*pieza=25
chorrillana|Chorrillana|chorrillana|g|220 9 19 12.5 3.5 0 2 300 0|R||porción=350
# Bebidas
cafei|Café instantáneo sin azúcar|cafe,cafe instantaneo,nescafe,cafe sin azucar|ml|2 0.2 0.3 0 0 0 0 4 30|||taza=200
cafec|Café cargado sin azúcar|cafe cargado,cafe fuerte,cafe doble|ml|4 0.4 0.6 0 0 0 0 6 60|||taza=200
cafeg|Café de grano sin azúcar|cafe de grano,cafe filtrado,americano,cafe americano|ml|1 0.1 0 0 0 0 0 2 43|||taza=250
espresso|Café expreso|expreso,espresso,cortado|ml|9 0.1 1.7 0.2 0.1 0 0 14 212|||tacita=30
cafel|Café con leche sin azúcar|cafe con leche,capuchino,cappuccino,latte|ml|38 2.3 3.6 1.5 0.9 0 0 36 30|VI||taza=250
te|Té sin azúcar|te,te negro,te verde|ml|1 0 0.2 0 0 0 0 3 20|||taza=220
energ_0|Bebida energética sin azúcar|energetica,energetica sin azucar,monster,monster sin azucar,monster zero,monster ultra,red bull sin azucar,score sin azucar|ml|3 0 0.7 0 0 0 0 60 32|E||lata=473,lata chica=250
energ_az|Bebida energética con azúcar|energetica con azucar,monster,monster con azucar,red bull,score|ml|46 0 11 0 0 11 0 77 32|E|z|lata=473,lata chica=250
cola0|Bebida zero o light|bebida zero,coca zero,coca cola zero,bebida light,bebida sin azucar|ml|0.4 0 0.1 0 0 0 0 10 8|||vaso=200,lata=350
cola|Bebida con azúcar|bebida,coca cola,coca,bebida con azucar,fanta,sprite,bilz,pap|ml|42 0 10.6 0 0 10.6 0 8 8||z|vaso=200,lata=350
jugo|Néctar o jugo con azúcar|jugo,nectar,jugo en caja|ml|45 0.2 11 0 0 9.5 0.2 10 0||z|vaso=200
jugon|Jugo de fruta natural|jugo natural,jugo de naranja|ml|45 0.7 10.4 0.2 0 8.4 0.2 1 0|||vaso=200
isotonica|Bebida isotónica|isotonica,gatorade,powerade|ml|25 0 6 0 0 6 0 45 0||z|botella=500
lechechoc|Leche con chocolate|leche con chocolate,leche chocolatada,leche saborizada|ml|75 3.2 11 1.9 1.2 5.5 0.3 55 2|V|z|caja=200
cerveza|Cerveza|cerveza,chela,schop|ml|43 0.5 3.6 0 0 0 0 4 0|A||lata=350,schop=500
vino|Vino|vino,vino tinto,vino blanco|ml|85 0.1 2.6 0 0 0.6 0 4 0|A||copa=150
piscola|Piscola|piscola,ron cola,combinado|ml|84 0 8.2 0 0 8.2 0 6 6|A|z|vaso=260
piscola0|Piscola con bebida zero|piscola zero,piscola light|ml|51 0 0.1 0 0 0 0 8 6|A||vaso=260
colamono|Cola de mono|cola de mono|ml|140 2.4 16 2.4 1.4 12.5 0 33 12|A|z|vaso chico=120
`;
const GRUPOS = [], BASE = [];
{
  let g = '';
  for (const l of TABLA.trim().split('\n')) {
    if (l[0] === '#') { g = l.slice(2); GRUPOS.push(g); continue; }
    const [id, n, al, un, v, t, s, po] = l.split('|');
    const num = v.split(' ').map(Number);
    let q = 1;
    const por = po.split(',').map((x, i) => {
      let [e, gr] = x.split('=');
      const m = e.match(/^([\d.]+)\*(.+)$/);
      if (m) { if (!i) q = +m[1]; e = m[2]; }
      return [e, +gr];
    });
    BASE.push({id, n, al: al.split(',').filter(Boolean), g, un, v: Object.fromEntries(NU.map((k, i) => [k, num[i] || 0])), t, s, por, q});
  }
}
const COMIDAS = [
  {id: 'desayuno', n: 'Desayuno', a: 'al desayuno', w: .22, h: '08:00'},
  {id: 'almuerzo', n: 'Almuerzo', a: 'al almuerzo', w: .32, h: '13:30'},
  {id: 'once', n: 'Once', a: 'a la once', w: .18, h: '18:00'},
  {id: 'cena', n: 'Cena', a: 'a la cena', w: .22, h: '21:00'},
  {id: 'snack', n: 'Snacks y entreno', a: 'a snacks', w: .1, h: '16:30'}
];
const CID = COMIDAS.map(c => c.id), COM = Object.fromEntries(COMIDAS.map(c => [c.id, c]));
const SELLO = {c: 'calorías', z: 'azúcares', g: 'grasas saturadas', n: 'sodio'};
const ACT = {
  baja: {f: 1.375, n: 'Baja', d: 'Casi todo el día sentado y poco ejercicio.'},
  media: {f: 1.55, n: 'Media', d: 'Gimnasio 5 días y un día normal en lo demás.'},
  alta: {f: 1.725, n: 'Alta', d: 'Gimnasio 5 días y además un trabajo de pie o cargando peso.'}
};
const TIPOS = {
  pierna: {n: 'Pierna', c: 1}, pecho: {n: 'Pecho', c: 0}, espalda: {n: 'Espalda', c: 0}, brazos: {n: 'Hombros y brazos', c: 0},
  completo: {n: 'Cuerpo completo', c: 1}, cardio: {n: 'Cardio', c: 0}, descanso: {n: 'Descanso', c: -1}
};
/* platos que arma el sugeridor: cada espacio elige un alimento y una cantidad en gramos o ml */
const PLATOS = {
  desayuno: [
    [[['avena', 40, 60, 80]], [['lechep', 200, 300], ['yogurp', 150, 300], ['leche0', 200], ['whey', 30]], [['platano', 120], ['frutillas', 150], ['arandanos', 75], ['manzana', 160], ['cerezas', 140], ['durazno', 150]], [0, ['whey', 30], ['mantemani', 16], ['nueces', 15], ['chia', 12]]],
    [[['marraqueta', 50, 100], ['integral', 60, 90], ['hallulla', 50], ['pita', 60]], [['huevo', 100, 150], ['quesillo0', 100, 150], ['pavo', 80, 120], ['atun', 120]], [['palta', 40, 80], ['tomate', 120]], [0, ['lechep', 200], ['naranja', 150], ['kiwi', 150], ['leche0', 200]]]
  ],
  almuerzo: [
    [[['pollo', 120, 150, 180, 210], ['posta', 120, 150, 180], ['pescado', 150, 200, 250], ['pavo', 120, 150, 180], ['cerdo', 130, 160], ['salmon', 120, 150], ['atun', 120, 180], ['trutro', 110, 220]], [0, ['arroz', 100, 150, 225], ['arrozi', 120, 160, 240], ['papa', 150, 225, 300], ['fideos', 140, 220], ['quinoa', 120, 180], ['porotos', 120, 180], ['choclo', 100, 150]], [['ensalada', 150, 250], ['brocoli', 150], ['tomate', 120, 200], ['porotosv', 125], ['betarraga', 130], ['zapalloi', 150]], [0, ['palta', 40, 80], ['aceiteo', 5, 10]]],
    [[['lentejas', 200, 300, 400], ['garbanzos', 160, 240], ['porotos', 180, 270]], [['huevo', 100, 150], ['atun', 120], ['pollo', 80, 120], ['quesillo0', 100]], [['ensalada', 150], ['tomate', 120], ['repollo', 80]], [0, ['aceiteo', 5, 10], ['arroz', 75]]]
  ],
  once: [
    [[['marraqueta', 50, 100], ['integral', 60, 90], ['hallulla', 50, 100], ['pita', 60]], [['huevo', 100, 150], ['atun', 120], ['quesillo0', 100, 150], ['pavo', 80, 120], ['pollo', 80, 120]], [['palta', 40, 80], ['tomate', 120]], [0, ['lechep', 200, 250], ['leche0', 200], ['yogurp', 150]]]
  ],
  snack: [
    [[['yogurp', 150, 300], ['lechep', 200, 300], ['whey', 30], ['griego', 150], ['huevo', 100]], [['platano', 120], ['manzana', 160], ['frutillas', 150], ['cerezas', 140], ['naranja', 150], ['durazno', 150]], [0, ['avena', 30], ['nueces', 15, 30], ['almendras', 15, 30], ['mani', 30]]]
  ]
};
PLATOS.cena = PLATOS.almuerzo;

/* ---------- números, fechas y textos ---------- */
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const r1 = v => Math.round((+v || 0) * 10) / 10, r2 = v => Math.round((+v || 0) * 100) / 100;
const miles = s => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function nd(v, d) {
  v = +v || 0;
  const s = Math.abs(v).toFixed(d).split('.'), dec = (s[1] || '').replace(/0+$/, '');
  const x = miles(s[0]) + (dec ? ',' + dec : '');
  return v < 0 && /[1-9]/.test(x) ? '−' + x : x;
}
/* número y unidad siempre en la misma línea */
const nb = s => String(s).replace(/(\d) (?=(?:g|kg|mg|kcal|ml|cm|L|%)(?![\wáéíóúñ]))/g, '$1\u00a0');
const n0 = v => nd(v, 0), n1 = v => nd(v, 1), n2 = v => nd(v, 2);
const sig = (v, d) => (v > 0 ? '+' : '') + nd(v, d);
function num(s) {
  s = String(s ?? '').trim().replace(/\s+/g, '').replace('−', '-');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const v = Number(s);
  return Number.isFinite(v) ? v : NaN;
}
const campo = v => v == null || v === '' ? '' : String(r2(v)).replace('.', ',');
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const p2 = n => String(n).padStart(2, '0');
const aISO = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const hoy = () => aISO(new Date());
const horaYa = () => { const d = new Date(); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
const aUTC = f => { const [y, m, d] = f.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const mas = (f, n) => { const d = new Date(aUTC(f) + n * 864e5); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); };
const entre = (a, b) => Math.round((aUTC(b) - aUTC(a)) / 864e5);
const dsem = f => (new Date(aUTC(f)).getUTCDay() + 6) % 7;
const lunes = f => mas(f, -dsem(f));
const esFecha = f => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f) && !isNaN(aUTC(f));
const fLarga = f => `${DIAS[dsem(f)]} ${+f.slice(8)} de ${MESES[+f.slice(5, 7) - 1]}`;
const fMes = f => `${+f.slice(8)} de ${MESES[+f.slice(5, 7) - 1]}`;
const txRango = (a, b) => a === b ? `Del ${fMes(a)}` : `Del ${a.slice(0, 4) !== b.slice(0, 4) ? `${fMes(a)} de ${a.slice(0, 4)}` : a.slice(0, 7) === b.slice(0, 7) ? +a.slice(8) : fMes(a)} al ${fMes(b)}`;
const fEje = f => `${+f.slice(8)} ${MESES[+f.slice(5, 7) - 1].slice(0, 3)}`;
const aMin = h => { const [a, b] = String(h || '0:0').split(':').map(Number); return a * 60 + (b || 0); };
const deMin = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return p2(Math.floor(m / 60)) + ':' + p2(m % 60); };
const FRAC = {.25: '¼', .5: '½', .75: '¾'};
function txNum(q) {
  const e = Math.floor(q + 1e-9), f = FRAC[r2(q - e)];
  return f ? (e || '') + f : n1(q);
}
function plural(s, q) {
  if (q <= 1 || s === 'g' || s === 'ml') return s;
  let corta = false;
  return s.split(' ').map(w => {
    if (corta || w === 'de') { corta = true; return w; }
    if (w === 'scoop') return 'scoops';
    if (/ón$/.test(w)) return w.slice(0, -2) + 'ones';
    if (/án$/.test(w)) return w.slice(0, -2) + 'anes';
    if (/z$/.test(w)) return w.slice(0, -1) + 'ces';
    return w + (/[aeiouáéíóú]$/.test(w) ? 's' : 'es');
  }).join(' ');
}
/* medida casera más natural para una cantidad en gramos */
function medida(a, gr) {
  for (const [e, g] of a.por) {
    const q = r2(gr / g);
    if ([.25, .5, .75, 1, 1.5, 2, 3].includes(q)) return {q, e, tx: txNum(q) + ' ' + plural(e, q)};
  }
  return {q: gr, e: a.un, tx: n0(gr) + ' ' + a.un};
}
const corto = a => a.n.split(/[,(]/)[0].replace(/ cocid[oa]s?\b/, '').replace(/ sin (azúcar|aceite)$/, '').trim().toLowerCase();
function frasePorcion(a, gr) {
  const m = medida(a, gr), c = corto(a);
  if (norm(c).split(' ').includes(norm(m.e).split(' ')[0])) return m.tx;
  return m.tx + ' de ' + c;
}

/* ---------- sumas ---------- */
const SUMA0 = () => ({kcal: 0, p: 0, c: 0, f: 0, sat: 0, az: 0, fib: 0, na: 0, caf: 0, n: 0, pv: 0, fv: 0, ce: 0, cr: 0, leg: 0, pes: 0, en: 0, enA: 0, sel: 0, alc: 0, est: 0});
function sumar(its) {
  const t = SUMA0();
  for (const i of its) {
    const v = i.v, m = i.t || '', ca = Math.max(0, (v.c || 0) - (v.az || 0));
    t.n++;
    for (const k of NU) t[k] += v[k] || 0;
    if (m.includes('V')) t.pv += v.p || 0;
    if (m.includes('F')) t.fv += i.gr || 0;
    if (m.includes('I')) t.ce += ca; else if (m.includes('R')) t.cr += ca;
    if (m.includes('L')) t.leg += i.gr || 0;
    if (m.includes('P')) t.pes += i.gr || 0;
    if (m.includes('E')) { t.en++; if ((v.az || 0) > 1) t.enA++; }
    if (m.includes('A')) t.alc++;
    if (i.s) t.sel++;
    if (i.est) t.est++;
  }
  return t;
}
const protComidas = its => { const o = Object.fromEntries(CID.map(c => [c, 0])); for (const i of its) o[i.m] += i.v.p || 0; return o; };

/* ---------- metas ---------- */
function ultimoControl(ctrl, k) {
  const l = Object.entries(ctrl || {}).filter(([f, c]) => c && !c.x && c[k] > 0).sort((a, b) => a[0] < b[0] ? 1 : -1);
  return l.length ? {f: l[0][0], ...l[0][1]} : null;
}
/* Todo lo que se deriva del perfil. ffm = kilos sin grasa (músculo, huesos, órganos y agua).
   semana: qué se entrena de lunes a domingo, si lo sabe la otra app; si no, se usa la del plan */
function armarPlan(cfg, semana) {
  const R = k => cfg.r[k] && cfg.r[k].v, pf = R('perfil');
  if (!pf) return null;
  const tmb = 10 * pf.peso + 6.25 * pf.talla - 5 * pf.edad + (pf.sexo === 'f' ? -161 : 5), fac = (ACT[pf.act] || ACT.media).f;
  const cg = ultimoControl(cfg.ctrl, 'grasa'), cp = ultimoControl(cfg.ctrl, 'pliegues');
  const ffm = cg ? cg.peso * (1 - cg.grasa / 100) : null, ffmP = cp ? cp.peso * (1 - cp.pliegues / 100) : null;
  const formulas = [{n: 'Mifflin-St Jeor', v: tmb * fac}];
  if (ffm) formulas.push({n: `Katch-McArdle, ${n1(cg.grasa)} % de grasa`, v: (370 + 21.6 * ffm) * fac});
  if (ffmP) formulas.push({n: `Katch-McArdle, ${n1(cp.pliegues)} % (pliegues)`, v: (370 + 21.6 * ffmP) * fac});
  const real = R('gasto'), mantF = tmb * fac, mant = real ? real.mant : mantF;
  const kc = Math.round(mant * (1 - pf.def / 100));
  const p = Math.round(ffm ? 2.65 * ffm : 2 * pf.peso), pLo = Math.round(ffm ? 2.4 * ffm : 1.8 * pf.peso), pHi = Math.round(ffm ? 2.97 * ffm : 2.2 * pf.peso);
  const f = Math.floor(kc * .25 / 9), c = Math.max(0, Math.round((kc - 4 * p - 9 * f) / 4));
  let b = {kcal: kc, p, pLo, pHi, c, f, sat: Math.round(kc * .08 / 9), azO: Math.round(kc * .05 / 4), azA: Math.round(kc * .1 / 4), fib: Math.round(kc * .014), na: 2000};
  const mm = R('metas'), man = mm && Object.fromEntries(['kcal', 'p', 'c', 'f', 'sat', 'azO', 'azA'].map(k => [k, +mm[k] || 0]));
  if (man) b = {...b, ...man, pLo: Math.round(man.p * .91), pHi: Math.round(man.p * 1.12)};
  const s0 = R('semana') || {}, dd = semana || s0.d || [], sem = {d: Array.from({length: 7}, (_, i) => TIPOS[dd[i]] ? dd[i] : 'descanso'), on: !!s0.on, amp: +s0.amp || 40};
  const niv = sem.d.map(t => (TIPOS[t] || TIPOS.descanso).c), med = niv.reduce((a, x) => a + x, 0) / 7;
  const ses = sem.d.filter(t => t !== 'descanso').length;
  const piso = ffm ? Math.round((30 * ffm + ses * 3.5 * pf.peso / 7) / 10) * 10 : Math.round(tmb / 10) * 10;
  return {pf, tmb, fac, mantF, mant, real, formulas, ffm, ffmP, cg, cp, b, man: !!man, sem, semF: !!semana, med, ses, piso, ncom: +R('ncom') || 4, pCom: Math.round(.4 * pf.peso), sueno: /^\d\d:\d\d$/.test(R('sueno')) ? R('sueno') : '23:30', defK: mant - b.kcal};
}
function metasDia(P, f, tipo) {
  const t = TIPOS[tipo] ? tipo : P.sem.d[dsem(f)], d = P.sem.on ? Math.round(((TIPOS[t] || TIPOS.descanso).c - P.med) * P.sem.amp) : 0, b = P.b;
  const h = P.pf.sexo !== 'f';
  return {...b, tipo: t, d, c: Math.max(0, b.c + d), kcal: b.kcal + 4 * d, fv: 400, caf: 400, cafD: 200, agua: (h ? 2000 : 1600) + (t === 'descanso' ? 0 : 500), pCom: P.pCom, ncom: P.ncom};
}

/* ---------- nota del día, de 1,0 a 7,0 con 60 % de exigencia ---------- */
function notaDia(t, m, pc) {
  const C = [], add = (k, n, w, s, pend, av) => C.push({k, n, w, s: lim(s, 0, 1), pend: !!pend, av: lim(av ?? s, 0, 1)});
  const d = (t.kcal - m.kcal) / m.kcal, ok = Object.values(pc).filter(x => x >= .9 * m.pCom).length;
  add('kcal', 'Calorías cerca de la meta', 25, Math.abs(d) <= .05 ? 1 : 1 - (Math.abs(d) - .05) / .25, d < 0, t.kcal / m.kcal);
  add('p', 'Proteína en el rango', 25, t.p >= m.pLo ? 1 : (t.p / m.pLo - .5) / .5, t.p < m.pLo, t.p / m.pLo);
  add('rep', `Proteína repartida en ${m.ncom} comidas`, 8, ok / m.ncom, ok < m.ncom);
  add('sat', 'Grasas saturadas bajo el máximo', 10, t.sat <= m.sat ? 1 : 1 - (t.sat / m.sat - 1) / .6);
  add('az', 'Azúcar añadido bajo el tope', 10, t.az <= m.azO ? 1 : t.az <= m.azA ? 1 - .5 * (t.az - m.azO) / Math.max(1, m.azA - m.azO) : .5 - .5 * (t.az / m.azA - 1) / .6);
  add('fib', 'Fibra', 8, t.fib >= m.fib ? 1 : (t.fib / m.fib - .3) / .7, t.fib < m.fib, t.fib / m.fib);
  add('fv', 'Frutas y verduras', 5, t.fv / m.fv, t.fv < m.fv);
  add('na', 'Sodio bajo 2.000 mg', 4, t.na <= m.na ? 1 : 1 - (t.na / m.na - 1));
  add('sel', 'Sin sellos ni energéticas', 5, 1 - (t.sel + t.en) / 3);
  const a7 = x => r1(x < .6 ? 1 + 3 * x / .6 : 4 + 3 * (x - .6) / .4);
  return {nota: a7(C.reduce((a, c) => a + c.w * c.s, 0) / 100), max: a7(C.reduce((a, c) => a + c.w * (c.pend ? 1 : c.s), 0) / 100), C, comidas: ok};
}

/* ---------- peso: tendencia, ritmo y gasto real ---------- */
function tendencia(ps) {
  let t = null, a = null;
  return ps.map(p => { t = t == null ? p.y : t + (1 - Math.pow(.86, Math.max(1, entre(a, p.f)))) * (p.y - t); a = p.f; return {...p, t}; });
}
function recta(ps) {
  const n = ps.length, x0 = ps[0].f, X = ps.map(p => entre(x0, p.f)), mx = X.reduce((a, b) => a + b, 0) / n, my = ps.reduce((a, p) => a + p.y, 0) / n;
  let sxx = 0, sxy = 0;
  ps.forEach((p, i) => { sxx += (X[i] - mx) ** 2; sxy += (X[i] - mx) * (p.y - my); });
  if (!sxx) return null;
  const b = sxy / sxx;
  let e = 0;
  ps.forEach((p, i) => { e += (p.y - my - b * (X[i] - mx)) ** 2; });
  const s = Math.max(.4, n > 2 ? Math.sqrt(e / (n - 2)) : .8);
  return {b, se: 1.35 * s / Math.sqrt(sxx), n, dias: X[n - 1], my};
}
/* ps: [{f, y}] ordenados; usa los últimos 28 días */
function ritmo(ps, ref) {
  const w = ps.filter(p => { const d = entre(p.f, ref); return d >= 0 && d <= 28; });
  if (w.length < 5 || entre(w[0].f, w[w.length - 1].f) < 10) return null;
  const r = recta(w), kg = r.b * 7, pct = kg / r.my * 100, ic = 1.96 * r.se * 7 / r.my * 100;
  return {kg, pct, ic, n: r.n, dias: r.dias, firme: ic <= .6, desde: w[0].f};
}
/* dias: {fecha: kcal} solo con días completos. Mezcla la fórmula con lo observado según cuánta duda tiene cada una */
function gastoReal(ps, dias, mantF, ref) {
  const w = ps.filter(p => { const d = entre(p.f, ref); return d >= 0 && d <= 28; });
  const falta = {pesos: Math.max(0, 6 - w.length), tramo: w.length > 1 ? Math.max(0, 12 - entre(w[0].f, w[w.length - 1].f)) : 12, dias: 0};
  if (falta.pesos || falta.tramo) { falta.dias = Math.max(0, 8 - Object.keys(dias).filter(f => { const d = entre(f, ref); return d > 0 && d <= 28; }).length); return {ok: false, falta}; }
  const a = w[0].f, b = w[w.length - 1].f, N = entre(a, b), K = Object.entries(dias).filter(([f]) => f >= a && f < b).map(x => x[1]);
  falta.dias = Math.max(0, Math.ceil(Math.max(8, .6 * N)) - K.length);
  if (falta.dias) return {ok: false, falta};
  const r = recta(w), mi = K.reduce((x, y) => x + y, 0) / K.length, sd = Math.sqrt(K.reduce((x, y) => x + (y - mi) ** 2, 0) / Math.max(1, K.length - 1));
  const obs = mi - r.b * 7700, seO = Math.sqrt((r.se * 7700) ** 2 + sd ** 2 / K.length * Math.max(0, 1 - K.length / N));
  const seF = .11 * mantF, wF = 1 / seF ** 2, wO = 1 / seO ** 2;
  return {ok: true, mant: (mantF * wF + obs * wO) / (wF + wO), se: Math.sqrt(1 / (wF + wO)), obs, seO, pesoDatos: wO / (wF + wO), ingesta: mi, nDias: K.length, nPesos: w.length, tramo: N, kg7: r.b * 7};
}
/* Lectura de la recomposición: mira peso, cintura y fuerza juntos */
function revisar({r, cint, fza, g, P, compl}) {
  const o = {n: 'info', t: '', x: '', sug: null};
  if (!r) {
    const f = g && g.falta || {pesos: 6, tramo: 12, dias: 8}, q = [];
    if (f.pesos) q.push(`${f.pesos} ${f.pesos === 1 ? 'pesaje' : 'pesajes'}`);
    if (f.dias) q.push(`${f.dias} ${f.dias === 1 ? 'día registrado' : 'días registrados'}`);
    o.t = 'Todavía no puedo leer tu ritmo';
    o.x = (q.length ? `Me faltan ${q.join(' y ')}` : 'Me faltan más días entre el primer y el último pesaje') + '. Pésate 3 o más veces por semana, en ayunas y después de ir al baño.';
    return o;
  }
  const v = `${sig(r.pct, 2)} % por semana (${sig(r.kg, 2)} kg)`, baja = cint && cint.d <= -.5, sube = cint && cint.d >= .5;
  let quieto = false;
  if (r.pct < -.9) { o.n = 'av'; o.t = 'Bajas muy rápido'; o.x = `Vas en ${v}. Sobre 0,7 % por semana es más fácil perder músculo. Come un poco más, sobre todo en los días de entreno.`; }
  else if (r.pct <= -.2) {
    if (fza === 'baja') { o.n = 'av'; o.t = 'Buen ritmo, pero pierdes fuerza'; o.x = `Vas en ${v}. Revisa que duermas bien y llegues a la proteína; si la fuerza sigue bajando, come 100 a 150 kcal más.`; }
    else { o.n = 'ok'; o.t = 'Buen ritmo'; o.x = `Vas en ${v}, dentro de la zona que cuida el músculo (−0,2 a −0,7 %).${baja ? ` Tu cintura bajó ${n1(-cint.d)} cm.` : ''} Sigue igual.`; quieto = r.pct >= -.7; if (!quieto) o.x = `Vas en ${v}: un poco rápido, pero aceptable. Que no baje más que eso.`; }
  } else if (r.pct < .15) {
    if (baja) { o.n = 'ok'; o.t = 'Recomposición en marcha'; o.x = `Tu peso casi no cambia (${v}), pero tu cintura bajó ${n1(-cint.d)} cm: estás perdiendo grasa y cuidando el músculo. No cambies nada.`; quieto = true; }
    else if (!cint) { o.n = 'info'; o.t = 'Peso estable: mide tu cintura'; o.x = `Vas en ${v}. Con el peso quieto, la cintura es la que dice si estás bajando grasa. Mídela una vez por semana.`; quieto = true; }
    else { o.n = 'av'; o.t = 'Peso y cintura quietos'; o.x = `Vas en ${v} y la cintura cambió ${sig(cint.d, 1)} cm. Si sigue así dos semanas más, conviene bajar un poco la meta o moverse más.`; }
  } else if (!sube && fza === 'sube') { o.n = 'info'; o.t = 'Subes de peso sin subir cintura'; o.x = `Vas en ${v} con más fuerza: puede ser músculo, agua o comida. Espera una semana más antes de cambiar algo.`; quieto = true; }
  else { o.n = 'av'; o.t = 'Estás subiendo de peso'; o.x = `Vas en ${v}${sube ? ` y la cintura subió ${n1(cint.d)} cm` : ''}. Tu gasto puede ser menor que el de la fórmula, o faltan alimentos por registrar.`; }
  if (!r.firme) { o.x += ' Es una lectura provisoria: con más pesajes será más segura.'; if (o.n !== 'info') o.prov = true; }
  if (compl != null && compl < 8) o.x += ` ${compl > 1 ? `Solo ${compl} de los últimos 14 días están completos` : compl ? 'Solo un día de los últimos 14 está completo' : 'Ninguno de los últimos 14 días está completo'}, y eso le quita precisión.`;
  if (g && g.ok && r.firme && !P.man) {
    const nk = Math.max(P.piso, Math.round(g.mant * (1 - P.pf.def / 100))), d = lim(nk - P.b.kcal, -200, 200), dif = g.ingesta - P.b.kcal;
    const otra = quieto && Math.abs(dif) > .08 * P.b.kcal && Math.sign(dif) === Math.sign(d);
    if (otra && Math.abs(d) >= 60) o.x = o.x.replace(' Sigue igual.', '') + ` Pero ese ritmo sale con ${n0(g.ingesta)} kcal registradas al día, no con las ${n0(P.b.kcal)} de tu meta. Si anotas todo, conviene acercar la meta; si se te pasan cosas, déjala como está.`;
    if ((!quieto || otra) && Math.abs(d) >= 60 && Math.sign(d) !== Math.sign(r.pct) * (r.pct > .15 || r.pct < -.9 ? 1 : 0)) o.sug = {kcal: P.b.kcal + d, d, mant: Math.round((P.b.kcal + d) / (1 - P.pf.def / 100))};
  }
  return o;
}

/* ---------- entender texto libre: "2 huevos, media marraqueta y 40 g de palta" ---------- */
const NUMTX = {un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, doce: 12, media: .5, medio: .5, par: 2};
const UNTX = {g: 1, gr: 1, grs: 1, gramo: 1, gramos: 1, kg: 1000, kilo: 1000, kilos: 1000, ml: 1, cc: 1, l: 1000, lt: 1000, litro: 1000, litros: 1000};
const MEDTX = {taza: [150, 250], vaso: [200, 200], cucharada: [13, 13], cucharadita: [5, 5], plato: [300, 300], punado: [30, 30], pote: [150, 150], lata: [120, 350], copa: [150, 150], botella: [500, 500], porcion: 0, trozo: 0, tajada: 0, rebanada: 0, lamina: 0, unidad: 0, filete: 0, bistec: 0, presa: 0, scoop: 0, bola: 0, pieza: 0, caja: 0, barra: 0, cuadrito: 0, pizca: 0, schop: 0};
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'al', 'a', 'en', 'mi', 'me', 'comi', 'tome', 'desayune', 'almorce', 'cene', 'unos', 'unas', 'poco', 'como', 'aprox', 'chico', 'chica', 'grande', 'mediano', 'mediana', 'hoy', 'luego', 'despues', 'tambien', 'otro', 'otra', 'mas']);
const raiz = w => w.length > 4 && w.endsWith('es') && !/[aeiou]es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w;
const fichas = s => norm(s).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w && !VACIAS.has(w)).map(raiz);
function casi(a, b) {
  if (a === b) return 1;
  const l = Math.min(a.length, b.length);
  if (l >= 4 && (a.startsWith(b) || b.startsWith(a))) return .85;
  if (l < 5 || Math.abs(a.length - b.length) > 1) return 0;
  let i = 0, j = 0, e = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++e > 1) return 0;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return e + (a.length - i) + (b.length - j) <= 1 ? .8 : 0;
}
function parecido(q, nombre, vivo) {
  const N = fichas(nombre);
  if (!q.length || !N.length) return 0;
  let s = 0;
  q.forEach((w, i) => { s += Math.max(0, ...N.map(x => vivo && i === q.length - 1 && w.length > 1 && x.startsWith(w) ? .95 : casi(w, x))); });
  return s / q.length * .8 + s / Math.max(q.length, N.length) * .2 - Math.max(0, N.length - q.length) * .015;
}
function buscar(texto, lista, uso, vivo) {
  const q = fichas(texto);
  if (!q.length) return [];
  return lista.map((a, i) => ({a, i, s: Math.max(parecido(q, a.n, vivo), ...a.al.map(x => parecido(q, x, vivo) + .02))}))
    .filter(x => x.s >= .55).sort((x, y) => (y.s + Math.min(.05, (uso[y.a.id] || 0) * .01)) - (x.s + Math.min(.05, (uso[x.a.id] || 0) * .01)) || x.i - y.i);
}
function interpretar(texto, lista, uso) {
  let s = ' ' + norm(texto).replace(/½/g, ' 0.5 ').replace(/¼/g, ' 0.25 ').replace(/¾/g, ' 0.75 ').replace(/(\d),(\d)/g, '$1.$2') + ' ';
  s = s.replace(/(\d+)\s*\/\s*(\d+)/g, (_, a, b) => ' ' + r2(a / b) + ' ').replace(/(\d)\s*([a-z])/g, '$1 $2').replace(/\bx\s*(\d)/g, ' $1');
  s = s.replace(/\b(\d+(?:\.\d+)?|un|una|dos|tres|cuatro)\s+y\s+medi[oa]\b/g, (_, a) => ' ' + ((NUMTX[a] || +a) + .5) + ' ').replace(/\bun cuarto\b/g, ' 0.25 ').replace(/\bun par\b/g, ' 2 ');
  for (const a of lista) for (const x of [a.n, ...a.al]) { const k = norm(x); if (/ (con|y) /.test(' ' + k + ' ')) s = s.split(' ' + k).join(' ' + k.replace(/ (con|y) /g, ' $1_')); }
  const out = [];
  for (let seg of s.split(/[;,\n+]|\sy\s|\scon\s|\se\s/)) {
    seg = seg.replace(/(con|y)_/g, '$1 ').trim();
    if (!seg || !/[a-z]/.test(seg)) continue;
    let w = seg.split(/\s+/), q = null, un = null, med = null;
    while (w.length && VACIAS.has(w[0])) w.shift();
    const toma = i => { const x = w[i]; return x in NUMTX ? NUMTX[x] : /^\d+(\.\d+)?$/.test(x) ? +x : null; };
    if (w.length > 1 && toma(0) != null) { q = toma(0); w.shift(); if (w.length > 1 && w[0] in NUMTX && NUMTX[w[0]] === .5) { q *= .5; w.shift(); } }
    else {
      for (let i = 1; i < w.length; i++) if (toma(i) != null && w[i] !== 'un' && w[i] !== 'una') { q = toma(i); if (w[i + 1] in UNTX) { un = w[i + 1]; w.splice(i, 2); } else w.splice(i, 1); break; }
    }
    if (!un && w.length > 1 && w[0] in UNTX && q != null) un = w.shift();
    if (!un && w.length > 1 && raiz(w[0]) in MEDTX) { med = raiz(w[0]); w.shift(); if (q == null) q = 1; if (w[0] === 'chico' || w[0] === 'chica') w.shift(); }
    const tx = w.join(' '), h = buscar(tx, lista, uso)[0];
    if (!h || h.s < .62) { out.push({ok: false, tx: seg.replace(/\b0\.5\b/g, '½')}); continue; }
    const a = h.a;
    let r;
    if (un) r = {pu: a.un, q: q * UNTX[un], gr: q * UNTX[un]};
    else if (med) {
      const p = a.por.find(x => raiz(norm(x[0]).split(' ')[0]) === med);
      if (p) r = {pu: p[0], q, gr: q * p[1]};
      else if (MEDTX[med]) { const g = MEDTX[med][a.un === 'ml' ? 1 : 0]; r = {pu: a.un, q: q * g, gr: q * g}; }
      else r = {pu: a.por[0][0], q, gr: q * a.por[0][1]};
    } else { const n = q == null ? a.q : q; r = q != null && q >= 20 && a.por[0][1] > 5 ? {pu: a.un, q, gr: q} : {pu: a.por[0][0], q: n, gr: n * a.por[0][1]}; }
    out.push({ok: true, a, ...r, gr: r1(r.gr), conCant: q != null});
  }
  return out;
}

/* ---------- sugeridor: prueba todas las combinaciones de cada plato y elige las que mejor cierran el día ---------- */
function objetivoComida(com, t, m, ya) {
  const orden = CID.filter(c => c !== 'snack'), i = orden.indexOf(com), pend = [com];
  if (com === 'snack') pend.push(...orden.filter(c => !ya.has(c) && aMin(COM[c].h) > aMin(horaYa()) - 60)); else pend.push(...orden.slice(i + 1).filter(c => !ya.has(c)));
  const W = pend.reduce((a, c) => a + COM[c].w, 0), k = COM[com].w / W, q = x => Math.max(0, x);
  const R = {kcal: q(m.kcal - t.kcal), p: q(m.p - t.p), c: q(m.c - t.c), f: q(m.f - t.f), sat: q(m.sat - t.sat), az: q(m.azO - t.az), na: q(m.na - t.na)};
  const kcal = lim(R.kcal * k, 0, com === 'snack' ? 400 : 950);
  const p = Math.min(65, com === 'snack' ? R.p * k : Math.max(R.p * k, Math.min(m.pCom, R.p)));
  return {R, k, kcal, p, c: Math.min(R.c * k, kcal * .6 / 4), f: Math.min(R.f * k, kcal * .38 / 9), pend};
}
function sugerir(com, O, idx, {no = {}, uso = {}, hechas = {}} = {}) {
  if (O.kcal < 90) return [];
  const res = [], cl = ['kcal', 'p', 'c', 'f', 'sat', 'fib', 'na'];
  for (const pl of PLATOS[com]) {
    const slots = pl.map(sl => { const o = []; for (const x of sl) { if (!x) { o.push(null); continue; } const [id, ...gs] = x, a = idx[id]; if (!a || no[id]) continue; for (const g of gs) { const v = cl.map(k => a.v[k] * g / 100); v.push(a.t.includes('F') ? g : 0, a.t.includes('R') ? a.v.c * g / 100 : 0, /[LP]/.test(a.t) ? 1 : 0); o.push({id, g, v, f: Math.min(3, uso[id] || 0) * .03, r: hechas[id] ? .1 : 0}); } } return o; });
    if (slots.some(s => !s.length)) continue;
    const rec = (i, acc, s, x) => {
      if (i === slots.length) {
        const [K, P, C, F, S, B, N, V, Rf, Lp] = s, dp = P < O.p ? (O.p - P) / Math.max(12, O.p) * 1.5 : (P - O.p) / Math.max(12, O.p) * .5;
        let j = 1.7 * Math.abs(K - O.kcal) / O.kcal + 1.5 * dp + .45 * Math.abs(C - O.c) / Math.max(30, O.c) + (F > O.f ? .5 : .2) * Math.abs(F - O.f) / Math.max(10, O.f);
        if (S > O.R.sat) j += .6 * (S - O.R.sat) / 5;
        if (N > O.R.na) j += .25;
        res.push({its: acc, j: j - .15 * Math.min(1, B / 9) - .12 * Math.min(1, V / 200) + .16 * Math.min(1, Rf / 60) - .06 * Math.min(1, Lp) + x + .02 * acc.length, K, P});
        return;
      }
      for (const o of slots[i]) {
        if (!o) { rec(i + 1, acc, s, x); continue; }
        if (acc.some(y => y[0] === o.id)) continue;
        rec(i + 1, [...acc, [o.id, o.g]], s.map((y, n) => y + o.v[n]), x - o.f + o.r);
      }
    };
    rec(0, [], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 0);
  }
  res.sort((a, b) => a.j - b.j);
  const out = [], usados = {}, clave = r => r.its.reduce((b, [id, g]) => idx[id].v.p * g > b[0] ? [idx[id].v.p * g, id] : b, [0, ''])[1];
  const top = [], vistos = {};
  for (const r of res) { r.k = clave(r); vistos[r.k] = (vistos[r.k] || 0) + 1; if (vistos[r.k] <= 40) top.push(r); if (top.length >= 400) break; }
  const prot = new Set();
  while (out.length < 9) {
    let mejor = null, mj = 1e9;
    for (const r of top) {
      if (prot.has(r.k)) continue;
      const j = r.j + r.its.reduce((x, [id]) => x + (usados[id] || 0) * .11, 0);
      if (j < mj) { mj = j; mejor = r; }
    }
    if (!mejor) break;
    prot.add(mejor.k);
    for (const [id] of mejor.its) usados[id] = (usados[id] || 0) + 1;
    out.push(mejor);
  }
  return out;
}

/* ---------- la app con pantalla ---------- */
const ESTILOS = ":host{display:block;container:ingesta/inline-size}\n:host([hidden]){display:none}\n/* Colores de una palta partida: cáscara (tinta), pulpa (campo), cuesco (acción). Mostaza y tomate solo avisan. */\n.raiz{color-scheme:light;--bg:#fff;--campo:#dbe792;--campo2:#b4c65e;--ink:#1b2810;--mut:#55603f;--raya:#d9e0c4;--pan:#f3f7e4;--cuesco:#7a4124;--sobre:#fff;--piel:#25390f;--pulpa:#f7f7d3;--pulpa2:#9dba3a;--ok:#3f8f1c;--okx:#2b6a10;--okt:#e2f2cf;--av:#e0a000;--avx:#765100;--avt:#fdf0c2;--mal:#d13c20;--malx:#a82a11;--malt:#fce1d9;--sm:#fff;--octb:#000;--barra:#1b2810;--bartx:#f3f7e4}\n.raiz[data-theme=dark]{color-scheme:dark;--bg:#161d0e;--campo:#2d3c17;--campo2:#52682a;--ink:#eff4dc;--mut:#b4be9d;--raya:#36442a;--pan:#202a15;--cuesco:#c9834f;--sobre:#1c0f06;--piel:#dbe792;--pulpa:#3f501f;--pulpa2:#86a035;--ok:#8fc654;--okx:#a8db74;--okt:#273c15;--av:#f1bb3c;--avx:#f6cd6b;--avt:#3d320e;--mal:#ff7d62;--malx:#ff9f8a;--malt:#48231b;--sm:#1b1206;--octb:#fff;--barra:#0c1107;--bartx:#eff4dc}\n@media (prefers-color-scheme:dark){.raiz:not([data-theme=light]){color-scheme:dark;--bg:#161d0e;--campo:#2d3c17;--campo2:#52682a;--ink:#eff4dc;--mut:#b4be9d;--raya:#36442a;--pan:#202a15;--cuesco:#c9834f;--sobre:#1c0f06;--piel:#dbe792;--pulpa:#3f501f;--pulpa2:#86a035;--ok:#8fc654;--okx:#a8db74;--okt:#273c15;--av:#f1bb3c;--avx:#f6cd6b;--avt:#3d320e;--mal:#ff7d62;--malx:#ff9f8a;--malt:#48231b;--sm:#1b1206;--octb:#fff;--barra:#0c1107;--bartx:#eff4dc}}\n*{box-sizing:border-box;min-width:0}\n.raiz{background:var(--bg);color:var(--ink);font-size:16px;font-weight:400;line-height:1.45;font-style:normal;font-stretch:normal;letter-spacing:normal;word-spacing:normal;text-transform:none;text-indent:0;text-align:start;white-space:normal;-webkit-user-select:text;user-select:text;overflow-x:clip;isolation:isolate}\nh1,h2,h3,p,ul,ol,dl,dd{margin:0;padding:0}\nul,ol{list-style:none}\nbutton,input,select,textarea{font:inherit;color:inherit}\nbutton{cursor:pointer;-webkit-tap-highlight-color:transparent}\nbutton:disabled{opacity:.45;cursor:default}\na{color:inherit}\n::placeholder{color:var(--mut);opacity:1}\n[hidden]{display:none!important}\n:focus-visible{outline:3px solid var(--cuesco);outline-offset:2px}\n@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}\n.w{max-width:1160px;margin-inline:auto;padding-inline:max(16px,4cqi)}\n.vh{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}\n.i{width:22px;height:22px;flex:none;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}\n.campo{background:var(--campo)}\nh1{font-size:clamp(29px,7.6cqi,42px);line-height:1;font-weight:800}\nh2{font-size:23px;line-height:1.12;font-weight:800}\nh3{font-size:18px;line-height:1.2;font-weight:700}\nb,strong{font-weight:700}\n.sub{color:var(--mut);font-size:15px}\n.nota{color:var(--mut);font-size:14px}\n.b1,.b2,.b3{min-height:46px;padding:0 17px;border-radius:12px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-align:center;line-height:1.15}\n.b1{border:0;background:var(--cuesco);color:var(--sobre)}\n.b2{border:2px solid var(--ink);background:var(--bg);color:var(--ink)}\n.b3{border:0;background:none;padding:0 4px;margin-inline:-4px;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:2px;font-weight:600}\n.b1:hover{filter:brightness(1.12)}.b2:hover{background:var(--pan)}\n.ib{width:44px;height:44px;border:0;border-radius:12px;background:none;display:grid;place-items:center;flex:none}\n.ib:hover{background:color-mix(in srgb,var(--ink) 9%,transparent)}\n.fila{display:flex;flex-wrap:wrap;gap:10px;align-items:center}\n.seg{display:flex;min-height:48px;border:2px solid var(--ink);border-radius:12px;overflow:hidden;background:var(--bg)}\n.seg button{flex:1 1 auto;min-height:44px;border:0;border-left:2px solid var(--ink);background:none;font-weight:600;font-size:15px;padding:0 6px}\n.seg button:first-child{border-left:0}\n.seg [aria-pressed=true]{background:var(--ink);color:var(--bg)}\n.desl{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin-inline:calc(-1*max(16px,4cqi));padding-inline:max(16px,4cqi)}\n.desl::-webkit-scrollbar{display:none}\n.desl button{flex:none;min-height:44px;padding:0 15px;border:2px solid var(--ink);border-radius:99px;background:var(--bg);font-weight:600;font-size:15px}\n.desl [aria-pressed=true]{background:var(--ink);color:var(--bg)}\n.mb{display:block;height:9px;border-radius:5px;background:var(--campo2);position:relative;overflow:hidden}\n.mb i{position:absolute;inset:0 auto 0 0;background:var(--ink);border-radius:5px}\n.mb i.ok{background:var(--ok)}.mb i.av{background:var(--av)}.mb i.mal{background:var(--mal)}\n.eti{display:inline-flex;align-items:center;gap:5px;font-size:14px;font-weight:700;border-radius:99px;padding:2px 10px;background:var(--pan)}\n.eti.ok{background:var(--okt);color:var(--okx)}.eti.av{background:var(--avt);color:var(--avx)}.eti.mal{background:var(--malt);color:var(--malx)}\n.eti .i{width:16px;height:16px;stroke-width:3}\n.oct{flex:none;width:16px;height:16px;fill:#000;stroke:var(--octb);stroke-width:1.6;vertical-align:-2px}\n.err{color:var(--malx);font-weight:600}\n.err:empty{display:none}\n.aviso{background:var(--avt);border-left:0;border-radius:12px;padding:12px 14px;color:var(--ink)}\n.aviso.mal{background:var(--malt)}.aviso.ok{background:var(--okt)}\n/* cabecera y pestañas */\n.cab{padding-top:14px}\n.cab .w{display:flex;align-items:center;gap:6px 14px}\n.tit{display:flex;align-items:center;gap:2px;flex:1 1 auto;margin-left:-10px}\n.tit.solo{margin-left:0}\nh1 small{display:block;font-size:16px;font-weight:500;line-height:1.25;margin-top:4px}\n#tabsd{display:none;gap:4px}\n#tabsd a{min-height:44px;padding:0 14px;display:flex;align-items:center;border-radius:12px;font-weight:700;text-decoration:none}\n#tabsd a[aria-current]{background:var(--ink);color:var(--campo)}\n#tabs{position:fixed;z-index:20;left:50%;bottom:calc(12px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(430px,calc(100% - 24px));display:grid;grid-template-columns:1fr 1fr 74px 1fr 1fr;align-items:center;background:var(--barra);color:var(--bartx);border-radius:22px;padding:6px;box-shadow:0 10px 30px #0005;border:1px solid color-mix(in srgb,var(--bartx) 22%,transparent)}\n#tabs a{min-height:52px;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-size:13px;font-weight:600;text-decoration:none;opacity:.82}\n#tabs a[aria-current]{opacity:1;background:color-mix(in srgb,var(--bartx) 17%,transparent)}\n#mas{width:62px;height:62px;margin:-22px auto 0;border-radius:50%;border:4px solid var(--barra);background:var(--cuesco);color:var(--sobre);display:grid;place-items:center}\n#mas .i{width:30px;height:30px;stroke-width:3}\n.guard{display:flex;align-items:center;gap:7px;font-size:14px}\n.guard i{width:9px;height:9px;border-radius:50%;background:var(--mut);flex:none}\n.guard[data-m=ok] i{background:var(--ok)}.guard[data-m=error] i,.guard[data-m=lento] i{background:var(--av)}\n.solod{display:none}\n@container ingesta (min-width:900px){#tabs{display:none}#tabsd{display:flex}.solod{display:inline-flex}#app .pie{padding-bottom:30px}.cab{padding-top:20px}}\n/* hoy */\n.hoyh{padding-block:12px 20px;display:grid;grid-template-columns:minmax(0,44fr) minmax(0,56fr);gap:12px 18px;align-items:center}\n.hoyh .ancho{grid-column:1/-1}\n#medidor svg{display:block;width:100%;max-width:300px;margin-inline:auto;height:auto}\n.g0,.g1,.g2{fill:none;stroke-width:15}\n.g0{stroke:var(--campo2)}.g1{stroke:var(--piel);transition:stroke-dasharray .5s}.g2{stroke:var(--mal)}\n.g3{fill:var(--pulpa2)}.g4{fill:var(--pulpa)}.g5{fill:var(--cuesco)}\n.g6{fill:none;stroke:#fff;stroke-opacity:.3;stroke-width:5;stroke-linecap:round}\n.gt{font-weight:600;font-size:18px;fill:var(--ink);text-anchor:middle}\n.gn{font-weight:800;font-size:36px;fill:var(--sobre);text-anchor:middle}\n.gk{font-weight:600;font-size:16px;fill:var(--sobre);text-anchor:middle}\n#macros{display:grid;gap:13px}\n.mac{display:block;width:100%;border:0;background:none;padding:0;text-align:left}\n.mac .l1{display:flex;justify-content:space-between;align-items:baseline;gap:6px;font-weight:600}\n.mac .l1 b{font-size:20px;font-weight:800;white-space:nowrap}\n.mac .mb{height:12px;margin:3px 0 4px;overflow:visible}\n.mac .mb .rg{background:none;box-shadow:inset 0 0 0 2px var(--piel);border-radius:4px}\n.mac .mb .tk{width:3px;top:-3px;bottom:-3px;height:auto;border-radius:1px;background:var(--piel);transform:translateX(-50%)}\n.mac .l2{font-size:14px;color:var(--ink);opacity:.86}\n#frase{font-size:18px;line-height:1.3;font-weight:600;text-wrap:pretty}\n.tipo{border:2px solid var(--ink);border-radius:99px;background:none;min-height:44px;padding:0 14px;font-weight:600;display:inline-flex;align-items:center;gap:8px;text-align:left;line-height:1.15}\n.hoyb{padding-top:24px;display:grid;gap:36px}\n.bl>h2{margin-bottom:12px}\n.cal{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 20px}\n.cg h3{font-size:16px;font-weight:600;color:var(--mut);padding-bottom:7px}\n.cg>div{display:grid;gap:0 20px}\n.ct{border:0;border-top:1px solid var(--raya);background:none;text-align:left;padding:10px 0 12px;display:flex;flex-direction:column;gap:5px;width:100%}\n.ct .cn{display:flex;align-items:center;justify-content:space-between;gap:6px;font-weight:600;line-height:1.2;min-height:24px}\n.ct .cn .i{width:18px;height:18px;stroke-width:3}\n.ct .cv{font-size:15px;color:var(--mut)}\n.ct .cv b{font-size:20px;font-weight:800;color:var(--ink)}\n.ct .mb{background:var(--raya)}\n.tokx{color:var(--okx)}.tavx{color:var(--avx)}.tmalx{color:var(--malx)}\n.agua{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;border-top:1px solid var(--raya)}\n.agua .ct{border-top:0}\n.agua .ib{border:2px solid var(--ink)}\n.luz{display:inline-flex;gap:3px;padding:3px 5px;background:#16200d;border-radius:9px}\n.luz i{width:10px;height:10px;border-radius:50%;opacity:.25}\n.luz i:nth-child(1){background:#7ed321}.luz i:nth-child(2){background:#ffc21a}.luz i:nth-child(3){background:#ff5236}.luz .on{opacity:1}\n.idea{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center;border-top:1px solid var(--raya);padding:12px 0}\n.idea ul{font-weight:600;line-height:1.32}\n.idea .d{font-size:15px;color:var(--mut)}\n.idea .ib,.com .add{background:var(--cuesco);color:var(--sobre)}\n.com{border-top:3px solid var(--ink);padding-top:8px}\n.com+.com{margin-top:18px}\n.comh{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center}\n.comh h3{font-size:21px;font-weight:800}\n.comh .d{font-size:15px;color:var(--mut)}\n.it{display:grid;grid-template-columns:minmax(0,1fr) auto 44px;gap:0 8px;align-items:center;border-top:1px solid var(--raya)}\n.it .ed{border:0;background:none;text-align:left;padding:9px 0;width:100%;line-height:1.3}\n.it .ed .q{color:var(--mut)}\n.it .ed small{display:flex;flex-wrap:wrap;gap:3px 10px;font-size:14px;color:var(--mut);margin-top:2px}\n.it .ed small span{display:inline-flex;align-items:center;gap:5px}\n.it .k{font-weight:800;font-size:18px;text-align:right;line-height:1.05}\n.it .k small{display:block;font-size:13px;font-weight:500;color:var(--mut)}\n.it .ib{color:var(--mut)}\n.ntd{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 18px;align-items:center}\n.sello7{width:108px;height:108px;display:grid;place-items:center;border:5px solid var(--mal);border-radius:47% 53% 51% 49%/52% 48% 54% 46%;color:var(--malx);font-size:46px;font-weight:800;transform:rotate(-5deg);line-height:1}\n.sello7 small{display:block;font-size:13px;font-weight:600;text-align:center;margin-top:-8px}\n.crit{grid-column:1/-1;display:grid;gap:0 24px}\n.crit li{display:grid;grid-template-columns:minmax(0,1fr) 84px auto;gap:10px;align-items:center;padding:7px 0;border-top:1px solid var(--raya);font-size:15px}\n.crit li .mb{background:var(--raya)}\n.crit li b{min-width:44px;text-align:right}\n.reg li{display:grid;grid-template-columns:28px minmax(0,1fr);gap:12px;padding:11px 0;border-top:1px solid var(--raya)}\n.mk{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--raya)}\n.mk .i{width:17px;height:17px;stroke-width:3.2}\n.mk.ok{background:var(--ok);color:var(--sm)}.mk.av{background:var(--av);color:#1b2810}.mk.mal{background:var(--mal);color:var(--sm)}\n.reg p{font-size:15px;color:var(--mut)}\n@container ingesta (min-width:620px){.cg>div{grid-template-columns:repeat(2,minmax(0,1fr))}.crit{grid-template-columns:repeat(2,minmax(0,1fr))}}\n@container ingesta (min-width:900px){.hoyh{grid-template-columns:270px minmax(0,1fr) minmax(0,1fr);gap:16px 48px;padding-block:18px 32px}#macros{gap:20px}.hoyh .ancho{grid-column:3}.hoyh .ancho.t{grid-row:1;align-self:end}.hoyh #frase{align-self:start;font-size:24px}#medidor{grid-row:1/3}#macros{grid-column:2;grid-row:1/3}.hoyb{grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:40px 56px;align-items:start}.hoyb>div{display:grid;gap:40px}.cg>div{grid-template-columns:minmax(0,1fr)}.crit{grid-template-columns:1fr}}\n@container ingesta (max-width:350px){.mac .l1{font-size:14px}.mac .l1 b{font-size:17px}}\n@container ingesta (max-width:899px){.hoyb>div{display:contents}#b-cal{order:1}#b-ideas{order:2}#b-com{order:3}#b-nota{order:4}#b-reg{order:5}}\n/* semana, cuerpo y plan */\n.hall{font-size:clamp(23px,5.6cqi,32px);line-height:1.12;font-weight:800;text-wrap:balance;max-width:24ch}\n.pad{padding-block:14px 24px;display:grid;gap:16px}\n.graf{position:relative}\n.graf svg{display:block;width:100%;height:auto;overflow:visible}\n.graf text{font-size:13px;fill:var(--ink);font-weight:500}\n.graf .suave{opacity:.8}\n.tip{position:absolute;pointer-events:none;background:var(--ink);color:var(--bg);border-radius:9px;padding:6px 10px;font-size:14px;line-height:1.3;transform:translate(-50%,-100%);white-space:nowrap;z-index:3}\n.cols{padding-top:26px;display:grid;gap:38px}\n@container ingesta (min-width:900px){.cols{grid-template-columns:repeat(2,minmax(0,1fr));gap:42px 56px;align-items:start}.cols .todo{grid-column:1/-1}}\n.kpi{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 20px}\n.kpi div{border-top:1px solid var(--raya);padding:10px 0 12px}\n.kpi dt{font-size:15px;color:var(--mut)}\n.kpi dd{font-size:29px;font-weight:800;line-height:1.1}\n.kpi dd small{font-size:15px;font-weight:600}\n.kpi p{font-size:14px;color:var(--mut)}\n.fte li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 12px;padding:8px 0;border-top:1px solid var(--raya)}\n.fte .mb{grid-column:1/-1;background:var(--raya)}\ntable{border-collapse:collapse;width:100%;font-size:15px}\nth{font-weight:600;color:var(--mut);text-align:right;padding:6px 8px;border-bottom:2px solid var(--ink);font-size:14px}\ntd{text-align:right;padding:8px;border-bottom:1px solid var(--raya);font-variant-numeric:tabular-nums;white-space:nowrap}\nth:first-child,td:first-child{text-align:left;padding-left:0}\n.scroll{overflow-x:auto}\n.det{border-top:1px solid var(--raya)}\n.det:last-of-type{border-bottom:1px solid var(--raya)}\n.det summary{min-height:50px;display:flex;align-items:center;gap:10px;font-weight:700;cursor:pointer;list-style:none;padding:6px 0}\n.det summary::-webkit-details-marker{display:none}\n.det summary::after{content:\"\";width:9px;height:9px;border:solid var(--ink);border-width:0 2.5px 2.5px 0;transform:rotate(45deg);margin:-4px 5px 0 auto;flex:none}\n.det[open] summary::after{transform:rotate(-135deg);margin-top:4px}\n.det summary span{font-weight:500;color:var(--mut)}\n.crs{display:grid;gap:0 56px;align-items:start}\n.crs summary span{margin-left:auto;text-align:right}.crs summary::after{margin-left:4px}\n.sel{display:flex;flex-wrap:wrap;align-items:center;gap:0 10px}\n@container ingesta (min-width:900px){.crs{grid-template-columns:repeat(2,minmax(0,1fr))}}\n.det .in{padding:0 0 16px;display:grid;gap:10px}\n.fl{display:grid;gap:5px;font-size:15px;font-weight:600;align-content:start}\n.fl input,.fl select,.fl textarea,.txt{min-height:48px;width:100%;font-size:16px;font-weight:500;padding:8px 12px;border:2px solid var(--mut);border-radius:12px;background:var(--bg);color:var(--ink)}\n[aria-invalid=true]{border-color:var(--mal)!important}\n.c2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}\n.c3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}\ninput[type=range]{width:100%;min-height:44px;accent-color:var(--cuesco);padding:0;border:0;background:none}\n.ck{display:flex;align-items:center;gap:11px;min-height:44px;font-weight:500}\n.ck input,.pil input{width:21px;height:21px;accent-color:var(--cuesco);flex:none;margin:0}\n.pil{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 13px;border:2px solid var(--raya);border-radius:99px;font-weight:500}\n.pil:has(:checked){border-color:var(--ink);background:var(--pan)}\n.sem7{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}\n.sem7 button{border:0;background:none;padding:0;display:grid;gap:3px;text-align:center;align-content:end;font-size:13px;font-weight:600;line-height:1.1}\n.sem7 .col{height:92px;display:flex;align-items:flex-end;justify-content:center}\n.sem7 .col i{display:block;width:100%;max-width:44px;border-radius:9px 9px 4px 4px;background:var(--piel)}\n.sem7 .col i.d-1{background:var(--campo2)}.sem7 .col i.d0{background:var(--pulpa2)}\n.sem7 b{font-size:15px;font-weight:800}\n.ev{padding:11px 0;border-top:1px solid var(--raya)}\n.evh{display:flex;justify-content:space-between;align-items:baseline;gap:4px 10px;flex-wrap:wrap}\n.evh b{font-size:21px;font-weight:800}\n.rb{position:relative;height:9px;background:var(--raya);border-radius:5px;margin:8px 0 6px}\n.rb i{position:absolute;top:0;bottom:0}\n.rb .nb{background:var(--okt);box-shadow:inset 0 0 0 2px var(--ok);border-radius:4px}\n.rb .mv{top:-5px;bottom:-5px;width:5px;border-radius:3px;background:var(--ink);transform:translateX(-50%)}\n.pie{margin-top:46px;background:var(--campo);padding-block:22px 124px;font-size:15px}\n.pie p{max-width:72ch}\n/* hojas y avisos */\ndialog{padding:0;border:0;color:var(--ink);background:var(--bg);width:min(600px,calc(100% - 24px));max-width:none;max-height:min(92dvh,900px);border-radius:22px;box-shadow:0 24px 70px #0008}\ndialog[open]{display:flex;flex-direction:column}\ndialog::backdrop{background:#0d1406b8}\n.dh{display:flex;align-items:center;gap:8px;padding:12px 10px 10px 18px;border-bottom:3px solid var(--ink)}\n.dh h2{flex:1}\n.db{padding:14px 18px 18px;overflow:auto;flex:1;min-height:0;display:grid;gap:14px;align-content:start}\n.df{padding:12px 18px;border-top:1px solid var(--raya);display:flex;flex-wrap:wrap;gap:10px;align-items:center}\n.sp{flex:1}\ndialog form{display:flex;flex-direction:column;min-height:0;flex:1}\n#dAg{height:min(92dvh,900px)}\n#dAg .dh select{font-size:23px;font-weight:800;border:0;background:none;padding:4px 0;text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:5px;max-width:100%;field-sizing:content}\n.busca{display:flex;gap:8px;align-items:center}\n.busca .txt{flex:1;min-height:52px}\n.busca .ib{width:52px;height:52px;border:2px solid var(--ink)}\n.al{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 10px;align-items:center;width:100%;border:0;border-top:1px solid var(--raya);background:none;text-align:left;padding:9px 0;min-height:54px;line-height:1.25}\n.al b{display:block}\n.al small{font-size:14px;color:var(--mut);display:flex;align-items:center;gap:6px;flex-wrap:wrap}\n.al .i{color:var(--cuesco);width:26px;height:26px;stroke-width:2.8}\n.al.ya{background:linear-gradient(90deg,var(--okt),transparent)}\n.dos{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;border-top:1px solid var(--raya)}\n.dos .al{border-top:0}\n#agPie{border-top:3px solid var(--ink);padding:10px 18px calc(12px + env(safe-area-inset-bottom,0px));display:grid;gap:8px}\n.paso{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center}\n.paso .st{display:inline-flex;align-items:center;border:2px solid var(--ink);border-radius:12px}\n.paso .st button{width:44px;height:42px;border:0;background:none;font-size:24px;font-weight:700;line-height:1}\n.paso .st span{padding:0 4px;min-width:74px;text-align:center;font-weight:600;font-size:15px;line-height:1.1}\n.foto{display:grid;grid-template-columns:96px minmax(0,1fr);gap:12px;align-items:center}\n.foto img{width:96px;height:96px;object-fit:cover;border-radius:12px}\n.iai{display:grid;grid-template-columns:minmax(0,1fr) 92px 44px;gap:8px;align-items:center;border-top:1px solid var(--raya);padding:8px 0}\n.iai input{min-height:44px;width:100%;border:2px solid var(--mut);border-radius:10px;padding:4px 8px;background:var(--bg);text-align:right}\n.rad li button{width:100%;min-height:52px;border:0;border-top:1px solid var(--raya);background:none;text-align:left;display:flex;justify-content:space-between;align-items:center;gap:10px;font-weight:600}\n#toasts{position:fixed;z-index:30;left:50%;transform:translateX(-50%);bottom:calc(98px + env(safe-area-inset-bottom,0px));width:min(520px,calc(100% - 24px));display:grid;gap:8px;pointer-events:none}\n.toast{pointer-events:auto;background:var(--ink);color:var(--bg);border-radius:14px;padding:9px 8px 9px 15px;display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;box-shadow:0 8px 26px #0005;animation:sube .18s ease-out}\n.toast p{flex:1 1 190px;font-size:15px;line-height:1.3}\n.toast button{min-height:44px;border:0;background:none;font-weight:700;padding:0 9px;text-decoration:underline;text-underline-offset:4px}\n@keyframes sube{from{transform:translateY(8px);opacity:0}}\n@container ingesta (min-width:900px){#toasts{bottom:24px}}\ndialog #toasts{bottom:auto;top:calc(10px + env(safe-area-inset-top,0px))}\n@media (max-width:640px){dialog{width:100%;margin:auto 0 0;border-radius:22px 22px 0 0}.c3{grid-template-columns:repeat(2,minmax(0,1fr))}}\n.carga{min-height:70vh;display:grid;place-content:center;gap:18px;text-align:center;padding:24px}\n.carga svg{width:130px;margin:auto}\n/* ---------- solo en la extensión ----------\n   --margen-abajo: espacio que ocupa abajo la barra de la otra app, si la tiene (opción «margenAbajo») */\n.raiz{font-family:inherit}\ndialog::backdrop{background:rgb(0 0 0/.62)}\n#tabs{position:sticky;left:auto;transform:none;margin:-104px auto 0;bottom:calc(12px + var(--margen-abajo,0px) + env(safe-area-inset-bottom,0px))}\n#toasts{position:sticky;left:auto;transform:none;height:0;margin-inline:auto;align-content:end;bottom:calc(98px + var(--margen-abajo,0px) + env(safe-area-inset-bottom,0px))}\n#app .pie{padding-bottom:calc(124px + var(--margen-abajo,0px))}\n/* con la barra arriba, las pestañas van en la cabecera y abajo queda solo el botón de agregar */\n.raiz[data-barra=arriba] .cab .w{flex-wrap:wrap}\n.raiz[data-barra=arriba] #tabsd{display:flex;order:-1;flex:1 0 100%;background:color-mix(in srgb,var(--ink) 9%,transparent);border-radius:14px;padding:4px}\n.raiz[data-barra=arriba] #tabsd a{flex:1;justify-content:center;padding:0 6px}\n.raiz[data-barra=arriba] #tabs{display:block;width:max-content;margin:-84px 16px 0 auto;padding:0;background:none;box-shadow:none}\n.raiz[data-barra=arriba] #tabs a{display:none}\n.raiz[data-barra=arriba]:is(:has(#v-cuerpo:not([hidden])),:has(#v-plan:not([hidden]))) #tabs{display:none}\n.raiz[data-barra=arriba] #mas{margin:0;border:0;box-shadow:0 6px 18px rgb(0 0 0/.32)}\n@container ingesta (min-width:900px){\n .raiz #tabs,.raiz[data-barra=arriba] #tabs{display:none}#toasts{bottom:24px}#app .pie{padding-bottom:calc(30px + var(--margen-abajo,0px))}\n .raiz[data-barra=arriba] #tabsd{order:0;flex:0 0 auto;background:none;padding:0}\n}\ndialog #toasts{position:fixed;left:50%;transform:translateX(-50%);height:auto;margin:0;bottom:auto;top:calc(10px + env(safe-area-inset-top,0px))}\n";
const CUERPO = "<div class=\"carga campo\" id=\"carga\">\n <svg viewBox=\"0 0 200 253\" aria-hidden=\"true\"><use href=\"#paltaD\"/></svg>\n <p><strong>Buscando tu registro…</strong></p>\n</div>\n\n<div id=\"alta\" hidden>\n <div class=\"campo\"><div class=\"w pad\"><h1>Arma tu plan</h1><p>Con estos datos calculo tus metas. Los puedes cambiar cuando quieras y solo los ves tú.</p></div></div>\n <form class=\"w cols\" id=\"fAlta\" novalidate>\n  <div style=\"display:grid;gap:14px\">\n   <label class=\"fl\" for=\"xNom\">Nombre<input id=\"xNom\" type=\"text\" autocomplete=\"given-name\" maxlength=\"60\"></label>\n   <div class=\"c2\">\n    <label class=\"fl\" for=\"xSexo\">Sexo, para la fórmula<select id=\"xSexo\"><option value=\"m\">Hombre</option><option value=\"f\">Mujer</option></select></label>\n    <label class=\"fl\" for=\"xEdad\">Edad<input id=\"xEdad\" type=\"text\" inputmode=\"numeric\" autocomplete=\"off\" placeholder=\"Años\"></label>\n    <label class=\"fl\" for=\"xTalla\">Estatura (cm)<input id=\"xTalla\" type=\"text\" inputmode=\"numeric\" autocomplete=\"off\"></label>\n    <label class=\"fl\" for=\"xPeso\">Peso (kg)<input id=\"xPeso\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\"></label>\n    <label class=\"fl\" for=\"xGrasa\">Grasa corporal (%)<input id=\"xGrasa\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" placeholder=\"Si la sabes\"></label>\n    <label class=\"fl\" for=\"xCint\">Cintura (cm)<input id=\"xCint\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" placeholder=\"Si la sabes\"></label>\n   </div>\n  </div>\n  <div style=\"display:grid;gap:14px\">\n   <label class=\"fl\" for=\"xAct\">Actividad de tus días<select id=\"xAct\"><option value=\"baja\">Baja: sentado casi todo el día</option><option value=\"media\" selected>Media: entreno seguido y días normales</option><option value=\"alta\">Alta: entreno y trabajo físico</option></select></label>\n   <p class=\"aviso\">Esta app es para mayores de 18. Si estás embarazada, tienes diabetes, una enfermedad renal o has tenido un trastorno alimentario, define tus metas con un profesional y no con una fórmula.</p>\n   <p class=\"err\" id=\"xErr\" role=\"alert\"></p>\n   <div class=\"fila\"><button class=\"b1\" type=\"submit\">Calcular mis metas</button><label class=\"b2\" for=\"xResp\" tabindex=\"0\">Tengo un respaldo<input class=\"vh\" type=\"file\" id=\"xResp\" accept=\".json,application/json\"></label></div>\n  </div>\n </form>\n</div>\n\n<div id=\"app\" hidden>\n<header class=\"campo cab\"><div class=\"w\">\n <div class=\"tit\" id=\"tit\">\n  <button class=\"ib\" type=\"button\" data-ac=\"antes\" id=\"bAntes\" aria-label=\"Anterior\"></button>\n  <h1 id=\"h1\"></h1>\n  <button class=\"ib\" type=\"button\" data-ac=\"despues\" id=\"bDespues\" aria-label=\"Siguiente\"></button>\n </div>\n <nav id=\"tabsd\" aria-label=\"Secciones\"><a href=\"#hoy\" data-tab=\"hoy\">Hoy</a><a href=\"#semana\" data-tab=\"semana\">Semana</a><a href=\"#cuerpo\" data-tab=\"cuerpo\">Cuerpo</a><a href=\"#plan\" data-tab=\"plan\">Plan</a></nav>\n <button class=\"ib\" type=\"button\" data-ac=\"copiar\" id=\"bCopiar\" aria-label=\"Copiar resumen del día\"></button>\n <button class=\"b1 solod\" type=\"button\" data-ac=\"agregar\">Agregar comida</button>\n</div></header>\n\n<div>\n<div id=\"v-hoy\" class=\"vista\">\n <div class=\"campo\"><div class=\"w hoyh\">\n  <div class=\"ancho t fila\"><button class=\"tipo\" type=\"button\" data-ac=\"tipo\" id=\"bTipo\"></button></div>\n  <div id=\"medidor\"></div>\n  <div id=\"macros\"></div>\n  <p class=\"ancho\" id=\"frase\" aria-live=\"polite\"></p>\n </div></div>\n <div class=\"w hoyb\">\n  <div>\n   <section class=\"bl\" id=\"b-cal\"><h2>Calidad del día</h2><div class=\"cal\" id=\"cal\"></div></section>\n   <section class=\"bl\" id=\"b-nota\"><h2>Nota del día</h2><div class=\"ntd\" id=\"nota7\"></div></section>\n   <section class=\"bl\" id=\"b-reg\"><h2 id=\"hReg\">Las 5 reglas de tu plan</h2><ul class=\"reg\" id=\"reg\"></ul></section>\n  </div>\n  <div>\n   <section class=\"bl\" id=\"b-ideas\"><h2 id=\"hIdeas\"></h2><div class=\"desl\" id=\"idCom\" role=\"group\" aria-label=\"Comida para la idea\"></div><div id=\"ideas\" style=\"margin-top:12px\"></div></section>\n   <section class=\"bl\" id=\"b-com\"><h2 id=\"hCom\"></h2><div id=\"comidas\"></div>\n    <div class=\"fila\" style=\"margin-top:18px\"><button class=\"b2\" type=\"button\" data-ac=\"copiar\">Copiar resumen</button><button class=\"b3\" type=\"button\" data-ac=\"reiniciar\">Reiniciar día</button></div>\n    <label class=\"ck\" style=\"margin-top:6px\"><input type=\"checkbox\" id=\"cCompleto\">Registré todo lo que comí este día</label>\n   </section>\n  </div>\n </div>\n</div>\n\n<div id=\"v-semana\" class=\"vista\" hidden>\n <div class=\"campo\"><div class=\"w pad\">\n  <p class=\"hall\" id=\"smHall\"></p>\n  <div class=\"desl\" id=\"smMet\" role=\"group\" aria-label=\"Qué mostrar\"></div>\n  <div class=\"graf\" id=\"smGraf\"></div>\n  <p id=\"smSel\" class=\"sel\" aria-live=\"polite\"></p>\n </div></div>\n <div class=\"w cols\">\n  <section class=\"bl\"><h2>Promedios de los días completos</h2><dl class=\"kpi\" id=\"smKpi\"></dl></section>\n  <section class=\"bl\"><h2 id=\"hFte\"></h2><ol class=\"fte\" id=\"smFte\"></ol></section>\n  <section class=\"bl todo\"><h2>Informe para tu nutricionista</h2>\n   <div style=\"display:grid;gap:14px\">\n    <p class=\"sub\" id=\"infTx\"></p>\n    <div class=\"seg\" id=\"infSeg\" role=\"group\" aria-label=\"Período del informe\" style=\"max-width:430px\"></div>\n    <div class=\"fila\"><button class=\"b1\" type=\"button\" data-ac=\"pdf\" id=\"bPdf\">Descargar PDF</button><button class=\"b2\" type=\"button\" data-ac=\"copiar-inf\">Copiar como texto</button></div>\n   </div>\n  </section>\n  <section class=\"bl todo\"><details class=\"det\" id=\"smTab\"><summary>Ver los números de la semana</summary><div class=\"in\"><div class=\"scroll\" id=\"smTabla\"></div></div></details></section>\n </div>\n</div>\n\n<div id=\"v-cuerpo\" class=\"vista\" hidden>\n <div class=\"campo\"><div class=\"w pad\">\n  <p class=\"hall\" id=\"cuHall\"></p>\n  <div class=\"graf\" id=\"cuGraf\"></div>\n  <div class=\"seg\" id=\"cuSeg\" role=\"group\" aria-label=\"Período del gráfico\" style=\"max-width:360px\"></div>\n </div></div>\n <div class=\"w cols\">\n  <section class=\"bl\"><h2>Anotar medidas</h2>\n   <form id=\"fMed\" novalidate style=\"display:grid;gap:14px\">\n    <div class=\"c3\">\n     <label class=\"fl\" for=\"mPeso\">Peso (kg)<input id=\"mPeso\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\"></label>\n     <label class=\"fl\" for=\"mCint\">Cintura (cm)<input id=\"mCint\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\"></label>\n     <label class=\"fl\" for=\"mFecha\">Fecha<input id=\"mFecha\" type=\"date\"></label>\n    </div>\n    <div class=\"fl\"><span id=\"lFza\">Fuerza en el gimnasio esta semana</span><div class=\"seg\" id=\"mFza\" role=\"group\" aria-labelledby=\"lFza\"></div></div>\n    <p class=\"err\" id=\"mErr\" role=\"alert\"></p>\n    <div class=\"fila\"><button class=\"b1\" type=\"submit\">Guardar medidas</button></div>\n    <p class=\"nota\">El peso, en ayunas y después de ir al baño. La cintura, justo sobre el ombligo, sin apretar y al botar el aire.</p>\n   </form>\n  </section>\n  <section class=\"bl\"><h2>Cómo va la recomposición</h2><div id=\"cuRev\" style=\"display:grid;gap:12px\"></div></section>\n  <section class=\"bl\"><h2>Tu gasto real</h2><div id=\"cuGasto\" style=\"display:grid;gap:12px\"></div></section>\n  <section class=\"bl\"><h2>Cintura</h2><div id=\"cuCint\" style=\"display:grid;gap:10px\"></div></section>\n  <section class=\"bl todo\"><h2>Controles con tu nutricionista</h2><div id=\"cuCtrl\" style=\"display:grid;gap:14px\"></div></section>\n </div>\n</div>\n\n<div id=\"v-plan\" class=\"vista\" hidden>\n <div class=\"campo\"><div class=\"w pad\">\n  <p class=\"hall\" id=\"plHall\"></p>\n  <div class=\"sem7\" id=\"plSem\"></div>\n  <p id=\"plMac\"></p>\n </div></div>\n <div class=\"w cols\">\n  <section class=\"bl\"><h2>Tus datos</h2>\n   <form id=\"fPlan\" novalidate style=\"display:grid;gap:14px\">\n    <label class=\"fl\" for=\"pNom\">Nombre<input id=\"pNom\" type=\"text\" autocomplete=\"off\" maxlength=\"60\"></label>\n    <div class=\"c2\">\n     <label class=\"fl\" for=\"pSexo\">Sexo, para la fórmula<select id=\"pSexo\"><option value=\"m\">Hombre</option><option value=\"f\">Mujer</option></select></label>\n     <label class=\"fl\" for=\"pEdad\">Edad<input id=\"pEdad\" type=\"text\" inputmode=\"numeric\" autocomplete=\"off\"></label>\n     <label class=\"fl\" for=\"pTalla\">Estatura (cm)<input id=\"pTalla\" type=\"text\" inputmode=\"numeric\" autocomplete=\"off\"></label>\n     <label class=\"fl\" for=\"pPeso\">Peso para el cálculo (kg)<input id=\"pPeso\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\"></label>\n    </div>\n    <div class=\"fl\"><span id=\"lAct\">Actividad diaria</span><div class=\"seg\" id=\"pAct\" role=\"group\" aria-labelledby=\"lAct\"></div><span class=\"nota\" id=\"pActD\"></span></div>\n    <label class=\"fl\" for=\"pDef\"><span>Déficit: <b id=\"pDefV\"></b></span><input id=\"pDef\" type=\"range\" min=\"0\" max=\"20\" step=\"1\"></label>\n    <p class=\"nota\" id=\"pDefD\"></p>\n    <div class=\"c2\">\n     <label class=\"fl\" for=\"pSueno\">Hora de acostarte<input id=\"pSueno\" type=\"time\"></label>\n     <label class=\"fl\" for=\"pNcom\">Comidas con proteína<select id=\"pNcom\"><option>3</option><option>4</option><option>5</option></select></label>\n    </div>\n   </form>\n  </section>\n  <section class=\"bl\"><h2>Cómo sale tu meta</h2><div id=\"plCalc\" style=\"display:grid;gap:12px\"></div></section>\n  <section class=\"bl\"><h2>Carbohidratos según el entreno</h2>\n   <div style=\"display:grid;gap:10px\">\n    <label class=\"ck\"><input type=\"checkbox\" id=\"pOn\">Más en días de pierna y menos en descanso</label>\n    <label class=\"fl\" for=\"pAmp\"><span>Diferencia: <b id=\"pAmpV\"></b></span><input id=\"pAmp\" type=\"range\" min=\"10\" max=\"80\" step=\"5\"></label>\n    <p class=\"nota\">El promedio de la semana no cambia. No quema más grasa por sí solo: sirve para llegar con energía a los días pesados. Toca un día de arriba para cambiar qué entrenas.</p>\n   </div>\n  </section>\n  <section class=\"bl\"><h2>Metas a mano</h2>\n   <div style=\"display:grid;gap:12px\"><p class=\"sub\">Úsalas si tu nutricionista te da otros números.</p>\n    <form class=\"c3\" id=\"fMetas\" novalidate></form><p class=\"nota\" id=\"pmSum\"></p>\n    <div class=\"fila\"><button class=\"b2\" type=\"button\" data-ac=\"metas-auto\" id=\"bAuto\">Volver a las calculadas</button></div></div>\n  </section>\n  <section class=\"bl todo\"><h2>De dónde sale cada criterio</h2><div id=\"plCrit\" class=\"crs\"></div></section>\n  <section class=\"bl todo\"><h2>Tus registros</h2>\n   <div style=\"display:grid;gap:12px\"><p class=\"guard\" id=\"guard\"><i></i><span></span></p>\n    <div class=\"fila\"><button class=\"b2\" type=\"button\" data-ac=\"csv\">Descargar tabla (CSV)</button><button class=\"b2\" type=\"button\" data-ac=\"respaldo\">Descargar respaldo</button><label class=\"b2\" for=\"fResp\" tabindex=\"0\">Cargar respaldo<input class=\"vh\" type=\"file\" id=\"fResp\" accept=\".json,application/json\"></label><button class=\"b3\" type=\"button\" data-ac=\"borrar-todo\">Borrar todo</button></div>\n    <p class=\"nota\">Tus comidas y medidas son privadas.</p>\n    \n   </div>\n  </section>\n </div>\n</div>\n</div>\n\n<footer class=\"pie\"><div class=\"w\"><p>Los valores de los alimentos son aproximados: en los envasados manda la etiqueta. Las metas son un cálculo y no reemplazan a tu nutricionista.</p></div></footer>\n\n<nav id=\"tabs\" aria-label=\"Secciones\"></nav>\n</div>\n<div id=\"toasts\" aria-live=\"polite\"></div>\n\n<dialog id=\"dAg\" aria-label=\"Agregar comida\">\n <div class=\"dh\"><label class=\"vh\" for=\"agCom\">Comida</label><h2 style=\"font-size:23px\">Agregar <select id=\"agCom\"></select></h2><button class=\"ib\" type=\"button\" data-cerrar aria-label=\"Cerrar\"></button></div>\n <div class=\"db\">\n  <p class=\"sub\" id=\"agQueda\"></p>\n  <div class=\"busca\"><label class=\"vh\" for=\"agTx\">Qué comiste</label><input class=\"txt\" id=\"agTx\" type=\"text\" autocomplete=\"off\" autocapitalize=\"none\" enterkeyhint=\"done\" placeholder=\"2 huevos, media marraqueta y palta\"><label class=\"ib\" id=\"lFoto\" for=\"agFoto\" tabindex=\"0\" hidden><span class=\"vh\">Sacar o elegir una foto</span></label><input class=\"vh\" type=\"file\" id=\"agFoto\" accept=\"image/*\" tabindex=\"-1\"></div>\n  <div id=\"agIA\"></div>\n  <div id=\"agRes\"></div>\n </div>\n <div id=\"agPie\"></div>\n</dialog>\n\n<dialog id=\"dAl\" aria-labelledby=\"alT\"><form id=\"fAl\" novalidate>\n <div class=\"dh\"><h2 id=\"alT\"></h2><button class=\"ib\" type=\"button\" data-cerrar aria-label=\"Cerrar\"></button></div>\n <div class=\"db\">\n  <label class=\"fl\" for=\"alN\">Nombre<input id=\"alN\" type=\"text\" autocomplete=\"off\" maxlength=\"80\"></label>\n  <div class=\"c2\"><label class=\"fl\" for=\"alM\">Comida<select id=\"alM\"></select></label><label class=\"fl\" for=\"alH\">Hora<input id=\"alH\" type=\"time\"></label>\n   <label class=\"fl\" for=\"alQ\">Cantidad<input id=\"alQ\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\"></label><label class=\"fl\" for=\"alU\">Medida<select id=\"alU\"></select></label></div>\n  <div class=\"seg\" id=\"alModo\" role=\"group\" aria-label=\"Los valores son\"><button type=\"button\" data-v=\"100\" aria-pressed=\"true\">Por 100 g o ml</button><button type=\"button\" data-v=\"p\" aria-pressed=\"false\">De lo que comí</button></div>\n  <div class=\"c3\" id=\"alV\"></div>\n  <div class=\"fl\"><span>Sellos «ALTO EN» del envase</span><div class=\"fila\" id=\"alS\" style=\"gap:8px\"></div></div>\n  <p class=\"nota\" id=\"alSn\" hidden></p>\n  <label class=\"fl\" for=\"alC\">Tipo de carbohidrato<select id=\"alC\"><option value=\"\">Mezcla o no sé</option><option value=\"I\">Integral, legumbre, papa, fruta, verdura o lácteo</option><option value=\"R\">Harina blanca, arroz blanco o masa</option></select></label>\n  <label class=\"ck\"><input type=\"checkbox\" id=\"alP\">Proteína de carne, pescado, huevo, lácteo o soya</label>\n  <label class=\"ck\"><input type=\"checkbox\" id=\"alF\">Es fruta o verdura</label>\n  <label class=\"ck\"><input type=\"checkbox\" id=\"alE\">Es una bebida energética</label>\n  <label class=\"ck\" id=\"alGl\"><input type=\"checkbox\" id=\"alG\" checked>Guardarlo en mis alimentos</label>\n  <p class=\"aviso ok\" id=\"alT2\"></p><p class=\"err\" id=\"alErr\" role=\"alert\"></p>\n </div>\n <div class=\"df\"><button class=\"b3\" type=\"button\" data-ac=\"al-borrar\" id=\"alDel\">Borrar</button><span class=\"sp\"></span><button class=\"b2\" type=\"button\" data-cerrar>Cancelar</button><button class=\"b1\" type=\"submit\" id=\"alOk\"></button></div>\n</form></dialog>\n\n<dialog id=\"dDet\" aria-labelledby=\"deT\"><div class=\"dh\"><h2 id=\"deT\"></h2><button class=\"ib\" type=\"button\" data-cerrar aria-label=\"Cerrar\"></button></div><div class=\"db\" id=\"deB\"></div></dialog>\n\n<dialog id=\"dCt\" aria-labelledby=\"ctT\"><form id=\"fCt\" novalidate>\n <div class=\"dh\"><h2 id=\"ctT\">Anotar un control</h2><button class=\"ib\" type=\"button\" data-cerrar aria-label=\"Cerrar\"></button></div>\n <div class=\"db\"><p class=\"sub\">Copia los números de tu informe. Deja en blanco lo que no traiga.</p><div class=\"c2\" id=\"ctV\"></div><p class=\"err\" id=\"ctErr\" role=\"alert\"></p></div>\n <div class=\"df\"><button class=\"b3\" type=\"button\" data-ac=\"ct-borrar\" id=\"ctDel\">Borrar</button><span class=\"sp\"></span><button class=\"b2\" type=\"button\" data-cerrar>Cancelar</button><button class=\"b1\" type=\"submit\">Guardar control</button></div>\n</form></dialog>\n\n<dialog id=\"dCo\" aria-labelledby=\"coT\"><div class=\"dh\"><h2 id=\"coT\"></h2></div><div class=\"db\"><p id=\"coP\"></p></div><div class=\"df\"><span class=\"sp\"></span><button class=\"b2\" type=\"button\" id=\"coNo\">Cancelar</button><button class=\"b1\" type=\"button\" id=\"coSi\"></button></div></dialog>\n\n<dialog id=\"dTx\" aria-labelledby=\"txT\"><div class=\"dh\"><h2 id=\"txT\">Copia el texto</h2><button class=\"ib\" type=\"button\" data-cerrar aria-label=\"Cerrar\"></button></div><div class=\"db\"><p class=\"sub\">Tu navegador no dejó copiar solo. Mantén presionado el texto y elige «Copiar».</p><label class=\"vh\" for=\"txA\">Texto</label><textarea class=\"txt\" id=\"txA\" readonly rows=\"14\" style=\"min-height:260px\"></textarea></div></dialog>\n\n<svg width=\"0\" height=\"0\" style=\"position:absolute\" aria-hidden=\"true\"><defs>\n <path id=\"paltaP\" d=\"M100 13C130 13 143 45 153 83C162 117 188 134 188 170C188 212 149 240 100 240C51 240 12 212 12 170C12 134 38 117 47 83C57 45 70 13 100 13Z\" pathLength=\"100\"/>\n <g id=\"paltaD\"><use href=\"#paltaP\" style=\"fill:var(--pulpa2);stroke:var(--piel);stroke-width:15\"/><use href=\"#paltaP\" transform=\"translate(100 131) scale(.78) translate(-100 -131)\" style=\"fill:var(--pulpa)\"/><circle cx=\"100\" cy=\"168\" r=\"50\" style=\"fill:var(--cuesco)\"/></g>\n</defs></svg>\n";
export function crearIngesta(OP = {}) {
/* ---------- entorno: la extensión, montada dentro de otra app ----------
   Todo vive en un «shadow root»: los estilos y los nombres de la otra app no entran, y los de esta no salen. */
const EXT = true, EL = document.createElement('div'), RAIZ = EL.attachShadow({mode: 'open'}), LUGAR = 'equipo', FIN = new AbortController();
RAIZ.innerHTML = `<style>${ESTILOS}</style><style id="propios"></style><div class="raiz">${CUERPO}</div>`;
const CAJA = RAIZ.querySelector('.raiz');
const nube = () => OP.claude === undefined ? window.claude : OP.claude;
const guarda = OP.almacen || {leer: k => localStorage.getItem(k), escribir: (k, t) => localStorage.setItem(k, t)};
/* sube al inicio del registro solo si quedó más arriba de lo que se ve. Si la otra app tiene algo fijo arriba, que le ponga scroll-margin-top a su elemento */
function arriba() {
  if (!EL.isConnected) return;
  let p = EL.parentElement; while (p && !/auto|scroll/.test(getComputedStyle(p).overflowY)) p = p.parentElement;
  const borde = (p ? Math.max(0, p.getBoundingClientRect().top) : 0) + (parseFloat(getComputedStyle(EL).scrollMarginTop) || 0);
  if (EL.getBoundingClientRect().top < borde - 1) EL.scrollIntoView({block: 'start'});
}
/* pregunta a la otra app; si su función falla, el registro sigue funcionando */
const pide = (n, ...a) => { if (typeof OP[n] !== 'function') return undefined; try { return OP[n](...a); } catch (e) { console.error(`Registro de ingesta: falló «${n}»`, e); return undefined; } };
const oye = (d, t, f, o) => d.addEventListener(t, f, {...o, signal: FIN.signal});
/* aspecto: tema, colores sueltos, letra, dónde va la barra, espacio libre abajo y estilos propios */
let margenAbajo = 0;
function vestir(o) {
  if (o.tema !== undefined) { const t = {claro: 'light', oscuro: 'dark'}[o.tema]; if (t) CAJA.dataset.theme = t; else delete CAJA.dataset.theme; }
  if (o.barra !== undefined) CAJA.dataset.barra = o.barra === 'arriba' ? 'arriba' : 'abajo';
  if (o.letra !== undefined) CAJA.style.fontFamily = o.letra || '';
  if (o.colores !== undefined) { for (const k of [...CAJA.style]) if (k.startsWith('--')) CAJA.style.removeProperty(k); for (const [k, v] of Object.entries(o.colores || {})) CAJA.style.setProperty('--' + k, v); }
  if (o.margenAbajo !== undefined || o.colores !== undefined) { if (o.margenAbajo !== undefined) margenAbajo = o.margenAbajo; CAJA.style.setProperty('--margen-abajo', typeof margenAbajo === 'number' ? margenAbajo + 'px' : margenAbajo || '0px'); }
  if (o.css !== undefined) RAIZ.querySelector('#propios').textContent = o.css || '';
}
vestir({barra: 'abajo', ...OP});

/* ---------- estado ----------
   Cada dato guarda la hora de su último cambio (u). Al juntar dos copias (este equipo y la cuenta)
   gana la más nueva, dato por dato; un borrado queda como {x: 1} para que no reviva. */
const K1 = 'registro-ingesta-v1', K2 = 'registro-ingesta-v2';
const CFG0 = () => ({r: {}, ctrl: {}, foods: {}, platos: {}, no: {}, uso: {}});
const blanco = () => ({uid: null, cfg: CFG0(), dias: {}, pend: {}});
let S = blanco(), LS = true, ultU = 0, P = null, enLote = 0;
const sello = () => ultU = Math.max(Date.now(), ultU + 1);
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const copia = o => JSON.parse(JSON.stringify(o));
function canon(o) {
  if (Array.isArray(o)) return '[' + o.map(canon).join() + ']';
  if (o && typeof o === 'object') return '{' + Object.keys(o).filter(k => o[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(o[k])).join() + '}';
  return JSON.stringify(o ?? null);
}
const esObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
function nuevo(a, b) {
  if (!esObj(a)) return b; if (!esObj(b)) return a;
  const x = +a.u || 0, y = +b.u || 0;
  return x === y ? (canon(a) >= canon(b) ? a : b) : x > y ? a : b;
}
function unirMapa(a, b) {
  a = esObj(a) ? a : {}; b = esObj(b) ? b : {};
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const v = nuevo(a[k], b[k]); if (esObj(v)) o[k] = v; }
  return o;
}
const unirDia = (a, b) => ({it: unirMapa(a && a.it, b && b.it), m: unirMapa(a && a.m, b && b.m)});
const unirCfg = (a, b) => { const o = {}; for (const k of Object.keys(CFG0())) o[k] = unirMapa(a && a[k], b && b[k]); for (const f in o.ctrl) if (!esFecha(f)) delete o.ctrl[f]; return o; };

/* lectura */
const R = (k, d) => S.cfg.r[k] && S.cfg.r[k].v != null ? S.cfg.r[k].v : d;
const diaM = (f, k) => { const d = S.dias[f], v = d && d.m[k]; return v && !v.x ? v.v : undefined; };
const itemsDe = f => { const d = S.dias[f]; return d ? Object.entries(d.it).filter(([, i]) => esObj(i) && !i.x && i.v && CID.includes(i.m)).map(([id, i]) => ({...i, id, t: String(i.t || ''), s: String(i.s || ''), h: /^\d\d:\d\d$/.test(i.h) ? i.h : '12:00'})).sort((a, b) => aMin(a.h) - aMin(b.h) || (a.u || 0) - (b.u || 0)) : []; };
/* Qué se entrena ese día: manda lo que la persona eligió, después lo que diga la otra app y al final la semana del plan */
const tipoAfuera = f => { const t = pide('tipoDia', f); return TIPOS[t] ? t : null; };
const tipoDe = f => diaM(f, 'tipo') || tipoAfuera(f);
/* La semana de entreno de la otra app se lee de los próximos siete días de lunes a domingo, que todavía son puro plan */
function semAfuera() {
  const l = mas(lunes(hoy()), 7), d = Array.from({length: 7}, (_, i) => tipoAfuera(mas(l, i)));
  return d.some(Boolean) ? d.map(t => t || 'descanso') : null;
}
const calcPlan = () => armarPlan(S.cfg, semAfuera());
/* La meta de cada día se guarda con ese día: cambiar el plan no reescribe lo que ya pasó */
const FIJA = ['kcal', 'p', 'pLo', 'pHi', 'c', 'f', 'sat', 'azO', 'azA', 'fib', 'pCom', 'ncom'];
function metas(f) {
  const m = metasDia(P, f, tipoDe(f)), v = f < hoy() ? diaM(f, 'meta') : null;
  if (esObj(v)) { for (const k of FIJA) if (+v[k] > 0) m[k] = +v[k]; if (TIPOS[v.tipo]) { m.tipo = v.tipo; m.d = +v.d || 0; } }
  return m;
}
function fijarMeta(f, otra) {
  if (!P || f > hoy() || !itemsDe(f).length) return;
  const v = diaM(f, 'meta'); if (v && f < hoy() && !otra) return;
  const m = metasDia(P, f, tipoDe(f)), n = {...Object.fromEntries(FIJA.map(k => [k, m[k]])), tipo: m.tipo, d: m.d};
  if (canon(v) !== canon(n)) { S.dias[f].m.meta = {v: n, u: sello()}; S.pend['d:' + f] = sello(); }
}
const vivos = m => Object.entries(S.cfg[m]).filter(([, x]) => esObj(x) && !x.x).map(([id, x]) => ({...x, id}));
const propios = () => vivos('foods').map(f => ({...f, g: 'Tus alimentos', al: f.al || [], propio: true, t: f.t || '', s: f.s || '', q: f.q || 1})).sort((a, b) => b.u - a.u);
const todos = () => [...propios(), ...BASE];
const alim = id => BASE.find(a => a.id === id) || propios().find(a => a.id === id);
const indice = () => Object.fromEntries(todos().map(a => [a.id, a]));
const usos = () => Object.fromEntries(Object.entries(S.cfg.uso).map(([k, x]) => [k, x.n || 0]));
const vetados = () => Object.fromEntries(vivos('no').map(x => [x.id, 1]));
function totalDia(f) {
  const its = itemsDe(f);
  if (its.length) return sumar(its);
  const r = diaM(f, 'res');
  return r ? {...SUMA0(), ...r, solo: true} : SUMA0();
}
function completo(f) {
  const c = diaM(f, 'completo');
  if (c != null) return !!c;
  const t = totalDia(f), k = metas(f).kcal;
  return t.kcal >= (f === hoy() ? .85 : .6) * k;
}
/* Peso y cintura se guardan aquí, con cada día. Si la otra app da «medidas» y «alMedir», viven solo allá:
   así no hay dos copias que se contradigan. Con «medidas» sola, se leen las de allá y mandan las de aquí. */
const MED = typeof OP.medidas === 'function' && typeof OP.alMedir === 'function', MD = ['peso', 'cintura'];
const deAfuera = () => { const o = {}, l = pide('medidas'); if (Array.isArray(l)) for (const x of l) if (x && esFecha(x.f)) o[x.f] = x; return o; };
function medidas() {
  const o = {}, d = MED ? deAfuera() : S.dias;
  for (const f in d) { const [peso, cintura] = MD.map(k => +(MED ? d[f][k] : diaM(f, k)) || 0); if (peso > 0 || cintura > 0) o[f] = {peso, cintura}; }
  return o;
}
function serie(k) {
  const o = {}, pon = m => { for (const f in m) if (m[f] && !m[f].x && +m[f][k] > 0) o[f] = +m[f][k]; };
  if (!MED) pon(deAfuera());
  pon(S.cfg.ctrl); pon(medidas());
  return Object.keys(o).sort().map(f => ({f, y: o[f]}));
}
const pesos = () => serie('peso'), cinturas = () => serie('cintura');
/* las que ya estaban guardadas aquí (o venían en un respaldo) pasan a la otra app, sin pisar las que ella tenga */
function mudarMedidas() {
  if (!MED) return;
  const a = deAfuera();
  for (const f in S.dias) {
    const n = {}, l = MD.filter(k => diaM(f, k) != null);
    if (!l.length) continue;
    for (const k of l) if (!(a[f] && +a[f][k] > 0) && +diaM(f, k) > 0) n[k] = +diaM(f, k);
    try { if (Object.keys(n).length) OP.alMedir(f, n); } catch (e) { console.error('Registro de ingesta: no pude pasar una medida', e); continue; }
    for (const k of l) S.dias[f].m[k] = {x: 1, u: sello()};
    S.pend['d:' + f] = sello();
  }
}
const kcalCompletos = (ref, n) => { const o = {}; for (let i = 1; i <= n; i++) { const f = mas(ref, -i); if (S.dias[f] && completo(f)) o[f] = totalDia(f).kcal; } return o; };
function lectura() {
  const ref = hoy(), ps = pesos(), cs = cinturas(), r = ritmo(ps, ref), g = P ? gastoReal(ps, kcalCompletos(ref, 28), P.mantF, ref) : null;
  let cint = null;
  if (cs.length > 1) { const b = cs[cs.length - 1], a = cs.filter(x => { const d = entre(x.f, b.f); return d >= 12 && d <= 45; })[0]; if (a && entre(b.f, ref) <= 21) cint = {d: b.y - a.y, dias: entre(a.f, b.f), de: a, a: b}; }
  let fza = null;
  for (let i = 0; i < 14 && !fza; i++) fza = diaM(mas(ref, -i), 'fuerza') || null;
  if (!fza) { const x = pide('fuerza'); if (['sube', 'igual', 'baja'].includes(x)) fza = x; }
  return {ps, cs, r, g, cint, fza, compl: Object.keys(kcalCompletos(ref, 14)).length, rev: P ? revisar({r, cint, fza, g, P, compl: Object.keys(kcalCompletos(ref, 14)).length}) : null};
}

/* escritura */
const tocados = new Map();
function toca(k, otra) { S.pend[k] = sello(); if (k !== 'cfg') tocados.set(k.slice(2), otra || tocados.get(k.slice(2)) || false); if (!enLote) cerrarCambio(); }
function cerrarCambio() {
  P = calcPlan();
  fijarMeta(hoy()); for (const [f, otra] of tocados) fijarMeta(f, otra); tocados.clear();
  guardar(); pintar(); subirPronto(); avisarAfuera();
}
function lote(fn) { enLote++; try { fn(); } finally { if (!--enLote) cerrarCambio(); } }
function ponR(k, v) { S.cfg.r[k] = {v, u: sello()}; toca('cfg'); }
function ponM(m, id, o) { S.cfg[m][id] = {...o, u: sello()}; delete S.cfg[m][id].id; toca('cfg'); }
function quitaM(m, id) { S.cfg[m][id] = {x: 1, u: sello()}; toca('cfg'); }
const dia = f => S.dias[f] || (S.dias[f] = {it: {}, m: {}});
function ponI(f, i) { const o = {...i, u: sello()}; delete o.id; dia(f).it[i.id] = o; toca('d:' + f); }
function quitaI(f, id) { dia(f).it[id] = {x: 1, u: sello()}; toca('d:' + f); }
function ponD(f, k, v) {
  if (MD.includes(k)) { pide('alMedir', f, {[k]: v ?? null}); if (MED) { if (!enLote) cerrarCambio(); return; } }
  dia(f).m[k] = v == null ? {x: 1, u: sello()} : {v, u: sello()}; toca('d:' + f, k === 'tipo');
}
function usar(id, n) { if (!id) return; const x = S.cfg.uso[id]; S.cfg.uso[id] = {n: Math.max(0, (x && x.n || 0) + n), u: sello()}; S.pend.cfg = sello(); }
function guardar() {
  P = calcPlan();
  try { guarda.escribir(K2, JSON.stringify(S)); LS = true; } catch (e) { LS = false; }
}

/* crear un registro a partir de un alimento */
const escala = (v, k) => Object.fromEntries(NU.map(n => [n, r2((v[n] || 0) * k)]));
function crearItem(a, gr, com, extra) {
  const m = medida(a, gr);
  return {id: nid(), m: com, n: a.n, q: m.q, pu: m.e, gr: a.sg ? null : r1(gr), un: a.un, v: escala(a.v, gr / 100), t: a.t, s: a.s, ref: a.id, h: UI.dia === hoy() ? horaYa() : COM[com].h, ...extra};
}
const txCant = i => i.pu === 'g' || i.pu === 'ml' ? n0(i.gr) + ' ' + i.pu : txNum(i.q) + ' ' + plural(i.pu, i.q) + (i.gr ? ` (${n0(i.gr)} ${i.un})` : '');

/* paso desde la versión anterior de la app */
const REF1 = {leche: 'leche0', yogur: 'yogurp', cafe: 'cafeg'}, SEL1 = {cal: 'c', azu: 'z', gsat: 'g', sod: 'n'};
function desdeV1(o) {
  const c = blanco(), u = +o.actualizado || 1, pf = o.perfil || {};
  if (pf.peso > 0) c.cfg.r.perfil = {v: {nombre: String(pf.nombre || '').slice(0, 60), sexo: 'm', edad: +pf.edad || 25, talla: +pf.talla || 170, peso: +pf.peso, act: ACT[pf.actividad] ? pf.actividad : 'media', def: lim(+pf.deficit || 0, 0, 20)}, u: 2};
  if (o.metas && o.metas.modo === 'manual') { const m = o.metas; c.cfg.r.metas = {v: {kcal: +m.kcal, p: +m.p, c: +m.c, f: +m.f, sat: +m.sat, azO: +m.azOpt, azA: +m.azAlerta}, u}; }
  const conv = x => {
    const id = REF1[x.ref] || x.ref, a = BASE.find(b => b.id === id), un = x.unidad === 'ml' ? 'ml' : 'g', gr = x.unidad === 'porción' ? null : +x.cant, v = Object.fromEntries(NU.map(k => [k, r2(x.v && x.v[k])]));
    if (a && gr) for (const k of ['fib', 'na', 'caf']) v[k] = r2(a.v[k] * gr / 100);
    const d = x.t ? new Date(x.t) : null;
    return {m: CID.includes(x.comida) ? x.comida : 'snack', n: String(x.nombre || 'Alimento').slice(0, 80), q: +x.cant || 1, pu: x.unidad || 'g', gr, un, v, t: a ? a.t : x.e ? 'E' : '', s: (x.sellos || []).map(k => SEL1[k] || '').join(''), ref: a ? id : null, h: d ? p2(d.getHours()) + ':' + p2(d.getMinutes()) : '12:00', u};
  };
  if (o.dia && esFecha(o.dia.fecha)) for (const x of o.dia.items || []) (c.dias[o.dia.fecha] = c.dias[o.dia.fecha] || {it: {}, m: {}}).it[String(x.id)] = conv(x);
  for (const h of o.hist || []) if (esFecha(h.fecha) && !c.dias[h.fecha]) c.dias[h.fecha] = {it: {}, m: {res: {v: {kcal: +h.kcal || 0, p: +h.p || 0, c: +h.c || 0, f: +h.f || 0, sat: +h.sat || 0, az: +h.az || 0, sel: +h.sellos || 0, en: (+h.eAz || 0) + (+h.e0 || 0), enA: +h.eAz || 0, n: +h.n || 0}, u}}};
  for (const x of o.propios || []) if (x && x.id && x.n) { const sg = x.u === 'porción', bc = +x.bc > 0 ? +x.bc : 100; c.cfg.foods[x.id] = {n: x.n, un: x.u === 'ml' ? 'ml' : 'g', sg: sg ? 1 : 0, v: escala(x.v, sg ? 1 / bc : 100 / bc), t: x.e ? 'E' : '', s: (x.s || []).map(k => SEL1[k] || '').join(''), por: sg ? [['porción', 100]] : [[x.u === 'ml' ? 'porción' : 'porción', +x.por || 100]], q: 1, u}; }
  for (const [k, n] of Object.entries(o.uso || {})) c.cfg.uso[REF1[k] || k] = {n: +n || 0, u};
  return c;
}
function juntar(c) {
  S.cfg = unirCfg(S.cfg, c.cfg); S.pend.cfg = sello();
  for (const f in c.dias) { S.dias[f] = unirDia(S.dias[f], c.dias[f]); S.pend['d:' + f] = sello(); }
}
function cargarLocal() {
  try {
    const t = guarda.leer(K2);
    if (t) { const o = JSON.parse(t); S = {uid: o.uid || null, cfg: unirCfg(o.cfg, null), dias: {}, pend: esObj(o.pend) ? o.pend : {}}; for (const f in o.dias || {}) if (esFecha(f)) S.dias[f] = unirDia(o.dias[f], null); }
    else { const v = guarda.leer(K1); if (v) { juntar(desdeV1(JSON.parse(v))); S.v1 = 1; } }
  } catch (e) { try { guarda.leer(K2); } catch (_) { LS = false; } }
  P = calcPlan();
}
/* Otra ventana de la misma app guardó algo: se junta dato por dato, sin pisar lo de esta */
function deOtraVentana(t) {
  let o, c = false;
  try { o = JSON.parse(t); } catch (e) { return; }
  if (!esObj(o) || (o.uid || null) !== (S.uid || null)) return;
  const g = unirCfg(S.cfg, o.cfg); if (canon(g) !== canon(S.cfg)) { S.cfg = g; c = true; }
  for (const f in o.dias || {}) if (esFecha(f)) { const d = unirDia(S.dias[f], o.dias[f]); if (!S.dias[f] || canon(d) !== canon(S.dias[f])) { S.dias[f] = d; c = true; } }
  if (!c) return;
  const antes = !!P; P = calcPlan(); if (!antes && P) mostrar(); else pintar(); avisarAfuera();
}
/* Suma un respaldo a lo que hay. Devuelve cuántos días traía; lanza si el archivo no es de esta app */
function cargarRespaldo(o) {
  if (!esObj(o) || o.app !== 'registro-ingesta' || !esObj(o.dias)) throw new Error('No es un respaldo del registro de ingesta');
  const f = Object.keys(o.dias).filter(esFecha), antes = !!P;
  juntar({cfg: unirCfg(o.cfg, null), dias: Object.fromEntries(f.map(k => [k, unirDia(o.dias[k], null)]))}); mudarMedidas(); cerrarCambio();
  if (!antes && P) { mostrar(); arriba(); }
  return f.length;
}

/* ---------- copia en la cuenta de Claude ---------- */
const N = {modo: 'local', cfg: null, col: null, v1: null, rem: {}, vis: {}, todos: false, sub: false, tm: 0, lista: false};
const refDe = k => k === 'cfg' ? N.cfg : N.col.doc(k.slice(2));
function llega(k, s) {
  const md = s.metadata || {}, d = s.exists ? s.data() : null;
  let cambio = false;
  if (k === 'cfg') { if (d) { const u = unirCfg(S.cfg, d); if (canon(u) !== canon(S.cfg)) { S.cfg = u; cambio = true; } } if (!md.fromCache) { N.rem.cfg = d ? canon(d) : ''; N.vis.cfg = 1; } }
  else { const f = k.slice(2); if (d && esFecha(f)) { const u = unirDia(S.dias[f], d); if (canon(u) !== canon(S.dias[f])) { S.dias[f] = u; cambio = true; } } if (!md.fromCache) { N.rem[k] = d ? canon(d) : ''; N.vis[k] = 1; } }
  return cambio;
}
async function trasLlegar(cambio) {
  if (cambio) { mudarMedidas(); guardar(); pintar(); avisarAfuera(); }
  if (N.vis.cfg && N.todos && !N.lista) {
    N.lista = true; clearTimeout(N.lento);
    if (!R('perfil') || !N.rem.cfg) { try { const s = await N.v1.get(); if (s.exists) { juntar(desdeV1(s.data())); guardar(); } } catch (e) {} }
    N.modo = 'ok'; pintarNube(); alLlegar(); subirPronto(0);
  }
}
function falla(e) {
  clearTimeout(N.lento);
  if (e && e.code === 'unavailable' && !N.reint) { N.reint = 1; setTimeout(oir, 4000); return; }
  N.modo = 'error'; pintarNube(); alLlegar();
}
function oir() {
  try {
    N.cfg.onSnapshot(s => trasLlegar(llega('cfg', s)), falla);
    N.col.orderBy('f', 'desc').limit(150).onSnapshot(q => { let c = false; for (const d of q.docs) c = llega('d:' + d.id, d) || c; if (!(q.metadata && q.metadata.fromCache)) N.todos = true; trasLlegar(c); }, falla);
  } catch (e) { falla(e); }
}
async function conectar() {
  const C = nube();
  if (!C || typeof C.use !== 'function') { alLlegar(); return; }
  N.modo = 'conectando'; pintarNube();
  N.lento = setTimeout(() => { if (!N.lista) { N.modo = 'lento'; pintarNube(); alLlegar(); } }, 10000);
  let db = null, us = null, id = null;
  try { [db, us] = await Promise.all([C.use('db'), C.use('user')]); if (us) id = await us.id(); } catch (e) {}
  if (!db || !id) { clearTimeout(N.lento); N.modo = 'local'; pintarNube(); alLlegar(); return; }
  if (S.uid && S.uid !== id) { try { guarda.escribir(K2 + ':' + S.uid, JSON.stringify(S)); } catch (e) {} S = blanco(); P = null; }
  S.uid = id;
  const r = 'data/users/' + id;
  N.cfg = db.doc(r + '/app2'); N.col = db.collection(r + '/app2/dias'); N.v1 = db.doc(r + '/registro');
  oir();
}
function subirPronto(ms) { if (!N.lista || N.modo === 'local') return; clearTimeout(N.tm); N.tm = setTimeout(subir, ms == null ? 700 : ms); }
async function subir() {
  if (N.sub || !N.lista) return;
  N.sub = true;
  let otra = false;
  try {
    for (const k of Object.keys(S.pend)) {
      const ref = refDe(k);
      if (!N.vis[k]) { const s = await ref.get(); if (s.metadata && s.metadata.fromCache) { otra = true; continue; } if (llega(k, s)) { guardar(); pintar(); } }
      const t = S.pend[k], d = k === 'cfg' ? S.cfg : {f: k.slice(2), ...S.dias[k.slice(2)]}, c = canon(d);
      if (c !== N.rem[k]) { await ref.set(copia(d)); N.rem[k] = c; }
      if (S.pend[k] === t) delete S.pend[k]; else otra = true;
    }
    N.modo = 'ok'; N.fallas = 0;
  } catch (e) {
    N.fallas = (N.fallas || 0) + 1;
    if (e && e.code === 'unavailable' && N.fallas < 4) setTimeout(() => subirPronto(0), 1500 * N.fallas + Math.random() * 1500);
    else N.modo = 'error';
  } finally { N.sub = false; guardar(); pintarNube(); if (otra && N.modo === 'ok') subirPronto(1500); }
}

/* ---------- piezas de pantalla ---------- */
const $ = (s, r = RAIZ) => r.querySelector(s), $$ = (s, r = RAIZ) => [...r.querySelectorAll(s)];
const ESC = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
const IC = {
  izq: 'M15 5l-7 7 7 7', der: 'M9 5l7 7-7 7', mas: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', ok: 'M5 12.5l4.5 4.5L19 7.5', ojo: 'M12 5.5v8.5M12 18.4v.1',
  copiar: 'M9 9h10v11H9zM5 15V4h10', foto: 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 16.6a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6z',
  hoy: 'M7 4v7a2.5 2.5 0 0 0 5 0V4M9.5 4v16M17.5 20V4c-2 1.8-3 4.8-3 8.5h3', semana: 'M5 20v-7M12 20V5M19 20v-10',
  cuerpo: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 12a4 4 0 0 1 8 0zM12 12l1.6-2.4',
  plan: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 9.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8zM8 19.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z', nada: 'M7 12h.01M12 12h.01M17 12h.01'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const OCT = '<svg class="oct" viewBox="0 0 20 20" aria-hidden="true"><path d="M6.3 1h7.4L19 6.3v7.4L13.7 19H6.3L1 13.7V6.3z"/></svg>';
const pct = (v, m) => m > 0 ? lim(v / m * 100, 0, 100) : 0;
const UI = {tab: 'hoy', dia: hoy(), sem: lunes(hoy()), met: 'kcal', sel: null, inf: 'sem', rango: '12', com: null, idea: null, pag: 0, seguir: hoy()};
const comidaHora = () => { const h = new Date().getHours(); return h < 11 ? 'desayuno' : h < 16 ? 'almuerzo' : h < 20 ? 'once' : 'cena'; };
const lista = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + (/^h?i/.test(norm(l[l.length - 1])) ? ' e ' : ' y ') + l[l.length - 1];
const txSellos = s => lista([...(s || '')].map(k => SELLO[k]).filter(Boolean));
const enc = (u, tx) => `<a href="${u}" target="_blank" rel="noopener">${tx}</a>`;

function aviso(tx, acc = [], ms = 6500, clave) {
  const b = $('#toasts'), e = document.createElement('div'), p = document.createElement('p');
  if (clave) { $$(`#toasts [data-k="${clave}"]`).forEach(x => x.remove()); e.dataset.k = clave; }
  e.className = 'toast'; p.textContent = nb(tx); e.append(p);
  const fin = () => { clearTimeout(t); e.remove(); }, t = setTimeout(fin, ms);
  for (const [n, f] of acc) { const x = document.createElement('button'); x.type = 'button'; x.textContent = n; x.onclick = () => { fin(); f(); }; e.append(x); }
  const dl = dlgAbierto(); p.onclick = fin;
  (dl || CAJA).append(b); b.append(e);
  while (b.children.length > (dl ? 1 : 2)) b.firstChild.remove();
}
const dlgAbierto = () => $$('dialog[open]').pop();
/* cada hoja abierta se le avisa a la otra app (opción «hoja»), para que su botón atrás cierre la hoja y no la página */
const HOJAS = new Map();
const abrir = d => { if (d.open) return; d.showModal(); const f = pide('hoja', () => cerrar(d)); if (typeof f === 'function') HOJAS.set(d, f); };
const cerrar = d => { if (d && d.open) d.close(); };
function confirmar(t, x, si, no = 'Cancelar') {
  return new Promise(res => {
    const d = $('#dCo'); $('#coT').textContent = t; $('#coP').textContent = x; $('#coSi').textContent = si; $('#coNo').textContent = no;
    let v = false; $('#coSi').onclick = () => { v = true; cerrar(d); }; $('#coNo').onclick = () => cerrar(d); d.onclose = () => { d.onclose = null; res(v); };
    abrir(d);
  });
}

/* ---------- cabecera ---------- */
function pintarCab() {
  const h = hoy(), t = UI.tab, nav = t === 'hoy' || t === 'semana';
  let a, b;
  if (t === 'hoy') { const d = entre(h, UI.dia); a = d === 0 ? 'Hoy' : d === -1 ? 'Ayer' : d === 1 ? 'Mañana' : cap(DIAS[dsem(UI.dia)]); b = fLarga(UI.dia); }
  else if (t === 'semana') { const d = entre(lunes(h), UI.sem) / 7, f = mas(UI.sem, 6), m1 = UI.sem.slice(5, 7) === f.slice(5, 7); a = d === 0 ? 'Esta semana' : d === -1 ? 'La semana pasada' : 'Semana'; b = `${m1 ? +UI.sem.slice(8) : fMes(UI.sem)} al ${fMes(f)}`; }
  else if (t === 'cuerpo') { const c = esFecha(R('control')) ? R('control') : null, d = c ? entre(h, c) : -1; a = 'Cuerpo'; b = c && d >= 0 ? `Próximo control: ${fLarga(c)}${d === 0 ? ', hoy' : d === 1 ? ', mañana' : `, en\u00a0${d}\u00a0días`}` : 'Peso, cintura y controles'; }
  else { a = 'Plan'; b = 'Metas y criterios'; }
  $('#h1').innerHTML = `${a}<small>${b}</small>`;
  $('#bAntes').hidden = $('#bDespues').hidden = !nav; $('#tit').classList.toggle('solo', !nav);
  $('#bDespues').disabled = t === 'hoy' ? entre(h, UI.dia) >= 7 : UI.sem >= lunes(h);
  $('#bCopiar').hidden = t !== 'hoy';
  for (const x of $$('[data-tab]')) if (x.dataset.tab === t) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current');
}
function pintarNube() {
  const m = N.modo, g = $('#guard'); if (!g) return;
  g.dataset.m = m;
  g.lastElementChild.textContent = m === 'ok' ? `Guardado en tu cuenta de Claude y en este ${LUGAR}.` : m === 'conectando' ? 'Conectando con tu cuenta…' : m === 'lento' ? `Tu cuenta no responde todavía. Por ahora se guarda en este ${LUGAR}.` : m === 'error' ? (LS ? `No pude guardar en tu cuenta. Tus datos siguen en este ${LUGAR}.` : 'No se pudo guardar. Descarga un respaldo antes de cerrar.') : LS ? `Guardado solo en este ${LUGAR}.` : `Este ${LUGAR} no deja guardar: descarga un respaldo antes de cerrar.`;
}

/* ---------- hoy ---------- */
function medidor(t, m) {
  const r = m.kcal ? t.kcal / m.kcal : 0, q = m.kcal - Math.round(t.kcal), so = q < 0, ex = lim(r - 1, 0, 1) * 100;
  return `<svg viewBox="0 0 200 253" role="img" aria-label="Llevas ${n0(t.kcal)} de ${n0(m.kcal)} kilocalorías. ${so ? 'Te pasaste' : 'Te quedan'} ${n0(Math.abs(q))}."><use href="#paltaP" class="g3"/><use href="#paltaP" class="g0"/><use href="#paltaP" class="g1" style="stroke-dasharray:${Math.min(100, r * 100).toFixed(1)} 101"/>${ex ? `<use href="#paltaP" class="g2" style="stroke-dasharray:${ex.toFixed(1)} 101"/>` : ''}<use href="#paltaP" class="g4" transform="translate(100 129) scale(.82) translate(-100 -129)"/><circle class="g5" cx="100" cy="161" r="55"/><path class="g6" d="M65 139a41 41 0 0 1 20-17"/><text class="gt" x="100" y="80">Te</text><text class="gt" x="100" y="97">${so ? 'pasaste' : 'quedan'}</text><text class="gn" x="100" y="171"${n0(q).length > 4 ? ' style="font-size:33px"' : ''}>${n0(Math.abs(q))}</text><text class="gk" x="100" y="192">kcal</text></svg>`;
}
function macro(k, t, m) {
  const n = {p: 'Proteínas', c: 'Carbohidratos', f: 'Grasas'}[k], v = t[k], g = m[k], mx = Math.max(k === 'p' ? m.pHi * 1.08 : g * 1.12, v * 1.03);
  const cl = k === 'p' ? (v < m.pLo ? '' : v <= m.pHi ? 'ok' : 'av') : v > g * 1.1 ? 'av' : '';
  const q = g - v, tx = k === 'p' && v >= m.pLo && v <= m.pHi ? (q > .5 ? `En el rango; faltan ${n0(q)} g` : 'Meta lista') : q > .5 ? `Faltan ${n0(q)} de ${n0(g)} g` : q > -.05 * g ? 'Justo en la meta' : `${n0(-q)} g sobre la meta`;
  return `<button class="mac" type="button" data-ac="det" data-k="${k}" aria-label="${n}: ${n0(v)} de ${n0(g)} gramos. ${tx}"><span class="l1">${n}<b>${n0(v)} g</b></span><span class="mb">${k === 'p' ? `<i class="rg" style="left:${pct(m.pLo, mx)}%;width:${pct(m.pHi, mx) - pct(m.pLo, mx)}%"></i>` : ''}<i class="${cl}" style="width:${pct(v, mx)}%"></i>${k === 'p' ? '' : `<i class="tk" style="left:${pct(g, mx)}%"></i>`}</span><span class="l2">${tx}</span></button>`;
}
function frase(t, m, its, f) {
  const h = hoy(), q = m.kcal - t.kcal, fp = m.p - t.p, ya = new Set(its.map(i => i.m)), min = aMin(horaYa());
  if (!its.length) return t.solo ? 'De este día solo quedó el resumen.' : f === h ? (min < 660 ? `Parte con unos ${m.pCom} g de proteína: así no llegas corto en la noche.` : 'Toca el botón + y escribe lo que comiste, tal como lo dirías.') : f > h ? 'Puedes dejar anotado lo que piensas comer.' : 'Este día no tiene registros. Puedes agregarlos ahora.';
  if (q < -.05 * m.kcal) return f === h ? 'Hoy te pasaste de la meta. No hace falta compensar: mañana sigue con la de siempre.' : 'Este día te pasaste de la meta. Uno solo no cambia la semana.';
  if (t.az > m.azA) return `Azúcar en rojo: ${n0(t.az)} g. Lo que queda del día, sin dulces ni bebidas con azúcar.`;
  if (t.sat > m.sat) return `Pasaste el máximo de grasas saturadas (${n0(m.sat)} g). Prefiere pescado, pollo o legumbres en lo que queda.`;
  if (q <= .05 * m.kcal) return t.p >= m.pLo ? 'Día redondo: calorías en la meta y proteína en el rango.' : `Calorías listas, pero faltaron ${n0(m.pLo - t.p)} g de proteína.`;
  if (fp <= 5) return `Proteína lista. Quedan ${n0(q)} kcal para carbohidratos, fruta y verdura.`;
  const pend = f === h ? CID.filter(c => c !== 'snack' && !ya.has(c) && aMin(COM[c].h) > min - 90) : [];
  if (fp * 4 > q * .5) return `Te faltan ${n0(fp)} g de proteína y quedan pocas calorías: busca atún, claras, pollo o whey.`;
  if (pend.length === 1) return `Te faltan ${n0(fp)} g de proteína para ${pend[0] === 'once' || pend[0] === 'cena' ? 'la' : 'el'} ${COM[pend[0]].n.toLowerCase()}. Más abajo hay ideas que cierran el día.`;
  return pend.length ? `Te faltan ${n0(fp)} g de proteína: unos ${n0(fp / pend.length)} g en ${lista(pend.map(c => (c === 'once' || c === 'cena' ? 'la ' : 'el ') + COM[c].n.toLowerCase()))}.` : `Te faltan ${n0(fp)} g de proteína y ${n0(q)} kcal.`;
}
const corteCaf = () => deMin(aMin(P.sueno) - 528);
function estados(t, m, its, f) {
  const tarde = its.filter(i => (i.v.caf || 0) >= 80 && aMin(i.h) > aMin(corteCaf())), dosis = Math.max(0, ...its.map(i => i.v.caf || 0)), ag = diaM(f, 'agua') || 0, vb = t.p > 0 ? t.pv / t.p * 100 : 0;
  const tope = (v, g, c = .8) => v > g * 1.005 ? 'mal' : v > g * c ? 'av' : 'ok';
  return {
    sat: {n: 'Grasas saturadas', v: n1(t.sat), de: `de ${n0(m.sat)} g`, r: t.sat / m.sat, e: tope(t.sat, m.sat)},
    az: {n: 'Azúcar añadido', v: n1(t.az), de: `de ${n0(m.azO)} g`, r: t.az / m.azO, e: t.az <= m.azO ? 'ok' : t.az <= m.azA ? 'av' : 'mal'},
    fib: {n: 'Fibra', v: n0(t.fib), de: `de ${n0(m.fib)} g`, r: t.fib / m.fib, e: t.fib >= m.fib ? 'ok' : ''},
    fv: {n: 'Frutas y verduras', v: n0(t.fv), de: `de ${n0(m.fv)} g`, r: t.fv / m.fv, e: t.fv >= m.fv ? 'ok' : ''},
    na: {n: 'Sodio', v: n0(t.na), de: `de ${n0(m.na)} mg`, r: t.na / m.na, e: t.na > m.na * 1.5 ? 'mal' : t.na > m.na ? 'av' : 'ok'},
    caf: {n: 'Cafeína', v: n0(t.caf), de: `de ${n0(m.caf)} mg`, r: t.caf / m.caf, e: t.caf > m.caf ? 'mal' : tarde.length || dosis > m.cafD ? 'av' : 'ok', tarde, dosis},
    vb: {n: 'Proteína de calidad', v: t.p > 0 ? n0(vb) : '0', de: 'de 60 %', r: vb / 60, e: vb >= 60 ? 'ok' : ''},
    agua: {n: 'Agua', v: n2(ag / 1000), de: `de ${n1(m.agua / 1000)} L`, r: ag / m.agua, e: ag >= m.agua ? 'ok' : ''}
  };
}
const luz = e => `<span class="luz" aria-label="Semáforo en ${e === 'ok' ? 'verde' : e === 'av' ? 'amarillo' : 'rojo'}"><i class="${e === 'ok' ? 'on' : ''}"></i><i class="${e === 'av' ? 'on' : ''}"></i><i class="${e === 'mal' ? 'on' : ''}"></i></span>`;
function celda(k, x, vacio) {
  const s = k === 'az' ? luz(x.e) : !vacio && x.e === 'mal' ? `<span class="tmalx">${ic('ojo')}</span>` : !vacio && x.e === 'av' ? `<span class="tavx">${ic('ojo')}</span>` : '';
  const b = `<button class="ct" type="button" data-ac="det" data-k="${k}"><span class="cn">${x.n}${s}</span><span class="cv"><b>${x.v}</b> ${x.de}</span><span class="mb"><i class="${vacio ? '' : x.e}" style="width:${lim(x.r * 100, 0, 100)}%"></i></span></button>`;
  return k === 'agua' ? `<div class="agua">${b}<button class="ib" type="button" data-ac="agua" data-v="250" aria-label="Sumar un vaso de agua de 250 ml">${ic('mas')}</button></div>` : b;
}
function filaItem(i, f) {
  const d = i.v.p >= .5 ? [`${n0(i.v.p)} g prot.`] : []; if (i.v.az >= .5) d.push(`${n1(i.v.az)} g azúcar`); if (i.v.caf >= 20) d.push(`${n0(i.v.caf)} mg cafeína`);
  const s = i.s ? `<span>${OCT} Alto en ${esc(txSellos(i.s))}</span>` : '';
  return `<li class="it"><button class="ed" type="button" data-ac="editar" data-id="${esc(i.id)}" aria-label="Editar ${esc(i.n)}"><b>${esc(i.n)}</b> <span class="q">${esc(nb(txCant(i)))}</span><small>${d.map(x => `<span>${x}</span>`).join('')}${i.est ? '<span>Estimado por Claude</span>' : ''}${s}</small></button><span class="k">${n0(i.v.kcal)}<small>kcal</small></span><button class="ib" type="button" data-ac="quitar" data-id="${esc(i.id)}" aria-label="Borrar ${esc(i.n)}">${ic('x')}</button></li>`;
}
function vHoy() {
  const f = UI.dia, its = itemsDe(f), t = totalDia(f), m = metas(f), pc = protComidas(its), vacio = !t.n, E = estados(t, m, its, f), ya = new Set(its.map(i => i.m));
  $('#bTipo').innerHTML = `${TIPOS[m.tipo].n}${P.sem.on ? (m.d ? `, ${sig(m.d, 0)} g de carbohidratos` : ', meta normal') : ''}<svg class="i" viewBox="0 0 24 24" aria-hidden="true" style="width:16px;height:16px;stroke-width:3"><path d="M5 9l7 7 7-7"/></svg>`;
  $('#medidor').innerHTML = medidor(t, m);
  $('#macros').innerHTML = ['p', 'c', 'f'].map(k => macro(k, t, m)).join('');
  $('#frase').textContent = nb(frase(t, m, its, f));
  $('#cal').innerHTML = [['No pasarse de', ['sat', 'az', 'na', 'caf']], ['Llegar a', ['fib', 'fv', 'vb', 'agua']]].map(([h, l]) => `<div class="cg"><h3>${h}</h3><div>${l.map(k => celda(k, E[k], vacio)).join('')}</div></div>`).join('');
  if (!UI.idea || UI.ideaDia !== f) { UI.ideaDia = f; UI.pag = 0; const h = comidaHora(); UI.idea = f === hoy() ? [h, ...CID.slice(CID.indexOf(h) + 1), 'snack'].find(c => !ya.has(c)) || 'snack' : CID.find(c => !ya.has(c)) || 'snack'; }
  $('#b-ideas').hidden = f < hoy();
  $('#hIdeas').textContent = `Qué comer ${COM[UI.idea].a.replace('a snacks', 'de snack')}`;
  $('#idCom').innerHTML = COMIDAS.map(c => `<button type="button" data-ac="idea-com" data-c="${c.id}" aria-pressed="${c.id === UI.idea}">${c.id === 'snack' ? 'Snack' : c.n}</button>`).join('');
  pintarIdeas(t, m, ya, its);
  $('#hCom').textContent = f === hoy() ? 'Lo que llevas' : 'Lo que comiste';
  $('#comidas').innerHTML = COMIDAS.map(c => {
    const l = its.filter(i => i.m === c.id), s = sumar(l), bien = s.p >= .9 * m.pCom;
    return `<article class="com"><div class="comh"><div><h3>${c.n}</h3><p class="d">${l.length ? `${n0(s.kcal)} kcal, ${n0(s.p)} g de proteína ${c.id === 'snack' ? '' : bien ? `<span class="eti ok">${ic('ok')}suficiente</span>` : `<span class="eti">ideal ${m.pCom} g</span>`}` : 'Sin registros'}</p></div><button class="ib add" type="button" data-ac="agregar" data-c="${c.id}" aria-label="Agregar ${c.a}">${ic('mas')}</button></div>${l.length ? `<ul>${l.map(i => filaItem(i, f)).join('')}</ul>` : ''}</article>`;
  }).join('');
  $('#cCompleto').checked = !vacio && completo(f); $('#cCompleto').disabled = vacio;
  pintarNota(t, m, pc, f, vacio);
  pintarReglas(t, m, E, vacio);
}
/* con una hoja abierta no se calculan ideas: se dejan para cuando se cierre */
let ideaT = 0, ideaK = '', ideaR = [], ideaP = null;
function pintarIdeas(t, m, ya, its) {
  const com = UI.idea, k = [UI.dia, com, Math.round(t.kcal), Math.round(t.p), m.kcal, m.p, Object.keys(vetados()).join(), horaYa().slice(0, 2)].join('|');
  if (k === ideaK) { dibujaIdeas(); return; }
  clearTimeout(ideaT); ideaP = null;
  if (!ideaR.length) $('#ideas').innerHTML = '<p class="sub">Probando combinaciones…</p>';
  const fn = () => {
    const O = objetivoComida(com, t, m, ya), hechas = Object.fromEntries(its.filter(i => i.ref).map(i => [i.ref, 1]));
    ideaR = sugerir(com, O, indice(), {no: vetados(), uso: usos(), hechas}); ideaR.O = O; ideaR.t = t; ideaR.m = m; ideaK = k; dibujaIdeas();
  };
  if (dlgAbierto()) ideaP = fn; else ideaT = setTimeout(fn, 30);
}
function dibujaIdeas() {
  const {O, t, m} = ideaR, el = $('#ideas'); if (!O) return;
  if (!ideaR.length) { el.innerHTML = `<p>${m.kcal - t.kcal < 90 ? 'Ya llegaste a tus calorías de hoy. Si tienes hambre, una ensalada, verduras o un té casi no suman.' : 'No encontré combinaciones con los alimentos que dejaste activos.'}</p><p style="margin-top:6px"><button class="b3" type="button" data-ac="idea-no">Elegir lo que sí como</button></p>`; return; }
  const ix = indice(), n = Math.min(3, ideaR.length), l = Array.from({length: n}, (_, i) => ideaR[(UI.pag * 3 + i) % ideaR.length]);
  el.innerHTML = l.map(r => `<div class="idea"><div><ul>${r.its.map(([id, g]) => `<li>${esc(cap(frasePorcion(ix[id], g)))}</li>`).join('')}</ul><p class="d">${n0(r.K)} kcal y ${n0(r.P)} g de proteína</p></div><button class="ib" type="button" data-ac="idea-si" data-i="${ideaR.indexOf(r)}" aria-label="Agregar esta idea ${COM[UI.idea].a}">${ic('mas')}</button></div>`).join('')
    + `<div class="fila" style="margin-top:6px">${ideaR.length > 3 ? '<button class="b2" type="button" data-ac="idea-mas">Otras ideas</button>' : ''}<button class="b3" type="button" data-ac="idea-no">Elegir lo que sí como</button></div>`;
}
function pintarNota(t, m, pc, f, vacio) {
  const x = notaDia(t, m, pc), fin = f < hoy() || completo(f), el = $('#nota7'), v = fin ? x.nota : x.max;
  if (vacio) { el.innerHTML = `<span class="sello7">7,0</span><p>${f < hoy() ? 'Este día no tiene registros.' : 'Todavía puedes sacarte un 7. La nota junta calorías, proteína y calidad, con 60 % de exigencia.'}</p>`; return; }
  if (t.solo) { el.innerHTML = '<p>Este día viene de la versión anterior y no alcanza para ponerle nota.</p>'; return; }
  const baja = x.C.filter(c => c.s < .995).sort((a, b) => b.w * (1 - b.s) - a.w * (1 - a.s)), bien = x.C.filter(c => c.s >= .995);
  el.innerHTML = `<span class="sello7" aria-label="Nota ${nd(v, 1)}">${v.toFixed(1).replace('.', ',')}</span><p>${fin ? `${v >= 6 ? 'Muy buen día.' : v >= 5 ? 'Buen día, con cosas por ajustar.' : v >= 4 ? 'Pasaste, con lo justo.' : 'Hoy no se dio. Un día no define la semana.'}` : 'Es la nota que todavía puedes sacar hoy.'}${bien.length ? ` Ya cumples: ${lista(bien.map(c => c.n.toLowerCase()))}.` : ''}</p>${baja.length ? `<p style="grid-column:1/-1;font-weight:700;margin-top:6px">${fin ? 'Lo que bajó la nota' : 'Lo que falta para llegar'}</p><ul class="crit">${baja.slice(0, 6).map(c => { const v = !fin && c.pend ? c.av : c.s; return `<li><span>${c.n}</span><span class="mb"><i style="width:${v * 100}%"></i></span><b>${n0(v * 100)} %</b></li>`; }).join('')}</ul>` : ''}`;
}
function pintarReglas(t, m, E, vacio) {
  const r = [], ne = t.en, q = R('informe');
  $('#hReg').textContent = q ? 'Las 5 reglas de tu informe' : 'Las 5 reglas del plan';
  r.push([t.p >= m.pLo && t.pv >= .6 * t.p ? 'ok' : 'nada', 'Proteína de alto valor biológico', vacio ? `Meta: ${m.pLo} a ${m.pHi} g, sobre todo de carnes magras, pescado, huevo, lácteos y legumbres.` : `Llevas ${n0(t.p)} g y ${n0(t.p ? t.pv / t.p * 100 : 0)} % es de carne, pescado, huevo, lácteo o soya.`]);
  r.push([vacio ? 'nada' : E.sat.e, 'Pocas grasas saturadas', vacio ? `Máximo ${n0(m.sat)} g al día.` : `${n1(t.sat)} g de un máximo de ${n0(m.sat)}.`]);
  const cq = t.ce + t.cr + t.az, ent = cq ? t.ce / cq * 100 : 0;
  r.push([vacio ? 'nada' : E.az.e === 'ok' && ent < 40 && t.cr > 60 ? 'av' : E.az.e, 'Pocos carbohidratos simples', vacio ? 'Prioriza avena, legumbres, papa, fruta y pan integral.' : `${n1(t.az)} g de azúcar añadido. ${cq > 20 ? `${n0(ent)} % de tus carbohidratos viene de alimentos enteros; ${n0(t.cr)} g, de harina o arroz blanco.` : ''}`]);
  r.push([vacio ? 'nada' : t.enA ? 'mal' : ne > 1 ? 'av' : ne ? 'nada' : 'ok', 'Bebidas energéticas con moderación', t.enA ? 'Tomaste una con azúcar. Prefiere la versión sin azúcar o un café cargado.' : ne ? `${ne === 1 ? 'Va una' : `Van ${ne}`} sin azúcar, con ${n0(t.caf)} mg de cafeína en el día.` : 'Ninguna hoy.']);
  r.push([vacio ? 'nada' : t.sel > 1 ? 'mal' : t.sel ? 'av' : 'ok', 'Sin sellos «ALTO EN»', t.sel ? `${t.sel === 1 ? 'Un alimento' : t.sel + ' alimentos'} con sellos hoy.` : 'Ningún alimento con sellos hoy.']);
  $('#reg').innerHTML = r.map(([e, a, b]) => `<li><span class="mk ${e}" role="img" aria-label="${{ok: 'Cumple', av: 'Atención', mal: 'No cumple', nada: 'En curso'}[e]}">${ic(e === 'ok' ? 'ok' : e === 'nada' ? 'nada' : e === 'av' ? 'ojo' : 'x')}</span><div><b>${a}</b><p>${b}</p></div></li>`).join('');
}

/* ---------- criterios: qué, cuánto, por qué y de dónde ---------- */
const FT = {
  defi: ['https://pubmed.ncbi.nlm.nih.gov/34623696/', 'Murphy y Koehler, 2022'], ritmo: ['https://pubmed.ncbi.nlm.nih.gov/21558571/', 'Garthe y otros, 2011'],
  prot: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC5470183/', 'ISSN, dietas y composición corporal, 2017'], prot2: ['https://openrepository.aut.ac.nz/handle/10292/18694', 'Refalo, Trexler y Helms, 2025'],
  comida: ['https://jissn.biomedcentral.com/articles/10.1186/s12970-018-0215-1', 'Schoenfeld y Aragon, 2018'], oms: ['https://www.who.int/es/news-room/fact-sheets/detail/healthy-diet', 'OMS, alimentación sana'],
  ops: ['https://www.paho.org/es/temas/alimentacion-saludable', 'OPS, alimentación saludable'], caf: ['https://www.efsa.europa.eu/en/efsajournal/pub/4102', 'EFSA, 2015'], sue: ['https://pubmed.ncbi.nlm.nih.gov/36870101/', 'Gardiner y otros, 2023'],
  nice: ['https://www.nice.org.uk/guidance/ng246/chapter/identifying-and-assessing-overweight-obesity-and-central-adiposity', 'NICE, 2025'], hall: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC3127505/', 'Hall y Chow, 2011'],
  ley: ['https://www.minsal.cl/ley-de-alimentos-manual-de-etiquetado-nutricional/', 'Minsal, ley de alimentos'], guia: ['https://www.minsal.cl/guias-alimentarias/', 'Minsal, Guías Alimentarias para Chile'], reds: ['https://pubmed.ncbi.nlm.nih.gov/37752011/', 'Consenso del COI, 2023'], agua: ['https://www.efsa.europa.eu/en/efsajournal/pub/1459', 'EFSA, 2010']
};
function criterio(k) {
  const b = P.b, m = metas(UI.dia), fk = P.ffm;
  const C = {
    kcal: ['Calorías', `${n0(P.mant)} kcal de gasto menos ${n0(P.pf.def)} % de déficit: ${n0(P.defK)} kcal menos al día.`, 'Con déficits de unas 500 kcal o más al día, entrenar con pesas deja de sumar músculo. Por eso el tuyo es moderado.', ['defi']],
    ritmo: ['Ritmo de baja', 'Entre 0,2 y 0,7 % de tu peso por semana.', 'Los deportistas que bajaron 0,7 % por semana ganaron más músculo y fuerza que los que bajaron al doble de velocidad.', ['ritmo']],
    p: ['Proteína del día', `${b.pLo} a ${b.pHi} g, meta ${b.p} g.${fk ? ` Son ${n2(b.p / fk)} g por cada kilo sin grasa (tienes unos ${n1(fk)} kg).` : ''}`, 'En déficit y con pesas se recomiendan 2,3 a 3,1 g por kilo sin grasa. Más proteína se asocia a conservar mejor el músculo.', ['prot', 'prot2']],
    com: ['Proteína por comida', `Unos ${P.pCom} g en ${P.ncom} comidas (0,4 g por kilo de peso).`, 'Repartirla ayuda, pero el total del día importa más. Si una comida queda corta, no pasa nada.', ['comida']],
    c: ['Carbohidratos', `${n0(b.c)} g en promedio${P.sem.on ? `, ${n0(m.c)} g este día` : ''}.`, 'Es lo que queda después de proteína y grasas. Van más altos en días de pierna porque son los que más energía piden.', []],
    f: ['Grasas', `${n0(b.f)} g, un 25 % de tus calorías.`, 'Alcanza para las hormonas y las vitaminas sin quitarles espacio a los carbohidratos. Prefiere palta, frutos secos, aceite de oliva y pescado.', []],
    sat: ['Grasas saturadas', `Máximo ${n0(b.sat)} g (8 % de tus calorías).`, 'La OMS pone el límite en 10 %. Tu plan pide evitarlas, así que va un poco más estricto.', ['oms']],
    az: ['Azúcar añadido', `Verde hasta ${n0(b.azO)} g (5 %), amarillo hasta ${n0(b.azA)} g (10 %) y rojo sobre eso.`, 'Cuenta el azúcar que se agrega, la miel y el jugo. El azúcar propio de la fruta entera y la leche no cuenta.', ['oms']],
    fib: ['Fibra', `${n0(b.fib)} g: 14 g por cada 1.000 kcal.`, 'La OMS pide al menos 25 g al día. Llena, ayuda a la digestión y viene con legumbres, avena, fruta y verdura.', ['oms']],
    fv: ['Frutas y verduras', '400 g al día, unas 5 porciones.', 'Las papas no cuentan. Dan volumen con pocas calorías, algo útil en déficit.', ['oms', 'guia']],
    na: ['Sodio', 'Menos de 2.000 mg, que son 5 g de sal.', 'La sal que agregas al cocinar no aparece sola: súmala como «sal» si quieres un número más real.', ['ops']],
    caf: ['Cafeína', `Hasta 400 mg al día y 200 mg por vez. Para dormir a las ${P.sueno}, la última antes de las ${corteCaf()}.`, 'Un café de 107 mg tomado menos de 8,8 horas antes de acostarse ya recorta el sueño. Si entrenas tarde, prueba con media dosis.', ['caf', 'sue']],
    vb: ['Proteína de calidad', 'Que al menos 60 % venga de carnes, pescado, huevo, lácteos o soya.', 'Es la primera recomendación de tu plan. Las legumbres con cereales también suman, aunque aquí no se cuentan.', ['guia']],
    agua: ['Agua', `${n1(m.agua / 1000)} L de líquido${m.tipo === 'descanso' ? '' : ', con medio litro extra por entrenar'}.`, 'Es una guía: si hace calor o trabajas cargando peso, vas a necesitar más.', ['agua']],
    gasto: ['Gasto real', 'Se calcula con lo que comes y cómo cambia tu peso.', 'Las fórmulas fallan fácil por 300 kcal. Con pesajes casi diarios por 4 semanas el error baja, y la app va creyendo más en tus datos que en la fórmula.', ['hall']],
    cint: ['Cintura', `Menos de la mitad de tu estatura: ${n1(P.pf.talla / 2)} cm.`, 'Es una señal más directa de la grasa de la guata que el peso.', ['nice']],
    piso: ['Piso de calorías', `No bajes de unas ${n0(P.piso)} kcal en promedio.`, 'Bajo unas 30 kcal por kilo sin grasa, descontando el ejercicio, sube el riesgo de que falte energía para recuperarte. En hombres el límite exacto se sigue discutiendo.', ['reds']],
    sellos: ['Sellos «ALTO EN»', 'Por 100 g: sobre 275 kcal, 10 g de azúcares, 4 g de grasas saturadas o 400 mg de sodio.', 'En líquidos: 70 kcal, 5 g, 3 g y 100 mg por 100 ml. Si ingresas una etiqueta, la app los marca sola.', ['ley']]
  };
  return C[k];
}
const htmlCrit = k => { const c = criterio(k); return `<p><b>${nb(c[1])}</b></p><p>${nb(c[2])}</p>${c[3].length ? `<p class="nota">Fuente: ${c[3].map(x => enc(...FT[x])).join(' y ')}</p>` : ''}`; };
function abrirDet(k) {
  const f = UI.dia, its = itemsDe(f), t = totalDia(f), m = metas(f), c = criterio(k), u = {na: 'mg', caf: 'mg', kcal: 'kcal'}[k] || 'g';
  const val = i => k === 'fv' ? ((i.t || '').includes('F') ? i.gr || 0 : 0) : k === 'vb' ? ((i.t || '').includes('V') ? i.v.p : 0) : i.v[k] || 0;
  let h = '';
  if (k === 'agua') h = `<p style="font-size:34px;font-weight:800;line-height:1">${n2((diaM(f, 'agua') || 0) / 1000)} L</p><div class="fila"><button class="b1" type="button" data-ac="agua" data-v="250">+ 1 vaso</button><button class="b1" type="button" data-ac="agua" data-v="500">+ 500 ml</button><button class="b2" type="button" data-ac="agua" data-v="-250">− 1 vaso</button></div>`;
  else {
    const l = its.map(i => ({n: i.n, v: val(i)})).filter(x => x.v > (u === 'mg' ? 3 : .05)).sort((a, b) => b.v - a.v), s = l.reduce((a, x) => a + x.v, 0);
    h = l.length ? `<ol class="fte">${l.slice(0, 7).map(x => `<li><span>${esc(x.n)}</span><b>${u === 'g' ? n1(x.v) : n0(x.v)} ${u}</b><span class="mb"><i style="width:${pct(x.v, l[0].v)}%"></i></span></li>`).join('')}</ol>${l.length > 7 ? `<p class="nota">Y ${n0(s - l.slice(0, 7).reduce((a, x) => a + x.v, 0))} ${u} más entre otros ${l.length - 7} alimentos.</p>` : ''}` : `<p>${t.solo ? 'De este día solo quedó el total.' : 'Nada de lo registrado aporta todavía.'}</p>`;
    if (k === 'caf') { const E = estados(t, m, its, f).caf; if (E.tarde.length) h += `<p class="aviso">Tomaste cafeína a las ${E.tarde[0].h}, tarde para dormir a las ${P.sueno}.</p>`; if (E.dosis > m.cafD) h += `<p class="aviso">Una sola toma tuvo ${n0(E.dosis)} mg, más de los 200 recomendados por vez.</p>`; }
  }
  $('#deT').textContent = c[0]; $('#deB').innerHTML = h + htmlCrit(k); $('#dDet').dataset.k = k; abrir($('#dDet'));
}

/* ---------- gráficos ---------- */
function barras(el, L, o) {
  const W = Math.max(280, el.clientWidth || 340), H = 236, T = 26, B = 46, an = (W - 4) / L.length, bw = Math.min(24, an * .5), mx = Math.max(1, ...L.map(d => Math.max(d.v, d.g))) * 1.06, y = v => T + (H - T - B) * (1 - v / mx), x = i => 2 + an * i;
  let g = `<line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="var(--ink)" stroke-width="1.5"/>`, li = '';
  L.forEach((d, i) => {
    const cx = x(i) + an / 2, y0 = y(0), h = y0 - y(d.v), s = d.f === UI.sel;
    li += `${i ? 'V' : 'M' + x(i).toFixed(1) + ' '}${y(d.g).toFixed(1)}H${(x(i) + an).toFixed(1)}`;
    if (h > .5) { const r = Math.min(4, h); g += `<path d="M${cx - bw / 2} ${y0}V${y0 - h + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${y0}Z" fill="var(--piel)" opacity="${d.ok ? 1 : .42}"/>`; }
    g += `${s ? `<rect x="${cx - 21}" y="${H - 42}" width="42" height="21" rx="10.5" fill="var(--ink)"/>` : ''}<text x="${cx}" y="${H - 27}" text-anchor="middle" style="font-weight:${s ? 700 : 500}${s ? ';fill:var(--campo)' : ''}">${DIAS[dsem(d.f)][0].toUpperCase()} ${+d.f.slice(8)}</text>${d.nota ? `<text x="${cx}" y="${H - 9}" text-anchor="middle" style="font-weight:800;font-size:15px">${d.nota.toFixed(1).replace('.', ',')}</text>` : ''}`;
  });
  g += `<path d="${li}" fill="none" stroke="var(--cuesco)" stroke-width="2" stroke-dasharray="6 4"/><text x="4" y="${y(L[0].g) - 7}" style="paint-order:stroke;stroke:var(--campo);stroke-width:5px;font-weight:700">${o.et} ${o.fx(L[0].g)}</text>`;
  L.forEach((d, i) => { g += `<rect x="${x(i)}" y="0" width="${an}" height="${H}" fill="transparent" tabindex="0" role="button" data-ac="sel-dia" data-f="${d.f}" aria-label="${fLarga(d.f)}: ${o.fx(d.v)} ${o.u}, ${o.et} ${o.fx(d.g)}" style="cursor:pointer"/>`; });
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}">${g}</svg>`;
}
function lineas(el, ps, o) {
  const W = Math.max(280, el.clientWidth || 340), H = o.h || 236, L = 40, Rr = 12, T = 14, B = 26, N1 = Math.max(1, entre(o.de, o.a)), x = f => L + (W - L - Rr) * entre(o.de, f) / N1;
  const vs = ps.flatMap(p => [p.y, p.t ?? p.y]); if (o.zona) vs.push(...o.zona.flatMap(z => [z.a, z.b])); if (o.meta) vs.push(o.meta.v);
  let lo = Math.min(...vs), hi = Math.max(...vs); if (hi - lo < 1.6) { const c = (hi + lo) / 2; lo = c - .8; hi = c + .8; }
  const st = [.5, 1, 2, 5, 10, 20].find(s => (hi - lo) / s <= 4.2) || 50; lo = Math.floor(lo / st) * st; hi = Math.ceil(hi / st) * st;
  const y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  let g = '';
  for (let v = lo; v <= hi + 1e-6; v += st) g += `<line x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--ink)" stroke-opacity=".16"/><text x="${L - 7}" y="${y(v) + 4.5}" text-anchor="end" class="suave">${n1(v)}</text>`;
  const nt = Math.max(1, Math.min(4, Math.floor((W - 60) / 88))); for (let i = 0; i <= nt; i++) { const f = mas(o.de, Math.round(N1 * i / nt)); g += `<text x="${x(f)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === nt ? 'end' : 'middle'}" class="suave">${fEje(f)}</text>`; }
  if (o.zona) { const [a, b] = o.zona; g += `<path d="M${x(a.f)} ${y(a.a)}L${x(b.f)} ${y(b.a)}V${y(b.b)}L${x(a.f)} ${y(a.b)}Z" fill="var(--piel)" fill-opacity=".13"/>`; }
  if (o.meta) g += `<line x1="${L}" x2="${W - Rr}" y1="${y(o.meta.v)}" y2="${y(o.meta.v)}" stroke="var(--cuesco)" stroke-width="2" stroke-dasharray="6 4"/><text x="${W - Rr}" y="${y(o.meta.v) - 6}" text-anchor="end" style="font-weight:700">${o.meta.n}</text>`;
  if (ps.length > 1) g += `<path d="${ps.map((p, i) => (i ? 'L' : 'M') + x(p.f).toFixed(1) + ' ' + y(p.t ?? p.y).toFixed(1)).join('')}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  for (const p of ps) g += `<circle cx="${x(p.f)}" cy="${y(p.y)}" r="4.5" fill="var(--cuesco)" stroke="var(${o.fondo || '--campo'})" stroke-width="2"/>`;
  const u = ps[ps.length - 1]; if (u) { const dr = x(u.f) > W - 90, ce = ps.filter(p => Math.abs(x(p.f) - x(u.f)) < 82).flatMap(p => [y(p.y), y(p.t ?? p.y)]); let ly = (dr ? Math.min(...ce) : y(u.y) + 4) - (dr ? 12 : 9); if (dr && ly < T + 8) ly = Math.max(...ce) + 24; g += `<text x="${dr ? W - Rr : x(u.f) + 9}" y="${ly}" text-anchor="${dr ? 'end' : 'start'}" style="font-weight:800;font-size:16px;paint-order:stroke;stroke:var(${o.fondo || '--campo'});stroke-width:5px">${n1(u.t ?? u.y)} ${o.u}</text>`; }
  g += '<line class="cr" y1="8" y2="' + (H - B) + '" stroke="var(--ink)" stroke-width="1" visibility="hidden"/>';
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(o.aria)}">${g}</svg><div class="tip" hidden></div>`;
  const s = $('svg', el), tp = $('.tip', el), cr = $('.cr', el);
  const ver = e => { const px = (e.clientX - s.getBoundingClientRect().left) * W / s.getBoundingClientRect().width, p = ps.reduce((a, b) => Math.abs(x(b.f) - px) < Math.abs(x(a.f) - px) ? b : a, ps[0]); if (!p) return; cr.setAttribute('x1', x(p.f)); cr.setAttribute('x2', x(p.f)); cr.setAttribute('visibility', 'visible'); tp.hidden = false; tp.textContent = `${n1(p.y)} ${o.u}, ${fMes(p.f)}${p.t != null && ps.length > 2 ? ` (tendencia ${n1(p.t)})` : ''}`; const k = s.getBoundingClientRect().width / W, an = tp.offsetWidth / 2; tp.style.left = lim(x(p.f) * k, an, W * k - an) + 'px'; tp.style.top = Math.max(34, y(p.y) * k - 12) + 'px'; };
  s.onpointermove = ver; s.onpointerdown = ver; s.onpointerleave = () => { tp.hidden = true; cr.setAttribute('visibility', 'hidden'); };
}

/* ---------- semana ---------- */
const MET = {
  kcal: {n: 'Calorías', u: 'kcal', g: m => m.kcal, et: 'meta', fx: n0}, p: {n: 'Proteínas', u: 'g', g: m => m.pLo, et: 'mínimo', fx: n0}, az: {n: 'Azúcar añadido', u: 'g', g: m => m.azO, et: 'tope', fx: n0},
  sat: {n: 'Grasas saturadas', u: 'g', g: m => m.sat, et: 'máximo', fx: n0}, fib: {n: 'Fibra', u: 'g', g: m => m.fib, et: 'meta', fx: n0}, na: {n: 'Sodio', u: 'mg', g: m => m.na, et: 'máximo', fx: n0}, fv: {n: 'Frutas y verduras', u: 'g', g: m => m.fv, et: 'meta', fx: n0}
};
function resumen(de, a) {
  const D = [];
  for (let f = de; f <= a; f = mas(f, 1)) { if (f > hoy()) break; const its = itemsDe(f), t = totalDia(f), m = metas(f), ok = t.n > 0 && completo(f), n = ok && !t.solo ? notaDia(t, m, protComidas(its)) : null; D.push({f, its, t, m, ok, nota: n && n.nota, com: n && n.comidas, pc: protComidas(its)}); }
  const C = D.filter(d => d.ok), pr = fn => C.length ? C.reduce((s, d) => s + (fn(d) || 0), 0) / C.length : 0, con = C.filter(d => d.nota);
  const fuentes = k => { const o = {}; for (const d of D) for (const i of d.its) { const v = k === 'fv' ? ((i.t || '').includes('F') ? i.gr || 0 : 0) : i.v[k] || 0; if (v > 0) { const q = i.ref || i.n; (o[q] = o[q] || {n: i.n, v: 0, x: 0}).v += v; o[q].x++; } } const l = Object.values(o).sort((x, y) => y.v - x.v), s = l.reduce((x, y) => x + y.v, 0); return {l, s}; };
  return {D, C, pr, fuentes, prom: Object.fromEntries([...NU, 'fv', 'pv', 'ce', 'cr'].map(k => [k, pr(d => d.t[k])])), meta: pr(d => d.m.kcal), nota: con.length ? con.reduce((s, d) => s + d.nota, 0) / con.length : null, com: con.length ? con.reduce((s, d) => s + d.com, 0) / con.length : null, en: D.reduce((s, d) => s + d.t.en, 0), enA: D.reduce((s, d) => s + d.t.enA, 0), sel: D.reduce((s, d) => s + d.t.sel, 0), leg: D.filter(d => d.t.leg >= 100).length, pes: D.filter(d => d.t.pes >= 80).length, alc: D.reduce((s, d) => s + d.t.alc, 0)};
}
const rangoInf = () => { const h = hoy(), c = Object.keys(S.cfg.ctrl).filter(f => !S.cfg.ctrl[f].x && f < h).sort().pop(); return UI.inf === '14' ? [mas(h, -13), h] : UI.inf === 'ctrl' && c ? [c, h] : [UI.sem, mas(UI.sem, 6) > h ? h : mas(UI.sem, 6)]; };
function vSemana() {
  const X = resumen(UI.sem, mas(UI.sem, 6)), M = MET[UI.met], n = X.C.length, d = X.prom.kcal - X.meta;
  const mv = X.prom[UI.met], mg = X.pr(q => M.g(q.m)), base = `${M.fx(mv)} ${M.u} de ${M.n.toLowerCase()} al día`;
  const tit = UI.met === 'p' ? base + (mv < mg ? `, te faltan ${n0(mg - mv)} para el mínimo` : mv <= X.pr(q => q.m.pHi) ? ', en el rango' : ', sobre el rango') : M.et === 'meta' ? base + (mv >= mg ? ', meta lista' : `, te faltan ${n0(mg - mv)}`) : base + (mv <= mg ? `, bajo tu ${M.et}` : `, ${n0(mv - mg)} sobre tu ${M.et}`);
  $('#smHall').textContent = nb(!X.D.some(q => q.t.n) ? 'Esta semana no tiene registros todavía' : !n ? 'Aún no hay un día completo esta semana' : UI.met !== 'kcal' ? tit : Math.abs(d) <= .05 * X.meta ? `En promedio comes ${n0(X.prom.kcal)} kcal: justo en tu meta` : d < 0 ? `En promedio comes ${n0(-d)} kcal menos que tu meta` : `En promedio comes ${n0(d)} kcal más que tu meta`);
  $('#smMet').innerHTML = Object.entries(MET).map(([k, q]) => `<button type="button" data-ac="met" data-k="${k}" aria-pressed="${k === UI.met}">${q.n}</button>`).join('');
  const L = Array.from({length: 7}, (_, i) => { const f = mas(UI.sem, i), q = X.D.find(z => z.f === f); return {f, v: q ? q.t[UI.met] || 0 : 0, g: M.g(metas(f)), ok: q && q.ok, nota: q && q.nota}; });
  if (!UI.sel || UI.sel < UI.sem || UI.sel > mas(UI.sem, 6)) UI.sel = X.D.length ? X.D[X.D.length - 1].f : UI.sem;
  barras($('#smGraf'), L, M);
  const hayN = L.some(q => q.nota), hayI = L.some(q => q.v && !q.ok);
  if (hayN || hayI) $('#smGraf').insertAdjacentHTML('beforeend', `<p class="nota" style="color:var(--ink);margin-top:4px">${[hayN && 'Bajo cada día va su nota.', hayI && 'Las barras claras son días incompletos.'].filter(Boolean).join(' ')}</p>`);
  const s = X.D.find(q => q.f === UI.sel);
  $('#smSel').innerHTML = s && s.t.n ? `<span><b>${cap(fLarga(s.f))}:</b> ${UI.met === 'kcal' || UI.met === 'p' ? `${n0(s.t.kcal)} de ${n0(s.m.kcal)} kcal y ${n0(s.t.p)} g de proteína` : `${M.fx(s.t[UI.met] || 0)} ${M.u} de ${M.n.toLowerCase()} (${M.et} ${M.fx(M.g(s.m))})`}${s.ok ? '' : ', día incompleto'}.</span><button class="b3" type="button" data-ac="ir-dia" data-f="${s.f}">Ver ese día</button>` : `<span><b>${cap(fLarga(UI.sel))}:</b> sin registros.</span>${UI.sel <= hoy() ? `<button class="b3" type="button" data-ac="ir-dia" data-f="${UI.sel}">Agregar comidas</button>` : ''}`;
  const k = (t, v, p) => `<div><dt>${t}</dt><dd>${v}</dd><p>${p}</p></div>`;
  $('#smKpi').innerHTML = n ? k('Calorías', n0(X.prom.kcal), `meta ${n0(X.meta)}`) + k('Proteína', n0(X.prom.p) + ' <small>g</small>', `rango ${P.b.pLo} a ${P.b.pHi}`) + k('Nota', X.nota ? X.nota.toFixed(1).replace('.', ',') : '–', 'del 1 al 7') + k('Días completos', `${n} <small>de ${X.D.length}</small>`, 'los que cuentan aquí') + k('Azúcar añadido', n0(X.prom.az) + ' <small>g</small>', `tope ${n0(P.b.azO)}`) + k('Grasas saturadas', n0(X.prom.sat) + ' <small>g</small>', `máximo ${n0(P.b.sat)}`) + k('Fibra', n0(X.prom.fib) + ' <small>g</small>', `meta ${n0(P.b.fib)}`) + k('Comidas con proteína', n1(X.com || 0), `al día, de ${P.ncom}`) + k('Legumbres y pescado', `${X.leg} y ${X.pes}`, 'días esta semana') + k('Energéticas', X.en, X.enA ? `${X.enA} con azúcar` : 'con azúcar: 0') + k('Con sello «ALTO EN»', X.sel, 'alimentos esta semana') + k('Alcohol', X.alc, X.alc === 1 ? 'vez esta semana' : 'veces esta semana') : '<p style="grid-column:1/-1;font-size:15px">Un día cuenta como completo cuando registras al menos 60\u00a0% de tu meta. También lo puedes marcar tú, al final de cada día.</p>';
  const F = X.fuentes(UI.met);
  $('#hFte').textContent = `De dónde vienen ${{kcal: 'tus calorías', p: 'tus proteínas', az: 'tus azúcares', sat: 'tus grasas saturadas', fib: 'tu fibra', na: 'tu sodio', fv: 'tus frutas y verduras'}[UI.met]}`.replace('vienen tu ', 'viene tu ');
  $('#smFte').innerHTML = F.l.length ? F.l.slice(0, 7).map(x => `<li><span>${esc(x.n)}</span><b>${n0(x.v / F.s * 100)} %</b><span class="mb"><i style="width:${pct(x.v, F.l[0].v)}%"></i></span></li>`).join('') : '<li>Aparecerá cuando registres comidas esta semana.</li>';
  const [a, b] = rangoInf(), I = resumen(a, b);
  $('#infSeg').innerHTML = [['sem', 'La semana'], ['14', '14 días'], ['ctrl', 'Desde el control']].map(([q, t]) => `<button type="button" data-ac="inf" data-k="${q}" aria-pressed="${UI.inf === q}">${t}</button>`).join('');
  $('#infTx').textContent = `Trae promedios, peso, cintura, de dónde vienen el azúcar, el sodio y las grasas, y qué preguntar en el control. ${txRango(a, b)}: ${I.C.length} ${I.C.length === 1 ? 'día completo' : 'días completos'}.`;
  $('#smTabla').innerHTML = `<table id="tSem"><thead><tr><th>Día</th><th>kcal</th><th>Prot.</th><th>Carb.</th><th>Grasas</th><th>G. sat.</th><th>Azúcar</th><th>Fibra</th><th>Sodio</th><th>Nota</th></tr></thead><tbody>${X.D.map(q => `<tr><td>${cap(DIAS[dsem(q.f)].slice(0, 3))} ${+q.f.slice(8)}</td><td>${n0(q.t.kcal)}</td><td>${n0(q.t.p)}</td><td>${n0(q.t.c)}</td><td>${n0(q.t.f)}</td><td>${n1(q.t.sat)}</td><td>${n1(q.t.az)}</td><td>${n0(q.t.fib)}</td><td>${n0(q.t.na)}</td><td>${q.nota ? q.nota.toFixed(1).replace('.', ',') : '–'}</td></tr>`).join('')}</tbody></table>`;
}

/* ---------- cuerpo ---------- */
const EVA = {
  peso: {n: 'Peso', u: 'kg', d: 1, min: 45, max: 110}, cintura: {n: 'Cintura', u: 'cm', d: 1, min: 60, max: 115}, grasa: {n: 'Grasa corporal', u: '%', d: 1, min: 5, max: 38}, pliegues: {n: 'Grasa por pliegues', u: '%', d: 1, min: 5, max: 38}, musculo: {n: 'Masa muscular', u: '%', d: 1, min: 25, max: 48}, visceral: {n: 'Grasa visceral', u: 'nivel', d: 0, min: 1, max: 20}
};
function rangoEva(k) {
  const h = P.pf.sexo !== 'f', t = P.pf.talla / 100, e = P.pf.edad;
  return {peso: [18.5 * t * t, 24.9 * t * t], cintura: [EVA.cintura.min, h ? 93.9 : 79.9], grasa: h ? [8, e < 40 ? 19.9 : 21.9] : [21, 32.9], pliegues: h ? [8, e < 40 ? 19.9 : 21.9] : [21, 32.9], musculo: h ? [33.3, 39.3] : [24.3, 30.3], visceral: [1, 9]}[k];
}
function vCuerpo() {
  const L = lectura(), {ps, cs, r, g, rev} = L, h = hoy(), T = tendencia(ps), u = T[T.length - 1];
  $('#cuHall').textContent = nb(r ? rev.t : u ? `Tu último peso: ${n1(u.y)} kg, el ${fMes(u.f)}` : 'Anota tu primer peso para partir');
  const n = {4: 28, 12: 84}[UI.rango], de0 = n ? mas(h, -n) : null, V = T.filter(p => !de0 || p.f >= de0), de = V.length ? (de0 && V[0].f < de0 ? de0 : V[0].f) : mas(h, -28), a = entre(de, h) < 14 ? mas(de, 14) : h;
  if (V.length) { const z = V[0], w = entre(z.f, a) / 7; lineas($('#cuGraf'), V, {de, a, u: 'kg', zona: [{f: z.f, a: z.t, b: z.t}, {f: a, a: z.t * (1 - .002 * w), b: z.t * (1 - .007 * w)}], aria: `Peso: ${V.length} mediciones, la última de ${n1(u.y)} kg.`}); $('#cuGraf').insertAdjacentHTML('beforeend', '<p class="nota" style="color:var(--ink)">Puntos: tus pesajes. Línea: la tendencia. Franja: el ritmo que cuida el músculo.</p>'); }
  else $('#cuGraf').innerHTML = '';
  $('#cuSeg').innerHTML = [['4', '4 semanas'], ['12', '12 semanas'], ['0', 'Todo']].map(([k, t]) => `<button type="button" data-ac="rango" data-k="${k}" aria-pressed="${UI.rango === k}">${t}</button>`).join('');
  $('#mFza').innerHTML = [['sube', 'Subió'], ['igual', 'Igual'], ['baja', 'Bajó']].map(([k, t]) => `<button type="button" data-ac="fza" data-k="${k}" aria-pressed="${L.fza === k}">${t}</button>`).join('');
  $('#mPeso').placeholder = u ? 'Último: ' + n1(u.y) : ''; $('#mCint').placeholder = cs.length ? 'Última: ' + n1(cs[cs.length - 1].y) : '';
  if (!$('#mFecha').value) $('#mFecha').value = h; $('#mFecha').max = h;
  const dp = u ? u.t - P.pf.peso : 0;
  $('#cuRev').innerHTML = `<p style="display:flex;gap:12px;align-items:center;font-size:19px"><span class="mk ${rev.n === 'info' ? 'nada' : rev.n}">${ic(rev.n === 'ok' ? 'ok' : rev.n === 'info' ? 'nada' : 'ojo')}</span><b>${rev.t}</b></p><p>${nb(rev.x)}</p>${rev.sug ? `<div class="aviso ok"><p>Con tus datos, una meta de <b>${n0(rev.sug.kcal)} kcal</b> (${sig(rev.sug.d, 0)}) te deja en el ritmo que buscas.</p><p style="margin-top:8px"><button class="b1" type="button" data-ac="usar-meta" data-v="${rev.sug.mant}">Usar esta meta</button></p></div>` : ''}${Math.abs(dp) >= 1 && ps.length > 2 ? `<div class="aviso"><p>Tu tendencia va en ${n1(u.t)} kg y tus metas se calculan con ${n1(P.pf.peso)} kg.</p><p style="margin-top:8px"><button class="b2" type="button" data-ac="usar-peso" data-v="${r1(u.t)}">Calcular con ${n1(u.t)} kg</button></p></div>` : ''}<p class="nota">Miro tres cosas juntas: peso, cintura y fuerza. En una recomposición el peso puede quedarse quieto y aun así ir bien.</p>`;
  const fv = P.formulas.map(x => x.v), lo = Math.min(...fv), hi = Math.max(...fv), gm = g && g.ok ? [g.mant - g.se, g.mant + g.se] : [lo, hi], A = Math.floor((Math.min(lo, gm[0]) - 150) / 100) * 100, Z = Math.ceil((Math.max(hi, gm[1]) + 150) / 100) * 100, px = v => pct(v - A, Z - A);
  $('#cuGasto').innerHTML = `<div class="rb" style="height:14px;margin:6px 0" role="img" aria-label="Fórmulas entre ${n0(lo)} y ${n0(hi)} kcal"><i class="nb" style="left:${px(lo)}%;width:${Math.max(1, px(hi) - px(lo))}%"></i>${g && g.ok ? `<i style="left:${px(g.mant - g.se)}%;width:${px(g.mant + g.se) - px(g.mant - g.se)}%;background:var(--cuesco);opacity:.35"></i>` : ''}<i class="mv" style="left:${px(g && g.ok ? g.mant : P.mant)}%"></i></div><p class="nota" style="display:flex;justify-content:space-between;gap:10px"><span style="flex:none">${n0(A)}</span><span style="text-align:center">${g && g.ok ? 'Verde: fórmulas. Marca: lo más probable con tus datos' : 'Verde: lo que dicen las fórmulas. Marca: lo que usa tu meta'}</span><span style="flex:none">${n0(Z)}</span></p><p>${P.formulas.length > 1 ? `Según la fórmula y el % de grasa que se use, gastas entre <b>${n0(lo)}</b> y <b>${n0(hi)} kcal</b> al día.` : `La fórmula dice que gastas <b>${n0(lo)} kcal</b> al día.`} ${P.real ? `Tus metas usan <b>${n0(P.mant)}</b>, calculado con tus datos el ${fMes(P.real.f)}.` : `Tus metas usan <b>${n0(P.mant)}</b>.`}</p>${g && g.ok ? `<p>Con ${g.nPesos} pesajes y ${g.nDias} días de comida, tus datos dicen <b>${n0(g.obs)}</b>. Mezclando ambos, lo más probable es <b>${n0(g.mant)} ± ${n0(g.se)} kcal</b> (tus datos ya pesan ${n0(g.pesoDatos * 100)} %).</p>` : `<p>${(() => { const q = g ? g.falta : {pesos: 6, dias: 8, tramo: 12}, l = []; if (q.pesos) l.push(`${q.pesos} ${q.pesos === 1 ? 'pesaje' : 'pesajes'}`); if (q.dias) l.push(`${q.dias} ${q.dias === 1 ? 'día completo' : 'días completos'} de comida`); return l.length ? `Para calcular el tuyo me faltan ${lista(l)}.` : `Para calcular el tuyo faltan ${q.tramo} días entre el primer y el último pesaje.`; })()}</p>`}${P.real ? '<p><button class="b3" type="button" data-ac="gasto-formula">Volver a la fórmula</button></p>' : ''}<details class="det"><summary>Por qué importa</summary><div class="in">${htmlCrit('gasto')}</div></details>`;
  const c = cs[cs.length - 1], mt = P.pf.talla / 2;
  if (c) {
    const ice = c.y / P.pf.talla;
    $('#cuCint').innerHTML = `<p style="font-size:34px;font-weight:800;line-height:1">${n1(c.y)} cm</p><p>Es <b>${ice.toFixed(Math.abs(ice - .5) < .01 ? 3 : 2).replace('.', ',')}</b> veces tu estatura, ${ice >= .5 ? `apenas sobre el límite de 0,5. Bajando <b>${n1(c.y - mt + .05)} cm</b> quedas bajo ${n1(mt)} cm.`.replace('apenas ', ice < .53 ? 'apenas ' : '') : 'bajo el límite de 0,5: bien.'}</p>${cs.length > 1 ? '<div class="graf" id="ciGraf"></div>' : '<p class="sub">Mídela una vez por semana y aquí verás cómo cambia.</p>'}<details class="det"><summary>Por qué la mitad de tu estatura</summary><div class="in">${htmlCrit('cint')}${R('informe') && P.pf.sexo !== 'f' && c.y < 94 && ice >= .5 ? '<p>Tu informe la marca como normal porque está bajo 94\u00a0cm. Las dos cosas son ciertas: esta medida es más exigente y mira tu estatura.</p>' : ''}</div></details>`;
    if (cs.length > 1) lineas($('#ciGraf'), cs, {de: cs[0].f, a: entre(cs[0].f, h) < 14 ? mas(cs[0].f, 14) : h, u: 'cm', h: 180, fondo: '--bg', meta: {v: mt, n: `límite ${n1(mt)}`}, aria: `Cintura: ${cs.length} mediciones, la última de ${n1(c.y)} cm.`});
  } else $('#cuCint').innerHTML = '<p class="sub">Aún no anotas tu cintura.</p>';
  pintarControles(L);
}
function pintarControles(L) {
  const F = Object.keys(S.cfg.ctrl).filter(f => !S.cfg.ctrl[f].x).sort().reverse(), c = F[0] && S.cfg.ctrl[F[0]], ant = F[1] && S.cfg.ctrl[F[1]];
  let h = `<div class="fila"><button class="b1" type="button" data-ac="control">Anotar un control</button><label class="fl" for="cuProx" style="font-size:15px">Próximo control<input id="cuProx" type="date" value="${esFecha(R('control')) ? R('control') : ''}"></label></div>`;
  if (c) {
    h += `<p class="sub">Último: ${fLarga(F[0])} de ${F[0].slice(0, 4)}${ant ? `, comparado con el ${fMes(F[1])}` : ''}. <button class="b3" type="button" data-ac="control" data-f="${F[0]}">Corregir</button></p><div class="cols" style="padding:0;gap:0 56px">`;
    for (const k in EVA) {
      if (!(c[k] > 0)) continue;
      const e = EVA[k], [a, b] = rangoEva(k), v = c[k], bien = v >= a && v <= b, L2 = e.max - e.min, p = x => pct(x - e.min, L2), d = ant && ant[k] > 0 ? v - ant[k] : null;
      h += `<div class="ev"><div class="evh"><span><b style="font-size:17px">${e.n}</b> <span class="eti ${bien ? 'ok' : 'av'}">${bien ? 'en rango' : v > b ? 'sobre el rango' : 'bajo el rango'}</span></span><span><b>${nd(v, e.d)}</b>${k === 'visceral' ? '' : ' ' + e.u}${d != null ? ` <span class="sub">(${sig(d, e.d)})</span>` : ''}</span></div><div class="rb"><i class="nb" style="left:${p(a)}%;width:${p(b) - p(a)}%"></i><i class="mv" style="left:${p(v)}%"></i></div><p class="nota">Rango: ${k === 'cintura' ? `menos de ${n0(b + .1)} cm` : `${nd(a, e.d)} a ${nd(b, e.d)}${k === 'visceral' ? '' : ' ' + e.u}`}</p></div>`;
    }
    h += '</div>';
    if (P.ffm) {
      const cg = P.cg, tope = rangoEva('grasa')[1], obj = P.ffm / (1 - tope / 100), imc = rangoEva('peso')[1], sem = P.defK > 80 ? (cg.peso - obj) / (P.defK * 7 / 7700) : 0;
      h += `<div class="aviso ok" style="display:grid;gap:8px"><p><b>Qué significa para ti.</b> Con ${n1(cg.grasa)} % de grasa tienes unos <b>${n1(P.ffm)} kg sin grasa</b> y ${n1(cg.peso - P.ffm)} kg de grasa. ${cg.grasa > tope ? `Si bajas solo grasa, llegas al rango normal (${n1(tope)} %) pesando cerca de <b>${n1(obj)} kg</b>.${obj > imc ? ` No necesitas llegar a los ${n1(imc)} kg que pide el IMC, porque el IMC no distingue el músculo de la grasa.` : ''}${sem ? ` Con tu déficit serían unas ${n0(sem)} semanas.` : ''}` : 'Ya estás en el rango normal: puedes subir el déficit a cero y enfocarte en ganar músculo.'}</p>${P.cp && Math.abs(P.cp.pliegues - cg.grasa) > 4 ? `<p>Tienes dos medidas de grasa que no coinciden: ${n1(cg.grasa)} % y ${n1(P.cp.pliegues)} % por pliegues. Son métodos distintos: compara siempre cada una con la misma de antes.</p>` : ''}</div>`;
    }
  }
  const M = medidas(), l = Object.keys(M).sort().reverse();
  if (l.length) h += `<details class="det"><summary>Ver y borrar mis medidas <span>(${l.length})</span></summary><div class="in"><table><thead><tr><th>Fecha</th><th>Peso</th><th>Cintura</th><th></th></tr></thead><tbody>${l.slice(0, 60).map(f => `<tr><td>${cap(fMes(f))}</td><td>${M[f].peso ? n1(M[f].peso) + ' kg' : '–'}</td><td>${M[f].cintura ? n1(M[f].cintura) + ' cm' : '–'}</td><td><button class="b3" type="button" data-ac="med-borrar" data-f="${f}">Borrar</button></td></tr>`).join('')}</tbody></table></div></details>`;
  $('#cuCtrl').innerHTML = nb(h);
}

/* ---------- plan ---------- */
const CORTO = {pierna: 'Pierna', pecho: 'Pecho', espalda: 'Espalda', brazos: 'Brazos', completo: 'Full', cardio: 'Cardio', descanso: 'Libre'};
function vPlan() {
  const b = P.b, l = lunes(hoy()), M = Array.from({length: 7}, (_, i) => metasDia(P, mas(l, i))), mx = Math.max(...M.map(m => m.kcal)), act = RAIZ.activeElement;
  $('#plHall').textContent = P.sem.on && M.some(m => m.d) ? nb(`${n0(b.kcal)} kcal al día en promedio, más en los días de ${P.sem.d.includes('pierna') ? 'pierna' : 'entreno'}`) : nb(`${n0(b.kcal)} kcal al día`);
  $('#plSem').innerHTML = M.map((m, i) => `<button type="button" data-ac="tipo-sem" data-i="${i}" aria-label="${cap(DIAS[i])}: ${TIPOS[m.tipo].n}, ${n0(m.kcal)} kcal${P.semF ? '' : '. Cambiar'}"><b>${n0(m.kcal)}</b><span class="col"><i class="d${TIPOS[m.tipo].c}" style="height:${m.kcal / mx * 92}px"></i></span><b>${cap(DIAS[i].slice(0, 2))}</b><span>${CORTO[m.tipo]}</span></button>`).join('');
  $('#plMac').innerHTML = `Proteínas <b>${b.p} g</b> (${b.pLo} a ${b.pHi}), carbohidratos <b>${n0(b.c)} g</b>${P.sem.on ? ' en promedio' : ''} y grasas <b>${b.f} g</b>.${P.semF ? ' Los días de entreno vienen de tus rutinas.' : ''}`; $('#plMac').innerHTML = nb($('#plMac').innerHTML);
  const pon = (s, v) => { const e = $(s); if (e !== act) { e.value = v; e.removeAttribute('aria-invalid'); } };
  pon('#pNom', P.pf.nombre); pon('#pSexo', P.pf.sexo); pon('#pEdad', P.pf.edad); pon('#pTalla', campo(P.pf.talla)); pon('#pPeso', campo(P.pf.peso)); pon('#pDef', P.pf.def); pon('#pSueno', P.sueno); pon('#pNcom', P.ncom); pon('#pAmp', P.sem.amp);
  $('#pAct').innerHTML = Object.entries(ACT).map(([k, x]) => `<button type="button" data-ac="act" data-k="${k}" aria-pressed="${k === P.pf.act}">${x.n}</button>`).join('');
  $('#pActD').textContent = ACT[P.pf.act].d; $('#pDefV').textContent = P.pf.def + ' %';
  $('#pDefD').textContent = P.pf.def === 0 ? 'Sin déficit: comes lo mismo que gastas.' : P.pf.def < 10 ? 'Suave: bajas grasa lento y cuidas muy bien el músculo.' : P.pf.def <= 15 ? 'Moderado: el más usado para recomposición.' : 'Fuerte: bajas más rápido, pero cuesta más cuidar el músculo y rendir en el gimnasio.';
  $('#pOn').checked = !!P.sem.on; $('#pAmpV').textContent = `±${P.sem.amp} g (${P.sem.amp * 4} kcal)`; $('#pAmp').disabled = !P.sem.on;
  const av = [];
  if (b.kcal < P.piso) av.push(`Tu meta queda bajo el piso de ${n0(P.piso)} kcal. Usa menos déficit.`);
  if (P.defK >= 500) av.push(`Tu déficit es de ${n0(P.defK)} kcal al día. Desde unas 500 ya cuesta mantener el músculo.`);
  const li = (a, x) => `<li class="idea" style="grid-template-columns:minmax(0,1fr) auto"><span>${a}</span><b style="font-size:18px">${x}</b></li>`;
  $('#plCalc').innerHTML = nb(`${P.man ? '<p class="aviso">Ahora usas metas puestas a mano. Esto es lo que daría el cálculo.</p>' : ''}<ol>${P.real ? li(`Tu gasto, calculado con tus datos el ${fMes(P.real.f)}`, n0(P.mant) + ' kcal') : li('Gasto en reposo, fórmula Mifflin-St Jeor', n0(P.tmb) + ' kcal') + li(`Por tu actividad (× ${nd(P.fac, 3)})`, n0(P.mantF) + ' kcal')}${li(`Menos ${P.pf.def} % de déficit`, n0(P.mant * (1 - P.pf.def / 100)) + ' kcal')}${li(P.ffm ? `Proteína: 2,65 g por cada kilo sin grasa (${n1(P.ffm)} kg)` : 'Proteína: 2 g por kilo de peso', b.p + ' g')}${li('Grasas: 25 % de las calorías', b.f + ' g')}${li('Carbohidratos: lo que queda', n0(b.c) + ' g')}</ol>${av.map(x => `<p class="aviso mal">${x}</p>`).join('')}<p class="nota">${R('informe') ? 'Tu informe no trae calorías ni gramos, así que estos números son un cálculo: confírmalos con tu nutricionista.' : 'Es un cálculo: si tienes nutricionista, confírmalo.'}</p>`);
  const CM = [['kcal', 'Calorías'], ['p', 'Proteínas (g)'], ['c', 'Carbohidratos (g)'], ['f', 'Grasas (g)'], ['sat', 'G. saturadas máx. (g)'], ['azO', 'Azúcar, tope (g)'], ['azA', 'Azúcar, alerta (g)']];
  if (!$('#fMetas').children.length) $('#fMetas').innerHTML = CM.map(([k, n]) => `<label class="fl" for="k-${k}">${n}<input id="k-${k}" type="text" inputmode="decimal" autocomplete="off"></label>`).join('');
  for (const [k] of CM) pon('#k-' + k, campo(b[k]));
  const sm = b.p * 4 + b.c * 4 + b.f * 9; $('#pmSum').textContent = Math.abs(sm - b.kcal) > 40 ? `Ojo: tus gramos suman ${n0(sm)} kcal y la meta dice ${n0(b.kcal)}.` : `Tus gramos suman ${n0(sm)} kcal.`;
  $('#bAuto').hidden = !P.man;
  const CX = {kcal: n0(b.kcal) + ' kcal', ritmo: '0,2 a 0,7 % por semana', gasto: n0(P.mant) + ' kcal', p: `${b.pLo} a ${b.pHi} g`, com: `${P.pCom} g en ${P.ncom}`, vb: '60 %', c: n0(b.c) + ' g', f: b.f + ' g', sat: 'máximo ' + n0(b.sat) + ' g', az: `${n0(b.azO)} y ${n0(b.azA)} g`, fib: n0(b.fib) + ' g', fv: '400 g', na: 'máximo 2.000 mg', sellos: 'ley chilena', caf: 'máximo 400 mg', agua: '2 a 2,5 L', cint: 'bajo ' + n1(P.pf.talla / 2) + ' cm', piso: n0(P.piso) + ' kcal'};
  const ab = new Set($$('#plCrit details[open]').map(d => d.dataset.k));
  $('#plCrit').innerHTML = ['kcal', 'ritmo', 'gasto', 'p', 'com', 'vb', 'c', 'f', 'sat', 'az', 'fib', 'fv', 'na', 'sellos', 'caf', 'agua', 'cint', 'piso'].map(k => `<details class="det" data-k="${k}"${ab.has(k) ? ' open' : ''}><summary>${criterio(k)[0]}<span>${CX[k]}</span></summary><div class="in">${htmlCrit(k)}</div></details>`).join('');
  pintarNube();
}

function pintar() {
  if (!P || $('#app').hidden) return;
  pintarCab();
  ({hoy: vHoy, semana: vSemana, cuerpo: vCuerpo, plan: vPlan})[UI.tab]();
  if ($('#dAg').open) { agQueda(); agPie(); }
}

/* ---------- resumen en texto ---------- */
const nombreDia = f => `${cap(fLarga(f))} de ${f.slice(0, 4)}`, sieteTx = v => v.toFixed(1).replace('.', ',');
function textoDia(f) {
  const its = itemsDe(f), t = totalDia(f), m = metas(f), x = notaDia(t, m, protComidas(its)), q = m.kcal - Math.round(t.kcal), ag = diaM(f, 'agua');
  const L = [`Registro de ingesta, ${P.pf.nombre}`, `${nombreDia(f)} (${TIPOS[m.tipo].n.toLowerCase()})`, '', `Calorías: ${n0(t.kcal)} de ${n0(m.kcal)} (${q >= 0 ? 'faltan' : 'me pasé'} ${n0(Math.abs(q))})`, `Proteínas: ${n0(t.p)} g, rango ${m.pLo} a ${m.pHi}; ${x.comidas} de ${m.ncom} comidas con ${m.pCom} g`, `Carbohidratos: ${n0(t.c)} de ${n0(m.c)} g`, `Grasas: ${n0(t.f)} de ${n0(m.f)} g; saturadas ${n1(t.sat)}, máximo ${n0(m.sat)}`, `Azúcar añadido: ${n1(t.az)} g, ${t.az <= m.azO ? '🟢 verde' : t.az <= m.azA ? '🟡 amarillo' : '🔴 rojo'} (tope ${n0(m.azO)}, alerta ${n0(m.azA)})`, `Fibra: ${n0(t.fib)} de ${n0(m.fib)} g; frutas y verduras: ${n0(t.fv)} de 400 g`, `Sodio: ${n0(t.na)} mg; cafeína: ${n0(t.caf)} mg${ag ? `; agua: ${n2(ag / 1000)} L` : ''}`, `Con sello ALTO EN: ${its.filter(i => i.s).map(i => i.n).join(', ') || 'nada'}; energéticas: ${t.en ? `${t.en}${t.enA ? `, ${t.enA} con azúcar` : ' sin azúcar'}` : 'ninguna'}`];
  if (completo(f)) L.push(`Nota del día: ${sieteTx(x.nota)}`);
  for (const c of COMIDAS) {
    const l = its.filter(i => i.m === c.id); if (!l.length) continue;
    const s = sumar(l); L.push('', `${c.n}: ${n0(s.kcal)} kcal, ${n0(s.p)} g de proteína`);
    for (const i of l) L.push(`• ${i.n}, ${txCant(i)}: ${n0(i.v.kcal)} kcal, P ${n1(i.v.p)}, C ${n1(i.v.c)}, G ${n1(i.v.f)}${i.s ? `, ALTO EN ${txSellos(i.s).toUpperCase()}` : ''}`);
  }
  if (!t.n) L.push('', 'Sin alimentos registrados.');
  return L.join('\n');
}
function datosInforme(a, b) {
  const X = resumen(a, b), L = lectura(), en = l => l.filter(p => p.f >= mas(a, -3) && p.f <= b), pe = en(tendencia(L.ps)), ci = en(L.cs), top = k => { const F = X.fuentes(k); return F.s ? F.l.slice(0, 3).map(x => `${corto(x)} (${n0(x.v / F.s * 100)} %)`).join(', ') : 'sin datos'; };
  const pr = X.D.find(d => d.t.n), n = pr ? entre(pr.f, X.D[X.D.length - 1].f) + 1 : 0, cu = L.cs[L.cs.length - 1], Q = [], alt = P.tmb * (1.725 - 1.55) * (1 - P.pf.def / 100), ice = cu ? cu.y / P.pf.talla : 0;
  Q.push(`¿Te parecen bien ${n0(P.b.kcal)} kcal y ${P.b.p} g de proteína? ${P.man ? 'Son metas puestas a mano.' : 'Son un cálculo con fórmula.'}`);
  if (P.pf.act === 'media' && !P.real) Q.push(`¿Mi actividad cuenta como media o alta? Con alta serían unas ${n0(Math.round(alt / 10) * 10)} kcal más al día.`);
  if (P.cp && P.cg && Math.abs(P.cp.pliegues - P.cg.grasa) > 4) Q.push(`¿Con cuál medida de grasa seguimos: ${n1(P.cg.grasa)} % o ${n1(P.cp.pliegues)} % por pliegues?`);
  if (ice >= .5) Q.push(`Mi cintura mide ${n1(cu.y)} cm y la mitad de mi estatura son ${n1(P.pf.talla / 2)}. ¿Buscamos bajar de ahí?`);
  if (X.en >= 3) Q.push(`Tomé ${X.en} bebidas energéticas en ${n} días. ¿Cuántas a la semana están bien?`);
  return {a, b, X, L, pe, ci, n, Q, az: top('az'), sat: top('sat'), na: top('na'), p: top('p'), pc: CID.filter(c => c !== 'snack').map(c => [COM[c].n, X.pr(d => d.pc[c])]), t: X.prom};
}
function textoInforme(a, b) {
  const I = datosInforme(a, b), {X, t} = I, L = [`Informe de ingesta, ${P.pf.nombre}`, `${txRango(a, b)} de ${b.slice(0, 4)}: ${X.C.length} ${X.C.length === 1 ? 'día completo' : 'días completos'} de ${I.n}`, ''];
  if (X.C.length) {
    L.push(`Promedio al día (días completos)`, `• Calorías: ${n0(t.kcal)}, meta ${n0(X.meta)}`, `• Proteínas: ${n0(t.p)} g, rango ${P.b.pLo} a ${P.b.pHi}; ${n1(X.com || 0)} comidas con ${P.pCom} g`, `• Carbohidratos: ${n0(t.c)} g; grasas: ${n0(t.f)} g`, `• Grasas saturadas: ${n1(t.sat)} g, máximo ${P.b.sat}`, `• Azúcar añadido: ${n1(t.az)} g, tope ${P.b.azO}`, `• Fibra: ${n0(t.fib)} g; frutas y verduras: ${n0(t.fv)} g`, `• Sodio: ${n0(t.na)} mg; cafeína: ${n0(t.caf)} mg`);
    if (X.nota) L.push(`• Nota promedio: ${sieteTx(X.nota)}`);
    L.push('', `Proteína por comida: ${I.pc.map(([n, v]) => `${n.toLowerCase()} ${n0(v)} g`).join(', ')}`);
  } else L.push('Todavía no hay días completos en este período.');
  L.push(`De dónde viene el azúcar añadido: ${I.az}`, `Las grasas saturadas: ${I.sat}`, `El sodio: ${I.na}`, `Alimentos con sello: ${X.sel}; energéticas: ${X.en}${X.en ? ` (${X.enA} con azúcar)` : ''}`);
  if (I.pe.length) L.push('', `Peso: ${n1(I.pe[0].y)} kg el ${fMes(I.pe[0].f)}${I.pe.length > 1 ? `, ${n1(I.pe[I.pe.length - 1].y)} kg el ${fMes(I.pe[I.pe.length - 1].f)}` : ''}`);
  if (I.ci.length) L.push(`Cintura: ${n1(I.ci[0].y)} cm el ${fMes(I.ci[0].f)}${I.ci.length > 1 ? `, ${n1(I.ci[I.ci.length - 1].y)} cm el ${fMes(I.ci[I.ci.length - 1].f)}` : ''}`);
  L.push('', 'Para conversar en el control', ...I.Q.map(q => '• ' + q));
  return L.join('\n');
}

/* ---------- PDF: escrito a mano para no depender de nada externo ---------- */
const AH = {r: {}, b: {}};
for (const [k, l] of Object.entries({
  r: [[278, ' \u00a0!,./:;I[]\\ft'], [222, 'ijl'], [191, "'"], [333, '()-r`¡'], [355, '"'], [389, '*'], [556, '#$0123456789?L_abdeghnopqu–«»'], [500, 'Jckvxyzs'], [584, '+<=>~×±'], [611, 'FTZ¿'], [667, '&ABEKPSVXY'], [722, 'CDHNRUw'], [778, 'GOQ'], [833, 'Mm'], [889, '%'], [944, 'W'], [350, '•'], [834, '½¼¾'], [400, '°']],
  b: [[278, ' \u00a0,./I\\ijl'], [333, '!()-:;[]ft`¡'], [389, 'r*{}'], [474, '"'], [500, 'z'], [556, '#$0123456789J_aceksvxy–«»'], [611, '?FLTZbdghnopqu¿'], [584, '+<=>~×±'], [667, 'EPSVXY'], [722, 'ABCDHKNRU&'], [778, 'GOQw'], [833, 'M'], [889, '%m'], [944, 'W'], [350, '•'], [834, '½¼¾'], [400, '°']]
})) for (const [w, cs] of l) for (const c of cs) AH[k][c] = w;
const WIN = {'–': 0x96, '—': 0x97, '’': 0x92, '‘': 0x91, '“': 0x93, '”': 0x94, '•': 0x95, '…': 0x85, '€': 0x80};
function crearPDF() {
  const W = 612, H = 792, pg = [];
  let s = '';
  const limpia = t => String(t).replace(/−/g, '-').replace(/[≥]/g, '>=').replace(/[≤]/g, '<=').replace(/≈/g, 'aprox. ').replace(/[\u{1F000}-\u{1FFFF}]/gu, '');
  const cod = t => { let o = ''; for (const ch of limpia(t)) { const c = WIN[ch] ?? ch.codePointAt(0); o += c > 255 ? '?' : '()\\'.includes(ch) ? '\\' + ch : c < 32 || c > 126 ? '\\' + c.toString(8).padStart(3, '0') : ch; } return o; };
  const an = (t, z, b) => { let w = 0; for (const ch of limpia(t)) { const q = AH[b ? 'b' : 'r'][ch] ?? AH[b ? 'b' : 'r'][ch.normalize('NFD')[0]] ?? 556; w += q; } return w * z / 1000; };
  const f = v => (+v).toFixed(2);
  const D = {
    W, H, an,
    txt(x, y, t, z = 10, {b = false, c = '.106 .157 .063', al = 'l'} = {}) { const w = an(t, z, b), px = al === 'r' ? x - w : al === 'c' ? x - w / 2 : x; s += `BT /${b ? 'F2' : 'F1'} ${z} Tf ${c} rg ${f(px)} ${f(H - y)} Td (${cod(t)}) Tj ET\n`; return px + w; },
    caja(x, y, w, h, c) { s += `${c} rg ${f(x)} ${f(H - y - h)} ${f(w)} ${f(h)} re f\n`; },
    lin(x1, y1, x2, y2, c = '.85 .88 .77', g = .7, d = '') { s += `${c} RG ${g} w [${d}] 0 d ${f(x1)} ${f(H - y1)} m ${f(x2)} ${f(H - y2)} l S\n`; },
    poli(p, c, g) { if (p.length > 1) s += `${c} RG ${g} w [] 0 d 1 j 1 J ${p.map(([x, y], i) => `${f(x)} ${f(H - y)} ${i ? 'l' : 'm'}`).join(' ')} S\n`; },
    pto(x, y, r, c) { const k = r * .5523, a = H - y; s += `${c} rg ${f(x + r)} ${f(a)} m ${f(x + r)} ${f(a + k)} ${f(x + k)} ${f(a + r)} ${f(x)} ${f(a + r)} c ${f(x - k)} ${f(a + r)} ${f(x - r)} ${f(a + k)} ${f(x - r)} ${f(a)} c ${f(x - r)} ${f(a - k)} ${f(x - k)} ${f(a - r)} ${f(x)} ${f(a - r)} c ${f(x + k)} ${f(a - r)} ${f(x + r)} ${f(a - k)} ${f(x + r)} ${f(a)} c f\n`; },
    parr(x, y, t, w, z = 10, o = {}) { const ln = o.ln || z * 1.36; let l = ''; const sale = () => { D.txt(x, y, l, z, o); y += ln; l = ''; }; for (const p of nb(t).split(' ')) { if (l && an(l + ' ' + p, z, o.b) > w) sale(); l += (l ? ' ' : '') + p; } if (l) sale(); return y; },
    filas(t, w, z = 10, b) { let l = '', n = 1; for (const p of nb(t).split(' ')) { if (l && an(l + ' ' + p, z, b) > w) { n++; l = ''; } l += (l ? ' ' : '') + p; } return n; },
    hoja() { pg.push(s); s = ''; },
    fin(tit) {
      pg.push(s);
      const ob = [], n = pg.length;
      ob.push('<</Type/Catalog/Pages 2 0 R/Lang(es-CL)>>', `<</Type/Pages/Kids[${pg.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}]/Count ${n}>>`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>', `<</Title(${cod(tit)})/Producer(Registro de ingesta)>>`);
      pg.forEach((q, i) => ob.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${7 + i * 2} 0 R>>`, `<</Length ${q.length}>>\nstream\n${q}endstream`));
      let o = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'; const xr = [];
      ob.forEach((q, i) => { xr.push(o.length); o += `${i + 1} 0 obj\n${q}\nendobj\n`; });
      const p = o.length;
      o += `xref\n0 ${ob.length + 1}\n0000000000 65535 f \n${xr.map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${ob.length + 1}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${p}\n%%EOF`;
      return Uint8Array.from(o, c => c.charCodeAt(0));
    }
  };
  return D;
}
function pdfInforme(a, b) {
  const I = datosInforme(a, b), {X, t} = I, D = crearPDF(), M = 42, A = D.W - 2 * M, T = '.106 .157 .063', G = '.33 .37 .25', CU = '.478 .255 .141', RA = '.82 .85 .74';
  let y;
  D.caja(0, 0, D.W, 72, '.859 .906 .573');
  D.txt(M, 34, 'Informe de ingesta y progreso', 21, {b: true}); D.txt(M, 55, `${txRango(a, b)} de ${b.slice(0, 4)}. ${I.n ? `${X.C.length} de ${I.n} ${I.n === 1 ? 'día' : 'días'} con registro completo.` : 'Todavía sin comidas registradas.'}`, 10.5);
  D.txt(D.W - M, 34, P.pf.nombre, 12, {b: true, al: 'r'}); D.txt(D.W - M, 55, `${P.pf.edad} años, ${n0(P.pf.talla)} cm`, 10.5, {al: 'r'});
  y = 95;
  const pU = I.pe[I.pe.length - 1], cU = I.L.cs[I.L.cs.length - 1], K = [['Calorías al día', X.C.length ? n0(t.kcal) : '–', `meta ${n0(X.C.length ? X.meta : P.b.kcal)}`], ['Proteína al día', X.C.length ? n0(t.p) + ' g' : '–', `rango ${P.b.pLo} a ${P.b.pHi}`], ['Nota promedio', X.nota ? sieteTx(X.nota) : '–', 'escala de 1 a 7'], ['Peso', pU ? n1(pU.y) + ' kg' : '–', I.pe.length > 2 ? `tendencia ${sig(pU.t - I.pe[0].t, 1)} kg` : pU ? fMes(pU.f) : ''], ['Cintura', cU ? n1(cU.y) + ' cm' : '–', cU ? `${(cU.y / P.pf.talla).toFixed(2).replace('.', ',')} de la estatura` : '']];
  K.forEach(([n, v, d], i) => { const x = M + i * A / 5; D.txt(x, y, n, 9, {c: G}); D.txt(x, y + 21, v, 19, {b: true}); D.txt(x, y + 35, d, 8.5, {c: G}); });
  y += 54;
  const tit = s => { D.txt(M, y, s, 12, {b: true}); D.lin(M, y + 5, D.W - M, y + 5, T, 1.2); y += 18; };
  const DD = X.D.filter(q => q.t.n);
  tit(DD.length > 16 ? 'Los últimos 16 días' : 'Día a día');
  const C = [['Fecha', 0, 'l'], ['kcal', 108], ['Meta', 146], ['Prot.', 184], ['Carb.', 222], ['Grasas', 262], ['G. sat.', 302], ['Azúcar', 344], ['Fibra', 380], ['F. y v.', 418], ['Sodio', 458], ['Cafeína', 500], ['Nota', A]];
  C.forEach(([n, x, al]) => D.txt(M + x, y, n, 8.5, {b: true, c: G, al: al || 'r'})); y += 5; D.lin(M, y, D.W - M, y); y += 11;
  const fila = (v, o) => { C.forEach(([, x, al], i) => D.txt(M + x, y, v[i], 9, {al: al || 'r', ...o})); y += 3.6; D.lin(M, y, D.W - M, y, RA, .4); y += 8.6; };
  for (const d of DD.slice(-16)) fila([`${cap(DIAS[dsem(d.f)].slice(0, 3))} ${fEje(d.f)}${d.ok ? '' : ' *'}`, n0(d.t.kcal), n0(d.m.kcal), n0(d.t.p), n0(d.t.c), n0(d.t.f), n1(d.t.sat), n1(d.t.az), n0(d.t.fib), n0(d.t.fv), n0(d.t.na), n0(d.t.caf), d.nota ? sieteTx(d.nota) : '–']);
  if (X.C.length) fila(['Promedio', n0(t.kcal), n0(X.meta), n0(t.p), n0(t.c), n0(t.f), n1(t.sat), n1(t.az), n0(t.fib), n0(t.fv), n0(t.na), n0(t.caf), X.nota ? sieteTx(X.nota) : '–'], {b: true}); else { D.txt(M, y, 'Sin días completos en este período.', 9.5, {c: G}); y += 14; }
  D.txt(M, y + 1, '* Día incompleto: no entra en los promedios. Proteínas, carbohidratos, grasas, azúcar añadido, fibra, frutas y verduras en g; sodio y cafeína en mg.', 7.8, {c: G}); y += 19;
  if (y > 560) { D.hoja(); y = 54; }
  const y0 = y, cA = A * .54, cB = M + A * .6;
  tit('Lo que explica los números');
  const par = (n, v) => { D.txt(M, y, n, 9.2, {b: true}); y = D.parr(M, y + 11.8, cap(v), cA, 9.2, {c: T}) + 3; };
  par('Proteína por comida, promedio', I.pc.map(([n, v]) => `${n} ${n0(v)} g`).join(', ') + `. Ideal: ${P.pCom} g en ${P.ncom} comidas.`);
  par('De dónde viene la proteína', I.p); par('De dónde viene el azúcar añadido', I.az); par('De dónde vienen las grasas saturadas', I.sat); par('De dónde viene el sodio', I.na);
  par('Sellos y energéticas', `${X.sel} alimentos con sello ALTO EN y ${X.en} bebidas energéticas${X.en ? `, ${X.enA} con azúcar` : ''}. Legumbres en ${X.leg} días y pescado en ${X.pes}.${X.alc ? ` Alcohol: ${X.alc} ${X.alc === 1 ? 'vez' : 'veces'}.` : ''}`);
  const yF = y;
  const ps = tendencia(I.L.ps).filter(p => p.f >= mas(b, -84) && p.f <= b);
  y = y0 + 18;
  D.txt(cB, y, 'Peso', 9.5, {b: true}); y += 8;
  if (ps.length > 1) {
    const x0 = cB + 24, x1 = D.W - M - 4, h = 84, yy = ps.flatMap(p => [p.y, p.t]), lo = Math.floor(Math.min(...yy) - .3), hi = Math.ceil(Math.max(...yy) + .3), dn = Math.max(1, entre(ps[0].f, ps[ps.length - 1].f)), px = q => x0 + (x1 - x0) * entre(ps[0].f, q) / dn, py = v => y + h - h * (v - lo) / (hi - lo);
    for (const v of [lo, (lo + hi) / 2, hi]) { D.lin(x0, py(v), x1, py(v), RA, .5); D.txt(x0 - 4, py(v) + 3, n1(v), 8, {al: 'r', c: G}); }
    D.poli(ps.map(p => [px(p.f), py(p.t)]), T, 1.6); for (const p of ps) D.pto(px(p.f), py(p.y), 2, CU);
    D.txt(x0, y + h + 12, fEje(ps[0].f), 8, {c: G}); D.txt(x1, y + h + 12, fEje(ps[ps.length - 1].f), 8, {c: G, al: 'r'}); y += h + 26;
  } else { y = D.parr(cB, y + 6, ps.length ? `Un solo pesaje: ${n1(ps[0].y)} kg el ${fMes(ps[0].f)}.` : 'Sin pesajes en este período.', D.W - M - cB, 9.5) + 6; }
  if (I.L.r) y = D.parr(cB, y, `Ritmo: ${sig(I.L.r.pct, 2)} % por semana${I.L.r.firme ? '' : ' (provisorio)'}. ${I.L.rev.t}.`, D.W - M - cB, 9.5, {b: true}) + 4;
  if (I.L.g && I.L.g.ok) y = D.parr(cB, y, `Gasto estimado con sus datos: ${n0(I.L.g.mant)} ± ${n0(I.L.g.se)} kcal al día.`, D.W - M - cB, 9.5) + 4;
  if (I.L.cs.length > 1) { const c = I.L.cs, u = c[c.length - 1], p = c[Math.max(0, c.length - 5)]; y = D.parr(cB, y, `Cintura: ${n1(p.y)} cm el ${fMes(p.f)} y ${n1(u.y)} cm el ${fMes(u.f)}.`, D.W - M - cB, 9.5) + 4; }
  y = Math.max(yF, y) + 8;
  const mt = `${n0(P.b.kcal)} kcal${P.sem.on ? ' en promedio' : ''}: ${P.b.p} g de proteínas, ${n0(P.b.c)} de carbohidratos${P.sem.on ? ` (±${P.sem.amp} según el entreno)` : ''}, ${P.b.f} de grasas, hasta ${P.b.sat} de saturadas y hasta ${P.b.azO} de azúcar añadido. ${P.man ? 'Puestas a mano.' : P.real ? `Gasto de ${n0(P.mant)} kcal según sus registros, menos ${P.pf.def} %.` : `Gasto de ${n0(P.mantF)} kcal (Mifflin-St Jeor, actividad ${ACT[P.pf.act].n.toLowerCase()}) menos ${P.pf.def} %.`}`, FIN = D.H - 40;
  const altoM = 18 + D.filas(mt, A, 9.2) * 12.5, altoQ = 18 + I.Q.reduce((n, q) => n + D.filas(q, A - 11, 9.5) * 12.9 + 1, 0);
  if (y + altoM > FIN) { D.hoja(); y = 54; }
  tit('Metas en uso');
  y = D.parr(M, y, mt, A, 9.2) + 6;
  if (y + altoQ - 9 > FIN) { D.hoja(); y = 54; }
  tit('Para conversar en el control');
  for (const q of I.Q) { D.txt(M, y, '•', 9.5); y = D.parr(M + 11, y, q, A - 11, 9.5) + 1; }
  D.txt(M, D.H - 26, 'Valores estimados a partir del registro del paciente. En productos envasados manda la etiqueta.', 8, {c: G});
  return D.fin(`Informe de ingesta de ${P.pf.nombre}`);
}
function tablaCSV() {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"', d = v => String(r2(v)).replace('.', ','), F = [['Fecha', 'Hora', 'Comida', 'Alimento', 'Cantidad', 'Gramos o ml', 'Calorías', 'Proteínas g', 'Carbohidratos g', 'Grasas g', 'Grasas saturadas g', 'Azúcar añadido g', 'Fibra g', 'Sodio mg', 'Cafeína mg', 'Sellos', 'Peso kg', 'Cintura cm'].map(q).join(';')], M = medidas();
  for (const f of [...new Set([...Object.keys(S.dias), ...Object.keys(M)])].sort()) {
    const l = itemsDe(f), {peso: pe, cintura: ci} = M[f] || {}, ex = [pe ? d(pe) : '', ci ? d(ci) : ''];
    const rs = diaM(f, 'res');
    if (!l.length && rs) { F.push([f, '', q('Día completo'), q('Resumen de la versión anterior'), '', '', ...NU.map(k => rs[k] == null ? '' : d(rs[k])), '', ...ex].join(';')); continue; }
    if (!l.length && (pe || ci)) F.push([f, ...Array(15).fill(''), ...ex].join(';'));
    l.forEach((i, n) => F.push([f, i.h, q(COM[i.m].n), q(i.n), q(txCant(i)), i.gr == null ? '' : d(i.gr), ...NU.map(k => d(i.v[k])), q(txSellos(i.s)), ...(n ? ['', ''] : ex)].join(';')));
  }
  return '\ufeff' + F.join('\r\n');
}

/* ---------- agregar comida ---------- */
const AG = {ult: null, foto: null, url: null, ia: null, ctl: null}, IA = {s: null, img: false}, BJ = {d: null, si: false};
function abrirAgregar(c) {
  UI.com = c || (UI.dia === hoy() ? comidaHora() : 'almuerzo'); AG.ult = null; soltarFoto(); AG.ia = null;
  $('#agCom').value = UI.com; $('#agTx').value = ''; agQueda(); agIA(); agRes(); agPie(); abrir($('#dAg')); $('#dAg .db').scrollTop = 0;
  if (matchMedia('(pointer:fine)').matches) $('#agTx').focus(); else $('#dAg [data-cerrar]').focus();
}
function agQueda() { const t = totalDia(UI.dia), m = metas(UI.dia), q = m.kcal - Math.round(t.kcal), p = m.p - t.p; $('#agQueda').textContent = `${UI.dia === hoy() ? '' : cap(fLarga(UI.dia)) + '. '}${q >= 0 ? `Quedan ${n0(q)} kcal` : `Vas ${n0(-q)} kcal sobre la meta`}${p > 1 ? ` y faltan ${n0(p)} g de proteína` : ''}.`; }
const chipSello = a => a.s ? OCT : '';
function filaAl(a, gr, ya) {
  const k = gr / 100, b = `<button class="al${ya ? ' ya' : ''}" type="button" data-ac="sumar" data-id="${esc(a.id)}" data-gr="${gr}"><span><b>${esc(a.n)}</b><small>${chipSello(a)}${esc(a.sg ? '1 porción' : medida(a, gr).tx + (medida(a, gr).e === a.un ? '' : ` (${n0(gr)} ${a.un})`))}, ${n0(a.v.kcal * k)} kcal, ${n0(a.v.p * k)} g prot.</small></span>${ic('mas')}</button>`;
  return a.propio ? `<div class="dos">${b}<button class="ib" type="button" data-ac="al-olvidar" data-id="${esc(a.id)}" aria-label="Quitar ${esc(a.n)} de mis alimentos">${ic('x')}</button></div>` : b;
}
const grDe = a => a.q * a.por[0][1];
function agRes() {
  const tx = $('#agTx').value.trim(), el = $('#agRes'), T = todos(), U = usos(), ia = IA.s && !(AG.ia && AG.ia.e !== 'error') ? `<p style="margin-top:14px"><button class="b2" type="button" data-ac="ia" style="width:100%">${tx ? 'Calcularlo con Claude' : ''}</button></p>` : '';
  const mano = `<p style="margin-top:10px"><button class="b3" type="button" data-ac="a-mano">Ingresar los datos de una etiqueta</button></p>`;
  if (AG.foto || (AG.ia && AG.ia.e !== 'error')) { el.innerHTML = ''; return; }
  if (tx) {
    const L = interpretar(tx, T, U), si = L.filter(x => x.ok), no = L.filter(x => !x.ok);
    if (L.length > 1 || (si.length === 1 && si[0].conCant)) {
      const s = si.reduce((a, x) => ({k: a.k + x.a.v.kcal * x.gr / 100, p: a.p + x.a.v.p * x.gr / 100}), {k: 0, p: 0});
      AG.lista = si;
      el.innerHTML = `<h3 style="margin-bottom:6px">Entendí esto</h3>${si.map(x => `<div class="al" style="cursor:default"><span><b>${esc(x.a.n)}</b><small>${chipSello(x.a)}${esc(x.pu === 'g' || x.pu === 'ml' ? n0(x.gr) + ' ' + x.pu : `${txNum(x.q)} ${plural(x.pu, x.q)} (${n0(x.gr)} ${x.a.un})`)}, ${n0(x.a.v.kcal * x.gr / 100)} kcal, ${n0(x.a.v.p * x.gr / 100)} g prot.</small></span></div>`).join('')}${no.map(x => `<p class="aviso" style="margin-top:8px">No conozco «${esc(x.tx)}».</p>`).join('')}${si.length ? `<p style="margin-top:14px"><button class="b1" type="button" data-ac="sumar-lista" style="width:100%">Agregar ${si.length === 1 ? COM[UI.com].a : `los ${si.length}`}: ${n0(s.k)} kcal, ${n0(s.p)} g de proteína</button></p>` : ''}${ia}${no.length ? mano : ''}`;
      return;
    }
    const H = buscar(tx, T, U, true).slice(0, 14);
    AG.lista = [];
    el.innerHTML = (H.length ? H.map(x => filaAl(x.a, grDe(x.a))).join('') : `<p>No encontré «${esc(tx)}» en la lista.</p>`) + ia + mano;
    return;
  }
  const f = UI.dia, dias = Object.keys(S.dias).filter(d => d < f).sort().reverse(), prev = [], vistos = new Set();
  for (const d of dias) { const l = itemsDe(d).filter(i => i.m === UI.com); if (!l.length) continue; const k = l.map(i => i.n).sort().join(); if (vistos.has(k)) continue; vistos.add(k); prev.push([d, l]); if (prev.length > 1) break; }
  const pl = vivos('platos').sort((a, b) => b.u - a.u), hu = new Date().getHours();
  const orden = T.map((a, i) => ({a, i, s: (U[a.id] || 0) * 2 + (a.propio ? 1 : 0)})).filter(x => x.s > 0).sort((x, y) => y.s - x.s || x.i - y.i).slice(0, 10).map(x => x.a);
  const ini = {desayuno: ['avena', 'huevo', 'marraqueta', 'leche0', 'yogurp', 'platano', 'cafei', 'whey'], almuerzo: ['pollo', 'arroz', 'papa', 'ensalada', 'lentejas', 'posta', 'pescado', 'palta'], once: ['marraqueta', 'huevo', 'palta', 'atun', 'quesillo', 'te', 'cafei', 'tomate'], cena: ['pollo', 'pescado', 'ensalada', 'arroz', 'huevo', 'atun', 'papa', 'palta'], snack: ['whey', 'yogurp', 'platano', 'cafec', 'energ_0', 'nueces', 'manzana', 'barrap']}[UI.com];
  for (const id of ini) if (orden.length < 8 && !orden.some(a => a.id === id)) orden.push(alim(id));
  const fila = (t, d, ac, at, q) => `<div class="dos"><button class="al" type="button" data-ac="${ac}" ${at}><span><b>${esc(t)}</b><small>${esc(d)}</small></span>${ic('mas')}</button>${q || ''}</div>`;
  el.innerHTML = (prev.length ? `<h3>Repetir ${UI.com === 'snack' ? 'snack' : COM[UI.com].n.toLowerCase()}</h3>${prev.map(([d, l]) => { const s = sumar(l); return fila(cap(lista(l.slice(0, 4).map(i => corto(i))) + (l.length > 4 ? ` y ${l.length - 4} más` : '')), `${entre(d, f) === 1 ? 'Ayer' : cap(fMes(d))}, ${n0(s.kcal)} kcal, ${n0(s.p)} g prot.`, 'repetir', `data-f="${d}"`); }).join('')}` : '')
    + (pl.length ? `<h3 style="margin-top:16px">Tus platos</h3>${pl.map(p => { const s = sumar(p.its); return fila(p.n, `${p.its.length} alimentos, ${n0(s.kcal)} kcal, ${n0(s.p)} g prot.`, 'plato', `data-id="${esc(p.id)}"`, `<button class="ib" type="button" data-ac="plato-olvidar" data-id="${esc(p.id)}" aria-label="Borrar el plato ${esc(p.n)}">${ic('x')}</button>`); }).join('')}` : '')
    + `<h3 style="margin-top:${prev.length || pl.length ? 16 : 0}px">${Object.keys(U).length ? 'Lo que más usas' : 'Para partir'}</h3>${orden.map(a => filaAl(a, grDe(a))).join('')}`
    + `<h3 style="margin:18px 0 6px">Todos los alimentos</h3>${['Tus alimentos', ...GRUPOS].map(g => { const l = T.filter(a => a.g === g); return l.length ? `<details class="det"><summary>${g} <span>${l.length}</span></summary><div>${l.map(a => filaAl(a, grDe(a))).join('')}</div></details>` : ''; }).join('')}` + mano;
}
const ENTERAS = new Set(['huevo', 'clara', 'rebanada', 'lámina', 'cuadrito', 'galleta', 'pieza', 'bola', 'kiwi']);
function agPie() {
  const l = itemsDe(UI.dia).filter(i => i.m === UI.com), s = sumar(l), u = l.find(i => i.id === AG.ult), el = $('#agPie');
  el.innerHTML = (u ? `<div class="paso"><span><b>${esc(u.n)}</b> <span class="sub">${n0(u.v.kcal)}\u00a0kcal</span></span><span class="st"><button type="button" data-ac="paso" data-d="-1" data-id="${esc(u.id)}" aria-label="Menos">−</button><span>${esc(txNum(u.q) + ' ' + plural(u.pu, u.q))}</span><button type="button" data-ac="paso" data-d="1" data-id="${esc(u.id)}" aria-label="Más">+</button></span></div>` : '')
    + `<div class="fila" style="flex-wrap:nowrap"><span style="flex:1;line-height:1.25">${l.length ? `<b>${COM[UI.com].n}:</b> ${n0(s.kcal)} kcal y ${n0(s.p)} g de proteína` : `<span class="sub">Nada en ${UI.com === 'snack' ? 'snacks' : (UI.com === 'once' || UI.com === 'cena' ? 'la ' : 'el ') + COM[UI.com].n.toLowerCase()} todavía</span>`}</span>${l.length > 1 ? '<button class="b3" type="button" data-ac="guardar-plato">Guardar plato</button>' : ''}<button class="b2" type="button" data-cerrar>Listo</button></div>`;
}
function mover(id, d) {
  const i = itemsDe(UI.dia).find(x => x.id === id); if (!i) return;
  const a = i.ref && !i.man && alim(i.ref), g = i.pu === 'g', s = g ? (i.q + (d < 0 ? -1 : 0) < 100 ? 10 : 25) : i.pu === 'ml' ? 50 : ENTERAS.has(i.pu) || i.q > 2 || (i.q === 2 && d > 0) ? 1 : i.pu === 'palta' && (i.q < .5 || (i.q === .5 && d < 0)) ? .25 : .5;
  const q = Math.max(s, r2(g || i.pu === 'ml' ? (d > 0 ? Math.floor(i.q / s + 1e-9) + 1 : Math.ceil(i.q / s - 1e-9) - 1) * s : i.q + d * s)), k = q / i.q, gr = i.gr == null ? null : r1(i.gr * k);
  const {id: _, ...o} = i; ponI(UI.dia, {...o, id, q, gr, v: a && gr != null ? escala(a.v, gr / 100) : escala(i.v, k)});
}
function sumarItems(L, tx) {
  const f = UI.dia, m = metas(f), antes = totalDia(f);
  AG.ult = L.length === 1 ? L[0].id : null;
  lote(() => { for (const i of L) { ponI(f, i); usar(i.ref, 1); } });
  const deshacer = () => lote(() => { for (const i of L) { quitaI(f, i.id); usar(i.ref, -1); } });
  if (!$('#dAg').open || L.length > 1) aviso(tx || `Agregué ${L.length === 1 ? L[0].n : L.length + ' alimentos'} ${COM[L[0].m].a}.`, [['Deshacer', deshacer]], 6000, 'suma');
  avisar(L, antes, totalDia(f), m, f);
}
function avisar(L, a, b, m, f) {
  const z = L.find(i => (i.t || '').includes('E') && i.v.az > 1);
  if (z) {
    confirmar('Bebida energética con azúcar', `Suma ${n0(z.v.az)} g de azúcar añadido${z.v.az > m.azO ? `, más que tu tope de todo el día (${m.azO} g)` : ''}. ¿La cambio por la versión sin azúcar?`, 'Cambiar por sin azúcar', 'Dejarla').then(si => { if (!si) return; const n = crearItem(alim('energ_0'), z.gr || 473, z.m, {h: z.h}); lote(() => { quitaI(f, z.id); ponI(f, n); usar(z.ref, -1); usar('energ_0', 1); }); AG.ult = n.id; if ($('#dAg').open) agPie(); aviso('Listo, quedó sin azúcar.'); });
    return;
  }
  const e = L.find(i => (i.t || '').includes('E')), c = L.find(i => i.v.caf >= 80 && f === hoy() && aMin(i.h) > aMin(corteCaf())), s = L.find(i => i.s), A = [];
  if (a.az <= m.azA && b.az > m.azA) A.push(`Azúcar en rojo: ${n0(b.az)} g, más del 10 % de tus calorías.`);
  else if (a.az <= m.azO && b.az > m.azO) A.push(`Azúcar en amarillo: pasaste el tope de ${n0(m.azO)} g.`);
  if (a.sat <= m.sat && b.sat > m.sat) A.push(`Pasaste el máximo de grasas saturadas (${n0(m.sat)} g).`);
  if (c) A.push(`Son ${n0(c.v.caf)} mg de cafeína y ya es tarde: para dormir a las ${P.sueno}, la última conviene antes de las ${corteCaf()}.`);
  else if (e && b.en > 1) A.push(`Van ${b.en} energéticas hoy. Tu plan pide moderarlas: un café cargado también sirve antes de entrenar.`);
  if (!A.length && s) A.push(`${s.n} tiene sello ALTO EN ${txSellos(s.s).toUpperCase()}. Tu plan pide evitarlos.`);
  if (!A.length && a.p < m.pLo && b.p >= m.pLo) A.push(`Llegaste al mínimo de proteína: ${n0(b.p)} g.`);
  if (A.length) aviso(A[0], [], 8500, 'alerta');
}

/* ---------- Claude dentro de la app: texto o foto ---------- */
async function prepararIA() {
  const C = nube(); if (!C || typeof C.use !== 'function') return;
  try { IA.s = await C.use('sample'); if (IA.s) { const l = await IA.s.limits().catch(() => null); IA.img = !!(l && l.images); } } catch (e) { IA.s = null; }
  $('#lFoto').hidden = !IA.img; if ($('#dAg').open) agRes();
}
function soltarFoto() { if (AG.url) URL.revokeObjectURL(AG.url); AG.foto = AG.url = null; $('#agFoto').value = ''; if (AG.ctl) { AG.ctl.abort(); AG.ctl = null; } }
function agIA() {
  const x = AG.ia, el = $('#agIA'), im = AG.url ? `<img src="${AG.url}" alt="Tu foto">` : '';
  if (!x && !AG.foto) { el.innerHTML = ''; return; }
  if (!x) { el.innerHTML = `<div class="foto">${im}<div style="display:grid;gap:8px"><p>Si quieres, escribe arriba un detalle: «el pan es integral», «comí la mitad».</p><div class="fila"><button class="b1" type="button" data-ac="ia">Calcular con Claude</button><button class="b3" type="button" data-ac="ia-no">Quitar</button></div></div></div>`; return; }
  if (x.e === 'pensando') { el.innerHTML = `<div class="${im ? 'foto' : ''}">${im}<div style="display:grid;gap:8px"><p><b>Claude está calculando…</b> Puede tardar hasta un minuto.</p><p><button class="b2" type="button" data-ac="ia-no">Detener</button></p></div></div>`; return; }
  if (x.e === 'error') { el.innerHTML = `<p class="aviso mal">${esc(x.tx)}</p>`; return; }
  const s = x.its.reduce((a, i) => ({k: a.k + i.v.kcal * i.k, p: a.p + i.v.p * i.k}), {k: 0, p: 0});
  el.innerHTML = `<h3>Claude calculó esto</h3>${x.nota ? `<p class="sub">${esc(x.nota)}</p>` : ''}<p class="nota">Es una estimación. Corrige los gramos si sabes cuánto era.</p><div>${x.its.map((i, n) => `<div class="iai"><span><b>${esc(i.n)}</b><br><span class="sub" id="iaK${n}">${n0(i.v.kcal * i.k)} kcal, ${n0(i.v.p * i.k)} g prot.</span></span><label><span class="vh">${i.un === 'ml' ? 'Mililitros' : 'Gramos'} de ${esc(i.n)}</span><input id="iaG${n}" data-ia="${n}" type="text" inputmode="decimal" autocomplete="off" value="${campo(r1(i.gr * i.k))}"></label><button class="ib" type="button" data-ac="ia-saca" data-i="${n}" aria-label="Quitar ${esc(i.n)}">${ic('x')}</button></div>`).join('')}</div><label class="ck"><input type="checkbox" id="iaGuarda">Guardarlos para usarlos de nuevo</label><div class="fila"><button class="b1" type="button" data-ac="ia-si" id="iaSi">Agregar ${COM[UI.com].a}: ${n0(s.k)} kcal, ${n0(s.p)} g de proteína</button><button class="b3" type="button" data-ac="ia-no">Descartar</button></div>`;
}
const pedido = (tx, foto) => `Eres nutricionista en Chile y ayudas a registrar lo que comió una persona.${foto ? ' Va una foto: puede ser un plato, un producto o su etiqueta nutricional.' : ''}
${tx ? `La persona escribió: """${tx.slice(0, 600)}"""` : 'La persona no escribió nada.'}
Responde solo con un objeto JSON, sin texto antes ni después, con esta forma:
{"items":[{"nombre":"Pechuga de pollo a la plancha","gramos":150,"liquido":false,"kcal":248,"p":46.5,"c":0,"f":5.4,"sat":1.5,"az":0,"fib":0,"na":110,"caf":0,"animal":true,"carb":"ninguno","frutaverdura":false,"energetica":false,"sellos":[]}],"nota":""}
Reglas:
- Un item por alimento, máximo 10, con nombres cortos en español de Chile. Todos los valores son para la cantidad comida, no por 100 g.
- "gramos" es el peso comestible (o los ml si "liquido" es true). Usa porciones caseras chilenas cuando no se diga la cantidad.
- p, c, f, sat, az y fib van en gramos; na y caf en miligramos. "az" es solo azúcar añadido: no cuentes el azúcar natural de fruta entera o leche; sí el jugo y la miel.
- "animal": true si la proteína viene sobre todo de carne, pescado, huevo, lácteo, suero o soya. "carb": "entero" (integral, legumbre, papa, fruta, verdura, lácteo), "refinado" (harina blanca, arroz blanco, masas) o "ninguno".
- "sellos": usa "calorias", "azucares", "grasas" o "sodio" solo si es un producto envasado que en Chile los llevaría.
- Si es una etiqueta, usa sus números y la porción que indica, salvo que la persona diga cuánto comió.
- El aceite y las salsas también cuentan. Si dudas, elige el valor más probable y dilo en "nota" en una frase corta.
- Si no hay comida, devuelve "items" vacío y explica en "nota".`;
function limpiarIA(r) {
  const g = (v, mx) => { v = +v; return Number.isFinite(v) && v > 0 ? Math.min(v, mx) : 0; }, L = Array.isArray(r) ? r : r && Array.isArray(r.items) ? r.items : [];
  return {nota: String(r && r.nota || '').slice(0, 220), its: L.slice(0, 10).map(x => {
    if (!x || typeof x !== 'object') return null;
    const v = {kcal: g(x.kcal, 4000), p: g(x.p, 300), c: g(x.c, 600), f: g(x.f, 300), sat: 0, az: 0, fib: g(x.fib, 100), na: g(x.na, 10000), caf: g(x.caf, 1000)}, gr = g(x.gramos, 5000);
    v.sat = Math.min(g(x.sat, 200), v.f); v.az = Math.min(g(x.az, 500), v.c); if (!v.kcal) v.kcal = 4 * v.p + 4 * v.c + 9 * v.f;
    if (!gr || !x.nombre) return null;
    const m = {calorias: 'c', azucares: 'z', grasas: 'g', sodio: 'n'};
    return {n: cap(String(x.nombre).trim()).slice(0, 80), gr, un: x.liquido === true ? 'ml' : 'g', v, k: 1, t: (x.animal === true ? 'V' : '') + (x.carb === 'entero' ? 'I' : x.carb === 'refinado' ? 'R' : '') + (x.frutaverdura === true ? 'F' : '') + (x.energetica === true ? 'E' : ''), s: (Array.isArray(x.sellos) ? x.sellos : []).map(z => m[norm(z)] || '').join('')};
  }).filter(Boolean)};
}
async function preguntarIA() {
  const tx = $('#agTx').value.trim(); if (!IA.s || (!tx && !AG.foto)) return;
  const ctl = AG.ctl = new AbortController(); AG.ia = {e: 'pensando'}; agIA(); agRes();
  try {
    const r = limpiarIA(await IA.s.json(pedido(tx, !!AG.foto), {signal: ctl.signal, ...(AG.foto ? {images: [AG.foto]} : {})}));
    if (AG.ctl !== ctl) return;
    AG.ia = r.its.length ? {e: 'listo', ...r} : {e: 'error', tx: r.nota || 'No reconocí comida ahí. Prueba con otra foto o escribe qué era.'};
  } catch (e) {
    if (AG.ctl !== ctl) return;
    const c = e && e.code;
    if (c === 'cancelled') AG.ia = null;
    else {
      if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(c)) { IA.s = null; $('#lFoto').hidden = true; }
      AG.ia = {e: 'error', tx: {not_granted: 'Sin tu permiso no puedo usar Claude aquí. Puedes seguir con la lista o la etiqueta.', rate_limited: 'Llegaste al límite de uso de Claude por ahora. Prueba más tarde o usa la lista.', image_rejected: 'Esa foto no sirve. Prueba con otra en JPG o PNG.', images_unavailable: 'Aquí no puedo enviar fotos. Escribe lo que comiste.', session_expired: 'Tu sesión venció. Vuelve a entrar a Claude y prueba de nuevo.', invalid_json: 'La respuesta llegó cortada. Prueba de nuevo.'}[c] || 'No se pudo calcular ahora. Prueba de nuevo o usa la lista.'};
    }
  }
  AG.ctl = null; if (AG.ia && AG.ia.e !== 'listo') { const f = AG.foto; if (AG.ia.e === 'error' && f) { soltarFoto(); } }
  agIA(); agRes(); $('#dAg .db').scrollTop = 0;
}
function aceptarIA() {
  const g = $('#iaGuarda').checked, L = AG.ia.its.filter(i => i.k > 0).map(i => { const gr = r1(i.gr * i.k), v = escala(i.v, i.k); let ref = null; if (g) { ref = 'u-' + nid(); ponM('foods', ref, {n: i.n, un: i.un, v: escala(i.v, 100 / i.gr), t: i.t, s: i.s, por: [['porción', gr]], q: 1}); } return {id: nid(), m: UI.com, n: i.n, q: gr, pu: i.un, gr, un: i.un, v, t: i.t, s: i.s, ref, h: UI.dia === hoy() ? horaYa() : COM[UI.com].h, est: 1}; });
  AG.ia = null; soltarFoto(); $('#agTx').value = ''; agIA(); if (L.length) sumarItems(L); agRes();
}

/* ---------- ficha de un alimento: a mano o para editar ---------- */
const AL = {id: null, base: null, a: null, toco: false}, VAL = [['kcal', 'Calorías (kcal)'], ['p', 'Proteínas (g)'], ['c', 'Carbohidratos (g)'], ['f', 'Grasas (g)'], ['sat', 'G. saturadas (g)'], ['az', 'Azúcar añadido (g)'], ['fib', 'Fibra (g)'], ['na', 'Sodio (mg)'], ['caf', 'Cafeína (mg)']];
const alModo = () => $('#alModo [aria-pressed=true]').dataset.v, vAl = k => $('#al-' + k);
function abrirAl(id) {
  const i = id && itemsDe(UI.dia).find(x => x.id === id), a = i && i.ref ? alim(i.ref) : null;
  Object.assign(AL, {id: i ? id : null, a, base: i ? {q: i.q, v: {...i.v}} : null, toco: false, h0: horaYa()});
  $('#fAl').reset(); $$('#fAl [aria-invalid]').forEach(e => e.removeAttribute('aria-invalid')); $('#alErr').textContent = ''; $('#alSn').hidden = true;
  $('#alT').textContent = i ? 'Editar' : 'Ingresar una etiqueta'; $('#alOk').textContent = i ? 'Guardar cambios' : `Agregar`; $('#alDel').hidden = !i; $('#alModo').hidden = !!i; $('#alGl').hidden = !!i;
  const us = i ? [...new Set([i.pu, ...(a && !a.sg ? a.por.map(p => p[0]) : []), ...(i.gr != null ? [i.un] : [])])] : ['g', 'ml', 'porción'];
  $('#alU').innerHTML = us.map(u => `<option value="${esc(u)}">${esc(u)}</option>`).join('');
  $('#alM').value = i ? i.m : UI.com || comidaHora(); $('#alH').value = i ? i.h : UI.dia === hoy() ? AL.h0 : COM[$('#alM').value].h;
  for (const b of $$('#alModo button')) b.setAttribute('aria-pressed', b.dataset.v === '100');
  if (i) {
    $('#alN').value = i.n; $('#alQ').value = campo(i.q); $('#alU').value = i.pu; for (const [k] of VAL) vAl(k).value = campo(i.v[k]);
    for (const c of $$('#alS input')) c.checked = (i.s || '').includes(c.value);
    $('#alC').value = (i.t || '').includes('I') ? 'I' : (i.t || '').includes('R') ? 'R' : ''; $('#alP').checked = (i.t || '').includes('V'); $('#alF').checked = (i.t || '').includes('F'); $('#alE').checked = (i.t || '').includes('E');
  } else if ($('#dAg').open && $('#agTx').value.trim() && !interpretar($('#agTx').value, todos(), {}).some(x => x.ok)) $('#alN').value = cap($('#agTx').value.trim()).slice(0, 80);
  alTotal(); abrir($('#dAl')); $('#dAl .db').scrollTop = 0;
}
function alLeer() {
  const q = num($('#alQ').value), u = $('#alU').value, v = {}, mal = [];
  for (const [k] of VAL) { const t = vAl(k).value.trim(), x = num(t); if (t && !(x >= 0)) mal.push(k); v[k] = x >= 0 ? x : null; }
  const po = AL.a && !AL.a.sg && AL.a.por.find(p => p[0] === u), gr = u === 'g' || u === 'ml' ? q : po ? q * po[1] : null;
  const f = !AL.id && alModo() === '100' ? (gr > 0 ? gr / 100 : 0) : 1, t = {}; for (const [k] of VAL) t[k] = (v[k] || 0) * f;
  const auto = v.kcal == null; if (auto) t.kcal = 4 * t.p + 4 * t.c + 9 * t.f;
  return {q, u, gr, v, t, mal, auto, f};
}
function alTotal() {
  const {t, q, u, auto} = alLeer(), cien = !AL.id && alModo() === '100';
  $$('#alModo button').forEach(b => { b.disabled = u === 'porción' && b.dataset.v === '100'; });
  $('#alT2').innerHTML = !(q > 0) ? `Escribe cuánto comiste${cien ? ' para calcular el total' : ''}.` : `Suma <b>${n0(t.kcal)} kcal</b>${auto ? ' (calculadas con los macros)' : ''} y ${n1(t.p)} g de proteína.`;
  if (cien && !AL.toco) {
    const {v, u: w} = alLeer(), li = w === 'ml' ? [70, 5, 3, 100] : [275, 10, 4, 400], s = [['c', v.kcal, li[0]], ['z', v.az, li[1]], ['g', v.sat, li[2]], ['n', v.na, li[3]]].filter(x => x[1] != null && x[1] >= x[2]).map(x => x[0]);
    for (const c of $$('#alS input')) c.checked = s.includes(c.value);
    $('#alSn').hidden = !s.length; $('#alSn').textContent = 'Los marqué según los límites de la ley chilena. Manda lo que diga el envase.';
  }
}
function alGuardar(e) {
  e.preventDefault();
  const err = (el, m) => { el.setAttribute('aria-invalid', 'true'); $('#alErr').textContent = m; el.focus(); };
  $('#alErr').textContent = '';
  const n = $('#alN').value.trim(), {q, u, gr, v, t, mal} = alLeer();
  if (!n) return err($('#alN'), 'Escribe el nombre.');
  if (!(q > 0)) return err($('#alQ'), 'La cantidad tiene que ser un número mayor que 0.');
  if (mal.length) return err(vAl(mal[0]), 'Este valor tiene que ser un número. Usa coma para los decimales.');
  if (t.sat > t.f + .06) return err(vAl('sat'), 'Las grasas saturadas no pueden ser más que las grasas totales.');
  if (t.az > t.c + .06) return err(vAl('az'), 'El azúcar añadido no puede ser más que los carbohidratos.');
  if (t.kcal > 6000) return err(vAl('kcal'), 'Son demasiadas calorías para un solo alimento. Revisa la cantidad.');
  const viejo = AL.id ? itemsDe(UI.dia).find(x => x.id === AL.id) : null, tg = ['V', 'F', 'E'].filter((_, i) => [$('#alP'), $('#alF'), $('#alE')][i].checked).join('') + $('#alC').value + [...(viejo ? viejo.t || '' : '')].filter(c => 'LPA'.includes(c)).join(''), s = $$('#alS input:checked').map(c => c.value).join('');
  const val = Object.fromEntries(NU.map(k => [k, r2(t[k])])), hr = $('#alH').value || horaYa(), sol = AL.a && gr != null ? escala(AL.a.v, gr / 100) : null;
  const it = {id: AL.id || nid(), m: $('#alM').value, n: n.slice(0, 80), q: r2(q), pu: u, gr: gr == null ? null : r1(gr), un: u === 'ml' ? 'ml' : viejo ? viejo.un : 'g', v: val, t: tg, s, ref: viejo ? viejo.ref : null, h: !AL.id && UI.dia === hoy() && hr === AL.h0 ? horaYa() : hr};
  if (viejo && viejo.est) it.est = 1; if (sol && NU.some(k => Math.abs(sol[k] - val[k]) > .6)) it.man = 1; else if (viejo && viejo.man && !sol) it.man = 1;
  cerrar($('#dAl'));
  if (viejo) { ponI(UI.dia, it); aviso(`Guardé los cambios de ${it.n}.`); return; }
  lote(() => { if ($('#alG').checked) { it.ref = 'u-' + nid(); ponM('foods', it.ref, gr ? {n: it.n, un: it.un, v: escala(val, 100 / gr), t: tg, s, por: [['porción', r1(gr)]], q: 1} : {n: it.n, un: 'g', sg: 1, v: escala(val, 1 / q), t: tg, s, por: [['porción', 100]], q: 1}); } });
  UI.com = it.m; if ($('#dAg').open) { $('#agCom').value = it.m; $('#agTx').value = ''; }
  sumarItems([it]); if ($('#dAg').open) agRes();
}

/* ---------- copiar y descargar ---------- */
async function copiar(tx, que) {
  let ok = false;
  try { await navigator.clipboard.writeText(tx); ok = true; } catch (e) {}
  if (!ok) try { const t = document.createElement('textarea'); t.value = tx; t.style.cssText = 'position:fixed;opacity:0'; (dlgAbierto() || CAJA).append(t); t.select(); ok = document.execCommand('copy'); t.remove(); } catch (e) {}
  if (ok) aviso(`${que} copiado. Pégalo en WhatsApp o en un correo.`); else { $('#txA').value = tx; abrir($('#dTx')); $('#txA').select(); }
}
async function prepararBajar() {
  const C = nube();
  if (C && typeof C.use === 'function') { try { BJ.d = await C.use('downloads'); } catch (e) {} BJ.si = !!BJ.d; } else BJ.si = true;
  for (const b of $$('[data-ac=pdf],[data-ac=csv],[data-ac=respaldo]')) b.hidden = !BJ.si;
}
async function bajar(nombre, data, tipo) {
  if (BJ.d) {
    try { await BJ.d.save({filename: nombre, data}); aviso('Archivo listo.'); }
    catch (e) { const c = e && e.code; if (c === 'declined') return; if (c === 'host_unavailable' || c === 'unavailable' || c === 'not_granted') { BJ.si = false; for (const b of $$('[data-ac=pdf],[data-ac=csv],[data-ac=respaldo]')) b.hidden = true; } aviso(c === 'rate_limited' ? 'Espera un momento y prueba de nuevo.' : 'Aquí no se puede descargar. Abre la app en el navegador o copia el texto.'); }
    return;
  }
  const u = URL.createObjectURL(new Blob([data], {type: tipo})), a = document.createElement('a'); a.href = u; a.download = nombre; CAJA.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}

/* ---------- controles ---------- */
const CTV = [['f', 'Fecha', 'date'], ['peso', 'Peso (kg)', 35, 250], ['cintura', 'Cintura (cm)', 50, 200], ['grasa', 'Grasa corporal (%)', 3, 65], ['pliegues', 'Grasa por pliegues (%)', 3, 65], ['musculo', 'Masa muscular (%)', 10, 65], ['visceral', 'Grasa visceral (nivel)', 1, 59]];
function abrirCt(f) {
  const c = f && S.cfg.ctrl[f] || {}; $('#fCt').dataset.f = f || ''; $('#ctErr').textContent = ''; $('#ctT').textContent = f ? 'Corregir control' : 'Anotar un control'; $('#ctDel').hidden = !f;
  $('#ctV').innerHTML = CTV.map(([k, n, t]) => `<label class="fl" for="ct-${k}">${n}<input id="ct-${k}" ${t === 'date' ? `type="date" max="${hoy()}"` : 'type="text" inputmode="decimal" autocomplete="off"'}></label>`).join('');
  $('#ct-f').value = f || hoy(); for (const [k] of CTV.slice(1)) $('#ct-' + k).value = campo(c[k]);
  abrir($('#dCt'));
}
function ctGuardar(e) {
  e.preventDefault(); const f = $('#ct-f').value, o = {}, v0 = $('#fCt').dataset.f;
  const err = (k, m) => { $('#ct-' + k).setAttribute('aria-invalid', 'true'); $('#ctErr').textContent = m; $('#ct-' + k).focus(); };
  if (!esFecha(f) || f > hoy()) return err('f', 'Revisa la fecha.');
  for (const [k, n, a, b] of CTV.slice(1)) { const t = $('#ct-' + k).value.trim(); if (!t) continue; const v = num(t); if (!(v >= a && v <= b)) return err(k, `${n}: escribe un número entre ${a} y ${b}.`); o[k] = r1(v); }
  if (!o.peso) return err('peso', 'El peso es necesario para calcular lo demás.');
  lote(() => { if (v0 && v0 !== f) quitaM('ctrl', v0); ponM('ctrl', f, o); });
  cerrar($('#dCt'));
  aviso(o.grasa ? 'Control guardado. Tus metas de proteína ya usan estos datos.' : 'Control guardado.');
}

/* ---------- acciones ---------- */
function elegirTipo(act, fn, tit) {
  $('#deT').textContent = tit; $('#dDet').dataset.k = '';
  $('#deB').innerHTML = `<ul class="rad">${Object.entries(TIPOS).map(([k, t]) => `<li><button type="button" data-t="${k}"><span>${t.n}</span>${k === act ? ic('ok') : `<span class="sub">${t.c > 0 ? 'más carbohidratos' : t.c < 0 ? 'menos carbohidratos' : ''}</span>`}</button></li>`).join('')}</ul>`;
  $('#deB').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { $('#deB').onclick = null; cerrar($('#dDet')); fn(b.dataset.t); } };
  abrir($('#dDet'));
}
const perfil = c => ponR('perfil', {...R('perfil'), ...c});
const irA = t => { if (!EXT && location.hash.slice(1) !== t) location.hash = t; else { UI.tab = t; ponTab(); } };
const AC = {
  antes() { if (UI.tab === 'hoy') UI.dia = mas(UI.dia, -1); else UI.sem = mas(UI.sem, -7); pintar(); },
  despues() { if (UI.tab === 'hoy') UI.dia = mas(UI.dia, 1); else UI.sem = mas(UI.sem, 7); pintar(); },
  agregar(b) { abrirAgregar(b.dataset.c); },
  tipo() { const m = metas(UI.dia); elegirTipo(m.tipo, t => ponD(UI.dia, 'tipo', t === (tipoAfuera(UI.dia) || P.sem.d[dsem(UI.dia)]) ? null : t), `Qué entrenas ${UI.dia === hoy() ? 'hoy' : 'este día'}`); },
  'tipo-sem'(b) { if (P.semF) { aviso('Estos días vienen de tus rutinas: cámbialos ahí y tu plan los sigue.'); return; } const i = +b.dataset.i; elegirTipo(P.sem.d[i], t => { const d = [...P.sem.d]; d[i] = t; ponR('semana', {...P.sem, d}); }, cap(DIAS[i])); },
  det(b) { abrirDet(b.dataset.k); },
  agua(b) { const v = Math.max(0, (diaM(UI.dia, 'agua') || 0) + +b.dataset.v); ponD(UI.dia, 'agua', v || null); if ($('#dDet').open) abrirDet('agua'); },
  'idea-com'(b) { UI.idea = b.dataset.c; UI.pag = 0; ideaK = ''; vHoy(); },
  'idea-mas'() { UI.pag++; dibujaIdeas(); },
  'idea-si'(b) { const r = ideaR[+b.dataset.i], ix = indice(); UI.com = UI.idea; sumarItems(r.its.map(([id, g]) => crearItem(ix[id], g, UI.idea))); },
  'idea-no'() {
    const v = vetados(), ids = [...new Set(Object.values(PLATOS).flat(3).filter(Boolean).map(x => x[0]))].map(alim).sort((a, b) => a.n.localeCompare(b.n, 'es'));
    $('#deT').textContent = 'Lo que sí como'; $('#dDet').dataset.k = ''; $('#deB').innerHTML = `<p class="sub">Desmarca lo que no te gusta o te cae mal y no te lo vuelvo a sugerir.</p><div>${ids.map(a => `<label class="ck"><input type="checkbox" data-veto="${a.id}"${v[a.id] ? '' : ' checked'}>${esc(a.n)}</label>`).join('')}</div>`; abrir($('#dDet'));
  },
  editar(b) { abrirAl(b.dataset.id); },
  quitar(b) { const f = UI.dia, i = itemsDe(f).find(x => x.id === b.dataset.id); if (!i) return; quitaI(f, i.id); aviso(`Borré ${i.n}.`, [['Deshacer', () => ponI(f, i)]], 7000, 'suma'); },
  copiar() { copiar(textoDia(UI.dia), 'Resumen'); },
  async reiniciar() { const f = UI.dia, l = itemsDe(f), rs = diaM(f, 'res'); if (!l.length && !rs) { aviso('Este día ya está en cero.'); return; } if (!await confirmar('¿Reiniciar el día?', `Se ${l.length === 1 ? 'borra el alimento registrado' : l.length ? `borran los ${l.length} alimentos registrados` : 'borra el resumen guardado'} ${f === hoy() ? 'hoy' : 'ese día'}. Tu peso y tus medidas no se tocan.`, 'Reiniciar')) return; lote(() => { l.forEach(i => quitaI(f, i.id)); if (rs) ponD(f, 'res', null); }); aviso('Día en cero.', [['Deshacer', () => lote(() => { l.forEach(i => ponI(f, i)); if (rs) ponD(f, 'res', rs); })]], 9000, 'suma'); },
  met(b) { UI.met = b.dataset.k; vSemana(); }, 'sel-dia'(b) { UI.sel = b.dataset.f; vSemana(); }, 'ir-dia'(b) { UI.dia = b.dataset.f; irA('hoy'); arriba(); },
  inf(b) { UI.inf = b.dataset.k; vSemana(); }, 'copiar-inf'() { copiar(textoInforme(...rangoInf()), 'Informe'); },
  pdf() { const [a, b] = rangoInf(); bajar(`Informe de ingesta ${a} al ${b}.pdf`, pdfInforme(a, b), 'application/pdf'); },
  csv() { bajar(`Registro de ingesta ${hoy()}.csv`, tablaCSV(), 'text/csv'); },
  respaldo() { bajar(`Respaldo registro de ingesta ${hoy()}.json`, JSON.stringify(respaldo()), 'application/json'); },
  async 'borrar-todo'() { if (!await confirmar('¿Borrar todo?', `Se borran tus comidas, ${MED ? 'controles' : 'medidas'}, alimentos y platos guardados${N.modo === 'local' ? '' : ', aquí y en tu cuenta'}. No se puede deshacer. Descarga un respaldo antes si lo quieres conservar.${MED ? ' El peso y la cintura no se borran.' : ''}`, 'Borrar todo')) return; lote(() => { for (const f in S.dias) { for (const id in S.dias[f].it) quitaI(f, id); for (const k in S.dias[f].m) ponD(f, k, null); } for (const m of ['foods', 'platos', 'no', 'uso', 'ctrl']) for (const id in S.cfg[m]) quitaM(m, id); for (const k of ['gasto', 'metas']) if (S.cfg.r[k]) ponR(k, null); }); aviso('Listo, quedó en blanco. Tu perfil y tu semana de entreno siguen igual.'); },
  rango(b) { UI.rango = b.dataset.k; vCuerpo(); }, fza(b) { ponD(hoy(), 'fuerza', b.dataset.k); aviso('Anotado.'); },
  'usar-meta'(b) { ponR('gasto', {mant: +b.dataset.v, f: hoy()}); aviso(`Meta actualizada: ${n0(P.b.kcal)} kcal al día.`); }, 'usar-peso'(b) { perfil({peso: +b.dataset.v}); aviso(`Metas calculadas con ${n1(+b.dataset.v)} kg.`); }, 'gasto-formula'() { ponR('gasto', null); aviso('Volví a la fórmula.'); },
  control(b) { abrirCt(b.dataset.f); }, 'ct-borrar'() { const f = $('#fCt').dataset.f, c = S.cfg.ctrl[f]; cerrar($('#dCt')); if (!f) return; quitaM('ctrl', f); aviso('Borré el control.', [['Deshacer', () => ponM('ctrl', f, c)]]); },
  'med-borrar'(b) { const f = b.dataset.f, {peso: p, cintura: c} = medidas()[f] || {}; lote(() => { if (p) ponD(f, 'peso', null); if (c) ponD(f, 'cintura', null); }); aviso('Borré esa medida.', [['Deshacer', () => lote(() => { if (p) ponD(f, 'peso', p); if (c) ponD(f, 'cintura', c); })]]); },
  act(b) { perfil({act: b.dataset.k}); if (P.real) aviso('Tus metas usan el gasto calculado con tus datos, así que esto no las cambia.'); },
  'metas-auto'() { ponR('metas', null); aviso('Volviste a las metas calculadas.'); },
  sumar(b) { const a = alim(b.dataset.id); if (!a) return; sumarItems([crearItem(a, +b.dataset.gr, UI.com)]); $$('#agRes .al').forEach(x => x.classList.toggle('ya', x === b)); },
  'sumar-lista'() { const L = (AG.lista || []).map(x => ({...crearItem(x.a, x.gr, UI.com), q: r2(x.q), pu: x.pu})); if (!L.length) return; $('#agTx').value = ''; sumarItems(L); agRes(); },
  repetir(b) { sumarItems(itemsDe(b.dataset.f).filter(i => i.m === UI.com).map(i => ({...i, id: nid(), h: UI.dia === hoy() ? horaYa() : COM[UI.com].h}))); },
  plato(b) { const p = vivos('platos').find(x => x.id === b.dataset.id); if (p) sumarItems(p.its.map(i => ({...i, id: nid(), m: UI.com, h: UI.dia === hoy() ? horaYa() : COM[UI.com].h}))); },
  'plato-olvidar'(b) { const id = b.dataset.id, p = S.cfg.platos[id]; quitaM('platos', id); agRes(); aviso('Borré el plato.', [['Deshacer', () => { ponM('platos', id, p); agRes(); }]]); },
  'guardar-plato'() { const l = itemsDe(UI.dia).filter(i => i.m === UI.com), n = cap(lista(l.slice(0, 3).map(i => corto(i)))) + (l.length > 3 ? ' y más' : ''); ponM('platos', 'p-' + nid(), {n: n.slice(0, 90), its: l.map(({id, u, h, ...i}) => i)}); if (!$('#agTx').value) agRes(); aviso('Guardé el plato. La próxima vez lo agregas con un toque.'); },
  'al-olvidar'(b) { const id = b.dataset.id, a = S.cfg.foods[id]; quitaM('foods', id); agRes(); aviso('Lo quité de tus alimentos.', [['Deshacer', () => { ponM('foods', id, a); agRes(); }]]); },
  paso(b) { mover(b.dataset.id, +b.dataset.d); agPie(); const x = $(`#agPie [data-d="${b.dataset.d}"]`); if (x) x.focus(); },
  'a-mano'() { abrirAl(); }, 'al-borrar'() { const id = AL.id; cerrar($('#dAl')); if (id) AC.quitar({dataset: {id}}); },
  ia: preguntarIA, 'ia-no'() { AG.ia = null; soltarFoto(); agIA(); agRes(); }, 'ia-si': aceptarIA, 'ia-saca'(b) { AG.ia.its.splice(+b.dataset.i, 1); if (!AG.ia.its.length) { AG.ia = null; soltarFoto(); } agIA(); agRes(); }
};
/* el respaldo lleva también el peso y la cintura que viven en la otra app */
function respaldo() {
  const o = copia({app: 'registro-ingesta', v: 2, cfg: S.cfg, dias: S.dias});
  if (MED) for (const [f, m] of Object.entries(medidas())) for (const k of MD) if (m[k] > 0) (o.dias[f] = o.dias[f] || {it: {}, m: {}}).m[k] = {v: m[k], u: Date.parse(f)};
  return o;
}
oye(RAIZ, 'click', e => {
  const c = e.target.closest('[data-cerrar]'); if (c) { cerrar(c.closest('dialog')); return; }
  const t = EXT && e.target.closest('[data-tab]'); if (t) { e.preventDefault(); irA(t.dataset.tab); arriba(); return; }
  if (e.target.tagName === 'DIALOG' && e.target.id !== 'dCo') { const r = e.target.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) cerrar(e.target); return; }
  const b = e.target.closest('[data-ac]'); if (b && !b.disabled && AC[b.dataset.ac]) AC[b.dataset.ac](b);
});
/* con una hoja abierta, Escape cierra esa hoja y no llega a la otra app, tampoco si el foco quedó fuera */
if (EXT) oye(window, 'keydown', e => { if (e.key === 'Escape' && EL.isConnected && dlgAbierto()) e.stopPropagation(); }, {capture: true});
oye(RAIZ, 'keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('rect[data-ac],label[tabindex]')) { e.preventDefault(); if (e.target.matches('label')) e.target.click(); else AC[e.target.dataset.ac](e.target); } });
oye(RAIZ, 'close', e => { const t = $('#toasts'), h = HOJAS.get(e.target); if (h) { HOJAS.delete(e.target); h(); } if (e.target.contains && e.target.contains(t)) (dlgAbierto() || CAJA).append(t); if (e.target.id === 'dAg') { AG.ia = null; soltarFoto(); } if (e.target.id === 'dDet') $('#deB').onclick = null; if (ideaP && !dlgAbierto()) { ideaT = setTimeout(ideaP, 30); ideaP = null; } }, {capture: true});
oye(RAIZ, 'change', e => { const v = e.target.dataset && e.target.dataset.veto; if (v) { if (e.target.checked) quitaM('no', v); else ponM('no', v, {v: 1}); } });

let agT = 0;
$('#agTx').addEventListener('input', () => { clearTimeout(agT); agT = setTimeout(agRes, 60); });
$('#agTx').addEventListener('focus', e => { if (AG.ult) e.target.select(); });
$('#agTx').addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); clearTimeout(agT); agRes(); if (AG.foto) { preguntarIA(); return; } if (AG.lista && AG.lista.length) AC['sumar-lista'](); else { const b = $('#agRes .al[data-ac=sumar]'); if ($('#agTx').value.trim() && b) { AC.sumar(b); $('#agTx').value = ''; agRes(); } } });
$('#agCom').addEventListener('change', e => { UI.com = e.target.value; AG.ult = null; agRes(); agPie(); agIA(); });
$('#agFoto').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; if (AG.url) URL.revokeObjectURL(AG.url); AG.ia = null; AG.foto = f; AG.url = URL.createObjectURL(f); agIA(); agRes(); });
$('#agIA').addEventListener('input', e => { const n = e.target.dataset.ia; if (n == null) return; const i = AG.ia.its[+n], v = num(e.target.value); i.k = v > 0 ? v / i.gr : 0; e.target.setAttribute('aria-invalid', String(!(v > 0))); $('#iaK' + n).textContent = `${n0(i.v.kcal * i.k)} kcal, ${n0(i.v.p * i.k)} g prot.`; const s = AG.ia.its.reduce((a, x) => ({k: a.k + x.v.kcal * x.k, p: a.p + x.v.p * x.k}), {k: 0, p: 0}); $('#iaSi').textContent = `Agregar ${COM[UI.com].a}: ${n0(s.k)} kcal, ${n0(s.p)} g de proteína`; });
$('#cCompleto').addEventListener('change', e => ponD(UI.dia, 'completo', e.target.checked));

$('#alModo').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; $$('#alModo button').forEach(x => x.setAttribute('aria-pressed', x === b)); alTotal(); });
$('#fAl').addEventListener('input', e => {
  const id = e.target.id; e.target.removeAttribute('aria-invalid');
  if (e.target.closest('#alS')) { AL.toco = true; $('#alSn').hidden = true; }
  if (AL.base && (id === 'alQ' || id === 'alU')) alEscala(); else if (AL.base && id.startsWith('al-')) { const x = num(e.target.value), k = id.slice(3); if (x >= 0) AL.base.v[k] = x / (AL.k || 1); }
  if (id === 'alU' && !AL.id && e.target.value === 'porción') $$('#alModo button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === 'p'));
  if (id === 'alM' && UI.dia !== hoy()) $('#alH').value = COM[e.target.value].h;
  if (id === 'alN' && !AL.id && /energ[eé]tic|monster|red ?bull|\bscore\b/i.test(e.target.value)) $('#alE').checked = true;
  alTotal();
});
function alEscala() {
  const q = num($('#alQ').value), u = $('#alU').value, i = itemsDe(UI.dia).find(x => x.id === AL.id); if (!(q > 0) || !i) return;
  const g = w => w === 'g' || w === 'ml' ? 1 : (AL.a && AL.a.por.find(p => p[0] === w) || [0, null])[1], a = g(i.pu), b = g(u);
  AL.k = i.pu === u ? q / AL.base.q : i.gr != null && b ? q * b / i.gr : q / AL.base.q;
  for (const [k] of VAL) vAl(k).value = campo(AL.base.v[k] * AL.k);
}
$('#fAl').addEventListener('submit', alGuardar); $('#fCt').addEventListener('submit', ctGuardar);
$('#fMed').addEventListener('submit', e => {
  e.preventDefault(); const f = $('#mFecha').value, a = $('#mPeso'), b = $('#mCint'), p = num(a.value), c = num(b.value), E = $('#mErr'); E.textContent = ''; a.removeAttribute('aria-invalid'); b.removeAttribute('aria-invalid');
  if (!esFecha(f) || f > hoy()) { E.textContent = 'Revisa la fecha.'; return; }
  if (!a.value.trim() && !b.value.trim()) { E.textContent = 'Escribe tu peso o tu cintura.'; a.focus(); return; }
  if (a.value.trim() && !(p >= 35 && p <= 250)) { E.textContent = 'El peso tiene que estar entre 35 y 250 kg.'; a.setAttribute('aria-invalid', 'true'); a.focus(); return; }
  if (b.value.trim() && !(c >= 50 && c <= 200)) { E.textContent = 'La cintura tiene que estar entre 50 y 200 cm.'; b.setAttribute('aria-invalid', 'true'); b.focus(); return; }
  const u = pesos().filter(x => x.f < f).pop(); a.value = b.value = '';
  lote(() => { if (p > 0) ponD(f, 'peso', r1(p)); if (c > 0) ponD(f, 'cintura', r1(c)); });
  aviso(p > 0 && u && Math.abs(p - u.y) > 3 ? `Guardado, pero cambió ${sig(p - u.y, 1)} kg desde el último. Revisa que esté bien escrito.` : p > 0 && u ? `Guardado. Un día solo dice poco: mira la tendencia.` : 'Guardado.');
});
oye(RAIZ, 'change', e => { if (e.target.id === 'cuProx') ponR('control', esFecha(e.target.value) ? e.target.value : null); });
const LIM = {pEdad: ['edad', 18, 90], pTalla: ['talla', 130, 220], pPeso: ['peso', 40, 250]};
$('#fPlan').addEventListener('input', e => {
  const t = e.target, id = t.id;
  if (LIM[id]) { const [k, a, b] = LIM[id], v = num(t.value), ok = v >= a && v <= b; t.setAttribute('aria-invalid', String(!ok)); if (ok && r1(v) !== P.pf[k]) perfil({[k]: r1(v)}); }
  else if (id === 'pNom') { if (t.value.trim()) perfil({nombre: t.value.trim().slice(0, 60)}); }
  else if (id === 'pSexo') perfil({sexo: t.value}); else if (id === 'pDef') perfil({def: +t.value}); else if (id === 'pSueno') { if (/^\d\d:\d\d$/.test(t.value)) ponR('sueno', t.value); } else if (id === 'pNcom') ponR('ncom', +t.value);
});
$('#pOn').addEventListener('change', e => ponR('semana', {...P.sem, on: e.target.checked})); $('#pAmp').addEventListener('input', e => ponR('semana', {...P.sem, amp: +e.target.value}));
$('#fMetas').addEventListener('submit', e => e.preventDefault());
$('#fMetas').addEventListener('input', () => {
  const L = {kcal: [1000, 6000], p: [40, 400], c: [0, 900], f: [20, 300], sat: [2, 100], azO: [0, 200], azA: [0, 300]}, v = {}; let ok = true;
  for (const k in L) { const e = $('#k-' + k), x = num(e.value), b = x >= L[k][0] && x <= L[k][1]; e.setAttribute('aria-invalid', String(!b)); ok = ok && b; v[k] = r1(x); }
  if (ok && v.azA < v.azO) { ok = false; $('#k-azA').setAttribute('aria-invalid', 'true'); }
  if (ok) ponR('metas', v);
});
for (const q of ['#fResp', '#xResp']) $(q).addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const n = cargarRespaldo(JSON.parse(await f.text())); aviso(`Cargué ${n} ${n === 1 ? 'día' : 'días'} del respaldo.`); } catch (x) { aviso('Ese archivo no es un respaldo de esta app.'); }
});
$('#fAlta').addEventListener('submit', e => {
  e.preventDefault(); const E = $('#xErr'), g = (id, a, b, q, op) => { const el = $(id), v = num(el.value); el.removeAttribute('aria-invalid'); if (op && !el.value.trim()) return null; if (v >= a && v <= b) return r1(v); el.setAttribute('aria-invalid', 'true'); if (!E.textContent) { E.textContent = q; el.focus(); } return NaN; };
  E.textContent = ''; const ed = g('#xEdad', 18, 90, 'Escribe tu edad. Esta app es para mayores de 18.'), ta = g('#xTalla', 130, 220, 'Escribe tu estatura en centímetros, como 170.'), pe = g('#xPeso', 40, 250, 'Escribe tu peso en kilos.'), gr = g('#xGrasa', 3, 60, 'La grasa corporal va en porcentaje, como 22,5.', 1), ci = g('#xCint', 50, 200, 'Escribe tu cintura en centímetros.', 1);
  if (E.textContent) return;
  lote(() => { ponR('perfil', {nombre: $('#xNom').value.trim() || 'Mi registro', sexo: $('#xSexo').value, edad: ed, talla: ta, peso: pe, act: $('#xAct').value, def: 12}); ponR('semana', {d: ['pierna', 'pecho', 'espalda', 'pierna', 'pecho', 'descanso', 'descanso'], on: !!semAfuera(), amp: 40}); const c = {peso: pe}; if (gr) c.grasa = gr; if (ci) c.cintura = ci; ponM('ctrl', hoy(), c); });
  mostrar(); arriba();
});

/* ---------- arranque ---------- */
function ponTab() { for (const t of ['hoy', 'semana', 'cuerpo', 'plan']) $('#v-' + t).hidden = t !== UI.tab; pintar(); }
function deHash() { const t = location.hash.slice(1); if (['hoy', 'semana', 'cuerpo', 'plan'].includes(t) && t !== UI.tab) { UI.tab = t; ponTab(); arriba(); } else if (!t && UI.tab !== 'hoy') { UI.tab = 'hoy'; ponTab(); } }
function mostrar() { const p = !!R('perfil'); $('#carga').hidden = true; $('#alta').hidden = p; $('#app').hidden = !p; $('footer').hidden = false; if (p) ponTab(); }
function alLlegar() { mostrar(); }
function iniciar(h) {
  if (iniciar.ya) return; iniciar.ya = true;
  $('#bAntes').innerHTML = ic('izq'); $('#bDespues').innerHTML = ic('der'); $('#bCopiar').innerHTML = ic('copiar'); $('#lFoto').insertAdjacentHTML('beforeend', ic('foto')); $$('dialog .ib[data-cerrar]').forEach(b => { b.innerHTML = ic('x'); });
  $('#tabs').innerHTML = [['hoy', 'Hoy'], ['semana', 'Semana'], 0, ['cuerpo', 'Cuerpo'], ['plan', 'Plan']].map(x => x ? `<a href="#${x[0]}" data-tab="${x[0]}">${ic(x[0])}<span>${x[1]}</span></a>` : `<button id="mas" type="button" data-ac="agregar" aria-label="Agregar comida">${ic('mas')}</button>`).join('');
  $('#agCom').innerHTML = COMIDAS.map(c => `<option value="${c.id}">${c.a}</option>`).join(''); $('#alM').innerHTML = COMIDAS.map(c => `<option value="${c.id}">${c.n}</option>`).join('');
  $('#alV').innerHTML = VAL.map(([k, n]) => `<label class="fl" for="al-${k}">${n}<input id="al-${k}" type="text" inputmode="decimal" autocomplete="off"></label>`).join('');
  $('#alS').innerHTML = Object.entries(SELLO).map(([k, n]) => `<label class="pil"><input type="checkbox" id="alS-${k}" value="${k}">${OCT}${cap(n)}</label>`).join('');
  if (h && h.ui) for (const k of ['dia', 'sem', 'met', 'inf', 'rango']) if (h.ui[k]) UI[k] = h.ui[k];
  const t = EXT ? OP.pestana : location.hash.slice(1); if (['hoy', 'semana', 'cuerpo', 'plan'].includes(t)) UI.tab = t;
  cargarLocal(); if (MED) { mudarMedidas(); guardar(); }
  if (R('perfil')) mostrar();
  conectar(); prepararIA(); prepararBajar();
}
if (!EXT) oye(window, 'hashchange', deHash);
oye(window, 'storage', e => { if (!OP.almacen && e.key === K2 && e.newValue) deOtraVentana(e.newValue); });
oye(window, 'online', () => { if (Object.keys(S.pend).length) subirPronto(0); });
let ultHoy = hoy();
function nuevoDia() { const h = hoy(); if (h === ultHoy) return false; if (UI.dia === ultHoy) UI.dia = h; if (UI.sem === lunes(ultHoy)) UI.sem = lunes(h); ultHoy = h; ideaK = ''; UI.idea = null; $('#mFecha').value = ''; pintar(); avisarAfuera(); return true; }
const reloj = setInterval(nuevoDia, 30000);
oye(document, 'visibilitychange', () => { if (document.hidden) { if (Object.keys(S.pend).length) subirPronto(0); } else if (!nuevoDia() && !dlgAbierto()) { const a = RAIZ.activeElement; if (!a || !/INPUT|TEXTAREA|SELECT/.test(a.tagName)) pintar(); } });
/* los gráficos se dibujan al ancho disponible: si cambia, se vuelven a dibujar */
let anc = EXT ? 0 : innerWidth, rT = 0;
function alAncho(w) { if (!w || w === anc) return; const primera = !anc; anc = w; clearTimeout(rT); rT = setTimeout(() => { if (UI.tab === 'semana' || UI.tab === 'cuerpo') pintar(); }, primera ? 0 : 150); }
if (EXT) { const ro = new ResizeObserver(() => alAncho(EL.clientWidth)); ro.observe(EL); FIN.signal.addEventListener('abort', () => ro.disconnect()); } else oye(window, 'resize', () => alAncho(innerWidth));

/* ---------- partida de la extensión y lo que la otra app puede pedirle ---------- */
/* Un día en pocos números, para mostrarlo en la otra app. Es null mientras no haya perfil */
function resumenDia(f) {
  if (!P) return null;
  const its = itemsDe(f), t = totalDia(f), m = metas(f), x = notaDia(t, m, protComidas(its)), ok = t.n > 0 && completo(f);
  return {
    fecha: f, tipo: m.tipo, alimentos: its.length, completo: ok, frase: nb(frase(t, m, its, f)), nota: ok && !t.solo ? x.nota : null, notaPosible: x.max,
    kcal: r1(t.kcal), metaKcal: m.kcal, proteina: r1(t.p), metaProteina: m.p, minProteina: m.pLo, maxProteina: m.pHi, carbohidratos: r1(t.c), metaCarbohidratos: m.c, grasas: r1(t.f), metaGrasas: m.f,
    azucar: r1(t.az), topeAzucar: m.azO, saturadas: r1(t.sat), maxSaturadas: m.sat, fibra: r1(t.fib), metaFibra: m.fib, sodio: r1(t.na), cafeina: r1(t.caf), agua: diaM(f, 'agua') || 0
  };
}
let ultimoAviso = '', avT = 0;
function avisarAfuera() {
  if (typeof OP.alCambiar !== 'function') return;
  clearTimeout(avT); avT = setTimeout(() => { const r = resumenDia(hoy()), k = canon(r); if (k !== ultimoAviso) { ultimoAviso = k; pide('alCambiar', r); } }, 0);
}
const fechaDe = f => { if (f == null) return hoy(); if (!esFecha(f)) throw new TypeError('La fecha se escribe como 2026-12-31'); return f; };
const API = {
  /** El elemento que se pone en la otra app: contenedor.append(ingesta.el) */
  el: EL,
  get lista() { return !!P; },
  resumen: f => resumenDia(fechaDe(f)),
  ir(t) { if (!['hoy', 'semana', 'cuerpo', 'plan'].includes(t)) throw new TypeError('Las pestañas son hoy, semana, cuerpo y plan'); if (P) { irA(t); arriba(); } else UI.tab = t; },
  agregar(c) { if (!P || !EL.isConnected) return false; if (!dlgAbierto()) abrirAgregar(COM[c] ? c : undefined); return true; },
  medir(f, m = {}) { f = fechaDe(f); lote(() => { for (const k of ['peso', 'cintura']) if (k in m) ponD(f, k, +m[k] > 0 ? r1(m[k]) : null); }); },
  refrescar() { P = calcPlan(); ideaK = ''; if (P) { fijarMeta(hoy()); guardar(); subirPronto(); } pintar(); avisarAfuera(); },
  respaldo: () => copia(respaldo()),
  cargar: o => cargarRespaldo(typeof o === 'string' ? JSON.parse(o) : o),
  texto: f => P ? textoDia(fechaDe(f)) : '',
  informe(a, b) { if (!P) return null; b = fechaDe(b); a = a == null ? mas(b, -13) : fechaDe(a); return {nombre: `Informe de ingesta ${a} al ${b}.pdf`, pdf: pdfInforme(a, b), texto: textoInforme(a, b)}; },
  vestir(o) { vestir(o || {}); pintar(); },
  desmontar() { FIN.abort(); clearInterval(reloj); for (const t of [agT, ideaT, rT, avT, N.tm, N.lento]) clearTimeout(t); for (const d of $$('dialog[open]')) d.close(); N.lista = false; EL.remove(); }
};
/* datos que la otra app ya tiene: solo parten escritos en la primera pantalla */
{ const p = OP.perfil || {}; for (const [k, q] of Object.entries({nombre: '#xNom', edad: '#xEdad', talla: '#xTalla', peso: '#xPeso', grasa: '#xGrasa', cintura: '#xCint'})) if (p[k]) $(q).value = typeof p[k] === 'number' ? campo(p[k]) : String(p[k]); if (p.sexo === 'f') $('#xSexo').value = 'f'; }
iniciar({});
avisarAfuera();
return API;
}
/* ---------- solo los cálculos, sin pantalla: para usarlos desde el código de la otra app ---------- */
export { BASE, GRUPOS, COMIDAS, SELLO, ACT, TIPOS, PLATOS, NU, armarPlan, metasDia, notaDia, sumar, protComidas, tendencia, ritmo, gastoReal, revisar, interpretar, buscar, objetivoComida, sugerir, medida, frasePorcion };
