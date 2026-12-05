import { GANHOS_PADRAO, type EstadoAbrigoSom, type MotorAudio } from './motor';
import { iniciarAmbiente } from './sons';

/**
 * Spec 040 (T08): a régua da chuva no navegador (só para os testes de tela, carregada à parte).
 * Renderiza offline a natureza de verdade (`iniciarAmbiente`, o tema ativo) nos três estados do
 * abrigo, com e sem chuva. Tudo ali é linear e sem sorteio (o ruído é de semente fixa e o
 * agendador fica parado): a chuva com o eco dela é a diferença, amostra por amostra, entre as duas
 * renderizações. O RMS dela, no trecho em que o eco já assentou, contra o do `fora`, dá quanto a
 * casa abafa a chuva de verdade (com o passa-alta, o abafador do ramo dela e o eco).
 */

export interface LinhaReguaChuva {
  estado: EstadoAbrigoSom;
  /** O RMS da chuva (dB FS). */
  rmsDb: number;
  /** Contra o `fora` (dB). */
  perdaDb: number;
}

export interface ResultadoReguaChuva {
  taxa: number;
  segundos: number;
  medidoDe: number;
  linhas: LinhaReguaChuva[];
}

const TAXA = 48000;
const SEGUNDOS = 8;
/** O eco (3,2 s) já assentou daqui em diante. */
const MEDIR_DE = 4;

async function renderizar(abrigo: EstadoAbrigoSom, chuva: number): Promise<Float32Array> {
  const oc = new OfflineAudioContext(1, TAXA * SEGUNDOS, TAXA);
  const grupo = oc.createGain();
  grupo.gain.value = GANHOS_PADRAO.ambiente;
  grupo.connect(oc.destination);
  // o motor da régua: só o grupo do ambiente (sem o compressor do mestre, que não é linear)
  const motor = {
    estado: 'ativo',
    mudo: false,
    abrigo,
    ouvirAbrigo: () => () => undefined,
    tocar: (d: (c: unknown, destino: unknown) => unknown) => {
      d(oc, grupo);
      return true;
    },
  } as unknown as MotorAudio;
  // sem relógio: nenhum bicho nem nota sorteada, só o vento e a chuva contínuos
  const amb = iniciarAmbiente(motor, null);
  amb.definirVolumes(0, 1);
  amb.definirChuva(chuva);
  const b = await oc.startRendering();
  amb.parar();
  return b.getChannelData(0).slice();
}

function rmsDb(d: Float32Array, de: number): number {
  let s = 0;
  for (let i = de; i < d.length; i++) s += d[i] * d[i];
  const rms = Math.sqrt(s / Math.max(1, d.length - de));
  return rms > 0 ? 20 * Math.log10(rms) : -Infinity;
}

export async function medirReguaChuva(): Promise<ResultadoReguaChuva> {
  const de = TAXA * MEDIR_DE;
  const linhas: LinhaReguaChuva[] = [];
  let foraDb = 0;
  for (const estado of ['fora', 'aberto', 'fechado'] as const) {
    const com = await renderizar(estado, 1);
    const sem = await renderizar(estado, 0);
    const so = new Float32Array(com.length);
    for (let i = 0; i < com.length; i++) so[i] = com[i] - sem[i];
    const r = rmsDb(so, de);
    if (estado === 'fora') foraDb = r;
    linhas.push({
      estado,
      rmsDb: Math.round(r * 100) / 100,
      perdaDb: Math.round((r - foraDb) * 100) / 100,
    });
  }
  return { taxa: TAXA, segundos: SEGUNDOS, medidoDe: MEDIR_DE, linhas };
}
