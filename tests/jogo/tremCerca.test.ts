import { describe, expect, it } from 'vitest';
import {
  CERCA_TREM,
  VOLTA_TREM,
  cercaDoTrem,
  lugarNoTrem,
  seguraCameraNaCerca,
  seguraCameraNoTunel,
  tunelDoTrem,
} from '../../src/jogo/tremBaile';
import {
  ALTURA_PIVO,
  ALTURA_PIVO_TOQUE,
  PITCH_CIMA,
  ZOOM_MAXIMO,
  ZOOM_PADRAO,
  ZOOM_PADRAO_TOQUE,
  criarCameraOrbita,
  opacidadeBoneco,
  type BloqueiaCamera,
} from '../../src/player/camera';
import { ALTURA_OLHOS } from '../../src/player/fisica';
import { planoDoBaile } from '../../src/world/noiteFantasias';

/**
 * Spec 027 (parte 3, T37; o portão visual da T34): a bordo do trem, a cerquinha do laço nunca
 * passa na frente da cabeça da criança. A foto `computador/a-bordo-sentada-dia` mostrava as tábuas
 * da cerca da estação cruzando a cabeça: olhando para cima, a câmera ficava baixa, do outro lado
 * da cerca. Agora a cerca segura a câmera a bordo (`seguraCameraNaCerca`): ela para antes da cerca
 * ou passa por cima.
 */
const RELEVO = { altura: () => 70, nivelMar: 62 };
const trem = planoDoBaile(1337, RELEVO).passeios.trem;
const Y = trem.trilho.y;
const t = tunelDoTrem(trem);
const CERCA = cercaDoTrem(trem);
/** O alto da cerca com a bolinha laranja do poste. */
const TOPO = Y + CERCA_TREM.altura + 0.08;

/** A linha de C até H corta alguma tábua da cerca abaixo do alto dela? */
function cortaCerca(c: { x: number; y: number; z: number }, h: { x: number; y: number; z: number }): boolean {
  for (const { a, b } of CERCA) {
    // interseção de C→H com o pedaço a→b (no chão), com a grossura da tábua
    const dx = h.x - c.x;
    const dz = h.z - c.z;
    const ex = b[0] - a[0];
    const ez = b[1] - a[1];
    const den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-9) continue;
    const s = ((a[0] - c.x) * ez - (a[1] - c.z) * ex) / den;
    const u = ((a[0] - c.x) * dz - (a[1] - c.z) * dx) / den;
    if (s <= 0 || s >= 1 || u < -0.02 || u > 1.02) continue;
    if (c.y + (h.y - c.y) * s < TOPO) return true;
  }
  return false;
}

const chao: BloqueiaCamera = (_x, y) => y < Y;
const semCerca: BloqueiaCamera = (x, y, z) => chao(x, y, z) || seguraCameraNoTunel(trem, x, y, z);
const comCerca: BloqueiaCamera = (x, y, z) => semCerca(x, y, z) || seguraCameraNaCerca(trem, x, y, z);

/** Quantas vezes a cerca passa na frente da cabeça, a bordo, parado na estação e na volta. */
function medir(
  bloqueia: BloqueiaCamera,
  pitches = [PITCH_CIMA, -0.8, -0.5, -0.25, 0, 0.3],
): { vistas: number; cortes: number; exemplo: string; perto: number; quadros: number } {
  let vistas = 0;
  let cortes = 0;
  let exemplo = '';
  /** Os quadros com a câmera perto a ponto de deixar o boneco meio transparente. */
  let perto = 0;
  let quadros = 0;
  const vez = 40;
  for (const [alturaPivo, zoom] of [
    [ALTURA_PIVO, ZOOM_PADRAO],
    [ALTURA_PIVO, ZOOM_MAXIMO],
    [ALTURA_PIVO_TOQUE, ZOOM_PADRAO_TOQUE],
  ])
    for (let k = 0; k < 16; k++) {
      const yaw = (k / 16) * Math.PI * 2;
      for (const pitch of pitches)
        for (const i of [0, 2, 4, 6, 8]) {
          const orbita = criarCameraOrbita(zoom, alturaPivo);
          // parada na estação (antes da partida) e a volta inteira, a 10 quadros por segundo
          for (let tt = vez - 2; tt <= vez + VOLTA_TREM; tt += 0.1) {
            const l = lugarNoTrem(trem, i, tt, vez);
            const r = orbita.quadro({ dt: 0.1, olhos: { x: l.x, y: l.y + ALTURA_OLHOS, z: l.z }, yaw, pitch, bloqueia });
            // (o primeiro segundo é a câmera chegando)
            if (tt < vez - 1) continue;
            quadros++;
            if (opacidadeBoneco(r.distancia) < 1) perto++;
            for (const dy of [1.0, 1.25, 1.45]) {
              vistas++;
              if (cortaCerca(r.posicao, { x: l.x, y: l.y + dy, z: l.z })) {
                cortes++;
                exemplo ||= `lugar ${i} t ${(tt - vez).toFixed(1)} yaw ${yaw.toFixed(2)} pitch ${pitch} zoom ${zoom}`;
              }
            }
          }
        }
    }
  return { vistas, cortes, exemplo, perto, quadros };
}

