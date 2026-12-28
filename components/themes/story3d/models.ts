import * as T from "three";

type XYZ = [number, number, number];
type Profile = [number, number][];
const brass = "#cda35c";
const cream = "#fff4de";

// Repeated petals, leaves, buttons and architectural details share a draw call per joint.
export function buildModels(scene: T.Scene, variant: string) {
  const garden=variant==="melati";
  const safa=variant==="safa";
  const takdir=variant==="takdir";
  const velvet="#630f26", navy="#152443";
  const sphere = new T.SphereGeometry(1, 16, 12);
  const bead = new T.SphereGeometry(1, 6, 4);
  const box = new T.BoxGeometry();
  const batches = new Map<T.Group, Map<T.BufferGeometry, [T.Matrix4, string][]>>();
  const stone = takdir ? navy : safa ? "#fff1e2" : garden ? "#f4eed9" : "#c89764";
  const cloth = safa ? "#fffafd" : garden ? "#b5bfa1" : "#fff1da";
  const suit = takdir ? "#fffcf5" : safa ? "#19171c" : garden ? "#61644c" : "#46332d";
  const root = new T.Group();
  scene.add(root);
  function joint(parent:T.Group, x:number, y:number, z:number) {
    const group = new T.Group();
    group.position.set(x,y,z);
    parent.add(group);
    return group;
  }
  function piece(parent:T.Group, shape:T.BufferGeometry, color:string, xyz:XYZ, scale:XYZ, rot:XYZ=[0,0,0]) {
    const matrix = new T.Matrix4().compose(new T.Vector3(...xyz),
      new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(...scale));
    if (!batches.has(parent)) batches.set(parent,new Map());
    const group = batches.get(parent)!;
    if (!group.has(shape)) group.set(shape,[]);
    group.get(shape)!.push([matrix,color]);
  }
  function petal(parent:T.Group,color:string,at:XYZ,r:number) {
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3;
      piece(parent,bead,color,[at[0]+Math.cos(a)*r,at[1]+Math.sin(a)*r,at[2]],
        [r*1.35,r*.8,r*.68],[0,.43,a]);
    }
    piece(parent,bead,brass,[at[0],at[1],at[2]+r*.55],[r*.81,r*.81,r*.81]);
  }
  function bouquet(parent:T.Group,x:number,y:number,z:number,r:number) {
    const count = r < .18 ? 8 : 11;
    for(let i=0;i<count;i++){
      const a=i*2.4,d=Math.sqrt(i/count)*r;
      piece(parent,bead,i%2?"#596938":"#89955e",[x+Math.cos(a)*d,y+Math.sin(a)*d,z],
        [r*.64,r*.23,r*.32],[0,.42,a]);
      petal(parent,takdir ? [velvet,cream,navy,velvet][i%4] : safa ? ["#ed9fa9","#ffe7e8","#fff9ef"][i%3] : i%3?cream:garden?"#fffefd":"#ecac87",
        [x+Math.cos(a)*d,y+Math.sin(a)*d,z+r*.72-d*.45],r*.192);
    }
  }
  function fabric(parent:T.Group,color:string,depth:number,profile:Profile,fold=0) {
    const geo=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),96);
    const pos=geo.getAttribute("position");
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i);
      const gain=1+fold*Math.sin(16*Math.atan2(x,z));
      pos.setXYZ(i,x*gain,pos.getY(i),z*gain*depth);
    }
    geo.computeVertexNormals();
    piece(parent,geo,color,[0,0,0],[1,1,1]);
  }
  function figure(bride:boolean) {
    const side = bride === (safa || takdir) ? 1 : -1;
    const body=joint(root,side*(takdir ? .278 : .31),0,0);
    body.rotation.y=-side*.18;
    body.scale.setScalar(bride ? .933:1);
    const chest=joint(body,0,.96,0);
    const head=joint(chest,0,.69,0);
    const skin="#cf916a";
    const dark="#261c19";
    const fabricColor=bride?cloth:suit;
    fabric(chest,fabricColor,.69,[[-.15,.215],[0,.18],[.23,.209],[.4,.235],[.47,.213],[.51,.075],[.54,0]]);
    piece(chest,sphere,skin,[0,.54,0],[.072,.13,.074]);
    if(takdir && bride){
      piece(head,new T.SphereGeometry(1,32,24),skin,[0,.001,.086],[.112,.137,.092]);
    } else {
      piece(head,sphere,skin,[0,.001,.016],[.122,.161,.132]);
    }
    if(bride){
      fabric(body,cloth,.86,[[.008,.432],[.04,.435],[.2,.36],[.61,.246],[.84,.216],[1.04,.18]],.045);
      for(const h of [.035,.063]) fabric(body,cream,.86,[[h,.443-(h-.035)*.45],[h+.009,.441-(h-.035)*.45]],.045);
      piece(head,sphere,cloth,[0,.008,-.032],[.158,.188,.163]);
      fabric(head,cloth,.84,[[-.41,.24],[-.27,.207],[-.12,.155],[0,.152],[.125,.107]],takdir ? 0 : .026);
      if(takdir){
        for(const side of [-1,1]) for(let i=0;i<18;i++){
          const u=i/17;
          petal(body,brass,[side*(.191+.209*u),.93*(1-u)+.04,.115+u*.067],.0075);
        }
      }else{
        fabric(head,cloth,1.02,[[-.33,.179],[-.17,.166],[-.055,.158],[.006,.153]],.016);
        fabric(head,cream,1.02,[[.003,.154],[.009,.154]],.016);
      }
      for(let i=0;i<62;i++){
        const a=i*.1;
        const rim: XYZ = takdir
          ? [.106*Math.cos(a),.128*Math.sin(a),.127-.019*Math.sin(a)]
          : [.124*Math.cos(a),.137*Math.sin(a),.093-.02*Math.abs(Math.sin(a))];
        piece(head,bead,cream,rim,[.006,.006,.006]);
      }
      for(let i=0;i<9;i++)petal(head,cream, [-.13+i*.016,-.047+i*.023,.094],.009);
      for(let i=0;i<19;i++){
        const a=(i-9)*.143;
        petal(chest,cream,[.22*Math.sin(a),.244+.16*Math.abs(a),.162*Math.cos(a)],.007);
      }
      bouquet(chest,0,.095,.31,.105);
    } else if(takdir) {
      fabric(head,suit,1.07,[[.066,.148],[.17,.137],[.178,.128],[.179,0]]);
      fabric(head,brass,1.07,[[.066,.149],[.074,.149]]);
      fabric(body,suit,.72,[[.07,.218],[.13,.216],[.84,.224],[1.03,.186]],.018);
      for(const s of [-1,1]){
        piece(body,sphere,cream,[s*.115,.055,.034],[.098,.066,.164]);
        piece(head,sphere,skin,[s*.116,-.006,.006],[.019,.034,.024]);
        piece(chest,box,"#b38f58",[s*.097,.124,.177],[.124,.758,.024],[0,0,-s*.056]);
        for(let i=0;i<13;i++){
          const y=.465-i*.055;
          piece(chest,box,cream,[s*(.09+y*.056),y,.192],[.037,.037,.008],[0,0,Math.PI/4]);
          piece(chest,bead,"#785031",[s*(.09+y*.056),y,.2],[.011,.011,.007]);
        }
      }
    } else {
      piece(head,sphere,dark,[0,.073,-.041],[.136,.115,.15]);
      for(const s of [-1,1]){
        piece(head,sphere,dark,[s*.111,.047,-.025],[.024,.09,.085]);
        piece(head,sphere,skin,[s*.119,-.004,.006],[.021,.039,.025]);
        piece(body,sphere,suit,[s*.106,.47,0],[.106,.55,.117]);
        piece(body,sphere,dark,[s*.106,.056,.055],[.098,.055,.168]);
        piece(chest,box,cream,[s*.042,.392,.145],[.09,.229,.027],[0,0,-s*.34]);
        piece(chest,box,safa?"#363137":garden?"#7d8061":"#614a40",[s*.086,.301,.153],[.065,.381,.022],[0,0,-s*.39]);
      }
      piece(head,sphere,dark,[-.038,.136,.065],[.115,.061,.09],[0,0,.32]);
      piece(head,sphere,dark,[.081,.126,.051],[.061,.05,.081],[0,0,-.4]);
      piece(chest,box,cream,[0,.366,.145],[.111,.236,.029]);
      piece(chest,box,dark,[0,.362,.166],[.032,.223,.017]);
      piece(chest,box,dark,[0,.468,.17],[.038,.038,.024],[0,0,Math.PI/4]);
      for(let i=0;i<3;i++)piece(chest,bead,brass,[0,.096-i*.085,.144],[.012,.012,.009]);
      petal(chest,cream,[.148,.357,.176],.019);
    }
    for(const s of [-1,1]){
      piece(chest,sphere,fabricColor,[s*.233,.285,0],[.075,.194,.09],[0,0,s*.16]);
      piece(chest,sphere,fabricColor,[s*.17,.105,.117],[.065,.162,.069],[.48,0,-s*.82]);
      piece(chest,sphere,bride?cream:skin,[s*.054,.035,.205],[.076,.041,.042],[0,0,-s*.26]);
    }
    return {head,chest};
  }
  const people=[figure(true),figure(false)];
  if(takdir){
    for(let i=-32;i<=32;i++){
      const color=Math.abs(i)<8?cream:Math.abs(i)<14?velvet:navy;
      piece(root,sphere,color,[i*.155,1.9,-2.51],[.133,7,.138]);
    }
    for(const s of [-1,1]){
      for(let i=0;i<6;i++){
        const a=i*.28;
        bouquet(root,s*(.8+a*.45),.29+Math.sin(a)*.62,-1.57,.236);
      }
      for(const z of [-1.5,2,6]){
        for(let i=1;i<=4;i++){
          const y=2.36+i*.155;
          piece(root,box,brass,[s*(1.24-i*.16),y+.42,z],[.009,.86,.009]);
          piece(root,sphere,"#fff3bd",[s*(1.24-i*.16),y,z],[.046,.072,.046]);
        }
      }
    }
    piece(root,new T.TorusGeometry(1.2,.032,8,64),brass,[0,1.32,-1.78],[1,1,1]);
    for(let i=-5;i<=5;i++) bouquet(root,i*.197,2.51-i*i*.018,-1.65,.222);
  }
  const doors:T.Group[]=[];
  const curtains:T.Group[]=[];
  for(const s of [-1,1]){
    if(safa){
      const table=joint(root,s*2.06,0,.65);
      fabric(table,"#ffefe8",1,[[.02,.64],[.68,.56],[.72,.58],[.73,0]],.025);
      bouquet(table,0,1.02,0,.24);
      piece(table,sphere,brass,[0,.84,0],[.093,.15,.093]);
      for(const side of [-1,1]){
        piece(table,sphere,cream,[side*.36,.748,0],[.143,.015,.143]);
        piece(table,sphere,brass,[side*.78,.81,0],[.223,.277,.05],[0,Math.PI/2,0]);
        piece(table,sphere,cream,[side*.76,.81,0],[.215,.268,.054],[0,Math.PI/2,0]);
        piece(table,box,cream,[side*.64,.43,0],[.39,.09,.42]);
        for(const dz of [-.16,.16])for(const dx of [-.14,.14])
          piece(table,box,brass,[side*.64+dx,.2,dz],[.025,.4,.025]);
      }
    }
    const leaf=joint(root,s*1.25,0,6);
    if(garden || takdir){
      curtains.push(leaf);
      for(let j=0;j<13;j++){
        const u=j/12;
        const shape=new T.CatmullRomCurve3([
          new T.Vector3(-s*u*1.24,3.47,.05),
          new T.Vector3(-s*u*.82,2.28,.14),
          new T.Vector3(-s*u*.24,1.28,.03),
          new T.Vector3(-s*u*.61,0,.21),
        ]);
        const drape=takdir ? (j<7?navy:j===7?brass:velvet) : (j%2?cream:cloth);
        piece(leaf,new T.TubeGeometry(shape,20,.096,10),drape,[0,0,0],[1,1,1]);
      }
      bouquet(leaf,-s*.13,1.28,.18,.19);
    }else{
      doors.push(leaf);
      piece(leaf,box,"#613623",[-s*.625,1.68,0],[1.25,3.36,.11]);
      for(const y of [.87,2.46]){
        for(const [w,h,d,c] of [[1.06,1.46,.06,brass],[1,1.4,.072,"#75442c"],[.91,1.31,.08,"#532f21"]] as const)
          piece(leaf,box,c,[-s*.625,y,d],[w,h,.024]);
        for(let i=0;i<2;i++)piece(leaf,box,brass,[-s*.625,y,.111],[.56,.56,.018],[0,0,i*Math.PI/4]);
        piece(leaf,box,"#593420",[-s*.625,y,.125],[.43,.43,.02],[0,0,Math.PI/4]);
        petal(leaf,brass,[-s*.625,y,.148],.073);
      }
      piece(leaf,sphere,brass,[-s*1.106,1.56,.14],[.068,.068,.084]);
    }
    for(const z of [-2,2,6]){
      piece(root,box,stone,[s*1.42,1.72,z],[.34,3.44,.37]);
      for(const y of [.12,.3,2.96,3.22,3.37])
        piece(root,box,y===3.22?stone:brass,[s*1.42,y,z],[.47,.085,.5]);
      bouquet(root,s*1.4,.54,z+.2,.4);
    }
    for(let i=0;i<12;i++){
      const z=i-2;
      const x=s*1.04;
      piece(root,box,brass,[x,.2,z],[.035,.4,.035]);
      piece(root,sphere,"#fff6be",[x,.42,z],[.065,.12,.065]);
      bouquet(root,x,.109,z,.154);
    }
    piece(root,box,brass,[s*.8,0,3],[.02,.02,18]);
  }
  for(const z of [-2,2,6]){
    if(safa || takdir){
      const curve=new T.TorusGeometry(1.41,.106,10,56,Math.PI);
      piece(root,curve,stone,[0,2.03,z],[1,1,1]);
      for(let i=0;i<=18;i++){
        const a=i*Math.PI/18;
        bouquet(root,1.41*Math.cos(a),2.03+1.41*Math.sin(a),z+.17,.174);
      }
      continue;
    }
    piece(root,box,stone,[0,3.55,z],[3.2,.47,.4]);
    for(let i=-6;i<=6;i++)bouquet(root,i*.242,3.42-.013*i*i,z+.23,.247);
  }
  piece(root,box,takdir?navy:safa?"#92a268":garden?"#798559":"#d3ac80",[0,-.052,3],[24,.08,22]);
  piece(root,box,takdir?cream:safa?"#fff3e5":garden?"#b6c392":"#f0d6b0",[0,-.015,3],[1.72,.03,18]);
  const material=new T.MeshStandardMaterial({roughness:.74,side:T.DoubleSide});
  for(const [parent,group] of batches)for(const [shape,instances] of group){
    const mesh=new T.InstancedMesh(shape,material,instances.length);
    instances.forEach(([matrix,color],i)=>{
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,new T.Color(color));
    });
    parent.add(mesh);
  }
  return {people,doors,curtains};
}
