// From repo root: node src/stormwalker/pack-remains.cjs (ImageMagick).
// Cut each independent drawing to its silhouette and bake at native display size.
const {execFileSync}=require('node:child_process');
const convert=(args,input)=>execFileSync('convert',args,{input,maxBuffer:10000000});
const sheets={
  remains:[['dormant-seated',184],['dormant-kneeling',94],['dormant-stump',156],['dormant-curled',162],
           ['wreck-supine',204],['wreck-prone',177],['wreck-hollow',142],['wreck-split',278]],
  fragments:[['relic-chest',64],['relic-arm',106],['relic-skull',75],['relic-leg',94],
             ['relic-claw',96],['relic-beak',95],['relic-spine',86],['relic-foot',72]]
};
for(const [sheet,items] of Object.entries(sheets)){
  const path=__dirname+'/'+sheet+'.webp';
  for(const [i,[name,width]] of items.entries()){
    const x=Math.round(i%4*443.5),y=i<4?0:444;
    const left=sheet==='remains'&&i===7?1320:x;
    const crop=(Math.round((i%4+1)*443.5)-left)+'x443+'+left+'+'+y;
    const data=convert([path,'-crop',crop,'+repage','-depth','8','rgba:-']);
    // The pale neutral matte extends into the empty eye sockets and between fingers.
    for(let j=0;j<data.length;j+=4){
      const low=Math.min(data[j],data[j+1],data[j+2]);
      data[j+3]=Math.max(0,Math.min(255,(212-low)*5));
    }
    convert(['-size',crop.split('+')[0],'-depth','8','rgba:-','-trim','+repage',
      '-filter','Lanczos','-resize',width+'x','-strip','-define','png:exclude-chunk=date,time',
      'PNG32:games/stormwalker/forest/grove/'+name+'.png'],data);
  }
}
