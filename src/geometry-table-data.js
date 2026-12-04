// Molecular geometry reference: electron domains (rows) by lone pairs (columns). Pure data: vectors are unit directions
// in a right-handed frame, bonds first, lone pairs second. Names follow the course (P14).
const S=0.8660254,H=0.5;
const TV=[[0.816,0.577,0],[-0.816,0.577,0],[0,-0.577,-0.816],[0,-0.577,0.816]];
const EQ=[[S,0,H],[-S,0,H],[0,0,-1]];
const AX=[[0,1,0],[0,-1,0]];
const OCT=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
export const GEOMETRY_ROWS=[
 {domains:2,electron:'ליניארית',cells:[{lp:0,name:'ליניארית',type:'AX₂',example:'CO₂',bonds:[[-1,0,0],[1,0,0]],lps:[]}]},
 {domains:3,electron:'מישורית משולשת',cells:[
  {lp:0,name:'מישורית משולשת',type:'AX₃',example:'BF₃',bonds:[[0,1,0],[-S,-H,0],[S,-H,0]],lps:[]},
  {lp:1,name:'מכופפת',type:'AX₂E',example:'SO₂',bonds:[[-S,-H,0],[S,-H,0]],lps:[[0,1,0]]}]},
 {domains:4,electron:'טטראדרית',cells:[
  {lp:0,name:'טטראדרית',type:'AX₄',example:'CH₄',bonds:TV,lps:[]},
  {lp:1,name:'פירמידה משולשת',type:'AX₃E',example:'NH₃',bonds:[TV[0],TV[2],TV[3]],lps:[TV[1]]},
  {lp:2,name:'מכופפת',type:'AX₂E₂',example:'H₂O',bonds:[TV[0],TV[1]],lps:[TV[2],TV[3]]}]},
 {domains:5,electron:'דו־פירמידה משולשת',cells:[
  {lp:0,name:'דו־פירמידה משולשת',type:'AX₅',example:'PCl₅',bonds:[...AX,...EQ],lps:[]},
  {lp:1,name:'נדנדה',type:'AX₄E',example:'SF₄',bonds:[...AX,EQ[1],EQ[2]],lps:[EQ[0]]},
  {lp:2,name:'צורת T',type:'AX₃E₂',example:'ClF₃',bonds:[...AX,EQ[0]],lps:[EQ[1],EQ[2]]},
  {lp:3,name:'ליניארית',type:'AX₂E₃',example:'XeF₂',bonds:AX,lps:EQ}]},
 {domains:6,electron:'אוקטהדרלית',cells:[
  {lp:0,name:'אוקטהדרלית',type:'AX₆',example:'SF₆',bonds:OCT,lps:[]},
  {lp:1,name:'פירמידה מרובעת',type:'AX₅E',example:'BrF₅',bonds:[OCT[0],OCT[1],OCT[2],OCT[4],OCT[5]],lps:[OCT[3]]},
  {lp:2,name:'מישורית מרובעת',type:'AX₄E₂',example:'XeF₄',bonds:[OCT[0],OCT[1],OCT[4],OCT[5]],lps:[OCT[2],OCT[3]]},
  {lp:3,name:'צורת T',type:'AX₃E₃',example:'',bonds:[OCT[0],OCT[1],OCT[4]],lps:[OCT[2],OCT[3],OCT[5]]},
  {lp:4,name:'ליניארית',type:'AX₂E₄',example:'',bonds:[OCT[0],OCT[1]],lps:[OCT[2],OCT[3],OCT[4],OCT[5]]}]},
];
