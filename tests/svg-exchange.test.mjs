import test from 'node:test';
import assert from 'node:assert/strict';
import { DOMParser } from 'linkedom';
import { importSvgDrawing, parseTransform, multiplyMatrix } from '../plugins/icon-studio/svg-import.js';
import { serializeDrawingSvg, validateDrawing } from '../plugins/icon-studio/drawing-core.js';
import { createCollectionBackup, parseCollectionBackup, parseStudioBackup, createSvgSource, createIconsetSource } from '../plugins/icon-studio/iconset-core.js';

const shapes=[
  {id:'shape-1',type:'rect',x:32,y:48,width:160,height:100,fill:'#123456',stroke:'#abcdef',strokeWidth:4},
  {id:'shape-2',type:'ellipse',x:64,y:80,width:32,height:48,fill:'#ff0000',stroke:'none',strokeWidth:0},
  {id:'shape-3',type:'text',x:32,y:260,text:'Hallo < & " SVG',fontSize:32,fill:'#ffffff',stroke:'none',strokeWidth:0},
  {id:'shape-4',type:'path',x:3,y:4,d:'M 0 0 L 16 32',fill:'none',stroke:'#ffffff',strokeWidth:2},
];
test('own SVG exports reopen as identical editable shapes, colors and text',()=>{
  assert.deepEqual(importSvgDrawing(serializeDrawingSvg(shapes),DOMParser),shapes);
});
test('legacy monochrome icon scales into 512 drawing coordinates',()=>{
  const result=importSvgDrawing('<svg viewBox="0 0 24 24"><path d="M1 1h20v20H1z" fill="currentColor"/></svg>',DOMParser);
  assert.equal(result.length,1);assert.equal(result[0].fill,'#000000');assert.equal(result[0].matrix[0],512/24);
});
test('primitives, curves and group transforms are preserved as movable paths',()=>{
  const result=importSvgDrawing('<svg viewBox="0 0 512 512"><g fill="#f00" transform="translate(8 16)"><rect x="1" y="2" width="20" height="30"/><circle cx="50" cy="50" r="10"/><line x1="0" y1="0" x2="20" y2="30" stroke="blue"/><path d="M0 0 C10 10 20 20 30 0z"/><polygon points="0,0 10,10 20,0"/></g></svg>',DOMParser);
  assert.equal(result.length,5);assert.deepEqual(result[0].matrix,[1,0,0,1,8,16]);assert.equal(result[0].fill,'#ff0000');
  assert.equal(result[2].fill,'none');assert.equal(result[2].stroke,'#0000ff');
  assert.doesNotThrow(()=>serializeDrawingSvg(result));
});
test('unsafe or unsupported SVG is rejected with a concrete cause',()=>{
  for(const body of ['<script>alert(1)</script>','<image href="https://example.com/x"/>','<path onclick="bad()" d="M0 0"/>','<path style="fill:red" d="M0 0"/>','<path fill="url(#gradient)" d="M0 0"/>','<foreignObject/>']) {
    assert.throws(()=>importSvgDrawing(`<svg>${body}</svg>`,DOMParser));
  }
  assert.throws(()=>importSvgDrawing('<svg viewBox="0 0 0 0"><path d="M0 0"/></svg>',DOMParser));
  assert.throws(()=>importSvgDrawing('<svg><rect width="10" height="10" rx="2"/></svg>',DOMParser),/Rounded/);
});
test('drawing metadata never permits unsafe shape data or active XML',()=>{
  assert.throws(()=>importSvgDrawing(serializeDrawingSvg(shapes).replace('</svg>','<script/></svg>'),DOMParser));
  assert.throws(()=>validateDrawing([...shapes,shapes[0]]),/Invalid drawing/);
  assert.throws(()=>serializeDrawingSvg([{...shapes[3],matrix:['bad',0,0,1,0,0]}]));
});
test('full collection backup retains legacy icons, colored shapes and current workspace',()=>{
  const collection={old:{path:'M0 0H24V24Z',viewBox:'0 0 24 24'},graphic:{kind:'graphic',shapes}};
  const backup=createCollectionBackup(collection,{shapes,filename:'draft.svg'});
  assert.equal(backup.schemaVersion,2);assert.deepEqual(parseCollectionBackup(JSON.stringify(backup)),collection);
  assert.deepEqual(backup.workspace.shapes,shapes);
  assert.deepEqual(parseStudioBackup(JSON.stringify({...backup,drafts:{saved:backup.workspace}})).drafts.saved.shapes,shapes);
  assert.throws(()=>parseStudioBackup(JSON.stringify({...backup,workspace:{filename:'../bad.svg',shapes}})),/filename/);
  assert.equal(createSvgSource(collection.graphic,'graphic'),serializeDrawingSvg(shapes));
  assert.throws(()=>createIconsetSource(collection),/Colored graphics/);
  assert.doesNotThrow(()=>createIconsetSource({old:collection.old}));
});
test('matrix lists compose in SVG order and reject malformed transforms',()=>{
  assert.deepEqual(parseTransform('translate(8,16) scale(2)'),[2,0,0,2,8,16]);
  assert.deepEqual(multiplyMatrix([1,0,0,1,8,16],[2,0,0,2,0,0]),[2,0,0,2,8,16]);
  assert.throws(()=>parseTransform('translate(1) garbage'));
  assert.throws(()=>parseTransform('matrix(1 2)'));
});
