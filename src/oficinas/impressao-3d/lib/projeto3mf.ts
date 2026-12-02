/**
 * Gera um projeto .3MF que o ElegooSlicer/OrcaSlicer abre com a peça e os ajustes de impressão.
 * Os ajustes vão como configuração do objeto (Metadata/model_settings.config), por cima da
 * predefinição escolhida lá — como quando se usa "Processo › Objetos" no próprio fatiador.
 */

const TABELA = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(b: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = TABELA[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** ZIP sem compressão (método "store"): suficiente para 3MF e sem dependências */
export function zipStore(arquivos: { nome: string; dados: Uint8Array }[]): Uint8Array {
  const enc = new TextEncoder();
  const partes: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const a of arquivos) {
    const nome = enc.encode(a.nome);
    const crc = crc32(a.dados);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, a.dados.length, true);
    local.setUint32(22, a.dados.length, true);
    local.setUint16(26, nome.length, true);
    partes.push(new Uint8Array(local.buffer), nome, a.dados);
    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true);
    cd.setUint16(4, 20, true);
    cd.setUint16(6, 20, true);
    cd.setUint32(16, crc, true);
    cd.setUint32(20, a.dados.length, true);
    cd.setUint32(24, a.dados.length, true);
    cd.setUint16(28, nome.length, true);
    cd.setUint32(42, offset, true);
    central.push(new Uint8Array(cd.buffer), nome);
    offset += 30 + nome.length + a.dados.length;
  }
  const tamCentral = central.reduce((s, p) => s + p.length, 0);
  const fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true);
  fim.setUint16(8, arquivos.length, true);
  fim.setUint16(10, arquivos.length, true);
  fim.setUint32(12, tamCentral, true);
  fim.setUint32(16, offset, true);
  const tudo = [...partes, ...central, new Uint8Array(fim.buffer)];
  const out = new Uint8Array(tudo.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of tudo) out.set(p, o), (o += p.length);
  return out;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/**
 * @param malha triângulos soltos em mm, com a origem no centro da mesa e z ≥ 0
 * @param ajustes chaves de configuração do OrcaSlicer (ex.: wall_loops: '2')
 */
export function gerar3mf(malha: ArrayLike<number>, nome: string, ajustes: Record<string, string>): Uint8Array {
  // Junta vértices repetidos: a malha precisa ser fechada para o fatiador
  const indice = new Map<string, number>();
  const verts: string[] = [];
  const tris: string[] = [];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < malha.length; i += 3) {
    minX = Math.min(minX, malha[i]); maxX = Math.max(maxX, malha[i]);
    minY = Math.min(minY, malha[i + 1]); maxY = Math.max(maxY, malha[i + 1]);
  }
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const v = (i: number) => {
    const x = (malha[i] - cx).toFixed(4), y = (malha[i + 1] - cy).toFixed(4), z = malha[i + 2].toFixed(4);
    const k = `${x} ${y} ${z}`;
    let id = indice.get(k);
    if (id === undefined) {
      id = verts.length;
      indice.set(k, id);
      verts.push(`<vertex x="${x}" y="${y}" z="${z}"/>`);
    }
    return id;
  };
  for (let i = 0; i + 8 < malha.length; i += 9) {
    const a = v(i), b = v(i + 3), c = v(i + 6);
    if (a !== b && b !== c && a !== c) tris.push(`<triangle v1="${a}" v2="${b}" v3="${c}"/>`);
  }
  const tx = (cx + 128).toFixed(3), ty = (cy + 128).toFixed(3);
  const modelo = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="pt-BR" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021">
 <metadata name="Application">ElegooSlicer-1.3.2.9</metadata>
 <metadata name="BambuStudio:3mfVersion">1</metadata>
 <metadata name="Title">${esc(nome)}</metadata>
 <resources>
  <object id="1" type="model">
   <mesh>
    <vertices>${verts.join('')}</vertices>
    <triangles>${tris.join('')}</triangles>
   </mesh>
  </object>
  <object id="2" type="model">
   <components><component objectid="1" transform="1 0 0 0 1 0 0 0 1 0 0 0"/></components>
  </object>
 </resources>
 <build>
  <item objectid="2" transform="1 0 0 0 1 0 0 0 1 ${tx} ${ty} 0" printable="1"/>
 </build>
</model>`;
  const config = `<?xml version="1.0" encoding="UTF-8"?>
<config>
  <object id="2">
    <metadata key="name" value="${esc(nome)}"/>
    <metadata key="extruder" value="1"/>
${Object.entries(ajustes).map(([k, val]) => `    <metadata key="${k}" value="${esc(val)}"/>`).join('\n')}
    <part id="1" subtype="normal_part">
      <metadata key="name" value="${esc(nome)}"/>
      <metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>
    </part>
  </object>
</config>`;
  const enc = new TextEncoder();
  return zipStore([
    { nome: '[Content_Types].xml', dados: enc.encode('<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>\n</Types>') },
    { nome: '_rels/.rels', dados: enc.encode('<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n <Relationship Target="/3D/3dmodel.model" Id="rel-1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>\n</Relationships>') },
    { nome: '3D/3dmodel.model', dados: enc.encode(modelo) },
    { nome: 'Metadata/model_settings.config', dados: enc.encode(config) },
  ]);
}
