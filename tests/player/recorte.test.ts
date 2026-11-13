import { describe, expect, it } from 'vitest';
import { criarCameraOrbita, direcaoOlhar, type BloqueiaCamera } from '../../src/player/camera';
import {
  cortado,
  distanciaAtravessando,
  fechamento,
  mirarComRecorte,
  quantoCorta,
  type Recorte,
} from '../../src/player/recorte';

const chave = (x: number, y: number, z: number) => `${x},${y},${z}`;
function mundo(celulas: [number, number, number][]): BloqueiaCamera {
  const s = new Set(celulas.map((c) => chave(...c)));
  return (x, y, z) => s.has(chave(x, y, z));
}

/** Casinha 3x3 por dentro (paredes, piso e teto de 1 bloco) com o miolo em (0..2, 0..2, 0..2). */
function casinha(): [number, number, number][] {
  const c: [number, number, number][] = [];
  for (let x = -1; x <= 3; x++)
    for (let z = -1; z <= 3; z++)
      for (let y = -1; y <= 3; y++) {
        const borda = x === -1 || x === 3 || z === -1 || z === 3 || y === -1 || y === 3;
        if (borda) c.push([x, y, z]);
      }
  return c;
}

const R: Recorte = {
  camera: { x: 0, y: 2, z: -4 },
  foco: { x: 0, y: 2, z: 0 },
  piso: 0.4,
  forca: 1,
};