describe('spec 027 (T37): a cerca do laço e a câmera a bordo', () => {
  it('as células da cerca seguram até o alto dela; acima, longe e no túnel, não', () => {
    // cada ponto das tábuas e dos postes (de fora e de dentro) cai numa célula que segura
    for (const { a, b } of CERCA)
      for (const f of [0, 0.25, 0.5, 0.75, 1])
        for (const h of [0.05, 0.32, 0.64, CERCA_TREM.altura - 0.01]) {
          const x = a[0] + (b[0] - a[0]) * f;
          const z = a[1] + (b[1] - a[1]) * f;
          expect(seguraCameraNaCerca(trem, Math.floor(x), Math.floor(Y + h), Math.floor(z)), `${x},${z}`).toBe(true);
        }
    // acima da cerca, nada segura; no meio do trilho e no miolo do laço, também não
    const { cx, cz, raio } = trem.trilho;
    for (let x = Math.floor(cx) - 3; x <= Math.floor(cx) + 3; x++) {
      expect(seguraCameraNaCerca(trem, x, Math.floor(Y) + 1, Math.floor(cz - raio - CERCA_TREM.afastada))).toBe(false);
      expect(seguraCameraNaCerca(trem, x, Math.floor(Y), Math.floor(cz - raio))).toBe(false);
      expect(seguraCameraNaCerca(trem, x, Math.floor(Y), Math.floor(cz))).toBe(false);
    }
    // no túnel não há cerca (as paredes dele é que seguram)
    for (let x = Math.ceil(t.x0); x < Math.floor(t.x1); x++)
      for (const s of [-1, 1])
        expect(seguraCameraNaCerca(trem, x, Math.floor(Y), Math.floor(t.z + s * CERCA_TREM.afastada))).toBe(false);
  });

  it('a bordo, em qualquer rumo, inclinação e distância, a cerca nunca passa na frente da cabeça', () => {
    const com = medir(comCerca);
    const sem = medir(semCerca);
    const pc = (m: { perto: number; quadros: number }) => ((100 * m.perto) / m.quadros).toFixed(1);
    console.log(
      `CERCA a bordo: ${com.cortes} de ${com.vistas} com a cerca segurando; ${sem.cortes} sem (ex.: ${sem.exemplo}); ` +
        `boneco meio transparente em ${pc(com)} % dos quadros (eram ${pc(sem)} %)`,
    );
    // no olhar de sempre (reto ou um tico para baixo) a câmera fica onde estava: o boneco não fica
    // transparente mais vezes; só olhando bem para cima ela chega mais perto, em vez da cerca
    for (const p of [-0.5, -0.25, 0, 0.3]) {
      const a = medir(comCerca, [p]);
      const b = medir(semCerca, [p]);
      console.log(`CERCA pitch ${p}: meio transparente em ${pc(a)} % (eram ${pc(b)} %)`);
      // (uns poucos quadros com a câmera rente à cerca, nunca mais que 1 em mil)
      if (p >= -0.25) expect(a.perto - b.perto, `pitch ${p}`).toBeLessThanOrEqual(a.quadros / 1000);
    }
    expect(com.vistas).toBeGreaterThan(100_000);
    // (o teste pega o defeito: sem a cerca segurando a câmera, ela cortava a cabeça)
    expect(sem.cortes).toBeGreaterThan(100);
    expect(com.cortes, com.exemplo).toBe(0);
  });
});
