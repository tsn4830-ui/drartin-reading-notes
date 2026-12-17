/* Workbook for the displayed public rows. No form input, remote libraries or network calls. */
function AtlasXlsx(rows){
 'use strict';
 const encoder=new TextEncoder(),prefix='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const book='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
 const types='application/vnd.openxmlformats-officedocument.spreadsheetml.';
 const names=n=>n<=26?String.fromCharCode(64+n):names(Math.floor((n-1)/26))+names(1+(n-1)%26);
 const escape=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const data=rows.map((row,j)=>'<row r="'+(j+1)+'" ht="'+(j?20:55)+'" customHeight="1">'+row.map((v,i)=>{
  const addr=names(i+1)+(j+1),format=!j?1:typeof v==='number'?([3,8].includes(i)?3:[1,2,12,13,14,15,16,17].includes(i)?2:4):0;
  const c='<c r="'+addr+'" s="'+format+'"';
  return v==null?c+'/>':typeof v==='number'?c+'><v>'+v+'</v></c>':c+' t="inlineStr"><is><t>'+escape(v)+'</t></is></c>';
 }).join('')+'</row>').join('');
 const cols=rows[0].map((h,i)=>`<col min="${i+1}" max="${i+1}" width="${[23,24,25].includes(i)?60:i===0?14:i>25?29:20}" customWidth="1"/>`).join('');
 const relation=parts=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+parts.map(([kind,target],i)=>`<Relationship Id="rId${i+1}" Type="${rel}/${kind}" Target="${target}"/>`).join('')+'</Relationships>';
 const files={
  '[Content_Types].xml':`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${types}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${types}worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${types}styles+xml"/></Types>`,
  '_rels/.rels':relation([['officeDocument','xl/workbook.xml']]),
  'xl/workbook.xml':`<workbook xmlns="${book}" xmlns:r="${rel}"><sheets><sheet name="糖尿病照護資源" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  'xl/_rels/workbook.xml.rels':relation([['worksheet','worksheets/sheet1.xml'],['styles','styles.xml']]),
  'xl/styles.xml':`<styleSheet xmlns="${book}"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.000"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF17564E"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFill="1" applyFont="1" applyAlignment="1"><alignment vertical="center" horizontal="center" wrapText="1"/></xf><xf xfId="0" numFmtId="3" applyNumberFormat="1"/><xf xfId="0" numFmtId="164" applyNumberFormat="1"/><xf xfId="0" numFmtId="2" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
  'xl/worksheets/sheet1.xml':`<worksheet xmlns="${book}"><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${data}</sheetData><autoFilter ref="A1:${names(rows[0].length)}${rows.length}"/></worksheet>`
 };
 // ZIP stored entries. All paths are static ASCII, contents are UTF-8.
 const u16=x=>[x&255,(x>>>8)&255],u32=x=>[...u16(x),...u16(x>>>16)];
 let offset=0;
 const chunks=[],directory=[];
 for(const [path,xml]of Object.entries(files)){
  const name=encoder.encode(path),bytes=encoder.encode(prefix+xml);
  let crc=-1;
  for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^(crc&1?0xedb88320:0)}
  const fields=[...u16(20),...u16(0),...u16(0),...u16(0),...u16(33),...u32(~crc),...u32(bytes.length),...u32(bytes.length),...u16(name.length),0,0];
  const h=Uint8Array.from([...u32(0x04034b50),...fields,...name]);
  chunks.push(h,bytes);
  directory.push(...u32(0x02014b50),...u16(20),...fields,...Array(10).fill(0),...u32(offset),...name);
  offset+=h.length+bytes.length;
 }
 const n=Object.keys(files).length;
 return new Blob([...chunks,Uint8Array.from(directory),Uint8Array.from([...u32(0x06054b50),0,0,0,0,...u16(n),...u16(n),...u32(directory.length),...u32(offset),0,0])]);
}
