'use strict';
const forceData={"gravedad":{"title":"Gravedad","acts":"Masa y energía. También afecta a la luz.","range":"Sin un límite de alcance intrínseco.","carrier":"En relatividad general se describe mediante la geometría del espacio-tiempo. El gravitón es hipotético: no se ha detectado.","example":"Mantiene ligados planetas y estrellas. Aunque es muy débil entre partículas, en grandes cantidades de materia sus efectos se acumulan.","solar":"La gravedad comprime el interior del Sol y permite alcanzar las condiciones para la fusión."},"electromagnetismo":{"title":"Electromagnetismo","acts":"Carga eléctrica y campos electromagnéticos.","range":"Sin un límite de alcance intrínseco. La neutralidad y el apantallamiento pueden reducir mucho el efecto neto.","carrier":"Fotón, de masa en reposo nula.","example":"Hace posibles átomos, enlaces químicos, electricidad y magnetismo. Puede atraer o repeler según las cargas.","solar":"La repulsión eléctrica dificulta que dos protones se acerquen. La luz que sale del Sol es radiación electromagnética."},"fuerte":{"title":"Interacción fuerte","acts":"Carga de color de quarks y gluones. El color es una propiedad cuántica, no un color visible.","range":"Los quarks están confinados en hadrones. Entre protones y neutrones, la interacción nuclear residual actúa a distancias del orden de 10⁻¹⁵ m: una milbillonésima de metro, aproximadamente la escala de un protón.","carrier":"Gluones. La fuerza nuclear entre nucleones es un efecto residual, no una copia de la ley de Coulomb.","example":"Forma protones y neutrones y permite que existan núcleos ligados. Un neutrón sin carga eléctrica también participa en ella.","solar":"La interacción nuclear hace posible que los nucleones formen núcleos ligados, como los de helio."},"debil":{"title":"Interacción débil","acts":"Quarks y leptones. Puede transformar unas partículas en otras.","range":"Alrededor de 10⁻¹⁸ m para procesos mediados por W y Z: una trillonésima de metro, unas mil veces menos que un femtómetro.","carrier":"Bosones W⁺, W⁻ y Z, de gran masa. Esa masa está relacionada con su corto alcance.","example":"Interviene en la desintegración beta y en las interacciones de neutrinos. No se entiende solo como un empujón o un tirón.","solar":"En la cadena protón-protón, permite convertir un protón en neutrón: un paso necesario para formar deuterio y continuar la fusión."}};
function relativeForce(distance){if(!Number.isFinite(distance)||distance<=0)throw new Error('Distancia positiva requerida');return 1/(distance*distance);}
if(typeof module!=='undefined')module.exports={relativeForce,forceData};

