import { GESTOS, TEMA_DO_GESTO, aplicarGesto, aplicarJuntas } from '../../src/personagem/gestos';
import { calcularPose, type Pose } from '../../src/personagem/poses';
import { FRACAO_CABECA, LIMITE_CABECA } from '../../src/personagem/vida';
import { JUNTAS_PASSEIO, semOsBracos } from '../../src/render/baile/passeios';

/**
 * Spec 027, parte 3: as poses de quem monta no morceguinho do carrossel, para os testes que medem
 * o boneco contra ele (`morceguinhoMontado.test.ts` e `varaoCarrossel.test.ts`); e, com
 * `posesDaRegua`, a mesma régua para quem senta no balanço (`cordasBalanco.test.ts`) e no trem
 * (`tremFolga.test.ts`).
 *
 * **A régua** (8 dez: a varredura quadro a quadro levava mais de uma hora, e esses testes entram
 * no Vitest de toda conferência):
 * - parada olhando para a frente e para os dois lados, e no fundo do respirar (o maior e o
 *   menor);
 * - em cada gesto da roda, os quadros-chave: o começo, o fim, o pico (o quadro, de 0,1 em 0,1 s,
 *   mais longe da pose parada, somando todas as juntas) e o contrapico (o mais longe do pico: a
 *   outra ponta do vaivém, como as mãos que abrem e fecham no aplaudir).
 *
 * A varredura inteira (o respirar de 0,5 em 0,5 s, e cada gesto de 0,1 em 0,1 s) roda à parte, com
 * `CARROSSEL_COMPLETO=1`, e o resultado fica anotado em `capturas-027/parte3/desenhos/indice.md`.
 */
export const COMPLETO = process.env.CARROSSEL_COMPLETO === '1';

export type PoseMontada = { nome: string; pose: Pose; gesto: boolean };

const base = (tempo: number) =>
  calcularPose({ andando: false, correndo: false, noAr: false, minerando: false, colocando: false, tempo });

/** O quanto duas poses diferem (a soma das diferenças de cada junta, em radianos e blocos). */
function diferenca(a: Pose, b: Pose): number {
  let s = 0;
  for (const k of Object.keys(a) as (keyof Pose)[]) {
    const x = a[k];
    const y = b[k];
    if (typeof x === 'number' && typeof y === 'number') s += Math.abs(x - y);
  }
  return s;
}

/** As poses de quem monta: a régua (ou a varredura inteira, com `completo`). */
export function posesDoCarrossel(completo = COMPLETO): PoseMontada[] {
  return posesDaRegua({ passeio: 'carrossel', rotulo: 'montada', olhando: true, soDoMundo: true }, completo);
}

/**
 * A mesma régua para os outros passeios (o balanço de teia e o trem: `cordasBalanco.test.ts` e
 * `tremFolga.test.ts`), sentada no passeio `passeio`: `olhando`, a cabeça virando para os dois
 * lados parada; `soDoMundo`, só os gestos da roda deste mundo (o trem mede todos).
 */
export function posesDaRegua(
  o: { passeio: keyof typeof JUNTAS_PASSEIO; rotulo: string; olhando: boolean; soDoMundo: boolean },
  completo = COMPLETO,
): PoseMontada[] {
  const juntas = JUNTAS_PASSEIO[o.passeio];
  const lista: PoseMontada[] = [];
  const virada = LIMITE_CABECA * FRACAO_CABECA;
  for (let t = 0; t < (completo ? 2 : 0.5); t += 0.5)
    for (const giro of o.olhando ? [0, -virada, virada] : [0])
      lista.push({
        nome: `${o.rotulo} ${t}${giro ? ` olhando ${giro > 0 ? 'para um lado' : 'para o outro'}` : ''}`,
        pose: aplicarJuntas({ ...base(t), cabecaGiro: giro }, juntas, 1),
        gesto: false,
      });
  // o fundo do respirar (o boneco cresce e encolhe um pouquinho): o maior e o menor
  const respiros = Array.from({ length: 81 }, (_, i) => i * 0.05).map((t) => ({ t, e: base(t).escala ?? 1 }));
  for (const r of [respiros.reduce((m, x) => (x.e > m.e ? x : m)), respiros.reduce((m, x) => (x.e < m.e ? x : m))])
    lista.push({ nome: `${o.rotulo} ${r.t.toFixed(2)} (respirando)`, pose: aplicarJuntas(base(r.t), juntas, 1), gesto: false });
  const parada = lista[0].pose;
  for (const gg of GESTOS.filter((x) => !o.soDoMundo || (TEMA_DO_GESTO[x.id] ?? 'noite-das-fantasias') === 'noite-das-fantasias')) {
    const dur = Number.isFinite(gg.duracao) ? gg.duracao : 1.5;
    const quadros: PoseMontada[] = [];
    for (let i = 1; i * 0.1 <= dur + 1e-9; i++) {
      const f = i * 0.1;
      quadros.push({
        nome: `${gg.id} ${f.toFixed(1)}`,
        pose: aplicarJuntas(aplicarGesto(base(f), gg.id, f), semOsBracos(juntas), 1),
        gesto: true,
      });
    }
    if (completo) {
      lista.push(...quadros);
      continue;
    }
    const longe = (de: Pose) => quadros.reduce((m, q) => (diferenca(q.pose, de) > diferenca(m.pose, de) ? q : m));
    const pico = longe(parada);
    const contrapico = longe(pico.pose);
    for (const q of [quadros[0], pico, contrapico, quadros[quadros.length - 1]])
      if (!lista.includes(q)) lista.push(q);
  }
  return lista;
}
