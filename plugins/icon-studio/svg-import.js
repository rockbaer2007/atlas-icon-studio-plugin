import { validateDrawing } from './drawing-core.js';

const identity = [1,0,0,1,0,0];
export function multiplyMatrix(a,b) {
  return [a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
}
export function parseTransform(text = '') {
  let result = identity, end = 0;
  for (const match of text.matchAll(/(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g)) {
    if (text.slice(end,match.index).trim()) throw new Error('Unsupported transform');
    const values = match[2].trim().split(/[\s,]+/).map(Number);
    if (values.some(n=>!Number.isFinite(n))) throw new Error('Invalid transform');
    const [x,y] = values; let next;
    switch(match[1]) {
      case 'matrix': if(values.length===6) next=values; break;
      case 'translate': if(values.length===1||values.length===2) next=[1,0,0,1,x,y??0]; break;
      case 'scale': if(values.length===1||values.length===2) next=[x,0,0,y??x,0,0]; break;
      case 'rotate': if(values.length===1||values.length===3) {
        const r=x*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
        next=[c,s,-s,c,0,0];
        if(values.length===3) next=multiplyMatrix(multiplyMatrix([1,0,0,1,y,values[2]],next),[1,0,0,1,-y,-values[2]]);
      } break;
      default: if(values.length===1) next=match[1]==='skewX'?[1,0,Math.tan(x*Math.PI/180),1,0,0]:[1,Math.tan(x*Math.PI/180),0,1,0,0];
    }
    if (!next || next.some(n=>!Number.isFinite(n))) throw new Error('Invalid transform');
    result=multiplyMatrix(result,next); end=match.index+match[0].length;
  }
  if(text.slice(end).trim()) throw new Error('Unsupported transform');
  return result;
}

function paint(value, fallback) {
  if(value==null) return fallback;
  if(value==='none') return 'none';
  if(value==='currentColor') return '#000000';
  if(/^#[\da-f]{6}$/i.test(value)) return value;
  if(/^#[\da-f]{3}$/i.test(value)) return '#'+[...value.slice(1)].map(c=>c+c).join('');
  const names={black:'#000000',white:'#ffffff',red:'#ff0000',green:'#008000',blue:'#0000ff',yellow:'#ffff00',gray:'#808080',grey:'#808080',orange:'#ffa500',purple:'#800080'};
  if(names[value.toLowerCase()]) return names[value.toLowerCase()];
  const rgb=value.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/);
  if(rgb&&rgb.slice(1).every(n=>Number(n)<=255)) return '#'+rgb.slice(1).map(n=>Number(n).toString(16).padStart(2,'0')).join('');
  throw new Error('Unsupported paint: '+value);
}

// Parse into a bounded data model. Never insert imported markup into the page.
export function importSvgDrawing(text, Parser = globalThis.DOMParser) {
  if(typeof text!=='string'||text.length>2*1024*1024) throw new Error('SVG too large');
  const doc=new Parser().parseFromString(text,'image/svg+xml'), root=doc.documentElement;
  if(root.localName!=='svg'||doc.querySelector('parsererror')||doc.doctype) throw new Error('Invalid SVG XML');
  // Validate the complete XML tree even if editable metadata is present.
  if([root,...root.querySelectorAll('*')].some(node=>['script','foreignObject','image','use','iframe','animate','set'].includes(node.localName)||[...node.attributes].some(a=>/^on/i.test(a.name)||/href$|^src$/i.test(a.name)||/url\s*\(/i.test(a.value))))throw new Error('Unsafe SVG content');
  const metadata=root.querySelector('metadata[id="atlas-drawing"]');
  if(metadata) {
    const saved=JSON.parse(metadata.textContent);
    if(saved.kind!=='atlas.drawing'||saved.schemaVersion!==1)throw new Error('Unsupported drawing metadata');
    return validateDrawing(saved.shapes);
  }
  const box=(root.getAttribute('viewBox')??`0 0 ${root.getAttribute('width')??24} ${root.getAttribute('height')??24}`).trim().split(/[\s,]+/).map(Number);
  if(box.length!==4||box.some(n=>!Number.isFinite(n))||box[2]<=0||box[3]<=0) throw new Error('Invalid viewBox');
  const scale=512/Math.max(box[2],box[3]);
  const fit=[scale,0,0,scale,(512-box[2]*scale)/2-box[0]*scale,(512-box[3]*scale)/2-box[1]*scale];
  const shapes=[];
  function visit(node,parentMatrix, inherited) {
    if(['title','desc','metadata'].includes(node.localName)) return;
    if(!['svg','g','path','rect','circle','ellipse','line','polyline','polygon','text'].includes(node.localName)) throw new Error('Unsupported element: '+node.localName);
    for(const attr of node.attributes) {
      if(/^on/i.test(attr.name)||/href$|^src$/i.test(attr.name)||/url\s*\(/i.test(attr.value)) throw new Error('External references/events are not supported');
      if(['style','class','filter','clip-path','mask','opacity','fill-opacity','stroke-opacity','fill-rule','stroke-dasharray'].includes(attr.name)) throw new Error('Unsupported SVG property: '+attr.name);
    }
    const matrix=multiplyMatrix(parentMatrix,parseTransform(node.getAttribute('transform')??''));
    const fill=paint(node.getAttribute('fill'),inherited.fill),stroke=paint(node.getAttribute('stroke'),inherited.stroke);
    const sw=Number(node.getAttribute('stroke-width')??inherited.strokeWidth);
    if(!Number.isFinite(sw)||sw<0||sw>32) throw new Error('Unsupported stroke width');
    if(node.localName==='svg'||node.localName==='g') {
      if(node!==root&&node.localName==='svg') throw new Error('Nested SVG is not supported');
      for(const child of node.children) visit(child,matrix,{fill,stroke,strokeWidth:sw});
      return;
    }
    const number=(key,fallback=0)=>{const n=Number(node.getAttribute(key)??fallback);if(!Number.isFinite(n))throw new Error('Invalid '+key);return n;};
    let d;
    if(node.localName==='path') d=node.getAttribute('d');
    else if(node.localName==='rect') {
      const x=number('x'),y=number('y'),w=number('width'),h=number('height');
      if(w<0||h<0||number('rx')||number('ry')) throw new Error('Rounded/negative rectangles are not supported');
      d=`M ${x} ${y} h ${w} v ${h} h ${-w} Z`;
    } else if(['ellipse','circle'].includes(node.localName)) {
      const x=number('cx'),y=number('cy'),rx=number(node.localName==='circle'?'r':'rx'),ry=number(node.localName==='circle'?'r':'ry');
      if(rx<0||ry<0)throw new Error('Invalid ellipse');
      d=`M ${x-rx} ${y} a ${rx} ${ry} 0 1 0 ${2*rx} 0 a ${rx} ${ry} 0 1 0 ${-2*rx} 0 Z`;
    } else if(node.localName==='line') d=`M ${number('x1')} ${number('y1')} L ${number('x2')} ${number('y2')}`;
    else if(['polyline','polygon'].includes(node.localName)) {
      const pts=(node.getAttribute('points')??'').trim().split(/[\s,]+/).map(Number);
      if(pts.length<4||pts.length%2||pts.some(n=>!Number.isFinite(n)))throw new Error('Invalid points');
      d='M '+pts.slice(0,2).join(' ')+' L '+pts.slice(2).join(' ')+(node.localName==='polygon'?' Z':'');
    } else {
      if(node.children.length||node.getAttribute('font-family')&&!['sans-serif'].includes(node.getAttribute('font-family')))throw new Error('Unsupported text/font');
      // Own text exports round-trip without a transform; arbitrary transformed text must be converted to paths externally.
      if(matrix.some((n,i)=>Math.abs(n-identity[i])>1e-8))throw new Error('Transformed text: convert text to paths first');
      shapes.push({id:`shape-${shapes.length+1}`,type:'text',x:number('x'),y:number('y'),fontSize:number('font-size',32),text:node.textContent,fill,stroke,strokeWidth:sw}); return;
    }
    if(!d)throw new Error('Empty path');
    shapes.push({id:`shape-${shapes.length+1}`,type:'path',x:0,y:0,d,fill:node.localName==='line'?'none':fill,stroke,strokeWidth:sw,matrix});
    if(shapes.length>5000)throw new Error('Too many shapes');
  }
  visit(root,fit,{fill:'#000000',stroke:'none',strokeWidth:1});
  if(!shapes.length)throw new Error('No supported shapes');
  return validateDrawing(shapes);
}
