import { MaterialPluginBase } from '@babylonjs/core/Materials/materialPluginBase';
import type { Material } from '@babylonjs/core/Materials/material';
import {
  BORDA_RECORTE,
  COSTAS_PERTO,
  FOLGA_CORPO,
  RAIO_CORPO,
  MARGEM_RECORTE,
  RAIO_RECORTE,
  RAIO_RECORTE_MINIMO,
} from '../player/recorte';

/**
 * Esboço 022 (`?esboco=camera`): o recorte no desenho. Entre a câmera e o boneco, o cone de
 * `src/player/recorte.ts` some (pontilhado na beirada, Bayer 4×4 na tela); o chão debaixo dos
 * pés fica. Perto da câmera, no material sólido, a face vista de costas não é desenhada (a
 * câmera passando por uma parede não vê o avesso dos blocos). Desligado (força 0) é um `if` só.
 */
export const estadoRecorte = {
  camera: [0, 0, 0] as [number, number, number],
  foco: [0, 0, 0] as [number, number, number],
  piso: 0,
  forca: 0,
  pes: [0, 0, 0] as [number, number, number],
  cabeca: [0, 0, 0] as [number, number, number],
};

const f = (n: number) => n.toFixed(4);

export class PluginRecorte extends MaterialPluginBase {
  private readonly costas: boolean;

  constructor(material: Material, opcoes: { costas?: boolean } = {}) {
    super(material, 'Recorte', 220, { RECORTE: false });
    this.costas = !!opcoes.costas;
    this._enable(true);
  }

  override getClassName(): string {
    return 'PluginRecorte';
  }

  override isCompatible(): boolean {
    return true;
  }

  override prepareDefines(defines: Record<string, unknown>): void {
    defines['RECORTE'] = true;
  }

  override getUniforms() {
    return {
      ubo: [
        { name: 'recCam', size: 3, type: 'vec3' },
        { name: 'recFoco', size: 3, type: 'vec3' },
        { name: 'recPar', size: 4, type: 'vec4' },
        { name: 'recPes', size: 3, type: 'vec3' },
        { name: 'recCabeca', size: 3, type: 'vec3' },
      ],
      fragment:
        'uniform vec3 recCam;\nuniform vec3 recFoco;\nuniform vec4 recPar;\nuniform vec3 recPes;\nuniform vec3 recCabeca;',
    };
  }

  override bindForSubMesh(uniformBuffer: {
    updateFloat3(nome: string, x: number, y: number, z: number): void;
    updateFloat4(nome: string, x: number, y: number, z: number, w: number): void;
  }): void {
    const e = estadoRecorte;
    uniformBuffer.updateFloat3('recCam', ...e.camera);
    uniformBuffer.updateFloat3('recFoco', ...e.foco);
    uniformBuffer.updateFloat4('recPar', e.forca, e.piso, this.costas ? 1 : 0, 0);
    uniformBuffer.updateFloat3('recPes', ...e.pes);
    uniformBuffer.updateFloat3('recCabeca', ...e.cabeca);
  }

  override getCustomCode(shaderType: string): Record<string, string> | null {
    if (shaderType !== 'fragment') return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `
        float bayer2Rec(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
        float bayer4Rec(vec2 a) { return bayer2Rec(0.5 * a) * 0.25 + bayer2Rec(a); }
      `,
      CUSTOM_FRAGMENT_MAIN_BEGIN: `
        #ifdef RECORTE
        if (recPar.x > 0.0) {
          vec3 dR = vPositionW - recCam;
          #ifdef NORMAL
          vec3 nR = normalize(vNormalW);
          #else
          vec3 nR = vec3(0.0);
          #endif
          // a câmera passando por uma parede: o avesso das faces perto dela não aparece
          if (recPar.z > 0.5 && dot(dR, dR) < ${f(COSTAS_PERTO * COSTAS_PERTO)} && dot(nR, dR) > 0.0) discard;
          vec3 aR = recFoco - recCam;
          float lR = length(aR);
          vec3 uR = aR / max(lR, 0.0001);
          float tR = dot(dR, uR);
          float fimR = lR - ${f(MARGEM_RECORTE)};
          bool pisoR = nR.y > 0.5 && vPositionW.y < recPar.y && recCam.y > vPositionW.y;
          if (!pisoR) {
            float kR = 0.0;
            if (tR > 0.0 && tR < fimR) {
              float distR = length(dR - uR * tR);
              float raioR = max(${f(RAIO_RECORTE_MINIMO)}, ${f(RAIO_RECORTE)} * tR / lR) * recPar.x;
              kR = clamp((raioR - distR) / ${f(BORDA_RECORTE)} + 0.5, 0.0, 1.0)
                * clamp((fimR - tR) / 0.25, 0.0, 1.0);
            }
            // a silhueta do boneco: o que fica na frente do corpo, visto da câmera
            float dpR = length(dR);
            vec3 vR = dR / max(dpR, 0.0001);
            vec3 eR = recCabeca - recPes;
            vec3 wR = recCam - recPes;
            float bR = dot(vR, eR);
            float denR = dot(eR, eR) - bR * bR;
            float uC = denR > 1e-6 ? clamp((dot(eR, wR) - bR * dot(vR, wR)) / denR, 0.0, 1.0) : 0.0;
            vec3 qR = recPes + eR * uC;
            float sR = dot(qR - recCam, vR);
            if (dpR < sR - ${f(FOLGA_CORPO)}) {
              float dcR = length(recCam + vR * sR - qR);
              kR = max(kR, clamp((${f(RAIO_CORPO)} * recPar.x - dcR) / ${f(BORDA_RECORTE)} + 0.5, 0.0, 1.0));
            }
            if (kR > bayer4Rec(gl_FragCoord.xy) + 0.03125) discard;
          }
        }
        #endif
      `,
    };
  }
}