describe('recorte (esboço 022)', () => {
  it('corta o que fica entre a câmera e o ponto olhado, perto do eixo', () => {
    expect(cortado({ x: 0, y: 2, z: -2 }, R)).toBe(true);
    expect(cortado({ x: 0.6, y: 2, z: -2 }, R)).toBe(true);
    // longe do eixo, fica
    expect(cortado({ x: 2, y: 2, z: -2 }, R)).toBe(false);
    // atrás da câmera e depois do boneco, fica
    expect(cortado({ x: 0, y: 2, z: -5 }, R)).toBe(false);
    expect(cortado({ x: 0, y: 2, z: 1 }, R)).toBe(false);
    // encostado no boneco (margem), fica
    expect(cortado({ x: 0, y: 2, z: -0.3 }, R)).toBe(false);
  });

  it('desligado não corta nada; a beirada é suave', () => {
    expect(cortado({ x: 0, y: 2, z: -2 }, { ...R, forca: 0 })).toBe(false);
    const k = quantoCorta({ x: 0.68, y: 2, z: -2 }, R);
    expect(k).toBeGreaterThan(0);
    expect(k).toBeLessThan(1);
  });

  it('o chão debaixo dos pés nunca some visto de cima', () => {
    const r = { ...R, camera: { x: 0, y: 3, z: -4 }, foco: { x: 0, y: 0.6, z: 0 }, piso: 1.3 };
    expect(cortado({ x: 0, y: 1.2, z: -1.5 }, r, 1)).toBe(false);
    expect(cortado({ x: 0, y: 1.2, z: -1.5 }, r, 0)).toBe(true);
  });

  it('o raio do dedo passa pela parede recortada e pega o bloco de dentro', () => {
    // parede em z = -2, bloco alvo em z = 1 (depois do boneco)
    const existe = mundo([
      [0, 2, -2],
      [0, 2, 1],
    ]);
    const olhos = { x: 0.5, y: 2.5, z: 0.5 };
    const o = { x: 0.5, y: 2.5, z: -4 };
    const d = { x: 0, y: 0, z: 1 };
    const sem = mirarComRecorte(o, d, olhos, 5, existe, null);
    expect(sem && [sem.z, sem.normal.z]).toEqual([-2, -1]);
    const r = { ...R, camera: o, foco: { x: 0.5, y: 2.5, z: 0.5 } };
    const com = mirarComRecorte(o, d, olhos, 5, existe, r);
    expect(com && [com.z, com.normal.z]).toEqual([1, -1]);
  });

  it('dentro de bloco não há face: passa de bloco para bloco sem parar', () => {
    const existe = mundo([
      [0, 0, 0],
      [0, 0, 1],
      [0, 0, 3],
    ]);
    const a = mirarComRecorte(
      { x: 0.5, y: 0.5, z: 0.5 },
      { x: 0, y: 0, z: 1 },
      { x: 0.5, y: 0.5, z: 0.5 },
      6,
      existe,
      null,
    );
    expect(a && a.z).toBe(3);
  });

  it('fechamento: céu aberto 0, corredor um pouco, casinha com teto 1', () => {
    expect(fechamento({ x: 0.5, y: 1.6, z: 0.5 }, mundo([]))).toBe(0);
    const corredor: [number, number, number][] = [];
    for (let z = -5; z <= 5; z++) for (let y = 0; y <= 2; y++) corredor.push([-1, y, z], [1, y, z]);
    const c = fechamento({ x: 0.5, y: 1.6, z: 0.5 }, mundo(corredor));
    expect(c).toBeGreaterThan(0.2);
    expect(c).toBeLessThan(0.5);
    expect(fechamento({ x: 1.5, y: 1.6, z: 1.5 }, mundo(casinha()))).toBe(1);
  });

  it('atravessa uma parede fina, nunca uma grossa', () => {
    const fina = mundo([[0, 2, -2]]);
    const f = direcaoOlhar(0, 0);
    const pivo = { x: 0.5, y: 2.5, z: 0.5 };
    const livre = (b: BloqueiaCamera) => (p: { x: number; y: number; z: number }) =>
      !b(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z));
    expect(distanciaAtravessando(pivo, f, 3.8, livre(fina), fina)).toBeCloseTo(3.8, 5);
    const grossa: [number, number, number][] = [];
    for (let z = -10; z <= -2; z++) grossa.push([0, 2, z]);
    const g = mundo(grossa);
    expect(distanciaAtravessando(pivo, f, 3.8, livre(g), g)).toBe(0);
  });

  it('câmera do esboço na casinha: sobe, inclina, fica longe e acende o recorte', () => {
    const b = mundo(casinha());
    const hoje = criarCameraOrbita();
    const esboco = criarCameraOrbita(undefined, undefined, 'esboco');
    let rh = hoje.quadro({
      dt: 0,
      olhos: { x: 1.5, y: 1.62, z: 1.5 },
      yaw: 0,
      pitch: 0.3,
      bloqueia: b,
    });
    let re = rh;
    for (let i = 0; i < 120; i++) {
      const q = { dt: 1 / 60, olhos: { x: 1.5, y: 1.62, z: 1.5 }, yaw: 0, pitch: 0.3, bloqueia: b };
      rh = hoje.quadro(q);
      re = esboco.quadro(q);
    }
    expect(rh.distancia).toBeLessThan(1.5);
    expect(re.fechado).toBeGreaterThan(0.95);
    expect(re.pitchVisual).toBeGreaterThan(0.55);
    expect(re.distancia).toBeGreaterThan(2.8);
    expect(re.atravessando).toBe(true);
    expect(re.recorte).toBeGreaterThan(0.9);
    expect(re.opacidade).toBeLessThan(0.7);
    // a câmera fica numa célula livre (fora da casinha)
    const p = re.posicao;
    expect(b(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))).toBe(false);
    // de volta ao modo de hoje, tudo como antes
    esboco.definirModo('hoje');
    expect(esboco.pitchVisual(0.3)).toBe(0.3);
  });

  it('grua: parede grossa e baixa nas costas, a câmera sobe por cima dela', () => {
    // muro de 3 de altura e 6 de grossura logo atrás (z de -6 a -1), chão em y = -1
    const c: [number, number, number][] = [];
    for (let x = -4; x <= 4; x++)
      for (let z = -6; z <= -1; z++) for (let y = -1; y <= 2; y++) c.push([x, y, z]);
    for (let x = -4; x <= 4; x++) for (let z = 0; z <= 6; z++) c.push([x, -1, z]);
    const b = mundo(c);
    const hoje = criarCameraOrbita();
    const esboco = criarCameraOrbita(undefined, undefined, 'esboco');
    const q = { dt: 1 / 60, olhos: { x: 0.5, y: 1.62, z: 0.5 }, yaw: 0, pitch: 0.1, bloqueia: b };
    let rh = hoje.quadro(q);
    let re = esboco.quadro(q);
    for (let i = 0; i < 120; i++) {
      rh = hoje.quadro(q);
      re = esboco.quadro(q);
    }
    expect(rh.distancia).toBeLessThan(1.6);
    expect(re.distancia).toBeGreaterThan(2.2);
    expect(re.pitchVisual).toBeGreaterThan(0.25);
    expect(esboco.inclinacao()).toBeGreaterThan(0.15);
  });

  it('silhueta: a parede colada no boneco, na frente do corpo, some', () => {
    // câmera de lado (x negativo), boneco em x = 0; a parede em x = -0,8 fica perto do pivô
    const r: Recorte = {
      camera: { x: -3.5, y: 2.6, z: 0 },
      foco: { x: 0, y: 1.8, z: 0 },
      piso: 0.05,
      forca: 1,
      corpo: { pes: { x: 0, y: 0.15, z: 0 }, cabeca: { x: 0, y: 1.75, z: 0 } },
    };
    const p = { x: -0.8, y: 1.0, z: 0 };
    expect(cortado(p, { ...r, corpo: undefined })).toBe(false);
    expect(cortado(p, r)).toBe(true);
    // de lado do corpo (fora da silhueta) fica
    expect(cortado({ x: -0.8, y: 1.0, z: 1.2 }, r)).toBe(false);
  });

  it('sem afastar: a distância é a de hoje e o recorte acende com a parede perto', () => {
    const b = mundo(casinha());
    const hoje = criarCameraOrbita();
    const sem = criarCameraOrbita(undefined, undefined, 'sem-afastar');
    const q = { dt: 1 / 60, olhos: { x: 1.5, y: 1.62, z: 1.5 }, yaw: 0, pitch: 0.3, bloqueia: b };
    let rh = hoje.quadro(q);
    let rs = sem.quadro(q);
    for (let i = 0; i < 120; i++) {
      rh = hoje.quadro(q);
      rs = sem.quadro(q);
    }
    expect(rs.distancia).toBeCloseTo(rh.distancia, 6);
    expect(rs.posicao).toEqual(rh.posicao);
    expect(rs.pitchVisual).toBe(0.3);
    expect(rs.recorte).toBeGreaterThan(0.9);
    expect(sem.inclinacao()).toBe(0);
  });
});