function forceLabState(distance,mode='gravity'){
  const force=relativeForce(distance),repels=mode==='same';
  return {force,percent:100*force,left:350-45*distance,right:350+45*distance,repels,arrowLength:160*force};
}
if(typeof module!=='undefined')module.exports={relativeForce,forceData,forceLabState};
if(typeof document!=='undefined'){
  const buttons=[...document.querySelectorAll('[data-force]')],detail=document.getElementById('force-detail');
  function show(id){const f=forceData[id];buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.force===id)));detail.innerHTML='<h3>'+f.title+'</h3><dl>'+[['Sobre qué actúa',f.acts],['Alcance',f.range],['Descripción o mediador',f.carrier],['Una particularidad',f.example],['En el Sol',f.solar]].map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl>';}
  buttons.forEach(b=>b.addEventListener('click',()=>show(b.dataset.force)));show('gravedad');
  const slider=document.getElementById('force-distance'),scene=document.getElementById('force-scene'),chart=document.getElementById('force-distance-chart');
  const modes=[...document.querySelectorAll('[data-lab-mode]')];
  let mode='gravity';
  const decimal=(value,digits=1)=>value.toFixed(digits).replace('.',',');
  const plotX=d=>56+(d-1)*124,plotY=p=>198-p*1.65;
  const curve=Array.from({length:101},(_,index)=>{const d=1+index/25;return(index?'L':'M')+plotX(d).toFixed(2)+' '+plotY(100*relativeForce(d)).toFixed(2);}).join(' ');
  function renderScene(state,d){
    const labels=mode==='gravity'?['m₁','m₂']:mode==='opposite'?['+','−']:['+','+'];
    const length=state.arrowLength,direction=state.repels?-1:1;
    const arrow=(at,sign,y)=>{const tip=at+sign*length,head=Math.min(7,Math.max(2.2,length*.3)),base=tip-sign*head;return '<circle cx="'+at+'" cy="'+y+'" r="2" fill="#d8f681"/><line x1="'+at+'" y1="'+y+'" x2="'+base+'" y2="'+y+'" stroke="#d8f681" stroke-width="2"/><path d="M'+base+' '+(y-head*.55)+' L'+tip+' '+y+' L'+base+' '+(y+head*.55)+' Z" fill="#d8f681"/>';};
    scene.setAttribute('aria-label',(state.repels?'Dos cargas se repelen':'Dos cuerpos se atraen')+'. Separación '+decimal(d)+' veces la inicial. Intensidad '+decimal(state.percent)+' por ciento.');
    scene.innerHTML='<line x1="100" y1="100" x2="600" y2="100" stroke="#53686b" stroke-dasharray="3 6"/>'+arrow(state.left,direction,46)+arrow(state.right,-direction,72)+[state.left,state.right].map((at,index)=>'<circle cx="'+at+'" cy="100" r="23" fill="'+(index?'#293d59':'#364c3a')+'" stroke="'+(index?'#abc5f1':'#d8f681')+'" stroke-width="2"/><text x="'+at+'" y="106" text-anchor="middle" fill="#edf2e9" font-family="Georgia,serif" font-size="21">'+labels[index]+'</text>').join('')+'<path d="M'+state.left+' 139 v10 H'+state.right+' v-10" stroke="#8daba9" fill="none"/><text x="350" y="177" text-anchor="middle" fill="#b0beb8" font-family="Arial,sans-serif" font-size="17">Separación: '+decimal(d)+' r₀</text><text x="350" y="23" text-anchor="middle" fill="#d8f681" font-family="Arial,sans-serif" font-size="17">'+(state.repels?'Repulsión':'Atracción')+' · '+decimal(state.percent)+' % de la fuerza inicial</text>';
    document.getElementById('force-scene-caption').textContent='Las fuerzas sobre ambos cuerpos tienen la misma intensidad y sentidos opuestos. Las posiciones son ilustrativas: los cuerpos no están recorriendo una trayectoria.';
  }
  function renderChart(state,d){
    chart.innerHTML=[0,25,50,75,100].map(p=>'<line x1="56" y1="'+plotY(p)+'" x2="552" y2="'+plotY(p)+'" stroke="#344448"/><text x="44" y="'+(plotY(p)+5)+'" fill="#b0beb8" text-anchor="end" font-size="13">'+p+' %</text>').join('')+[1,2,3,4,5].map(value=>'<text x="'+plotX(value)+'" y="218" fill="#b0beb8" text-anchor="middle" font-size="13">'+value+'×</text>').join('')+'<path d="'+curve+'" stroke="#d8f681" stroke-width="3" fill="none"/><line x1="'+plotX(d)+'" y1="'+plotY(state.percent)+'" x2="'+plotX(d)+'" y2="198" stroke="#abc5f1" stroke-dasharray="4 5"/><circle cx="'+plotX(d)+'" cy="'+plotY(state.percent)+'" r="6" fill="#abc5f1" stroke="#0b1a23" stroke-width="2"/><text x="552" y="240" text-anchor="end" fill="#b0beb8" font-size="13">Separación respecto a la inicial</text>';
    chart.setAttribute('aria-label','La fuerza cae del cien al cuatro por ciento al aumentar la separación de una a cinco veces la inicial. Selección actual: '+decimal(state.percent)+' por ciento.');
  }
  function update(){
    const d=Number(slider.value),state=forceLabState(d,mode);
    document.getElementById('force-distance-label').textContent=decimal(d)+'×';
    slider.setAttribute('aria-valuetext',decimal(d)+' veces la separación inicial');
    document.getElementById('force-meter-fill').style.width=state.percent+'%';
    document.getElementById('distance-result').textContent='F(r) / F(r₀) = 1 / '+decimal(d)+'² = '+decimal(state.force,3)+'. Queda el '+decimal(state.percent)+' % de la fuerza inicial.';
    if(scene&&chart){renderScene(state,d);renderChart(state,d);}
  }
  slider.addEventListener('input',update);
  modes.forEach(button=>button.addEventListener('click',()=>{mode=button.dataset.labMode;modes.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));update();}));
  document.querySelectorAll('[data-distance]').forEach(button=>button.addEventListener('click',()=>{slider.value=button.dataset.distance;update();}));
  update();
}
