import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { efeitosPremium, type EfeitosPremium } from './premiumMundo';
import type { Personagem } from './personagem';
import type { PlanoCidade } from '../world/cidade';
import { CRIATURAS, type TipoSer } from '../jogo/criaturas';
import { antesDeSair, saindoPorConta } from '../pagina';
import { povoadosPerto } from '../jogo/povoados';
import { generoDoMorador, nomeDoMorador } from '../temas/nomes';
import { definirRegioesSemPovoado, regiaoDoChunk, type Lote } from '../world/povoado';
import { criarAbrigo, type EstadoAbrigo } from '../jogo/abrigo';
import { lugaresProntos } from '../jogo/abrigoProntos';
import { criarLeitorAbrigo } from '../jogo/leitorAbrigo';
import {
  candidatosDoCanto,
  cantoDoMundo,
  cidadeDoMundo,
  definirEscolhaDoCanto,
  encontrarNascimento,
  escolhaDoCanto,
  vilaDoMundo,
  baileDoMundo,
} from '../world/chunk';
import { colunasEditadas, escolherCanto, type PlanoCanto } from '../world/cantoMissoes';
import { povoadoDoTema, tema } from '../temas/ativo';
import {
  criarVozesGravadas,
  volumeDoGolpeNoBicho,
  type GeneroVoz,
  type MomentoBicho,
  type MomentoMorador,
} from '../audio/vozesGravadas';
import { construirMapaEmissivo } from './emissivo';
import { criarTintaProtecao } from './tintaProtecao';
import { decidirLote, gruposDoLote } from '../jogo/loteMoveis';
import {
  acesoOuApagado,
  celulasDoMovel,
  ehMovel,
  metaDoMovel,
  movelEm,
  pecaSolta,
  type LeitorMoveis,
} from '../jogo/moveis';
import { direcaoParaAMesa } from '../jogo/mesa';
import {
  celulasDoTapete,
  recusaChaoDoTapete,
  recusaPorTapete,
  tapeteParaTirar,
} from '../jogo/tapetes';
import {
  ehConteiner,
  outraMetadeDaPorta,
  podeLevarBicho,
  recusaConteiner,
  recusaColocar,
  recusaQuebrar,
  type MundoDaRegra,
  type RecusaProtecao,
} from '../jogo/permissao';
import { AVISO_ESPERA_CASA, AVISO_VOLTA_CASA, criarAvisosProtecao } from '../player/avisosProtecao';
import { criarCadeado } from '../ui/cadeado';
import {
  CANTEIRO_BOLO,
  criarProtecaoMundo,
  NOMES_PROTECAO,
  nomeProtecao,
  Protecao,
  replantioDaLavoura,
  type ProtecaoMundo,
} from '../world/protecao';
import { Engine } from '@babylonjs/core/Engines/engine';
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
import { Scene } from '@babylonjs/core/scene';
import { UniversalCamera } from '@babylonjs/core/Cameras/universalCamera';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Material } from '@babylonjs/core/Materials/material';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Matrix, Vector3, Vector4 } from '@babylonjs/core/Maths/math.vector';
// necessário para scene.createPickingRay (mira pelo toque) e o scene.pick (a dica da n10)
import '@babylonjs/core/Culling/ray';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { CascadedShadowGenerator } from '@babylonjs/core/Lights/Shadows/cascadedShadowGenerator';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import { GlowLayer } from '@babylonjs/core/Layers/glowLayer';
import '@babylonjs/core/Layers/effectLayerSceneComponent';
import { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline';
import '@babylonjs/core/PostProcesses/RenderPipeline/postProcessRenderPipelineManagerSceneComponent';
import { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration';
import { ColorCurves } from '@babylonjs/core/Materials/colorCurves';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import type { LinesMesh } from '@babylonjs/core/Meshes/linesMesh';
import { COR_DESTAQUE, CUBO, estadoDestaque, type CaixaLocal } from './destaque';
import { criarControle } from '../player/controle';
import { gerarAtlas, type FaceBloco } from '../art/atlas';
import { Bloco, ehAlvo, obterBloco as obterBlocoDef } from '../world/blocks';
import {
  DENSIDADE_NEVOA,
  EXPOSICAO_CENA,
  DIRECAO_SOL,
  DURACAO_DIA,
  HORA_INICIAL,
  INTENSIDADE_GLOW,
  LUZ_PREENCHIMENTO,
  NUM_CASCATAS,
  PALETA,
  ajustarPorClima,
  atmosferaNaHora,
  normalizarHora,
} from './atmosfera';
import { criarCeu } from './ceu';
import { criarHorizonte } from './horizonte';
import { criarRenderVila } from './vila';
import { comPecas } from '../jogo/caminho';
import {
  contatoComCorpo,
  corpoDoDesenho as corpoNoDesenho,
  type CorpoNoChao,
} from '../jogo/contato';
import { celulaTomadaPelaVila, indiceDoMundo } from '../world/vilaSolidos';
import { criarBrinquedosVila } from './vila/brinquedos';
import { criarParqueVila, type ToqueParque } from './vila/parque';
import { criarPasseio, lugarDoAmigo, JUNTAS_SENTADO } from './vila/passeio';
import { amigoNoPasseio, criarPasseiosNaTela, inclinarBoneco } from './baile/passeios';
import { noPasseioDaVista } from '../jogo/passeiosBaile';
import { lugarNaJanela } from '../jogo/arcosBaile';
/**
 * T36: o tempo (s) mínimo entre dois tchaus desta tela (a criança que toca sem parar não gasta os
 * 6 toques por segundo da festa no núcleo, que o "sair" também usa).
 */
const ESPERA_TCHAU = 0.7;
import { cascaDoTunelNoPonto, criarTremNaTela } from './baile/trem';
import { criarBrinquedosNaTela } from './baile/brinquedos';
import { criarArcosNaTela } from './baile/arcos';
import { bichoForaDoLaco, carroDoTrem, seguraCameraNaCerca, seguraCameraNoTunel } from '../jogo/tremBaile';
import { carrinhoLivrePerto } from '../jogo/parque';
import { pilotoDoBate, type Batida } from '../jogo/bate';
import { criarReplicaBate } from '../cliente/bate';
import { aplicarJuntas, camadaDeGesto } from '../personagem/gestos';
import { definirPeloDeTeste, type EstiloPelo } from '../personagem/bonecoPeludo';
import { PIPOQUEIRO, VENDEDORA_DE_BALOES } from '../nucleo/vila';
import { criarSomParque, type SomParque } from '../audio/somParque';
import { criarSomRua, type SomRua } from '../audio/somRua';
import { criarSomCasa, type SomCasa } from '../audio/somCasa';
import { criarSomMoveis, maisPertos, type SomLigado } from '../audio/somMoveis';
import { ligarCasaNaCena, JUNTAS_SOFA } from './vila/casaNaCena';
import { ligarDentroDoBaile } from './baile/dentroNaCena';
import { criarMolduraEspelho } from './baile/molduraEspelho';
import { criarMissoesParque } from './vila/missoesParque';
import { criarMissoesCasa } from './vila/missoesCasa';
import { FALAS_DO_ORELHAO, N_BALOES, lugarDoBalao } from '../jogo/missoesParque';
import { AVO } from '../nucleo/vila';
import { faseDoShow, noiteDeShow } from '../jogo/show';
import { noiteDosBichos } from '../jogo/tempo';
import { criarShowVila } from './vila/show';
import type { PlanoVila } from '../world/vilaNeon';
import { dentroDoBaile, type PlanoBaile } from '../world/noiteFantasias';
import { criarRenderBaile } from './baile';
import { criarAbracoNaTela, type AbracoNaTela } from './baile/abraco';
import { camadaDaVarinha, criarFloresDaVarinha, type FloresDaVarinha } from './baile/flor';
import { temVarinha } from '../personagem/fantasias';
import { VARINHA, pontosDasMissoes } from '../jogo/baile';
import { N_BAILE, POVOADO_BAILE, tufinhoNoBraco } from '../jogo/baile';
import { lugarNaTorreDe, type LugarTorre } from '../jogo/torreBaile';
import { modoTesteDaPagina } from './modoTeste';
import { DURA_FESTA, MELODIA_ORGAO, M_BANDA, USOS_BANDA, type TipoFesta } from '../jogo/baile';
import { criarLampioes, esconderMalhas, ROSTO_DO_LAMPIAO } from './lampioes';
import { criarRenderMoveis } from './moveis';
import { criarPoseMovel, type AssentoNaTela } from './poseMovel';
import { metaGerada } from '../world/chunk';
import { LARGURA_CIDADE, PROFUNDIDADE_CIDADE } from '../world/cidade';
import { criarAgua } from './agua';
import { criarVagalumes } from './vagalumes';
import { coresDasPlantas, definirCoresPlantas } from '../mesh/plantasBrinquedo';
import { PluginMundo } from './materialMundo';
import { PluginBalanco } from './balanco';
import { SEMENTE_PADRAO, TAM_X, TAM_Z } from '../world/chunk';
import type { DadosMundo, MetaMundo, ModoJogo, RepositorioMundos } from '../jogo/mundos';
import { caixasDoBloco, cercaConecta, direcaoDoYaw, vetorDirecao } from '../world/formas';
import { abreEFecha, alternado, ehPorta, ehPorteira } from '../world/portas';
import { velocidadeMineracao } from '../jogo/ferramentas';
import { blocoDoItem, obterItem, todosItens } from '../jogo/itens';
import { COLHER_PEDREIRO, SACOLA_DOCES, itemNoMundo } from '../jogo/exclusivos';
import { entradaNaCaixa, fantasmaNoRaio } from '../jogo/miraObra';
import {
  blocoOcupa,
  corpoNaCelula,
  corposDoRetrato,
  recusaConstruir,
  temApoio,
} from '../jogo/construir';
import { sanearObras } from '../nucleo/saneamento';
import {
  canteirosAbertos,
  celulasPlanejadas,
  centroDaObra,
  chunksDoCanteiro,
  definirObrasFeitas,
  loteDoCanteiro,
  mesmoBlocoDaObra,
  noLoteObra,
  obrasFeitas,
  situacaoDoCanteiro,
  versaoDasObras,
  type CelulaPlanejada,
} from '../world/obras';
import { criarFantasmasObra } from './fantasmasObra';
import {
  criarRenderVeiculos,
  type CaixaMundo,
  type RenderVeiculos,
  type VeiculoNaTela,
} from './veiculos';
import { criarSomVeiculos, type Ouvinte, type SomVeiculos } from '../audio/somVeiculos';
import {
  criarSomVila,
  ehPedidoBrinquedoVila,
  EVENTO_BRINQUEDO_VILA,
  type SomVila,
  type BrinquedoVila,
} from '../audio/somVila';
import { criarSomBaile, type SomBaile, type SomFesta } from '../audio/somBaile';
import { criarSomPasseiosFesta, type SomPasseiosFesta } from '../audio/somPasseiosFesta';
import { criarProgressoObra } from '../ui/progressoObra';
import { MAO } from '../ui/dicaMira';
import { EVENTO_ROLETA } from '../ui/roleta';
import {
  acordeDaCamada,
  humDoPedreiro,
  musiquinhaDoCoreto,
  plimDaColher,
  plimDaObra,
  taDa,
  type TocadorObra,
} from '../audio/somObra';
import { semDesbloqueios } from '../personagem/aparencia';
import {
  AVISO_SEMENTE,
  alvoDaEnxada,
  alvoDaSemente,
  ehEnxada,
  ehLavoura,
  lavouraDoBloco,
  madura,
  plantaBaixa,
  podePlantar,
  substituivel,
} from '../jogo/plantio';
import { criarRenderItens } from './itensSoltos';
import {
  criarClima,
  estacaoDoDia,
  NOMES_CLIMA,
  NOMES_ESTACAO,
  type TipoClima,
} from '../jogo/clima';
import { criarPrecipitacao } from './precipitacao';
import { criarVisualConstrucao } from './construcao';
import {
  NOMES_FERRAMENTA,
  colar,
  colarTapetes,
  copiar,
  criarHistorico,
  espelharMovel,
  espelharX,
  pontosDaForma,
  type Blueprint,
  type Edicao,
  type Ferramenta,
  type Ponto,
} from '../jogo/construcao';
import { blocoDe, empacotar, indiceDonoDe, metaDe } from '../world/edicoes';
import { criaturaNaMira, novaCriatura, type Criatura, type TipoCriatura } from '../jogo/criaturas';
import { criarRenderCriaturas } from './criaturas';
import { criarCoracoes } from './coracoes';
import { criarRefeicoes, NA_BOCA, NA_MAO_COMENDO, type Refeicoes } from './refeicao';
import { AJUSTE_COMER } from '../personagem/poses';
import { CHAVE_TRILHA_SAIDA } from '../audio/trilha';
import { criarRenderCompras } from './vila/compras';
import { balcoesDaVila, balcoesDoBaile } from '../jogo/compra';
import { DESCE, DURACAO_REFEICAO } from '../jogo/refeicao';
import { AVISO_LIMITE, COMIDA_DOS_BICHOS, comeEsse, domaCom, viraCriado } from '../jogo/criacao';
import { biomaEm, estiloMundo } from '../world/chunk';
import { criarTrilhaMundo, type InfoTrilha } from '../audio/trilhaMundo';
import { temaDoSom } from '../audio/somDoTema';
import { SinaisTrilha, RAIO_AMIGOS } from '../audio/sinaisTrilha';
import type { EstadoTrilha } from '../audio/trilha';
import type { ResultadoReguaChuva } from '../audio/reguaChuva';
import { perfilDaQualidade, type Config, type GerenciadorConfig } from '../jogo/config';
import { definirIconesBrinquedo, iconeDoItem } from '../ui/icones';
import { gerarIconesBrinquedo } from './iconesBrinquedo';
import type { Buffers } from '../mesh/malha';
import type { RespostaChunk, PedidoChunk } from '../workers/chunk.worker';
import { criarProvedorBlocos } from '../world/provedor';
import { criarEdicoes, donoNaCelula } from '../world/edicoes';
import { sanearDonos, sanearDonosMudados } from '../nucleo/saneamento';
import { JOGADOR_LOCAL } from '../nucleo/anfitriao';
import { ALTURA, alturaTerreno, indice } from '../world/chunk';
import { colocacaoBloqueada, mirarDaCamera, posicaoColocacao, type Vec3 } from '../player/alvo';
import {
  ALCANCE_MIRA,
  ALCANCE_TOQUE,
  MEIA_DIAGONAL,
  alcancaDosOlhos,
  clienteAlcanca,
} from '../jogo/alcance';
import { criarBarramento, type Barramento } from '../player/eventos';
import { criarMinerador } from '../player/minerador';
import { colocacaoPermitida, type AlvoMineracao } from '../player/mineracao';
import { criarHotbar, type Hotbar } from '../player/hotbar';
import {
  acaoParaBotao,
  executarInteracao,
  tratarMenuContexto,
  type AcaoInteracao,
} from '../player/interacao';
import type { DonosExportados, EdicoesExportadas } from '../world/edicoes';
import { diferencaDasEdicoes } from '../cliente/diferencaEdicoes';
import { nomesDaObra, obrasQueFicaramProntas } from '../cliente/obrasDaVolta';
import { chunksAfetados } from './remalha';
import { criarFilaRemalha, MAX_REMALHAS_POR_QUADRO } from './fila';
import {
  ajustarEscala,
  criarPoliticaCelular,
  degrausCelular,
  ESCALA_INICIO_TOQUE,
  escalaBase,
} from './resolucao';

/** Limite do dt (s) que alimenta minerador e efeitos: quadros lentos não os atropelam. */
const DT_MAXIMO_QUADRO = 1 / 30;
/** Cor reutilizada (evita alocar Color3 por quadro). */
const BRANCO = new Color3(1, 1, 1);
/** Cantos diagonais que a luz de uma edição em (lx, lz) do chunk alcança. */
/** O navegador está nas mãos de um teste de tela (Playwright)? Só então os ganchos de teste. */
function ehTesteDeTela(): boolean {
  return typeof navigator !== 'undefined' && navigator.webdriver === true;
}

function diagonaisAlcancadas(lx: number, lz: number): [number, number][] {
  const out: [number, number][] = [];
  for (const dx of [-1, 1])
    for (const dz of [-1, 1]) {
      const ax = dx < 0 ? lx + 1 : TAM_X - lx;
      const az = dz < 0 ? lz + 1 : TAM_Z - lz;
      if (ax + az < 15) out.push([dx, dz]);
    }
  return out;
}
/** O chunk e seus 8 vizinhos (luz e sombra de canto atravessam as divisas). */
const VIZINHANCA: readonly [number, number][] = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];
import { CONFETE, GOTA, criarPoolParticulas, LIMITE_PARTICULAS, vidaDe } from '../fx/particulas';
import { caixaArredondada, cilindro, esfera } from './formas';
import { ESTAGIOS_RACHADURA, gerarTexturaRachadura, TAM_RACHADURA } from '../fx/rachadura';
import {
  DURACAO_PULSO,
  escalaPulso,
  estadoRachadura,
  FOLGA_RACHADURA,
  opacidadePulso,
  planejarEfeito,
} from './efeitos';
import { criarGerador } from '../audio/variacao';
import { criarMotorAudio, type ContextoAudio, type LugarSom } from '../audio/motor';
import {
  lugarDaRuaGravada,
  lugarDoBicho,
  lugarDoBloco,
  lugarDoPonto,
  lugarDoTrovao,
} from '../audio/lugarDosSons';
import {
  ativarNoPrimeiroGesto,
  ligarAudio,
  manterAudioDesbloqueado,
  contextoPreparado,
  teclaParaMudo,
  tocarSomDoBloco,
} from '../audio/ligador';
import {
  EVENTO_SOM_INTERFACE,
  SOM_DO_GESTO,
  ehSomInterface,
  tocarSomInterface,
} from '../audio/somInterface';
import { EVENTO_SOM_GUIA, ehSomGuia, tocarSomGuia } from '../audio/somGuia';
import { SOM_AGUA_INICIAL, passoSomAgua, type EstadoSomAgua } from '../audio/somAgua';
import { grupoDoBloco, GRUPOS_MATERIAL } from '../audio/materiais';
import {
  iniciarAmbiente,
  tocarSom,
  type Ambiente,
  type EventoSom,
  aquecerAmostras,
  chuvaAudivel,
  observarSons,
  perfilDoSom,
  somDoTrovao,
  SONS_NOVOS_019,
} from '../audio/sons';
import { blocoSobPes, criarDetectorMovimento } from '../player/movimento';
import { VEL_ANDAR, VEL_CORRER } from '../player/fisica';
import {
  ALTURA_PIVO_TOQUE,
  criarCameraOrbita,
  degrauOpacidade,
  LADO_OMBRO,
  zoomInicialToque,
  ZOOM_PADRAO_TOQUE,
  VISTA_BAIXA_ROLETA,
  direcaoOlhar as direcaoDoOlhar,
  pivoCamera,
  passoDaRoda,
  recentrar as recentrarCamera,
  type BloqueiaCamera,
  type BloqueiaPonto,
} from '../player/camera';
import { chave, chunksDesejados, planejar, respostaObsoleta } from './gerenciador';
import { criarAnimador } from '../player/animacao';
import {
  manterMontado,
  normalizarAparencia,
  rotuloDoModelo,
  type Aparencia,
} from '../personagem/aparencia';
import { carregarAparencia, type Armazenamento } from '../personagem/persistencia';
import {
  brinquedoMontado,
  criarBrinquedosDeTema,
  motivoSemMontar,
  podeMontar,
  precisaDescer,
  type MotivoSemMontar,
  type SituacaoMontar,
} from '../personagem/montar';
import { definirMundoDaVassoura } from './boneco';
import { modoDaVassoura, naPedrinhaLilas, type ModoVassoura } from '../jogo/vassoura';
import { SOM_DO_BRINQUEDO, quadroSomItens, type RelogiosSomItens } from '../audio/somItens';
import type { CamadaPose, Pose } from '../personagem/poses';
import { criarPersonagem } from './personagem';
import { criarBracoPrimeiraPessoa, criarNaoNaMao, type BracoPrimeiraPessoa } from './bracoPrimeiraPessoa';
import { criarPrimeiraPessoa, type ApiPrimeiraPessoa } from './primeiraPessoa';
import { criarModoFoto } from './modoFoto';
import { criarOutrosJogadores } from './outrosJogadores';
// spec 015 (gestos): roda, previsão, comando e o que chega do núcleo
import { gestoDoAnimador } from '../personagem/gestos';
import { criarGestosJogo, type GestosJogo } from './gestosJogo';
import { criarAcharAmigo, type AcharAmigo } from './acharAmigo';
import { amostrarMapaChunk } from './mapaChunk';
import { conexaoLocal, type Conexao } from '../cliente/conexao';
import { criarEstadoCliente } from '../cliente/estado';
import {
  ESPERA_VOLTA_CASA,
  PASSO,
  VERSAO_PROTOCOLO,
  type Comando,
  type EventoNucleo,
  type JogadorVisto,
  type SalvoNucleo,
} from '../nucleo/protocolo';
import type { EstadoClima } from '../jogo/clima';
import type { PlanoPovoado, Profissao } from '../world/povoado';
import type { Slot } from '../jogo/inventario';
import { estadoInicial, type EstadoSobrevivencia, type CausaDano } from '../jogo/sobrevivencia';

const RAIO_INICIAL = 3;
/** Blocos que o clique direito usa em vez de colocar algo. */
const INTERATIVOS = new Set<number>([
  Bloco.MESA_TRABALHO,
  Bloco.FORNALHA,
  Bloco.FORNALHA_ACESA,
  Bloco.BAU,
  Bloco.PORTA,
  Bloco.PORTA_ABERTA,
  Bloco.CAMA,
  Bloco.PORTEIRA,
  Bloco.PORTEIRA_ABERTA,
  // spec 039: sentar (o sofá e a cadeira) e acender (o abajur e o criado-mudo): o núcleo decide
  Bloco.SOFA,
  Bloco.CADEIRA,
  Bloco.ABAJUR,
  Bloco.ABAJUR_ACESO,
  Bloco.CRIADO_MUDO,
  Bloco.CRIADO_MUDO_ACESO,
  // spec 039 (T06): os toques só da tela (as portas e a troca de roupa; a água da pia)
  Bloco.GUARDA_ROUPA,
  Bloco.PIA,
  // spec 039b (T04): o fogão e a geladeira abrem o painel; a mesa recebe a comida da mão; a TV
  // passa o desenho; o som toca a musiquinha (o núcleo decide todos)
  Bloco.FOGAO,
  Bloco.GELADEIRA,
  Bloco.MESA,
  Bloco.TV,
  Bloco.SOM,
]);
let raioChunks = RAIO_INICIAL;
/**
 * 014c: a névoa da cidade na ponta do chão desenhado: exp(−(d·k)²) com d·k = NEVOA_NA_PONTA na
 * borda (sobra ~30% da cor do chão lá; a uns 60% da borda, ~85%).
 */
const NEVOA_NA_PONTA = 1.1;
/**
 * Spec 027: a névoa da ponta na Noite das Fantasias, bem mais rala (na borda sobra ~70% da cor;
 * a uns 60% da borda, ~88%): o fundo de árvores e casinhas fica com contraste, como no esboço
 * aprovado (os mundos de morro nem têm névoa na ponta).
 */
const NEVOA_NA_PONTA_FESTA = 0.6;
/** Distância da câmera até a borda do chão desenhado, no pior rumo (blocos). */
function bordaDoChao(): number {
  return Math.max(16, raioChunks * 16 - 4);
}
let fatorNevoa = 1;
/** Chunks em volta da câmera que projetam sombra (celular usa 1: menos geometria na passada). */
const RAIO_SOMBRA_DESKTOP = 2;
const RAIO_SOMBRA_CELULAR = 1;
/** Raio do toque que procura um bloco além do alcance (para avisar "longe demais"). */
const ALCANCE_VER_LONGE = 48;
/** No computador, quanto tempo o cadeado fica depois do clique no que não quebra (ms). */
const CADEADO_DEPOIS_DO_CLIQUE_MS = 1500;
/**
 * Spec 037 (portão, 5ª rodada), de dentro: o morador colado nos olhos (a menos disto até a caixa
 * dele) some inteiro; o sumiço e a volta levam este tempo (s), em linha reta, e terminam de
 * verdade (0 ou 1); quem sumiu atrás da mão só volta com esta folga (px) fora da caixa dela.
 */
const SOME_COLADO = 1;
const TEMPO_SUMIR_MORADOR = 0.12;
const FOLGA_VOLTA_MORADOR = 16;

export interface EstadoDepuracao {
  ready: boolean;
  /**
   * Spec 042: os ícones de brinquedo já saíram todos (ou a geração acabou). Até lá, no navegador
   * de teste sem placa, cada ícone segura a linha principal por 100 a 600 ms.
   */
  iconesProntos?: boolean;
  /** Spec 037 (T03): a primeira pessoa (o olhinho da roda liga e desliga; os testes medem). */
  primeiraPessoa?: ApiPrimeiraPessoa;
  /** Spec 035: quantas vezes a rede de segurança ressincronizou nesta página. */
  ressincronizacoes?: number;
  /** Tema visual ativo nesta página. */
  tema?: string;
  /** Direção do astro fixo do tema (Terra, gigante gasoso), se houver. */
  astro?: number[];
  /** Povoados a até 900 blocos do jogador (centro da praça e altura do piso). */
  /** Spec 014: o plano da Cidade Grande do mundo (testes de tela), ou null. */
  cidade?: () => PlanoCidade | null;
  /** Spec 031: o canto das missões (o do Doce Reino; null nos outros). */
  canto?: () => PlanoCanto | null;
  /** Spec 031: a criança tem a missão do bolo (os fantasmas do bolo aceitam o toque). */
  boloLiberado?: boolean;
  /**
   * Spec 031: os toques das missões do canto (a área de toque é do guia, generosa): pôr o
   * bloco no fantasma do bolo e dar a comida da mão ao bicho.
   */
  missaoToque?: {
    encher(x: number, y: number, z: number): boolean;
    alimentar(id: number): boolean;
  };
  /** Spec 031: o boneco fica no máximo tão opaco (a mãozinha atrás dele: ~0,6). */
  limiteOpacidade?: number;
  /** Spec 032: neste mundo (a Vila Neon) a criança nunca fica meio transparente. */
  semTransparenciaDoBoneco?: boolean;
  /** Spec 026 (parte 3): a chave da dica de toque à vista na Vila Neon, ou null. */
  dicaVila?: () => string | null;
  /**
   * Spec 027, parte 2: com a n6 aberta, a dica de comer cala ('calar'); perto do caldeirão, com as
   * três frutas, a dica é a de pôr no caldeirão (o ponto dele na tela). null: sem a n6.
   */
  dicaCaldeirao?: () => { x: number; y: number; balaoEm?: number } | 'calar' | null;
  /** Spec 027, parte 2 (t33, testes): a moldura dourada do espelho está em volta da tela? */
  molduraEspelho?: () => boolean;
  /** Spec 027, parte 2 (t34): perto do caldeirão com as três frutas (a câmera mostra o caldeirão)? */
  focoCaldeirao?: () => boolean;
  /** Spec 027, parte 2 (t35): perto da macieira com a n6 aberta e a maçã ainda por colher? */
  focoMacieira?: () => boolean;
  /** Spec 027 (T16): as florzinhas da varinha à vista (testes) e o toque da varinha num ponto. */
  floresVarinha?: () => { flores: number; malhas: number; tamanhos: number[] } | null;
  varinha?: (x: number, y: number, z: number) => void;
  eventosFlor?: { e: 'baileFlor'; quem: string; x: number; y: number; z: number; t: number }[];
  /** Spec 027 (T18): a festa desta criança (as missões n1 a n5), como o núcleo mandou. */
  baileEstado?: () => import('../jogo/baile').BaileVista | null;
  /** Spec 027 (T18): a réplica da festa (a previsão da lanterna e da porta). */
  baileReplica?: () => import('../cliente/baile').ReplicaBaile;
  /** Spec 027 (T20, testes): onde se toca em cada coisa das missões da festa. */
  baileToques?: () => ReturnType<typeof import('../jogo/baile').pontosDasMissoes> | null;
  /** Spec 027 (T19, testes): quantas vezes a sacola de doces vazia sumiu num brilhinho. */
  sacolaSumiu?: number;
  /** Spec 027 (T19, testes e fotos): o que as missões da festa mostram nesta tela. */
  baileTela?: () => Record<string, unknown> | null;
  /** Spec 027 (T18): um toque de missão para o núcleo (com a previsão na hora). */
  baileMissao?: (c: import('../nucleo/baileMissoes').ComandoMissoesBaile) => void;
  /** Spec 027 (T18): os eventos das missões da festa que chegaram (testes). */
  eventosBaile?: (import('../nucleo/baileMissoes').EventoMissoesBaile & { recebido: number })[];
  /** Spec 027 (T14): a dica de comprar à vista na festa (testes). */
  dicaBaile?: () => { chave: string; texto: string; t: { x: number; y: number } } | null;
  /** Spec 030: os sítios (Rancho) a até 220 blocos do jogador, do mais perto ao mais longe. */
  sitios?: () => PlanoPovoado[];
  /** Spec 014 (T10): o horizonte de torres (null fora da cidade). */
  horizonte?: () => { triangulos: number; ativo: boolean } | null;
  /** Spec 026: o plano da Vila Neon (null nos outros temas). */
  vila?: () => PlanoVila | null;
  /** Spec 027: o plano da vila da Noite das Fantasias (null nos outros temas). */
  baile?: () => PlanoBaile | null;
  /** Spec 027 (T11): o abraço do Bento na tela agora (testes de tela), ou null. */
  abracoBaile?: () => ReturnType<AbracoNaTela['estado']>;
  /** Spec 027 (parte 2): o corte de dentro (o telhado, as paredes), a sala e o custo das salas. */
  salaBaile?: () => unknown;
  /** Spec 027 (parte 2, T30): o desenho das n6 a n8 (testes e fotos). */
  festaBaile?: import('./baile/festaNaTela').FestaNaTela;
  /** Spec 027 (parte 2, T30, só fotos de teste): começa a festa do palco nesta tela, sem o núcleo. */
  festaDeTeste?: (tipo: 'desfile' | 'show') => void;
  /** Spec 027: as peças da festa vivas, as sem chão (sempre 0), os sósias e o que anima. */
  bailePecas?: () => {
    chunks: number;
    malhas: number;
    triangulos: number;
    sosias: number;
    sosiasLista: { nome: string; visivel: boolean }[];
    semChao: number;
    sosiaEmDobro: string[];
    animando: { abobora: number; portas: number[] };
  } | null;
  /** Spec 027: o toque nas peças da festa (a abóbora pisca e ri, a porta fechada balança). */
  baileToque?: (q: import('./baile').ToqueBaile) => void;
  /**
   * Spec 027, parte 2: o cabide da arara `i` da loja (o núcleo responde com a fantasia, e esta
   * tela veste), o pé da escada da torre (o passeio) e onde o corpo vai no passeio agora.
   */
  baileDentro?: {
    cabide(i: number): void;
    torre(): void;
    /** O órgão do castelinho: cada toque é a nota seguinte da musiquinha (`MELODIA_ORGAO`). */
    orgao(): void;
    /** T29: os toques das n6 a n8 (a hortelã, a maçã, o caldeirão, o espelho) e o instrumento `i`. */
    tocar(a: 'hortela' | 'maca' | 'caldeirao' | 'espelho'): void;
    instrumento(i: number): void;
    passeio(): import('../jogo/torreBaile').LugarTorre | null;
  };
  /** Spec 027, parte 2 (T29, testes): a festa do palco nesta tela (e as cópias do desfile). */
  festaDoPalco?: () => { tipo: string; quem: string[]; copias: number } | null;
  /** Spec 027, parte 2 (T29, testes): os eventos das n6 a n8 que chegaram. */
  eventosFesta?: (import('../nucleo/baileFesta').EventoFesta & { recebido: number })[];
  /** Spec 027, parte 2 (T28, testes): as notas do órgão que chegaram (de todos na sala). */
  eventosOrgao?: { quem: string; i: number; t: number }[];
  /** Spec 027, parte 2 (T27, testes): o que o cabide respondeu a esta criança. */
  eventosCabide?: { i: number; f: string | null; tirou: boolean }[];
  /** Spec 027: as portas fechadas da festa (o meio da frente), para o toque. */
  bailePortas?: () => { x: number; y: number; z: number }[];
  /** Spec 027 (T06): os lampiões e caldeirões postos desenhados como peça (malhas e instâncias). */
  lampioes?: () => { malhas: number; lampioes: number; caldeiroes: number };
  /** Spec 039 (T05): os móveis desenhados por pedaço e o que mexe (testes, fotos e medida). */
  moveis?: import('./moveis').RenderMoveis;
  /**
   * Spec 039 (T05): o assento da criança (sentada ou deitada; null: em pé). A T04 chama no evento
   * `sentou` e `levantou`; as fotos chamam direto.
   */
  meuAssento?: (a: import('./poseMovel').AssentoNaTela | null) => void;
  /** Spec 039 (portão, fotos de antes e depois): a força da luz mínima de dentro de casa de noite. */
  luzMinimaDentro?: (k: number) => void;
  /** Spec 039 (T06, testes): as peças soltas na cópia da tela, numa caixa ("x,y,z"). */
  pecasSoltas?: (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => string[];
  /** Spec 039 (T06): o fantasma do móvel na mão agora (testes e fotos; null: nenhum). */
  fantasmaMovel?: { bloco: number; x: number; y: number; z: number; d: number; cabe: boolean } | null;
  /**
   * Spec 039 (T06): o toque de tela de cada móvel, para os testes (as portas do guarda-roupa e a
   * água da pia de agora, e o assento em que a tela levou o boneco).
   */
  moveisTela?: () => {
    portas: string | null;
    agua: string[];
    assento: import('./poseMovel').AssentoNaTela | null;
    chegando: boolean;
    /** Onde o corpo da criança está (a física, não a câmera). */
    jogador: [number, number, number];
  };
  /** Spec 026: o estado do bairro que o núcleo mandou (show, estojos, caixas, lhamas). */
  vilaEstado?: () => import('../nucleo/vila').VilaVista | null;
  /** Spec 026: manda a caixa do palco ou o toque no palco ao núcleo. */
  vilaComando?: (c: { a: 'caixa'; i: number }) => void;
  /** Spec 026: o relógio do núcleo agora (s). */
  vilaTempo?: () => number;
  /** Spec 026: o show da Vila Neon toca perto da câmera (os bichos e moradores não chamam). */
  silencioDoShow?: () => boolean;
  /** Spec 026 (testes e vídeos): o show tocando pula para `s` s desde o começo. */
  pularShow?: (s: number) => void;
  /**
   * Spec 034 (só a paridade): liga ou desliga o cansaço que vem do relógio na sobrevivência.
   * Existe logo depois da conexão com o núcleo (antes do mundo ficar pronto), para a sessão
   * desligar logo que a cena liga o núcleo.
   */
  relogioCansa?: (ligado: boolean) => void;
  /** Spec 026: os eventos do show que chegaram (testes) e o que o show mostra. */
  eventosVila?: (import('../nucleo/vila').EventoVila & { recebido: number })[];
  showVila?: () => ReturnType<import('./vila/show').ShowVila['estado']> | null;
  /** Spec 026 (T18/T19, testes): o que o som do show e do bairro agendou e toca. */
  somVila?: () => ReturnType<SomVila['info']> | null;
  /** Spec 026 (T19, testes): o som de um brinquedo do bairro agora. */
  tocarBrinquedoVila?: (qual: BrinquedoVila, i?: number) => boolean;
  /** Spec 027 (T21, testes): o ambiente da festa (o lugar, os pesos) e um som da festa agora. */
  somBaile?: () => ReturnType<SomBaile['info']> | null;
  /** Parte 3 (T37, testes): o realejo do carrossel, os rangidos do balanço e os apitos do trem. */
  somPasseios?: () => ReturnType<SomPasseiosFesta['info']> | null;
  /** (parte 2: `indice`, a versão certa, como a nota do órgão) */
  tocarFesta?: (som: SomFesta, onde: { x: number; z: number } | null, indice?: number) => boolean;
  /** Spec 027 (T21): onde o Tufinho está desenhado agora (em pé fora do banquinho, ou sentado nele). */
  tufinhoOnde?: () => { x: number; y: number; z: number; emPe: boolean } | null;
  /** Spec 026: calça ou tira os patins (o suporte da pista e o "Tirar patins" da roda). */
  vilaPatins?: (calcar: boolean) => void;
  /** Spec 026 (testes): quantas vezes os patins foram calçados ou tirados (com a festinha). */
  patinsTrocas?: number;
  /** Spec 026 (parte 3): pega ou guarda o skate (o suporte da pista e o "Guardar skate" da roda). */
  vilaSkate?: (pegar: boolean) => void;
  skateTrocas?: number;
  /**
   * Spec 027 (T32): pega ou guarda a vassoura-patinete (o porta-vassouras da varanda da Vovó e o
   * "Guardar vassoura" da roda). Só na Noite das Fantasias.
   */
  baileVassoura?: (pegar: boolean) => void;
  /** Spec 027 (T32, testes): quantas vezes a vassoura foi pega ou guardada. */
  vassouraTrocas?: number;
  /** Spec 027 (T32, testes): onde a vassoura está no desenho agora (nos pés, na mão ou null). */
  vassouraNoDesenho?: () => ModoVassoura | null;
  /**
   * Spec 026 (parte 3): a Casa anos 80 (os toques da sala e do quarto, o sofá, se a criança está
   * lá dentro, a sala do núcleo) e o trilho da rampa de skate.
   */
  vilaCasa?: {
    tocar(
      qual: 'tv' | 'videocassete' | 'disco' | 'bau' | 'telefone' | import('./vila/casa').ToqueCasa,
    ): void;
    sentar(): boolean;
    dentro(): boolean;
    sala(): import('../jogo/casa').EstadoCasa;
    estado(): ReturnType<import('./vila/casa').CasaVila['estado']> & {
      corte: boolean;
      trilho: ReturnType<import('./vila/trilhoSkate').TrilhoSkate['estado']>;
      camLivre: boolean;
      camDist: number;
    };
  };
  somCasa?: () => ReturnType<SomCasa['info']> | null;
  /** Spec 039b (T04): a musiquinha do som tocando agora (testes). */
  somMoveis?: () => { tocando: string[]; pronto: boolean };
  /** Spec 039b (T04): quantos pratos postos na mesa esta tela viu (testes). */
  pratosVistos?: () => number;
  /** Spec 039b (T04): os móveis ligados perto, como o núcleo mandou (testes). */
  ligados?: () => readonly import('../nucleo/protocolo').MovelLigado[];
  /** Spec 026: toca um brinquedo do bairro (a tela da máquina mexe, o rádio liga, a fita rebobina). */
  vilaBrinquedo?: (qual: import('./vila/brinquedos').ToqueVila, i?: number) => void;
  /** Spec 026 (testes): o que os brinquedos do bairro mostram agora. */
  brinquedosVila?: () => ReturnType<import('./vila/brinquedos').BrinquedosVila['estado']> | null;
  /**
   * Spec 026 (parte 2): o passeio nos brinquedos do parque (sentar, sair, o toque de quem está
   * sentado) e os brinquedos de tocar.
   */
  vilaParque?: {
    sentado(): import('../jogo/parque').Sentado | null;
    lugar(): import('../jogo/parque').Lugar | null;
    progresso(): number;
    sentar(b: number): void;
    sair(): void;
    tocar(qual: ToqueParque, i?: number): void;
    /** O toque de quem está sentado (o empurrão da roda, o realejo); false se em pé. */
    toqueSentado(): boolean;
    /** Os carrinhos do bate-bate na tela agora (null: longe da pista). */
    carros(): readonly import('../cliente/bate').CarrinhoNaTela[] | null;
    /** O carrinho livre que a criança pegaria agora (-1: nenhum ao alcance). */
    carrinhoLivre(): number;
    /** Testes e medidas: a previsão do carrinho da criança e as batidas que ela já viu. */
    bate(): { pendentes: number; refeitos: number; maiorErro: number; seq: number; batidas: number };
  };
  /**
   * Spec 027 (parte 3, T33): os passeios de sentar da festa (o trem): sentar, sair, em qual lugar
   * está (também na fila da estação) e onde o boneco fica.
   */
  bailePasseios?: {
    sentado(): import('../jogo/passeiosBaile').NoPasseio | null;
    noLugar(): boolean;
    lugar(): import('../jogo/cadeiras').Lugar | null;
    sentar(b: number): void;
    sair(): void;
  };
  /** Testes e fotos (T34): o Trem das Risadas na tela (os carros, a fumacinha, os fantasminhas). */
  baileTrem?: () => ReturnType<import('./baile/trem').TremNaTela['estado']> | null;
  /** O toque, os testes e as fotos (T35): o carrossel de morcegos e o balanço de teia na tela. */
  baileBrinquedos?: () => import('./baile/brinquedos').EstadoBrinquedos | null;
  /** Testes e fotos (T36): os três arcos de lanternas da n9 na tela. */
  baileArcos?: () => import('./baile/arcos').EstadoArcos | null;
  /**
   * T36 (n10): sentada no trem, na janela do túnel: a volta (`vez`) e onde está o fantasminha mais
   * perto (a mãozinha da dica toca nele); null fora dela. `contou`: o tchau desta volta já contou.
   * `aVista`: nada entre a lente e ele (a parede do túnel, o morro, o trem, a criança).
   * `largura`: a largura da carinha dele na tela (px da página).
   */
  baileTchau?: () => { vez: number; ponto: [number, number, number]; contou: boolean; aVista: boolean; largura: number } | null;
  /** Testes: os tchaus mandados desta tela e os eventos `baileArco` e `baileTchau` que chegaram. */
  tchausMandados?: number;
  eventosVoltas?: (import('../nucleo/baileVoltas').EventoVoltas & { recebido: number })[];
  /** Testes: quantas vezes a criança entrou num passeio da festa. */
  baileSentou?: number;
  /** Testes: os eventos dos passeios (sentou, desceu) que chegaram do núcleo. */
  eventosPasseios?: (import('../nucleo/passeiosBaile').EventoPasseio & { recebido: number })[];
  /**
   * Spec 027 (parte 3, T33): sentada num brinquedo de tema, em qualquer mundo (o parque da Vila,
   * os passeios da festa), e o "Sair do brinquedo" da roda.
   */
  noBrinquedo?: () => boolean;
  sairDoBrinquedo?: () => void;
  /** Testes: quantas vezes a criança sentou e quantos toques de brinquedo do parque. */
  parqueSentou?: number;
  parqueToques?: number;
  /** Testes: quantas batidas do bate-bate apareceram na tela. */
  parqueBatidas?: number;
  somParque?: () => ReturnType<SomParque['info']> | null;
  /** Spec 026 (parte 2): o que o parque mostra agora (testes de tela). */
  parqueVila?: () => ReturnType<import('./vila/parque').RenderParque['estado']> | null;
  /**
   * Spec 026 (parte 2, etapa B): as missões do parque e os toques da Rua anos 80. `comando` vai
   * ao núcleo (ele confere a missão e o alcance); `rua` é a resposta da tela (o som, o aceno de
   * quem atende); `baloesAVista`: a missão dos balões está aberta para a criança.
   */
  /**
   * Spec 032: comprar nas barracas da Vila Neon. `comprar` vai ao núcleo (ele confere o alcance,
   * uma por vez, os 3 e a barrinha); a entrega aparece quando ele avisa (`vilaCompra`).
   */
  /** Spec 027 (T14): comprar nas barracas da festa (o mesmo jeito da Vila). */
  baileCompras?: {
    comprar(i: number): void;
    acenar(n: number): void;
    balcoes(): readonly import('../jogo/compra').Balcao[];
    estado(): ReturnType<import('./vila/compras').RenderCompras['estado']>;
  };
  vilaCompras?: {
    comprar(i: number): void;
    /** A vendedora `n` acena (o toque de quem já tem 3 do lanche). */
    acenar(n: number): void;
    balcoes(): readonly import('../jogo/compra').Balcao[];
    /** Testes: as entregas em curso. */
    estado(): ReturnType<import('./vila/compras').RenderCompras['estado']>;
  };
  vilaMissoes?: {
    comando(
      c:
        | { a: 'balao' | 'prenda'; i: number }
        | { a: 'feno' | 'cocho' | 'fita' }
        /** Parte 3B (f10): o brinquedo espalhado. */
        | { a: 'brinquedo'; i: number }
        /** 28 nov 2026: soltar o balão de presente da Dona Flor (a roda). */
        | { a: 'soltarBalao' },
    ): void;
    /** A criança daqui leva o balão de presente agora (o "Soltar balão" da roda aparece)? */
    comBalao(): boolean;
    rua(qual: 'orelhao' | 'fita' | 'vitamina' | 'revista' | 'campainha', i?: number): void;
    baloesAVista(sim: boolean): void;
    /** Parte 3B (f10): os brinquedos espalhados que a criança vê. */
    espalhados(v: readonly [boolean, boolean, boolean]): void;
    /** Testes: o que as missões mostram e quantos toques da rua soaram. */
    estado(): ReturnType<import('./vila/missoesParque').RenderMissoesParque['estado']> & {
      toquesDaRua: number;
      falaDoOrelhao: number;
      comBalao: string[];
    };
  };
  /** Parte 3B (testes): o que as missões da casa mostram (os espalhados, o voo, a fatia). */
  vilaMissoesCasa?: () => ReturnType<import('./vila/missoesCasa').RenderMissoesCasa['estado']> | null;
  /** Etapa B (testes): onde está agora o balão fugido `i` (mundo). */
  balaoFugido?: (i: number) => [number, number, number];
  somRua?: () => ReturnType<SomRua['info']> | null;
  /** Spec 026: as peças da Vila Neon vivas, as sem chão (sempre 0) e os sósias. */
  vilaPecas?: () => {
    chunks: number;
    malhas: number;
    triangulos: number;
    semChao: number;
    sosias: {
      nome: string;
      caixa: { x0: number; z0: number; x1: number; z1: number };
      visivel: boolean;
    }[];
    sosiaEmDobro: string[];
  } | null;
  povoados?: () => {
    id: string;
    cx: number;
    cz: number;
    h: number;
    moradores: number;
    porteira?: [number, number];
    foraPorteira?: [number, number];
  }[];
  chunksCarregados: number;
  fps: number;
  escalaResolucao: number;
  /** Efeitos tirados pelo celular sem folga (0 nenhum; ver ALIVIO_MAX em resolucao.ts). */
  alivioEfeitos?: number;
  /** Hora do dia em [0, 1): 0 meia-noite, 0.5 meio-dia. Gravável nos testes. */
  /** Leva o jogador para o topo do terreno em (x, z) (testes e capturas). */
  teleportar?: (x: number, z: number, y?: number) => void;
  /**
   * Spec 040 (testes): o abrigo de quem ouve (fora, dentro com porta aberta ou fechado), o tamanho
   * da última medida e os alvos do caminho de fora no motor de som.
   */
  abrigo?: () => {
    estado: 'fora' | 'aberto' | 'fechado';
    colunas: number;
    leituras: number;
    medidas: number;
    alvo: { corteHz: number; ganhoDb: number; chuvaCorteHz: number; chuvaGanhoDb: number };
  };
  /** Esboços e testes: um lote de edições de uma vez (valor = bloco | meta << 8), em pedaços de 4096. */
  editarLote?: (lote: { x: number; y: number; z: number; v: number }[]) => void;
  /** Pausa o relógio do dia (testes e capturas). */
  salvar?: (comMiniatura?: boolean) => Promise<boolean>;
  ultimoSalvamento?: number;
  mundo?: MetaMundo;
  pausarDia?: boolean;
  posicao?: number[];
  rotacao?: number[];
  interagir?: (acao: AcaoInteracao) => boolean;
  selecionarSlot?: (i: number) => void;
  apontar?: (yaw: number, pitch: number) => void;
  /**
   * Spec 027, parte 3 (fotos): a câmera que segue o boneco vai direto para ele no próximo quadro
   * (desenhando por software, um quadro a cada poucos segundos, ela fica para trás de quem anda).
   */
  encaixarCamera?: () => void;
  bloco?: (x: number, y: number, z: number) => number;
  meta?: (x: number, y: number, z: number) => number;
  /**
   * Spec 016: quem colocou o bloco (null: natural, ar ou célula sem edição), com a mesma conta do
   * núcleo (`donoNaCelula`) na cópia do cliente.
   */
  donoDoBloco?: (x: number, y: number, z: number) => string | null;
  /** Spec 016: apelido guardado de quem colocou blocos (mesmo fora do mundo agora). */
  apelidoDoDono?: (id: string) => string | undefined;
  /** Spec 016: id deste jogador e do dono do mundo (no aparelho, os dois são o jogador local). */
  voce?: string;
  donoDoMundo?: string;
  /**
   * Spec 016: por que o bloco da mira não quebra (null: quebra), com a mesma regra do núcleo,
   * e se o cadeadinho está à vista (mira do centro ou dedo).
   */
  protecaoNaMira?: () => RecusaProtecao | null;
  cadeado?: { visivel: boolean; x: number; y: number };
  hora?: number;
  definirBloco?: (x: number, y: number, z: number, b: number, meta?: number) => boolean;
  slotAtivo?: number;
  destaqueVisivel?: boolean;
  malhasAtivas?: number;
  /** Medição de desempenho: chamadas de desenho somadas desde o início, malhas na cena. */
  desenho?: () => { chamadas: number; malhas: number; ativas: number };
  /** A cena do Babylon (só para medir nos testes: ligar e desligar efeitos, contar malhas). */
  cenaBabylon?: () => Scene;
  remalhasConcluidas?: number;
  /** Tempo da última edição até a malha do chunk aparecer (ms). */
  latenciaEdicaoMs?: number;
  remalhaMs?: number;
  aplicadasNoUltimoQuadro?: number;
  /** Os outros jogadores no mundo (com amigos). */
  outrosJogadores?: () => {
    id: string;
    apelido: string;
    x: number;
    y: number;
    z: number;
    golpeando?: boolean;
    acoes?: [number, number, number] | null;
    /** Para onde o boneco do amigo está virado e para onde ele olha (rad). */
    yawCorpo?: number;
    yawOlhar?: number;
  }[];
  /**
   * Testes (spec 017): amigos de mentirinha na tela, com a aparência dada (capturas das
   * fantasias e medida de desempenho com amigos fantasiados). Lista vazia tira todos.
   */
  amigosDeTeste?: (
    lista: Array<{
      id: string;
      aparencia: Record<string, unknown>;
      x: number;
      y: number;
      z: number;
      yaw?: number;
      vel?: number;
      correndo?: boolean;
      /** Spec 027 (T22): o que ele segura (a sacola de doces, com a contagem). */
      mao?: string;
      maoQtd?: number;
    }>,
  ) => void;
  /**
   * Testes (spec 027, T08): o pelo do monstrinho dos próximos bonecos montados (as três versões
   * lado a lado para o dono escolher); null volta ao pelo em uso.
   */
  peloDeTeste?: (estilo: EstiloPelo | null) => void;
  /** Tempo médio da lógica de cada quadro na linha principal, fora o desenho (ms). */
  logicaQuadroMs?: number;
  /** Spec 042 (medida): tempo médio do `scene.render()` na linha principal (ms). */
  desenhoQuadroMs?: number;
  atmosfera?:{ noite: number; crepusculo: number };
  itensSoltos?: number;
  /** Spec 014 (testes): fantasmas da obra desenhados, blocos postos neles, obras feitas e colheres. */
  fantasmasObra?: number;
  obraColocados?: number;
  obrasFeitas?: number[];
  colherRecebida?: number;
  /** Spec 023 (testes): eventos `alma` recebidos do núcleo. */
  almaEventos?: number;
  usarOuColocar?: () => void;
  fantasmaNaMira?: () => { x: number; y: number; z: number; bloco: number } | null;
  voar?: (v: boolean) => void;
  /** Spec 014 (testes): as células vazias das obras abertas perto (a próxima camada primeiro). */
  fantasmasPerto?: () => { x: number; y: number; z: number; bloco: number; canteiro: number }[];
  /** Spec 014 (T14, testes): os veículos desenhados, o custo e os eventos que chegaram. */
  veiculos?: () => VeiculoNaTela[];
  custoVeiculos?: () => ReturnType<RenderVeiculos['custo']> | null;
  eventosVeiculos?: { id: number; o: string; t: number }[];
  /** Spec 014 (T14, testes): onde fica o ponto s da volta do veículo id. */
  poseVeiculo?: (id: number, s: number) => { x: number; z: number; yaw: number };
  /** Spec 014 (T15, testes): veículos desenhados com roda ou canto fora da pista (vazio: ok). */
  veiculosForaDaPista?: () => string[];
  /** Spec 014 (T15, testes): a régua da rua (volumes da trilha e da natureza; null: os de sempre). */
  volumesAmbiente?: (musica: number | null, natureza: number | null, vozes?: number | null) => void;
  tocarSorvete?: (qual: 'inteira' | 'frase') => void;
  /** Spec 014 (T15, testes): cala os sons dos veículos (a régua da rua sem eles). */
  calarVeiculos?: (mudo: boolean) => void;
  /** 014c (testes): um toque de veículo agora, cheio (uí-uí, freio a ar, buzina). */
  tocarToqueVeiculo?: (qual: 'uiui' | 'freio' | 'buzina' | 'ambulancia' | 'bombeiros') => void;
  /** Spec 014 (T15, testes): grava o som do jogo (a saída do motor), PCM 16 bits em base64. */
  gravarSom?: (segundos: number) => Promise<{ taxa: number; l: string; r: string } | null>;
  /** Spec 026 (testes): termina a gravação do som agora. */
  pararSom?: () => void;
  /** Spec 014 (T14, testes): os motores que tocam, a musiquinha e os toques. */
  somVeiculos?: () => ReturnType<SomVeiculos['info']> & { tocados: string[] };
  blocoGerado?: (x: number, y: number, z: number) => number;
  /** Solta um item no chão (dur: durabilidade restante de ferramentas). */
  soltarItem?: (item: string, qtd: number, x: number, y: number, z: number, dur?: number) => void;
  /**
   * Joga um item no chão de propósito, para a frente do boneco (dar a um amigo). Quem jogou
   * só pega de volta depois de um tempinho. `slot`: de onde sai (Q tira do que está na mão).
   */
  jogarItem?: (item: string, qtd: number, dur?: number, slot?: number) => void;
  /** Itens no chão como esta tela vê (testes). */
  itensNoChao?: () => { item: string; qtd: number; x: number; y: number; z: number }[];
  modo?: ModoJogo;
  /** Spec 026 (testes): as caixas das peças da Vila Neon (x0, y0, z0, x1, y1, z1). */
  caixasDasPecas?: () => readonly (readonly number[])[];
  /** Spec 026 (testes): quanto o boneco está dentro do bicho ou morador mais encostado (0: nada). */
  dentroDeBicho?: () => { pen: number; tipo: string | null };
  controleDireto?: {
    olhar: (dx: number, dy: number) => void;
    mover: (frente: number, direita: number) => void;
    tecla: (acao: 'pular' | 'correr' | 'rapido', ativo: boolean) => void;
    quebrar: (ativo: boolean) => void;
    usar: () => void;
    /** Toque: aponta para o ponto tocado (coordenadas CSS do canvas); null volta à mira central. */
    mirar: (x: number, y: number) => void;
    soltarMira: () => void;
    /** Pinça: multiplica a distância da câmera. */
    zoom: (fator: number) => void;
    /** Dedo arrastando a câmera. */
    arrastar: (ativo: boolean) => void;
    /** Toque rápido na tela: ataca a criatura tocada ou usa/coloca no ponto. */
    tocar: () => void;
    /**
     * O dedo aponta um bloco longe demais (e nada mais vale ali: nem bicho no caminho nem
     * comida na mão): o toque e o segurar não fariam nada.
     */
    dedoLonge: () => boolean;
    /** Aviso sem palavras de "longe demais": um som baixinho. */
    avisarLonge: () => void;
    voando: () => boolean;
  };
  musica?: string;
  precipitacao?: { chuva: number; neve: number; taxa: number };
  biomaAtual?: string;
  /** Cores do chunk para o mapa; null se o chunk ainda não chegou do worker. */
  mapaChunk?: (cx: number, cz: number) => Uint8ClampedArray | null;
  modoFoto?: {
    ativo: () => boolean;
    alternar: () => boolean;
    /** Avisa ao ligar e desligar (por qualquer caminho); devolve como parar de ouvir. */
    aoMudar: (f: (ativo: boolean) => void) => () => void;
    filtro: (f: string) => void;
    desfoque: (v: number) => void;
    fov: (g: number) => void;
    capturar: (porCima?: (c: CanvasRenderingContext2D, w: number, h: number) => void) => string;
    /** A câmera de frente para o boneco (selfie). */
    selfie: () => boolean;
    /** Spec 023: a câmera num lugar (provador girando, capturas). */
    posicionar?: (x: number, y: number, z: number) => boolean;
  };
  infoMundo?: string;
  definirClima?: (t: TipoClima) => void;
  definirDia?: (d: number) => void;
  /** Dia atual (contado desde o início do mundo). */
  dia?: () => number;
  criaturas?: () => {
    id: number;
    profissao?: string;
    /** Spec 027: o morador de posto ("povoado:n"), para os testes de tela acharem cada um. */
    morador?: string;
    tipo: string;
    x: number;
    y: number;
    z: number;
    domada: boolean;
    vida: number;
    /** Spec 013: bicho criado. */
    criado?: boolean;
    estado?: string;
  }[];
  invocar?: (
    tipo: TipoCriatura,
    x: number,
    y: number,
    z: number,
    extra?: { criado?: boolean; domada?: boolean },
  ) => void;
  /** Spec 019 (só nos testes de tela): golpeia o bicho pelo núcleo, como o clique faz. */
  atacarCriatura?: (id: number) => void;
  /** Spec 019 (só nos testes de tela): as vozes e golpes que tocaram (`gravada:ai:cervo`...). */
  sonsTocados?: () => string[];
  /** Spec 019 (só nos testes de tela): o pacote de vozes do tema. */
  vozesGravadas?: () => { pronto: boolean; falhou: boolean; decodificadas: number };
  /** Spec 040 (só nos testes de tela): a régua da chuva nos três estados do abrigo. */
  reguaChuva?: () => Promise<ResultadoReguaChuva>;
  /** Testes que constroem: põe o kit de blocos na barra (o mundo novo começa vazio). */
  darKit?: () => void;
  /** Testes e capturas: a lavoura avança como se tantos segundos tivessem passado. */
  crescerLavoura?: (segundos: number) => void;
  /** Spec 013: corações na tela agora (testes da criação). */
  coracoes?: () => number;
  /** Spec 032: onde fica a mão da criança na tela (null: fora da tela). */
  maoNaTela?: () => { x: number; y: number } | null;
  /** Spec 032: onde fica a boca da criança na tela (null: fora da tela). */
  bocaNaTela?: () => { x: number; y: number } | null;
  /** Spec 032: a criança está comendo agora? */
  comendo?: () => boolean;
  /**
   * Spec 032: a criança está perto de uma barraca ou no meio de uma compra (a dica de comer
   * espera: a da barraca vem antes, e a entrega fica limpa na tela).
   */
  pertoDeComprar?: () => boolean;
  /** Spec 032 (testes e fotos): come a comida da mão, como o toque. */
  comer?: () => void;
  /** Spec 032 (fotos): para onde o corpo do boneco da criança está virado (rad). */
  yawBoneco?: () => number;
  /** Spec 032 (só fotos de teste): trava o corpo num rumo (null solta). */
  travarYaw?: (yaw: number | null) => void;
  /** Spec 032 (só testes de tela): o ajuste da comida na boca. */
  ajusteComer?: {
    pose: { braco: number; abre: number; feliz: number };
    mao: { pos: [number, number, number]; giro: [number, number, number] };
    boca: { folga: number; afasta: number; rumo: [number, number, number] };
  };
  /** Spec 032 (testes): a refeição da criança agora (null sem refeição). */
  refeicao?: () => ReturnType<Refeicoes['estado']>;
  /** Spec 032 (testes): a refeição de um amigo (null sem refeição). */
  refeicaoDoAmigo?: (id: string) => ReturnType<Refeicoes['estado']>;
  /**
   * Spec 023: os comandos da alma para o núcleo (o HUD e a banca das próximas fases usam
   * estes; o resultado volta nos eventos `brumaluz:alma`).
   */
  alma?: {
    /** A missão do cartão do HUD (uma aberta; null: a primeira). */
    fixar: (missao: string | null) => void;
    /** Compra na banca do mundo, com o saldo do aparelho (a resposta: almaCompra). */
    comprarBanca: (item: string, saldo: number) => void;
  };
  /** Spec 015 (testes): gestos do jogador, roda aberta e moradores acenando. */
  gestos?: {
    fazer: (g: import('../personagem/gestos').IdGesto) => boolean;
    roda: () => boolean;
    /** Qual lista a roda mostra: 'menu', 'gestos' ou null (fechada). */
    menu: () => 'menu' | 'gestos' | null;
    local: () => { gesto: string | null; balao: string | null };
    moradores: () => { id: number; gesto: string | null; balao: string | null }[];
  };
  /**
   * Spec 016 (só nos testes de tela): o que a proteção do mundo diz da célula, e a tinta
   * que pinta as células protegidas num raio em volta do jogador (0 apaga; devolve quantas).
   */
  protecao?: (x: number, y: number, z: number) => import('../world/protecao').NomeProtecao;
  tingirProtecao?: (raio?: number, so?: import('../world/protecao').NomeProtecao[]) => number;
  /** 014c (testes de tela): bichos sem cérebro levados pela captura (posição a cada quadro). */
  desfile?: (
    lista: {
      id: number;
      tipo: TipoCriatura;
      x: number;
      y: number;
      z: number;
      yaw: number;
      noChao?: boolean;
      estado?: string;
    }[],
  ) => void;
  /** Vitrine dos testes: um bicho parado, sem cérebro, com o desenho do jogo. */
  estatua?: (
    tipo: TipoCriatura | 'morador',
    x: number,
    y: number,
    z: number,
    yaw: number,
    morador?: { profissao: import('../world/povoado').Profissao; n: number },
  ) => void;
  sobrevivencia?: SobrevivenciaCliente;
  /** Qualidade das peças de brinquedo escolhida (celular: 'baixo'). */
  detalhe?: 'alto' | 'baixo';
  /** Blocos quebrados que somem no desenho até a malha nova chegar (D1). */
  blocosOcultos?: () => number[][];
  /** Capturas: respingo de água num ponto (gotinhas e roda de ondinhas). */
  respingo?: (x: number, y: number, z: number, forca?: number) => void;
  /** Testes e capturas: dispara um movimento (golpe, comer, pulo, colocação). */
  animar?: (evento: import('../player/animacao').EventoAnimacao) => void;
  /** Testes: espera o núcleo processar o que já foi mandado. */
  sincronizar?: () => Promise<void>;
  renascer?: () => void;
  /** Spec 016: "Voltar para casa" (a cama ou o ponto de nascer). */
  voltarCasa?: () => void;
  /** Spec 021: achar o amigo (carinhas, trilha, pular para perto e chamar). */
  acharAmigo?: import('./acharAmigo').ApiAcharAmigo;
  /** Testes: os pés do jogador (a posição de depuração é a da câmera). */
  jogadorPes?: () => [number, number, number];
  definirSpawn?: (x: number, z: number) => void;
  inventario?: import('../jogo/inventario').Inventario;
  alvo?: { x: number; y: number; z: number; normal: Vec3 } | null;
  barramento?: Barramento;
  minerar?: (
    segundos: number,
    segurando?: boolean,
  ) => { quebrou: boolean; progresso: number; estagio: number };
  mineracao?: { segurando: boolean; progresso: number; estagio: number };
  rachadura?: { visivel: boolean; estagio: number };
  fx?: { particulas: number };
  audio?: { estado: string; vozes: number; mudo: boolean; ambiente?: boolean };
  /** Spec 019 (só nos testes de tela): a trilha gravada do mundo. */
  trilha?: {
    info(): InfoTrilha;
    forcar(p: Partial<EstadoTrilha> | null): void;
    abrirTudo(): Promise<void>;
  };
  /** A câmera de terceira pessoa (spec 015): o jogo só tem esta. */
  camera?: {
    /** Distância atual (com o desvio de paredes) e a pedida pelo zoom, em blocos. */
    distancia: () => number;
    zoom: () => number;
    /** Aproxima (negativo) ou afasta (positivo); devolve o zoom novo. */
    aproximar: (delta: number) => number;
    definirZoom: (d: number) => number;
    /** Opacidade do boneco do jogador (1 normal; < 1 com a câmera perto demais). */
    opacidadeBoneco: () => number;
    /** Desviando de uma parede (chegou perto por causa de um bloco). */
    desviando: () => boolean;
    posicao: () => [number, number, number];
    /** O ponto que a câmera olha (a mira do centro passa por ele). */
    pivo: () => [number, number, number];
    /** Yaw do corpo do boneco do jogador (solto da câmera). */
    yawCorpo: () => number;
    /** Dedo arrastando a câmera (ela nunca gira sozinha enquanto isso). */
    arrastar: (ativo: boolean) => void;
    /** Spec 030: a criança está mexendo na câmera (dedo arrastando ou mexeu há pouco)? */
    mexendo?: (segundos?: number) => boolean;
    /** Spec 030: a câmera vira sozinha (a virada macia; não conta como a criança mexer). */
    virar?: (yaw: number, pitch: number) => void;
  };
  personagem?: {
    /** Spec 027, parte 2 (testes): a opacidade do boneco desta criança agora (1: inteiro). */
    opacidade?: () => number;
    aparencia: () => Aparencia;
    definir: (parcial: Partial<Aparencia>) => void;
    visivel: () => { corpo: boolean };
    malhas: () => number;
    /** Peças do item que o boneco segura (0 com a mão vazia). */
    malhasMao: () => number;
    pose: () => Pose;
    /** Bloco que o boneco segura na mão (null: vazia ou item). */
    maoBloco: () => number | null;
    nomeExibido: () => string;
    girarCorpo?: (rad: number) => void;
    /** Inclinação, curva e passada do corpo vivo (testes). */
    corpo: () => import('../personagem/vida').SaidaCorpo | null;
    /**
     * Como o boneco está sendo desenhado (testes): quantas malhas vão na fila transparente e
     * a menor visibilidade.
     */
    desenho?: () => { malhas: number; transparentes: number; menorVisibilidade: number };
    /** Spec 023 (testes): o bichinho premium que segue e os efeitos da cena. */
    bichoPremium?: () => ReturnType<NonNullable<Personagem['bichoPremium']>> | null;
    efeitosPremium?: () => ReturnType<EfeitosPremium['contar']>;
    /** Spec 023: o puf de brilho no boneco (vestiu um premium). */
    festaPremium?: () => void;
    /**
     * Spec 023: o bichinho premium sozinho num lugar, virado para `yaw` (vitrine da lojinha,
     * provador e capturas); null tira.
     */
    vitrineBicho?: (id: string | null, x?: number, y?: number, z?: number, yaw?: number) => void;
    /**
     * Spec 023 (provador da lojinha): o boneco veste estes premium só nesta tela (nada vai pela
     * rede nem fica guardado); null volta ao que a criança veste de verdade.
     */
    provar?: (premium: import('../personagem/aparencia').PremiumVestido | null, montada?: boolean) => void;
    /**
     * Spec 036 (T04): monta no brinquedo de andar vestido (com o puf e o som), quando pode.
     * `trocou`: o brinquedo acabou de trocar com ela já montada (só o puf e o som do novo).
     * Devolve se montou.
     */
    montar?: (trocou?: boolean) => boolean;
    /** Spec 036 (T04): desce do brinquedo (o puf); devolve se desceu. */
    descer?: () => boolean;
    /** Spec 036 (T04): pode montar agora (no vestido, ou no brinquedo `id`)? */
    podeMontar?: (id?: string) => boolean;
    /** Spec 036 (testes): por que não pode montar agora (null: pode). */
    motivoSemMontar?: (id?: string) => MotivoSemMontar | null;
    /** Spec 036: o brinquedo em que ela está montada, ou null. */
    montado?: () => string | null;
  };
  /** Spec 036 (testes): quantas vezes a criança montou ou desceu (com o puf). */
  montarTrocas?: number;
  /** Spec 036 (testes): o desenho do boneco dela está montado agora? */
  montadoNoDesenho?: () => boolean;
  /** Spec 036 (testes): quantas vezes o boneco dela foi refeito inteiro. */
  bonecoRefeito?: number;
  /**
   * Testes: o que o dedo pegaria no ponto da tela (coordenadas CSS do canvas): o bloco, a
   * distância dos olhos ao ponto atingido e se está no alcance do toque.
   */
  alvoDoDedo?: (
    x: number,
    y: number,
  ) => { x: number; y: number; z: number; distancia: number; alcanca: boolean } | null;
  /**
   * Testes (spec 033): o que um toque em (x, y) faria agora (o fantasma da obra ou o bloco e a
   * face), sem tocar. A criança simulada da 022 mede a mira com isto.
   */
  preverToque?: (
    x: number,
    y: number,
  ) => {
    fantasma: { x: number; y: number; z: number } | null;
    alvo: { x: number; y: number; z: number; normal: Vec3 } | null;
  };
  /** Testes: o bloco que o destaque (contorno) marca agora, ou null. */
  destaque?: () => { x: number; y: number; z: number } | null;
  /** Spec 039b (testes): a caixa do contorno da mira (x0, y0, z0, x1, y1, z1, da célula mirada). */
  caixaDoDestaque?: () => number[] | null;
  /** Testes: onde um ponto do mundo aparece na tela (coordenadas CSS), ou null atrás da câmera. */
  telaDoPonto?: (x: number, y: number, z: number) => { x: number; y: number } | null;
  /**
   * A caixa do boneco da criança na tela (coordenadas CSS), das peças à vista: a mãozinha da
   * obra não aponta para um bloco que o corpo tapa. Null sem o boneco à vista.
   */
  caixaDoBonecoNaTela?: () => { x0: number; y0: number; x1: number; y1: number } | null;
  /** Testes: vira o olhar para o centro da tela mirar este ponto do mundo. */
  mirarPonto?: (x: number, y: number, z: number) => void;
  /** Mira um bloco pelo centro da tela (testes): yaw e pitch para o raio da câmera passar no centro dele. */
  mirarBloco?: (x: number, y: number, z: number, normal?: Vec3) => boolean;
}

declare global {
  interface Window {
    __brumaluz?: EstadoDepuracao;
  }
}

/** O que a tela sabe da sobrevivência (o núcleo é o dono): estado e atalhos de teste. */
export interface SobrevivenciaCliente {
  readonly estado: EstadoSobrevivencia;
  dano(qtd: number, causa?: CausaDano): void;
  /** Testes: conta um pulo. */
  pulo(correndo?: boolean): void;
}

export interface OpcoesCena {
  config?: GerenciadorConfig;
  mundo?: MetaMundo;
  dados?: DadosMundo;
  repo?: RepositorioMundos;
  /** Conexão com o núcleo (padrão: servidor local num Web Worker). */
  conexao?: Conexao;
  /**
   * Spec 016, na nuvem: o id deste jogador e o do dono do mundo (para saber de quem é cada
   * bloco). Padrão: o jogador local, dono de tudo o que colocou.
   */
  identidade?: { voce: string; donoDoMundo: string };
  /**
   * Spec 029 (só a página de medida, ?medir=webgpu): o motor já criado (WebGPU). Sem ele, o
   * WebGL2 de sempre.
   */
  motor?: AbstractEngine;
}

/** Sistema que guarda estado próprio no salvamento do mundo (inventário, vida, mapa...). */
export interface Salvavel {
  salvar(): unknown;
}

export function criarCena(
  canvas: HTMLCanvasElement,
  hotbar: Hotbar = criarHotbar(),
  opcoes: OpcoesCena = {},
) {
  const semente = opcoes.mundo?.semente ?? SEMENTE_PADRAO;
  const temaAtual = tema();
  const modo: ModoJogo = opcoes.mundo?.modo ?? 'criativo';
  document.body.dataset.modo = modo;
  // Spec 019: a trilha gravada do tema (baixa quando o mundo fica pronto, toca quando o som liga)
  const trilha = criarTrilhaMundo(temaDoSom(temaAtual.id), {
    sobrevivencia: modo === 'sobrevivencia',
  });
  const sinaisTrilha = new SinaisTrilha();
  antesDeSair(() => {
    const antes = trilha.info().medidas;
    trilha.soltar();
    if (ehTesteDeTela()) {
      try {
        const depois = trilha.info().medidas;
        sessionStorage.setItem(
          CHAVE_TRILHA_SAIDA,
          JSON.stringify({ tema: temaAtual.id, antes, depois }),
        );
      } catch {
        // sem sessionStorage: o teste não vê, o jogo segue
      }
    }
  });
  const inventario = hotbar.inventario;
  const invSalvo = opcoes.dados?.extras?.['inventario'] as { ativo?: number } | undefined;
  if (invSalvo) {
    inventario.carregar(invSalvo);
    if (typeof invSalvo.ativo === 'number') hotbar.selecionar(invSalvo.ativo);
  } else if (modo === 'sobrevivencia') {
    for (let i = 0; i < inventario.slots.length; i++) inventario.definir(i, null);
  }
  const dadosIniciais = opcoes.dados;
  const salvaveis = new Map<string, Salvavel>();
  const estado: EstadoDepuracao = {
    ready: false,
    chunksCarregados: 0,
    fps: 0,
    escalaResolucao: 1,
    destaqueVisivel: false,
    malhasAtivas: 0,
    remalhasConcluidas: 0,
    remalhaMs: 0,
    aplicadasNoUltimoQuadro: 0,
  };
  window.__brumaluz = estado;
  estado.tema = temaAtual.id;
  if (temaAtual.ceu.planeta) estado.astro = [...temaAtual.ceu.planeta.direcao];
  estado.cidade = () => cidadeDoMundo(semente);
  estado.canto = () => cantoDoMundo(semente);
  estado.sitios = () => {
    const j = controle.jogador;
    return povoadosPerto(j.x, j.z, 220, semente)
      .filter((p) => p.lotes.some((l) => l.uso))
      .sort((a, b) => Math.hypot(a.cx - j.x, a.cz - j.z) - Math.hypot(b.cx - j.x, b.cz - j.z));
  };
  estado.povoados = () => {
    const j = controle.jogador;
    return povoadosPerto(j.x, j.z, 900, semente)
      .sort((a, b) => Math.hypot(a.cx - j.x, a.cz - j.z) - Math.hypot(b.cx - j.x, b.cz - j.z))
      .map((p) => ({
        id: p.id,
        cx: p.cx,
        cz: p.cz,
        h: p.h,
        moradores: p.moradores.length,
        // sítio: a porteira do primeiro cercado e a célula de fora (medição e capturas)
        ...(p.currais?.[0]
          ? { porteira: p.currais[0].portao, foraPorteira: p.currais[0].fora }
          : {}),
      }));
  };

  // Sem preserveDrawingBuffer: GPUs de celular descartam o buffer a cada quadro (menos banda).
  // Capturas e miniaturas renderizam um quadro e leem o canvas na mesma tarefa.
  const engine: AbstractEngine =
    opcoes.motor ?? new Engine(canvas, false, { preserveDrawingBuffer: false, stencil: true });
  const scene = new Scene(engine);
  // contador interno do Babylon (sem SceneInstrumentation ele só soma: a medição faz a conta)
  estado.cenaBabylon = () => scene;
  estado.desenho = () => ({
    chamadas: (engine as unknown as { _drawCalls?: { current: number } })._drawCalls?.current ?? 0,
    malhas: scene.meshes.length,
    ativas: scene.getActiveMeshes().length,
  });
  const cor = new Color3(...PALETA.nevoa);
  scene.clearColor = new Color4(cor.r, cor.g, cor.b, 1);
  scene.fogMode = Scene.FOGMODE_EXP2;
  scene.fogColor = cor;
  scene.fogDensity = DENSIDADE_NEVOA;
  scene.ambientColor = new Color3(...PALETA.sombra);

  const camera = new UniversalCamera('camera', new Vector3(8, 45, 8), scene);
  camera.minZ = 0.1;
  camera.maxZ = 300;
  const cameraVisao = new UniversalCamera('camera-visao', camera.position.clone(), scene);
  cameraVisao.minZ = camera.minZ;
  cameraVisao.maxZ = camera.maxZ;
  cameraVisao.fov = camera.fov;
  cameraVisao.inputs.clear();
  scene.activeCamera = cameraVisao;
  // o jogo não usa picking do Babylon no movimento do ponteiro
  scene.skipPointerMovePicking = true;
  // a câmera de terceira pessoa (spec 015): segue o boneco, desvia de blocos, zoom
  const toqueCamera = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  // spec 033: no celular a câmera começa mais afastada (em pé um pouco mais que deitado)
  let zoomComeco = zoomInicialToque(innerWidth, innerHeight);
  const orbita = toqueCamera
    ? criarCameraOrbita(zoomComeco, ALTURA_PIVO_TOQUE)
    : criarCameraOrbita();
  /**
   * Spec 027, parte 2 (t32): quanto a lente inclina para baixo além do olhar (rad), sem mexer onde
   * a câmera está: no espelho, na prova da fantasia e na chegada do escorregador, a criança sobe na
   * tela até caber acima da interface.
   */
  let inclinacaoLente = 0;
  /** E quanto ela gira de lado (rad; t33: no espelho, a criança no meio da largura). */
  let giroLente = 0;
  if (toqueCamera) {
    // spec 033: celular deitado com a roleta do menu aberta: a vista baixa um pouco e o boneco
    // fica inteiro acima da bandeja (em pé sobra tela e nada muda)
    let roletaAberta = false;
    const vistaDaRoleta = () =>
      orbita.baixarVista(roletaAberta && innerWidth > innerHeight ? VISTA_BAIXA_ROLETA : 0);
    addEventListener(EVENTO_ROLETA, (e) => {
      roletaAberta = !!(e as CustomEvent<{ aberta?: boolean }>).detail?.aberta;
      vistaDaRoleta();
    });
    addEventListener('resize', vistaDaRoleta);
  }
  if (toqueCamera)
    // virou o celular sem mexer na pinça: a distância de começo segue a tela
    addEventListener('resize', () => {
      const novo = zoomInicialToque(innerWidth, innerHeight);
      if (Math.abs(orbita.zoom() - zoomComeco) < 1e-6 && novo !== zoomComeco)
        orbita.definirZoom(novo);
      zoomComeco = novo;
    });
  const edicoes = criarEdicoes(semente);
  if (dadosIniciais) edicoes.importar(dadosIniciais.edicoes);
  // spec 016: quem colocou cada bloco (a tabela do núcleo; muda pelos quadros)
  edicoes.donos.importar(sanearDonos(dadosIniciais?.extras?.['donos']));
  const voce = opcoes.identidade?.voce ?? JOGADOR_LOCAL;
  const donoDoMundo = opcoes.identidade?.donoDoMundo ?? JOGADOR_LOCAL;
  /** Apelidos de quem já esteve no mundo nesta sessão (o dono não entra na tabela de donos). */
  const apelidosVistos = new Map<string, string>();
  // mundo de antes dos povoados: na primeira carga depois deles, congela a lista de
  // regiões sem povoado (as editadas e as em volta de onde o jogador está) e salva
  // com o mundo; nas cargas seguintes vale a lista salva, então nada some nem aparece
  const salvoPovoados = dadosIniciais?.extras?.['povoados'] as
    | { semPovoado?: string[] }
    | undefined;
  const semPovoado: string[] = salvoPovoados?.semPovoado
    ? [...salvoPovoados.semPovoado]
    : (opcoes.mundo?.versao ?? 1) < 2 && dadosIniciais
      ? (() => {
          const r = new Set<string>();
          for (const k of Object.keys(dadosIniciais.edicoes)) {
            const [cx, cz] = k.split(',').map(Number);
            r.add(regiaoDoChunk(cx, cz));
          }
          const j = dadosIniciais.jogador;
          const pontos = j ? [[j.x, j.z]] : [];
          const n = encontrarNascimento(semente);
          pontos.push([n.x, n.z]);
          for (const [x, z] of pontos) {
            const rx = Math.floor(x / 128);
            const rz = Math.floor(z / 128);
            for (let dx = -1; dx <= 1; dx++)
              for (let dz = -1; dz <= 1; dz++) r.add(`${rx + dx},${rz + dz}`);
          }
          return [...r];
        })()
      : [];
  definirRegioesSemPovoado(semPovoado);
  // spec 031: o lugar do canto das missões, a mesma conta do núcleo (gravado, ou o primeiro
  // lugar bom sem construção de ninguém) e o que veio no "bem-vindo" da nuvem
  {
    const candidatos = candidatosDoCanto(semente);
    const salvo = (dadosIniciais?.extras?.['canto'] as { escolha?: unknown } | undefined)?.escolha;
    let escolha = 0;
    if (
      typeof salvo === 'number' &&
      Number.isInteger(salvo) &&
      salvo >= -1 &&
      salvo < candidatos.length
    )
      escolha = salvo;
    else if (candidatos.length && dadosIniciais) {
      const editadas = colunasEditadas(dadosIniciais.edicoes);
      escolha = escolherCanto(candidatos, (x, z) => editadas.has(`${x},${z}`));
    }
    definirEscolhaDoCanto(escolha);
  }
  /**
   * Spec 014 (T06): as obras do canteiro (as feitas mudam a geração da cidade, como no
   * núcleo): os nomes da placa de cada uma e a lista das feitas, antes de qualquer chunk.
   */
  const obrasDoMundo = new Map<number, { nomes: string[]; feita: boolean }>();
  for (const [k, o] of Object.entries(sanearObras(dadosIniciais?.extras?.['obras'])))
    obrasDoMundo.set(Number(k), { nomes: nomesDaObra(o), feita: !!o.feita });
  definirObrasFeitas([...obrasDoMundo].filter(([, o]) => o.feita).map(([n]) => n));
  // testes de tela (T11): as obras feitas do mundo aberto, não só as feitas nesta sessão
  estado.obrasFeitas = obrasFeitas();
  // blocos-base compartilhados (chegam do worker junto com a malha)
  const provedor = criarProvedorBlocos(semente);
  /**
   * Spec 016: o que o mundo construiu e quem pôs cada bloco, com a mesma regra do núcleo: o
   * cliente prevê a recusa (cadeado, rachadura que não começa e o aviso) e nada pisca.
   */
  const protecaoMundo = criarProtecaoMundo(semente);
  /** Spec 037: os amigos do último retrato do núcleo (a conta do corpo usa onde ele os vê). */
  let amigosDoRetrato: readonly JogadorVisto[] = [];
  const regra: MundoDaRegra = {
    protecao: protecaoMundo,
    bloco: (x, y, z) => blocoEm(x, y, z),
    gerado: (x, y, z) => {
      if (y < 0 || y >= ALTURA) return Bloco.AR;
      const cx = Math.floor(x / TAM_X);
      const cz = Math.floor(z / TAM_Z);
      return provedor.obter(cx, cz)[indice(x - cx * TAM_X, y, z - cz * TAM_Z)];
    },
    dono: (x, y, z) =>
      // o primeiro bloco de quem ainda não está na tabela: é dele (sem cadeado piscando)
      meusSemTabela.size && edicoes.indiceDono(x, y, z) === 0 && meusSemTabela.has(`${x},${y},${z}`)
        ? voce
        : donoNaCelula(edicoes, x, y, z, donoDoMundo),
    apelido: (id) => apelidosVistos.get(id) ?? edicoes.donos.apelido(id),
    donoDoMundo,
  };
  /**
   * Spec 016: células que este jogador colocou antes de entrar na tabela de donos (o núcleo
   * ainda não mandou o índice dele). Somem quando a tabela chega com ele.
   */
  const meusSemTabela = new Set<string>();
  const avisosProtecao = criarAvisosProtecao({
    toast: (t) => window.dispatchEvent(new CustomEvent('brumaluz:toast', { detail: t })),
  });
  /**
   * Recusa prevista: o aviso na hora, sem mandar nada ao núcleo (o som de "não deu" sai de
   * quem chamou, uma vez só).
   */
  function recusarProtegido(r: RecusaProtecao): false {
    avisarProtecao(r);
    return false;
  }
  /** Quando o cadeado tocou: a recusa que vem logo depois (do mesmo toque) fica calada. */
  let protecaoEm = -Infinity;
  /**
   * Spec 019: o aviso da proteção com o "toc" do cadeado (baixinho, sem a bronca da recusa).
   * Segurando o botão no bloco protegido, o toc repete devagar.
   */
  function avisarProtecao(r: RecusaProtecao): void {
    // spec 014: na obra, nada de "toc": o "hum?" do pedreiro e o balão do bloco certo
    if (r.motivo === 'obra') {
      avisarObra(r.certo, fantasmas && podeEncherObra() ? fantasmaNaMira() : null);
      protecaoEm = performance.now();
      return;
    }
    avisosProtecao.avisar(r);
    protecaoEm = performance.now();
    somEfeito('toc', 450);
  }
  const controle = criarControle(canvas, camera, semente, edicoes, (cx, cz) =>
    provedor.obter(cx, cz),
  );
  if (dadosIniciais?.jogador) {
    const j = controle.jogador;
    j.x = dadosIniciais.jogador.x;
    j.y = dadosIniciais.jogador.y;
    j.z = dadosIniciais.jogador.z;
    controle.apontar(dadosIniciais.jogador.yaw, dadosIniciais.jogador.pitch);
  }
  controle.atualizar(0);

  // Núcleo: o mundo e as regras rodam no servidor local (Web Worker); a cena manda
  // comandos e aplica o que ele devolve a cada passo.
  const conexao =
    opcoes.conexao ??
    conexaoLocal({
      t: 'inicio',
      versao: VERSAO_PROTOCOLO,
      semente,
      modo,
      versaoMundo: opcoes.mundo?.versao ?? 1,
      estilo: estiloMundo(),
      dados: dadosIniciais,
    });
  // spec 035: travou de novo depois das 2 ressincronizações (a página decide o recarregar)
  const ouvintesDesistir: (() => void)[] = [];
  // o que o cliente sabe do mundo (previsões, itens, criaturas, vida, dia e clima)
  const cliente = criarEstadoCliente({
    conexao,
    inventario,
    aoDesistir: () => {
      for (const f of ouvintesDesistir) f();
    },
    aplicarBloco: (x, y, z, b, meta, dono) => editarBloco(x, y, z, b, meta, dono),
    aoEvento: (e) => tratarEvento(e),
    aoConteiner: (c, novo) =>
      window.dispatchEvent(
        new CustomEvent('brumaluz:conteiner', { detail: { conteiner: c, novo } }),
      ),
    aoQuadro: (q) => {
      if (q.donos) edicoes.donos.importar(sanearDonos(q.donos));
      if (q.donosNovos) edicoes.donos.aplicar(sanearDonosMudados(q.donosNovos));
      if (meusSemTabela.size && meuIndiceDono() !== undefined) meusSemTabela.clear();
      if (q.perfis)
        for (const [id, p] of Object.entries(q.perfis)) apelidosVistos.set(id, p.apelido);
      if (q.perfis) outrosJogadores.definirPerfis(q.perfis);
      if (q.jogadores) {
        amigosDoRetrato = q.jogadores;
        // quem aparece pela primeira vez chega com festa (brilho e som)
        const antes = new Set(outrosJogadores.lista.map((o) => o.id));
        outrosJogadores.receber(q.jogadores);
        for (const o of q.jogadores)
          if (!antes.has(o.id) && quadrosVistos > 1) chegouAmigo(o.x, o.y, o.z);
      }
      quadrosVistos++;
      const a = cliente.ambiente;
      dia = a.dia;
      hora = a.hora;
      diaPausado = a.pausado;
      estadoClima = a.clima;
    },
    hora: dadosIniciais && dadosIniciais.hora >= 0 ? dadosIniciais.hora : HORA_INICIAL,
    dia: Number(dadosIniciais?.extras?.['dia']) || 0,
    clima: criarClima(criarGerador(semente + 31), dadosIniciais?.extras?.['clima']).estado,
    sobrevivencia: {
      ...estadoInicial(),
      ...((dadosIniciais?.extras?.['sobrevivencia'] as Partial<EstadoSobrevivencia>) ?? {}),
    },
  });
  // spec 035: o contador da rede de segurança para os testes (0 na entrada normal)
  Object.defineProperty(estado, 'ressincronizacoes', {
    get: () => cliente.ressincronizacoes,
    enumerable: true,
    configurable: true,
  });
  let quadrosVistos = 0;
  const enviar = (c: Comando) => {
    // o que as telas (ou os testes) mudaram nos itens vai antes da ação que depende disso
    if (c.t !== 'jogador' && c.t !== 'transacao') cliente.sincronia.verificar();
    cliente.enviar(c);
  };
  estado.relogioCansa = (ligado) => enviar({ t: 'depurar', d: { f: 'relogioCansa', ligado } });
  /** Última abertura de baú ou fornalha pedida (fechar antes de chegar cancela). */
  let ultimaAbertura = 0;
  function pedirUso(x: number, y: number, z: number, id = proximoId()): void {
    ultimaAbertura = id;
    enviarTelemetria(true);
    // spec 039b (T04): a mesa leva o lugar da mochila com a comida que vai para o prato
    const mesa = blocoEm(x, y, z) === Bloco.MESA;
    enviar({ t: 'usar', id, x, y, z, ...(mesa ? { slot: hotbar.ativo } : {}) });
  }
  const proximoId = () => cliente.proximoId();

  function armazenamentoLocal(): Armazenamento | null {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }
  let aparencia: Aparencia = carregarAparencia(armazenamentoLocal());
  // spec 026 (dono, 16 nov 2026): a criança ESCOLHE calçar os patins, no suporte do rinque.
  // Ninguém entra no mundo já de patins (nem quem saiu dele calçado, nem em outro mundo)
  delete aparencia.patins;
  delete aparencia.skate;
  // spec 036: nem montada no brinquedo de andar (entra a pé)
  delete aparencia.montado;
  // spec 027 (T32): nem de vassoura (ela vem só do porta-vassouras, e só na Noite das Fantasias)
  delete aparencia.vassoura;
  // (neste mundo, o que a mão esquerda segura fica à parte no boneco: a vassoura o guarda sem
  // refazer o boneco, nem o dos amigos)
  definirMundoDaVassoura(temaAtual.id === 'noite-das-fantasias');
  const personagem = criarPersonagem(scene, aparencia);
  {
    // spec 036 (testes): quantas vezes o boneco da criança foi refeito inteiro (montar não refaz)
    const aplicar = personagem.aplicarAparencia;
    personagem.aplicarAparencia = (a) => {
      estado.bonecoRefeito = (estado.bonecoRefeito ?? 0) + 1;
      aplicar(a);
    };
  }
  let vitrine: ReturnType<EfeitosPremium['registrar']> | null = null;
  let vitrineNo: TransformNode | null = null;
  // spec 023: o chão dos bichinhos e das pegadas dos premium (a cópia do mundo do aparelho)
  efeitosPremium(scene).definirChao((x, y, z) => blocoEm(x, y, z));
  const animador = criarAnimador(camera.rotation.y);
  let gestos: GestosJogo | undefined;
  /** Spec 021: as carinhas dos amigos na borda, a trilha, o pulo e o chamar. */
  let acharAmigo: AcharAmigo | undefined;
  let velocidadeHoriz = 0;
  /** Velocidade do jogador em x e z (blocos/s): o boneco vira para onde anda. */
  let velX = 0;
  let velZ = 0;
  let corrida = false;

  const luz = new HemisphericLight('luz', new Vector3(0.3, 1, 0.2), scene);
  luz.diffuse = new Color3(...LUZ_PREENCHIMENTO.cor);
  luz.groundColor = new Color3(...PALETA.sombra);
  luz.intensity = LUZ_PREENCHIMENTO.intensidade;

  const sol = new DirectionalLight('sol', new Vector3(...DIRECAO_SOL), scene);
  sol.diffuse = new Color3(...PALETA.sol);
  // brilho suave de plástico (spec 012): o sol acende o reflexo dos blocos e bonecos
  sol.specular = new Color3(0.55, 0.52, 0.46);
  sol.intensity = 1.1;
  sol.position = new Vector3(60, 90, 60);
  sol.autoUpdateExtends = true;

  /** Spec 042: o modo de teste do navegador de teste (sem a chave, o jogo da criança). */
  const modoTeste = modoTesteDaPagina();
  const sombras = new CascadedShadowGenerator(2048, sol);
  sombras.numCascades = NUM_CASCATAS;
  sombras.lambda = 0.75;
  const toqueGrosso = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  // o alcance da sombra acompanha o raio de quem a projeta (sem corte reto no meio do chão)
  const raioSombra = toqueGrosso ? RAIO_SOMBRA_CELULAR : RAIO_SOMBRA_DESKTOP;
  sombras.shadowMaxZ = (raioSombra + 0.5) * TAM_X;
  sombras.bias = 0.006;
  sombras.normalBias = 0.02;
  sombras.setDarkness(0.15);
  sombras.filteringQuality = ShadowGenerator.QUALITY_MEDIUM;
  sombras.usePercentageCloserFiltering = true;
  sombras.stabilizeCascades = true;

  /** Claridade do dia para o boneco (1 ao meio-dia, ~0.4 à noite). */
  let luzDia = 1;
  /** Spec 026: quanto é noite para as peças da Vila Neon (o neon, as lâmpadas, os sósias). */
  let noiteVila = 0;
  /** Spec 014 (T14): os carrinhos e ônibus (só na Cidade Grande) e os sons deles. */
  let renderVeiculos: RenderVeiculos | null = null;
  let somVeiculos: SomVeiculos | null = null;
  // celular: desfoque menor (halo mais justo e mais barato) na mesma meia resolução
  const glow = new GlowLayer('glow', scene, {
    blurKernelSize: toqueGrosso ? 16 : 32,
    mainTextureRatio: 0.5,
  });
  glow.intensity = INTENSIDADE_GLOW;
  // 014d: malhas que não brilham mas tapam o brilho do que fica atrás delas. Uma malha excluída
  // do glow não entra no mapa dele nem como sombra: o brilho das lanternas e da barra de luzes
  // atravessava a cabine e manchava o para-brisa dos bombeiros de noite. Essas entram pretas
  // (a cor de sempre para todas as outras, igual à conta do Babylon).
  const oclusoresGlow = new Set<number>();
  /** Spec 026: malhas de luz da Vila Neon (neon, lâmpadas, letreiros acesos). */
  const luzesDaVila = new Set<number>();
  const brilhaNaVila = (m: Mesh) => {
    luzesDaVila.add(m.uniqueId);
    m.onDisposeObservable.addOnce(() => luzesDaVila.delete(m.uniqueId));
  };
  glow.customEmissiveColorSelector = (mesh, _sub, material, cor) => {
    if (oclusoresGlow.has(mesh.uniqueId)) return void cor.set(0, 0, 0, 1);
    // spec 026: as luzes das peças da Vila Neon brilham com a cor da textura acesa delas
    if (luzesDaVila.has(mesh.uniqueId)) return void cor.set(1, 1, 1, 1);
    const m = material as unknown as {
      emissiveColor?: Color3;
      emissiveTexture?: { level: number } | null;
      emissiveIntensity?: number;
      alpha: number;
    };
    if (m?.emissiveColor) {
      const nivel = (m.emissiveTexture?.level ?? 1) * (m.emissiveIntensity ?? 1);
      // spec 026: o piso de luz da noite (`ceu.pisoNoite`) escurece o chão, não o neon: os
      // blocos brilham no glow com o branco de sempre
      if (material === matSolido || material === matPlanta)
        return void cor.set(nivel, nivel, nivel, m.alpha);
      cor.set(
        m.emissiveColor.r * nivel,
        m.emissiveColor.g * nivel,
        m.emissiveColor.b * nivel,
        m.alpha,
      );
    } else
      cor.set(glow.neutralColor.r, glow.neutralColor.g, glow.neutralColor.b, glow.neutralColor.a);
  };
  const tapaOGlow = (m: Mesh) => {
    oclusoresGlow.add(m.uniqueId);
    m.onDisposeObservable.addOnce(() => oclusoresGlow.delete(m.uniqueId));
  };
  // personagem e item na mão nunca brilham: o piso de luz deles é emissivo,
  // mas não é fonte de luz (inclui malhas criadas depois, como ao trocar a aparência)
  const semBrilho = (nome: string) => nome.startsWith('personagem');
  // spec 027 (portão da T24): na festa, os lampiões acendem atrás de quem passa; fora do mapa do
  // brilho, o halo deles passava por cima da cabeça como um véu branco. Lá o boneco tapa o brilho
  // do que fica atrás (o balão do gesto, transparente, continua fora)
  const tapaNaFesta = temaAtual.id === 'noite-das-fantasias';
  const cuidarDoBrilho = (m: Mesh) => {
    if (!semBrilho(m.name)) return;
    // (só a cabeça e o tronco, onde o halo pegava: o corpo inteiro no mapa do brilho somava
    // umas cem chamadas de desenho no pior caso da praça)
    if (tapaNaFesta && /cabeca|tronco/.test(m.name) && !m.name.startsWith('personagem-balao')) tapaOGlow(m);
    else glow.addExcludedMesh(m);
  };
  for (const m of scene.meshes) cuidarDoBrilho(m as Mesh);
  scene.onNewMeshAddedObservable.add((m) => cuidarDoBrilho(m as Mesh));

  // os outros jogadores (mundo com amigos): personagem, apelido e item na mão
  const outrosJogadores = criarOutrosJogadores(scene);
  const ceu = criarCeu(scene);
  const agua = criarAgua(scene);
  glow.addExcludedMesh(ceu.malha);
  // spec 014 (T10): o horizonte de torres ao longe, só na Cidade Grande
  const planoHorizonte = cidadeDoMundo(semente);
  const horizonte = planoHorizonte
    ? criarHorizonte(
        scene,
        semente,
        planoHorizonte.ox + LARGURA_CIDADE / 2,
        planoHorizonte.oz + PROFUNDIDADE_CIDADE / 2,
        planoHorizonte.h,
      )
    : null;
  if (horizonte) glow.addExcludedMesh(horizonte.malha);
  estado.horizonte = () =>
    horizonte ? { triangulos: horizonte.triangulos, ativo: horizonte.malha.isEnabled() } : null;
  const vagalumes = criarVagalumes(scene);

  // Pós-processamento: HDR, tonemapping ACES, bloom suave, vinheta e FXAA.
  const pipeline = new DefaultRenderingPipeline('pos', true, scene, [cameraVisao]);
  /** Exposição de base (o relâmpago soma por cima). */
  const tomCena = { exposicao: EXPOSICAO_CENA };
  pipeline.fxaaEnabled = true;
  pipeline.bloomEnabled = true;
  // só luz de verdade passa do limite: roupa branca e neve ao sol não estouram (no tablet o
  // bloom fica desligado, e o amigo de jaleco branco aparecia certo lá e estourado aqui)
  pipeline.bloomThreshold = 1.0;
  pipeline.bloomWeight = 0.22;
  pipeline.bloomKernel = toqueGrosso ? 32 : 48;
  pipeline.bloomScale = 0.5;
  pipeline.imageProcessingEnabled = true;
  const ip = pipeline.imageProcessing;
  ip.toneMappingEnabled = true;
  // correção da 017 ("névoa em cima do cenário e do personagem"): o ACES sobre as cores do
  // jogo levava o branco a 0,83 e escurecia o meio-tom; nada na tela passava de 0,86 e a
  // imagem inteira parecia ter um véu claro por cima. O neutro (Khronos PBR Neutral) deixa o
  // meio-tom como está e só dobra o alto, até quase 1: a mesma cor do mundo, sem o véu.
  ip.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL;
  ip.exposure = EXPOSICAO_CENA;
  ip.contrast = 1.12;
  ip.vignetteEnabled = true;
  ip.vignetteWeight = 0.7;
  ip.vignetteStretch = 0.4;
  ip.vignetteColor = new Color4(0.05, 0.03, 0.08, 0);
  ip.colorCurvesEnabled = true;
  const curvas = new ColorCurves();
  curvas.globalSaturation = 0;
  curvas.highlightsHue = 40;
  curvas.highlightsDensity = 12;
  curvas.highlightsSaturation = 20;
  curvas.shadowsHue = 230;
  curvas.shadowsDensity = 25;
  curvas.shadowsSaturation = 30;
  ip.colorCurves = curvas;

  let hora = dadosIniciais && dadosIniciais.hora >= 0 ? dadosIniciais.hora : HORA_INICIAL;
  // a hora é do núcleo: mudar aqui (testes, modo foto, sono) também muda lá
  Object.defineProperty(estado, 'hora', {
    get: () => hora,
    set: (v: number) => {
      hora = normalizarHora(v);
      enviar({ t: 'depurar', d: { f: 'hora', hora } });
    },
    enumerable: true,
  });
  Object.defineProperty(estado, 'pausarDia', {
    get: () => diaPausado,
    set: (v: boolean) => {
      diaPausado = !!v;
      enviar({ t: 'depurar', d: { f: 'pausarDia', pausar: diaPausado } });
    },
    enumerable: true,
  });

  const atlas = gerarAtlas(SEMENTE_PADRAO);
  const textura = RawTexture.CreateRGBATexture(
    new Uint8Array(atlas.pixels.buffer),
    atlas.largura,
    atlas.altura,
    scene,
    true,
    false,
    // traço de brinquedo: o atlas limpo filtrado (sem degrau de pixel em nenhum bloco)
    Texture.TRILINEAR_SAMPLINGMODE,
  );
  textura.hasAlpha = true;
  textura.anisotropicFilteringLevel = 8;

  // Mapa emissivo: só os tiles de cristal e cogumelo mantêm cor, o resto fica preto.
  const pxEmissivo = new Uint8Array(
    construirMapaEmissivo(atlas, [Bloco.CRISTAL_LUZ, Bloco.COGUMELO_BRILHANTE]),
  );
  const texEmissiva = RawTexture.CreateRGBATexture(
    pxEmissivo,
    atlas.largura,
    atlas.altura,
    scene,
    false,
    false,
    Texture.NEAREST_SAMPLINGMODE,
  );

  // spec 026: o piso de luz da noite do tema (1 = o de sempre: o chão nunca escurece)
  const pisoNoite = Math.min(1, Math.max(0, temaAtual.ceu.pisoNoite ?? 1));
  // spec 026: quanto o verde apaga de noite (0 = o de sempre: os outros temas não mudam)
  const verdeNoite = Math.min(1, Math.max(0, temaAtual.ceu.verdeNoite ?? 0));
  // spec 039: o morno fraquinho de dentro de casa de noite, no tema que apaga o chão
  let LUZ_MINIMA_DENTRO = 0.2;
  estado.luzMinimaDentro = (k: number) => {
    LUZ_MINIMA_DENTRO = k;
  };
  const matSolido = new StandardMaterial('atlas', scene);
  matSolido.diffuseTexture = textura;
  matSolido.emissiveTexture = texEmissiva;
  matSolido.emissiveColor = Color3.White();
  matSolido.specularColor = new Color3(0.2, 0.2, 0.2);
  matSolido.specularPower = 36;
  matSolido.ambientColor = Color3.White();
  matSolido.backFaceCulling = false;
  // o recorte usa o alfa da arte: sem isto, o miolo do vidro, os furos das folhas e as
  // janelinhas da porta saíam pretos em vez de vazados
  matSolido.useAlphaFromDiffuseTexture = true;
  matSolido.transparencyMode = Material.MATERIAL_ALPHATEST;
  matSolido.alphaCutOff = 0.5;
  const mundoSolido = new PluginMundo(matSolido, { juntas: true });

  const matPlanta = new StandardMaterial('atlas-plantas', scene);
  matPlanta.diffuseTexture = textura;
  matPlanta.emissiveTexture = texEmissiva;
  matPlanta.emissiveColor = Color3.White();
  const balanco = new PluginBalanco(matPlanta);
  matPlanta.specularColor = Color3.Black();
  matPlanta.ambientColor = Color3.White();
  matPlanta.backFaceCulling = false;
  matPlanta.useAlphaFromDiffuseTexture = true;
  // arte com alfa 0 ou 1: recorte puro (sem disputar ordenação com a água)
  matPlanta.transparencyMode = Material.MATERIAL_ALPHATEST;
  matPlanta.alphaCutOff = 0.5;
  const mundoPlanta = new PluginMundo(matPlanta, { plantas: true });

  // Clima e estações
  // dia e clima vêm do núcleo; até o primeiro quadro, vale o que estava salvo
  let estadoClima: EstadoClima = cliente.ambiente.clima;
  let dia = cliente.ambiente.dia;
  let diaPausado = false;
  let outonoAtual = 0;
  let invernoAtual = 0;
  let jogadorCoberto = false;
  /** 0 sob teto, 1 a céu aberto (suavizado; controla chuva, neve e folhas). */
  let ceuAbertoSuave = 1;
  let escuroSuave = 0;
  let submersoSuave = 0;
  let molhadoSuave = 0;
  let flash = 0;
  const precipitacao = criarPrecipitacao(scene);

  /** Aplica a atmosfera da hora e do clima a luzes, névoa, céu e água. */
  let biomaX = NaN;
  let biomaZ = NaN;
  let biomaCache = biomaEm(0, 0, semente);
  // sinais da trilha que custam olhar o mundo: medidos a cada ~1 s
  let superficieX = NaN;
  let superficieZ = NaN;
  let superficie = 0;
  let sinaisLentosEm = -Infinity;
  let amigosPerto = false;
  let lavouraPerto = false;
  const rancho = temaDoSom(temaAtual.id) === 'rancho-alegre';
  function atualizarSinaisTrilha(
    dt: number,
    baseHora: { noite: number; crepusculo: number },
    chuva: number,
    bioma: string,
  ): EstadoTrilha {
    const j = controle.jogador;
    if (tetoX !== superficieX || tetoZ !== superficieZ) {
      superficieX = tetoX;
      superficieZ = tetoZ;
      superficie = Number.isFinite(tetoX) ? alturaTerreno(tetoX, tetoZ, semente) : 0;
    }
    const agora = performance.now();
    if (agora - sinaisLentosEm > 1000) {
      sinaisLentosEm = agora;
      amigosPerto = outrosJogadores.lista.some(
        (o) => Math.hypot(o.x - j.x, o.y - j.y, o.z - j.z) < RAIO_AMIGOS,
      );
      lavouraPerto = false;
      if (rancho) {
        const px = Math.floor(j.x);
        const py = Math.floor(j.y);
        const pz = Math.floor(j.z);
        for (let dx = -4; dx <= 4 && !lavouraPerto; dx++)
          for (let dz = -4; dz <= 4 && !lavouraPerto; dz++)
            for (let dy = -2; dy <= 2 && !lavouraPerto; dy++)
              if (lavouraDoBloco(blocoEm(px + dx, py + dy, pz + dz))) lavouraPerto = true;
      }
    }
    return sinaisTrilha.atualizar(dt, {
      noite: baseHora.noite,
      crepusculo: baseHora.crepusculo,
      hora,
      chuva,
      chuvaMolha: temaAtual.climaVisual.chuva !== 'poeira',
      coberto: tetoCoberto,
      y: tetoY,
      superficie,
      perigo: perigoPerto,
      velocidade: velocidadeHoriz,
      correndo: corrida,
      amigosPerto,
      lavouraPerto,
      bioma,
    });
  }
  function aplicarAtmosfera(tempo: number, dt = 0): void {
    const estacao = estacaoDoDia(dia);
    const baseHora = atmosferaNaHora(hora);
    const clima = { estado: estadoClima };
    // nuvens do tema (a Lua não tem nenhuma): o clima continua o mesmo, só o céu muda
    const fatorNuvens = temaAtual.ceu.fatorNuvens;
    const a = ajustarPorClima(
      baseHora,
      fatorNuvens === 1
        ? clima.estado
        : { ...clima.estado, nuvens: clima.estado.nuvens * fatorNuvens },
    );
    if (!temaAtual.climaVisual.arcoIris) a.arco = 0;
    const k = 1 - Math.exp(-dt / 20);
    outonoAtual += ((estacao === 'outono' ? 1 : 0) - outonoAtual) * k;
    invernoAtual += ((estacao === 'inverno' ? 1 : 0) - invernoAtual) * k;
    // o chão molha e seca aos poucos
    molhadoSuave += (clima.estado.chuva - molhadoSuave) * Math.min(1, dt / 4);
    mundoSolido.ventoFolhas = 1 + clima.estado.chuva * 1.5 + clima.estado.raios;
    mundoSolido.tempoMundo = tempo;
    for (const m of [mundoSolido, mundoPlanta]) {
      m.outono = outonoAtual;
      m.inverno = temaAtual.climaVisual.neve ? invernoAtual * 0.9 : 0;
      m.molhado = molhadoSuave;
    }
    const pj = controle.jogador;
    // bioma (ruído) só quando o jogador muda de coluna
    const bx = Math.floor(pj.x);
    const bz = Math.floor(pj.z);
    if (bx !== biomaX || bz !== biomaZ) {
      biomaX = bx;
      biomaZ = bz;
      biomaCache = biomaEm(bx, bz, semente);
    }
    const b = biomaCache;
    const nevando = invernoAtual > 0.5 || b === 'taiga' || b === 'montanhas';
    estado.biomaAtual = b;
    // trilha adaptativa (spec 019): os sinais do mundo, segurados para não trocar por um tropeço
    const et = atualizarSinaisTrilha(dt, baseHora, clima.estado.chuva, b);
    trilha.definirEstado(et);
    // a de hoje (sintetizada, até a gravada entrar): perigo > caverna > noite > bioma > dia;
    // a noite vale em todo bioma e a caverna é a de verdade (abaixo do chão)
    const contextoMusica = et.perigo
      ? 'perigo'
      : et.caverna
        ? 'caverna'
        : et.hora === 'noite'
          ? 'noite'
          : et.bioma !== 'normal'
            ? et.bioma
            : 'dia';
    ambiente?.definirContexto(contextoMusica);
    estado.musica = contextoMusica;
    estado.precipitacao = precipitacao.ativas();
    // qualquer teto acima (casa, caverna, marquise) tira a chuva, com transição suave
    const alvoAberto = tetoCoberto || cameraSubmersa ? 0 : 1;
    ceuAbertoSuave += (alvoAberto - ceuAbertoSuave) * Math.min(1, dt / 0.35);
    const aberto = Math.round(ceuAbertoSuave * 50) / 50;
    precipitacao.atualizar(cameraVisao.position, clima.estado.chuva * aberto, nevando, false);
    // respingos da chuva no chão e rodinhas na água (só chuva de gota, não neve nem poeira)
    chuvaRespingos = nevando || tema().climaVisual.chuva !== 'gotas' ? 0 : clima.estado.chuva;
    precipitacao.definirLuz(0.25 + 0.75 * (1 - a.noite));
    const arborizado = b === 'floresta' || b === 'pantano' || b === 'taiga' || b === 'campos';
    precipitacao.folhas(cameraVisao.position, arborizado ? aberto : 0, outonoAtual);
    // spec 019: no vácuo (Lua) a "chuva" é de poeira e não faz chiado
    ambiente?.definirChuva(chuvaAudivel(temaAtual.natureza, clima.estado.chuva, nevando));
    // relâmpago suave de brinquedo: clareia a cena sem estourar em branco
    flash = Math.max(0, flash - dt * 3.2);
    pipeline.imageProcessing.exposure = tomCena.exposicao + flash * flash * 0.85;
    estado.infoMundo = `Dia ${dia + 1} · ${NOMES_ESTACAO[estacao]} · ${NOMES_CLIMA[clima.estado.tipo]}`;
    estado.atmosfera = { noite: a.noite, crepusculo: a.crepusculo };
    // a câmera que de fato desenha (em 3ª pessoa fica atrás do personagem); a superfície
    // visível da água fica em 0,875 do bloco quando não há água em cima
    const olho = cameraVisao.position;
    const ox = Math.floor(olho.x);
    const oy = Math.floor(olho.y);
    const oz = Math.floor(olho.z);
    const naAgua = blocoEm(ox, oy, oz) === Bloco.AGUA;
    const superficie = blocoEm(ox, oy + 1, oz) === Bloco.AGUA ? 1 : 0.875;
    const submersa = naAgua && olho.y - oy < superficie;
    if (submersa !== cameraSubmersa) {
      cameraSubmersa = submersa;
      motorAudio.definirAbafado(submersa);
      document.body.classList.toggle('submerso', submersa);
      if (submersa) window.dispatchEvent(new CustomEvent('brumaluz:mergulhou'));
    }
    // entrar e sair da água em ~0,25 s, sem salto de cor e densidade
    submersoSuave += ((submersa ? 1 : 0) - submersoSuave) * Math.min(1, dt / 0.25);
    const l = 0.25 + 0.75 * (1 - a.noite);
    const ns = submersoSuave;
    // debaixo d'água o fundo fica claro como piscina (a luz do céu tem um piso)
    mundoSolido.pisoCeu = 0.62 * ns * (0.4 + 0.6 * (1 - a.noite));
    mundoPlanta.pisoCeu = mundoSolido.pisoCeu;
    scene.fogColor.set(
      // debaixo d'água de brinquedo: azul-claro de piscina, nunca preto
      a.nevoa[0] + (0.28 * l - a.nevoa[0]) * ns,
      a.nevoa[1] + (0.62 * l - a.nevoa[1]) * ns,
      a.nevoa[2] + (0.82 * l - a.nevoa[2]) * ns,
    );
    // correção da 017: de dia o ar fica um quarto mais limpo (o fundo não some num leite
    // claro); ao entardecer e à noite a névoa volta à de antes
    const arDia = 0.75 + 0.25 * Math.max(a.noite, a.crepusculo);
    const densAr = a.densidadeNevoa * fatorNevoa * arDia;
    // 014c: na cidade (plana, a rua comprida à vista) a névoa chega até a ponta do chão
    // desenhado, para as ruas de longe sumirem na bruma em vez de acabarem num corte. As torres
    // do horizonte (variante C) continuam com a névoa de antes.
    // (spec 027: na Noite das Fantasias também: da praça, nenhuma borda do mundo aparece; mas
    // mais rala, porque a moldura de árvores do tema já tapa a borda: com a da cidade, as
    // casinhas e as árvores do fundo sumiam num rosado lavado, no cartão e nas fotos do alto)
    const densMundo =
      temaAtual.id === 'cidade-grande' || temaAtual.id === 'vila-neon'
        ? Math.max(densAr, NEVOA_NA_PONTA / bordaDoChao())
        : temaAtual.id === 'noite-das-fantasias'
          ? Math.max(densAr, NEVOA_NA_PONTA_FESTA / bordaDoChao())
          : densAr;
    scene.fogDensity = densMundo + (0.06 - densMundo) * ns;
    const densHorizonte = densAr + (0.06 - densAr) * ns;
    scene.clearColor.set(a.nevoa[0], a.nevoa[1], a.nevoa[2], 1);
    scene.ambientColor.set(...a.ambiente);
    luz.diffuse.set(...a.ceuLuz);
    luz.groundColor.set(...a.chaoLuz);
    luz.intensity = a.intensidadeCeu;
    sol.diffuse.set(...a.luz);
    // o sol anda devagar: só move a luz (e refaz as sombras) quando o ângulo muda de fato
    const [dlx, dly, dlz] = a.direcaoLuz;
    if (
      Math.abs(dlx - sol.direction.x) +
        Math.abs(dly - sol.direction.y) +
        Math.abs(dlz - sol.direction.z) >
      0.004
    )
      sol.direction.set(dlx, dly, dlz);
    sol.intensity = a.intensidadeLuz;
    const tb = temaAtual.bruma;
    const bruma: [number, number, number] = [
      (a.nevoa[0] * 0.85 + 0.12) * tb.cor[0],
      (a.nevoa[1] * 0.85 + 0.12) * tb.cor[1],
      (a.nevoa[2] * 0.85 + 0.14) * tb.cor[2],
    ];
    // luz de brinquedo (spec 012): de dia o ar é limpo; a bruma dos vales volta ao entardecer
    const forca = (0.08 + 0.62 * Math.max(a.crepusculo, a.noite)) * tb.forca;
    mundoSolido.definirBruma(bruma, forca);
    mundoSolido.luzBlocos = 0.8 + 0.4 * a.noite;
    // spec 026: o piso de luz dos blocos baixa conforme a noite (só no tema que pede; com o
    // padrão 1 o material nem é tocado e os outros temas ficam iguais)
    if (verdeNoite > 0) {
      mundoSolido.verdeNoite = verdeNoite * a.noite;
      mundoPlanta.verdeNoite = mundoSolido.verdeNoite;
    }
    if (pisoNoite < 1) {
      const piso = 1 + (pisoNoite - 1) * a.noite;
      matSolido.emissiveColor.set(piso, piso, piso);
      matPlanta.emissiveColor.set(piso, piso, piso);
      // spec 039: dentro de casa, de noite, nunca o escuro total (a luz mínima de debaixo do teto)
      mundoSolido.noiteDentro = LUZ_MINIMA_DENTRO * (1 - pisoNoite) * a.noite;
    }
    // flores, cogumelos e lanternas brilham de verdade ao entardecer e à noite; sob o sol, quase nada
    const escuroAlvo = jogadorCoberto ? 1 : Math.max(a.noite, a.crepusculo * 0.7);
    escuroSuave += (escuroAlvo - escuroSuave) * Math.min(1, dt / 0.5);
    glow.intensity = INTENSIDADE_GLOW * (0.15 + 0.85 * escuroSuave);
    luzDia = 0.38 + 0.62 * (1 - a.noite) * Math.min(1, a.intensidadeCeu + 0.4);
    renderVeiculos?.definirLuz(Math.max(0.3, 0.45 + 0.55 * luzDia));
    renderVeiculos?.definirNoite(Math.max(a.noite, a.crepusculo * 0.6));
    noiteVila = Math.max(a.noite, a.crepusculo * 0.6);
    mundoPlanta.luzBlocos = mundoSolido.luzBlocos;
    mundoPlanta.definirBruma(bruma, forca);
    ceu.atualizar(a, tempo);
    horizonte?.atualizar(
      cameraVisao.position,
      camera.position,
      scene.fogColor,
      densHorizonte,
      luzDia,
      a.noite,
    );
    agua.atualizar(a, tempo, cameraVisao.position, {
      cor: scene.fogColor,
      densidade: scene.fogDensity,
    });
    // (dentro da Casa anos 80, sem telhado na tela, também nada de vagalume na sala)
    const semVagalume = jogadorCoberto || cameraSubmersa || !!casaCena?.dentro();
    vagalumes.atualizar(camera.position, a.noite, semVagalume ? 0 : 1);
    // os bichos (passarinho ou grilo): o passarinho se cala no pôr do sol, nunca canta de noite
    ambiente?.definirNoite(noiteDosBichos(hora));
    ambiente?.definirHora(hora);
  }

  const malhas = new Map<string, Mesh[]>();
  /** Desempenho (spec 027, T31): algum chunk está escondido atrás das paredes da sala de dentro? */
  let chunksEscondidos = false;
  /** Desempenho (T31): a câmera e o "lá dentro" da última conta do que se esconde. */
  let escondeuCom = { atras: false, t: -Infinity, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 0 };
  // spec 026: as peças da Vila Neon (letreiros, parquinho, palco...) e os sósias de longe, só
  // em cima de chão desenhado
  const planoVila = vilaDoMundo(semente);
  const renderVila = planoVila
    ? criarRenderVila(scene, planoVila, {
        temMalha: (cx, cz) => malhas.has(chave(cx, cz)),
        tapaOGlow,
        brilha: brilhaNaVila,
        porQuadro: toqueGrosso ? 1 : 2,
      })
    : null;
  estado.vila = () => planoVila;
  // spec 027: a vila da Noite das Fantasias (null nos outros temas), as peças dela e os sósias de
  // longe, só em cima de chão desenhado
  const planoBaile = baileDoMundo(semente);
  estado.baile = () => planoBaile;
  /** T11: o abraço do Bento na tela (criado com os moradores, mais abaixo). */
  let abracoBaile: AbracoNaTela | null = null;
  /** T16: as florzinhas da varinha (criadas mais abaixo). */
  let floresVarinha: FloresDaVarinha | null = null;
  /** T21: os sons da festa e o ambiente de cada lugar (criados com as vozes, mais abaixo). */
  let somBaile: SomBaile | null = null;
  /** T37: o realejo do carrossel de morcegos, o rangido do balanço e a hora do apito. */
  let somPasseios: SomPasseiosFesta | null = null;
  const ouvinteFesta = () => ({ x: controle.jogador.x, z: controle.jogador.z });
  /** T19: a vista da alma desta criança (as missões abertas e os lugares já vistos). */
  const almaVista = () =>
    (window as unknown as { __almaUi?: { vista(): { abertas: { id: string; usos?: string[] }[] } | null } }).__almaUi?.vista() ??
    null;
  const renderBaile = planoBaile
    ? criarRenderBaile(scene, planoBaile, {
        temMalha: (cx, cz) => malhas.has(chave(cx, cz)),
        tapaOGlow,
        brilha: brilhaNaVila,
        porQuadro: toqueGrosso ? 1 : 2,
        // parte 2: as janelas das salas (a cortina e a vista) e o que fica fora do brilho
        bloco: (x, y, z) => blocoEm(x, y, z) & 255,
        semBrilho: (m) => glow.addExcludedMesh(m),
        // parte 2: alguém no assento do Tufinho (ou deitado no sofá): ele pula para o braço
        tufinhoNoBraco: () => {
          const meu = meuAssento
            ? { movel: (blocoEm(meuAssento.x, meuAssento.y, meuAssento.z) & 255) === Bloco.SOFA ? 'sofa' : 'outro', x: meuAssento.x, y: meuAssento.y, z: meuAssento.z, deitado: meuAssento.deitado }
            : null;
          return tufinhoNoBraco(planoBaile, [meu, ...outrosJogadores.assentos()]);
        },
        // T19: as lanternas do bosque acendem pela n2 (o mundo, ou a previsão do toque)
        lanternaAcesa: (i) => cliente.baile.acesa(i, performance.now() / 1000),
        missoes: {
          estado: () => cliente.baile.estado,
          aberta: (id) => !!almaVista()?.abertas.some((a) => a.id === id),
          usos: (id) => almaVista()?.abertas.find((a) => a.id === id)?.usos ?? [],
          voce: () => voce,
          pes: (id) => {
            if (id === voce) return [controle.jogador.x, controle.jogador.y, controle.jogador.z];
            const o = outrosJogadores.leves().find((q) => q.id === id);
            return o ? [o.x, o.y, o.z] : null;
          },
          criarLulu: () => {
            const c = renderCriaturas.copiaDoMorador(POVOADO_BAILE, N_BAILE.lulu, 'cozinheiro');
            for (const m of c.boneco.raiz.getChildMeshes()) m.isPickable = false;
            return {
              posicionar: (x, y, z, yaw) => c.boneco.posicionar(x, y, z, yaw),
              comemorar: () => c.animador.definirCamada(camadaDeGesto('comemorar')),
              mostrar: (sim) => c.boneco.raiz.setEnabled(sim),
              quadro: (dt) => {
                const pose = c.animador.atualizar(dt, { velocidadeHoriz: 0, correndo: false, noChao: true, voando: false });
                c.boneco.aplicarPose(pose, { dt, olhar: 0, vista: c.animador.vista() });
              },
              descartar: () => c.boneco.descartar(),
            };
          },
          som: (qual, volume, onde) => {
            // T21: a risadinha (da Lulu e da travessura) e o confete são os da festa, de onde
            // acontecem; o docinho que chega na sacola e o brilhinho, os de sempre
            if (qual === 'risadinha' || qual === 'confete') somBaile?.tocar(qual, onde ?? null, ouvinteFesta(), volume);
            else somEfeito(qual === 'plim' ? 'coleta' : 'brilho', 80);
          },
        },
      })
    : null;
  estado.bailePecas = () =>
    renderBaile
      ? {
          ...renderBaile.contagem(),
          semChao: renderBaile.semChao(),
          sosiasLista: renderBaile.sosias.lista(),
          sosiaEmDobro: renderBaile.sosias
            .pedacos()
            .filter((q) => q.visivel && malhas.has(chave(q.cx, q.cz)))
            .map((q) => `${q.nome}@${q.cx},${q.cz}`),
          animando: renderBaile.animando(),
        }
      : null;
  let carinhosNoTufinho = 0;
  estado.tufinhoOnde = () => {
    const g = renderBaile?.bichos.lista().find((b) => b.nome === 'tufinho');
    return g && g.vivo ? { x: g.x, y: g.y, z: g.z, emPe: g.emPe } : null;
  };
  estado.baileToque = (q) => {
    renderBaile?.tocar(q);
    if (!planoBaile) return;
    // T21: a abóbora gigante pisca e faz o "boing" grande; o Tufinho ganha carinho e ronrona (ou mia)
    if (q.a === 'abobora') {
      const a = planoBaile.pontos.abobora;
      somBaile?.tocar('abobora', { x: a.x, z: a.z }, ouvinteFesta());
    } else if (q.a === 'tufinho') {
      const g = renderBaile?.bichos.lista().find((b) => b.nome === 'tufinho');
      if (g) somBaile?.tocar(++carinhosNoTufinho % 3 === 0 ? 'miau' : 'ronrono', { x: g.x, z: g.z }, ouvinteFesta());
    } else if (q.a === 'espelho') {
      // parte 2 (T27): o espelho mágico: a câmera vira para a criança (só nesta tela)
      const e = planoBaile.dentro.espelho;
      salaBaile?.espelho(e.x + 0.5 * Math.sin((e.dir * Math.PI) / 2), e.z + 0.5 * Math.cos((e.dir * Math.PI) / 2));
      // (T31: o brilho do espelho)
      somBaile?.tocar('espelho', { x: e.x, z: e.z }, ouvinteFesta());
    }
  };
  estado.bailePortas = () => renderBaile?.portas() ?? [];
  // spec 027 (T06): o lampião de abóbora e o caldeirão postos viram a peça arredondada de
  // brinquedo, com o rosto do tema, instanciados por chunk (fora do glow: o rosto já vem aceso).
  // (T07b: o halo suave pelo glow, só da textura acesa, foi tentado e não manchava, mas a
  // passada do glow soma 5 chamadas de desenho com cem lampiões e cem caldeirões num pedaço, e
  // o teste da T06 pede no máximo 2: fica sem halo)
  const lampioes = criarLampioes(
    scene,
    ROSTO_DO_LAMPIAO[temaAtual.id],
    (x, y, z) => metaGerada(x, y, z, semente),
    (m) => glow.addExcludedMesh(m),
  );
  estado.lampioes = () => lampioes.contagem();
  // spec 039 (T05): os móveis e os tapetes, desenhados por pedaço, junto com a remalha
  const leitorDoDesenho: LeitorMoveis = {
    bloco: (x, y, z) => blocoEm(x, y, z),
    meta: (x, y, z) => edicoes.obterMeta(x, y, z),
    dono: (x, y, z) => edicoes.indiceDono(x, y, z),
  };
  const moveis = criarRenderMoveis(scene, {
    leitor: leitorDoDesenho,
    tapetes: () => cliente.tapetes,
    aoCriar: (m) => glow.addExcludedMesh(m),
    // spec 039b (T03): o que mexe nos móveis ligados (a TV, o som, o fogão e a geladeira)
    ligados: () => cliente.ligados,
    // spec 027 (parte 2): na Noite das Fantasias, todo sofá é roxo de estrelinhas
    peleSofa: temaAtual.id === 'noite-das-fantasias' ? 'festa' : 'coral',
  });
  estado.moveis = moveis;
  // spec 039 (T05): sentada e deitada (a criança e os amigos); o assento da criança chega pelo
  // `definirMeuAssento` (o evento `sentou` e `levantou` da T04), e o dos amigos pelo jogador visto
  const poseMovel = criarPoseMovel(leitorDoDesenho, moveis);
  let meuAssento: AssentoNaTela | null = null;
  const definirMeuAssento = (a: AssentoNaTela | null) => {
    meuAssento = a;
  };
  estado.meuAssento = definirMeuAssento;
  outrosJogadores.definirPoseMovel((p, v, id) =>
    poseMovel.aplicar(p, (v as { sentado?: AssentoNaTela }).sentado ?? null, id),
  );
  const showVila = planoVila
    ? criarShowVila(scene, planoVila, {
        temMalha: (cx, cz) => malhas.has(chave(cx, cz)),
        brilha: brilhaNaVila,
        tapaOGlow,
        // os feixes, as estrelinhas e o confete ficam fora do brilho
        semBrilho: (m) => glow.addExcludedMesh(m),
        leve: toqueGrosso,
      })
    : null;
  const brinquedosVila = planoVila
    ? criarBrinquedosVila(scene, planoVila, {
        temMalha: (cx, cz) => malhas.has(chave(cx, cz)),
        brilha: brilhaNaVila,
        tapaOGlow,
        semBrilho: (m) => glow.addExcludedMesh(m),
      })
    : null;
  estado.brinquedosVila = () => brinquedosVila?.estado() ?? null;
  // spec 026 (parte 2): o Parque de diversões (o que gira e o que responde ao toque)
  const parqueVila = planoVila
    ? criarParqueVila(scene, planoVila, {
        temMalha: (cx, cz) => malhas.has(chave(cx, cz)),
        brilha: brilhaNaVila,
        tapaOGlow,
        emitir: (lista, tipo) =>
          pool.emitir(lista.map((p) => ({ ...p, tipo: tipo === 'gota' ? GOTA : CONFETE }))),
      })
    : null;
  estado.parqueVila = () => parqueVila?.estado() ?? null;
  // spec 026 (parte 2, etapa B): as missões do parque na tela (os balões fugidos, o balão de
  // presente na mão, o feno no cocho, a pelúcia que voa da barraca, os corações da vovó)
  const missoesVila = planoVila
    ? criarMissoesParque(scene, {
        plano: planoVila,
        temMalha: (cx, cz) => malhas.has(chave(cx, cz)),
        brilha: brilhaNaVila,
        tapaOGlow,
        emitir: (lista, tipo) =>
          pool.emitir(lista.map((p) => ({ ...p, tipo: tipo === 'gota' ? GOTA : CONFETE }))),
      })
    : null;
  // parte 3B: as missões da casa na tela (os brinquedos espalhados, o voo até o baú, a fatia)
  const missoesCasaVila = planoVila
    ? criarMissoesCasa(scene, {
        plano: planoVila,
        tapaOGlow,
        emitir: (lista, tipo) =>
          pool.emitir(lista.map((p) => ({ ...p, tipo: tipo === 'gota' ? GOTA : CONFETE }))),
      })
    : null;
  /** Os brinquedos espalhados que esta criança vê (a interface diz: a f10 aberta, não pegos). */
  let espalhadosAVista: [boolean, boolean, boolean] = [false, false, false];
  estado.vilaMissoesCasa = () => missoesCasaVila?.estado() ?? null;
  /** O som da rua e das missões (criado mais abaixo, com o motor do áudio). */
  let somRua: SomRua | null = null;
  /** A missão dos balões está aberta para a criança (a interface diz): os fugidos aparecem. */
  let baloesAVista = false;
  /** Os balões que estão descendo até a mão agora (o núcleo já contou; a tela ainda mostra). */
  const balaoDescendo = new Map<number, number>();
  /** O feno à vista no cocho (0 a 2) e quando as lhamas acabam de comer (s da tela). */
  let fenoNoCocho = 0;
  let fenoAte = 0;
  let toquesDaRua = 0;
  let falaDoOrelhao = -1;
  let ligacoes = 0;
  /** Um morador do bairro (pelo número dele) acena para a criança. */
  const acenar = (n: number) => {
    const quem = replicaCriaturas.lista.find(
      (q) => q.morador?.povoado === 'vila' && q.morador.n === n,
    );
    if (quem) gestos?.evento({ e: 'gesto', gesto: 'acenar', criatura: quem.id });
  };
  if (planoVila && missoesVila) {
    const rua = planoVila.pontos.rua;
    const em = (q: readonly number[]) => ({ x: q[0], z: q[2] });
    estado.vilaMissoes = {
      comando: (c) => {
        enviarTelemetria(true);
        enviar({ t: 'vila', ...c });
        if (c.a === 'feno') somRua?.tocar('feno', em(planoVila.pontos.parque.fardo));
      },
      comBalao: () => !!cliente.vila.estado?.balao?.includes(voce),
      rua: (qual, i = 0) => {
        toquesDaRua++;
        if (qual === 'orelhao') {
          // as seis falas em roda, numa ordem que não é a da lista (nunca a mesma duas vezes)
          falaDoOrelhao = (ligacoes++ * 5 + 2) % FALAS_DO_ORELHAO;
          somRua?.tocar('orelhao', em(rua.orelhao), falaDoOrelhao);
          brinquedosVila?.tocar('orelhao', 0);
        } else if (qual === 'fita') somRua?.tocar('fita', em(rua.fitas));
        else if (qual === 'vitamina') {
          // spec 032: o preparo da vitamina comprada (a Tati acena quando ela chega na mão)
          somRua?.tocar('liquidificador', em(rua.balcao));
          brinquedosVila?.tocar('liquidificador', 0);
        } else if (qual === 'revista') {
          somRua?.tocar('revista', em(rua.revistas));
          // o moço da banca (o posto 7)
          acenar(7);
        } else if (qual === 'campainha') {
          const b = rua.bicicletas[i];
          if (b) somRua?.tocar('campainha', em(b));
          brinquedosVila?.tocar('bicicleta', i);
        }
      },
      baloesAVista: (sim) => {
        baloesAVista = sim;
      },
      espalhados: (v) => {
        espalhadosAVista = [v[0], v[1], v[2]];
      },
      estado: () => ({
        ...missoesVila.estado(),
        toquesDaRua,
        falaDoOrelhao,
        comBalao: [...(cliente.vila.estado?.balao ?? [])],
      }),
    };
    estado.balaoFugido = (i) => {
      const b = lugarDoBalao(
        planoVila.pontos.parque,
        planoVila.h + 1,
        i,
        cliente.vila.tempo(performance.now() / 1000),
      );
      return [b.x, b.y, b.z];
    };
  }
  // spec 032: comprar nas barracas (a fichinha, o preparo, a entrega e o aceno, para todos)
  const balcoesVila = planoVila ? balcoesDaVila(planoVila) : [];
  const comprasVila = planoVila
    ? criarRenderCompras(scene, {
        balcoes: balcoesVila,
        comprador: (id) => {
          if (id === voce) return { boneco: personagem, animador };
          const b = outrosJogadores.personagemDe(id);
          const a = outrosJogadores.animadorDe(id);
          return b && a ? { boneco: b, animador: a } : null;
        },
        vendedora: (n) => {
          const c = replicaCriaturas.lista.find(
            (q) => q.morador?.povoado === 'vila' && q.morador.n === n && q.estado !== 'morrendo',
          );
          return c ? renderCriaturas.bonecoDoMorador(c.id) : null;
        },
        preparo: (b) => {
          const onde = { x: b.p[0], z: b.p[2] };
          if (b.barraca === 'lanchonete') estado.vilaMissoes?.rua('vitamina');
          else if (b.barraca === 'algodao') {
            parqueVila?.tocar('algodao', 0);
            somParque?.tocar('algodao', onde);
          } else if (b.barraca === 'pipocaParque' || b.barraca === 'pipocaPracinha') {
            const l = planoVila!.pecas.filter((q) => q.tipo === 'pipoca');
            let k = 0;
            l.forEach((q, j) => {
              if (Math.hypot(q.x - b.p[0], q.z - b.p[2]) < Math.hypot(l[k].x - b.p[0], l[k].z - b.p[2]))
                k = j;
            });
            parqueVila?.tocar('pipoca', k);
            somParque?.tocar('sininho', onde);
            somParque?.tocar('estouro', onde);
          }
        },
        aceno: (n) => acenar(n),
        som: (qual, onde) => {
          const j = controle.jogador;
          if (Math.hypot(onde.x - j.x, onde.z - j.z) > 14) return;
          // (spec 040: do brinquedo, de onde acontece)
          somEfeito(
            qual === 'fichinha' ? 'moeda' : qual === 'pulo' ? 'puf' : 'recusa',
            80,
            lugarDoPonto(onde),
          );
        },
        preparar: prepararEfeito,
      })
    : null;
  // spec 027 (T14): comprar nas barracas da festa, o mesmo desenho da 032 (a fichinha, a Tia
  // Filó, o Seu Olavo ou o Seu Jerônimo pegam no balcão e entregam)
  const balcoesBaile = planoBaile ? balcoesDoBaile(planoBaile) : [];
  const acenarBaile = (n: number) => {
    const quem = replicaCriaturas.lista.find(
      (q) => q.morador?.povoado === POVOADO_BAILE && q.morador.n === n,
    );
    if (quem) gestos?.evento({ e: 'gesto', gesto: 'acenar', criatura: quem.id });
  };
  const comprasBaile = planoBaile
    ? criarRenderCompras(scene, {
        balcoes: balcoesBaile,
        comprador: (id) => {
          if (id === voce) return { boneco: personagem, animador };
          const b = outrosJogadores.personagemDe(id);
          const a = outrosJogadores.animadorDe(id);
          return b && a ? { boneco: b, animador: a } : null;
        },
        vendedora: (n) => {
          const c = replicaCriaturas.lista.find(
            (q) => q.morador?.povoado === POVOADO_BAILE && q.morador.n === n && q.estado !== 'morrendo',
          );
          return c ? renderCriaturas.bonecoDoMorador(c.id) : null;
        },
        // (o docinho, a caneca e a surpresa já estão prontos no balcão: a vendedora só pega)
        preparo: () => {},
        aceno: (n) => acenarBaile(n),
        som: (qual, onde) => {
          const j = controle.jogador;
          if (Math.hypot(onde.x - j.x, onde.z - j.z) > 14) return;
          // (spec 040: do brinquedo, de onde acontece)
          somEfeito(
            qual === 'fichinha' ? 'moeda' : qual === 'pulo' ? 'puf' : 'recusa',
            80,
            lugarDoPonto(onde),
          );
        },
        preparar: prepararEfeito,
      })
    : null;
  estado.baileCompras = {
    comprar: (i) => {
      enviarTelemetria(true);
      enviar({ t: 'baile', a: 'comprar', i });
    },
    acenar: (n) => acenarBaile(n),
    balcoes: () => balcoesBaile,
    estado: () => comprasBaile?.estado() ?? [],
  };
  estado.vilaCompras = {
    comprar: (i) => {
      enviarTelemetria(true);
      enviar({ t: 'vila', a: 'comprar', i });
      // (o toque no carrinho do parque conta como toque no brinquedo dele, como antes da compra)
      const b = balcoesVila[i];
      if (b && b.barraca !== 'lanche' && b.barraca !== 'lanchonete')
        estado.parqueToques = (estado.parqueToques ?? 0) + 1;
    },
    acenar: (n) => acenar(n),
    balcoes: () => balcoesVila,
    estado: () => comprasVila?.estado() ?? [],
  };
  /** As missões do parque na tela, uma vez por quadro. */
  function quadroMissoesVila(tempo: number): void {
    if (!planoVila || !missoesVila) return;
    const v = cliente.vila.estado;
    for (const [i, ate] of balaoDescendo) if (tempo > ate) balaoDescendo.delete(i);
    const fugidos: [boolean, boolean, boolean] = [false, false, false];
    for (let i = 0; i < N_BALOES; i++)
      fugidos[i] = baloesAVista && !v?.bal?.[i] && !balaoDescendo.has(i);
    if (fenoNoCocho && tempo > fenoAte) fenoNoCocho = 0;
    const j = controle.jogador;
    const comBalao: { id: string; x: number; y: number; z: number; yaw: number }[] = [];
    const ids = v?.balao;
    if (ids?.length) {
      if (ids.includes(voce))
        comBalao.push({ id: voce, x: j.x, y: j.y, z: j.z, yaw: animador.yaw() });
      if (ids.length > comBalao.length)
        for (const o of outrosJogadores.lista)
          if (ids.includes(o.id))
            comBalao.push({ id: o.id, x: o.x, y: o.y, z: o.z, yaw: o.yawCorpo });
    }
    missoesVila.quadro({
      t: tempo,
      tNucleo: cliente.vila.tempo(tempo),
      fugidos,
      eu: { x: j.x, y: j.y, z: j.z, yaw: animador.yaw() },
      camYaw: camera.rotation.y,
      comBalao,
      feno: fenoNoCocho,
    });
    missoesCasaVila?.quadro({
      t: tempo,
      espalhados: espalhadosAVista,
      eu: { x: j.x, y: j.y, z: j.z },
    });
  }
  /** Parte 3B: os eventos das missões da casa (o brinquedo no baú, o bolo da vovó). */
  function eventoDaCasa(e: Extract<EventoNucleo, { e: 'vilaGuardou' | 'vilaBolo' }>): void {
    if (!planoVila || !missoesVila) return;
    const c = planoVila.pontos.casa;
    const meu = e.quem === voce;
    if (e.e === 'vilaGuardou') {
      if (meu) missoesCasaVila?.guardar(e.i);
      setTimeout(() => somCasa?.tocar('bau', { x: c.bau[0], z: c.bau[2] }), meu ? 850 : 0);
      return;
    }
    // o bolo: a vovó comemora (os corações, sem a pelúcia) e a fatia voa até quem levou a vitamina
    const quem = replicaCriaturas.lista.find(
      (q) => q.morador?.povoado === 'vila' && q.morador.n === AVO,
    );
    const [x, y, z] = quem ? [quem.x, quem.y, quem.z] : planoVila.pontos.postos.avo;
    const cv = c.sofa.assentos[0];
    missoesVila.vovo(x, y, z, quem?.yaw ?? 0, Math.hypot(x - cv.x, z - cv.z) < 0.8, false);
    somRua?.tocar('vovo', { x, z });
    if (quem) gestos?.evento({ e: 'gesto', gesto: 'comemorar', criatura: quem.id });
    if (meu) {
      missoesCasaVila?.bolo();
      setTimeout(() => somRua?.tocar('prenda', { x: c.bolo[0], z: c.bolo[2] }), 300);
    }
  }
  /** Os eventos das missões do parque (o que a criança fez e o que os amigos veem). */
  function eventoDasMissoes(
    e: Extract<EventoNucleo, { e: 'vilaBalao' | 'vilaPrenda' | 'vilaVovo' | 'vilaLanche' }>,
  ): void {
    if (!planoVila || !missoesVila) return;
    const pq = planoVila.pontos.parque;
    const agora = performance.now() / 1000;
    const meu = e.quem === voce;
    const j = controle.jogador;
    if (e.e === 'vilaBalao') {
      if (!meu) return;
      // (o balão continua à vista enquanto desce até a mão: a tela cuida dele agora)
      balaoDescendo.set(e.i, agora + 0.1);
      missoesVila.pegar(e.i, !!e.presente);
      somRua?.tocar('balaoDesce', { x: j.x, z: j.z });
      if (e.presente) setTimeout(() => somRua?.tocar('balaoPresente', { x: j.x, z: j.z }), 1300);
      // a Dona Flor acena de lá
      acenar(VENDEDORA_DE_BALOES);
    } else if (e.e === 'vilaPrenda') {
      const de = e.i ? pq.pescaria : pq.argola;
      if (meu) somRua?.tocar('carimbo', { x: de[0], z: de[2] });
      if (e.pelucia && meu) {
        missoesVila.pelucia([de[0], de[1] + 1.2, de[2]]);
        setTimeout(() => somRua?.tocar('prenda', { x: de[0], z: de[2] }), 350);
      }
    } else if (e.e === 'vilaVovo') {
      const a = planoVila.pontos.postos.avo;
      const quem = replicaCriaturas.lista.find(
        (q) => q.morador?.povoado === 'vila' && q.morador.n === AVO,
      );
      const [x, y, z] = quem ? [quem.x, quem.y, quem.z] : a;
      // (os corações dela são os da roda das missões: seis, em volta, sem amontoar)
      // (sentada no sofá da Casa anos 80, a prenda vai no colo dela: na altura do peito,
      // sentada, ela tapava o rosto)
      const cv = planoVila.pontos.casa.sofa.assentos[0];
      const sentada = Math.hypot(x - cv.x, z - cv.z) < 0.8;
      missoesVila.vovo(x, y, z, quem?.yaw ?? 0, sentada);
      somRua?.tocar('vovo', { x, z });
      if (quem) gestos?.evento({ e: 'gesto', gesto: 'comemorar', criatura: quem.id });
    } else {
      fenoNoCocho = e.fim ? 2 : Math.max(1, fenoNoCocho);
      fenoAte = agora + 22;
      missoesVila.lanche();
      const onde = { x: pq.cocho[0], z: pq.cocho[2] };
      somRua?.tocar('cocho', onde);
      // as lhamas chegam e pulam um pouco depois (o núcleo marca os pulinhos a partir de 2,4 s)
      // (o som e os coraçõezinhos em cima das lhamas que chegaram no cocho: comem felizes)
      for (const ms of e.fim ? [2400, 3300, 4300] : [2400, 3400])
        setTimeout(() => {
          somRua?.tocar('lhamaFeliz', onde);
          for (const c of replicaCriaturas.lista)
            if (
              !c.morador &&
              c.tipo in CRIATURAS &&
              Math.hypot(c.x - onde.x, c.z - onde.z) < 3.2
            )
              coracoes.soltar(c.x, c.y + CRIATURAS[c.tipo].alt + 0.2, c.z, 3);
        }, ms);
    }
  }
  estado.eventosVila = planoVila ? [] : undefined;
  estado.showVila = () => showVila?.estado() ?? null;
  /** Spec 026: a pista onde os patins deslizam (o bloco embaixo dos pés é a pista quadriculada). */
  const pistaDosPatins = (x: number, z: number) =>
    blocoEm(Math.floor(x), Math.floor(controle.jogador.y - 0.05), Math.floor(z)) ===
    Bloco.PISTA_NEON;
  // (os patins não vão mais salvos com o mundo: o que estava salvo antes some no próximo salvar)
  salvaveis.set('patins', { salvar: () => undefined });
  /**
   * Calçar e tirar os patins (dono, 16 nov 2026): só quando a criança escolhe (o toque no
   * suporte do rinque calça e tira; "Tirar patins" na roda tira em qualquer lugar), e com
   * resposta na hora: calçando, um pulinho, as rodinhas rolando, o "plim" e as faíscas de neon
   * nos pés; tirando, o som de guardar e um sopro de poeirinha.
   */
  estado.vilaPatins = (calcar) => {
    if (!planoVila || calcar === !!aparencia.patins) return;
    // spec 036 (T04): de patins não se monta: desce do brinquedo antes, com o puf
    if (calcar) descerDoBrinquedo();
    aparencia = normalizarAparencia({ ...aparencia, patins: calcar ? true : undefined });
    if (!calcar) delete aparencia.patins;
    personagem.aplicarAparencia(aparencia);
    controle.definirDeslize(calcar ? pistaDosPatins : null);
    enviar({
      t: 'aparencia',
      aparencia: semDesbloqueios({ ...aparencia }) as Record<string, unknown>,
    });
    const j = controle.jogador;
    if (calcar) {
      if (j.noChao && !j.voando) {
        j.vy = 4.6;
        j.noChao = false;
      }
      tocarSomInterface('plim');
      somVila?.tocarBrinquedo('rodinhas');
    } else tocarSomInterface('mochila');
    // faíscas de neon em roda nos pés (calçou) ou poeirinha clara (tirou)
    const cores: [number, number, number][] = calcar
      ? [
          [0.3, 0.95, 1],
          [1, 0.9, 0.35],
          [1, 1, 1],
        ]
      : [
          [0.92, 0.9, 0.86],
          [0.8, 0.78, 0.76],
        ];
    const n = calcar ? 18 : 8;
    pool.emitir(
      Array.from({ length: n }, (_, i) => {
        const ang = (i / n) * Math.PI * 2 + rngFx() * 0.4;
        const v = calcar ? 1.6 + rngFx() * 1.2 : 0.7 + rngFx() * 0.5;
        return {
          x: j.x + Math.cos(ang) * 0.25,
          y: j.y + 0.12,
          z: j.z + Math.sin(ang) * 0.25,
          vx: Math.cos(ang) * v,
          vy: calcar ? 2 + rngFx() * 1.6 : 0.8 + rngFx() * 0.5,
          vz: Math.sin(ang) * v,
          cor: cores[i % cores.length],
          tipo: CONFETE,
        };
      }),
    );
    estado.patinsTrocas = (estado.patinsTrocas ?? 0) + 1;
    window.dispatchEvent(new CustomEvent('brumaluz:patins', { detail: { calcados: calcar } }));
  };
  /**
   * Spec 026 (parte 3): pegar e guardar o skate do suporte da pista de skate (como os patins: só
   * quando a criança escolhe, nunca junto deles). Pegando, o pulinho para cima da prancha e o som
   * das rodinhas; guardando, o "toc" de pôr de volta no suporte.
   */
  estado.vilaSkate = (pegar) => {
    if (!planoVila || pegar === !!aparencia.skate) return;
    if (pegar && aparencia.patins) estado.vilaPatins?.(false);
    // spec 036 (T04): de skate não se monta: desce do brinquedo antes, com o puf
    if (pegar) descerDoBrinquedo();
    aparencia = normalizarAparencia({ ...aparencia, skate: pegar ? true : undefined });
    if (!pegar) delete aparencia.skate;
    personagem.aplicarAparencia(aparencia);
    enviar({
      t: 'aparencia',
      aparencia: semDesbloqueios({ ...aparencia }) as Record<string, unknown>,
    });
    const j = controle.jogador;
    if (pegar && j.noChao && !j.voando) {
      j.vy = 4.2;
      j.noChao = false;
    }
    somCasa?.tocar(pegar ? 'skate' : 'guardarSkate');
    tocarSomInterface(pegar ? 'plim' : 'mochila');
    estado.skateTrocas = (estado.skateTrocas ?? 0) + 1;
    window.dispatchEvent(new CustomEvent('brumaluz:skate', { detail: { pegou: pegar } }));
  };
  /** Spec 027 (T32): na vassoura, o deslize vale na pedrinha lilás (a praça e os caminhos). */
  const pistaDaVassoura = (x: number, z: number, y: number) =>
    naPedrinhaLilas((bx, by, bz) => blocoEm(bx, by, bz), x, z, y);
  /**
   * Spec 027 (T32): pegar e guardar a vassoura-patinete (o porta-vassouras da varanda da Vovó e o
   * "Guardar vassoura" da roda). Como o skate da Vila: só quando a criança escolhe, de graça, e o
   * boneco não é refeito (nem o dos amigos): a vassoura acende debaixo dos pés. Montada, desce
   * antes, com o puf. Pegando, o brilhinho dourado e lilás e o "plim"; guardando, o de guardar.
   */
  estado.baileVassoura = (pegar) => {
    if (!planoBaile || pegar === !!aparencia.vassoura) return;
    if (pegar) descerDoBrinquedo();
    const nova = normalizarAparencia({ ...aparencia, vassoura: pegar ? true : undefined });
    if (!pegar) delete nova.vassoura;
    // (só a vassoura muda: o resto da aparência é o mesmo, e o boneco fica)
    aparencia = nova;
    if (personagem.definirVassoura) personagem.definirVassoura(pegar ? modoDaVassouraAgora() : null);
    else personagem.aplicarAparencia(aparencia);
    controle.definirDeslize(pegar ? pistaDaVassoura : null);
    enviarAparenciaDeAgora();
    const j = controle.jogador;
    tocarSomInterface(pegar ? 'plim' : 'mochila');
    const cores: [number, number, number][] = pegar
      ? [
          [1, 0.83, 0.35],
          [0.79, 0.66, 1],
          [1, 0.91, 0.63],
        ]
      : [
          [0.96, 0.92, 0.8],
          [0.85, 0.78, 0.95],
        ];
    const n = pegar ? 16 : 8;
    pool.emitir(
      Array.from({ length: n }, (_, i) => {
        const ang = (i / n) * Math.PI * 2 + rngFx() * 0.4;
        const v = pegar ? 1.3 + rngFx() * 0.9 : 0.7 + rngFx() * 0.5;
        return {
          x: j.x + Math.cos(ang) * 0.3,
          y: j.y + 0.15,
          z: j.z + Math.sin(ang) * 0.3,
          vx: Math.cos(ang) * v,
          vy: pegar ? 1.6 + rngFx() * 1.2 : 0.8 + rngFx() * 0.5,
          vz: Math.sin(ang) * v,
          cor: cores[i % cores.length],
          tipo: CONFETE,
        };
      }),
    );
    estado.vassouraTrocas = (estado.vassouraTrocas ?? 0) + 1;
    window.dispatchEvent(new CustomEvent('brumaluz:vassoura', { detail: { pegou: pegar } }));
  };
  estado.vassouraNoDesenho = () => personagem.vassoura?.() ?? null;
  // os amigos de vassoura: dentro das casas e na água, ela vai para a mão deles também
  if (planoBaile)
    outrosJogadores.definirOndeVassoura((x, y, z) => ({
      dentroDeCasa: !!dentroDoBaile(planoBaile, x, y, z),
      nadando: blocoEm(Math.floor(x), Math.floor(y + 0.3), Math.floor(z)) === Bloco.AGUA,
    }));
  /**
   * Spec 027 (T32): onde a vassoura vai no desenho agora: nos pés andando; na mão dentro das
   * casas e do castelinho, voando, nadando e sentada (o móvel, a torre, os passeios).
   */
  function modoDaVassouraAgora(): ModoVassoura {
    const j = controle.jogador;
    return modoDaVassoura({
      dentroDeCasa: !!planoBaile && !!dentroDoBaile(planoBaile, j.x, j.y, j.z),
      voando: !!j.voando,
      nadando: !!j.naAgua,
      sentada: !!meuAssento || !!naTorreAgora() || brinquedosDeTema.agora().length > 0,
    });
  }
  // spec 027 (T18): a festa desta criança e os toques das missões (a lanterna acende e a porta
  // abre na hora, pela previsão; o núcleo confere e manda o resto)
  estado.baileEstado = () => (planoBaile ? cliente.baile.estado : null);
  estado.baileReplica = () => cliente.baile;
  estado.baileToques = () => (planoBaile ? pontosDasMissoes(planoBaile) : null);
  estado.baileTela = () =>
    renderBaile
      ? {
          ...(renderBaile.missoes?.estado() ?? {}),
          portas: renderBaile.estadoPortas(),
          bichos: renderBaile.bichos.lista(),
        }
      : null;
  // ---- spec 027, parte 2 (T27 e T28): o cabide da loja e a torre num toque, na tela
  /** O lugar de `id` no passeio da torre agora (o trilho do núcleo), ou null. */
  const naTorreDe = (id: string): LugarTorre | null => {
    if (!planoBaile) return null;
    const v = cliente.baile.estado;
    if (!v?.tr) return null;
    const tn = cliente.baile.tempo(performance.now() / 1000);
    return tn === null ? null : lugarNaTorreDe(planoBaile, v.tr, id, tn);
  };
  /** O corpo desta criança no passeio da torre (a física para; o controle não mexe nele). */
  function naTorreAgora(): LugarTorre | null {
    return naTorreDe(voce);
  }
  /** A fase da torre no quadro de antes (o "uiii" sai na virada para a descida). */
  let faseDaTorreAntes: LugarTorre['fase'] | null = null;
  // ---- spec 027, parte 3 (T33): os passeios de sentar (o trem), na tela. O núcleo é dono do
  // lugar; aqui o boneco fica onde ele está, com a pose de sentado
  const passeiosBaile = planoBaile
    ? criarPasseiosNaTela({
        plano: planoBaile,
        voce,
        vista: () => cliente.baile.estado?.pa,
        tempoNucleo: () => cliente.baile.tempo(performance.now() / 1000),
        jogador: controle.jogador,
        aoSentar: () => {
          somEfeito('sentar');
          estado.baileSentou = (estado.baileSentou ?? 0) + 1;
        },
        aoDescer: () => somEfeito('sentar'),
        // (T35: do carrossel e do balanço, empurrar o controle também desce)
        andando: () => {
          const t = controle.teclas;
          return !!(t.frente || t.tras || t.esquerda || t.direita);
        },
        sair: () => estado.bailePasseios?.sair(),
        // (T35: no carrossel a câmera vai junto do morceguinho, por baixo do toldo)
        camera: {
          yaw: () => camera.rotation.y,
          pitch: () => camera.rotation.x,
          apontar: (y, p) => controle.apontar(y, p, true),
          mexeuEm: () => controle.mexeuEm,
          zoom: () => orbita.zoom(),
          definirZoom: (d) => void orbita.definirZoom(d),
          // (portão visual da parte 3: no trem, na passagem do túnel, o fantasminha da janela)
          olharPara: (x, y, z) => olharPara(x, y, z),
          // (e no carrossel, a vista pela altura do pivô: no computador ele é mais alto, e a vista
          // baixa até a do celular)
          alturaPivo: () => orbita.alturaPivo(),
          baixarVista: (k) => orbita.baixarVista(k),
          // (e, no túnel, quanto a câmera vira para o fantasminha, pela área visível)
          deitada: () => engine.getRenderWidth() > engine.getRenderHeight(),
        },
      })
    : null;
  // T34: o Trem das Risadas na tela (o laço, o túnel, a estação e o trem andando pelo relógio do
  // núcleo), só com o chão do laço desenhado
  const tremNaTela = planoBaile
    ? criarTremNaTela(scene, planoBaile, {
        temMalha: (cx, cz) => malhas.has(chave(cx, cz)),
        tapaOGlow,
        brilha: brilhaNaVila,
        semBrilho: (m) => glow.addExcludedMesh(m),
      })
    : null;
  estado.baileTrem = () => tremNaTela?.estado() ?? null;
  // T35: o carrossel de morcegos e o balanço de teia, girando e balançando pelo relógio do núcleo
  const brinquedosNaTela = planoBaile
    ? criarBrinquedosNaTela(scene, planoBaile, {
        temMalha: (cx, cz) => malhas.has(chave(cx, cz)),
        tapaOGlow,
        brilha: brilhaNaVila,
      })
    : null;
  estado.baileBrinquedos = () => brinquedosNaTela?.estado() ?? null;
  // T36: os três arcos de lanternas da n9 (acesos pela vista `ar` da festa)
  const arcosNaTela = planoBaile
    ? criarArcosNaTela(scene, planoBaile, {
        temMalha: (cx, cz) => malhas.has(chave(cx, cz)),
        tapaOGlow,
        brilha: brilhaNaVila,
      })
    : null;
  estado.baileArcos = () => arcosNaTela?.estado() ?? null;
  // (e o bichinho premium que segue a criança não entra no laço: com ela no trem, espera na
  // plataforma)
  if (planoBaile) efeitosPremium(scene).definirFora(bichoForaDoLaco(planoBaile.passeios.trem));
  if (planoBaile)
    // os amigos no passeio da torre: no caminho certo (subindo em pé, descendo sentados na calha);
    // (parte 3: e nos passeios de sentar, no lugar deles)
    outrosJogadores.definirAssento((id) => {
      const l = naTorreDe(id);
      if (l) return { x: l.x, y: l.y, z: l.z, yaw: l.yaw, juntas: l.fase === 'desce' ? JUNTAS_SOFA : {} };
      const tn = cliente.baile.tempo(performance.now() / 1000);
      return tn === null ? null : amigoNoPasseio(planoBaile, cliente.baile.estado?.pa, id, tn);
    });
  estado.baileDentro = {
    cabide: (i) => {
      if (!planoBaile) return;
      enviarTelemetria(true);
      enviar({ t: 'baile', a: 'cabide', i } as Comando);
    },
    torre: () => {
      if (!planoBaile || naTorreAgora()) return;
      enviarTelemetria(true);
      enviar({ t: 'baile', a: 'torre' } as Comando);
    },
    orgao: () => {
      if (!planoBaile) return;
      const i = MELODIA_ORGAO[notaDoOrgao++ % MELODIA_ORGAO.length];
      enviarTelemetria(true);
      enviar({ t: 'baile', a: 'orgao', i } as Comando);
    },
    tocar: (a) => {
      if (!planoBaile) return;
      enviarTelemetria(true);
      enviar({ t: 'baile', a } as Comando);
    },
    instrumento: (i) => {
      if (!planoBaile) return;
      enviarTelemetria(true);
      enviar({ t: 'baile', a: 'instrumento', i } as Comando);
    },
    passeio: () => naTorreAgora(),
  };
  /** A próxima nota da musiquinha do órgão, nesta tela. */
  let notaDoOrgao = 0;
  estado.eventosOrgao = [];

  // ---- spec 027, parte 2 (T29/T30): a festa do palco na tela, a parte dos moradores
  // - o desfile de quem desfila sozinha: a Lulu, o Dudu e o Bento desfilam com ela, como cópias
  //   só na tela dela (os de verdade ficam no posto; com amigas, elas desfilam juntas);
  // - o show: os moradores à vista do palco dançam no lugar deles (o gesto de dançar da 015).
  /** A festa do palco nesta tela (o relógio da tela no começo), ou null. */
  let festaNaTela: { tipo: TipoFesta; quem: string[]; desde: number } | null = null;
  const copiasDoDesfile: {
    boneco: Personagem;
    animador: ReturnType<typeof criarAnimador>;
    lado: number;
    atras: number;
    acena?: boolean;
  }[] = [];
  /**
   * Portão da parte 2: o aceno baixo das cópias do desfile (o braço para a frente, a mão perto do
   * rosto, balançando): o aceno de antes esticava o braço para o alto.
   */
  const acenoBaixo = (): CamadaPose => {
    const t0 = performance.now() / 1000;
    return (base) => {
      const f = performance.now() / 1000 - t0;
      return aplicarJuntas(base, { bdX: -1.2, bdZ: 0.55 + 0.28 * Math.sin(f * 8), cabZ: 0.05 * Math.sin(f * 4) }, 1);
    };
  };
  let dancouEm = -Infinity;
  /** T30: o Bento que já está com a camada do bumbo neste show (o id; -1 fora do show). */
  let bumboNoBento = -1;
  /** Os instrumentos da n8 que esta tela mostra como pegos (a cópia de cada criança). */
  const instrumentosPegos = [false, false, false];
  /** Quando esta tela viu o evento do instrumento pego (a alma chega um tico depois: não pisca). */
  const instrumentoPegoEm = [-Infinity, -Infinity, -Infinity];
  /** Começa (ou continua) a festa do palco nesta tela. `desde`: o relógio da tela. */
  function festaDoPalco(tipo: TipoFesta, quem: readonly string[], desde: number): void {
    if (!planoBaile) return;
    if (festaNaTela && Math.abs(festaNaTela.desde - desde) < 0.5) {
      for (const q of quem) if (!festaNaTela.quem.includes(q)) festaNaTela.quem.push(q);
      return;
    }
    festaNaTela = { tipo, quem: [...quem], desde };
    dancouEm = -Infinity;
    // o confete do palco e o bumbo do Bento (o desenho da T30)
    renderBaile?.festa.festa(tipo, desde);
    // desfilando sozinha: as três cópias atrás dela (o Bento no meio, a Lulu e o Dudu dos lados)
    if (tipo === 'desfile' && quem.length === 1 && quem[0] === voce) {
      const quais: [number, Profissao, number, number][] = [
        [N_BAILE.lulu, 'cozinheiro', -1.6, 1.4],
        [N_BAILE.bento, 'construtor', 0, 2.4],
        [N_BAILE.dudu, 'ferreiro', 1.6, 1.4],
      ];
      for (const [n, prof, lado, atras] of quais) {
        const c = renderCriaturas.copiaDoMorador(POVOADO_BAILE, n, prof);
        for (const m of c.boneco.raiz.getChildMeshes()) m.isPickable = false;
        copiasDoDesfile.push({ ...c, lado, atras });
      }
    }
  }
  function acabarFestaNaTela(): void {
    festaNaTela = null;
    bumboNoBento = -1;
    for (const c of copiasDoDesfile) c.boneco.descartar();
    copiasDoDesfile.length = 0;
  }
  /** A cada quadro: as cópias do desfile andam do fundo do palco até a ponta; no show, a dança. */
  function quadroDaFesta(agora: number, dt: number): void {
    if (!planoBaile) return;
    // quem entra no meio de uma festa (a vista traz a de agora)
    const v = cliente.baile.estado;
    const tn = cliente.baile.tempo(agora);
    // os instrumentos que esta criança já pegou (a cópia some só na tela dela; se a n8 recomeça,
    // eles voltam): a alma diz, a cada quadro, sem custo (o desenho só muda quando muda)
    const av = almaVista() as { abertas: { id: string; usos?: string[] }[]; feitas?: string[] } | null;
    const banda = av?.abertas.find((a) => a.id === M_BANDA)?.usos;
    const bandaFeita = !banda && !!av?.feitas?.includes(M_BANDA);
    for (let i = 0; i < 3; i++) {
      const pego = bandaFeita || !!banda?.includes(USOS_BANDA[i]);
      if (pego !== instrumentosPegos[i] && (pego || agora - instrumentoPegoEm[i] > 3)) {
        instrumentosPegos[i] = pego;
        renderBaile?.festa.instrumentoPego(i, pego);
      }
    }
    // (só se ela ainda está no ar: a vista velha de uma festa que já acabou não recomeça nada)
    if (!festaNaTela && v?.fs && tn !== null && tn - v.fs.desde < DURA_FESTA[v.fs.tipo] - 0.2)
      festaDoPalco(v.fs.tipo, v.fs.quem, agora - (tn - v.fs.desde));
    if (!festaNaTela) return;
    const f = agora - festaNaTela.desde;
    if (f >= DURA_FESTA[festaNaTela.tipo]) {
      acabarFestaNaTela();
      return;
    }
    const pl = planoBaile.pontos.palco;
    const meio = (pl.x0 + pl.x1 + 1) / 2;
    if (copiasDoDesfile.length) {
      // do fundo do palco até a ponta em 5 s, e lá acenam (a frente do palco olha para +z)
      const u = Math.min(1, f / 5);
      const z = pl.z0 + 1 + (pl.z1 - pl.z0 - 0.5) * u;
      const jd = controle.jogador;
      for (const c of copiasDoDesfile) {
        const cx = meio + c.lado;
        const cz = z - c.atras * (1 - u * 0.5);
        // (3ª rodada do portão: ninguém dentro da criança. A cópia que cairia no lugar dela sai do
        // desfile enquanto ela está ali: atrás dela, o Monstrinho largo ainda saía das costas e da
        // cabeça dela na foto de frente)
        // (com ela em cima do palco, o lugar do meio é dela: o Monstrinho do meio sai inteiro)
        const elaNoPalco = jd.x > pl.x0 - 0.5 && jd.x < pl.x1 + 1.5 && jd.z > pl.z0 - 0.5 && jd.z < pl.z1 + 1.6;
        const noLugar = (elaNoPalco && c.lado === 0) || (Math.abs(cx - jd.x) < 1.2 && Math.abs(cz - jd.z) < 2.6);
        if (c.boneco.raiz.isEnabled(false) === noLugar) c.boneco.raiz.setEnabled(!noLugar);
        c.boneco.posicionar(cx, pl.y + 1, cz, 0);
        const pose = c.animador.atualizar(dt, {
          velocidadeHoriz: u < 1 ? 1.6 : 0,
          correndo: false,
          noChao: true,
          voando: false,
        });
        // (4ª rodada do portão: no desfile, as cópias de olhos sempre abertos. Nascidas juntas,
        // elas piscavam juntas, e a piscada, em traço, lia como cara de tédio)
        c.boneco.aplicarPose({ ...pose, piscar: false }, { dt, olhar: 0, vista: c.animador.vista() });
        // (portão da parte 2: o aceno baixo, o braço para a frente e a mão perto do rosto, nunca
        // esticado para o alto)
        if (u >= 1 && !c.acena) {
          c.acena = true;
          c.animador.definirCamada(acenoBaixo());
        }
      }
    }
    // no show (e no desfile), os moradores à vista do palco dançam no lugar deles
    if (agora - dancouEm >= 2.4) {
      dancouEm = agora;
      if (festaNaTela.tipo !== 'show') bumboNoBento = -1;
      for (const q of replicaCriaturas.lista)
        if (q.morador?.povoado === POVOADO_BAILE && Math.hypot(q.x - meio, q.z - (pl.z0 + pl.z1) / 2) < 32) {
          // (T30: no show, o Bento não dança: toca o bumbo, os braços no compasso das baquetas)
          if (festaNaTela.tipo === 'show' && q.morador.n === N_BAILE.bento) {
            const b = renderCriaturas.bonecoDoMorador(q.id);
            if (b && renderBaile && bumboNoBento !== q.id) {
              b.animador.definirCamada(renderBaile.festa.camadaDoBumbo());
              bumboNoBento = q.id;
            }
            continue;
          }
          // (portão da parte 2: o gesto direto no boneco, sem o balão do gesto em cima da cabeça:
          // de longe, os balões com o bonequinho dentro pareciam atravessar as paredes)
          renderCriaturas.bonecoDoMorador(q.id)?.animador.definirCamada(camadaDeGesto(festaNaTela.tipo === 'show' ? 'dancar' : 'aplaudir'));
        }
    }
  }
  estado.festaDoPalco = () =>
    festaNaTela ? { tipo: festaNaTela.tipo, quem: [...festaNaTela.quem], copias: copiasDoDesfile.length } : null;
  estado.festaDeTeste = (tipo) => festaDoPalco(tipo, [voce], performance.now() / 1000);
  estado.eventosBaile = [];
  estado.baileMissao = (c) => {
    if (!planoBaile) return;
    // T21: o som responde na hora do toque (a campainha, a lanterna que acende, ou a já acesa
    // piscando, mais baixinho, e o miado do Tufinho chamado); o dos amigos vem com o evento
    const agoraS = performance.now() / 1000;
    if (c.a === 'campainha') {
      const q = planoBaile.pontos.portas[c.i];
      if (q) somBaile?.tocar('campainha', { x: q.x, z: q.z }, ouvinteFesta());
    } else if (c.a === 'lanterna') {
      const l = planoBaile.pontos.lanternas[c.i];
      if (l) somBaile?.tocar('lanterna', { x: l[0], z: l[2] }, ouvinteFesta(), cliente.baile.acesa(c.i, agoraS) ? 0.6 : 1);
    } else if (c.a === 'tufinho') {
      const g = renderBaile?.bichos.lista().find((b) => b.nome === 'tufinho');
      if (g) somBaile?.tocar('miau', { x: g.x, z: g.z }, ouvinteFesta());
    }
    if (c.a === 'lanterna' || c.a === 'campainha') cliente.baile.prever(c, performance.now() / 1000);
    // (a porta já abre na hora do toque, a previsão; o núcleo confirma e o doce vem)
    const q = c.a === 'campainha' ? planoBaile.pontos.portas[c.i] : null;
    const k = q && renderBaile ? renderBaile.portaDaRua(q.x, q.z) : -1;
    if (k >= 0) renderBaile!.abrirPorta(k);
    enviarTelemetria(true);
    enviar({ t: 'baile', ...c } as Comando);
  };
  estado.vilaEstado = () => (planoVila ? cliente.vila.estado : null);
  estado.vilaComando = (c) => {
    if (!planoVila) return;
    enviarTelemetria(true);
    enviar({ t: 'vila', a: 'caixa', i: c.i });
  };
  estado.vilaTempo = () => cliente.vila.tempo(performance.now() / 1000);
  // spec 026 (parte 2): o passeio nos brinquedos do parque (sentar e ser levado). O núcleo é
  // dono da cadeira; aqui o boneco fica onde ela está, com a pose de sentado
  const vistaParque = () => cliente.vila.estado?.parque ?? null;
  // o bate-bate de guiar: o núcleo simula os carrinhos; aqui a tela prevê o da criança
  const analogico = { frente: 0, direita: 0 };
  const replicaBate = planoVila ? criarReplicaBate(planoVila.pontos.parque.bate) : null;
  if (replicaBate) cliente.ouvirBate((v, t, agora) => replicaBate.receber(v, t, agora));
  const carrosDoBate = () => replicaBate?.carros(performance.now() / 1000) ?? null;
  /** O controle de andar de agora, de -1 a 1 (o do toque é macio; o das teclas, tudo ou nada). */
  const controleDeAndar = (): { frente: number; direita: number } => {
    const t = controle.teclas;
    const frente = (t.frente ? 1 : 0) - (t.tras ? 1 : 0);
    const direita = (t.direita ? 1 : 0) - (t.esquerda ? 1 : 0);
    if (!frente && !direita) return { frente: 0, direita: 0 };
    return Math.hypot(analogico.frente, analogico.direita) > 0.2 ? analogico : { frente, direita };
  };
  const passeio = planoVila
    ? criarPasseio({
        parque: planoVila.pontos.parque,
        chao: planoVila.h + 1,
        voce,
        vista: vistaParque,
        tempoNucleo: () => cliente.vila.tempo(performance.now() / 1000),
        jogador: controle.jogador,
        andando: () => {
          const t = controle.teclas;
          return !!(t.frente || t.tras || t.esquerda || t.direita);
        },
        carros: carrosDoBate,
        sair: () => estado.vilaParque?.sair(),
        camera: {
          yaw: () => camera.rotation.y,
          pitch: () => camera.rotation.x,
          apontar: (y, p) => controle.apontar(y, p, true),
          mexeuEm: () => controle.mexeuEm,
          zoom: () => orbita.zoom(),
          definirZoom: (d) => void orbita.definirZoom(d),
        },
        aoSentar: (s) => {
          somEfeito('sentar');
          estado.parqueSentou = (estado.parqueSentou ?? 0) + 1;
          if (s.b === 'bate') replicaBate?.definirMeu(s.i);
        },
        aoDescer: () => {
          somEfeito('sentar');
          replicaBate?.definirMeu(-1);
        },
      })
    : null;
  // spec 026 (parte 3): a Casa anos 80 por dentro (o telhado que some, a câmera de cima, a TV, o
  // disco, os brinquedos, o sofá) e o trilho da rampa de skate
  /** O som da casa e da pista (criado mais abaixo, com o motor do áudio). */
  let somCasa: SomCasa | null = null;
  const casaCena = planoVila
    ? ligarCasaNaCena({
        scene,
        plano: planoVila,
        voce,
        temMalha: (cx, cz) => malhas.has(chave(cx, cz)),
        brilha: brilhaNaVila,
        tapaOGlow,
        vista: () => cliente.vila.estado,
        tempoNucleo: () => cliente.vila.tempo(performance.now() / 1000),
        jogador: controle.jogador,
        rumo: () => {
          const c = controleDeAndar();
          const yaw = camera.rotation.y;
          return {
            x: c.direita * Math.cos(yaw) + c.frente * Math.sin(yaw),
            z: -c.direita * Math.sin(yaw) + c.frente * Math.cos(yaw),
          };
        },
        deSkate: () => !!aparencia.skate,
        enviar: (c) => {
          enviarTelemetria(true);
          enviar({ t: 'vila', ...c } as Comando);
        },
        camera: {
          yaw: () => camera.rotation.y,
          pitch: () => camera.rotation.x,
          apontar: (y, p) => controle.apontar(y, p, true),
          mexeuEm: () => controle.mexeuEm,
          zoom: () => orbita.zoom(),
          definirZoom: (d) => void orbita.definirZoom(d),
          olho: () => cameraVisao.position,
        },
        dica: () => estado.dicaVila?.() ?? null,
        quantosDeSkate: () => (aparencia.skate ? 1 : 0) + outrosJogadores.deSkate(),
        plugins: [mundoSolido, mundoPlanta],
        sentar: () => void gestos?.fazer('sentar'),
        outros: () => outrosJogadores.lista,
        som: () => somCasa,
        telefone: () => estado.vilaMissoes?.rua('orelhao'),
      })
    : null;
  // spec 027 (parte 2): a casa da Vovó, a loja e o castelinho por dentro (o telhado que some e a
  // câmera de cima, como na Casa anos 80)
  // (t33: a moldura dourada em volta da tela, no espelho mágico)
  const molduraEspelho = planoBaile ? criarMolduraEspelho(canvas) : null;
  estado.molduraEspelho = () => !!molduraEspelho?.visivel();
  const salaBaile = planoBaile
    ? ligarDentroDoBaile({
        plano: planoBaile,
        plugins: [mundoSolido, mundoPlanta],
        jogador: controle.jogador,
        camera: {
          yaw: () => camera.rotation.y,
          pitch: () => camera.rotation.x,
          apontar: (y, p) => controle.apontar(y, p, true),
          mexeuEm: () => controle.mexeuEm,
          zoom: () => orbita.zoom(),
          definirZoom: (d) => void orbita.definirZoom(d),
          olho: () => cameraVisao.position,
          fov: () => camera.fov,
          inclinar: (rad, girar = 0) => {
            inclinacaoLente = rad;
            giroLente = girar;
          },
        },
        // (t32: no espelho, na prova da fantasia e na chegada do escorregador, a criança inteira
        // acima da interface; t33: no espelho, também no meio da largura)
        criancaNaTela: () => {
          const j = controle.jogador;
          const pes = estado.telaDoPonto?.(j.x, j.y, j.z);
          const cabeca = estado.telaDoPonto?.(j.x, j.y + 1.95, j.z);
          return pes && cabeca ? { pes: pes.y, cabeca: cabeca.y, x: (pes.x + cabeca.x) / 2 } : null;
        },
        faixaLivre: () => faixaLivreDaTela(),
        naTela: (x, y, z) => estado.telaDoPonto?.(x, y, z) ?? null,
        corte: (l, k, p) => renderBaile?.dentro.corte(l, k, p),
        // (o espelho passa a 1ª pessoa para a 3ª enquanto está virado)
        primeiraPessoa: { ligada: () => primeiraPessoa.ligada(), ligar: (s) => primeiraPessoa.ligar(s) },
        // (T28: no passeio da torre, a câmera de fora, em 3/4)
        naTorre: () => naTorreAgora(),
        // (t34: perto do caldeirão com as três frutas, a câmera mostra o caldeirão ao lado dela)
        foco: () => (planoBaile && estado.focoCaldeirao?.() ? [planoBaile.dentro.caldeirao[0], planoBaile.dentro.caldeirao[2]] : null),
        // (t35: perto da macieira com a n6 aberta, a câmera olha a copa de fora; e o rumo do corpo,
        // para o rosto de três quartos lá dentro)
        macieira: () => (planoBaile && estado.focoMacieira?.() ? [planoBaile.dentro.macieira[0], planoBaile.dentro.macieira[2]] : null),
        corpoYaw: () => animador.yaw(),
      })
    : null;
  estado.festaBaile = renderBaile?.festa;
  estado.salaBaile = salaBaile
    ? () => ({
        ...salaBaile.estado(),
        dentroDe: salaBaile.dentro(),
        malhas: renderBaile?.dentro.contagem(),
        // a câmera nunca dentro de um bloco (nem de parede, nem de telhado que não sumiu) e a
        // distância dela até os olhos da criança
        camLivre: !bloqueiaCamera(Math.floor(cameraVisao.position.x), Math.floor(cameraVisao.position.y), Math.floor(cameraVisao.position.z)),
        camOlho: [cameraVisao.position.x, cameraVisao.position.y, cameraVisao.position.z],
        camDist: Math.hypot(cameraVisao.position.x - camera.position.x, cameraVisao.position.y - camera.position.y, cameraVisao.position.z - camera.position.z),
        tufinho: renderBaile?.bichos.lista().find((b) => b.nome === 'tufinho') ?? null,
        naParede: renderBaile?.naParede().filter((q) => Math.hypot(q.x - controle.jogador.x, q.z - controle.jogador.z) < 12),
      })
    : undefined;
  // (spec 039, T06: e o assento do móvel, em todos os mundos)
  // (spec 027, parte 2: e o passeio da torre do Castelinho, o trilho do núcleo)
  // (spec 027, parte 3: e os passeios de sentar da festa, o trem)
  controle.definirAssento(
    () => passeio?.lugar() ?? passeiosBaile?.lugar() ?? casaCena?.lugar() ?? naTorreAgora() ?? lugarNoMovel(),
  );
  /**
   * Spec 027 (parte 3): sentada num brinquedo de tema, de qualquer mundo (o parque da Vila, os
   * passeios da festa): o dedo é do brinquedo, a 1ª pessoa sai. (Na fila da estação do trem ela
   * ainda está em pé.)
   */
  const sentadaNoBrinquedo = (): boolean => !!passeio?.sentado() || !!passeiosBaile?.noLugar();
  /** Levada por um brinquedo de tema agora (o boneco vai com o lugar, sem passos nem abrigo). */
  const levadaPorBrinquedo = (): boolean => !!passeio?.lugar() || !!passeiosBaile?.lugar();
  /**
   * O toque de quem está sentada num brinquedo de tema é do brinquedo (true: já foi usado). No
   * parque da Vila, o "tum", o empurrãozinho ou o realejo; no trem, o tchau aos fantasminhas na
   * passagem do túnel (a n10, T36; fora dela, nada).
   */
  const toqueNoBrinquedo = (): boolean => {
    if (estado.vilaParque?.toqueSentado()) return true;
    if (!passeiosBaile?.noLugar()) return false;
    tchauNoTunel();
    return true;
  };
  /** T36: no trem, a volta e o lugar desta criança se ela está na janela do túnel agora. */
  const naJanelaAgora = (): { vez: number; i: number } | null => {
    if (!planoBaile || !passeiosBaile?.noLugar()) return null;
    const s = noPasseioDaVista(cliente.baile.estado?.pa, voce);
    const tn = cliente.baile.tempo(performance.now() / 1000);
    if (!s || s.b !== 'trem' || tn === null) return null;
    return lugarNaJanela(planoBaile.passeios.trem, s.i, s.vez, tn) ? { vez: s.vez, i: s.i } : null;
  };
  /** O último tchau mandado (s da tela): um por vez, para o "sair" nunca esperar por ele. */
  let tchauEm = -Infinity;
  /** A volta em que esta tela já deu o tchau (o fantasminha acenou de volta). */
  let tchauDadoNaVez = -1;
  /**
   * T36 (n10, dono, 7 dez, D3): qualquer toque na passagem do túnel é o tchau. O fantasminha mais
   * perto acena de volta já na tela (com a risadinha); o núcleo confere pelo relógio e conta.
   */
  function tchauNoTunel(): void {
    const agora = performance.now() / 1000;
    if (!naJanelaAgora() || agora - tchauEm < ESPERA_TCHAU) return;
    tchauEm = agora;
    fantasminhaResponde(controle.jogador.x, controle.jogador.z);
    estado.tchausMandados = (estado.tchausMandados ?? 0) + 1;
    enviar({ t: 'baile', a: 'tchau' } as Comando);
  }
  /** O fantasminha mais perto de (x, z) acena de volta, com a risadinha. */
  function fantasminhaResponde(x: number, z: number): void {
    // (portão visual da parte 3, 3ª revisão: aceito o tchau, a mãozinha some na hora, sem esperar
    // a conta do núcleo voltar; ela ficava apontando com ele já acenando de volta)
    const w = naJanelaAgora();
    if (w) tchauDadoNaVez = w.vez;
    tremNaTela?.responder(x, z, performance.now() / 1000);
    const g = tremNaTela?.fantasminhaPerto(x, z);
    if (g) somBaile?.tocar('risadinha', { x: g[0], z: g[2] }, ouvinteFesta());
  }
  // (o "acenar" da roda vale o mesmo: o núcleo conta pelo gesto; aqui, a resposta na hora)
  if (planoBaile)
    window.addEventListener('brumaluz:gesto', (ev) => {
      if ((ev as CustomEvent<unknown>).detail !== 'acenar' || !naJanelaAgora()) return;
      fantasminhaResponde(controle.jogador.x, controle.jogador.z);
    });
  estado.baileTchau = () => {
    const w = naJanelaAgora();
    if (!w) return null;
    const j = controle.jogador;
    // (portão visual da parte 3: a mãozinha toca no fantasminha da saída do túnel, o que olha para
    // ela, bem na frente da câmera a bordo na passagem; o mais perto podia ser um de costas)
    const ponto = tremNaTela?.fantasminhaDaSaida() ?? tremNaTela?.fantasminhaPerto(j.x, j.z);
    if (!ponto) return null;
    // (portão visual da parte 3, 2ª rodada: a largura da carinha dele na tela, em px da página,
    // de um canto de baixo ao outro: a mãozinha só chega com ela grande, `CARINHA_NA_TELA`)
    const c = tremNaTela?.estado().saida?.carinha;
    const a = c ? estado.telaDoPonto?.(c[1][0], c[1][1], c[1][2]) : null;
    const b = c ? estado.telaDoPonto?.(c[2][0], c[2][1], c[2][2]) : null;
    const largura = a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    const contou = cliente.baile.estado?.tv === w.vez || tchauDadoNaVez === w.vez;
    return { vez: w.vez, ponto, contou, aVista: aVistaDaLente(ponto), largura };
  };
  /**
   * Portão visual da parte 3 (a n10): nada entre a lente e o meio dele (a parede do túnel, o morro
   * de blocos, o trem, a criança), a não ser o corpo dele mesmo. A mãozinha da
   * dica só aparece com o fantasminha à vista. A conta é pelo pixel onde ele aparece na tela (a
   * mesma projeção de `telaDoPonto`): a linha reta da lente até ele, no computador, passava livre
   * enquanto o pixel já mostrava a viga do túnel. É refeita quando ele ou a lente andam (a bordo,
   * a lente anda com o trem).
   */
  const PERTO_DO_MEIO = 0.05;
  const MALHA_DO_FANTASMINHA = 'baile-trem-fantasminha';
  let vistaDaLente = { em: -Infinity, x: NaN, y: NaN, z: NaN, olho: [NaN, NaN, NaN], ok: false };
  function aVistaDaLente([x, y, z]: [number, number, number]): boolean {
    const agora = performance.now();
    const v = vistaDaLente;
    // (a vista e a projeção da lente de agora, refeitas: as da cena são as do último quadro
    // desenhado, e a bordo, com a lente andando com o trem, o pixel dele ficava ao lado, fora da
    // viga do túnel que já o tapava)
    const vp = cameraVisao.getTransformationMatrix();
    const c = cameraVisao.globalPosition;
    const [ox, oy, oz] = v.olho;
    if (agora - v.em < 100 && Math.hypot(x - v.x, y - v.y, z - v.z) < 0.05 && Math.hypot(c.x - ox, c.y - oy, c.z - oz) < 0.05) return v.ok;
    // (pelo pixel onde a mãozinha aponta, a mesma conta da tela de `telaDoPonto`: a linha da
    // posição da lente até ele passava livre por fora da viga do túnel, e o pixel dele, na tela, já
    // mostrava a viga)
    const motor = scene.getEngine();
    const w = motor.getRenderWidth();
    const h = motor.getRenderHeight();
    const s = Vector3.Project(new Vector3(x, y, z), Matrix.IdentityReadOnly, vp, cameraVisao.viewport.toGlobal(w, h));
    let ok = false;
    if (s.z >= 0 && s.z <= 1) {
      const d = Math.hypot(x - c.x, y - c.y, z - c.z);
      // (todas as malhas desenhadas, as que não se tocam também: a criança, o trem; menos ele
      // mesmo, e então nada na frente do meio dele)
      // (o `pick` quer o ponto na escala da página: ele divide pela escala do desenho; com a
      // resolução mudada, o pixel do desenho mirava em outro lugar, a cabeça dela ou o chão)
      const hsl = motor.getHardwareScalingLevel();
      const bate = scene.pick(
        s.x * hsl,
        s.y * hsl,
        (m) => m.isEnabled() && m.isVisible && m.visibility > 0 && !m.name.startsWith(MALHA_DO_FANTASMINHA),
        false,
        cameraVisao,
      );
      ok = !bate?.hit || bate.distance > d - PERTO_DO_MEIO;
    }
    vistaDaLente = { em: agora, x, y, z, olho: [c.x, c.y, c.z], ok };
    return ok;
  }
  estado.noBrinquedo = () => !!passeio?.sentado() || !!passeiosBaile?.sentado();
  estado.sairDoBrinquedo = () => {
    if (passeio?.sentado()) estado.vilaParque?.sair();
    else if (passeiosBaile?.sentado()) estado.bailePasseios?.sair();
  };
  if (passeiosBaile)
    estado.bailePasseios = {
      sentado: () => passeiosBaile.sentado(),
      noLugar: () => passeiosBaile.noLugar(),
      lugar: () => passeiosBaile.lugar(),
      sentar: (b) => {
        if (passeiosBaile.sentado()) return;
        // (um lugar por vez: montada, desce antes; o núcleo confere de novo)
        descerDoBrinquedo();
        enviarTelemetria(true);
        enviar({ t: 'baile', a: 'sentar', b } as Comando);
      },
      sair: () => {
        if (passeiosBaile.sentado()) enviar({ t: 'baile', a: 'sair' } as Comando);
      },
    };
  if (casaCena)
    estado.vilaCasa = {
      tocar: (qual) => casaCena.tocar(qual),
      sentar: () => casaCena.sentar(),
      dentro: () => casaCena.dentro(),
      sala: () => casaCena.sala(),
      estado: () => ({
        ...casaCena.render.estado(),
        corte: casaCena.cortado(
          planoVila!.pontos.casa.corte.x0 + 3,
          planoVila!.pontos.casa.corte.y + 1,
          planoVila!.pontos.casa.corte.z0 + 3,
        ),
        trilho: casaCena.trilho.estado(),
        paredes: casaCena.paredesK(),
        moradoresVulto: casaCena.moradoresVulto(),
        // a câmera nunca dentro de um bloco (nem de parede, nem de telhado que não sumiu) e a
        // distância dela até os olhos da criança
        camLivre: !bloqueiaCamera(
          Math.floor(cameraVisao.position.x),
          Math.floor(cameraVisao.position.y),
          Math.floor(cameraVisao.position.z),
        ),
        camDist: Math.hypot(
          cameraVisao.position.x - camera.position.x,
          cameraVisao.position.y - camera.position.y,
          cameraVisao.position.z - camera.position.z,
        ),
      }),
    };
  if (planoVila) {
    const pq = planoVila.pontos.parque;
    outrosJogadores.definirAssento((id) => {
      const tn = cliente.vila.tempo(performance.now() / 1000);
      const l = lugarDoAmigo(pq, vistaParque(), id, tn, carrosDoBate());
      if (l) return { ...l, juntas: JUNTAS_SENTADO[l.b] };
      // parte 3: o amigo no trilho da rampa de skate
      return casaCena?.amigo(id) ?? null;
    });
  }
  /** O som do parque (criado mais abaixo, com o motor do áudio). */
  let somParque: SomParque | null = null;
  let tumDados = 0;
  /** Quando cada dupla de carrinhos fez "tum" na tela pela última vez (s): um por batida. */
  const tumNaTela = new Map<number, number>();
  /**
   * A batida do bate-bate na tela: o balanço, as estrelinhas, a faísca e o "tum". A do carrinho
   * da criança aparece na hora (a previsão); o núcleo conta de novo logo depois, e essa não repete.
   */
  function batidaNaTela(b: Batida, minha: boolean): void {
    const agora = performance.now() / 1000;
    const dupla = Math.min(b.a, b.b) * 16 + Math.max(b.a, b.b) + 16;
    if (agora - (tumNaTela.get(dupla) ?? -1e9) < 0.45) return;
    tumNaTela.set(dupla, agora);
    parqueVila?.tum(b.a, b.b, b.x, b.z, b.f);
    somParque?.tocar('tum', { x: b.x, z: b.z });
    estado.parqueBatidas = (estado.parqueBatidas ?? 0) + 1;
    // a criança ri de vez em quando (uma batida em outro carrinho sim, uma não)
    if (minha && b.b >= 0 && ++tumDados % 2 === 0)
      setTimeout(() => somParque?.tocar('risada', { x: b.x, z: b.z }), 240);
  }
  /** A distância (no chão) de um ponto até o meio do carrossel (o carrinho de pipoca do parque). */
  const distParque = (q: { x: number; z: number }) =>
    planoVila
      ? Math.hypot(
          q.x - planoVila.pontos.parque.carrossel.x,
          q.z - planoVila.pontos.parque.carrossel.z,
        )
      : Infinity;
  /** Onde fica cada brinquedo de tocar do parque (para o som vir de lá). */
  const lugarDoToque = (qual: ToqueParque, i = 0): { x: number; z: number } | null => {
    if (!planoVila) return null;
    const q = planoVila.pontos.parque;
    if (qual === 'roda') return { x: q.roda.x, z: q.roda.z };
    if (qual === 'carrossel') return { x: q.carrossel.x, z: q.carrossel.z };
    if (qual === 'pipoca') {
      const l = planoVila.pecas.filter((p) => p.tipo === 'pipoca');
      const p = l[((i % l.length) + l.length) % l.length];
      return p ? { x: p.x, z: p.z } : null;
    }
    const p = q[qual];
    return { x: p[0], z: p[2] };
  };
  const SOM_DO_TOQUE: Record<ToqueParque, import('../audio/somParque').ToqueParque> = {
    roda: 'roda',
    carrossel: 'floreio',
    baloes: 'balao',
    argola: 'argola',
    pescaria: 'agua',
    pipoca: 'estouro',
    algodao: 'algodao',
  };
  if (planoVila && parqueVila)
    estado.vilaParque = {
      sentado: () => passeio?.sentado() ?? null,
      lugar: () => passeio?.lugar() ?? null,
      progresso: () => passeio?.progresso() ?? 0,
      sentar: (b) => {
        if (passeio?.sentado()) return;
        // spec 036 (T04): montada, desce antes (os amigos nunca veem o brinquedo no carrossel)
        descerDoBrinquedo();
        enviarTelemetria(true);
        enviar({ t: 'vila', a: 'sentar', b });
      },
      sair: () => {
        if (passeio?.sentado()) enviar({ t: 'vila', a: 'sair' });
      },
      tocar: (qual, i = 0) => {
        parqueVila.tocar(qual, i);
        const onde = lugarDoToque(qual, i) ?? undefined;
        somParque?.tocar(SOM_DO_TOQUE[qual], onde);
        // o carrinho de pipoca toca o sininho antes de estourar
        if (qual === 'pipoca') somParque?.tocar('sininho', onde);
        // a roda-gigante: o empurrãozinho vale para todos (o núcleo guarda)
        if (qual === 'roda') enviar({ t: 'vila', a: 'roda' });
        // quem cuida do brinquedo acena para a criança (o pipoqueiro, a vendedora de balões)
        const dono =
          qual === 'baloes'
            ? VENDEDORA_DE_BALOES
            : qual === 'algodao' || (qual === 'pipoca' && onde && distParque(onde) < 40)
              ? PIPOQUEIRO
              : -1;
        const quem =
          dono < 0
            ? undefined
            : replicaCriaturas.lista.find(
                (q) => q.morador?.povoado === 'vila' && q.morador.n === dono,
              );
        if (quem) gestos?.evento({ e: 'gesto', gesto: 'acenar', criatura: quem.id });
        estado.parqueToques = (estado.parqueToques ?? 0) + 1;
      },
      toqueSentado: () => {
        const s = passeio?.sentado();
        if (!s) return false;
        // (no bate-bate o toque não faz nada: a batida é de verdade, guiando)
        if (s.b !== 'bate') estado.vilaParque?.tocar(s.b === 'roda' ? 'roda' : 'carrossel');
        return true;
      },
      carros: carrosDoBate,
      carrinhoLivre: () => {
        const v = vistaParque();
        const ocupados = new Set(
          Object.values(v?.s ?? {})
            .filter((q) => q[0] === 2)
            .map((q) => q[1]),
        );
        const j = controle.jogador;
        return carrinhoLivrePerto(
          planoVila.pontos.parque.bate,
          j.x,
          j.z,
          (i) => ocupados.has(i),
          carrosDoBate(),
        );
      },
      bate: () => ({
        ...(replicaBate?.info() ?? { pendentes: 0, refeitos: 0, maiorErro: 0, seq: 0, quadros: 0 }),
        batidas: estado.parqueBatidas ?? 0,
      }),
    };
  estado.vilaPecas = () =>
    renderVila
      ? {
          ...renderVila.contagem(),
          semChao: renderVila.semChao(),
          sosias: renderVila.sosias.lista(),
          // pedaço de sósia à vista com o chunk de verdade desenhado (sempre vazio)
          sosiaEmDobro: renderVila.sosias
            .pedacos()
            .filter((q) => q.visivel && malhas.has(chave(q.cx, q.cz)))
            .map((q) => `${q.nome}@${q.cx},${q.cz}`),
        }
      : null;
  const fila = criarFilaRemalha<RespostaChunk>();
  const pedidos = new Set<string>();
  const prioritarios = new Set<string>();
  const versoesPedidas = new Map<string, number>();
  const worker = new Worker(new URL('../workers/chunk.worker.ts', import.meta.url), {
    type: 'module',
  });
  // Edições têm um worker só delas: nunca esperam atrás do terreno que está carregando.
  const workerEdicao = new Worker(new URL('../workers/chunk.worker.ts', import.meta.url), {
    type: 'module',
  });
  // o estilo do mundo do tema vai antes de qualquer pedido de chunk
  const coresPlantas = coresDasPlantas(atlas);
  // as pecinhas na mão e no chão (itens) usam as mesmas cores do mundo
  definirCoresPlantas(coresPlantas);
  // qualidade automática (spec 012): no celular as quinas são chanfros e as bolinhas têm
  // menos gomos; ?detalhe=alto|baixo força para comparar
  const pedidoDetalhe = new URLSearchParams(location.search).get('detalhe');
  const detalhe: 'alto' | 'baixo' =
    pedidoDetalhe === 'alto' || pedidoDetalhe === 'baixo'
      ? pedidoDetalhe
      : toqueGrosso
        ? 'baixo'
        : 'alto';
  estado.detalhe = detalhe;
  const inicioWorker = {
    estilo: estiloMundo(),
    semPovoado,
    coresPlantas,
    detalhe,
    obrasFeitas: obrasFeitas(),
    canto: escolhaDoCanto(),
  };
  worker.postMessage(inicioWorker);
  workerEdicao.postMessage(inicioWorker);
  /** Momento da edição por chunk (para medir quanto o bloco demora a aparecer). */
  const inicioEdicao = new Map<string, number>();
  const receber = (ev: MessageEvent<RespostaChunk>) => {
    const r = ev.data;
    if (r.base) provedor.registrar(r.cx, r.cz, r.base);
    const k = chave(r.cx, r.cz);
    // chunk editado: aplica na hora, sem esperar a fila do quadro
    if (prioritarios.has(k) && malhas.has(k)) {
      if (r.versao < (versoesPedidas.get(k) ?? 0)) return; // já há uma versão mais nova a caminho
      prioritarios.delete(k);
      aplicar(r);
      liberarOcultos(k);
      const t0 = inicioEdicao.get(k);
      if (t0 !== undefined) {
        estado.latenciaEdicaoMs = performance.now() - t0;
        inicioEdicao.delete(k);
      }
      estado.remalhasConcluidas = (estado.remalhasConcluidas ?? 0) + 1;
      return;
    }
    // a resposta mais velha que chega depois da mais nova ser pedida (o trabalhador de edição é
    // rápido e passa o do carregamento) não entra: a mais nova está a caminho (sem isto, a velha
    // tirava a nova da fila e era jogada fora, e o pedaço ficava pedido para sempre)
    if (r.versao < (versoesPedidas.get(k) ?? 0)) return;
    fila.adicionar({
      cx: r.cx,
      cz: r.cz,
      editado: prioritarios.has(k),
      dados: r,
      versao: r.versao,
    });
  };
  worker.onmessage = receber;
  workerEdicao.onmessage = receber;

  /** Blocos quebrados que somem já no desenho até a malha nova do chunk chegar (D1). */
  const ocultos: { x: number; y: number; z: number; k: string; t: number }[] = [];
  function gravarOcultos(): void {
    for (const p of [mundoSolido, mundoPlanta]) {
      p.ocultos.fill(0);
      ocultos.slice(-8).forEach((o, i) => p.ocultos.set([o.x, o.y, o.z, 1], i * 4));
    }
  }
  function ocultarAteRemalhar(x: number, y: number, z: number, k: string): void {
    ocultos.push({ x, y, z, k, t: performance.now() });
    while (ocultos.length > 8) ocultos.shift();
    gravarOcultos();
  }
  estado.blocosOcultos = () => ocultos.map((o) => [o.x, o.y, o.z]);
  function liberarOcultos(k: string): void {
    const antes = ocultos.length;
    const agora = performance.now();
    for (let i = ocultos.length - 1; i >= 0; i--)
      if (ocultos[i].k === k || agora - ocultos[i].t > 4000) ocultos.splice(i, 1);
    if (ocultos.length !== antes) gravarOcultos();
  }

  function criarMalha(nome: string, b: Buffers, mat: StandardMaterial, cx: number, cz: number) {
    if (b.indices.length === 0) return null;
    const m = new Mesh(nome, scene);
    const dados = new VertexData();
    dados.positions = b.posicoes;
    dados.normals = b.normais;
    dados.uvs = b.uvs;
    dados.colors = b.cores;
    dados.indices = b.indices;
    dados.applyToMesh(m);
    if (b.luz.length > 0) m.setVerticesData('luz', b.luz, false, 2);
    // no sólido o alfa do vértice marca folhas (vento), não transparência
    if (mat === matSolido) m.hasVertexAlpha = false;
    m.material = mat;
    m.position.set(cx * TAM_X, 0, cz * TAM_Z);
    m.freezeWorldMatrix();
    // o alvo usa DDA própria: o picking do Babylon nunca precisa olhar os chunks
    m.isPickable = false;
    m.doNotSyncBoundingInfo = true;
    return m;
  }

  const comSombra = new Set<Mesh>();
  /**
   * Spec 014 (T11, desempenho da cidade): só os chunks projetam sombra, e eles ficam parados.
   * O mapa de sombras é refeito só quando algo nele muda: a vista da câmera (as cascatas
   * acompanham), a direção do sol, a lista de quem projeta (chunk novo, refeito ou que saiu) ou
   * o próprio mapa (tamanho, sombra religada). Com tudo parado, o mapa de antes é o mesmo que
   * sairia de novo; andando ou girando, é refeito um quadro sim, um não.
   */
  let sombraMudou = true;
  const vistaDaSombra = new Float32Array(16);
  const solDaSombra = new Vector3(Number.NaN, 0, 0);
  let naCameraPrincipal = false;
  let pulouSombra = false;
  scene.onBeforeCameraRenderObservable.add(() => {
    naCameraPrincipal = true;
  });
  scene.onBeforeRenderTargetsRenderObservable.add(() => {
    // só a chamada de dentro do desenho da câmera (a vista dela já está na cena)
    if (!naCameraPrincipal) return;
    naCameraPrincipal = false;
    const mapa = sombras.getShadowMap();
    if (!mapa) return;
    if (mapa.refreshRate !== RenderTargetTexture.REFRESHRATE_RENDER_ONCE) {
      mapa.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
      sombraMudou = true;
    }
    const m = scene.getTransformMatrix().m;
    let refazer = sombraMudou || !sol.direction.equals(solDaSombra);
    for (let i = 0; i < 16 && !refazer; i++) if (m[i] !== vistaDaSombra[i]) refazer = true;
    if (!refazer) {
      pulouSombra = false;
      return;
    }
    // só a vista andou (girando ou andando): refaz um quadro sim, um não. As cascatas são
    // esferas em volta da vista (estáveis ao girar) e o mapa de um quadro atrás cobre a mesma
    // cena; quem projeta e o sol mudando refazem na hora.
    if (!sombraMudou && sol.direction.equals(solDaSombra) && !pulouSombra) {
      pulouSombra = true;
      return;
    }
    pulouSombra = false;
    if (sombraMudou) {
      // a caixa de quem projeta só muda com a lista (congelada no resto do tempo)
      sombras.freezeShadowCastersBoundingInfo = true;
    }
    sombraMudou = false;
    vistaDaSombra.set(m);
    solDaSombra.copyFrom(sol.direction);
    mapa.resetRefreshCounter();
  });
  let sombraChunk = '';
  let sombrasSujas = true;
  function atualizarSombras(): void {
    const ccx = Math.floor(camera.position.x / TAM_X);
    const ccz = Math.floor(camera.position.z / TAM_Z);
    // só refaz a lista quando a câmera troca de chunk ou chega malha nova
    const kc = chave(ccx, ccz);
    if (kc === sombraChunk && !sombrasSujas) return;
    sombraChunk = kc;
    sombrasSujas = false;
    for (const [k, lista] of malhas) {
      const [cx, cz] = k.split(',').map(Number);
      const perto = Math.abs(cx - ccx) <= raioSombra && Math.abs(cz - ccz) <= raioSombra;
      for (const m of lista) {
        // água transparente não projeta sombra (economiza a passada de sombra)
        if (m.name.startsWith('agua')) continue;
        // todos recebem; só os próximos projetam
        m.receiveShadows = true;
        if (perto && !comSombra.has(m)) {
          sombras.addShadowCaster(m);
          comSombra.add(m);
          sombraMudou = true;
        } else if (!perto && comSombra.has(m)) {
          sombras.removeShadowCaster(m);
          comSombra.delete(m);
          sombraMudou = true;
        }
      }
    }
  }

  function aplicar(r: RespostaChunk): void {
    const k = chave(r.cx, r.cz);
    for (const p of provisorios) if (p.k === k) p.pronto = true;
    sombrasSujas = true;
    sombraMudou = true;
    pedidos.delete(k);
    malhas.get(k)?.forEach((m) => {
      if (comSombra.has(m)) sombras.removeShadowCaster(m);
      comSombra.delete(m);
      m.dispose();
    });
    const lista: Mesh[] = [];
    const s = criarMalha(`chunk-${k}`, r.solido, matSolido, r.cx, r.cz);
    if (s) lista.push(s);
    const p = criarMalha(`plantas-${k}`, r.plantas, matPlanta, r.cx, r.cz);
    if (p) lista.push(p);
    const w = criarMalha(
      `agua-${k}`,
      r.agua,
      agua.material as unknown as StandardMaterial,
      r.cx,
      r.cz,
    );
    if (w) {
      w.isPickable = false;
      glow.addExcludedMesh(w);
      lista.push(w);
    }
    malhas.set(k, lista);
    // spec 027 (T06): os lampiões e os caldeirões postos do chunk (o gerado e o editado)
    lampioes.chunk(r.cx, r.cz, r.base, edicoes.doChunk(r.cx, r.cz));
    // spec 039 (T05): os móveis e os tapetes do chunk, junto com a malha dele
    moveis.chunk(r.cx, r.cz, r.base, edicoes.doChunk(r.cx, r.cz));
  }

  function solicitar(cx: number, cz: number, urgente = false): void {
    const k = chave(cx, cz);
    const versao = (versoesPedidas.get(k) ?? 0) + 1;
    versoesPedidas.set(k, versao);
    const edicoesPedido: EdicoesExportadas = {};
    for (const [dx, dz] of VIZINHANCA) {
      const lista = edicoes.doChunk(cx + dx, cz + dz);
      if (lista.length > 0) edicoesPedido[chave(cx + dx, cz + dz)] = lista;
    }
    const pedido: PedidoChunk = { cx, cz, semente, versao, edicoes: edicoesPedido };
    if (urgente) {
      // leva o terreno que a thread principal já tem (o worker de edição não regera nada)
      const bases: Record<string, Uint8Array> = {};
      for (const [dx, dz] of VIZINHANCA) {
        if (provedor.tem(cx + dx, cz + dz))
          bases[chave(cx + dx, cz + dz)] = provedor.obter(cx + dx, cz + dz);
      }
      pedido.bases = bases;
    }
    (urgente ? workerEdicao : worker).postMessage(pedido);
  }

  function legenda(texto: string): void {
    window.dispatchEvent(new CustomEvent('brumaluz:legenda', { detail: texto }));
  }

  /** Remalhas agrupadas: várias edições no mesmo quadro viram um pedido por chunk. */
  const remalhaPendente = new Map<string, { cx: number; cz: number }>();
  let envioAgendado = false;
  function enviarRemalhas(): void {
    envioAgendado = false;
    if (remalhaPendente.size === 0) return;
    // ordem de inserção: o chunk editado primeiro, os vizinhos (só luz) depois
    for (const c of remalhaPendente.values()) solicitar(c.cx, c.cz, true);
    remalhaPendente.clear();
  }

  /** Construção assistida: histórico, espelho e lotes. */
  const historico = criarHistorico();
  let espelho: number | null = null;
  function valorEm(x: number, y: number, z: number): number {
    return empacotar(blocoEm(x, y, z), edicoes.obterMeta(x, y, z));
  }
  /** Spec 039: o que a regra dos móveis lê (a mesma leitura do núcleo: o dono pelo índice). */
  const leitorMoveis: LeitorMoveis = {
    bloco: (x, y, z) => blocoEm(x, y, z),
    meta: (x, y, z) => edicoes.obterMeta(x, y, z),
    dono: (x, y, z) => edicoes.indiceDono(x, y, z),
  };
  /** Prevê na hora um bloco que o núcleo ainda vai confirmar. */
  const prever = (id: number, x: number, y: number, z: number, b: number, meta = 0) => {
    const dono = b === Bloco.AR ? undefined : meuIndiceDono();
    if (b !== Bloco.AR && dono === undefined && meusSemTabela.size < 4096)
      meusSemTabela.add(`${x},${y},${z}`);
    return cliente.prever(id, x, y, z, b, meta, dono);
  };
  /**
   * Spec 016: índice do dono que este jogador recebe ao colocar (o dono do mundo é o 0; quem
   * ainda não está na tabela fica sem previsão de dono até o núcleo mandar).
   */
  function meuIndiceDono(): number | undefined {
    if (voce === donoDoMundo) return 0;
    return edicoes.donos.procurar(voce) || undefined;
  }
  /** Vários blocos de uma vez (construção, desfazer, espelho, testes): só no criativo. */
  function editarLote(lote: { x: number; y: number; z: number; v: number }[]): void {
    // spec 016: cada célula segue a regra do núcleo (o que sai e o que entra); a recusada
    // nem vai (o núcleo recusaria e ela piscaria). Spec 039: a mesma conta dos móveis (só a
    // âncora vale e vira o móvel inteiro, se couber; cada móvel entra inteiro ou fica de fora)
    // spec 037: o lote não prende amigo nem bicho (o núcleo pula a célula; o corpo de quem
    // manda o lote, não)
    let corpos: ReturnType<typeof corposAgora> | null = null;
    const { vai, primeira, prendia, naoCabia } = decidirLote(
      gruposDoLote(lote, leitorMoveis),
      regra,
      voce,
      valorEm,
      () => (corpos ??= corposAgora(true)),
    );
    if (primeira) avisarProtecao(primeira);
    else if (prendia || naoCabia) barramento.emitir('recusa', { motivo: 'colocar' });
    if (!vai.length) return;
    lote = vai.map(({ x, y, z, v }) => ({ x, y, z, v }));
    const id = proximoId();
    // a colheita e o giro ficam com o dono que tinham (o núcleo faz igual)
    for (const e of vai)
      (e.manterDono ? cliente.prever : prever)(id, e.x, e.y, e.z, e.v & 255, (e.v >> 8) & 255);
    enviarTelemetria(true);
    enviar({ t: 'editar', id, lote });
  }
  /**
   * Spec 039: pôr o tapete na camada rente ao chão: a mesma regra do núcleo antes de prever (as
   * seis células livres, com chão e a proteção), e o tapete aparece na hora.
   */
  function porTapete(
    x: number,
    y: number,
    z: number,
    meta: number,
    /** O colar e o espelho do criativo: o que não cabe fica de fora, calado. */
    doLote = false,
  ): boolean {
    const d = meta & 3;
    const r = recusaPorTapete(regra, cliente.tapetes, voce, x, y, z, d, Bloco.TAPETE, ALTURA);
    if (r) {
      if (doLote) return false;
      if ('protecao' in r) return recusarProtegido(r.protecao);
      barramento.emitir('recusa', { motivo: 'colocar' });
      return false;
    }
    // spec 039 (T06): o espelho do criativo repete o tapete do outro lado, virado
    if (!doLote && espelho !== null && modo === 'criativo') {
      const m = espelharMovel(Bloco.TAPETE, x, y, z, d, espelho);
      if (m && (m.x !== x || m.d !== d)) window.setTimeout(() => porTapete(m.x, m.y, m.z, m.d, true), 0);
    }
    const id = proximoId();
    cliente.preverTapete(id, { x, y, z, d, dono: meuIndiceDono() ?? 0 });
    enviarTelemetria(true);
    const extras = celulasDoTapete(x, y, z, d)
      .slice(1)
      .map((c) => ({ x: c.x, y: c.y, z: c.z }));
    enviar({ t: 'colocar', id, x, y, z, bloco: Bloco.TAPETE, meta: d, slot: hotbar.ativo, extras });
    return true;
  }

  function editarRegistrando(
    x: number,
    y: number,
    z: number,
    b: number,
    meta = 0,
    /** As outras células (a metade de cima da porta; spec 039, as partes do móvel, com o meta). */
    extras: { x: number; y: number; z: number; meta?: number }[] = [],
  ): boolean {
    const lote: Edicao[] = [];
    const antes = valorEm(x, y, z);
    const quebra = b === Bloco.AR;
    // spec 039: o móvel vai inteiro para o núcleo (todas as outras células, sempre)
    const movelPosto = !quebra && ehMovel(b);
    // spec 016: a mesma regra do núcleo (o que o mundo fez, o que é do amigo, a passagem)
    const protegido = quebra
      ? (recusaQuebrar(regra, voce, x, y, z) ??
        // spec 039: o chão embaixo do tapete de outra criança (o núcleo recusa igual)
        recusaChaoDoTapete(regra, cliente.tapetes, voce, x, y, z, donoDoTapete))
      : (recusaColocar(regra, voce, x, y, z, b) ??
        extras.reduce<RecusaProtecao | null>(
          (r, e) => r ?? recusaColocar(regra, voce, e.x, e.y, e.z, b),
          null,
        ));
    if (protegido) return recusarProtegido(protegido);
    // spec 037: depois da proteção (o cadeado e o motivo vêm antes, como no núcleo), nunca em
    // cima de um corpo e só encostado num bloco
    if (!quebra && naoEntraAqui(b, [{ x, y, z }, ...extras])) return false;
    // o dono do mundo desfaz a construção de um amigo: um aviso discreto
    const doAmigo = quebra ? regra.dono(x, y, z) : null;
    // a lavoura do mundo se replanta na hora (o estágio 0 da mesma planta, como o núcleo)
    if (quebra && ehLavoura(antes & 255) && protecaoMundo.em(x, y, z) === Protecao.LAVOURA)
      b = replantioDaLavoura(antes & 255) ?? Bloco.AR;
    // nada muda: nada a prever nem a pedir
    if (antes === empacotar(b, meta)) return false;
    if (doAmigo && doAmigo !== voce) {
      const apelido = regra.apelido(doAmigo);
      if (apelido) avisosProtecao.tirouDoAmigo(apelido);
    }
    // a outra metade da porta, conferida antes de a primeira sumir da previsão
    const outraMetade = quebra ? outraMetadeDaPorta(regra, voce, x, y, z) : null;
    // spec 039: quebrar qualquer parte do móvel leva o móvel inteiro (o núcleo faz o mesmo)
    const movelQuebrado = quebra ? movelEm(leitorMoveis, x, y, z) : null;
    const id = proximoId();
    // spec 039 (T06): o móvel previsto tem o mesmo dono em todas as células (quem ainda não está
    // na tabela fica com o do mundo até o núcleo mandar): senão, cada célula ficava com o dono que
    // já tinha (a peça solta de um amigo, o ar) e a cópia da tela tinha só peças soltas, que um
    // salvamento antes da correção gravaria (e que somem ao abrir)
    const donoDoMovel = movelPosto ? (meuIndiceDono() ?? 0) : undefined;
    if (movelPosto && meuIndiceDono() === undefined && meusSemTabela.size < 4096)
      for (const c of [{ x, y, z }, ...extras]) meusSemTabela.add(`${c.x},${c.y},${c.z}`);
    // o replantio fica com o dono que a lavoura já tinha (o núcleo faz igual)
    if (quebra && b !== Bloco.AR) cliente.prever(id, x, y, z, b, meta);
    else if (movelPosto) cliente.prever(id, x, y, z, b, meta, donoDoMovel);
    else prever(id, x, y, z, b, meta);
    lote.push({ x, y, z, antes, depois: empacotar(b, meta) });
    // a lavoura não flutua: quebrar a terra arada leva a planta de cima (o núcleo faz o mesmo)
    if ((antes & 255) === Bloco.TERRA_ARADA && b !== Bloco.TERRA_ARADA) {
      const cima = valorEm(x, y + 1, z);
      if (ehLavoura(cima & 255)) {
        prever(id, x, y + 1, z, Bloco.AR);
        lote.push({ x, y: y + 1, z, antes: cima, depois: Bloco.AR });
      }
    }
    // quebrar meia porta leva a outra metade do mesmo par, se puder (o núcleo faz o mesmo)
    if (outraMetade !== null) {
      const a = valorEm(x, outraMetade, z);
      prever(id, x, outraMetade, z, Bloco.AR);
      lote.push({ x, y: outraMetade, z, antes: a, depois: Bloco.AR });
    }
    for (const q of movelQuebrado?.celulas ?? []) {
      if (q.x === x && q.y === y && q.z === z) continue;
      const a = valorEm(q.x, q.y, q.z);
      prever(id, q.x, q.y, q.z, Bloco.AR);
      lote.push({ x: q.x, y: q.y, z: q.z, antes: a, depois: Bloco.AR });
    }
    const extrasFeitos: { x: number; y: number; z: number }[] = [];
    for (const e of extras) {
      const a = valorEm(e.x, e.y, e.z);
      const me = e.meta ?? meta;
      const previu = movelPosto
        ? cliente.prever(id, e.x, e.y, e.z, b, me, donoDoMovel)
        : prever(id, e.x, e.y, e.z, b, me);
      if (previu || movelPosto) {
        lote.push({ x: e.x, y: e.y, z: e.z, antes: a, depois: empacotar(b, me) });
        extrasFeitos.push({ x: e.x, y: e.y, z: e.z });
      }
    }
    enviarTelemetria(true);
    const slot = hotbar.ativo;
    if (quebra) enviar({ t: 'quebrar', id, x, y, z, slot });
    // a outra parte só vai quando existe (a metade de cima da porta)
    else
      enviar({
        t: 'colocar',
        id,
        x,
        y,
        z,
        bloco: b,
        meta,
        slot,
        ...(extrasFeitos.length ? { extras: extrasFeitos } : {}),
      });
    // spec 039 (T06): o móvel espelhado cresce para o outro lado (a âncora e a direção viram)
    const movelEspelhado =
      movelPosto && espelho !== null && modo === 'criativo'
        ? espelharMovel(b, x, y, z, meta & 3, espelho)
        : null;
    if (movelEspelhado) {
      const { x: mx, y: my, z: mz, d: md } = movelEspelhado;
      if (mx !== x || md !== (meta & 3)) {
        const v = empacotar(b, metaDoMovel(md, 0));
        lote.push({ x: mx, y: my, z: mz, antes: valorEm(mx, my, mz), depois: v });
        editarLote([{ x: mx, y: my, z: mz, v }]);
      }
    } else if (espelho !== null && modo === 'criativo' && !(quebra && b !== Bloco.AR)) {
      const m = espelharX({ x, y, z }, espelho);
      if (m.x !== x) {
        const a = valorEm(m.x, m.y, m.z);
        lote.push({ ...m, antes: a, depois: empacotar(b, meta) });
        editarLote([{ ...m, v: empacotar(b, meta) }]);
      }
    }
    historico.registrar(lote);
    return true;
  }
  function aplicarLote(lote: Edicao[], usar: 'antes' | 'depois'): void {
    editarLote(lote.map((e) => ({ x: e.x, y: e.y, z: e.z, v: e[usar] })));
  }

  function editarBloco(
    x: number,
    y: number,
    z: number,
    bloco: number,
    meta = 0,
    dono?: number,
  ): boolean {
    if (!edicoes.definir(x, y, z, bloco, meta, dono)) return false;
    remalharCelula(x, y, z, bloco);
    return true;
  }

  /** Remalha o chunk da célula que mudou e os vizinhos que a luz alcança. */
  function remalharCelula(x: number, y: number, z: number, bloco: number): void {
    const cxE = Math.floor(x / TAM_X);
    const czE = Math.floor(z / TAM_Z);
    if (bloco === Bloco.AR) ocultarAteRemalhar(x, y, z, chave(cxE, czE));
    // a luz muda até 15 blocos em volta: remalha o chunk e os 4 vizinhos
    const afetados = [
      { cx: cxE, cz: czE },
      ...chunksAfetados(x, z).filter((c) => c.cx !== cxE || c.cz !== czE),
      ...[
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].map(([dx, dz]) => ({ cx: cxE + dx, cz: czE + dz })),
      // diagonais: só se a luz (até 15 blocos, em distância de Manhattan) alcança o canto
      ...diagonaisAlcancadas(x - cxE * TAM_X, z - czE * TAM_Z).map(([dx, dz]) => ({
        cx: cxE + dx,
        cz: czE + dz,
      })),
    ].filter((c, i, arr) => arr.findIndex((o) => o.cx === c.cx && o.cz === c.cz) === i);
    for (const c of afetados) {
      const k = chave(c.cx, c.cz);
      if (!malhas.has(k) && !pedidos.has(k)) continue;
      prioritarios.add(k);
      pedidos.add(k);
      remalhaPendente.set(k, c);
    }
    if (!inicioEdicao.has(chave(cxE, czE))) inicioEdicao.set(chave(cxE, czE), performance.now());
    // envia ao fim desta tarefa (junta as edições do mesmo clique) sem esperar o próximo quadro
    if (!envioAgendado) {
      envioAgendado = true;
      queueMicrotask(enviarRemalhas);
    }
  }

  /**
   * Spec 035, seção 3: a volta (queda ou ressincronização) traz o mundo como está. Os donos
   * primeiro (os blocos apontam para a tabela); depois só as células que mudaram, e a edição
   * que saiu volta ao terreno gerado. As previsões ainda não confirmadas ficam.
   *
   * Antes da diferença, as obras do canteiro que ficaram prontas com a criança fora (o evento
   * delas foi num quadro que ela não recebeu): viram parte da cidade, sem festa nem som. Senão,
   * as células da obra feita, que o servidor já tirou das edições, voltariam ao terreno gerado
   * sem a obra, e o prédio pronto viraria canteiro vazio.
   */
  function aplicarVolta(bv: {
    edicoes: EdicoesExportadas;
    donos: DonosExportados;
    obras?: unknown;
  }): number {
    if (cidadeObra)
      for (const o of obrasQueFicaramProntas(obrasDoMundo, bv.obras))
        obraFicouPronta(o.canteiro, o.nomes);
    edicoes.donos.importar(sanearDonos(bv.donos));
    const mudancas = diferencaDasEdicoes(edicoes.exportar(), bv.edicoes ?? {}, (x, y, z) =>
      cliente.pendente(x, y, z),
    );
    for (const m of mudancas) {
      if (m.valor === undefined) {
        if (!edicoes.remover?.(m.x, m.y, m.z)) continue;
        remalharCelula(m.x, m.y, m.z, blocoEm(m.x, m.y, m.z));
      } else
        editarBloco(m.x, m.y, m.z, blocoDe(m.valor), metaDe(m.valor), indiceDonoDe(m.valor));
    }
    return mudancas.length;
  }

  function blocoEm(x: number, y: number, z: number): number {
    if (y < 0 || y >= ALTURA) return Bloco.AR;
    const editado = edicoes.obter(x, y, z);
    if (editado !== undefined) return editado;
    const cx = Math.floor(x / TAM_X);
    const cz = Math.floor(z / TAM_Z);
    return provedor.obter(cx, cz)[indice(x - cx * TAM_X, y, z - cz * TAM_Z)];
  }

  /** Célula que a câmera não atravessa: todo bloco, menos água, plantas e tochas. */
  const cacheBloqueia: (boolean | undefined)[] = [];
  // a marcha da câmera e o pivô leem as mesmas células várias vezes por quadro: guarda o
  // resultado até o quadro (ou o mundo) mudar
  const celulasCamera = new Map<number, boolean>();
  let celulasQuadro = -1;
  let celulasEdicoes = -1;
  let caixasCamera: [number, number, number, number, number, number][] = [];
  let caixasCameraQuadro = -1;
  /**
   * Portão visual da parte 3: a órbita e a mira contam o túnel do trem pelo ponto
   * (`bloqueiaPontoCamera`), e não pela célula inteira (o vão redondo ficava estreito e baixo).
   */
  const bloqueiaCameraOrbita: BloqueiaCamera = (x, y, z) => celulaDaCamera(x, y, z, false);
  const bloqueiaCamera: BloqueiaCamera = (x, y, z) => celulaDaCamera(x, y, z, true);
  const bloqueiaPontoCamera: BloqueiaPonto | undefined = planoBaile
    ? (x, y, z) => cascaDoTunelNoPonto(planoBaile.passeios.trem, x, y, z)
    : undefined;
  function celulaDaCamera(x: number, y: number, z: number, comTunel: boolean): boolean {
    if (celulasQuadro !== quadroAtual || celulasEdicoes !== edicoes.versaoGeral) {
      celulasCamera.clear();
      celulasQuadro = quadroAtual;
      celulasEdicoes = edicoes.versaoGeral;
    }
    // parte 3: com a criança dentro da Casa anos 80, a câmera fica dentro dela (por cima, sem
    // telhado): o telhado e as paredes que sumiram não seguram, e o lado de fora segura
    // (spec 027, parte 2: e nos três lugares da Noite das Fantasias)
    const naCasa = casaCena?.seguraCamera(x, y, z) ?? salaBaile?.seguraCamera(x, y, z);
    if (naCasa !== undefined) return naCasa;
    // spec 027 (parte 3, T34): a casca do túnel do trem segura a câmera; o vão de dentro não (a
    // câmera a bordo chega perto da criança e nunca atravessa a parede de tábuas). A órbita
    // confere o túnel pelo ponto
    if (comTunel && planoBaile && seguraCameraNoTunel(planoBaile.passeios.trem, x, y, z)) return true;
    // T37: a bordo do trem, a cerquinha do laço também segura (ela não passa na frente da cabeça)
    if (planoBaile && passeiosBaile?.sentado()?.b === 'trem' && seguraCameraNaCerca(planoBaile.passeios.trem, x, y, z))
      return true;
    const k = ((x + 131072) * 1024 + (y + 512)) * 262144 + (z + 131072);
    const ja = celulasCamera.get(k);
    if (ja !== undefined) return ja;
    const b = blocoEm(x, y, z);
    let v = false;
    if (b !== Bloco.AR) {
      const c = cacheBloqueia[b];
      if (c === undefined) {
        const d = obterBlocoDef(b);
        v = !!d && !d.liquido && !d.planta && d.forma !== 'tocha';
        cacheBloqueia[b] = v;
      } else v = c;
    }
    // spec 014 (T14): o ônibus e os carrinhos também seguram a câmera
    if (!v && renderVeiculos) {
      if (caixasCameraQuadro !== quadroAtual) {
        caixasCameraQuadro = quadroAtual;
        caixasCamera = renderVeiculos.caixasPerto(camera.position.x, camera.position.z, 12);
      }
      const cx = x + 0.5;
      const cy = y + 0.5;
      const cz = z + 0.5;
      for (const q of caixasCamera)
        if (cx > q[0] && cx < q[3] && cy > q[1] && cy < q[4] && cz > q[2] && cz < q[5]) {
          v = true;
          break;
        }
    }
    celulasCamera.set(k, v);
    return v;
  }

  /**
   * Mira em terceira pessoa (spec 015): o raio do centro da tela passa pelo pivô da câmera
   * (acima e ao lado da cabeça) na direção do olhar e começa ali, depois do boneco; o
   * alcance é medido dos olhos do boneco, como o núcleo confere. O pivô sai do ponto que a
   * câmera segue e do olhar de agora: apontar e mirar valem já, sem esperar o quadro.
   */
  function pivoMira(): Vec3 {
    const s = orbita.seguido() ?? {
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
    };
    return pivoCamera(
      s,
      camera.rotation.y,
      camera.rotation.x,
      bloqueiaCameraOrbita,
      LADO_OMBRO,
      orbita.alturaPivo(),
      bloqueiaPontoCamera,
    );
  }

  /**
   * Mira pelo toque: no celular o jogador aponta com o dedo (toque coloca, segurar
   * quebra) em vez da mira do centro. Raio saindo da câmera de visão pelo ponto tocado:
   * o primeiro bloco que ele encontra é o que a criança vê (a câmera nunca está dentro
   * de um bloco).
   */
  let raioToque: { origem: Vec3; direcao: Vec3 } | null = null;
  /** Ponto tocado (o raio é refeito a cada quadro: o jogador pode andar segurando). */
  let pontoToque: { x: number; y: number } | null = null;
  function raioNaTela(xCss: number, yCss: number): { origem: Vec3; direcao: Vec3 } {
    const r = scene.createPickingRay(xCss, yCss, Matrix.Identity(), cameraVisao);
    return {
      origem: { x: r.origin.x, y: r.origin.y, z: r.origin.z },
      direcao: { x: r.direction.x, y: r.direction.y, z: r.direction.z },
    };
  }
  function mirarToque(xCss: number, yCss: number): void {
    raioToque = raioNaTela(xCss, yCss);
    alvoMemoQuadro = -1;
  }
  /**
   * O último bloco em que o dedo agiu e até quando o corpo vira para ele (a animação do
   * golpe ou da colocação dura um pouco mais que o toque, que já soltou a mira).
   */
  let alvoDoToque: {
    x: number;
    y: number;
    z: number;
    normal: Vec3;
    ate: number;
    /** Até quando a dica da mira fala deste bloco (sem dedo na tela). */
    ateDica: number;
  } | null = null;

  /**
   * O raio da mira do centro passa pelo pivô (o caminho da câmera até ele é livre: a câmera
   * desvia dos blocos marchando dali para trás), então sair do pivô é o mesmo que sair da
   * câmera, e vale já no quadro em que o olhar muda.
   */
  function raioMira(): { origem: Vec3; direcao: Vec3 } {
    if (raioToque) return raioToque;
    // spec 037: de dentro (o computador, o controle), a mira do meio sai dos olhos, da câmera que
    // desenha a tela (o pontinho do meio)
    const v = cameraVisao.position;
    return {
      origem: mirandoDeDentro() ? { x: v.x, y: v.y, z: v.z } : pivoMira(),
      direcao: direcaoDoOlhar(camera.rotation.y, camera.rotation.x),
    };
  }

  /**
   * O primeiro bloco no raio, no alcance da mira: o do centro (mouse) ou o do dedo, mais
   * generoso, que também passa pela conta do núcleo (o cliente só prevê o que ele aceita).
   */
  function alvoNoRaio(r: { origem: Vec3; direcao: Vec3 }, toque: boolean) {
    const olhos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    const a = mirarDaCamera(
      r.origem,
      r.direcao,
      olhos,
      toque ? ALCANCE_TOQUE : ALCANCE_MIRA,
      // (o telhado cortado da Casa anos 80 não é alvo: o dedo passa por ele)
      (x, y, z) => !casaCena?.cortado(x, y, z) && !salaBaile?.cortado(x, y, z) && ehAlvo(blocoEm(x, y, z)),
    );
    if (a && toque && !clienteAlcanca(olhos, a.x, a.y, a.z)) return null;
    return a;
  }
  function alvoComDistancia() {
    return alvoNoRaio(raioMira(), raioToque !== null);
  }
  /** Fora do alcance, o raio do dedo bate num bloco que a criança vê? */
  function blocoLongeNoRaio(r: { origem: Vec3; direcao: Vec3 }): boolean {
    const olhos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    return !!mirarDaCamera(
      r.origem,
      r.direcao,
      olhos,
      ALCANCE_VER_LONGE,
      (x, y, z) => !casaCena?.cortado(x, y, z) && !salaBaile?.cortado(x, y, z) && ehAlvo(blocoEm(x, y, z)),
    );
  }

  function calcularAlvo() {
    const a = alvoComDistancia();
    return a ? { x: a.x, y: a.y, z: a.z, normal: a.normal } : null;
  }

  /**
   * Alvo da mira calculado uma vez por quadro para quem só lê (destaque, mineração,
   * prévia de construção). Ações (quebrar, colocar) usam calcularAlvo() direto.
   */
  let quadroAtual = 0;
  let alvoMemoQuadro = -1;
  let alvoMemo: ReturnType<typeof calcularAlvo> = null;
  let alvoMemoEdicoes = -1;
  function alvoDoQuadro(): ReturnType<typeof calcularAlvo> {
    // recalcula num quadro novo ou se o mundo mudou (bloco colocado/quebrado no meio do quadro)
    if (alvoMemoQuadro !== quadroAtual || alvoMemoEdicoes !== edicoes.versaoGeral) {
      alvoMemo = calcularAlvo();
      alvoMemoQuadro = quadroAtual;
      alvoMemoEdicoes = edicoes.versaoGeral;
    }
    return alvoMemo;
  }

  /** Metadado ao colocar: a frente olha para o jogador; escadas e portas seguem o olhar. */
  function metaColocacao(bloco: number): number {
    const d = direcaoDoYaw(camera.rotation.y);
    const forma = obterBlocoDef(bloco)?.forma;
    // spec 039: o móvel também segue o olhar (a frente olha para a criança; o pé da cama vai
    // para a frente dela)
    if (
      forma === 'escada' ||
      forma === 'porta' ||
      forma === 'cama' ||
      forma === 'porteira' ||
      forma === 'movel'
    )
      return d;
    return obterBlocoDef(bloco)?.tiles.frente ? (d + 2) & 3 : 0;
  }

  /**
   * Spec 037: os corpos que um bloco não pode prender, onde o último retrato do núcleo os
   * mostra (a criança, onde ela está agora; os amigos com a folga; os bichos, moradores e
   * peixes). Os bichos que seguem a criança (premium) e os da festa ficam de fora, como no
   * núcleo.
   */
  function corposAgora(semMim = false) {
    const amigos = amigosDoRetrato.filter((o) => o.id !== voce);
    return corposDoRetrato(semMim ? null : controle.jogador, amigos, cliente.criaturas.vistas);
  }
  /** Spec 037: o bloco não entra (a mesma conta do núcleo, antes de prever: nada pisca). */
  function naoEntraAqui(
    b: number,
    celulas: { x: number; y: number; z: number }[],
    /** O fantasma da obra ou do bolo (a planta segue a planta). */
    daPlanta = false,
  ): boolean {
    const [c] = celulas;
    return !!recusaConstruir({
      bloco: b,
      celulas,
      planejada: daPlanta || protecaoMundo.planejado(c.x, c.y, c.z)?.bloco === b,
      ler: blocoEm,
      corpos: corposAgora(),
    });
  }
  /**
   * Spec 039 (T06): as células do móvel `b` com a âncora em (x, y, z), olhando para `d`, e se
   * todas estão livres (o ar, a planta baixa ou a peça solta, dentro da altura do mundo).
   */
  function celulasLivresDoMovel(b: number, x: number, y: number, z: number, d: number) {
    const celulas = celulasDoMovel(b, x, y, z, d);
    const livres = celulas.every(
      (c) =>
        c.y >= 0 &&
        c.y < ALTURA &&
        (substituivel(blocoEm(c.x, c.y, c.z)) || pecaSolta(leitorMoveis, c.x, c.y, c.z)),
    );
    return { celulas, livres };
  }
  /**
   * Spec 039 (T06): o móvel (ou o tapete) cabe ali, pela mesma conta do núcleo: as células
   * livres, a proteção e a regra da 037 (nunca em cima de um corpo, e de pé no chão). É o que
   * pinta o fantasma de vermelho.
   */
  function movelCabe(b: number, x: number, y: number, z: number, d: number): boolean {
    if (b === Bloco.TAPETE)
      return !recusaPorTapete(regra, cliente.tapetes, voce, x, y, z, d, Bloco.TAPETE, ALTURA);
    const { celulas, livres } = celulasLivresDoMovel(b, x, y, z, d);
    if (!livres) return false;
    if (celulas.some((c) => recusaColocar(regra, voce, c.x, c.y, c.z, b))) return false;
    return !naoEntraAqui(b, celulas);
  }

  function interagir(acao: AcaoInteracao): boolean {
    return executarInteracao(acao, {
      alvo: calcularAlvo(),
      edicoes,
      blocoAtivo: hotbar.blocoAtivo(),
      jogador: controle.jogador,
      editar: (x, y, z, b) => {
        const meta = metaColocacao(b);
        // porta ocupa dois blocos: as duas metades entram no mesmo passo do desfazer;
        // planta, neve ou água em cima dão lugar; bloco firme em cima: não cabe (nada de
        // meia porta)
        // semente: só na terra arada (a mesma regra do núcleo; nada é previsto à toa)
        if (lavouraDoBloco(b) && !podePlantar(blocoEm(x, y - 1, z), blocoEm(x, y, z))) {
          toast(AVISO_SEMENTE);
          return false;
        }
        if (b === Bloco.PORTA) {
          const cabe = substituivel(blocoEm(x, y + 1, z));
          if (!cabe || y + 1 >= ALTURA) {
            toast('A porta precisa de 2 blocos de altura');
            return false;
          }
          return editarRegistrando(x, y, z, b, meta, [{ x, y: y + 1, z }]);
        }
        // spec 039: o tapete vai para a camada rente ao chão (a mesma regra do núcleo)
        if (b === Bloco.TAPETE) return porTapete(x, y, z, meta);
        // spec 039: o móvel ocupa as células da tabela; se alguma não estiver livre, o "não"
        // curtinho da 037 (o núcleo confere as mesmas)
        if (ehMovel(b)) {
          // spec 039b: a cadeira posta colada à mesa vira de frente para ela (a mesma conta do
          // núcleo, para nada virar depois)
          const paraAMesa = b === Bloco.CADEIRA ? direcaoParaAMesa(leitorMoveis, x, y, z) : null;
          const dm = paraAMesa ?? meta & 3;
          const { celulas, livres } = celulasLivresDoMovel(b, x, y, z, dm);
          if (!livres) {
            barramento.emitir('recusa', { motivo: 'colocar' });
            return false;
          }
          const partes = celulas
            .slice(1)
            .map((c) => ({ x: c.x, y: c.y, z: c.z, meta: metaDoMovel(dm, c.parte) }));
          return editarRegistrando(x, y, z, b, dm, partes);
        }
        return editarRegistrando(x, y, z, b, meta);
      },
      posicao: posicaoDeColocar,
      ocupa: (b) => !!obterBlocoDef(b)?.solido,
    });
  }

  const barramento = criarBarramento();
  estado.barramento = barramento;

  /**
   * Onde um bloco vai parar: plantas baixas (grama alta, flores) são substituídas no lugar;
   * a lavoura não (o bloco vai ao lado dela, e em cima dela não cabe).
   */
  function posicaoDeColocar(a: { x: number; y: number; z: number; normal: Vec3 }): Vec3 {
    // semente na mão: o canteiro mirado (pela beirada ou pela grama alta em cima dele)
    const canteiro = lavouraDoBloco(hotbar.blocoAtivo()) ? alvoDaSemente(a, blocoEm) : null;
    if (canteiro) return canteiro;
    return plantaBaixa(blocoEm(a.x, a.y, a.z)) ? { x: a.x, y: a.y, z: a.z } : posicaoColocacao(a);
  }

  /** Enxada na mão: ara a grama (ou a terra) na mira, prevendo com a regra do núcleo. */
  function ararNaMira(a: { x: number; y: number; z: number }): boolean {
    const alvo = alvoDaEnxada(a, blocoEm);
    if (!alvo) {
      barramento.emitir('recusa', { motivo: 'colocar' });
      return false;
    }
    const protegido =
      recusaQuebrar(regra, voce, alvo.x, alvo.y, alvo.z) ??
      (blocoEm(alvo.x, alvo.y + 1, alvo.z) !== Bloco.AR
        ? recusaQuebrar(regra, voce, alvo.x, alvo.y + 1, alvo.z)
        : null);
    if (protegido) {
      recusarProtegido(protegido);
      barramento.emitir('recusa', { motivo: 'colocar' });
      return false;
    }
    const id = proximoId();
    prever(id, alvo.x, alvo.y, alvo.z, Bloco.TERRA_ARADA);
    if (blocoEm(alvo.x, alvo.y + 1, alvo.z) !== Bloco.AR)
      prever(id, alvo.x, alvo.y + 1, alvo.z, Bloco.AR);
    enviarTelemetria(true);
    enviar({ t: 'arar', id, x: alvo.x, y: alvo.y, z: alvo.z, slot: hotbar.ativo });
    tocarSom(motorAudio, 'quebra', 'terra');
    animador.evento('golpe');
    aplicarPlano('golpe', { ...alvo, bloco: Bloco.TERRA_ARADA });
    return true;
  }

  /**
   * Spec 039 (o tapete que não saía): o tapete é rente ao chão e não é célula, então a mira cai
   * no bloco de baixo. Com um tapete cobrindo a célula de cima (e nada nela), quem quebra é o
   * tapete: o bloco de baixo nunca é tocado (senão a criança abria um buraco e atravessava o
   * tapete). Devolve a célula coberta.
   */
  function tapeteSobre(a: {
    x: number;
    y: number;
    z: number;
    normal?: { y: number };
  }): { x: number; y: number; z: number } | null {
    // (só a face de cima: a mira no lado do bloco de baixo é o bloco, que o núcleo protege se o
    // tapete for de outra criança)
    if (a.normal?.y !== 1) return null;
    const c = { x: a.x, y: a.y + 1, z: a.z };
    if (!cliente.tapetes.em(c.x, c.y, c.z)) return null;
    const b = blocoEm(c.x, c.y, c.z);
    return b === Bloco.AR || obterBlocoDef(b)?.liquido ? c : null;
  }
  /** O dono do tapete (o índice 0 e o que não está na tabela são do dono do mundo). */
  const donoDoTapete = (t: { dono: number }): string | null =>
    (t.dono ? edicoes.donos.id(t.dono) : undefined) || donoDoMundo;
  /**
   * Tira o tapete que cobre a célula `c`, com a regra do núcleo (a proteção de quebrar), na
   * hora (a previsão), e manda o `quebrar` com `tapete`. Devolve se tirou.
   */
  function tirarTapete(c: { x: number; y: number; z: number }): boolean {
    const r = tapeteParaTirar(regra, cliente.tapetes, voce, c, donoDoTapete);
    if (r === 'nada') return false;
    if ('protecao' in r) {
      recusarProtegido(r.protecao);
      return false;
    }
    const id = proximoId();
    cliente.preverTapete(id, { x: r.x, y: r.y, z: r.z, fora: true });
    enviarTelemetria(true);
    enviar({ t: 'quebrar', id, x: c.x, y: c.y, z: c.z, slot: hotbar.ativo, tapete: true });
    return true;
  }

  /**
   * Spec 039: o tapete acabou de sair pelo dedo segurando: o chão de baixo só começa a rachar
   * depois de soltar e segurar de novo (senão, segurando um pouco mais, a criança abria o buraco
   * que o dono viu).
   */
  let soltarDepoisDoTapete = false;
  function alvoMineracao(): AlvoMineracao | null {
    if (soltarDepoisDoTapete) {
      if (minerador.segurando) return null;
      soltarDepoisDoTapete = false;
    }
    const a = alvoDoQuadro();
    if (!a) return null;
    // spec 039: o tapete por cima vem antes do bloco de baixo (e da proteção dele)
    const t = tapeteSobre(a);
    if (t) {
      // o tapete de outra criança: a rachadura nem começa (segurando, o aviso diz de quem é)
      const rt = tapeteParaTirar(regra, cliente.tapetes, voce, t, donoDoTapete);
      if (typeof rt === 'object' && 'protecao' in rt) {
        if (minerador.segurando) avisarProtecao(rt.protecao);
        return null;
      }
      return { ...t, bloco: Bloco.TAPETE };
    }
    // spec 016: no bloco protegido a rachadura nem começa; segurando, o aviso diz de quem é
    const r = protecaoNaMira();
    if (r) {
      if (minerador.segurando) avisarProtecao(r);
      return null;
    }
    return { x: a.x, y: a.y, z: a.z, bloco: blocoEm(a.x, a.y, a.z) };
  }

  /**
   * Spec 016: o bloco da mira quebra? (null: quebra; senão, o porquê). Uma conta por bloco
   * mirado e por versão do mundo (a mira parada não custa nada).
   */
  let chaveProtecaoMira = '';
  let protecaoMira: RecusaProtecao | null = null;
  function protecaoNaMira(): RecusaProtecao | null {
    const a = alvoDoQuadro();
    if (!a) return null;
    const k = `${a.x},${a.y},${a.z},${edicoes.versaoGeral},${edicoes.donos.versao},${cliente.tapetes.versao}`;
    if (k !== chaveProtecaoMira) {
      chaveProtecaoMira = k;
      // (spec 039: e o chão embaixo do tapete de outra criança, como o núcleo)
      protecaoMira =
        recusaQuebrar(regra, voce, a.x, a.y, a.z) ??
        recusaChaoDoTapete(regra, cliente.tapetes, voce, a.x, a.y, a.z, donoDoTapete);
    }
    return protecaoMira;
  }

  function interagirComEventos(acao: AcaoInteracao): boolean {
    const a = calcularAlvo();
    if (!a) return false;
    // spec 039: com um tapete por cima, quebrar tira o tapete (o bloco de baixo fica)
    if (acao === 'quebrar') {
      const t = tapeteSobre(a);
      if (t) {
        // (o som e as migalhas da quebra, como o minerador faz)
        const ok = tirarTapete(t);
        if (ok) barramento.emitir('quebra', { ...t, bloco: Bloco.TAPETE });
        return ok;
      }
    }
    const bloco = acao === 'quebrar' ? blocoEm(a.x, a.y, a.z) : hotbar.blocoAtivo();
    const pos = acao === 'quebrar' ? a : posicaoDeColocar(a);
    const ok = interagir(acao);
    if (ok) {
      barramento.emitir(acao === 'quebrar' ? 'quebra' : 'colocacao', {
        x: pos.x,
        y: pos.y,
        z: pos.z,
        bloco,
      });
    } else {
      barramento.emitir('recusa', { motivo: acao });
    }
    return ok;
  }

  const minerador = criarMinerador({
    barramento,
    quebrar: (a) =>
      // spec 039: o tapete (a célula coberta, que a mira deu no lugar do bloco de baixo)
      a.bloco === Bloco.TAPETE
        ? (soltarDepoisDoTapete = tirarTapete(a))
        : executarInteracao('quebrar', {
        alvo: { x: a.x, y: a.y, z: a.z, normal: { x: 0, y: 1, z: 0 } },
        edicoes,
        blocoAtivo: hotbar.blocoAtivo(),
        jogador: controle.jogador,
        editar: (x, y, z, b) => editarRegistrando(x, y, z, b, 0),
      }),
    velocidade: (bloco) => velocidadeMineracao(bloco, ferramentaNaMao(), modo === 'criativo'),
  });

  /** Ferramenta segurada (se houver). */
  function ferramentaNaMao() {
    const p = hotbar.pilhaAtiva();
    return p ? obterItem(p.item)?.ferramenta : undefined;
  }

  /** Clique direito: usa blocos interativos, come comida ou coloca bloco. */
  function usarOuColocar(shift: boolean): void {
    if (modoConstrucao >= 0 && modo === 'criativo') {
      usarConstrucao();
      return;
    }
    const a = calcularAlvo();
    const alvoBloco = a ? blocoEm(a.x, a.y, a.z) : Bloco.AR;
    if (a && !shift && INTERATIVOS.has(alvoBloco)) {
      if (abreEFecha(alvoBloco)) {
        alternarPorta(a.x, a.y, a.z);
        return;
      }
      if (alvoBloco === Bloco.MESA_TRABALHO) {
        window.dispatchEvent(
          new CustomEvent('brumaluz:usar', {
            detail: { bloco: alvoBloco, x: a.x, y: a.y, z: a.z },
          }),
        );
        return;
      }
      // spec 016: o baú e a fornalha que alguém pôs abrem só para ele e para o dono do mundo
      const fechado = recusaConteiner(regra, voce, a.x, a.y, a.z);
      if (fechado) {
        recusarProtegido(fechado);
        barramento.emitir('recusa', { motivo: 'colocar' });
        return;
      }
      // spec 039 (T06): o abajur e o criado-mudo acendem na hora, as células juntas (a cúpula e
      // o pé trocam de id no mesmo passo: a cópia da tela nunca fica com meio abajur)
      if (acesoOuApagado(alvoBloco) !== null) {
        tocarMovel(a.x, a.y, a.z, alvoBloco);
        return;
      }
      // spec 039 (T06): os toques só da tela, em qualquer guarda-roupa e pia (o guarda-roupa
      // abre as portas e a troca de roupa; a pia abre e fecha a água)
      if (alvoBloco === Bloco.GUARDA_ROUPA || alvoBloco === Bloco.PIA) {
        tocarMovel(a.x, a.y, a.z, alvoBloco);
        return;
      }
      // baú e fornalha abrem quando o núcleo manda o conteúdo; a cama decide o sono lá
      pedirUso(a.x, a.y, a.z);
      return;
    }
    const p = hotbar.pilhaAtiva();
    const def = p ? obterItem(p.item) : undefined;
    const naMira = criaturaApontada();
    if (naMira?.morador) {
      // morador: abre as trocas da profissão dele (e ele vira para o jogador)
      const m = naMira.morador;
      // spec 026: o morador de posto da Vila Neon com nome e título próprios (e sem trocas)
      const fixo = povoadoDoTema().porMorador?.[`${m.povoado}:${m.n}`];
      if (!fixo?.semTrocas)
        window.dispatchEvent(
          new CustomEvent('brumaluz:trocar', {
            detail: {
              profissao: m.profissao,
              nome: nomeDoMorador(m.povoado, m.n, m.profissao),
              titulo: fixo?.titulo,
              povoado: m.povoado,
              criatura: naMira.id,
            },
          }),
        );
      enviarTelemetria(true);
      // spec 036 (T04): o abraço do Bento faz descer do brinquedo antes (na hora do toque)
      if (m.povoado === POVOADO_BAILE && m.n === N_BAILE.bento) descerDoBrinquedo();
      enviar({ t: 'falar', criatura: naMira.id });
      moradorDaTroca = naMira.id;
      trocasNaVisita = 0;
      vozMorador(naMira, 'cumprimento');
      return;
    }
    if (naMira && viraCriado(naMira.tipo) && comeEsse(naMira.tipo, p?.item)) {
      // spec 013: a comida do bicho na mão: dá a comida (os corações vêm do núcleo)
      tocarSom(motorAudio, 'comer');
      enviarTelemetria(true);
      enviar({ t: 'alimentar', criatura: naMira.id, slot: hotbar.ativo });
      return;
    }
    if (
      naMira &&
      naMira.tipo === 'raposa' &&
      domaCom(temaAtual.mundo.domar, p?.item) &&
      !naMira.domada
    ) {
      tocarSom(motorAudio, 'comer');
      enviarTelemetria(true);
      enviar({ t: 'domar', criatura: naMira.id, slot: hotbar.ativo });
      return;
    }
    // (o bicho que conta é o que está bem perto da criança; um lá longe, na linha do dedo que tocou
    // a mão dela, não impede comer)
    const bichoPerto =
      !!naMira &&
      Math.hypot(naMira.x - controle.jogador.x, naMira.z - controle.jogador.z) < 3;
    if (def?.comida && !bichoPerto) {
      // spec 032: comida na mão se come, em todo modo (as três mordidas). Com um bicho na mira,
      // não: quem toca no bicho com a comida quer dar a ele (a raposa já mansa, o bicho que não
      // come aquilo), e a comida não some sem querer
      comecarRefeicao();
      return;
    }
    // spec 027 (T16): na festa, com a varinha na mão (a fantasia) e a mão do bloco vazia, o toque
    // no chão é a varinha: a florzinha nasce em cima do bloco tocado (o núcleo confere o alcance)
    if (planoBaile && !p && a && a.normal.y === 1 && !naMira && temVarinha(aparencia)) {
      usarVarinha(a.x + 0.5, a.y + 1, a.z + 0.5);
      return;
    }
    if (a && ehEnxada(def?.ferramenta)) {
      ararNaMira(a);
      return;
    }
    // spec 014: com a colher ou um bloco na mão, o fantasma da obra na mira (ou perto do dedo)
    const fantasma = podeEncherObra() ? fantasmaNaMira() : null;
    if (fantasma) {
      encherFantasma(fantasma);
      return;
    }
    if (p?.item === COLHER_PEDREIRO) return;
    interagirComEventos('colocar');
  }

  // ------------------------------------------------------------ os móveis na tela (spec 039, T06)
  /** O guarda-roupa de portas abertas agora (a âncora; só na tela de quem tocou). */
  let portasAbertas: { x: number; y: number; z: number } | null = null;
  /** As pias com a água aberta (a âncora → o relógio que fecha sozinho em 6 s). */
  const aguasAbertas = new Map<string, { x: number; y: number; z: number; timer: number }>();
  /** Até quando o som de móvel de agora toca (um por vez perto da criança). */
  let somMovelAte = 0;
  /** Um som de móvel, perto da criança, e um por vez (o outro espera acabar). */
  function somMovel(ev: EventoSom, x: number, z: number): void {
    const t = performance.now();
    if (t < somMovelAte) return;
    if (Math.hypot(x + 0.5 - controle.jogador.x, z + 0.5 - controle.jogador.z) > 12) return;
    if (tocarSom(motorAudio, ev)) somMovelAte = t + perfilDoSom(ev, 'pedra').duracao * 1000;
  }
  /**
   * O toque num móvel que muda (o abajur e o criado-mudo pelo núcleo, previstos na hora; o
   * guarda-roupa e a pia só na tela). A peça solta não é móvel: nada acontece.
   */
  function tocarMovel(x: number, y: number, z: number, b: number): void {
    const m = movelEm(leitorMoveis, x, y, z);
    if (!m) return;
    const { x: ax, y: ay, z: az } = m.ancora;
    const novo = acesoOuApagado(b);
    if (novo !== null) {
      const id = proximoId();
      // a cúpula e o pé (ou o criado-mudo inteiro) trocam de id juntos, com a parte e o dono
      // de cada célula (o núcleo faz igual)
      for (const q of m.celulas) cliente.prever(id, q.x, q.y, q.z, novo, metaDoMovel(m.d, q.parte));
      somMovel('clique', ax, az);
      enviarTelemetria(true);
      enviar({ t: 'usar', id, x, y, z });
      return;
    }
    if (b === Bloco.GUARDA_ROUPA) {
      if (portasAbertas) moveis.portas(portasAbertas.x, portasAbertas.y, portasAbertas.z, false);
      portasAbertas = { x: ax, y: ay, z: az };
      moveis.portas(ax, ay, az, true);
      somMovel('portas', ax, az);
      // as portas abrem (0,4 s) e a troca de roupa vem logo, direto nas roupas
      window.setTimeout(() => {
        if (portasAbertas?.x === ax && portasAbertas.y === ay && portasAbertas.z === az)
          window.dispatchEvent(new CustomEvent('brumaluz:guardaRoupa'));
      }, 300);
      return;
    }
    if (b === Bloco.PIA) {
      const k = `${ax},${ay},${az}`;
      const aberta = aguasAbertas.get(k);
      if (aberta) {
        fecharAgua(k);
        return;
      }
      moveis.agua(ax, ay, az, true);
      somMovel('torneira', ax, az);
      const timer = window.setTimeout(() => fecharAgua(k), 6000);
      aguasAbertas.set(k, { x: ax, y: ay, z: az, timer });
    }
  }
  function fecharAgua(k: string): void {
    const a = aguasAbertas.get(k);
    if (!a) return;
    window.clearTimeout(a.timer);
    aguasAbertas.delete(k);
    moveis.agua(a.x, a.y, a.z, false);
  }
  // a troca de roupa fechou: as portas fecham devagar (sem bater)
  window.addEventListener('brumaluz:guardaRoupaFechou', () => {
    if (!portasAbertas) return;
    const p = portasAbertas;
    portasAbertas = null;
    moveis.portas(p.x, p.y, p.z, false);
    somMovel('portas', p.x, p.z);
  });

  /**
   * Sentar e deitar: o núcleo decide (o evento `sentou`), e a tela leva o boneco até o assento
   * (ou o meio da cama ou do sofá), deslizando, sem pulo; lá ele fica preso ao lugar até andar ou
   * pular, e então desliza para a célula livre mais perto de onde veio e solta. O núcleo levanta
   * quem não chega em 3 s, quem pula e quem se afasta.
   */
  const DURA_IR_AO_ASSENTO = 0.3;
  const DURA_SAIR_DO_ASSENTO = 0.25;
  let noAssento: {
    a: AssentoNaTela;
    de: { x: number; y: number; z: number };
    ate: { x: number; y: number; z: number };
    t0: number;
    dura: number;
    /** Indo para o lugar, sentado (preso), ou saindo dele. */
    fase: 'indo' | 'sentado' | 'saindo';
  } | null = null;
  /** O alto da colisão do assento: o boneco fica em cima dele (a pose arruma o corpo). */
  const altoDoAssento = (a: AssentoNaTela) =>
    a.y + (blocoEm(a.x, a.y, a.z) === Bloco.CAMA ? 9 / 16 : 10 / 16);
  function irAoAssento(a: AssentoNaTela): void {
    const j = controle.jogador;
    const de = noAssento?.fase === 'sentado' ? noAssento.ate : { x: j.x, y: j.y, z: j.z };
    noAssento = {
      a,
      de: { ...de },
      ate: { x: a.px, y: altoDoAssento(a), z: a.pz },
      t0: performance.now() / 1000,
      dura: DURA_IR_AO_ASSENTO,
      fase: 'indo',
    };
    // quem estava de pé guarda de onde veio (para levantar para o mesmo lado)
    if (!lugarDeOndeVeio) lugarDeOndeVeio = { x: j.x, z: j.z };
    somMovel(a.deitado ? 'deitar' : 'sentar', a.x, a.z);
  }
  let lugarDeOndeVeio: { x: number; z: number } | null = null;
  /** A célula livre em volta do móvel mais perto de onde a criança veio (para levantar). */
  function lugarDeLevantar(a: AssentoNaTela): { x: number; y: number; z: number } | null {
    const m = movelEm(leitorMoveis, a.x, a.y, a.z);
    const cs = m?.celulas.filter((c) => c.y === a.y) ?? [{ x: a.x, y: a.y, z: a.z, parte: 0 }];
    const dentro = new Set(cs.map((c) => `${c.x},${c.z}`));
    const livre = (x: number, y: number, z: number) =>
      !obterBlocoDef(blocoEm(x, y, z))?.solido && !obterBlocoDef(blocoEm(x, y + 1, z))?.solido;
    const de = lugarDeOndeVeio ?? { x: a.px, z: a.pz };
    let melhor: { x: number; y: number; z: number } | null = null;
    let dm = Infinity;
    for (const c of cs)
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const x = c.x + dx;
        const z = c.z + dz;
        if (dentro.has(`${x},${z}`) || !livre(x, a.y, z)) continue;
        const d = Math.hypot(x + 0.5 - de.x, z + 0.5 - de.z);
        if (d < dm) {
          dm = d;
          melhor = { x: x + 0.5, y: a.y, z: z + 0.5 };
        }
      }
    return melhor;
  }
  /** Sai do assento (andou, pulou, ou o núcleo levantou): desliza para o lado e solta. */
  function sairDoAssento(): void {
    definirMeuAssento(null);
    if (!noAssento || noAssento.fase === 'saindo') return;
    const j = controle.jogador;
    const fora = lugarDeLevantar(noAssento.a);
    if (!fora) {
      // cercado: fica em pé em cima do móvel (a física cuida do resto)
      j.y = noAssento.a.y + 1;
      noAssento = null;
      lugarDeOndeVeio = null;
      return;
    }
    noAssento = {
      ...noAssento,
      de: { x: j.x, y: j.y, z: j.z },
      ate: fora,
      t0: performance.now() / 1000,
      dura: DURA_SAIR_DO_ASSENTO,
      fase: 'saindo',
    };
  }
  /**
   * Portão visual: ao sentar, a câmera de fora ficava atrás do encosto, só com a nuca. Ela vira
   * para a frente do móvel, de três-quartos (sentada: de frente para ela; deitada na cama: do
   * lado do pé, mais do alto), e a órbita desvia do móvel como sempre. Na primeira pessoa, nada.
   */
  let giroAoSentar: { deYaw: number; dYaw: number; dePitch: number; atePitch: number; t0: number } | null =
    null;
  function olharParaQuemSentou(a: AssentoNaTela): void {
    if (primeiraPessoa.ligada()) return;
    const deitadaNaCama = !!a.deitado && blocoEm(a.x, a.y, a.z) === Bloco.CAMA;
    // spec 039b (portão visual): sentada à mesa (a mesa na frente dela), a câmera vem de lado e
    // baixa, quase na altura dos olhos, olhando para onde ela olha: o rosto da amiga do outro lado,
    // a mesa com os pratinhos e um pedaço dela de três-quartos (de frente, a cabeça tapava a mesa;
    // do alto, as duas viravam só o alto do cabelo: "o rosto alegre é o que faz a cena funcionar")
    const [vx, vz] = [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ][a.d & 3];
    const aMesa = !a.deitado && blocoEm(a.x - vx, a.y, a.z - vz) === Bloco.MESA;
    // sentada, ela olha para -vetor(d): a câmera olha para +vetor(d), de frente para ela;
    // deitada na cama, a câmera vem do pé e olha para a cabeceira (-vetor(d))
    const base = ((deitadaNaCama || aMesa ? a.d + 2 : a.d) & 3) * (Math.PI / 2);
    const deYaw = camera.rotation.y;
    let dYaw = (base + (aMesa ? 0.95 : 0.62) - deYaw) % (Math.PI * 2);
    if (dYaw > Math.PI) dYaw -= Math.PI * 2;
    if (dYaw < -Math.PI) dYaw += Math.PI * 2;
    giroAoSentar = {
      deYaw,
      dYaw,
      dePitch: camera.rotation.x,
      atePitch: deitadaNaCama ? 0.75 : aMesa ? 0.5 : 0.42,
      t0: performance.now() / 1000,
    };
  }
  /** O lugar do boneco agora (preso ao assento), ou null (a física anda solta). */
  function lugarNoMovel(): { x: number; y: number; z: number } | null {
    const s = noAssento;
    if (!s) return null;
    const t = performance.now() / 1000;
    if (s.fase === 'sentado') {
      // a câmera de fora vira devagar para ver a criança de três-quartos (meio segundo)
      if (giroAoSentar) {
        const g = giroAoSentar;
        const u = Math.min(1, (t - g.t0) / 0.5);
        const k = u * u * (3 - 2 * u);
        controle.apontar(g.deYaw + g.dYaw * k, g.dePitch + (g.atePitch - g.dePitch) * k, true);
        if (u >= 1) giroAoSentar = null;
      }
      const tk = controle.teclas;
      if (tk.frente || tk.tras || tk.esquerda || tk.direita || tk.pular) {
        sairDoAssento();
        return lugarNoMovel();
      }
      return s.ate;
    }
    const u = Math.min(1, (t - s.t0) / s.dura);
    const k = u * u * (3 - 2 * u);
    const p = {
      x: s.de.x + (s.ate.x - s.de.x) * k,
      y: s.de.y + (s.ate.y - s.de.y) * k,
      z: s.de.z + (s.ate.z - s.de.z) * k,
    };
    if (u >= 1) {
      if (s.fase === 'indo') {
        s.fase = 'sentado';
        // chegou: a pose de sentada (ou deitada) entra agora
        definirMeuAssento(s.a);
        enviarTelemetria(true);
        olharParaQuemSentou(s.a);
      } else {
        noAssento = null;
        lugarDeOndeVeio = null;
      }
    }
    return p;
  }
  /** Testes: as peças soltas na cópia da tela, numa caixa (a previsão nunca deixa nenhuma). */
  estado.pecasSoltas = (x0, y0, z0, x1, y1, z1) => {
    const soltas: string[] = [];
    for (let y = y0; y <= y1; y++)
      for (let z = z0; z <= z1; z++)
        for (let x = x0; x <= x1; x++)
          if (pecaSolta(leitorMoveis, x, y, z)) soltas.push(`${x},${y},${z}`);
    return soltas;
  };
  estado.moveisTela = () => ({
    portas: portasAbertas ? `${portasAbertas.x},${portasAbertas.y},${portasAbertas.z}` : null,
    agua: [...aguasAbertas.keys()],
    assento: noAssento?.fase === 'sentado' ? noAssento.a : null,
    chegando: noAssento?.fase === 'indo',
    jogador: [controle.jogador.x, controle.jogador.y, controle.jogador.z],
  });

  /** Abre ou fecha a porta (e a metade de cima/baixo, se houver). */
  function alternarPorta(x: number, y: number, z: number): void {
    // prevê as duas metades na hora; o som vem com a confirmação do núcleo
    const b = blocoEm(x, y, z);
    const novo = alternado(b);
    // spec 037: fechar em cima de alguém (a criança na passagem, um amigo, um bicho) o
    // prenderia: a porta fica aberta (o núcleo confere igual)
    if (blocoOcupa(novo)) {
      const celulas = [{ x, y, z }];
      if (ehPorta(b))
        for (const dy of [-1, 1])
          if (blocoEm(x, y + dy, z) === Bloco.PORTA_ABERTA) celulas.push({ x, y: y + dy, z });
      if (corposAgora().some((k) => celulas.some((c) => corpoNaCelula(c, k)))) {
        barramento.emitir('recusa', { motivo: 'colocar' });
        return;
      }
    }
    const id = proximoId();
    // a porta continua de quem a colocou (sem previsão de dono)
    cliente.prever(id, x, y, z, novo, edicoes.obterMeta(x, y, z));
    for (const dy of [-1, 1]) {
      if (!ehPorta(b)) break;
      const v = blocoEm(x, y + dy, z);
      if (v === Bloco.PORTA || v === Bloco.PORTA_ABERTA)
        cliente.prever(id, x, y + dy, z, novo, edicoes.obterMeta(x, y + dy, z));
    }
    enviarTelemetria(true);
    enviar({ t: 'usar', id, x, y, z });
  }

  let ultimaColocacao: number | null = null;
  canvas.addEventListener('mousedown', (e) => {
    const acao = acaoParaBotao(e.button, document.pointerLockElement === canvas);
    if (acao === 'quebrar') {
      if (atacarNaMira()) return;
      minerador.pressionar();
    } else if (acao === 'colocar') {
      const agora = performance.now() / 1000;
      if (!colocacaoPermitida(agora, ultimaColocacao)) return;
      ultimaColocacao = agora;
      usarOuColocar(e.shiftKey);
    }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) minerador.soltar();
  });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement !== canvas) minerador.perderBloqueio();
  });
  let slotConhecido = hotbar.ativo;
  function verificarSlot(): void {
    if (hotbar.ativo === slotConhecido) return;
    slotConhecido = hotbar.ativo;
    minerador.trocarSlot(slotConhecido);
  }
  canvas.addEventListener('contextmenu', tratarMenuContexto);

  estado.minerar = (segundos, segurando = true) => {
    verificarSlot();
    const estavaSegurando = minerador.segurando;
    if (segurando) minerador.pressionar();
    else minerador.soltar();
    let quebrou = false;
    const quadros = Math.round(segundos * 60);
    for (let i = 0; i < quadros; i++) {
      if (minerador.atualizar(1 / 60, alvoMineracao()).quebrou) quebrou = true;
    }
    if (!estavaSegurando && segurando) minerador.soltar();
    return { quebrou, progresso: minerador.progresso, estagio: minerador.estagio };
  };
  Object.defineProperty(estado, 'mineracao', {
    get: () => ({
      segurando: minerador.segurando,
      progresso: minerador.progresso,
      estagio: minerador.estagio,
    }),
    enumerable: true,
  });

  estado.interagir = interagirComEventos;
  /** Spec 014 (testes): o clique direito de verdade (usa, enche o fantasma ou coloca). */
  estado.usarOuColocar = () => usarOuColocar(false);
  estado.fantasmaNaMira = () => (podeEncherObra() ? fantasmaNaMira() : null);
  /** Spec 014 (testes): voar parado no criativo (as capturas do alto da obra). */
  estado.voar = (v: boolean) => {
    controle.jogador.voando = v && modo === 'criativo';
  };
  estado.selecionarSlot = (i: number) => {
    hotbar.selecionar(i);
    verificarSlot();
    // (a barra de baixo acende o espaço novo: o que chega na mão aparece selecionado; o nome
    // não aparece de novo embaixo, o "+1" do item já está na tela)
    window.dispatchEvent(new CustomEvent('brumaluz:slot', { detail: { semNome: true } }));
  };
  estado.apontar = (yaw, pitch) => controle.apontar(yaw, pitch);
  estado.encaixarCamera = () => orbita.encaixar();
  estado.teleportar = (x, z, yFixo) => {
    const j = controle.jogador;
    // spec 039 (T06): quem vai para outro lugar de uma vez larga o móvel (o núcleo levanta junto)
    if (noAssento) {
      noAssento = null;
      lugarDeOndeVeio = null;
      definirMeuAssento(null);
    }
    const livre = (yy: number) => !obterBlocoDef(blocoEm(Math.floor(x), yy, Math.floor(z)))?.solido;
    let y = yFixo ?? alturaTerreno(Math.floor(x), Math.floor(z), semente) + 1;
    while (yFixo === undefined && y < ALTURA - 2 && !(livre(y) && livre(y + 1))) y++;
    j.x = x;
    j.y = y;
    j.z = z;
    j.vy = 0;
    // sem dano de queda herdado do lugar de onde veio
    j.topoQueda = undefined;
    // spec 040: noutro lugar, o abrigo mede de novo no chão
    abrigoSom.zerar();
    // a câmera vai junto, sem atravessar o caminho, e o boneco chega de costas para ela
    orbita.encaixar();
    animador.definirYaw(camera.rotation.y);
  };
  estado.editarLote = (lote) => {
    for (let i = 0; i < lote.length; i += 4096) editarLote(lote.slice(i, i + 4096));
  };
  estado.bloco = blocoEm;
  estado.meta = (x, y, z) => edicoes.obterMeta(x, y, z);
  estado.donoDoBloco = (x, y, z) => donoNaCelula(edicoes, x, y, z, donoDoMundo);
  estado.apelidoDoDono = (id) => apelidosVistos.get(id) ?? edicoes.donos.apelido(id);
  estado.voce = voce;
  estado.donoDoMundo = donoDoMundo;
  estado.definirBloco = (x, y, z, b, meta) => {
    if (valorEm(x, y, z) === empacotar(b, meta ?? 0)) return false;
    editarLote([{ x, y, z, v: empacotar(b, meta ?? 0) }]);
    return true;
  };
  /** Bloco original do terreno gerado (sem edições): distingue baú de ruína de baú posto. */
  estado.blocoGerado = (x, y, z) => {
    if (y < 0 || y >= ALTURA) return Bloco.AR;
    const cx = Math.floor(x / TAM_X);
    const cz = Math.floor(z / TAM_Z);
    return provedor.obter(cx, cz)[indice(x - cx * TAM_X, y, z - cz * TAM_Z)];
  };
  /** Dedo arrastando a câmera no toque (ela nunca gira sozinha enquanto isso). */
  let arrastandoCamera = false;
  /** Opacidade do boneco aplicada (só muda as malhas quando o degrau muda). */
  let opacidadeAplicada = 1;
  const reduzirMovimento =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Configuração "câmera volta para trás sozinha" (Balanço ao andar). */
  let recentrarLigado = true;
  estado.camera = {
    distancia: () => orbita.ultimo()?.distancia ?? orbita.zoom(),
    zoom: () => orbita.zoom(),
    aproximar: (d) => orbita.aproximar(d),
    definirZoom: (d) => orbita.definirZoom(d),
    opacidadeBoneco: () => personagem.opacidade(),
    desviando: () => orbita.ultimo()?.desviando ?? false,
    posicao: () => [cameraVisao.position.x, cameraVisao.position.y, cameraVisao.position.z],
    pivo: () => {
      const p = pivoMira();
      return [p.x, p.y, p.z];
    },
    yawCorpo: () => animador.yaw(),
    arrastar: (ativo) => {
      arrastandoCamera = ativo;
    },
    mexendo: (segundos = 0.8) =>
      arrastandoCamera || performance.now() / 1000 - controle.mexeuEm < segundos,
    virar: (yaw, pitch) => controle.apontar(yaw, pitch, true),
  };
  estado.alvoDoDedo = (x, y) => {
    const r = raioNaTela(x, y);
    const olhos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    const a = mirarDaCamera(r.origem, r.direcao, olhos, ALCANCE_VER_LONGE, (bx, by, bz) =>
      ehAlvo(blocoEm(bx, by, bz)),
    );
    if (!a) return null;
    const t = Math.hypot(r.direcao.x, r.direcao.y, r.direcao.z) || 1;
    const p = {
      x: r.origem.x + (r.direcao.x / t) * a.distancia,
      y: r.origem.y + (r.direcao.y / t) * a.distancia,
      z: r.origem.z + (r.direcao.z / t) * a.distancia,
    };
    const distancia = Math.hypot(p.x - olhos.x, p.y - olhos.y, p.z - olhos.z);
    return { x: a.x, y: a.y, z: a.z, distancia, alcanca: !!alvoNoRaio(r, true) };
  };
  estado.preverToque = (x, y) => {
    const antes = raioToque;
    raioToque = raioNaTela(x, y);
    alvoMemoQuadro = -1;
    const f = podeEncherObra() ? fantasmaNaMira() : null;
    const a = calcularAlvo();
    raioToque = antes;
    alvoMemoQuadro = -1;
    return { fantasma: f ? { x: f.x, y: f.y, z: f.z } : null, alvo: a };
  };
  /**
   * Spec 027, parte 2 (t32): a faixa da tela livre da interface no meio, onde a criança fica (px):
   * o topo, abaixo do que fica em cima (os botões do canto, a bússola), e a base, acima do que fica
   * embaixo (o controle de andar, os botões de correr e pular, a barra). Pelo que está à vista, em
   * qualquer tela; só conta o que cruza o meio da largura (onde a criança fica).
   */
  let faixaLivre: { topo: number; base: number; em: number } | null = null;
  function faixaLivreDaTela(): { topo: number; base: number } {
    const agora = performance.now();
    if (faixaLivre && agora - faixaLivre.em < 250) return faixaLivre;
    const W = innerWidth;
    const H = innerHeight;
    const a = W * 0.3;
    const b = W * 0.7;
    let topo = 0;
    let base = H;
    for (const el of document.querySelectorAll<HTMLElement>(
      // (t38: e o mapa redondo, que em pé entra na faixa do meio e tampava a ponta do chapéu no espelho)
      '.toque .joystick, .toque .botoes button, .barra, .hud button, .hud-info, .bussola, .missao-hud, .chip-hud, .minimapa',
    )) {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || r.height > H * 0.4 || r.right < a || r.left > b) continue;
      if (getComputedStyle(el).visibility === 'hidden') continue;
      if ((r.top + r.bottom) / 2 > H / 2) base = Math.min(base, r.top);
      else topo = Math.max(topo, r.bottom);
    }
    faixaLivre = { topo, base, em: agora };
    return faixaLivre;
  }
  estado.telaDoPonto = (x, y, z) => {
    const motor = scene.getEngine();
    const w = motor.getRenderWidth();
    const h = motor.getRenderHeight();
    const v = Vector3.Project(
      new Vector3(x, y, z),
      Matrix.IdentityReadOnly,
      scene.getTransformMatrix(),
      cameraVisao.viewport.toGlobal(w, h),
    );
    if (v.z < 0 || v.z > 1) return null;
    const r = canvas.getBoundingClientRect();
    return { x: r.left + (v.x / w) * r.width, y: r.top + (v.y / h) * r.height };
  };
  estado.caixaDoBonecoNaTela = () => {
    if (!personagem.raiz.isEnabled()) return null;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const m of personagem.raiz.getChildMeshes(false)) {
      if (!m.isEnabled() || !m.isVisible || m.visibility <= 0 || !m.getTotalVertices()) continue;
      // (as peças do boneco não sincronizam a caixa no mundo, `naVista`: os cantos da caixa
      // local vão pela matriz de agora)
      const mundo = m.getWorldMatrix();
      for (const c of m.getBoundingInfo().boundingBox.vectors) {
        const q = Vector3.TransformCoordinates(c, mundo);
        const t = estado.telaDoPonto!(q.x, q.y, q.z);
        if (!t) continue;
        x0 = Math.min(x0, t.x);
        y0 = Math.min(y0, t.y);
        x1 = Math.max(x1, t.x);
        y1 = Math.max(y1, t.y);
      }
    }
    return x0 <= x1 ? { x0, y0, x1, y1 } : null;
  };
  // spec 032: onde fica a mão da criança na tela (a mãozinha do "Toque para comer" aponta ali)
  estado.maoNaTela = () => {
    const no = personagem.noDaMao();
    no.computeWorldMatrix(true);
    const p = no.getAbsolutePosition();
    return estado.telaDoPonto?.(p.x, p.y + 0.08, p.z) ?? null;
  };
  // spec 032: onde fica a boca da criança na tela (no celular deitado a mão fica baixa demais,
  // perto dos botões: a mãozinha do "Toque para comer" aponta para a boca)
  estado.bocaNaTela = () => {
    const b = personagem.boca();
    b.no.computeWorldMatrix(true);
    const p = Vector3.TransformCoordinates(Vector3.FromArray(b.pos), b.no.getWorldMatrix());
    return estado.telaDoPonto?.(p.x, p.y, p.z) ?? null;
  };
  // spec 032: a criança está comendo agora (a dica de comer some)
  estado.comendo = () => performance.now() < comendoAte;
  // spec 032 (testes e fotos): come a comida da mão, como o toque (também no modo foto)
  estado.comer = () => comecarRefeicao();
  estado.yawBoneco = () => animador.yaw();
  if (ehTesteDeTela())
    estado.travarYaw = (y) => {
      yawTravado = y;
    };
  // spec 037 (T04): o braço, a mão e o item da primeira pessoa. Criado na primeira vez que a câmera
  // de dentro pede (a T03, e até lá o esboço, chama `quadro` a cada quadro com a fração da
  // entrada). Cada golpe e cada colocação, os mesmos eventos que tocam o som, dão um movimento de
  // braço; a recusa de colocar dá o "não" curtinho do item na mão, nas duas câmeras.
  const contasAcao = { golpes: 0, colocacoes: 0 };
  barramento.ouvir('golpe', () => contasAcao.golpes++);
  barramento.ouvir('colocacao', () => contasAcao.colocacoes++);
  let bracoPP: BracoPrimeiraPessoa | null = null;
  function bracoPrimeiraPessoa(): BracoPrimeiraPessoa {
    bracoPP ??= criarBracoPrimeiraPessoa({
      scene,
      camera: cameraVisao,
      personagem,
      golpes: () => contasAcao.golpes,
      colocacoes: () => contasAcao.colocacoes,
      bloco: (x, y, z) => blocoEm(x, y, z),
    });
    // (spec 037: de dentro, as bolhas da varinha saem do aro da mão da frente)
    personagem.maoDeDentro?.(() => bracoPP?.varinhaDeDentro() ?? null);
    return bracoPP;
  }
  const naoNaMao = criarNaoNaMao(() => personagem.noDaMao());
  barramento.ouvir('recusa', (d) => {
    if (d.motivo !== 'colocar') return;
    bracoPP?.nao();
    naoNaMao.disparar();
  });
  // spec 037 (T03): a primeira pessoa (o olhinho da roda; a escolha fica guardada no aparelho)
  /** A câmera já está mais dentro que fora: a mira do meio sai dos olhos. */
  const mirandoDeDentro = () => primeiraPessoa.fracao() >= 0.5;
  /** Dormindo: do "dormiu" do núcleo até o "acordou" (o véu escuro). */
  let dormindo = false;
  const primeiraPessoa = criarPrimeiraPessoa({
    scene,
    olhos: camera,
    visao: cameraVisao,
    canvas,
    armazenamento: armazenamentoLocal(),
    jogador: () => controle.jogador,
    solido: (x, y, z) => !!obterBlocoDef(blocoEm(x, y, z))?.solido,
    braco: bracoPrimeiraPessoa,
    entradaBraco: () => {
      const bloco = hotbar.blocoAtivo() || null;
      const pilha = hotbar.pilhaAtiva();
      return {
        vista: animador.vista(),
        gesto: gestoDoAnimador(animador),
        naMao: { bloco, item: !bloco && pilha ? pilha.item : null, qtd: pilha?.qtd },
        aparencia,
      };
    },
    apontar: (yaw, pitch) => controle.apontar(yaw, pitch),
    yawBoneco: () => animador.yaw(),
    travarYaw: (y) => {
      yawPrimeiraPessoa = y;
    },
    situacao: () => ({
      modoFoto: !!estado.modoFoto?.ativo(),
      casa: !!casaCena && (casaCena.dentro() || !!casaCena.lugar() || !!casaCena.noTrilho()),
      // (spec 027, parte 3: e os passeios da festa, o mesmo "sentada num brinquedo de tema")
      sentadaNoParque: sentadaNoBrinquedo(),
      // (spec 027, T32: a vassoura conta como montada: a câmera passa para a de fora)
      montada: !!aparencia.montado || !!aparencia.skate || !!aparencia.vassoura,
      dormindo,
      desmaiada: modo === 'sobrevivencia' && sobrevivenciaMorto(),
    }),
    alvo: (ponto) => {
      if (ponto) return estado.preverToque!(ponto.x, ponto.y);
      if (raioToque) return { alvo: null, fantasma: null };
      return { alvo: alvoDoQuadro(), fantasma: podeEncherObra() ? fantasmaNaMira() : null };
    },
    quebrando: () => minerador.segurando,
    semBrilho: (m) => glow.addExcludedMesh(m),
  });
  estado.primeiraPessoa = {
    ligar: (sim) => primeiraPessoa.ligar(sim),
    ligada: () => primeiraPessoa.ligada(),
    valendo: () => primeiraPessoa.valendo(),
    fracao: () => primeiraPessoa.fracao(),
    propria: () => primeiraPessoa.propria(),
    mira: () => primeiraPessoa.mira(),
    camera: () => {
      const j = controle.jogador;
      const yaw = camera.rotation.y;
      const v = cameraVisao.position;
      const dx = v.x - j.x;
      const dz = v.z - j.z;
      return {
        frente: +(dx * Math.sin(yaw) + dz * Math.cos(yaw)).toFixed(3),
        cima: +(v.y - j.y).toFixed(3),
        lado: +(dx * Math.cos(yaw) - dz * Math.sin(yaw)).toFixed(3),
        pitch: +cameraVisao.rotation.x.toFixed(3),
        fovV: +((cameraVisao.fov * 180) / Math.PI).toFixed(1),
        dentroDeBloco: !!obterBlocoDef(blocoEm(Math.floor(v.x), Math.floor(v.y), Math.floor(v.z)))?.solido,
      };
    },
    maos: () => ({ direita: bracoPP?.peso() ?? 0, esquerda: 0 }),
    tela: () => bracoPrimeiraPessoa().tela(),
    ponta: () => bracoPrimeiraPessoa().ponta(),
    zerarPonta: () => bracoPrimeiraPessoa().zerarPonta(),
    ritmo: () => bracoPrimeiraPessoa().ritmo(),
    zerarRitmo: () => bracoPrimeiraPessoa().zerarRitmo(),
    custo: () => {
      const c = bracoPP?.custo() ?? { malhas: 0, triangulos: 0 };
      const m = primeiraPessoa.custoMira();
      return { malhas: c.malhas + m.malhas, triangulos: c.triangulos + m.triangulos };
    },
    itens: () => todosItens().map((i) => ({ id: i.id, tipo: i.tipo })),
  };
  // (o núcleo avisa o sono e o acordar; a cena repassa nestes eventos, que o véu também ouve)
  window.addEventListener('brumaluz:sono', (e) => {
    if ((e as CustomEvent<{ dormiu?: boolean }>).detail?.dormiu) dormindo = true;
  });
  window.addEventListener('brumaluz:acordou', () => {
    dormindo = false;
  });
  // comprou, vestiu ou tirou um tesouro na lojinha: a câmera volta para fora (ela se vê)
  window.addEventListener('brumaluz:almaPerfil', (e) => {
    const aviso = (e as CustomEvent<{ aviso?: { tipo?: string } }>).detail?.aviso;
    if (aviso?.tipo === 'premium' && primeiraPessoa.ligada()) primeiraPessoa.ligar(false);
  });
  // spec 032 (só nos testes de tela): o ajuste da comida na boca (o braço e a comida na mão)
  if (ehTesteDeTela())
    estado.ajusteComer = { pose: AJUSTE_COMER, mao: NA_MAO_COMENDO, boca: NA_BOCA };
  /** O olhar (yaw, pitch) com que o raio do centro da tela passa pelo ponto (o pivô muda com ele). */
  function olharPara(ax: number, ay: number, az: number): { yaw: number; pitch: number } {
    let yaw = camera.rotation.y;
    let pitch = camera.rotation.x;
    for (let i = 0; i < 6; i++) {
      const s = orbita.seguido() ?? camera.position;
      // (de dentro, a mira do meio sai dos olhos)
      const p = mirandoDeDentro()
        ? primeiraPessoa.olhosPara(yaw)
        : pivoCamera(s, yaw, pitch, bloqueiaCameraOrbita, LADO_OMBRO, orbita.alturaPivo(), bloqueiaPontoCamera);
      const dx = ax - p.x;
      const dy = ay - p.y;
      const dz = az - p.z;
      yaw = Math.atan2(dx, dz);
      pitch = -Math.atan2(dy, Math.hypot(dx, dz));
    }
    return { yaw, pitch };
  }
  /** Vira o olhar para o raio do centro da tela passar pelo ponto (o pivô muda com o olhar). */
  estado.mirarPonto = (ax, ay, az) => {
    const { yaw, pitch } = olharPara(ax, ay, az);
    controle.apontar(yaw, pitch);
    raioToque = null;
    alvoMemoQuadro = -1;
  };
  estado.mirarBloco = (x, y, z, normal) => {
    const n = normal ?? { x: 0, y: 0, z: 0 };
    estado.mirarPonto!(x + 0.5 + n.x * 0.45, y + 0.5 + n.y * 0.45, z + 0.5 + n.z * 0.45);
    const a = calcularAlvo();
    if (!a || a.x !== x || a.y !== y || a.z !== z) return false;
    return !normal || (a.normal.x === n.x && a.normal.y === n.y && a.normal.z === n.z);
  };
  // roda do mouse no jogo: aproxima e afasta (na barra, ou com Shift, troca o item)
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (e.shiftKey || estado.modoFoto?.ativo()) return;
      if (e.deltaY === 0) return;
      e.preventDefault();
      orbita.aproximar(passoDaRoda(e.deltaY, e.deltaMode));
    },
    { passive: false },
  );
  /**
   * Spec 033 (medida): no show da Vila Neon, no campo do festival, a câmera mais afastada do
   * celular via o público inteiro e o pior caso caía de 51 para 43 quadros. Lá, enquanto o show
   * toca, a distância de começo volta à de antes (4,4); fora dele, ou acabado o show, volta a
   * nova. Se a criança mexeu na pinça, a distância é a dela e nada muda.
   */
  let guardaFestival = false;
  let olhouFestival = 0;
  function guardarFestival(agora: number): void {
    if (!toqueCamera || !planoVila || agora - olhouFestival < 500) return;
    olhouFestival = agora;
    const v = cliente.vila.estado;
    const f = planoVila.zonas.festival;
    const x = camera.position.x;
    const z = camera.position.z;
    const dentro =
      !!v?.show &&
      faseDoShow(v.show, cliente.vila.tempo(agora / 1000)) !== 'acabou' &&
      x >= f.x0 &&
      x <= f.x1 + 1 &&
      z >= f.z0 &&
      z <= f.z1 + 1;
    const z0 = orbita.zoom();
    if (dentro && !guardaFestival && Math.abs(z0 - zoomComeco) < 1e-6) {
      guardaFestival = true;
      orbita.definirZoom(Math.min(zoomComeco, ZOOM_PADRAO_TOQUE));
    } else if (guardaFestival && Math.abs(z0 - Math.min(zoomComeco, ZOOM_PADRAO_TOQUE)) > 1e-6) {
      // a criança mexeu na pinça: a distância é a dela
      guardaFestival = false;
    } else if (guardaFestival && !dentro) {
      guardaFestival = false;
      orbita.definirZoom(zoomComeco);
    }
  }
  function atualizarCameraVisao(dt: number): void {
    const agora = performance.now();
    guardarFestival(agora);
    cameraVisao.rotation.copyFrom(camera.rotation);
    // (spec 027, parte 2, t32: a lente inclinada do enquadrar acima da interface)
    if (inclinacaoLente && !estado.modoFoto?.ativo()) cameraVisao.rotation.x += inclinacaoLente;
    if (giroLente && !estado.modoFoto?.ativo()) cameraVisao.rotation.y += giroLente;
    if (estado.modoFoto?.ativo()) {
      cameraVisao.position.copyFrom(fotoPosRef());
      orbita.encaixar();
      // na foto o boneco aparece inteiro
      if (opacidadeAplicada !== 1) {
        opacidadeAplicada = 1;
        personagem.definirOpacidade(1);
      }
      return;
    }
    // andando sem mexer na câmera, ela volta devagar para trás do boneco (nunca enquanto a
    // criança arrasta, minera ou constrói, nem com movimento reduzido)
    const v = animador.vista();
    const yaw = recentrarCamera({
      dt,
      tempo: agora / 1000,
      mexeuEm: controle.mexeuEm,
      arrastando: arrastandoCamera,
      velocidade: velocidadeHoriz,
      yaw: camera.rotation.y,
      yawCorpo: animador.yaw(),
      permitido: recentrarLigado && !reduzirMovimento && v.golpe === null && v.colocar === null,
    });
    if (yaw !== camera.rotation.y) {
      controle.recentrar(yaw);
      cameraVisao.rotation.y = yaw;
    }
    const r = orbita.quadro({
      dt,
      olhos: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      yaw: camera.rotation.y,
      pitch: camera.rotation.x,
      bloqueia: bloqueiaCameraOrbita,
      bloqueiaPonto: bloqueiaPontoCamera,
    });
    cameraVisao.position.set(r.posicao.x, r.posicao.y, r.posicao.z);
    // spec 026 (parte 3): dentro da Casa anos 80 o campo de visão abre (a sala inteira na tela)
    cameraVisao.fov = camera.fov * (casaCena ? casaCena.abertura() : salaBaile ? salaBaile.abertura() : 1);
    // spec 032: na Vila Neon a criança nunca fica transparente; com a câmera espremida contra
    // uma parede (a barraca das camisetas logo atrás de quem compra na da Bia), ela sobe devagar e
    // olha de cima, por cima do que tapava (só quando a criança não está mexendo na câmera, e
    // nunca dentro da casa, que tem a câmera dela)
    if (estado.semTransparenciaDoBoneco && !casaCena?.dentro() && !passeio?.sentado()) {
      // (só perto das barracas, onde a criança fica de frente para o balcão; perto dos brinquedos
      // a câmera fica como sempre e a dica deles continua na tela)
      const espremida = r.desviando && r.distancia < 2.6 && !!estado.pertoDeComprar?.();
      apertoCamera = espremida ? apertoCamera + dt : Math.max(0, apertoCamera - dt);
      const quieta = !arrastandoCamera && performance.now() / 1000 - controle.mexeuEm > 1.2;
      if (apertoCamera > 0.35 && quieta && camera.rotation.x < PITCH_POR_CIMA)
        controle.apontar(
          camera.rotation.y,
          camera.rotation.x + Math.min(PITCH_POR_CIMA - camera.rotation.x, dt * 0.9),
          true,
        );
    }
    // perto demais: o boneco fica meio transparente (só troca quando o degrau muda). Spec 032: na
    // Vila Neon a criança nunca fica transparente (a câmera é que se afasta, logo acima)
    // (spec 027, parte 2: nos três lugares de dentro, no passeio da torre e no espelho mágico, a
    // criança fica inteira, nunca transparente: a câmera de lá é que fica longe o bastante)
    const op =
      estado.semTransparenciaDoBoneco || !!salaBaile?.dentro() || !!naTorreAgora() || salaBaile?.rostoNoEspelho() != null
      ? 1
      : Math.min(degrauOpacidade(r.opacidade), estado.limiteOpacidade ?? 1);
    if (op !== opacidadeAplicada) {
      opacidadeAplicada = op;
      personagem.definirOpacidade(op);
    }
  }
  Object.defineProperty(estado, 'slotAtivo', { get: () => hotbar.ativo, enumerable: true });
  barramento.ouvir('golpe', () => animador.evento('golpe'));
  // testes e capturas: dispara um movimento do boneco
  estado.animar = (e) => animador.evento(e);
  barramento.ouvir('colocacao', () => animador.evento('colocacao'));
  let slotNaMao = -1;
  let blocoNaMaoAtual = -1;
  let itemNaMaoAtual = '';
  /** Spec 032 (só fotos de teste): o corpo travado num rumo. */
  let yawTravado: number | null = null;
  /**
   * Spec 037: em primeira pessoa o corpo fica debaixo dos olhos, no rumo do olhar (nem ao
   * colocar nem ao comer ele vira, ou o ombro entrava na frente da câmera).
   */
  let yawPrimeiraPessoa: number | null = null;
  /** Spec 032: há quanto tempo (s) a câmera está espremida contra uma parede (na Vila). */
  let apertoCamera = 0;
  /**
   * Spec 032: comendo parada, o quanto o corpo fica de lado em relação à câmera (0 seria de
   * frente; o lado da mão da comida virado para a câmera).
   */
  const VIRA_COMENDO = -0.85;
  /** Spec 032: até onde a câmera espremida sobe (o pitch, olhando de cima). */
  const PITCH_POR_CIMA = 0.72;
  /** Giro extra do corpo (só para capturas). */
  let giroCorpo = 0;
  let luzJogador = 1;
  /** Para onde o corpo vira minerando ou construindo: o bloco da mira (ou o olhar). */
  function yawDaAcao(): number | null {
    const v = animador.vista();
    // spec 032: comendo parada, a criança vira de três quartos para a câmera (o rosto e as
    // mordidas à vista; de costas só se via a nuca); andando, fica como sempre. Só na tela: o
    // corpo que os amigos veem continua para onde ela olha, que é a pose de sempre
    if (v.golpe === null && v.colocar === null) {
      const t = controle.teclas;
      const parada =
        velocidadeHoriz < 0.15 &&
        !t.frente &&
        !t.tras &&
        !t.esquerda &&
        !t.direita &&
        !controle.jogador.voando &&
        !estado.modoFoto?.ativo();
      return performance.now() < comendoAte + 400 && parada
        ? camera.rotation.y + Math.PI + VIRA_COMENDO
        : null;
    }
    const j = controle.jogador;
    // o toque já soltou a mira: o corpo vira para o bloco tocado, não para o do centro
    const recente = alvoDoToque && performance.now() < alvoDoToque.ate ? alvoDoToque : null;
    const a = recente ?? alvoDoQuadro();
    if (a) {
      const dx = a.x + 0.5 - j.x;
      const dz = a.z + 0.5 - j.z;
      if (Math.hypot(dx, dz) > 0.45) return Math.atan2(dx, dz);
    }
    return camera.rotation.y;
  }
  function atualizarPersonagem(dt: number): void {
    const j = controle.jogador;
    // na tela de título (o panorama gira a câmera), o boneco fica de costas para ela: ao
    // começar a jogar, ele já está olhando para onde a criança olha
    if (document.body.classList.contains('tela-titulo')) animador.definirYaw(camera.rotation.y);
    // spec 026 (parte 2): sentado num brinquedo do parque, o corpo olha para onde a cadeira vai
    // (parte 3: no trilho da rampa de skate, o corpo olha para onde o skate vai)
    // (parte 3B: sentada no sofá da casa, o corpo olha para a TV)
    // (spec 027, parte 3: no trem, o corpo olha para onde o vagão vai)
    const cadeira =
      passeio?.lugar() ?? passeiosBaile?.lugar() ?? casaCena?.noTrilho() ?? casaCena?.noSofa() ?? null;
    if (cadeira) animador.definirYaw(cadeira.yaw);
    // (spec 027, parte 2: no passeio da torre, o corpo olha para onde o caminho vai)
    const torre = naTorreAgora();
    if (torre) animador.definirYaw(torre.yaw);
    // spec 032 (só fotos de teste): o corpo parado num rumo (a câmera livre dá a volta nele)
    if (yawTravado !== null) animador.definirYaw(yawTravado);
    // spec 027 (T11): no abraço do Bento, o corpo fica de frente para ele
    const yawAbraco = abracoBaile?.yawDe(voce) ?? null;
    if (yawAbraco !== null) animador.definirYaw(yawAbraco);
    // spec 027 (parte 2): no espelho mágico, o corpo fica de frente para ele (a câmera, o "reflexo",
    // vê o rosto)
    const yawEspelho = salaBaile?.rostoNoEspelho() ?? null;
    if (yawEspelho !== null) animador.definirYaw(yawEspelho);
    // (portão da parte 2: na festa do palco, parada, ela vira devagar de frente para a câmera da
    // festa, que olha o palco de frente: de costas, só se via a nuca dela)
    // (t32: e, ao provar a fantasia da arara, ela vira de frente para a câmera, que vem para perto)
    const yawFesta = velocidadeHoriz < 0.2 ? (salaBaile?.rostoNaProva() ?? salaBaile?.rostoNaFesta() ?? null) : null;
    if (yawFesta !== null) {
      const y0 = animador.yaw();
      const gira = Math.atan2(Math.sin(yawFesta - y0), Math.cos(yawFesta - y0));
      animador.definirYaw(y0 + gira * Math.min(1, dt * 5));
    }
    let pose = animador.atualizar(dt, {
      velocidadeHoriz,
      correndo: corrida,
      noChao: j.noChao,
      voando: !!j.voando,
      // movimento com vida (spec 015): o corpo vira para onde anda, solto da câmera
      vx: velX,
      vz: velZ,
      alvoYaw: cadeira || torre ? null : (yawAbraco ?? yawDaAcao()),
      // (no abraço a cabeça fica no rumo do corpo: virada para a câmera, entrava no Bento)
      olharYaw: yawAbraco ?? camera.rotation.y,
    });
    if (passeio) pose = passeio.pose(pose);
    // (spec 027, parte 3: no banco do trem; com um gesto da roda tocando, os braços são dele)
    if (passeiosBaile) pose = passeiosBaile.pose(pose, gestoDoAnimador(animador) !== null);
    // (acerto do dono: e as mãos onde seguram, o guidão, as cordas ou a beirada, fora do gesto)
    if (passeiosBaile) personagem.definirMaos?.(passeiosBaile.maos(gestoDoAnimador(animador) !== null));
    // (T34: no banco do trem, o tesouro da mão fica guardado e as asas, dobradas: o boneco cabe no
    // vagão e no túnel)
    if (passeiosBaile) personagem.definirGuardado?.(passeiosBaile.noLugar());
    if (casaCena) pose = casaCena.pose(pose);
    // (spec 027, parte 2: no escorregador da torre, sentada na calha)
    if (torre?.fase === 'desce') pose = aplicarJuntas(pose, JUNTAS_SOFA, 1);
    // (portão da parte 2: no show da banda, a criança toca o pandeiro na mão, sacudindo)
    // (4ª rodada: na altura do peito, abaixo do rosto; no alto, o pandeiro passava na frente dos
    // olhos como uma venda)
    const festaMao = festaNaTela?.tipo === 'show' && festaNaTela.quem.includes(voce) ? 'pandeiro' : null;
    if (festaMao) {
      const tt = performance.now() / 1000;
      pose = aplicarJuntas(pose, { bdX: -1.25 + 0.22 * Math.sin(tt * 9), bdZ: 0.35 + 0.12 * Math.sin(tt * 9 + 1) }, 1);
    }
    const foto = !!estado.modoFoto?.ativo();
    // no modo foto o corpo aparece quando a câmera livre se afasta dos olhos
    const longeDosOlhos = foto && Vector3.Distance(fotoPosRef(), camera.position) > 1.2;
    personagem.definirVisivel(foto ? longeDosOlhos : true);
    const blocoMao = hotbar.blocoAtivo();
    const pilhaMao = hotbar.pilhaAtiva();
    // (spec 027: a sacola de doces mostra quantos docinhos restam: a pilha também conta)
    const itemMao = festaMao
      ? `festa:${festaMao}`
      : `${pilhaMao?.item ?? ''}${pilhaMao?.item === SACOLA_DOCES ? `#${pilhaMao.qtd}` : ''}`;
    if (hotbar.ativo !== slotNaMao || blocoMao !== blocoNaMaoAtual || itemMao !== itemNaMaoAtual) {
      itemNaMaoAtual = itemMao;
      slotNaMao = hotbar.ativo;
      blocoNaMaoAtual = blocoMao;
      if (festaMao) personagem.definirNaMao(null, festaMao, 1);
      else personagem.definirNaMao(blocoMao || null, !blocoMao && pilhaMao ? pilhaMao.item : null, pilhaMao?.qtd);
    }
    personagem.aplicarPose(pose, {
      dt,
      // a cabeça do próprio boneco acompanha só um pouco o sobe e desce da câmera
      olhar: camera.rotation.x * 0.5,
      vista: animador.vista(),
    });
    if (yawPrimeiraPessoa !== null) animador.definirYaw(yawPrimeiraPessoa);
    personagem.posicionar(j.x, j.y, j.z, animador.yaw() + giroCorpo);
    // parte 3: na curva da rampa o boneco deita junto com a prancha
    personagem.raiz.rotation.x = -(casaCena?.noTrilho()?.inclina ?? 0) * 0.85;
    personagem.raiz.rotation.z = 0;
    // (spec 027, parte 3, acerto do dono: no balanço da festa, inclinada junto com ele, e as
    // cordas ficam paradas em volta dela)
    const inclinaBalanco = passeiosBaile?.inclina() ?? 0;
    if (inclinaBalanco) inclinarBoneco(personagem.raiz, animador.yaw() + giroCorpo, inclinaBalanco);
    // spec 039 (T05): sentada no sofá ou na cadeira, deitada na cama
    poseMovel.aplicar(personagem, meuAssento, 'eu');
    gestos?.atualizar(dt); // spec 015: balão do gesto
    // estimativa de luz no jogador: teto opaco acima = caverna (escurece braço e corpo)
    const ex = Math.floor(camera.position.x);
    const ey = Math.floor(camera.position.y);
    const ez = Math.floor(camera.position.z);
    // varre o teto só quando o jogador muda de bloco (ou a cada ~0,5 s, por edições)
    tetoContador++;
    if (ex !== tetoX || ey !== tetoY || ez !== tetoZ || tetoContador > 30) {
      tetoX = ex;
      tetoY = ey;
      tetoZ = ez;
      tetoContador = 0;
      tetoCoberto = false;
      for (let y = ey + 1; y < Math.min(ALTURA, ey + 48) && !tetoCoberto; y++) {
        if (obterBlocoDef(blocoEm(ex, y, ez))?.opaco) tetoCoberto = true;
      }
    }
    // (parte 3: dentro da Casa anos 80 a sala tem a luz do dia, como lá fora)
    const coberto = tetoCoberto && !casaCena?.dentro() && !salaBaile?.dentro();
    jogadorCoberto = coberto && ey < 55;
    const alvoLuz = coberto ? (ey < 55 ? 0.22 : 0.55) : 1;
    luzJogador += (alvoLuz - luzJogador) * Math.min(1, dt * 3);
    personagem.definirLuz(luzJogador * (0.45 + 0.55 * luzDia));
    // (spec 037: a mão da frente, no canto da tela, ganha um tico de luz de noite)
    bracoPP?.definirLuz(luzJogador * (0.45 + 0.55 * luzDia), Math.min(1, (1 - luzDia) / 0.62));
  }
  let tetoX = NaN;
  let tetoY = NaN;
  let tetoZ = NaN;
  let tetoContador = 0;
  let tetoCoberto = false;
  /** Spec 036 (T04): o provador da lojinha está vestindo a criança agora (ela não fica montada). */
  let provando = false;
  /**
   * Spec 036 (T04): o tesouro da mão guardado enquanto ela está montada (a varinha, o guarda-chuva,
   * a pipa). Ao descer, volta o que o perfil diz que ela veste (ou este, sem perfil).
   */
  let maoGuardada: string | undefined;
  estado.personagem = {
    opacidade: () => opacidadeAplicada,
    aparencia: () => ({ ...aparencia }),
    definir: (parcial) => {
      // spec 026: quem está de patins continua (a tela do personagem não sabe deles); a
      // fantasia Patinadora não calça mais sozinha (dono, 16 nov 2026: calçar é uma escolha, no
      // suporte do rinque); fora da Vila Neon os patins nunca vão (decisão 7 do dono)
      const dePatins = !!planoVila && !!aparencia.patins;
      const deSkate = !!planoVila && !!aparencia.skate;
      // spec 027 (T32): a vassoura também continua, e só vem do porta-vassouras
      const deVassoura = !!planoBaile && !!aparencia.vassoura;
      const montadaAntes = !!aparencia.montado;
      const antes = montadaAntes ? JSON.stringify(aparencia) : '';
      aparencia = normalizarAparencia({ ...aparencia, ...parcial });
      if (dePatins) aparencia.patins = true;
      else delete aparencia.patins;
      // (parte 3: o skate também continua, e nunca vem de outro lugar)
      if (deSkate && !dePatins) aparencia.skate = true;
      else delete aparencia.skate;
      if (deVassoura) {
        aparencia.vassoura = true;
        delete aparencia.montado;
      } else delete aparencia.vassoura;
      // spec 036: montada no brinquedo de andar continua (vestir em "Meus tesouros" não desmonta)
      aparencia = manterMontado(montadaAntes, aparencia);
      // T04: montada, o tesouro da mão fica guardado e volta quando ela descer
      aparencia = guardarMaoMontada(aparencia);
      // (o que ela já vestia, montada: nada a refazer nem a mandar)
      if (montadaAntes && aparencia.montado && JSON.stringify(aparencia) === antes) return;
      personagem.aplicarAparencia(aparencia);
      // os amigos no mesmo mundo passam a ver a aparência nova
      // spec 014: os desbloqueios (capacete e colete do canteiro) ficam no aparelho
      enviar({
        t: 'aparencia',
        aparencia: semDesbloqueios({ ...aparencia }) as Record<string, unknown>,
      });
    },
    visivel: () => ({ corpo: personagem.raiz.isEnabled() && !estado.modoFoto?.ativo() }),
    malhas: () => personagem.contarMalhas(),
    bichoPremium: () => personagem.bichoPremium?.() ?? null,
    efeitosPremium: () => efeitosPremium(scene).contar(),
    festaPremium: () => personagem.festaPremium?.(),
    provar: (premium, montada = false) => {
      // spec 036 (T04): no provador ela não fica montada de verdade (desce antes de o look de
      // provar entrar); T06: o brinquedo de andar se prova montada (só na tela dela)
      provando = premium !== null;
      if (provando) descerDoBrinquedo();
      // (spec 027, T32: provando um brinquedo de andar montada, a vassoura sai do look de provar)
      personagem.aplicarAparencia(
        premium === null
          ? aparencia
          : normalizarAparencia({
              ...aparencia,
              premium,
              montado: montada ? true : undefined,
              vassoura: montada ? undefined : aparencia.vassoura,
            }),
      );
    },
    vitrineBicho: (id, x = 0, y = 0, z = 0, yaw = 0) => {
      vitrine?.soltar();
      vitrineNo?.dispose();
      vitrine = null;
      vitrineNo = null;
      if (!id) return;
      vitrineNo = new TransformNode('vitrine-bicho', scene);
      vitrineNo.position.set(x, y, z);
      vitrineNo.rotation.y = yaw;
      vitrine = efeitosPremium(scene).registrar(vitrineNo, { bicho: id }, true);
    },
    malhasMao: () => personagem.contarMalhasMao(),
    pose: () => animador.pose(),
    maoBloco: () => hotbar.blocoAtivo() || null,
    corpo: () => animador.corpo(),
    nomeExibido: () => aparencia.nome || rotuloDoModelo(aparencia),
    girarCorpo: (rad: number) => {
      giroCorpo = rad;
    },
    desenho: () => {
      const ms = personagem.raiz.getChildMeshes(false).filter((m) => m.isEnabled());
      return {
        malhas: ms.length,
        transparentes: ms.filter((m) => m.material?.needAlphaBlendingForMesh(m)).length,
        menorVisibilidade: Math.min(1, ...ms.map((m) => m.visibility)),
      };
    },
  };
  Object.defineProperty(estado, 'alvo', { get: calcularAlvo, enumerable: true });

  function atualizarChunks(): void {
    enviarRemalhas();
    const cx = Math.floor(camera.position.x / TAM_X);
    const cz = Math.floor(camera.position.z / TAM_Z);
    // spec 026: na Vila Neon, o que está na frente da câmera chega antes (spec 027: na vila da
    // festa também: da praça, a abóbora gigante e as barracas primeiro)
    const desejados = chunksDesejados(
      cx,
      cz,
      raioChunks,
      planoVila || planoBaile
        ? { x: Math.sin(cameraVisao.rotation.y), z: Math.cos(cameraVisao.rotation.y) }
        : undefined,
    );
    const plano = planejar([...malhas.keys(), ...pedidos], desejados);
    for (const k of plano.descartar) {
      malhas.get(k)?.forEach((m) => {
        if (comSombra.delete(m)) sombraMudou = true;
        m.dispose();
      });
      malhas.delete(k);
      const [dcx, dcz] = k.split(',').map(Number);
      lampioes.soltar(dcx, dcz);
      moveis.soltar(dcx, dcz);
      pedidos.delete(k);
      prioritarios.delete(k);
    }
    for (const c of plano.carregar) {
      pedidos.add(chave(c.cx, c.cz));
      solicitar(c.cx, c.cz);
    }
    const queridos = new Set(desejados.map((c) => chave(c.cx, c.cz)));
    let aplicadas = 0;
    for (const item of fila.retirar(MAX_REMALHAS_POR_QUADRO)) {
      const r = item.dados;
      const k = chave(r.cx, r.cz);
      const atual = versoesPedidas.get(k) ?? 0;
      if (respostaObsoleta(r.versao, atual, !queridos.has(k))) {
        if (!queridos.has(k)) pedidos.delete(k);
        continue;
      }
      const foiEditado = prioritarios.delete(k);
      const inicio = performance.now();
      aplicar(r);
      liberarOcultos(k);
      aplicadas++;
      if (foiEditado) {
        estado.remalhasConcluidas = (estado.remalhasConcluidas ?? 0) + 1;
        estado.remalhaMs = performance.now() - inicio;
      }
    }
    estado.aplicadasNoUltimoQuadro = aplicadas;
    let ativas = 0;
    for (const lista of malhas.values()) ativas += lista.length;
    estado.malhasAtivas = ativas;
    atualizarSombras();
    estado.chunksCarregados = malhas.size;
    if (!estado.ready && pedidos.size === 0 && fila.tamanho === 0 && malhas.size > 0) {
      estado.ready = true;
      // spec 027 (parte 2): o núcleo fica sabendo da aparência guardada no aparelho já na entrada
      // (no servidor local ninguém mandava até a criança mudar algo: recarregada de Bruxinha, a
      // varinha e o cabide não sabiam da fantasia)
      enviarAparenciaDeAgora();
      // o mundo já abriu: só agora a música e as vozes do tema começam a baixar (nunca o
      // mundo espera)
      trilha.baixar();
      vozes.carregar();
      somVeiculos?.carregar();
      // ícones de brinquedo desenhados dos modelos 3D, poucos por quadro
      if (!pararIcones)
        pararIcones = gerarIconesBrinquedo(atlas, definirIconesBrinquedo, () => {
          estado.iconesProntos = true;
        });
    }
  }

  // Efeitos: nunca emissivos, fora do glow e não selecionáveis.
  function prepararEfeito(m: Mesh): void {
    m.isPickable = false;
    m.receiveShadows = false;
    glow.addExcludedMesh(m);
  }

  const rngFx = criarGerador(7);
  const pool = criarPoolParticulas(LIMITE_PARTICULAS);

  // ------------------------------------------------------------------ spec 036 (T04): montar
  /**
   * Os brinquedos de tema em que a criança pode estar (o "pode montar" olha todos): o parque da
   * Vila Neon (carrossel, roda-gigante, bate-bate, com o pulinho de sentar e de descer) e a casa
   * (o sofá e o trilho da rampa); os passeios da Noite das Fantasias (o trem, também na fila da
   * estação). Estar num deles também leva a vassoura para a mão (T32).
   */
  const brinquedosDeTema = criarBrinquedosDeTema();
  if (passeio) brinquedosDeTema.registrar('parque', () => !!passeio.sentado() || !!passeio.lugar());
  if (casaCena) brinquedosDeTema.registrar('casa', () => !!casaCena.lugar());
  if (passeiosBaile)
    brinquedosDeTema.registrar('passeios', () => !!passeiosBaile.sentado() || !!passeiosBaile.lugar());
  /** O que a cena sabe da criança agora, para o "pode montar". */
  function situacaoMontar(a: Aparencia = aparencia): SituacaoMontar {
    const j = controle.jogador;
    return {
      aparencia: a,
      brinquedos: brinquedosDeTema.agora(),
      dentroDeCasa: !!casaCena?.dentro(),
      nadando: !!j.naAgua,
      voando: !!j.voando,
      desmaiada: modo === 'sobrevivencia' && !!estado.sobrevivencia?.estado.morto,
      provador: provando,
      modoFoto: !!estado.modoFoto?.ativo(),
    };
  }
  /** A aparência de agora com o brinquedo `id` vestido (para perguntar antes de vestir). */
  const comBrinquedo = (id?: string): Aparencia =>
    id ? { ...aparencia, premium: { ...(aparencia.premium ?? {}), andar: id } } : aparencia;
  /** O que o perfil da criança diz que ela veste (a fonte de verdade da mão), ou null sem perfil. */
  const vestidosDoPerfil = () =>
    (globalThis as { __almaCrianca?: { perfil: { vestidos: Record<string, string | undefined> } } })
      .__almaCrianca?.perfil.vestidos ?? null;
  /** Montada, o tesouro da mão sai da aparência e fica guardado (volta ao descer). */
  function guardarMaoMontada(a: Aparencia): Aparencia {
    if (!a.montado || !a.premium?.mao) return a;
    maoGuardada = a.premium.mao;
    const { mao: _mao, ...premium } = a.premium;
    void _mao;
    return { ...a, premium };
  }
  /** O puf de montar e de descer: um anel de fumacinha clara em volta dos pés (e brilhinhos ao montar). */
  function pufDoBrinquedo(x: number, y: number, z: number, montou: boolean): void {
    const cores: [number, number, number][] = montou
      ? [
          [1, 1, 1],
          [0.85, 0.95, 1],
          [1, 0.9, 0.55],
        ]
      : [
          [0.96, 0.95, 0.93],
          [0.85, 0.84, 0.82],
        ];
    const n = montou ? 16 : 10;
    pool.emitir(
      Array.from({ length: n }, (_, i) => {
        const ang = (i / n) * Math.PI * 2 + rngFx() * 0.4;
        const v = montou ? 1.3 + rngFx() * 0.8 : 0.8 + rngFx() * 0.5;
        return {
          x: x + Math.cos(ang) * 0.35,
          y: y + 0.15,
          z: z + Math.sin(ang) * 0.35,
          vx: Math.cos(ang) * v,
          vy: 0.9 + rngFx() * 0.9,
          vz: Math.sin(ang) * v,
          cor: cores[i % cores.length],
          tipo: CONFETE,
        };
      }),
    );
  }
  function enviarAparenciaDeAgora(): void {
    enviar({ t: 'aparencia', aparencia: semDesbloqueios({ ...aparencia }) as Record<string, unknown> });
  }
  /** Avisa os testes e a interface (a roda) de que ela montou ou desceu. */
  function avisarMontar(): void {
    estado.montarTrocas = (estado.montarTrocas ?? 0) + 1;
    window.dispatchEvent(
      new CustomEvent('brumaluz:montar', { detail: { brinquedo: brinquedoMontado(aparencia) } }),
    );
  }
  /**
   * Monta no brinquedo de andar vestido: o brinquedo aparece embaixo dela na hora, com o puf e o
   * som dele. Não refaz o boneco (a não ser que ela segure um tesouro na mão, que se guarda). Com
   * `trocou` (vestiu outro brinquedo já montada), só o puf e o som do novo.
   */
  function montarNoBrinquedo(trocou = false): boolean {
    if (aparencia.montado && !trocou) return false;
    if (!aparencia.montado) {
      if (!podeMontar(situacaoMontar())) return false;
      const nova = guardarMaoMontada(normalizarAparencia({ ...aparencia, montado: true }));
      if (!nova.montado) return false;
      const refaz = JSON.stringify(nova.premium) !== JSON.stringify(aparencia.premium);
      aparencia = nova;
      if (!refaz && personagem.definirMontado) personagem.definirMontado(true);
      else personagem.aplicarAparencia(aparencia);
      enviarAparenciaDeAgora();
    }
    const j = controle.jogador;
    pufDoBrinquedo(j.x, j.y, j.z, true);
    somEfeito('puf', 0);
    const som = SOM_DO_BRINQUEDO[aparencia.premium?.andar ?? ''];
    if (som) setTimeout(() => somEfeito(som, 0), 90);
    avisarMontar();
    return true;
  }
  /** Desce do brinquedo: ele some num puf e o tesouro da mão volta. */
  function descerDoBrinquedo(): boolean {
    if (!aparencia.montado) return false;
    const vestidos = vestidosDoPerfil();
    const mao = vestidos ? vestidos.mao : maoGuardada;
    maoGuardada = undefined;
    const premium = mao && aparencia.premium ? { ...aparencia.premium, mao } : aparencia.premium;
    const nova = normalizarAparencia({ ...aparencia, premium });
    delete nova.montado;
    const refaz = JSON.stringify(nova.premium) !== JSON.stringify(aparencia.premium);
    aparencia = nova;
    if (!refaz && personagem.definirMontado) personagem.definirMontado(false);
    else personagem.aplicarAparencia(aparencia);
    enviarAparenciaDeAgora();
    const j = controle.jogador;
    pufDoBrinquedo(j.x, j.y, j.z, false);
    somEfeito('puf', 0);
    avisarMontar();
    return true;
  }
  if (estado.personagem) {
    estado.personagem.montar = (trocou) => montarNoBrinquedo(trocou);
    estado.personagem.descer = () => descerDoBrinquedo();
    estado.personagem.podeMontar = (id) => podeMontar(situacaoMontar(comBrinquedo(id)));
    estado.personagem.motivoSemMontar = (id) => motivoSemMontar(situacaoMontar(comBrinquedo(id)));
    estado.personagem.montado = () => brinquedoMontado(aparencia);
  }
  estado.montadoNoDesenho = () => personagem.montado?.() ?? false;
  // os amigos que montam e descem também fazem o puf (sem som: o som é de quem monta)
  outrosJogadores.definirAoMontar((x, y, z, montou) => pufDoBrinquedo(x, y, z, montou));
  /**
   * Descer sozinho: montada e não pode mais (sentou no carrossel, entrou na casa, caiu na água,
   * voou), ela desce na hora, pela ação dela (antes de o núcleo responder: os amigos nunca veem o
   * brinquedo no carrossel). Uma vez por quadro, só com ela montada.
   */
  function conferirMontada(): void {
    if (aparencia.montado && precisaDescer(situacaoMontar())) descerDoBrinquedo();
  }
  /**
   * Spec 036 (T07): os sons dos tesouros enquanto ela brinca (as rodinhas, o pedal, a hélice, as
   * bolhas, o foguete, as gotinhas e a pipa), só dela, pela velocidade de verdade no chão. Calados
   * no modo foto e com uma tela por cima.
   */
  const relogiosItens: RelogiosSomItens = {};
  let posSomItens: [number, number] | null = null;
  function quadroSonsItens(dt: number): void {
    const j = controle.jogador;
    const anda = posSomItens && dt > 0 ? Math.hypot(j.x - posSomItens[0], j.z - posSomItens[1]) / dt : 0;
    posSomItens = [j.x, j.z];
    const sons = quadroSomItens(
      relogiosItens,
      {
        premium: aparencia.premium,
        montado: !!aparencia.montado,
        // (um teleporte não vira corrida: a velocidade de verdade não passa disto)
        anda: Math.min(anda, 12),
        noChao: !!j.noChao,
        ativa: !estado.modoFoto?.ativo() && !document.body.dataset.overlay,
      },
      dt,
    );
    for (const ev of sons) somEfeito(ev, 0);
  }
  // efeitos de brinquedo (spec 012): cada vaga tem uma pecinha de plástico com pino (lasca
  // do bloco) e um confete achatado; acende a que o tipo da partícula pede
  const pecasParticulas: { peca: Mesh; pino: Mesh; confete: Mesh; gota: Mesh }[] = [];
  const matsParticulas: StandardMaterial[] = [];
  for (let i = 0; i < pool.capacidade; i++) {
    const mat = new StandardMaterial(`particula-mat-${i}`, scene);
    mat.specularColor = new Color3(0.3, 0.3, 0.3);
    mat.specularPower = 40;
    mat.emissiveColor = Color3.Black();
    mat.ambientColor = Color3.White();
    const peca = caixaArredondada(`particula-${i}`, scene, 0.14, 0.09, 0.14, 0.03, mat, 2);
    const pino = cilindro(`particula-pino-${i}`, scene, 0.035, 0.035, 0.035, mat);
    pino.parent = peca;
    pino.position.y = 0.06;
    const confete = caixaArredondada(
      `particula-confete-${i}`,
      scene,
      0.1,
      0.012,
      0.065,
      0.005,
      mat,
      1,
    );
    // gotinha: bolinha de água (respingo e chuva)
    const gota = esfera(`particula-gota-${i}`, scene, 0.055, mat, [1, 1.25, 1]);
    for (const m of [peca, pino, confete, gota]) {
      m.setEnabled(false);
      prepararEfeito(m);
    }
    pecasParticulas.push({ peca, pino, confete, gota });
    matsParticulas.push(mat);
  }

  const texRachaduras: StandardMaterial[] = [];
  for (let e = 1; e <= ESTAGIOS_RACHADURA; e++) {
    const pixels = new Uint8Array(gerarTexturaRachadura(e, SEMENTE_PADRAO).buffer);
    const tex = RawTexture.CreateRGBATexture(
      pixels,
      TAM_RACHADURA,
      TAM_RACHADURA,
      scene,
      true,
      false,
      Texture.TRILINEAR_SAMPLINGMODE,
    );
    tex.hasAlpha = true;
    const mat = new StandardMaterial(`rachadura-${e}`, scene);
    mat.diffuseTexture = tex;
    mat.useAlphaFromDiffuseTexture = true;
    mat.emissiveColor = Color3.Black();
    mat.specularColor = Color3.Black();
    mat.backFaceCulling = true;
    texRachaduras.push(mat);
  }
  const caixaRachadura = MeshBuilder.CreateBox(
    'rachadura',
    { size: 1 + FOLGA_RACHADURA * 2 },
    scene,
  );
  caixaRachadura.setEnabled(false);
  prepararEfeito(caixaRachadura);
  let estagioRachaduraAtual = 0;
  /** Para o gerador de ícones de brinquedo (se a cena fechar antes do fim). */
  let pararIcones: (() => void) | null = null;

  const matPulso = new StandardMaterial('pulso', scene);
  matPulso.diffuseColor = new Color3(0.8, 0.8, 0.85);
  matPulso.emissiveColor = Color3.Black();
  matPulso.specularColor = Color3.Black();
  const caixaPulso = MeshBuilder.CreateBox('pulso', { size: 1 }, scene);
  caixaPulso.material = matPulso;
  caixaPulso.setEnabled(false);
  prepararEfeito(caixaPulso);
  let tempoPulso = DURACAO_PULSO;

  function aplicarPlano<K extends 'golpe' | 'quebra' | 'colocacao'>(
    nome: K,
    dados: { x: number; y: number; z: number; bloco: number },
  ): void {
    const plano = planejarEfeito(nome, dados as never, rngFx);
    const lista = plano.particulas.map((p) => ({
      ...p,
      cor: p.cor.map((c) => c / 255) as [number, number, number],
    }));
    pool.emitir(lista);
    if (plano.pulso) {
      caixaPulso.position.set(dados.x + 0.5, dados.y + 0.5, dados.z + 0.5);
      tempoPulso = 0;
    }
  }
  const coracoes = criarCoracoes(scene, prepararEfeito);
  estado.coracoes = () => coracoes.vivos;
  // spec 032: a refeição (as três mordidas, as migalhas, o som e os corações) da criança e dos
  // amigos
  const refeicoes = criarRefeicoes(scene, {
    som: (ev, onde, meu) => {
      const j = controle.jogador;
      // (spec 040: a refeição de um amigo soa de onde ele está)
      if (meu) somEfeito(ev, 60);
      else if (Math.hypot(onde.x - j.x, onde.z - j.z) < 10)
        somEfeito(ev, 60, { x: onde.x, y: onde.y, z: onde.z });
    },
    coracoes: (x, y, z, n) => coracoes.soltar(x, y, z, n),
    brilho: (x, y, z) =>
      pool.emitir(
        Array.from({ length: 6 }, (_, i) => {
          const ang = (i / 6) * Math.PI * 2;
          return {
            x,
            y,
            z,
            vx: Math.cos(ang) * 0.8,
            vy: 1.2 + rngFx() * 0.6,
            vz: Math.sin(ang) * 0.8,
            cor: [1, 0.86, 0.36] as [number, number, number],
            tipo: CONFETE,
          };
        }),
      ),
    preparar: prepararEfeito,
  });
  outrosJogadores.definirRefeicao(
    (p, item) => {
      if (item) refeicoes.comecar(p, item, false);
    },
    (p) => refeicoes.parar(p),
  );
  estado.refeicao = () => refeicoes.estado(personagem);
  estado.refeicaoDoAmigo = (id) => {
    const p = outrosJogadores.personagemDe(id);
    return p ? refeicoes.estado(p) : null;
  };
  barramento.ouvir('golpe', (d) => aplicarPlano('golpe', d));
  barramento.ouvir('quebra', (d) => aplicarPlano('quebra', d));
  /** Confete de folhinhas (e grãos dourados) ao colher a planta madura. */
  function festaDaColheita(x: number, y: number, z: number): void {
    const cores: [number, number, number][] = [
      [0.42, 0.72, 0.25],
      [0.55, 0.82, 0.3],
      [0.3, 0.6, 0.2],
      [0.95, 0.8, 0.3],
    ];
    pool.emitir(
      Array.from({ length: 16 }, (_, i) => {
        const ang = (i / 16) * Math.PI * 2 + rngFx() * 0.5;
        const v = 1.2 + rngFx() * 1.4;
        return {
          x: x + 0.5,
          y: y + 0.5,
          z: z + 0.5,
          vx: Math.cos(ang) * v,
          vy: 2.5 + rngFx() * 2,
          vz: Math.sin(ang) * v,
          cor: cores[i % cores.length],
          tipo: CONFETE,
        };
      }),
    );
  }
  /** Brilhinho dourado subindo quando a planta fica madura perto do jogador. */
  /**
   * Muitos pés amadurecem no mesmo passo numa lavoura grande: um som de brilho a cada
   * 0,4 s no máximo (antes eram dezenas de sons por cima uns dos outros) e até 12 brilhos
   * nesse intervalo (cada pé o seu, até o teto).
   */
  const brilhosMadura = { janela: -Infinity, som: false, brilhos: 0 };
  function brilhoDeMadura(x: number, y: number, z: number): void {
    const d = Math.hypot(x + 0.5 - camera.position.x, z + 0.5 - camera.position.z);
    if (d > 24) return;
    const agora = performance.now();
    if (agora - brilhosMadura.janela >= 400) {
      brilhosMadura.janela = agora;
      brilhosMadura.som = false;
      brilhosMadura.brilhos = 0;
    }
    if (brilhosMadura.brilhos >= 12) return;
    brilhosMadura.brilhos++;
    pool.emitir(
      Array.from({ length: 8 }, () => ({
        x: x + 0.2 + rngFx() * 0.6,
        y: y + 0.6 + rngFx() * 0.4,
        z: z + 0.2 + rngFx() * 0.6,
        vx: (rngFx() - 0.5) * 0.4,
        vy: 1 + rngFx() * 0.8,
        vz: (rngFx() - 0.5) * 0.4,
        cor: [1, 0.88, 0.35] as [number, number, number],
        tipo: CONFETE,
      })),
    );
    if (d < 12 && !brilhosMadura.som) {
      brilhosMadura.som = true;
      tocarSom(motorAudio, 'coleta');
    }
  }
  barramento.ouvir('quebra', (d) => {
    // colher não continua cavando: segurar depois da planta não leva a terra arada junto
    if (ehLavoura(d.bloco)) minerador.soltar();
    if (madura(d.bloco)) {
      festaDaColheita(d.x, d.y, d.z);
      tocarSom(motorAudio, 'coleta');
    }
  });
  // quebrar meia porta leva a outra metade
  const replicaItens = cliente.itens;
  const renderItens = criarRenderItens(scene, atlas, textura, iconeDoItem, (m) =>
    glow.addExcludedMesh(m),
  );
  let coletaAcumulada = new Map<string, number>();
  let timerColeta: ReturnType<typeof setTimeout> | null = null;
  function coletou(item: string, qtd: number): void {
    coletaAcumulada.set(item, (coletaAcumulada.get(item) ?? 0) + qtd);
    tocarSom(motorAudio, 'coleta');
    window.dispatchEvent(new CustomEvent('brumaluz:coletou', { detail: { item, qtd } }));
    if (timerColeta) clearTimeout(timerColeta);
    timerColeta = setTimeout(() => {
      for (const [it, q] of coletaAcumulada) {
        window.dispatchEvent(
          new CustomEvent('brumaluz:toast', { detail: `+${q} ${obterItem(it)?.nome ?? it}` }),
        );
      }
      coletaAcumulada = new Map();
    }, 350);
  }
  function atualizarItens(dt: number, tempo: number): void {
    replicaItens.atualizar(dt);
    renderItens.atualizar(replicaItens.lista, tempo);
    estado.itensSoltos = replicaItens.lista.length;
  }
  estado.soltarItem = (item, qtd, x, y, z, dur) =>
    enviar({ t: 'soltar', itens: [{ item, qtd, dur }], x, y, z });
  estado.jogarItem = (item, qtd, dur, slot) => {
    if (!(qtd > 0)) return;
    const j = controle.jogador;
    enviar({
      t: 'soltar',
      itens: [{ item, qtd, ...(dur !== undefined ? { dur } : {}) }],
      x: j.x,
      y: j.y + 1.2,
      z: j.z,
      // para onde o boneco olha (na terceira pessoa o corpo é solto da câmera)
      jogar: { yaw: animador.yaw(), ...(slot !== undefined ? { slot } : {}) },
    });
    tocarSom(motorAudio, 'troca');
  };
  estado.itensNoChao = () =>
    replicaItens.lista.map((i) => ({ item: i.item, qtd: i.qtd, x: i.x, y: i.y, z: i.z }));
  barramento.ouvir('colocacao', (d) => aplicarPlano('colocacao', d));

  /**
   * Bloco provisório: aparece no mesmo quadro do clique (o worker leva alguns quadros
   * para refazer a malha). Usa o material do mundo, assenta de 85% a 100% e some quando
   * a malha definitiva do chunk chega.
   */
  const DURACAO_ASSENTAR = 0.14;
  const provisorios: { malha: Mesh; k: string; t: number; pronto: boolean }[] = [];
  const FACES_PROVISORIO: FaceBloco[] = ['frente', 'lado', 'lado', 'lado', 'topo', 'base'];
  const TONS_PROVISORIO = [0.85, 0.85, 0.85, 0.85, 1, 0.6];
  function blocoProvisorio(x: number, y: number, z: number, bloco: number): void {
    const def = obterBlocoDef(bloco);
    if (!def || def.planta || def.forma || def.liquido) return; // só cubos inteiros
    const faceUV = FACES_PROVISORIO.map((f) => {
      const uv = atlas.uvDaFace(bloco, f) ?? atlas.uvDoBloco(bloco);
      return uv ? new Vector4(uv.u0, uv.v1, uv.u1, uv.v0) : new Vector4(0, 0, 1, 1);
    });
    const m = MeshBuilder.CreateBox(
      'provisorio',
      {
        size: 1.002,
        faceUV,
        faceColors: TONS_PROVISORIO.map((t) => new Color4(t, t, t, 1)),
      },
      scene,
    );
    // luz estimada: céu aberto acima = dia pleno; coberto = penumbra (dura poucos quadros)
    const ceu = ceuAberto(x, y + 1, z) ? 1 : jogadorCoberto ? 0.15 : 0.55;
    const n = m.getTotalVertices();
    const luz = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) luz[i * 2] = ceu;
    m.setVerticesData('luz', luz, false, 2);
    m.hasVertexAlpha = false;
    m.material = matSolido;
    m.position.set(x + 0.5, y + 0.5, z + 0.5);
    m.scaling.setAll(0.85);
    m.isPickable = false;
    glow.addExcludedMesh(m);
    provisorios.push({
      malha: m,
      k: chave(Math.floor(x / TAM_X), Math.floor(z / TAM_Z)),
      t: 0,
      pronto: false,
    });
  }
  barramento.ouvir('colocacao', (d) => blocoProvisorio(d.x, d.y, d.z, d.bloco));
  function atualizarProvisorios(dt: number): void {
    for (let i = provisorios.length - 1; i >= 0; i--) {
      const p = provisorios[i];
      p.t += dt;
      const f = Math.min(1, p.t / DURACAO_ASSENTAR);
      // ease-out com leve passada do tamanho final
      const e = 1 - (1 - f) * (1 - f);
      p.malha.scaling.setAll(0.85 + 0.15 * e + Math.sin(f * Math.PI) * 0.03);
      if ((p.pronto && f >= 1) || p.t > 3) {
        p.malha.dispose();
        provisorios.splice(i, 1);
      }
    }
  }

  // rodinhas de onda na superfície (entrar na água, gota de chuva caindo)
  const matRoda = new StandardMaterial('roda-agua', scene);
  matRoda.disableLighting = true;
  matRoda.emissiveColor = new Color3(0.95, 0.98, 1);
  matRoda.alpha = 0.8;
  const rodas: { m: Mesh; t: number; tam: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const m = MeshBuilder.CreateTorus(
      `roda-agua-${i}`,
      { diameter: 1, thickness: 0.07, tessellation: 28 },
      scene,
    );
    m.material = matRoda.clone(`roda-agua-mat-${i}`);
    m.scaling.y = 0.25;
    m.setEnabled(false);
    prepararEfeito(m);
    rodas.push({ m, t: 1, tam: 1 });
  }
  let proximaRoda = 0;
  function soltarRoda(x: number, y: number, z: number, tam = 1): void {
    const r = rodas[proximaRoda++ % rodas.length];
    r.m.position.set(x, y + 0.02, z);
    r.t = 0;
    r.tam = tam;
    r.m.setEnabled(true);
  }
  /** Respingo de gotinhas redondas e uma roda de ondinhas onde o boneco cai na água. */
  function respingo(x: number, y: number, z: number, forca: number): void {
    const n = Math.round(6 + forca * 8);
    const lista = [];
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + rngFx() * 0.6;
      const v = 0.8 + rngFx() * 1.2 * forca;
      lista.push({
        x: x + Math.cos(ang) * 0.25,
        y: y + 0.05,
        z: z + Math.sin(ang) * 0.25,
        vx: Math.cos(ang) * v,
        vy: 2.4 + rngFx() * 2.2 * forca,
        vz: Math.sin(ang) * v,
        cor: [0.62, 0.86, 1] as [number, number, number],
        tipo: GOTA,
      });
    }
    pool.emitir(lista);
    soltarRoda(x, y, z, 1 + forca * 0.6);
    if (forca > 0.5) setTimeout(() => soltarRoda(x, y, z, 0.7), 180);
  }
  /** Intensidade da chuva que respinga agora (0 sem chuva). */
  let chuvaRespingos = 0;
  let acumuloRespingo = 0;
  function respingosDeChuva(dt: number): void {
    if (chuvaRespingos <= 0.02) return;
    acumuloRespingo += dt * chuvaRespingos * 28;
    const j = controle.jogador;
    while (acumuloRespingo >= 1) {
      acumuloRespingo -= 1;
      const x = j.x + (rngFx() - 0.5) * 18;
      const z = j.z + (rngFx() - 0.5) * 18;
      const fx = Math.floor(x);
      const fz = Math.floor(z);
      let y = Math.floor(j.y) + 12;
      const fim = Math.floor(j.y) - 10;
      while (y > fim && blocoEm(fx, y, fz) === Bloco.AR) y--;
      if (y <= fim) continue;
      const b = blocoEm(fx, y, fz);
      if (b === Bloco.AGUA) soltarRoda(x, y + 0.875, z, 0.38);
      else if (obterBlocoDef(b)?.solido)
        pool.emitir(
          [0, 1].map((k) => ({
            x,
            y: y + 1.02,
            z,
            vx: (k ? 1 : -1) * (0.3 + rngFx() * 0.4),
            vy: 1.4 + rngFx() * 0.6,
            vz: (rngFx() - 0.5) * 0.6,
            cor: [0.7, 0.86, 1] as [number, number, number],
            tipo: GOTA,
          })),
        );
    }
  }
  let pesNaAgua = false;
  let pingando = 0;
  function atualizarAguaDoBoneco(dt: number): void {
    const j = controle.jogador;
    const fx = Math.floor(j.x);
    const fz = Math.floor(j.z);
    const fy = Math.floor(j.y + 0.05);
    const agora = blocoEm(fx, fy, fz) === Bloco.AGUA;
    if (agora !== pesNaAgua) {
      // altura da superfície: sobe até achar o topo da água
      let sy = fy;
      while (sy < fy + 4 && blocoEm(fx, sy + 1, fz) === Bloco.AGUA) sy++;
      const superficie = sy + (blocoEm(fx, sy + 1, fz) === Bloco.AGUA ? 1 : 0.875);
      if (agora) respingo(j.x, superficie, j.z, Math.min(1, Math.abs(j.vy) / 10));
      else pingando = 0.9;
      pesNaAgua = agora;
    }
    // ao sair, o boneco pinga por um instante
    if (pingando > 0) {
      pingando -= dt;
      if (rngFx() < dt * 14)
        pool.emitir([
          {
            x: j.x + (rngFx() - 0.5) * 0.4,
            y: j.y + 0.6 + rngFx() * 0.6,
            z: j.z + (rngFx() - 0.5) * 0.4,
            vx: 0,
            vy: -0.5,
            vz: 0,
            cor: [0.62, 0.86, 1],
            tipo: GOTA,
          },
        ]);
    }
  }
  estado.respingo = (x, y, z, forca = 1) => respingo(x, y, z, forca);
  estado.missaoToque = {
    encher(x, y, z) {
      const c = listaFantasmas.find((q) => q.x === x && q.y === y && q.z === z);
      return !!c && encherFantasma(c);
    },
    alimentar(id) {
      const c = criaturaPorId(id);
      if (!c) return false;
      // a comida da mão: a casinha que tem a comida do bicho vira a da mão
      let slot = -1;
      for (let i = 0; i < 9 && slot < 0; i++)
        if (comeEsse(c.tipo, inventario.obter(i)?.item)) slot = i;
      if (slot < 0) return false;
      if (slot !== hotbar.ativo) estado.selecionarSlot?.(slot);
      tocarSom(motorAudio, 'comer');
      enviarTelemetria(true);
      enviar({ t: 'alimentar', criatura: id, slot });
      return true;
    },
  };

  function atualizarEfeitos(dt: number): void {
    atualizarAguaDoBoneco(dt);
    respingosDeChuva(dt);
    for (const r of rodas) {
      if (r.t >= 1) continue;
      r.t = Math.min(1, r.t + dt / 0.9);
      const e = (0.25 + r.t * 1.35) * r.tam;
      r.m.scaling.set(e, 0.25, e);
      (r.m.material as StandardMaterial).alpha = 0.8 * (1 - r.t) * (1 - r.t);
      if (r.t >= 1) r.m.setEnabled(false);
    }
    pool.atualizar(dt, (x, y, z) => !!obterBlocoDef(blocoEm(x, y, z))?.solido);
    coracoes.atualizar(dt);
    abracoBaile?.atualizar(dt);
    refeicoes.atualizar(dt);
    comprasVila?.atualizar(dt);
    comprasBaile?.atualizar(dt);
    floresVarinha?.atualizar(dt);
    const vivas = pool.vivas();
    for (let i = 0; i < pecasParticulas.length; i++) {
      const { peca, pino, confete, gota } = pecasParticulas[i];
      if (i >= vivas) {
        if (peca.isEnabled()) peca.setEnabled(false);
        if (confete.isEnabled()) confete.setEnabled(false);
        if (gota.isEnabled()) gota.setEnabled(false);
        continue;
      }
      const tipo = pool.tipos[i];
      const ehConfete = tipo === CONFETE;
      const ehGota = tipo === GOTA;
      const m = ehGota ? gota : ehConfete ? confete : peca;
      for (const outra of [peca, confete, gota])
        if (outra !== m && outra.isEnabled()) outra.setEnabled(false);
      if (!m.isEnabled()) m.setEnabled(true);
      if (!pino.isEnabled()) pino.setEnabled(true);
      matsParticulas[i].alpha = ehGota ? 0.75 : 1;
      m.position.set(pool.posicoes[i * 3], pool.posicoes[i * 3 + 1], pool.posicoes[i * 3 + 2]);
      const idade = pool.idades[i];
      const sem = pool.sementes[i] * Math.PI * 2;
      if (ehGota) {
        m.rotation.set(0, 0, 0);
      } else if (ehConfete) {
        // confete rodopia e balança enquanto plana
        m.rotation.set(
          Math.sin(idade * 9 + sem) * 1.3,
          idade * 4 + sem,
          Math.cos(idade * 7 + sem) * 1.1,
        );
      } else {
        // pecinha capota no ar e assenta
        m.rotation.set(sem + idade * (5 + sem), sem * 0.7, idade * 3);
      }
      // encolhe no fim da vida em vez de sumir de repente
      const vida = idade / vidaDe(pool.tipos[i]);
      m.scaling.setAll(vida < 0.6 ? 1 : Math.max(0.05, 1 - (vida - 0.6) / 0.4));
      // plástico colorido com piso de luz (como o boneco); escurece na caverna e à noite
      const lp = luzJogador * (0.45 + 0.55 * luzDia);
      const r = pool.cores[i * 3];
      const g = pool.cores[i * 3 + 1];
      const b = pool.cores[i * 3 + 2];
      matsParticulas[i].diffuseColor.set(r * lp * 0.78, g * lp * 0.78, b * lp * 0.78);
      matsParticulas[i].emissiveColor.set(r * lp * 0.36, g * lp * 0.36, b * lp * 0.36);
    }
    estado.fx = { particulas: vivas };

    const est = minerador.estado;
    const r = estadoRachadura(est.chaveAtual, minerador.progresso);
    if (r.visivel && est.chaveAtual) {
      const [x, y, z] = est.chaveAtual.split(',').map(Number);
      // a rachadura veste a forma real do bloco (laje, tocha, planta), não um cubo flutuando
      const c = caixaVisual(x, y, z);
      caixaRachadura.position.set(
        x + (c[0] + c[3]) / 2,
        y + (c[1] + c[4]) / 2,
        z + (c[2] + c[5]) / 2,
      );
      caixaRachadura.scaling.set(c[3] - c[0], c[4] - c[1], c[5] - c[2]);
      if (r.estagio !== estagioRachaduraAtual) {
        caixaRachadura.material = texRachaduras[r.estagio - 1];
      }
    }
    estagioRachaduraAtual = r.estagio;
    caixaRachadura.setEnabled(r.visivel);
    estado.rachadura = r;

    tempoPulso += dt;
    const ativo = tempoPulso < DURACAO_PULSO;
    caixaPulso.setEnabled(ativo);
    if (ativo) {
      caixaPulso.scaling.setAll(escalaPulso(tempoPulso));
      matPulso.alpha = opacidadePulso(tempoPulso) * 0.35;
    }
  }
  estado.fx = { particulas: 0 };
  estado.rachadura = { visivel: false, estagio: 0 };

  let contorno: Mesh | null = null;
  let chaveContorno = '';
  /** Caixa visível do bloco (união das caixas de laje, escada, tocha; planta mais estreita). */
  function caixaVisual(x: number, y: number, z: number): CaixaLocal {
    const b = blocoEm(x, y, z);
    const def = obterBlocoDef(b);
    if (!def) return CUBO;
    if (def.planta) return [0.18, 0, 0.18, 0.82, 0.85, 0.82];
    // spec 039b (portão visual): o móvel ganha o contorno inteiro (todas as células, a partir da
    // célula mirada), e não só a parte tocada (na TV de 2 × 2, o cubo pegava metade do rack)
    const m = ehMovel(b) ? movelEm(leitorMoveis, x, y, z) : null;
    if (m) {
      const u = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (const q of m.celulas) {
        const cs = caixasDoBloco(b, edicoes.obterMeta(q.x, q.y, q.z), () => false);
        const lista = cs && cs.length ? cs : [CUBO];
        const o = [q.x - x, q.y - y, q.z - z];
        for (const c of lista)
          for (let i = 0; i < 3; i++) {
            u[i] = Math.min(u[i], c[i] + o[i]);
            u[i + 3] = Math.max(u[i + 3], c[i + 3] + o[i]);
          }
      }
      return u as unknown as CaixaLocal;
    }
    const caixas = caixasDoBloco(b, edicoes.obterMeta(x, y, z), (dd) => {
      const [dx, dz] = vetorDirecao(dd);
      return cercaConecta(blocoEm(x + dx, y, z + dz));
    });
    if (!caixas || caixas.length === 0) return CUBO;
    const u = [1, 1, 1, 0, 0, 0];
    for (const c of caixas) {
      for (let i = 0; i < 3; i++) u[i] = Math.min(u[i], c[i]);
      for (let i = 3; i < 6; i++) u[i] = Math.max(u[i], c[i]);
    }
    return u as unknown as CaixaLocal;
  }

  const matDestaque = new StandardMaterial('destaque-mat', scene);
  matDestaque.disableLighting = true;
  matDestaque.emissiveColor = new Color3(...COR_DESTAQUE)
    .scale(0.35)
    .add(new Color3(0.65, 0.65, 0.65));
  matDestaque.alpha = 0.17;
  matDestaque.backFaceCulling = true;
  /**
   * No toque o contorno só aparece com o dedo na tela: mais forte (o dobro) e mais claro,
   * para a criança pequena ver na hora qual peça o dedo pegou.
   */
  const matDestaqueDedo = new StandardMaterial('destaque-dedo-mat', scene);
  matDestaqueDedo.disableLighting = true;
  matDestaqueDedo.emissiveColor = new Color3(...COR_DESTAQUE)
    .scale(0.55)
    .add(new Color3(0.5, 0.5, 0.5));
  matDestaqueDedo.alpha = 0.36;
  matDestaqueDedo.backFaceCulling = true;
  /**
   * Spec 016: o bloco que não quebra ganha um contorno de mel (quente, nada de vermelho de
   * "erro") e o cadeadinho; a criança entende antes de bater.
   */
  const COR_TRANCADO = new Color3(1, 0.74, 0.3);
  const matTrancado = new StandardMaterial('destaque-trancado-mat', scene);
  matTrancado.disableLighting = true;
  matTrancado.emissiveColor = COR_TRANCADO.scale(0.75).add(new Color3(0.2, 0.2, 0.2));
  matTrancado.alpha = 0.22;
  matTrancado.backFaceCulling = true;
  const matTrancadoDedo = new StandardMaterial('destaque-dedo-trancado-mat', scene);
  matTrancadoDedo.disableLighting = true;
  matTrancadoDedo.emissiveColor = COR_TRANCADO.scale(0.85).add(new Color3(0.15, 0.15, 0.15));
  matTrancadoDedo.alpha = 0.4;
  matTrancadoDedo.backFaceCulling = true;
  const cadeado = criarCadeado();
  estado.cadeado = { visivel: false, x: 0, y: 0 };
  estado.protecaoNaMira = () => protecaoNaMira();
  /**
   * O cadeado aparece no que não quebra e também não se usa (a porta da vila abre: com
   * cadeado ela parecia trancada). O baú e a fornalha que não abrem ganham cadeado.
   */
  function trancadoNaMira(a: { x: number; y: number; z: number }): boolean {
    if (!protecaoNaMira()) return false;
    const b = blocoEm(a.x, a.y, a.z);
    if (ehConteiner(b)) return recusaConteiner(regra, voce, a.x, a.y, a.z) !== null;
    return !INTERATIVOS.has(b);
  }
  const pontoCadeado = new Vector3();
  /** Onde o cadeado vai na tela: ao lado da mira, ou em cima do bloco que o dedo pegou. */
  function posicionarCadeado(a: { x: number; y: number; z: number }, toque: boolean): void {
    let px: number;
    let py: number;
    if (toque) {
      const w = engine.getRenderWidth();
      const h = engine.getRenderHeight();
      pontoCadeado.set(a.x + 0.5, a.y + 1.2, a.z + 0.5);
      const p = Vector3.Project(
        pontoCadeado,
        Matrix.IdentityReadOnly,
        scene.getTransformMatrix(),
        cameraVisao.viewport.toGlobal(w, h),
      );
      const r = canvas.getBoundingClientRect();
      px = r.left + (p.x * r.width) / w;
      py = r.top + (p.y * r.height) / h;
    } else {
      px = window.innerWidth / 2 + 17;
      py = window.innerHeight / 2 - 15;
    }
    cadeado.mostrar(px, py);
    estado.cadeado = { visivel: true, x: px, y: py };
  }
  /**
   * Spec 027, parte 2 (t32): dentro da casa da Vovó, da loja e do castelinho e no palco da festa
   * não se constrói: lá, a mira não marca bloco (a casca clara ficava perto da mira, em cima da
   * criança, no computador), só o que se usa (o sofá, o baú).
   */
  function semDestaqueAqui(a: { x: number; y: number; z: number }): boolean {
    if (!planoBaile) return false;
    const pl = planoBaile.pontos.palco;
    const noPalco = a.x >= pl.x0 - 2 && a.x <= pl.x1 + 2 && a.z >= pl.z0 - 2 && a.z <= pl.z1 + 2 && a.y >= pl.y - 2;
    if (!noPalco && !salaBaile?.dentro()) return false;
    const b = blocoEm(a.x, a.y, a.z);
    return !INTERATIVOS.has(b) && !ehConteiner(b);
  }
  let alvoDestacado: { x: number; y: number; z: number } | null = null;
  const d0 = (a: { x: number; y: number; z: number } | null) =>
    a ? { x: a.x, y: a.y, z: a.z } : null;
  estado.destaque = () => alvoDestacado;
  /** Spec 039b (testes): a caixa do contorno da mira agora, a partir da célula mirada. */
  estado.caixaDoDestaque = () => {
    const a = alvoDestacado;
    return a ? [...caixaVisual(a.x, a.y, a.z)] : null;
  };
  function atualizarDestaque(): void {
    // no modo foto a mira não marca bloco (a foto sai limpa); no toque só o dedo marca: sem
    // dedo na tela, nada de contorno no bloco do centro (a criança toca onde quer, e o
    // contorno no meio fazia parecer que o toque ia para lá)
    const toqueAtivo = document.body.classList.contains('toque-ativo');
    const semMarca = !!estado.modoFoto?.ativo() || (pontoToque === null && toqueAtivo);
    let alvo = semMarca ? null : alvoDoQuadro();
    if (alvo && semDestaqueAqui(alvo)) alvo = null;
    alvoDestacado = d0(alvo);
    const d = estadoDestaque(alvo, alvo ? caixaVisual(alvo.x, alvo.y, alvo.z) : CUBO);
    if (d.chave !== chaveContorno) {
      contorno?.dispose();
      contorno = null;
      chaveContorno = d.chave;
      if (d.visivel && alvo) {
        // contorno de brinquedo: uma casca arredondada clara e translúcida em volta do bloco
        // (como a peça escolhida brilhando), em vez das linhas finas de um pixel
        const c = caixaVisual(alvo.x, alvo.y, alvo.z);
        const folga = 0.035;
        const w = c[3] - c[0] + folga * 2;
        const h = c[4] - c[1] + folga * 2;
        const p = c[5] - c[2] + folga * 2;
        const l = caixaArredondada(
          'destaque',
          scene,
          w,
          h,
          p,
          Math.min(0.16, Math.min(w, h, p) * 0.3),
          toqueAtivo ? matDestaqueDedo : matDestaque,
          3,
        );
        l.position.set(
          alvo.x + (c[0] + c[3]) / 2,
          alvo.y + (c[1] + c[4]) / 2,
          alvo.z + (c[2] + c[5]) / 2,
        );
        l.isPickable = false;
        l.receiveShadows = false;
        l.renderingGroupId = 0;
        glow.addExcludedMesh(l);
        contorno = l;
      }
    }
    // no computador o cadeado só aparece logo depois de tentar (o clique no que não quebra):
    // só mirar não mostra nada (o dono: o cadeado ficava o tempo todo no meio da tela, na vila
    // inteira). No toque o dedo na tela já é a tentativa.
    const tentouAgora = performance.now() - protecaoEm < CADEADO_DEPOIS_DO_CLIQUE_MS;
    const trancado =
      !!alvo && contorno !== null && (toqueAtivo || tentouAgora) && trancadoNaMira(alvo);
    if (contorno)
      contorno.material = toqueAtivo
        ? trancado
          ? matTrancadoDedo
          : matDestaqueDedo
        : trancado
          ? matTrancado
          : matDestaque;
    if (trancado) posicionarCadeado(alvo!, toqueAtivo);
    else if (cadeado.visivel) {
      cadeado.esconder();
      estado.cadeado = { visivel: false, x: 0, y: 0 };
    }
    estado.destaqueVisivel = contorno !== null;
  }

  // Áudio: o contexto só nasce no primeiro gesto do jogador.
  // o toque em "Entrar" (jogar com amigos) já preparou o som: o motor usa o mesmo contexto
  const motorAudio = criarMotorAudio(
    () => (contextoPreparado() ?? new AudioContext()) as unknown as ContextoAudio,
  );
  ligarAudio(barramento, motorAudio, { calarRecusa: () => performance.now() - protecaoEm < 60 });
  // spec 040: o abrigo de quem ouve. Dentro de casa, o som de fora chega abafado. Só o som usa
  // (não é regra do jogo): mede pelos blocos que o aparelho já tem, quando o boneco muda de
  // bloco ou quando um chunk da área muda, e soma os lugares prontos do plano (D1)
  const leitorAbrigo = criarLeitorAbrigo({
    tem: (cx, cz) => provedor.tem(cx, cz),
    obter: (cx, cz) => provedor.obter(cx, cz),
    mapaDoChunk: (cx, cz) => edicoes.mapaDoChunk?.(cx, cz),
  });
  let lotesDoAbrigo: { x: number; z: number; lotes: readonly Lote[] } | null = null;
  const abrigoSom = criarAbrigo({
    leitor: leitorAbrigo.ler,
    antesDeMedir: leitorAbrigo.novaMedida,
    versaoDoChunk: (cx, cz) => edicoes.versaoDoChunk(cx, cz),
    tem: (cx, cz) => provedor.tem(cx, cz),
    pronto: lugaresProntos({
      baile: planoBaile,
      casa: planoVila?.pontos.casa ?? null,
      // (os lotes perto só são refeitos depois de andar um pouco)
      lotes: (x, z) => {
        if (!lotesDoAbrigo || Math.hypot(x - lotesDoAbrigo.x, z - lotesDoAbrigo.z) > 16)
          lotesDoAbrigo = { x, z, lotes: povoadosPerto(x, z, 120, semente).flatMap((p) => p.lotes) };
        return lotesDoAbrigo.lotes;
      },
    }),
  });
  let abrigoMedidas = -1;
  let abrigoEstado: EstadoAbrigo = 'fora';
  /** Cada quadro, depois da física: mede (só apoiado) e avisa o motor quando a medida muda. */
  function atualizarAbrigoSom(): void {
    const j = controle.jogador;
    // levado por um brinquedo, montado ou de skate: o abrigo esquece (de fora, transparente)
    const levado = levadaPorBrinquedo() || !!aparencia.montado || !!aparencia.skate;
    if (levado) {
      if (abrigoSom.ultima || abrigoSom.estado !== 'fora') abrigoSom.zerar();
    } else abrigoSom.quadro(j, j.noChao || !!j.naAgua || noAssento?.fase === 'sentado');
    // (o motor só revê as vozes quando a medida mudou: nada por quadro além do `atualizar`)
    if (abrigoSom.medidas !== abrigoMedidas || abrigoSom.estado !== abrigoEstado) {
      abrigoMedidas = abrigoSom.medidas;
      abrigoEstado = abrigoSom.estado;
      motorAudio.definirAbrigo(abrigoEstado, abrigoSom.dentro);
    }
    motorAudio.atualizar(performance.now() / 1000);
  }
  estado.abrigo = () => ({
    estado: abrigoSom.estado,
    colunas: abrigoSom.ultima?.colunas ?? 0,
    leituras: abrigoSom.ultima?.leituras ?? 0,
    medidas: abrigoSom.medidas,
    alvo: motorAudio.alvoAbrigo(),
  });
  // spec 019: vozes gravadas dos bichos e dos moradores, o baque do golpe e o "puf" da derrota.
  // O pacote do tema desce em segundo plano depois que o mundo abriu (nunca segura o mundo);
  // até chegar, ou se não vier, fica a voz sintetizada de antes.
  const sonsTocados: string[] = [];
  /** Spec 019 (T05): os sons novos (ações, mundo, gestos, interface), com espera entre dois iguais. */
  const ultimoEfeito = new Map<EventoSom, number>();
  /** `lugar` (spec 040): de onde vem (o trovão, o amigo); sem ele, o da própria criança. */
  function somEfeito(ev: EventoSom, esperaMs = 120, lugar?: LugarSom): void {
    const t = performance.now();
    if (t - (ultimoEfeito.get(ev) ?? -Infinity) < esperaMs) return;
    ultimoEfeito.set(ev, t);
    tocarSom(motorAudio, ev, 'pedra', lugar);
  }
  /** Spec 040: o registro guarda o lado do som que passou pelo caminho de fora (`@fora`). */
  const ladoNoRegistro = (lugar: LugarSom | undefined) =>
    lugar !== undefined && motorAudio.ladoDe(lugar) === 'fora' ? '@fora' : '';
  if (ehTesteDeTela())
    observarSons((ev, lugar) => {
      // (spec 040: e o trovão, para o teste ver que ele vem de fora)
      if (!SONS_NOVOS_019.includes(ev) && ev !== 'trovao') return;
      sonsTocados.push(`efeito:${ev}${ladoNoRegistro(lugar)}`);
      if (sonsTocados.length > 300) sonsTocados.shift();
    });
  // a interface pede o som pela janela (ela não conhece o motor)
  window.addEventListener(EVENTO_SOM_INTERFACE, (ev) => {
    const som = (ev as CustomEvent<unknown>).detail;
    if (ehSomInterface(som)) somEfeito(som, som === 'conquista' ? 900 : 120);
  });
  // spec 030: os sininhos do guia da missão (a trilha, chegou, o ✓), pelo motor do jogo
  window.addEventListener(EVENTO_SOM_GUIA, (ev) => {
    const som = (ev as CustomEvent<unknown>).detail;
    if (!ehSomGuia(som)) return;
    tocarSomGuia(motorAudio, som);
    if (ehTesteDeTela()) {
      sonsTocados.push(`guia:${som}`);
      if (sonsTocados.length > 300) sonsTocados.shift();
    }
  });
  // o gesto do próprio jogador (spec 015) ganha o som dele
  window.addEventListener('brumaluz:gesto', (ev) => {
    const g = (ev as CustomEvent<unknown>).detail;
    if (typeof g === 'string' && g in SOM_DO_GESTO)
      somEfeito(SOM_DO_GESTO[g as keyof typeof SOM_DO_GESTO], 300);
  });
  const vozes = criarVozesGravadas({
    motor: motorAudio,
    tema: temaDoSom(temaAtual.id),
    base: import.meta.env.BASE_URL ?? '/',
    reserva: {
      bicho: (slot, m) => temaAtual.vozes[slot]?.[m === 'ai' ? 'susto' : m],
      morador: (m) => {
        const v = povoadoDoTema().vozes;
        return m === 'cumprimento' ? v.contente : m === 'surpresa' ? v.susto : v[m];
      },
      // sem o pacote: o baque abafado de sempre (nunca o vidro), do mesmo lugar
      golpe: (lugar) => void tocarSom(motorAudio, 'golpe', 'terra', lugar),
    },
    // só nos testes de tela: o que tocou, para conferir sem ouvir (e o lado, spec 040)
    aoTocar: ehTesteDeTela()
      ? (id, lugar) => {
          sonsTocados.push(`${id}${ladoNoRegistro(lugar)}`);
          if (sonsTocados.length > 300) sonsTocados.shift();
        }
      : undefined,
  });
  /** Spec 014 (T09): os sons do canteiro gravados no pacote da cidade (a sintetizada é a reserva). */
  const somObraGravado: TocadorObra = (chave, volume, reserva, indice, lugar) =>
    vozes.extra('obra', chave, { volume, indice, reserva, lugar });
  // spec 027 (T21): os sons da festa e o ambiente de cada lugar, do pacote de vozes do tema (sem o
  // pacote, a reserva de antes: a risadinha sintetizada da fantasminha, o "plim" e o brilho)
  if (planoBaile) {
    const sb = criarSomBaile({
      zonas: planoBaile.zonas,
      extra: (secao, chave, volume, grupo, indice, lugar) => {
        if (!vozes.temExtra(secao, chave)) return false;
        vozes.extra(secao, chave, { volume, grupo, indice, lugar });
        return true;
      },
      // parte 2 (T31): o ambiente de dentro vale pela sala onde a criança está (o poço da torre é
      // do castelinho)
      dentro: (x, z) => dentroDoBaile(planoBaile, x, controle.jogador.y, z)?.lugar ?? null,
      reserva: (som, v, lugar) => {
        if (som === 'risadinha')
          vozes.bicho('espectro', 'contente', { volume: v * 0.6, quem: 'lulu', lugar });
        // (parte 2: sem o pacote, a arara faz o "plim" de antes; o órgão e o escorregador calam,
        // em vez de um som fora da nota)
        else if (som === 'arara') tocarSomInterface('plim');
        else if (som === 'orgao' || som === 'escorregador' || som === 'apito') return;
        else somEfeito(som === 'campainha' || som === 'abobora' ? 'coleta' : 'brilho', 80, lugar);
      },
      natureza: () => configAtual?.volumeAmbiente ?? 0.8,
      rng: criarGerador(0x5027),
      aoTocar: ehTesteDeTela()
        ? (id) => {
            sonsTocados.push(id);
            if (sonsTocados.length > 300) sonsTocados.shift();
          }
        : undefined,
    });
    somBaile = sb;
    estado.somBaile = () => sb.info();
    estado.tocarFesta = (som, onde, indice) => sb.tocar(som, onde, ouvinteFesta(), 1, indice);
  }
  /** O bicho que a criança golpeou por último (o golpe dela soa mesmo um pouco longe). */
  const meuAlvo = { id: -1, em: -Infinity };
  const MEU_GOLPE_MS = 3000;
  const marcarMeuAlvo = (id: number) => {
    meuAlvo.id = id;
    meuAlvo.em = performance.now();
  };
  // as vozes baixam quando o mundo fica pronto (estado.ready), junto com a música
  // saiu do mundo: solta o pacote e as fatias (voltou pelo histórico: a página recarrega
  // inteira, em ligarSaida, e as vozes baixam de novo quando o mundo fica pronto)
  window.addEventListener('pagehide', () => vozes.liberar());
  // uma música por vez (019): a trilha do bairro cala com o show ou as caixas (somVila) e com o
  // realejo do carrossel (somParque); vale quem pede mais
  let calarDaVila = 0;
  let calarDoParque = 0;
  let calarDaCasa = 0;
  let calarDosMoveis = 0;
  let calarDosPasseios = 0;
  const calarTrilha = () =>
    ambiente?.definirCalar(
      Math.max(calarDaVila, calarDoParque, calarDaCasa, calarDosMoveis, calarDosPasseios),
    );
  // spec 027 (parte 3, T37): os sons dos passeios da festa, feitos na hora (nada no pacote): o
  // realejo do carrossel de morcegos, o rangido do balanço; e a hora do apito do trem (o som é o
  // do pacote, pelo somBaile)
  if (planoBaile) {
    const pp = planoBaile.passeios;
    const sp = criarSomPasseiosFesta({
      motor: motorAudio,
      carrossel: { x: pp.carrossel.x, z: pp.carrossel.z },
      balanco: { x: pp.balanco.x, z: pp.balanco.z },
      musica: () => configAtual?.volumeMusica ?? 0.6,
      aoCalarTrilha: (f) => {
        calarDosPasseios = f;
        calarTrilha();
      },
      apitar: () => {
        const vez = cliente.baile.estado?.pa?.tr;
        if (vez === undefined) return;
        const loco = carroDoTrem(pp.trem, 0, vez, vez);
        somBaile?.tocar('apito', { x: loco.x, z: loco.z }, ouvinteFesta());
      },
      aoTocar: ehTesteDeTela()
        ? (id) => {
            sonsTocados.push(`passeio:${id}`);
            if (sonsTocados.length > 300) sonsTocados.shift();
          }
        : undefined,
    });
    somPasseios = sp;
    window.addEventListener('pagehide', () => sp.liberar());
    estado.somPasseios = () => sp.info();
  }
  // ------------------------------------------------------------ spec 039b (T04): os sons dos móveis
  // a musiquinha do som (só os dois mais perto tocam, do ponto em que o núcleo diz); a TV que liga,
  // o fogão cozinhando, a porta da geladeira e o comer junto (um som de móvel por vez, perto)
  const somMoveis = criarSomMoveis({
    motor: motorAudio,
    musica: () => configAtual?.volumeMusica ?? 0.6,
    aoCalarTrilha: (f) => {
      calarDosMoveis = f;
      calarTrilha();
    },
  });
  window.addEventListener('pagehide', () => somMoveis.liberar());
  estado.somMoveis = () => somMoveis.info();
  let versaoLigadosVista = -1;
  /** Testes: quantos pratos esta tela viu na mesa. */
  let pratosVistos = 0;
  estado.pratosVistos = () => pratosVistos;
  estado.ligados = () => cliente.ligados.lista;
  /** A TV de cada âncora e o desenho que passava (para o som de ligar só na troca). */
  let tvsVistas = new Map<string, number>();
  let proximaPanela = 0;
  function quadroSomMoveis(): void {
    const l = cliente.ligados;
    const eu = controle.jogador;
    somMoveis.quadro(eu, l.relogio, l.lista as SomLigado[]);
    if (l.versao !== versaoLigadosVista) {
      versaoLigadosVista = l.versao;
      const agora = new Map<string, number>();
      for (const e of l.lista) {
        if (e.tipo !== 'tv') continue;
        const k = `${e.x},${e.y},${e.z}`;
        agora.set(k, e.desde);
        // ligou, ou passou para o próximo desenho: o "tic" e o brilho (perto)
        if (tvsVistas.get(k) !== e.desde && maisPertos(l.lista, 'tv', eu).includes(e))
          somMovel('tvLiga', e.x, e.z);
      }
      tvsVistas = agora;
    }
    // a panelinha cozinhando perto: umas bolhinhas de tempos em tempos
    const t = performance.now();
    if (t >= proximaPanela) {
      proximaPanela = t + 2600;
      const fogao = l.lista.find(
        (e) => e.tipo === 'fogao' && Math.hypot(e.x + 0.5 - eu.x, e.z + 0.5 - eu.z) < 6,
      );
      if (fogao) somMovel('fogao', fogao.x, fogao.z);
    }
  }
  window.addEventListener('brumaluz:somMovel', (ev) => {
    const d = (ev as CustomEvent<{ som?: unknown; x?: unknown; z?: unknown }>).detail;
    if (d?.som === 'geladeira' && typeof d.x === 'number' && typeof d.z === 'number')
      somMovel('geladeira', d.x, d.z);
  });
  // spec 026 (parte 2): os sons do parque, feitos na hora (nada no pacote): o realejo que cresce
  // perto do carrossel, o "tum", as risadas, o sininho da pipoca e o zumbido das lâmpadas
  if (planoVila) {
    somParque = criarSomParque({
      motor: motorAudio,
      parque: planoVila.pontos.parque,
      volumes: () => ({
        musica: configAtual?.volumeMusica ?? 0.6,
        natureza: configAtual?.volumeAmbiente ?? 0.8,
      }),
      aoCalarTrilha: (f) => {
        calarDoParque = f;
        calarTrilha();
      },
    });
    const sp = somParque;
    window.addEventListener('pagehide', () => sp.liberar());
    estado.somParque = () => sp.info();
    // etapa B: os sons da rua e das missões do parque (também feitos na hora), perto da Rua
    // anos 80 e do parque
    const sr = criarSomRua({
      motor: motorAudio,
      pontos: [
        { x: planoVila.pontos.rua.fitas[0], z: planoVila.pontos.rua.fitas[2] },
        { x: planoVila.pontos.rua.balcao[0], z: planoVila.pontos.rua.balcao[2] },
        { x: planoVila.pontos.parque.carrossel.x, z: planoVila.pontos.parque.carrossel.z },
      ],
    });
    somRua = sr;
    window.addEventListener('pagehide', () => sr.liberar());
    estado.somRua = () => sr.info();
    // parte 3: a TV, o disco e os brinquedos da Casa anos 80 e o "clac" da rampa (feitos na hora;
    // os laços da sala abafados do lado de fora da casa)
    const pc = planoVila.pontos.casa;
    const sc = criarSomCasa({
      motor: motorAudio,
      tv: { x: pc.tv[0], z: pc.tv[2] },
      discos: { x: pc.discos[0], z: pc.discos[2] },
      pista: { x: planoVila.pontos.skate.rampa.x, z: planoVila.pontos.skate.rampa.z },
      musica: () => configAtual?.volumeMusica ?? 0.6,
      aoCalarTrilha: (f) => {
        calarDaCasa = f;
        calarTrilha();
      },
    });
    somCasa = sc;
    window.addEventListener('pagehide', () => sc.liberar());
    estado.somCasa = () => sc.info();
  }
  // spec 026 (T18/T19): o som do show, dos brinquedos e das zonas da Vila Neon (o pacote só baixa
  // neste mundo, depois de ele abrir). Fica aqui, e não junto do showVila, porque precisa do motor.
  const somVila = planoVila
    ? criarSomVila({
        motor: motorAudio,
        plano: planoVila,
        base: import.meta.env.BASE_URL ?? '/',
        volumes: () => ({
          musica: configAtual?.volumeMusica ?? 0.6,
          natureza: configAtual?.volumeAmbiente ?? 0.8,
        }),
        aoCalarTrilha: (f) => {
          calarDaVila = f;
          calarTrilha();
        },
        aoCalarNatureza: (f) => ambiente?.definirCalarNatureza(f),
        gradeTrilha: () => {
          const m = trilha.info().motor;
          return m ? { t0: m.t0, compasso: m.compasso } : null;
        },
      })
    : null;
  if (somVila) {
    window.addEventListener('pagehide', () => somVila.liberar());
    window.addEventListener(EVENTO_BRINQUEDO_VILA, (ev) => {
      const p = (ev as CustomEvent<unknown>).detail;
      if (ehPedidoBrinquedoVila(p)) somVila.tocarBrinquedo(p.qual, p.i);
    });
    estado.somVila = () => somVila.info();
    estado.tocarBrinquedoVila = (q, i) => somVila.tocarBrinquedo(q, i);
  }
  if (brinquedosVila)
    estado.vilaBrinquedo = (q, i) => {
      brinquedosVila.tocar(q, i);
      somVila?.tocarBrinquedo(q, i);
    };
  /** Spec 026: o ladrilho da pista onde o pé pisou por último e o caminho andado de patins. */
  let ladrilhoPisado = '';
  let rodouPatins = 0;
  let ultPosPatins: [number, number] | null = null;
  function quadroPistaVila(): void {
    if (!brinquedosVila) return;
    const j = controle.jogador;
    const naPista = j.noChao && pistaDosPatins(j.x, j.z);
    if (!naPista) {
      ladrilhoPisado = '';
      // fora da pista, de patins, as rodinhas rolam mais de vez em quando (a calçada é áspera)
      if (aparencia.patins && j.noChao) {
        if (ultPosPatins) rodouPatins += Math.hypot(j.x - ultPosPatins[0], j.z - ultPosPatins[1]);
        ultPosPatins = [j.x, j.z];
        if (rodouPatins >= 2.6) {
          rodouPatins = 0;
          somVila?.tocarBrinquedo('rodinhas');
        }
      } else ultPosPatins = null;
      return;
    }
    // o ladrilho novo acende (com o plim subindo a escala)
    const k = `${Math.floor(j.x)},${Math.floor(j.z)}`;
    if (k !== ladrilhoPisado) {
      if (ladrilhoPisado) {
        brinquedosVila.pisar(j.x, Math.floor(j.y - 0.05) + 1, j.z);
        somVila?.tocarBrinquedo('ladrilho');
      }
      ladrilhoPisado = k;
    }
    // de patins, as rodinhas rolam (um rolar a cada um bloco e meio andado)
    if (aparencia.patins) {
      if (ultPosPatins) rodouPatins += Math.hypot(j.x - ultPosPatins[0], j.z - ultPosPatins[1]);
      ultPosPatins = [j.x, j.z];
      if (rodouPatins >= 1.5) {
        rodouPatins = 0;
        somVila?.tocarBrinquedo('rodinhas');
      }
    }
  }
  if (ehTesteDeTela()) {
    estado.sonsTocados = () => sonsTocados.slice();
    estado.atacarCriatura = (id) => {
      enviarTelemetria(true);
      marcarMeuAlvo(id);
      enviar({ t: 'atacar', criatura: id, slot: hotbar.ativo });
    };
    estado.gravarSom = (segundos) =>
      new Promise((ok) => {
        const ctx = motorAudio.contexto as unknown as AudioContext | null;
        const saida = motorAudio.saidaFinal as unknown as AudioNode | null;
        if (!ctx || !saida) return ok(null);
        const n = Math.ceil(segundos * ctx.sampleRate);
        const l = new Int16Array(n);
        const r = new Int16Array(n);
        let i = 0;
        const proc = ctx.createScriptProcessor(4096, 2, 2);
        const zero = ctx.createGain();
        zero.gain.value = 0;
        const q = (x: number) => Math.max(-32768, Math.min(32767, Math.round(x * 32767)));
        const b64 = (a: Int16Array) => {
          const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
          let t = '';
          for (let k = 0; k < u.length; k += 0x8000)
            t += String.fromCharCode(...u.subarray(k, k + 0x8000));
          return btoa(t);
        };
        let fim = n;
        // spec 026 (vídeos das missões): parar antes do fim (o que foi gravado até ali)
        estado.pararSom = () => {
          fim = Math.min(fim, i);
        };
        proc.onaudioprocess = (ev) => {
          const a = ev.inputBuffer.getChannelData(0);
          const b = ev.inputBuffer.getChannelData(ev.inputBuffer.numberOfChannels > 1 ? 1 : 0);
          for (let k = 0; k < a.length && i < fim; k++, i++) {
            l[i] = q(a[k]);
            r[i] = q(b[k]);
          }
          if (i >= fim) {
            proc.onaudioprocess = null;
            saida.disconnect(proc);
            proc.disconnect();
            ok({ taxa: ctx.sampleRate, l: b64(l.subarray(0, fim)), r: b64(r.subarray(0, fim)) });
          }
        };
        saida.connect(proc);
        proc.connect(zero);
        zero.connect(ctx.destination);
      });
    estado.vozesGravadas = () => ({
      pronto: vozes.pronto,
      falhou: vozes.falhou,
      decodificadas: vozes.decodificadas,
    });
    // (spec 042: a régua das vozes foi para a página das réguas, src/audio/paginaRegua.ts)
    // spec 040 (T08): a régua da chuva dentro de casa, também à parte
    estado.reguaChuva = async () => (await import('../audio/reguaChuva')).medirReguaChuva();
  }
  /** O morador da conversa aberta e quantas trocas ela já teve (obrigado e depois contente). */
  let moradorDaTroca = 0;
  let trocasNaVisita = 0;
  /** Voz do bicho (gravada, ou a sintetizada enquanto o pacote não chegou). */
  const vozBicho = (
    c: { id: number; tipo: TipoSer; x: number; y: number; z: number },
    momento: MomentoBicho,
    volume = 1,
  ) => {
    // spec 040: o bicho soa de onde está (o do quintal abafa com a criança dentro de casa)
    if (c.tipo !== 'morador')
      vozes.bicho(c.tipo, momento, { volume, quem: c.id, lugar: lugarDoBicho(c) });
  };
  /** Voz do morador no gênero dele (conjunto A do esboço). */
  const vozMorador = (
    c:
      | {
          id: number;
          x: number;
          y: number;
          z: number;
          morador?: { povoado: string; n: number; profissao: Profissao };
        }
      | undefined,
    momento: MomentoMorador,
    volume = 1,
    tom = 1,
  ) => {
    const g: GeneroVoz =
      c?.morador && generoDoMorador(c.morador.povoado, c.morador.n, c.morador.profissao) === 'm'
        ? 'masculino'
        : 'feminino';
    vozes.morador(g, momento, { volume, quem: c?.id ?? 'morador', tom, lugar: lugarDoBicho(c) });
  };
  const detector = criarDetectorMovimento();
  let ambiente: Ambiente | null = null;
  let perigoPerto = false;
  let fotoPosRef: () => Vector3 = () => camera.position;
  let quadroFotoRef: ((dt: number) => void) | null = null;
  let quadroConstrucao: ((tempo: number) => void) | null = null;
  let quadroCriaturas: ((dt: number, tempo: number) => void) | null = null;
  let cameraSubmersa = false;
  let quadroSobrevivencia: ((dt: number) => void) | null = null;
  const sobrevivenciaMorto = () => !!estado.sobrevivencia?.estado.morto;
  /** Renascer pedido e o teletransporte para a cama ainda não chegou (até 3 s). */
  let renascerPedidoEm = -1;
  let fisicaRodou = true;
  const esperandoRenascer = () =>
    renascerPedidoEm >= 0 && performance.now() - renascerPedidoEm < 3000;
  let configAtual: Config | null = null;
  manterAudioDesbloqueado(document, motorAudio);
  let somLigado = false;
  const ligarSom = {
    ativar: async () => {
      if (somLigado) return;
      await motorAudio.ativar();
      if (motorAudio.estado !== 'ativo' || somLigado) return;
      somLigado = true;
      tocarSom(motorAudio, 'entrada');
      aquecerAmostras(motorAudio, GRUPOS_MATERIAL);
      ambiente = iniciarAmbiente(motorAudio);
      // spec 014 (T09): os sons gravados da rua (só os temas que têm: a Cidade Grande)
      ambiente.definirSonsDaRua((som, volume) => {
        if (!vozes.temExtra('ambiente', som)) return false;
        vozes.extra('ambiente', som, { volume, grupo: 'ambiente', lugar: lugarDaRuaGravada() });
        return true;
      });
      if (configAtual)
        ambiente.definirVolumes(configAtual.volumeMusica, configAtual.volumeAmbiente);
      trilha.ligar(ambiente);
    },
  };
  ativarNoPrimeiroGesto(document, ligarSom);
  // entrou por "Entrar" com o som já destravado: liga sem esperar outro toque
  if (contextoPreparado()) void ligarSom.ativar().catch(() => undefined);
  /** A música se ouve? Calada ("Música" ou "Geral" em 0, ou mudo), nem baixa nem toca. */
  const atualizarMusicaAudivel = () =>
    trilha.definirAudivel(
      !motorAudio.mudo &&
        (!configAtual || (configAtual.volumeMusica > 0 && configAtual.volumeGeral > 0)),
    );
  window.addEventListener('keydown', (e) => {
    if (teclaParaMudo(e.code) && !e.repeat) {
      motorAudio.alternarMudo();
      atualizarMusicaAudivel();
    }
  });
  Object.defineProperty(estado, 'audio', {
    get: () => ({
      estado: motorAudio.estado,
      vozes: motorAudio.vozes,
      mudo: motorAudio.mudo,
      ambiente: ambiente !== null,
    }),
    enumerable: true,
  });
  if (ehTesteDeTela())
    estado.trilha = {
      info: () => trilha.info(),
      forcar: (p) => trilha.forcar(p),
      abrirTudo: () => trilha.abrirTudo(),
      // (spec 042: a régua da trilha foi para a página das réguas, src/audio/paginaRegua.ts)
    };
  let ultimoX = controle.jogador.x;
  let ultimoZ = controle.jogador.z;
  let somAgua: EstadoSomAgua = { ...SOM_AGUA_INICIAL };
  function atualizarSomMovimento(dt: number): void {
    const j = controle.jogador;
    // spec 026 (parte 2): levado pela cadeira de um brinquedo do parque não é andar (sem passos,
    // sem o corpo virar, sem a câmera voltar sozinha para trás dele)
    // (spec 027, parte 2: na torre, subindo a escada ela anda; no escorregador, vai levada)
    const levado = levadaPorBrinquedo() || !!casaCena?.lugar() || naTorreAgora()?.fase === 'desce';
    const vel = !levado && dt > 0 ? Math.hypot(j.x - ultimoX, j.z - ultimoZ) / dt : 0;
    velocidadeHoriz = vel;
    velX = !levado && dt > 0 ? (j.x - ultimoX) / dt : 0;
    velZ = !levado && dt > 0 ? (j.z - ultimoZ) / dt : 0;
    // teleporte não é andar
    if (vel > 40) velX = velZ = 0;
    corrida = vel > (VEL_ANDAR + VEL_CORRER) / 2;
    ultimoX = j.x;
    ultimoZ = j.z;
    const eventos = detector.atualizar(dt, {
      noChao: j.noChao,
      velocidadeHoriz: vel,
      correndo: vel > (VEL_ANDAR + VEL_CORRER) / 2,
      // spec 027: montada na vassoura (nos pés), ela voa baixinho: sem barulho de passo no chão
      semPes: !!aparencia.vassoura && personagem.vassoura?.() === 'pes',
    });
    // spec 019: "chuá" ao cair na água e braçadas nadando
    const agua = passoSomAgua(somAgua, {
      naAgua: !!j.naAgua,
      vy: j.vy,
      velHoriz: vel > 40 ? 0 : vel,
      dt,
    });
    somAgua = agua.estado;
    for (const s of agua.sons) somEfeito(s, 200);
    if (eventos.length === 0) return;
    for (const ev of eventos) {
      if (ev === 'pulo' || ev === 'aterrissagem') animador.evento(ev);
      if (ev === 'pulo') pulos++;
    }
    const grupo = grupoDoBloco(blocoSobPes(j, blocoEm)) ?? 'terra';
    for (const ev of eventos) {
      tocarSom(motorAudio, ev, grupo);
    }
  }

  // tempo da lógica do quadro na linha principal (fora o desenho), média móvel em ms
  let logicaMs = 0;
  Object.defineProperty(estado, 'logicaQuadroMs', { get: () => logicaMs, enumerable: true });
  let desenhoMs = 0;
  Object.defineProperty(estado, 'desenhoQuadroMs', { get: () => desenhoMs, enumerable: true });
  /** Spec 028: no título, coberto pela arte da marca, o mundo é desenhado só a cada 0,4 s. */
  const DESENHO_NO_TITULO_MS = 400;
  let ultimoDesenhoNoTitulo = -Infinity;
  /**
   * Spec 042 (medida da conferência na nuvem): no modo de teste com `desenhoMs`, o mundo é
   * desenhado no máximo a cada N ms e a lógica segue a cada volta do laço. Sem o modo de teste
   * (o jogo da criança), vale 0 e não muda nada.
   */
  const DESENHO_E2E_MS = modoTeste.desenhoMs;
  let ultimoDesenhoE2e = -Infinity;
  engine.runRenderLoop(() => {
    const inicioQuadro = performance.now();
    quadroAtual++;
    const dtBruto = engine.getDeltaTime() / 1000;
    const dtQuadro = Math.min(dtBruto, DT_MAXIMO_QUADRO);
    const fotoAtiva = !!estado.modoFoto?.ativo();
    // spec 036 (T04): montada e não pode mais (carrossel, casa, água, voo): desce sozinha
    conferirMontada();
    // spec 027 (T32): a vassoura vai para a mão (casa, voo, água, sentada) e volta aos pés (só o
    // desenho: o boneco não é refeito)
    if (aparencia.vassoura) personagem.definirVassoura?.(modoDaVassouraAgora());
    quadroSonsItens(dtQuadro);
    // desmaiado (ou esperando o teletransporte do renascer): o corpo não anda
    fisicaRodou = !(modo === 'sobrevivencia' && (sobrevivenciaMorto() || esperandoRenascer()));
    // spec 026 (parte 2): o bate-bate de guiar. O controle de andar é do carrinho (o rumo no
    // mundo, pela câmera); a previsão anda e manda o controle ao núcleo a cada passo
    if (replicaBate) {
      // (largou o carrinho por outro caminho: foi para casa, pulou para um amigo)
      if (replicaBate.meu >= 0 && passeio?.sentado()?.b !== 'bate') replicaBate.definirMeu(-1);
      if (replicaBate.meu >= 0) {
        const c = controleDeAndar();
        const yaw = camera.rotation.y;
        replicaBate.guiar(
          c.direita * Math.cos(yaw) + c.frente * Math.sin(yaw),
          -c.direita * Math.sin(yaw) + c.frente * Math.cos(yaw),
        );
      }
      replicaBate.quadro(
        Math.min(dtBruto, 0.1),
        performance.now() / 1000,
        (x, z, n) => enviar({ t: 'vila', a: 'guiar', x, z, n }),
        (b) => batidaNaTela(b, true),
      );
    }
    // spec 026 (parte 2): sentado num brinquedo do parque, o boneco vai com a cadeira
    passeio?.quadro(performance.now() / 1000, Math.min(dtBruto, 0.1));
    // spec 027 (parte 3): sentada num passeio da festa (o trem), o boneco vai com o lugar
    passeiosBaile?.quadro(performance.now() / 1000);
    // parte 3: o trilho da rampa de skate e o pulinho até o sofá
    casaCena?.antesDaFisica(performance.now() / 1000, Math.min(dtBruto, 0.1));
    if (fisicaRodou) controle.atualizar(fotoAtiva ? 0 : dtBruto);
    quadroFotoRef?.(Math.min(dtBruto, 0.1));
    quadroSobrevivencia?.(Math.min(dtBruto, 0.1));
    // o mesmo dt da física (o controle limita o passo a 0,05 s): em fps baixo o corpo anda
    // 0,05 s por quadro, então a velocidade (sinal da música) e o ritmo dos passos saem certos
    atualizarSomMovimento(Math.min(dtBruto, 0.05));
    // spec 040: o abrigo de quem ouve (dentro de casa, o som de fora abafa)
    atualizarAbrigoSom();
    // a câmera segue o boneco antes da mira: o alvo do quadro é o que a criança vê
    atualizarCameraVisao(Math.min(dtBruto, 0.1));
    // spec 037: a câmera de dentro vai para os olhos antes da mira (o dedo mira da câmera que a
    // criança vê)
    primeiraPessoa.antesDaMira(Math.min(dtBruto, 0.1));
    if (pontoToque) mirarToque(pontoToque.x, pontoToque.y);
    verificarSlot();
    // o que as telas mexeram nos itens vira transação para o núcleo
    sincronia.verificar();
    minerador.atualizar(dtQuadro, alvoMineracao());
    atualizarChunks();
    atualizarDestaque();
    // partículas e pulsos seguem o tempo real (com teto), mesmo com poucos FPS
    atualizarEfeitos(Math.min(dtBruto, 0.25));
    atualizarProvisorios(Math.min(dtBruto, 0.25));
    atualizarPersonagem(dtQuadro);
    naoNaMao.atualizar(Math.min(dtBruto, 0.1));
    // spec 037: o braço, a mão e o contorno da mira da primeira pessoa, depois do boneco
    primeiraPessoa.quadro(Math.min(dtBruto, 0.1));
    estado.fps = engine.getFps();
    estado.posicao = [camera.position.x, camera.position.y, camera.position.z];
    estado.rotacao = [camera.rotation.x, camera.rotation.y];
    const tempo = performance.now() / 1000;
    if (!estado.pausarDia) hora = normalizarHora(hora + dtBruto / DURACAO_DIA);
    aplicarAtmosfera(tempo, dtBruto);
    atualizarItens(dtQuadro, tempo);
    quadroCriaturas?.(dtQuadro, tempo);
    outrosJogadores.atualizar(dtQuadro, Math.max(0.2, luzJogador * (0.45 + 0.55 * luzDia)));
    acharAmigo?.quadro();
    quadroConstrucao?.(tempo);
    atualizarFantasmas(tempo);
    renderVeiculos?.quadro(Math.min(dtBruto, 0.1), tempo);
    moveis.quadro(controle.jogador.x, controle.jogador.z, Math.min(dtBruto, 0.1), 0.45 + 0.55 * luzDia);
    renderVila?.quadro(
      tempo,
      controle.jogador.x,
      controle.jogador.z,
      noiteVila,
      planoVila ? controle.jogador.y - (planoVila.h + 1) : 0,
    );
    renderBaile?.quadro(
      tempo,
      controle.jogador.x,
      controle.jogador.z,
      noiteVila,
      planoBaile ? controle.jogador.y - (planoBaile.h + 1) : 0,
    );
    tremNaTela?.quadro({
      t: tempo,
      tNucleo: cliente.baile.tempo(performance.now() / 1000),
      partida: cliente.baile.estado?.pa?.tr,
      noite: noiteVila,
      aBordo: !!passeiosBaile?.noLugar(),
      voce: passeiosBaile?.sentado()?.b === 'trem' ? passeiosBaile.lugar() : null,
      deitada: engine.getRenderWidth() > engine.getRenderHeight(),
    });
    brinquedosNaTela?.quadro({ tNucleo: cliente.baile.tempo(performance.now() / 1000), noite: noiteVila });
    arcosNaTela?.quadro({ t: tempo, acesos: cliente.baile.estado?.ar, noite: noiteVila });
    // spec 027 (parte 2, portão visual): na festa do palco desta criança, perto do palco, a câmera
    // olha o palco de frente (da praça para o fundo, a -z)
    if (salaBaile && planoBaile) {
      const pl = planoBaile.pontos.palco;
      const j = controle.jogador;
      const naFesta =
        !!festaNaTela && festaNaTela.quem.includes(voce) && j.x > pl.x0 - 3 && j.x < pl.x1 + 4 && j.z > pl.z0 - 2 && j.z < pl.z1 + 8;
      salaBaile.festaNoPalco(naFesta ? Math.PI : null, festaNaTela?.tipo === 'desfile');
    }
    // spec 027 (parte 2): dentro da casa da Vovó, da loja ou do castelinho (o telhado e a câmera)
    salaBaile?.depois({ t: tempo, dt: Math.min(dtBruto, 0.1), noite: noiteVila });
    // desempenho (spec 027, T31): lá dentro, os lampiões e as peças dos chunks que ficam atrás das
    // paredes de pé da sala não são desenhados (de cima, sem telhado, a câmera pegava a vila inteira)
    if (salaBaile) {
      // (e, na festa do palco com a câmera de frente, o que fica atrás da parede do fundo dele)
      const atras = salaBaile.dentro() || salaBaile.rostoNaFesta() !== null ? salaBaile.atrasDasParedes : null;
      // (portão da parte 2, t33: o pedaço das peças colado na lente some; na 3ª rodada, também lá
      // fora, entrando: o batente da porta, de perto, enchia a metade de baixo da tela)
      renderBaile?.sumirPertoDaLente(true);
      // (a conta passa por todas as malhas: só quando a câmera anda ou vira, quando o "lá dentro"
      // muda e, de todo jeito, duas vezes por segundo, pelos chunks que chegam; com a CPU do
      // celular, fazer a cada quadro custava mais que o que se escondia)
      const c = scene.activeCamera;
      const v = c?.getViewMatrix().m;
      const p = c?.globalPosition;
      const e = escondeuCom;
      const mudou =
        !p ||
        !v ||
        e.atras !== !!atras ||
        tempo - e.t > 0.5 ||
        Math.abs(p.x - e.x) + Math.abs(p.y - e.y) + Math.abs(p.z - e.z) > 0.25 ||
        Math.abs(v[2] - e.fx) + Math.abs(v[6] - e.fy) + Math.abs(v[10] - e.fz) > 0.03;
      if (mudou) {
        escondeuCom = { atras: !!atras, t: tempo, x: p?.x ?? 0, y: p?.y ?? 0, z: p?.z ?? 0, fx: v?.[2] ?? 0, fy: v?.[6] ?? 0, fz: v?.[10] ?? 0 };
        lampioes.esconder(atras);
        renderBaile?.esconderAtras(atras);
        // (e os chunks do mundo: o chão, as plantas e a água de trás das paredes)
        if (atras || chunksEscondidos) {
          for (const lista of malhas.values()) esconderMalhas(lista, atras);
          chunksEscondidos = !!atras;
        }
      }
    }
    // spec 027 (parte 2, T29): a festa do palco (as cópias do desfile e a dança do show)
    quadroDaFesta(tempo, Math.min(dtBruto, 0.1));
    // spec 027 (T21): o ambiente do lugar da festa (cruza em ~1,5 s ao mudar de lugar)
    // (a noite dos bichos: o grilinho só canta de noite, nunca no entardecer)
    somBaile?.quadro(Math.min(dtBruto, 0.25), ouvinteFesta(), noiteDosBichos(hora));
    // parte 3 (T37): o realejo do carrossel, o rangido do balanço e o apito na partida do trem
    somPasseios?.quadro(
      ouvinteFesta(),
      cliente.baile.tempo(performance.now() / 1000),
      cliente.baile.estado?.pa?.tr,
    );
    // parte 2 (T31): o "uiii" alegre quando a criança começa a descer o escorregador da torre
    if (somBaile) {
      const fase = naTorreAgora()?.fase ?? null;
      if (fase === 'desce' && faseDaTorreAntes !== 'desce') somBaile.tocar('escorregador', null, null);
      faseDaTorreAntes = fase;
    }
    // parte 2: na subida da torre, a escada some acima dos pés da criança (os degraus de cima
    // ficavam entre a câmera e ela, cortando o rosto)
    if (renderBaile) {
      const t = naTorreAgora();
      // (t38: saindo pela janela, a escada inteira some: o degrau e o corrimão passavam rente à lente)
      renderBaile.cortarEscada(t?.fase === 'sobe' ? (salaBaile?.saindoDaTorre() ? -1e9 : t.y + 0.3) : null);
      // (e o espelho mágico some enquanto a câmera dele passa por ele, de frente para a criança)
      renderBaile.esconderEspelho(salaBaile?.rostoNoEspelho() != null);
      // (t33: e a tela inteira vira o espelho, com a moldura dourada em volta)
      // (t34: na faixa da tela livre da interface: o arco abaixo dos botões de cima, a base acima da barra)
      const noEspelho = salaBaile?.rostoNoEspelho() != null;
      molduraEspelho?.mostrar(noEspelho, noEspelho ? faixaLivreDaTela() : null);
    }
    // spec 026: o show é só de noite (a noite do show acende o palco)
    const noiteShow = noiteDeShow(hora);
    showVila?.quadro(tempo, cliente.vila.estado, cliente.vila.tempo(tempo), noiteVila, noiteShow);
    if (showVila) renderVila?.luzDoPalco(showVila.luzDoPalco());
    if (brinquedosVila) {
      quadroPistaVila();
      brinquedosVila.quadro(tempo);
    }
    parqueVila?.quadro(
      tempo,
      cliente.vila.tempo(tempo),
      cliente.vila.estado?.parque ?? null,
      controle.jogador.x,
      controle.jogador.z,
      replicaBate?.carros(tempo),
      replicaBate?.meu ?? -1,
    );
    quadroMissoesVila(tempo);
    // parte 3: dentro ou fora da casa (o telhado e a câmera), a sala na tela e o som dela
    casaCena?.depois({
      t: tempo,
      dt: Math.min(dtBruto, 0.1),
      noite: noiteVila,
      hora,
      cam: { x: cameraVisao.position.x, z: cameraVisao.position.z },
    });
    somRua?.quadro(controle.jogador);
    quadroSomMoveis(); // spec 039b (T04)
    // (o parque não toca música com o show ou as caixas tocando perto: uma música por vez)
    somParque?.quadro(
      controle.jogador,
      cliente.vila.tempo(tempo),
      noiteVila,
      calarDaVila > 0,
    );
    if (somVila) {
      if (estado.ready) somVila.carregar();
      somVila.quadro(
        cliente.vila.estado,
        cliente.vila.tempo(tempo),
        controle.jogador,
        noiteVila,
        noiteShow,
      );
    }
    quadroSomVeiculos();
    balanco.atualizar(tempo);
    logicaMs += (performance.now() - inicioQuadro - logicaMs) * 0.05;
    // spec 028 (3ª revisão): na tela de título, a arte da marca cobre o mundo inteiro. A lógica
    // segue a cada quadro (os pedaços do mundo chegam, o "Jogar" entra na hora), mas o desenho
    // fica num quadro a cada 0,4 s, só para as malhas novas já ficarem prontas na placa: o
    // celular não gasta bateria desenhando o que ninguém vê
    if (document.body.classList.contains('tela-titulo')) {
      if (inicioQuadro - ultimoDesenhoNoTitulo < DESENHO_NO_TITULO_MS) return;
      ultimoDesenhoNoTitulo = inicioQuadro;
    }
    // spec 042: entre dois desenhos do modo de teste, o quadro roda inteiro (os observadores do
    // onBeforeRender, as matrizes da câmera e das malhas, as animações), só que a câmera não
    // enxerga camada nenhuma e nada toca a tela (sem limpar, sem pós): nenhuma malha vai para a
    // placa e a tela segue mostrando o último desenho
    const vazio = DESENHO_E2E_MS > 0 && inicioQuadro - ultimoDesenhoE2e < DESENHO_E2E_MS;
    const inicioDesenho = performance.now();
    if (vazio) quadroVazio();
    else {
      if (DESENHO_E2E_MS > 0) ultimoDesenhoE2e = inicioQuadro;
      scene.render();
      desenhoMs += (performance.now() - inicioDesenho - desenhoMs) * 0.05;
    }
  });
  /** Spec 042: o quadro inteiro sem malha nenhuma e sem tocar a tela (só no modo de teste). */
  function quadroVazio(): void {
    const cam = scene.activeCamera;
    if (!cam) return scene.render();
    const antes = {
      camadas: cam.layerMask,
      limpa: scene.autoClear,
      limpaFundo: scene.autoClearDepthAndStencil,
      pos: scene.postProcessesEnabled,
    };
    cam.layerMask = 0;
    scene.autoClear = false;
    scene.autoClearDepthAndStencil = false;
    scene.postProcessesEnabled = false;
    try {
      scene.render();
    } finally {
      cam.layerMask = antes.camadas;
      scene.autoClear = antes.limpa;
      scene.autoClearDepthAndStencil = antes.limpaFundo;
      scene.postProcessesEnabled = antes.pos;
    }
  }
  let escalaMinima = 1;
  // celular: até a densidade da tela (correção da 017), na qualidade alta ou ultra; a nitidez
  // extra cai sozinha quando faltam quadros. Baixa e média seguem com menos pixels.
  const baseDaTela = () => {
    const b = escalaBase(window.innerWidth, window.devicePixelRatio || 1, toqueGrosso);
    return b < 1 && escalaMinima <= 1 ? b : Math.max(b, escalaMinima);
  };
  let base = baseDaTela();
  function aplicarEscala(valor: number): void {
    if (estado.escalaResolucao === valor && engine.getHardwareScalingLevel() === valor) return;
    estado.escalaResolucao = valor;
    engine.setHardwareScalingLevel(valor);
    engine.resize();
  }
  // Correção de 12 nov: no celular (toque) o nível nunca passa de 1 nem do que a qualidade pede;
  // sem folga, tira efeitos caros, e cada piora tem de ajudar (ver criarPoliticaCelular).
  /** Efeitos tirados (0 a ALIVIO_MAX): 1 bloom, 2 brilho, 3 sombra fina e FXAA. */
  let alivio = 0;
  estado.alivioEfeitos = 0;
  /** O perfil da qualidade escolhida (chega com a configuração). */
  let perfilAtual: ReturnType<typeof perfilDaQualidade> | null = null;
  const tetoCelular = () => Math.max(base, 1, escalaMinima);
  const inicioCelular = () => {
    const d = degrausCelular(base, tetoCelular());
    const alvo = Math.max(base, base < 1 ? ESCALA_INICIO_TOQUE : base);
    return Math.max(
      0,
      d.findIndex((x) => x.escala >= alvo - 1e-6),
    );
  };
  let politica = toqueGrosso
    ? criarPoliticaCelular(degrausCelular(base, tetoCelular()), inicioCelular())
    : null;
  function aplicarDegrau(d: { escala: number; alivio: number }): void {
    aplicarEscala(d.escala);
    if (d.alivio !== alivio) {
      alivio = d.alivio;
      estado.alivioEfeitos = alivio;
      aplicarEfeitos();
    }
  }
  // ?escala=0.5: nível fixo, sem o ajuste automático (medidas e comparação de nitidez)
  // spec 042: o modo de teste (`escala`) faz o mesmo em todas as páginas do navegador de teste;
  // sem ele (o jogo da criança), só o ?escala vale
  const escalaFixa =
    Number(new URLSearchParams(location.search).get('escala')) || modoTeste.escala || 0;
  if (escalaFixa > 0) politica = null;
  if (escalaFixa > 0) aplicarEscala(escalaFixa);
  else if (politica) aplicarDegrau(politica.degrau);
  else aplicarEscala(base);
  // Cada troca de escala recria os render targets (pós e glow) e dá uma travada:
  // só troca depois de duas leituras seguidas pedindo a mesma direção.
  let pedidoEscala = 0;
  setInterval(() => {
    if (!estado.ready || escalaFixa > 0) return;
    if (politica) {
      // fora da aba ou com a tela apagada os quadros não contam
      if (document.hidden) return;
      const d = politica.ler(estado.fps, performance.now() / 1000);
      if (d) aplicarDegrau(d);
      return;
    }
    const nova = ajustarEscala(estado.escalaResolucao, estado.fps, base);
    const direcao = Math.sign(nova - estado.escalaResolucao);
    if (direcao === 0) {
      pedidoEscala = 0;
      return;
    }
    if (pedidoEscala === direcao) {
      pedidoEscala = 0;
      aplicarEscala(nova);
    } else pedidoEscala = direcao;
  }, 2000);
  window.addEventListener('resize', () => {
    const anterior = base;
    base = baseDaTela();
    if (base === anterior || escalaFixa > 0) engine.resize();
    else if (politica) aplicarDegrau(politica.trocarDegraus(degrausCelular(base, tetoCelular())));
    else aplicarEscala(Math.max(base, estado.escalaResolucao));
  });
  /** Os efeitos do perfil de qualidade, menos o que o celular tirou por falta de quadros. */
  function aplicarEfeitos(): void {
    const p = perfilAtual;
    if (!p) return;
    // spec 042: o modo de teste leve desenha sem sombra, brilho, bloom e FXAA (o navegador de
    // teste sem placa); sem o modo de teste, o perfil da qualidade como sempre
    const q = modoTeste.leve ? { ...p, sombras: false, bloom: false, glow: false, fxaa: false } : p;
    if (sol.shadowEnabled !== q.sombras) sombraMudou = true;
    sol.shadowEnabled = q.sombras;
    // tamanho do mapa de sombras do perfil (celular usa no máximo 1024; 512 no alívio 3)
    const tamSombra = toqueGrosso
      ? Math.min(alivio >= 3 ? 512 : 1024, q.tamanhoSombra)
      : q.tamanhoSombra;
    if (sombras.getShadowMap()?.getSize().width !== tamSombra) sombras.mapSize = tamSombra;
    pipeline.bloomEnabled = q.bloom && alivio < 1;
    glow.isEnabled = q.glow && alivio < 2;
    pipeline.fxaaEnabled = q.fxaa && alivio < 3;
  }

  // Configurações do jogador (vídeo, áudio, controles).
  function aplicarConfig(c: Config): void {
    const fov = (c.fov * Math.PI) / 180;
    camera.fov = fov;
    cameraVisao.fov = fov;
    raioChunks = c.distancia;
    fatorNevoa = Math.sqrt(RAIO_INICIAL / Math.max(2, c.distancia - 1));
    const alcance = Math.max(300, (c.distancia + 2) * 16 * 1.6);
    camera.maxZ = alcance;
    cameraVisao.maxZ = alcance;
    const q = perfilDaQualidade(c.qualidade);
    perfilAtual = q;
    aplicarEfeitos();
    vagalumes.definirDensidade(q.vagalumes / 260);
    if (q.escalaMinima !== escalaMinima) {
      escalaMinima = q.escalaMinima;
      base = baseDaTela();
      if (escalaFixa > 0) aplicarEscala(escalaFixa);
      else if (toqueGrosso) {
        politica = criarPoliticaCelular(degrausCelular(base, tetoCelular()), inicioCelular());
        aplicarDegrau(politica.degrau);
      } else aplicarEscala(base);
    }
    motorAudio.definirVolume('geral', c.volumeGeral);
    motorAudio.definirVolume('efeitos', c.volumeEfeitos);
    motorAudio.definirVolume('passos', c.volumeEfeitos);
    motorAudio.definirVolume('vozes', c.volumeVozes);
    configAtual = c;
    ambiente?.definirVolumes(c.volumeMusica, c.volumeAmbiente);
    somVeiculos?.definirVolumes(c.volumeMusica, c.volumeAmbiente);
    atualizarMusicaAudivel();
    controle.definirMouse(c.sensibilidade, c.inverterY);
    controle.definirPuloAutomatico(c.puloAutomatico);
    // "Balanço ao andar": com ele desligado, a câmera não volta sozinha para trás do boneco
    recentrarLigado = c.balanco;
  }
  opcoes.config?.ouvir(aplicarConfig);

  // Criaturas: o núcleo simula; a cena desenha a cópia suavizada.
  const replicaCriaturas = cliente.criaturas;
  /**
   * 014c e 026, a regra do dono (solidez): a criança não entra nos veículos (caixas duras, só na
   * cidade) nem nos moradores e bichos. Bicho e morador são corpos macios: o boneco que entra
   * sai de lado, devagarinho (contorna, nunca fica preso), e no núcleo o bicho dá passagem. O
   * corpo é o desenho do bicho no tema (do focinho ao rabo), girado para onde ele olha.
   */
  let caixasVeiculosPerto: (() => CaixaMundo[]) | null = null;
  controle.definirSolidosExtras(() => caixasVeiculosPerto?.() ?? []);
  const corposPerto: CorpoNoChao[] = [];
  const corpoDoDesenho = new Map<string, [number, number, number]>();
  function medidasDoCorpo(tipo: TipoSer, profissao?: string): [number, number, number] {
    const k = `${tipo}:${profissao ?? ''}`;
    let r = corpoDoDesenho.get(k);
    if (!r) {
      const pecas =
        tipo === 'morador'
          ? povoadoDoTema().moradores[(profissao ?? 'construtor') as Profissao]
          : tema().criaturas[tipo];
      r = corpoNoDesenho(pecas, CRIATURAS[tipo].mw);
      corpoDoDesenho.set(k, r);
    }
    return r;
  }
  controle.definirCorpos(() => {
    const j = controle.jogador;
    corposPerto.length = 0;
    for (const c of replicaCriaturas.lista) {
      if (c.tipo === 'peixe' || c.estado === 'morrendo') continue;
      if (Math.abs(c.x - j.x) > 4 || Math.abs(c.z - j.z) > 4 || Math.abs(c.y - j.y) > 3) continue;
      const [frente, lado, meio] = medidasDoCorpo(c.tipo, c.morador?.profissao);
      corposPerto.push({
        x: c.x,
        y: c.y,
        z: c.z,
        alt: CRIATURAS[c.tipo].alt,
        frente,
        lado,
        meio,
        yaw: c.yaw,
      });
    }
    return corposPerto;
  });
  const cacheCeu = new Map<string, { topo: number; t: number }>();
  let relogioCache = 0;
  /**
   * Céu aberto acima de (x, y, z)? O cache guarda o bloco opaco mais alto da coluna,
   * então serve a qualquer altura (um espectro na caverna sob uma coluna já medida
   * na superfície não "vê o sol").
   */
  function ceuAberto(x: number, y: number, z: number): boolean {
    const k = `${x},${z}`;
    const c = cacheCeu.get(k);
    if (c && relogioCache - c.t < 3) return y > c.topo;
    let topo = -1;
    for (let yy = ALTURA - 1; yy >= 0; yy--)
      if (obterBlocoDef(blocoEm(x, yy, z))?.opaco) {
        topo = yy;
        break;
      }
    cacheCeu.set(k, { topo, t: relogioCache });
    if (cacheCeu.size > 4000) cacheCeu.clear();
    return y > topo;
  }
  const renderCriaturas = criarRenderCriaturas(
    scene,
    (m) => glow.addExcludedMesh(m),
    () => undefined,
    tapaOGlow,
  );
  // spec 026: no Show da Vila a banda bate cabeça no tempo e pula no acorde final
  if (showVila)
    renderCriaturas.definirLuzNaMao(
      (povoado, n) => showVila.luzNaMao(povoado, n),
      () => showVila.mostrarLuzNaMao(),
    );
  if (showVila)
    renderCriaturas.definirPoseDeMorador(
      // spec 026 (parte 2): quem guia um carrinho do bate-bate vai sentado, as mãos no volante
      (povoado, n, pose, onde) =>
        povoado === 'vila' && pilotoDoBate(n) >= 0
          ? aplicarJuntas(pose, JUNTAS_SENTADO.bate, 1)
          : // parte 3: a vovó sentada no sofá da sala, de frente para a TV
            povoado === 'vila' && n === AVO
            ? aplicarJuntas(pose, JUNTAS_SOFA, 1)
            : showVila.poseDoMorador(povoado, n, pose, onde),
      (povoado, n, onde) => showVila.giroDoMorador(povoado, n, onde),
    );
  // parte 3: lá dentro da Casa anos 80, o morador colado na câmera (a vovó no sofá, atrás de
  // quem assiste à TV no tapete) ou entre ela e a criança vira um vulto
  // spec 037 (o revisor: o cozinheiro cortado ao meio e o rosto enorme colado na câmera): de
  // dentro, o morador muito perto dos olhos some num instante, pela distância dos olhos até a
  // caixa dele (`SOME_COLADO`)
  // (spec 027, parte 2: e nas salas da Noite das Fantasias)
  const opacidadeCasa = casaCena?.opacidadeDeMorador ?? (salaBaile ? salaBaile.opacidadeDeMorador.bind(salaBaile) : null);
  /** A caixa da mão e do item na tela (px), uma vez por quadro, para todos os moradores. */
  const maoDoQuadro: { quadro: number; caixa: [number, number, number, number] | null } = { quadro: -1, caixa: null };
  /** O alfa de cada morador de dentro, que vai e volta com suavidade (sem piscar). */
  const alfaDeDentro = new Map<number, number>();
  const cantoMorador = new Vector3();
  renderCriaturas.definirOpacidadeDeMorador((id, x, y, z) => {
    const a = opacidadeCasa ? opacidadeCasa(id, x, y, z) : 1;
    if (primeiraPessoa.fracao() <= 0.5) {
      alfaDeDentro.delete(id);
      return a;
    }
    const v = cameraVisao.globalPosition;
    const dx = Math.max(0, Math.abs(v.x - x) - 0.45);
    const dy = Math.max(0, Math.abs(v.y - (y + 0.85)) - 0.85);
    const dz = Math.max(0, Math.abs(v.z - z) - 0.45);
    const d = Math.hypot(dx, dy, dz);
    // colado nos olhos (a menos de 1 até a caixa dele), ele some inteiro (portão, 5ª rodada: a
    // regra de antes ia clareando de 0,3 a 1,2, e quem ficava ali ficava meio transparente)
    let alvo = d < SOME_COLADO ? 0 : 1;
    const escondido = (alfaDeDentro.get(id) ?? 1) < 0.5;
    // (portão, 4ª rodada: de dia, na cena de comer, o punho com o balde caía no rosto de um morador
    // a 2 ou 3 blocos. A regra de antes olhava só o meio da cabeça e ia clareando até 2,2: a 1,5
    // ele ainda ficava a 70%.) Agora: o morador cuja caixa na tela cruza a caixa da mão e do item,
    // a até 3 blocos, some inteiro; os outros continuam à vista
    if (maoDoQuadro.quadro !== scene.getFrameId()) {
      maoDoQuadro.quadro = scene.getFrameId();
      const tl = bracoPP && bracoPP.peso() > 0.5 ? bracoPP.tela() : null;
      if (tl && tl.maoPx > 0) {
        const r = tl.maoPx / 2;
        const [mx, my] = tl.mao;
        const c: [number, number, number, number] = [mx - r, my - r, mx + r, my + r];
        if (tl.item) {
          c[0] = Math.min(c[0], tl.item[0]);
          c[1] = Math.min(c[1], tl.item[1]);
          c[2] = Math.max(c[2], tl.item[2]);
          c[3] = Math.max(c[3], tl.item[3]);
        }
        maoDoQuadro.caixa = c;
      } else maoDoQuadro.caixa = null;
    }
    const caixa = maoDoQuadro.caixa;
    if (caixa && d < 3) {
      const r = canvas.getBoundingClientRect();
      const m = scene.getTransformMatrix();
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      let atras = false;
      const frente = cameraVisao.getDirection(Vector3.Forward());
      for (const cx of [x - 0.45, x + 0.45])
        for (const cy of [y, y + 1.75])
          for (const cz of [z - 0.45, z + 0.45]) {
            cantoMorador.set(cx, cy, cz);
            // (um canto atrás dos olhos não se projeta direito: aí vale só a distância)
            if ((cx - v.x) * frente.x + (cy - v.y) * frente.y + (cz - v.z) * frente.z < 0.1) atras = true;
            const p = Vector3.TransformCoordinates(cantoMorador, m);
            x0 = Math.min(x0, ((p.x + 1) / 2) * r.width);
            x1 = Math.max(x1, ((p.x + 1) / 2) * r.width);
            y0 = Math.min(y0, ((1 - p.y) / 2) * r.height);
            y1 = Math.max(y1, ((1 - p.y) / 2) * r.height);
          }
      // (quem já sumiu só volta com uma folga: andando na beirada da mão, ele não pisca)
      const f = escondido ? FOLGA_VOLTA_MORADOR : 0;
      if (!atras && x0 < caixa[2] + f && x1 > caixa[0] - f && y0 < caixa[3] + f && y1 > caixa[1] - f) alvo = 0;
    }
    // vai e volta num instante, em linha reta até o fim (portão, 5ª rodada: a conta que ia se
    // aproximando nunca chegava a 0 nem a 1, e o morador ficava meio transparente, um vulto)
    const antes = alfaDeDentro.get(id) ?? alvo;
    const passo = engine.getDeltaTime() / 1000 / TEMPO_SUMIR_MORADOR;
    const agora = alvo < antes ? Math.max(alvo, antes - passo) : Math.min(alvo, antes + passo);
    alfaDeDentro.set(id, agora);
    return Math.min(a, agora);
  });
  // os pilotos ficam onde o carrinho deles está na tela (o mesmo lugar do desenho do carrinho);
  // a vovó, no assento dela do sofá (parte 3)
  if (planoVila && replicaBate) {
    const yBate = planoVila.pontos.parque.bate.y;
    const avo = planoVila.pontos.postos.avo;
    const yawSofa = planoVila.pontos.casa.sofa.yaw;
    renderCriaturas.definirLugarDeMorador((povoado, n) => {
      if (povoado === 'vila' && n === AVO) return { x: avo[0], y: avo[1], z: avo[2], yaw: yawSofa };
      const i = povoado === 'vila' ? pilotoDoBate(n) : -1;
      const c = i >= 0 ? carrosDoBate()?.[i] : null;
      return c ? { x: c.x, y: yBate, z: c.z, yaw: c.yaw } : null;
    });
  }
  // spec 027 (T16): as florzinhas da varinha
  floresVarinha = planoBaile ? criarFloresDaVarinha(scene, { preparar: prepararEfeito }) : null;
  estado.floresVarinha = () => floresVarinha?.estado() ?? null;
  estado.varinha = (x, y, z) => usarVarinha(x, y, z);
  // spec 027 (T11): o abraço do Bento (o Bento chega até a criança; os dois se abraçam)
  if (planoBaile) {
    const abraco = criarAbracoNaTela({
      voce,
      animadorLocal: animador,
      aparenciaLocal: () => aparencia,
      amigo: (id) => outrosJogadores.amigo(id),
      morador: (id) => renderCriaturas.bonecoDoMorador(id),
      criatura: (id) => criaturaPorId(id) ?? null,
      coracoes: (x, y, z, n) => coracoes.soltar(x, y, z, n),
    });
    abracoBaile = abraco;
    renderCriaturas.definirLugarDeMorador((povoado, n) => {
      if (povoado !== POVOADO_BAILE || n !== N_BAILE.bento) return null;
      const c = replicaCriaturas.lista.find(
        (q) => q.morador?.povoado === POVOADO_BAILE && q.morador.n === N_BAILE.bento,
      );
      return c ? abraco.lugarDoBento(c.id) : null;
    });
    outrosJogadores.definirYawFixo((id) => abraco.yawDe(id));
    estado.abracoBaile = () => abraco.estado();
  }
  /** 014c (testes de tela): os bichos do desfile das capturas. */
  let desfile: Criatura[] = [];
  // spec 016: a proteção do mundo à vista nas capturas (só nos testes de tela)
  if (ehTesteDeTela()) {
    const protecao = (): ProtecaoMundo => protecaoMundo;
    const tinta = criarTintaProtecao(scene, protecao);
    estado.protecao = (x, y, z) => nomeProtecao(protecao().em(x, y, z));
    estado.tingirProtecao = (raio = 24, so) => {
      const j = controle.jogador;
      const filtro = so?.map((n) => NOMES_PROTECAO.indexOf(n) as Protecao);
      return tinta.pintar(j.x, j.z, raio, filtro);
    };
  }
  // só nos testes de tela (auditoria 017: num jogo de verdade não há vitrine)
  if (ehTesteDeTela()) {
    estado.estatua = (tipo, x, y, z, yaw, morador) =>
      renderCriaturas.estatua(tipo, x, y, z, yaw, morador);
    // 014c: bichos sem cérebro que a captura leva por um caminho (o desenho e o passo do jogo)
    estado.desfile = (lista) => {
      desfile = lista.map(
        (d) =>
          ({
            ...novaCriatura(-1000 - d.id, d.tipo, d.x, d.y, d.z),
            yaw: d.yaw,
            noChao: d.noChao ?? true,
            estado: d.estado ?? 'vagar',
          }) as Criatura,
      );
    };
  }
  // spec 015 (gestos): a roda, as teclas e o que os amigos e moradores fazem
  gestos = criarGestosJogo({
    scene,
    raiz: personagem.raiz,
    animador,
    enviar,
    proximoId,
    pode: () => {
      const b = document.body;
      return (
        !b.dataset.overlay &&
        !b.classList.contains('modo-foto') &&
        !b.classList.contains('tela-titulo') &&
        !sobrevivenciaMorto()
      );
    },
    podeGesto: () => {
      const j = controle.jogador;
      return (j.noChao || !!j.voando) && !j.naAgua;
    },
    gestoDoAmigo: (id, g) => outrosJogadores.gesto(id, g),
    gestoDoMorador: (id, g, voz) => {
      renderCriaturas.gesto(id, g);
      const c = criaturaPorId(id);
      // o morador acena de volta (a resposta do núcleo é sempre o aceno): "oi!"
      if (voz && c)
        vozMorador(c, g === 'acenar' ? 'cumprimento' : 'contente', volumeDaDistancia(c));
    },
  });
  estado.alma = {
    fixar: (missao) => enviar({ t: 'almaFixar', missao }),
    comprarBanca: (item, saldo) =>
      enviar({ t: 'comprarBanca', item, saldo: Math.max(0, Math.floor(saldo)) }),
  };
  estado.gestos = {
    fazer: (g) => gestos!.fazer(g),
    roda: () => gestos!.roda.aberta,
    menu: () => gestos!.menu.aberta,
    local: () => ({ gesto: gestoDoAnimador(animador), balao: gestos!.balao.gesto }),
    moradores: () => renderCriaturas.gestosMoradores(),
  };
  // spec 021: achar o amigo (as carinhas na borda, a trilha, o pulo e o chamar)
  acharAmigo = criarAcharAmigo({
    scene,
    jogador: () => controle.jogador,
    amigos: () => outrosJogadores.leves(),
    // spec 026: a trilha até o amigo dá a volta nos carros e brinquedos da Vila Neon
    bloco: comPecas(
      blocoEm,
      planoVila ? (x, y, z) => celulaTomadaPelaVila(planoVila, x, y, z) : null,
    ),
    conhecido: (x, z) => provedor.tem(Math.floor(x / TAM_X), Math.floor(z / TAM_Z)),
    pedirPulo: (alvo) => {
      enviarTelemetria(true);
      enviar({ t: 'pularPerto', alvo });
    },
    levar: (x, y, z, yaw) => {
      estado.teleportar?.(x, z, y);
      controle.jogador.topoQueda = undefined;
      // a câmera atrás do jogador, olhando para o amigo (um pouco de lado, para o boneco
      // da criança não tapar o amigo), sem descer atrás do capim
      // (no celular em pé a tela é estreita: quase de frente para o amigo)
      const empe = window.innerHeight > window.innerWidth;
      controle.apontar(yaw + (empe ? 0.16 : 0.35), 0.32);
      orbita.encaixar();
      animador.definirYaw(yaw);
    },
    morto: () => sobrevivenciaMorto(),
    acenar: () => gestos?.fazer('acenar'),
    som: (qual) => somEfeito(qual, 300),
    chamar: () => {
      gestos?.fazer('chamar');
      enviar({ t: 'chamarAmigos' });
    },
    pode: () => {
      const b = document.body;
      return (
        !b.dataset.overlay &&
        !b.classList.contains('modo-foto') &&
        !b.classList.contains('tela-titulo')
      );
    },
  });
  estado.acharAmigo = acharAmigo.api;
  estado.jogadorPes = () => [controle.jogador.x, controle.jogador.y, controle.jogador.z];
  estado.caixasDasPecas = () => indiceDoMundo(semente)?.caixas ?? [];
  estado.dentroDeBicho = () => {
    const j = controle.jogador;
    let pior = { pen: 0, tipo: null as string | null };
    for (const c of replicaCriaturas.lista) {
      if (c.tipo === 'peixe' || c.estado === 'morrendo') continue;
      if (Math.abs(c.x - j.x) > 4 || Math.abs(c.z - j.z) > 4) continue;
      const alt = CRIATURAS[c.tipo].alt;
      if (j.y >= c.y + alt || j.y + 1.8 <= c.y) continue;
      const [frente, lado, meio] = medidasDoCorpo(c.tipo, c.morador?.profissao);
      const k = contatoComCorpo(j.x, j.z, 0.3, {
        x: c.x,
        y: c.y,
        z: c.z,
        alt,
        frente,
        lado,
        meio,
        yaw: c.yaw,
      });
      if (k && k.pen > pior.pen) pior = { pen: k.pen, tipo: c.tipo };
    }
    return pior;
  };
  /** Até onde o bicho apontado vale, dos olhos (o núcleo confere 7 blocos no chão). */
  const ALCANCE_BICHO = 3.6;
  function criaturaApontada() {
    // o mesmo raio da mira (centro ou dedo); o alcance conta dos olhos, como nos blocos
    const m = raioMira();
    const olhos = camera.position;
    const folga = Math.hypot(m.origem.x - olhos.x, m.origem.y - olhos.y, m.origem.z - olhos.z);
    const r = criaturaNaMira(replicaCriaturas.lista, m.origem, m.direcao, ALCANCE_BICHO + folga);
    if (!r) return null;
    const t = Math.hypot(m.direcao.x, m.direcao.y, m.direcao.z) || 1;
    const px = m.origem.x + (m.direcao.x / t) * r.distancia;
    const py = m.origem.y + (m.direcao.y / t) * r.distancia;
    const pz = m.origem.z + (m.direcao.z / t) * r.distancia;
    if (Math.hypot(px - olhos.x, py - olhos.y, pz - olhos.z) > ALCANCE_BICHO) return null;
    // um bloco na frente esconde o bicho
    const a = alvoComDistancia();
    if (a && a.distancia + 0.4 < r.distancia) return null;
    return r.criatura;
  }
  /** Clique esquerdo numa criatura: ataca com a arma da mão. */
  function atacarNaMira(): boolean {
    const c = criaturaApontada();
    if (!c) return false;
    if (c.morador) {
      // morador não apanha: o golpe vira um "oi" (e ele vira para o jogador), com um "opa!"
      // de quem levou um susto
      enviarTelemetria(true);
      // spec 036 (T04): o abraço do Bento faz descer do brinquedo antes (na hora do toque)
      if (c.morador.povoado === POVOADO_BAILE && c.morador.n === N_BAILE.bento) descerDoBrinquedo();
      enviar({ t: 'falar', criatura: c.id });
      vozMorador(c, 'surpresa');
      return true;
    }
    // spec 016: o bichinho criado ou domado do amigo não apanha (o núcleo confere igual)
    if ((c.criado || c.domada) && !podeLevarBicho(voce, c, donoDoMundo)) {
      const dono = c.dono ?? donoDoMundo;
      const apelido = regra.apelido(dono);
      avisarProtecao(apelido ? { motivo: 'bicho', dono: apelido } : { motivo: 'bicho' });
      return true;
    }
    animador.evento('golpe');
    enviarTelemetria(true);
    marcarMeuAlvo(c.id);
    enviar({ t: 'atacar', criatura: c.id, slot: hotbar.ativo });
    return true;
  }
  /**
   * Morador, raposa com frutinhas na mão ou bicho com a comida dele na mão: o toque e o
   * segurar não batem neles (o toque dá a comida).
   */
  function amigoNaMira(): boolean {
    const c = criaturaApontada();
    if (!c) return false;
    if (c.morador) return true;
    const item = hotbar.pilhaAtiva()?.item;
    if (viraCriado(c.tipo) && comeEsse(c.tipo, item)) return true;
    return c.tipo === 'raposa' && !c.domada && domaCom(temaAtual.mundo.domar, item);
  }
  /** Comida na mão (spec 032: em todo modo; antes só na sobrevivência). */
  function comidaNaMao(): boolean {
    const p = hotbar.pilhaAtiva();
    return !!(p && obterItem(p.item)?.comida);
  }
  /** Spec 032: até quando (ms da tela) a refeição de agora vai (uma por vez, como no núcleo). */
  let comendoAte = 0;
  /**
   * Spec 032: começa a refeição com a comida da mão: o núcleo come no começo (e confere de novo),
   * a tela faz as três mordidas na hora (o toque responde sem esperar a rede).
   */
  /**
   * Spec 027 (T16): a varinha no ponto do chão tocado: a mão sobe na hora (o toque responde sem
   * esperar a rede) e o núcleo manda a florzinha para todos.
   */
  let ultimaVarinha = -Infinity;
  function usarVarinha(x: number, y: number, z: number): void {
    const agora = performance.now();
    if (agora - ultimaVarinha < VARINHA.espera * 1000) return;
    ultimaVarinha = agora;
    enviarTelemetria(true);
    enviar({ t: 'baile', a: 'varinha', x, y, z });
    animador.definirCamada(camadaDaVarinha());
    // T21: as estrelinhas soam na hora do toque (a florzinha vem do núcleo)
    somBaile?.tocar('varinha', null, null);
  }

  function comecarRefeicao(): void {
    const p = hotbar.pilhaAtiva();
    if (!p || !obterItem(p.item)?.comida || sobrevivenciaMorto()) return;
    const agora = performance.now();
    if (agora < comendoAte) return;
    comendoAte = agora + DURACAO_REFEICAO * 1000;
    enviarTelemetria(true);
    enviar({ t: 'comer', slot: hotbar.ativo });
    animador.evento('comer');
    refeicoes.comecar(personagem, p.item, true, p.qtd);
    // spec 027 (T19): o último docinho da sacola: no fim da refeição, a sacola vazia some da mão
    // num brilhinho de estrelinhas
    if (p.item === SACOLA_DOCES && p.qtd <= 1)
      setTimeout(() => {
        const j = controle.jogador;
        const yaw = animador.yaw();
        floresVarinha?.brilhinho(j.x + Math.sin(yaw) * 0.35, j.y + 1.0, j.z + Math.cos(yaw) * 0.35);
        somEfeito('brilho', 80);
        estado.sacolaSumiu = (estado.sacolaSumiu ?? 0) + 1;
      }, DESCE * 1000);
    window.dispatchEvent(new CustomEvent('brumaluz:comendo', { detail: p.item }));
  }
  // dica perto da mira: como falar com o morador, domar a raposa, comer
  let esperaDica = 0;
  let dicaAtual = '';
  function atualizarDica(dt: number): void {
    esperaDica -= dt;
    if (esperaDica > 0) return;
    esperaDica = 0.25;
    const toque = document.body.classList.contains('toque-ativo');
    let t = '';
    // no toque sem dedo na tela, a mira do centro não vale (o contorno também some): a dica
    // fala do último bloco tocado, por um instante, ou só do que não depende de bloco
    const semDedo = toque && pontoToque === null;
    const recente = alvoDoToque && performance.now() < alvoDoToque.ateDica ? alvoDoToque : null;
    const alvo = semDedo ? recente : alvoDoQuadro();
    const c = semDedo ? null : criaturaApontada();
    const p = hotbar.pilhaAtiva();
    if (c?.morador) {
      const nome = nomeDoMorador(c.morador.povoado, c.morador.n, c.morador.profissao);
      // spec 027 (T11): o Bento ama abraço
      if (c.morador.povoado === POVOADO_BAILE && c.morador.n === N_BAILE.bento)
        t = toque ? `Toque no ${nome} para abraçar` : `Clique direito (ou F): abraçar o ${nome}`;
      else
        t = toque ? `Toque em ${nome} para trocar` : `Clique direito (ou F): trocar com ${nome}`;
    } else if (c && viraCriado(c.tipo) && comeEsse(c.tipo, p?.item)) {
      const bicho = comArtigo(CRIATURAS[c.tipo].nome);
      const comida = minuscula(obterItem(p!.item)?.nome ?? p!.item);
      t = toque
        ? `Toque para dar ${comida} ${bicho.a}`
        : `Clique direito (ou F): dar ${comida} ${bicho.a}`;
    } else if (c && viraCriado(c.tipo) && c.estado !== 'morrendo') {
      const bicho = comArtigo(CRIATURAS[c.tipo].nome);
      // spec 034: só a comida que existe neste mundo (o feno da lhama é só da Vila Neon; com
      // ele na lista, a vaca do Rancho pedia "uma semente" em vez do trigo)
      const lista = (COMIDA_DOS_BICHOS[c.tipo] ?? []).filter((i) =>
        itemNoMundo(i, temaAtual.mundo),
      );
      const comida =
        lista.length === 1 ? minuscula(obterItem(lista[0])?.nome ?? lista[0]) : 'uma semente';
      t = `Segure ${comida} para ${bicho.o} seguir você`;
    } else if (c && c.tipo === 'raposa' && !c.domada && domaCom(temaAtual.mundo.domar, p?.item)) {
      // spec 014: o nome do bicho e da comida no tema (o gato de rua com peixe, na cidade)
      const bicho = comArtigo(CRIATURAS[c.tipo].nome);
      const comida = minuscula(obterItem(p!.item)?.nome ?? p!.item);
      t = toque
        ? `Toque para dar ${comida} ${bicho.a}`
        : `Clique direito (ou F): dar ${comida} ${bicho.a}`;
    } else if (comidaNaMao()) {
      // (spec 032: no toque, a dica é a da mãozinha na comida, "Toque para comer")
      t = toque ? '' : 'Clique direito (ou F): comer';
    } else if (!semDedo && podeEncherObra() && fantasmaNaMira()) {
      // spec 014: o fantasma da obra na mira (a mãozinha para quem não lê)
      // (spec 037: de dentro, a marca do próximo bloco é amarela; "marcado" vale nas duas câmeras)
      t = `${MAO}${toque ? 'Toque no bloco marcado' : 'Clique direito: pôr no bloco marcado'}`;
    } else {
      t = dicaDoPlantio(alvo, toque, p?.item);
    }
    if (!t) t = dicaDaPorteira(alvo, toque);
    if (t === dicaAtual) return;
    dicaAtual = t;
    window.dispatchEvent(new CustomEvent('brumaluz:dicaMira', { detail: t }));
  }
  type AlvoDaDica = { x: number; y: number; z: number; normal: Vec3 } | null;
  const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
  /**
   * Nome do bicho com artigo, no gênero da primeira palavra ("a vaca malhada", "o cervo-musgo"):
   * `o` é "a vaca", `a` é "à vaca" (dar à vaca, dar ao cervo).
   */
  function comArtigo(nome: string): { o: string; a: string } {
    const n = minuscula(nome);
    const fem = /a$/.test(n.split(/[\s-]/)[0]);
    return fem ? { o: `a ${n}`, a: `à ${n}` } : { o: `o ${n}`, a: `ao ${n}` };
  }
  /** Porteira na mira (de perto): como abrir e fechar. */
  function dicaDaPorteira(a: AlvoDaDica, toque: boolean): string {
    if (!a) return '';
    const b = blocoEm(a.x, a.y, a.z);
    if (!ehPorteira(b)) return '';
    const aberta = b === Bloco.PORTEIRA_ABERTA;
    if (toque) return aberta ? 'Toque para fechar a porteira' : 'Toque para abrir a porteira';
    return aberta ? 'Clique direito: fechar' : 'Clique direito: abrir';
  }
  /** Dicas da roça: arar com a enxada, plantar na terra arada, colher a madura. */
  function dicaDoPlantio(a: AlvoDaDica, toque: boolean, item: string | undefined): string {
    if (!a) return '';
    const b = blocoEm(a.x, a.y, a.z);
    const def = item ? obterItem(item) : undefined;
    if (ehEnxada(def?.ferramenta))
      return alvoDaEnxada(a, blocoEm)
        ? toque
          ? 'Toque na grama para arar'
          : 'Clique direito: arar'
        : '';
    if (madura(b)) return toque ? 'Segure para colher' : 'Clique para colher';
    if (lavouraDoBloco(def?.bloco ?? -1)) {
      const p = posicaoDeColocar(a);
      if (podePlantar(blocoEm(p.x, p.y - 1, p.z), blocoEm(p.x, p.y, p.z)))
        return toque ? 'Toque na terra arada para plantar' : 'Clique direito: plantar';
      return ehLavoura(b) ? '' : 'A semente vai na terra arada';
    }
    return '';
  }
  /** Volume da voz pela distância (some a 24 blocos). */
  const volumeDaDistancia = (c: { x: number; y: number; z: number }) => {
    const d = Math.hypot(c.x - camera.position.x, c.y - camera.position.y, c.z - camera.position.z);
    return Math.max(0, 1 - d / 24);
  };
  // chamados de vez em quando: no máximo um a cada poucos segundos, de um bicho por perto
  // obrigado do morador depois de uma troca
  // (a primeira troca da conversa ganha "obrigado"; as seguintes, o contente, para não repetir)
  window.addEventListener('brumaluz:trocou', () => {
    const c = criaturaPorId(moradorDaTroca);
    vozMorador(c, trocasNaVisita++ === 0 ? 'obrigado' : 'contente');
  });
  // troca recusada (faltam itens): um "hum?" gentil, mais baixo e um tiquinho mais grave
  window.addEventListener('brumaluz:trocaRecusada', (ev) => {
    if ((ev as CustomEvent<string>).detail !== 'faltam') return;
    vozMorador(criaturaPorId(moradorDaTroca), 'surpresa', 0.7, 0.92);
  });
  // chegar perto de um povoado pela primeira vez nesta visita: aviso e diário
  const povoadosAvisados = new Set<string>();
  let esperaAvisoPovoado = 2;
  const avisarPovoado = (dt: number) => {
    esperaAvisoPovoado -= dt;
    if (esperaAvisoPovoado > 0) return;
    esperaAvisoPovoado = 2;
    const j = controle.jogador;
    for (const p of povoadosPerto(j.x, j.z, 26, semente)) {
      if (povoadosAvisados.has(p.id)) continue;
      povoadosAvisados.add(p.id);
      toast(povoadoDoTema().textos.chegou);
      window.dispatchEvent(new CustomEvent('brumaluz:povoado', { detail: p.id }));
    }
  };
  // gerador próprio: os chamados não mexem na sequência dos drops
  const rngVozes = criarGerador(4242);
  let esperaChamado = 4;
  // depois de conversar ou trocar, os moradores ficam quietos um tempo (não parecem falar sem
  // parar, como os bipes de rádio da Lua pareciam)
  let silencioMoradores = 0;
  window.addEventListener('brumaluz:trocar', () => (silencioMoradores = 20));
  let painelTrocas: HTMLElement | null = null;
  /**
   * Spec 026 (o dono, 16 nov 2026: "o passarinho canta por cima da música"): com o show da Vila
   * Neon tocando, nenhum bicho nem morador chama de perto do festival (nem a lhama da grade): a
   * música é a única coisa que se ouve lá.
   */
  const MARGEM_SILENCIO = 24;
  const silencioDoShow = (x: number, z: number): boolean => {
    if (!planoVila) return false;
    const v = cliente.vila.estado;
    if (!v?.show || faseDoShow(v.show, cliente.vila.tempo(performance.now() / 1000)) === 'acabou')
      return false;
    const f = planoVila.zonas.festival;
    const m = MARGEM_SILENCIO;
    return x >= f.x0 - m && x <= f.x1 + 1 + m && z >= f.z0 - m && z <= f.z1 + 1 + m;
  };
  estado.silencioDoShow = () => silencioDoShow(camera.position.x, camera.position.z);
  const chamadosCriaturas = (dt: number) => {
    esperaChamado -= dt;
    // o painel é criado uma vez: procura até achar e depois só olha se está aberto (sem
    // varrer a página a cada quadro)
    if (!painelTrocas?.isConnected)
      painelTrocas = document.querySelector<HTMLElement>('.painel-trocas');
    if (painelTrocas && !painelTrocas.hidden) silencioMoradores = 20;
    else silencioMoradores = Math.max(0, silencioMoradores - dt);
    if (esperaChamado > 0) return;
    esperaChamado = 5 + rngVozes() * 9;
    // (no show, perto do festival: só a música; o sorteio segue o mesmo)
    const calado = silencioDoShow(camera.position.x, camera.position.z);
    const perto = replicaCriaturas.lista.filter(
      (c) =>
        c.estado !== 'morrendo' &&
        c.tipo !== 'espectro' &&
        volumeDaDistancia(c) > 0.25 &&
        !calado &&
        !silencioDoShow(c.x, c.z) &&
        // moradores chamam bem menos que os bichos, e nunca logo depois de uma conversa
        (c.tipo !== 'morador' || (silencioMoradores <= 0 && rngVozes() < 0.35)),
    );
    if (perto.length === 0) return;
    const c = perto[Math.floor(rngVozes() * perto.length)];
    const v = volumeDaDistancia(c);
    // o morador cumprimenta de longe; o bicho criado ou domado chama contente quase sempre
    if (c.tipo === 'morador') vozMorador(c, 'cumprimento', v);
    else vozBicho(c, (c.domada || c.criado) && rngVozes() < 0.7 ? 'contente' : 'chamado', v);
  };
  quadroCriaturas = (dt: number, tempo: number) => {
    relogioCache += dt;
    const j = controle.jogador;
    replicaCriaturas.atualizar(dt);
    chamadosCriaturas(dt);
    avisarPovoado(dt);
    atualizarDica(dt);
    perigoPerto =
      modo === 'sobrevivencia' &&
      replicaCriaturas.lista.some(
        (c) =>
          c.tipo === 'espectro' &&
          c.estado === 'perseguir' &&
          Math.hypot(c.x - j.x, c.z - j.z) < 14,
      );
    const vistos = replicaCriaturas.lista as unknown as Criatura[];
    renderCriaturas.atualizar(desfile.length ? [...vistos, ...desfile] : vistos, dt, tempo, () =>
      Math.max(0.2, luzJogador * (0.45 + 0.55 * luzDia)),
    );
  };
  estado.criaturas = () =>
    replicaCriaturas.vistas.map((c) => ({
      id: c.id,
      profissao: c.morador?.profissao,
      ...(c.morador ? { morador: `${c.morador.povoado}:${c.morador.n}` } : {}),
      tipo: c.tipo,
      x: c.x,
      y: c.y,
      z: c.z,
      domada: c.domada,
      vida: c.vida,
      criado: !!c.criado,
      estado: c.estado,
    }));
  estado.invocar = (tipo, x, y, z, extra) =>
    enviar({ t: 'depurar', d: { f: 'invocar', tipo, x, y, z, ...extra } });
  estado.darKit = () => enviar({ t: 'depurar', d: { f: 'kit' } });
  estado.crescerLavoura = (segundos) => enviar({ t: 'depurar', d: { f: 'crescer', segundos } });
  estado.pularShow = (s) => enviar({ t: 'depurar', d: { f: 'pularShow', s } });

  // Modo construção (criativo): ferramentas de forma, copiar/colar e espelho.
  const visualConstrucao = criarVisualConstrucao(scene, atlas, textura, (m) =>
    glow.addExcludedMesh(m),
  );
  const FERRAMENTAS: (Ferramenta | 'copiar' | 'colar')[] = [
    'preencher',
    'parede',
    'linha',
    'esfera',
    'esvaziar',
    'copiar',
    'colar',
  ];
  const ROTULOS: Record<string, string> = {
    ...NOMES_FERRAMENTA,
    copiar: 'Copiar região',
    colar: 'Colar construção',
  };
  let modoConstrucao = -1;
  let pontoA: Ponto | null = null;
  let giro = 0;
  function blueprints(): Blueprint[] {
    try {
      return JSON.parse(localStorage.getItem('brumaluz:blueprints') ?? '[]') as Blueprint[];
    } catch {
      return [];
    }
  }
  let blueprintAtual: Blueprint | null = blueprints().at(-1) ?? null;
  function avisarConstrucao(): void {
    const f = modoConstrucao >= 0 ? FERRAMENTAS[modoConstrucao] : null;
    const detalhe = !f
      ? ''
      : f === 'colar'
        ? blueprintAtual
          ? `“${blueprintAtual.nome}” ${blueprintAtual.w}×${blueprintAtual.h}×${blueprintAtual.d} · R gira · clique direito cola`
          : 'Nenhuma construção copiada ainda'
        : pontoA
          ? 'Clique direito no ponto B'
          : 'Clique direito no ponto A';
    window.dispatchEvent(
      new CustomEvent('brumaluz:construcao', {
        detail: { ferramenta: f ? ROTULOS[f] : null, detalhe, espelho: espelho !== null },
      }),
    );
  }
  const toast = (t: string) =>
    window.dispatchEvent(new CustomEvent('brumaluz:toast', { detail: t }));
  function usarConstrucao(): void {
    const a = calcularAlvo();
    if (!a) return;
    const f = FERRAMENTAS[modoConstrucao];
    const noBloco = f === 'copiar' || f === 'esvaziar';
    const p = noBloco ? { x: a.x, y: a.y, z: a.z } : posicaoColocacao(a);
    if (f === 'colar') {
      if (!blueprintAtual) {
        toast('Copie uma região primeiro');
        return;
      }
      const lote: Edicao[] = [];
      for (const e of colar(blueprintAtual, p, giro)) {
        const antes = valorEm(e.p.x, e.p.y, e.p.z);
        if (antes !== e.v) lote.push({ ...e.p, antes, depois: e.v });
      }
      aplicarLote(lote, 'depois');
      historico.registrar(lote);
      // spec 039 (T06): os tapetes da cópia, girados com ela (a camada rente ao chão)
      for (const t of colarTapetes(blueprintAtual, p, giro)) porTapete(t.x, t.y, t.z, t.d, true);
      toast(`Construção colada (${lote.length} blocos)`);
      return;
    }
    if (!pontoA) {
      pontoA = p;
      avisarConstrucao();
      return;
    }
    const b = p;
    if (f === 'copiar') {
      const nome = `Construção ${blueprints().length + 1}`;
      const bp = copiar(nome, pontoA, b, valorEm, cliente.tapetes.todos());
      if (!bp) toast('Região grande demais');
      else {
        blueprintAtual = bp;
        try {
          localStorage.setItem(
            'brumaluz:blueprints',
            JSON.stringify([...blueprints(), bp].slice(-20)),
          );
        } catch {
          // sem armazenamento: fica só nesta sessão
        }
        toast(`“${nome}” copiada (${bp.w}×${bp.h}×${bp.d})`);
      }
    } else {
      const bloco = f === 'esvaziar' ? Bloco.AR : hotbar.blocoAtivo();
      if (!bloco && f !== 'esvaziar') {
        toast('Segure um bloco na mão');
      } else {
        const pts = pontosDaForma(f, pontoA, b);
        if (pts.length === 0) toast('Região grande demais');
        const lote: Edicao[] = [];
        for (const q of pts) {
          const antes = valorEm(q.x, q.y, q.z);
          if ((antes & 255) === bloco || antes === bloco) continue;
          lote.push({ ...q, antes, depois: bloco });
        }
        aplicarLote(lote, 'depois');
        historico.registrar(lote);
        if (lote.length) toast(`${ROTULOS[f]}: ${lote.length} blocos`);
      }
    }
    pontoA = null;
    avisarConstrucao();
  }
  window.addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement)?.closest?.('input, textarea') || e.repeat) return;
    if (document.querySelector('.entrada:not([hidden])')) return;
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && modo === 'criativo') {
      e.preventDefault();
      const l = e.shiftKey ? historico.refazer() : historico.desfazer();
      if (l) {
        aplicarLote(l, e.shiftKey ? 'depois' : 'antes');
        toast(`${e.shiftKey ? 'Refeito' : 'Desfeito'} (${l.length} blocos)`);
      }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY' && modo === 'criativo') {
      e.preventDefault();
      const l = historico.refazer();
      if (l) {
        aplicarLote(l, 'depois');
        toast(`Refeito (${l.length} blocos)`);
      }
      return;
    }
    if (e.code === 'KeyF' && document.pointerLockElement && !document.body.dataset.overlay) {
      usarOuColocar(false);
      return;
    }
    if (modo !== 'criativo') return;
    if (e.code === 'KeyB') {
      modoConstrucao = modoConstrucao + 1 >= FERRAMENTAS.length ? -1 : modoConstrucao + 1;
      pontoA = null;
      avisarConstrucao();
    } else if (e.code === 'KeyN') {
      espelho = espelho === null ? Math.floor(camera.position.x) : null;
      toast(espelho === null ? 'Espelho desligado' : `Espelho no x = ${espelho}`);
      avisarConstrucao();
    } else if (e.code === 'KeyR' && modoConstrucao >= 0) {
      giro = (giro + 1) % 4;
      toast(`Giro: ${giro * 90}°`);
    }
  });
  let chaveFantasmaMovel = '';
  let cabeFantasmaMovel = true;
  quadroConstrucao = (tempo: number) => {
    const a = alvoDoQuadro();
    const f = modoConstrucao >= 0 ? FERRAMENTAS[modoConstrucao] : null;
    const bloco = hotbar.blocoAtivo();
    const def = obterBlocoDef(bloco);
    const colocar = a ? posicaoDeColocar(a) : null;
    // fantasma só nas ferramentas que constroem várias peças (ou se a pessoa ligar a
    // prévia): no jogo normal basta o contorno no bloco mirado, como no Minecraft
    const ferramentaComFantasma =
      f === 'preencher' || f === 'parede' || f === 'linha' || f === 'esfera';
    const pontoFantasma =
      ferramentaComFantasma || (!f && configAtual?.previaColocar) ? colocar : null;
    // spec 039 (T06): o móvel na mão mostra sempre o fantasma dele inteiro (vermelho se não
    // cabe), no lugar do cubo
    const movelNaMao = !f && !!bloco && (ehMovel(bloco) || bloco === Bloco.TAPETE);
    if (movelNaMao && colocar) {
      const d = metaColocacao(bloco) & 3;
      const j = controle.jogador;
      const k = `${bloco},${colocar.x},${colocar.y},${colocar.z},${d},${edicoes.versaoGeral},${cliente.tapetes.versao},${Math.round(j.x * 4)},${Math.round(j.y * 4)},${Math.round(j.z * 4)}`;
      if (k !== chaveFantasmaMovel) {
        chaveFantasmaMovel = k;
        cabeFantasmaMovel = movelCabe(bloco, colocar.x, colocar.y, colocar.z, d);
      }
      moveis.fantasma(bloco, colocar.x, colocar.y, colocar.z, d, cabeFantasmaMovel);
      estado.fantasmaMovel = { bloco, x: colocar.x, y: colocar.y, z: colocar.z, d, cabe: cabeFantasmaMovel };
    } else {
      moveis.fantasma(null);
      estado.fantasmaMovel = null;
    }
    // spec 016: na passagem (ou na casa do mundo) o fantasma fica de outra cor: ali não vai
    const proibido =
      !!pontoFantasma &&
      !!bloco &&
      recusaColocar(regra, voce, pontoFantasma.x, pontoFantasma.y, pontoFantasma.z, bloco) !== null;
    visualConstrucao.fantasma(
      movelNaMao ? null : pontoFantasma,
      bloco && def && !def.planta ? bloco : null,
      tempo,
      proibido,
    );
    if (!f || !a) {
      visualConstrucao.caixa(null, null, BRANCO);
    } else if (f === 'colar' && blueprintAtual) {
      const p = colocar!;
      const w = giro % 2 ? blueprintAtual.d : blueprintAtual.w;
      const d = giro % 2 ? blueprintAtual.w : blueprintAtual.d;
      visualConstrucao.caixa(
        p,
        { x: p.x + w - 1, y: p.y + blueprintAtual.h - 1, z: p.z + d - 1 },
        new Color3(0.5, 0.9, 1),
      );
    } else {
      const atual = f === 'copiar' || f === 'esvaziar' ? { x: a.x, y: a.y, z: a.z } : colocar!;
      const cor =
        f === 'esvaziar'
          ? new Color3(1, 0.4, 0.35)
          : f === 'copiar'
            ? new Color3(0.5, 0.9, 1)
            : new Color3(1, 0.85, 0.4);
      visualConstrucao.caixa(pontoA ?? atual, atual, cor);
    }
  };

  // Modo foto: câmera livre, filtros, desfoque e captura.
  const modoFoto = criarModoFoto({
    scene,
    canvas,
    camera,
    cameraVisao,
    pipeline,
    teclas: controle.teclas,
    alvo: calcularAlvo,
    pausarDia: (p) => {
      estado.pausarDia = p;
    },
    boneco: () => ({
      x: controle.jogador.x,
      y: controle.jogador.y,
      z: controle.jogador.z,
      yaw: animador.yaw(),
    }),
    apontar: (y, p) => controle.apontar(y, p),
  });
  estado.modoFoto = modoFoto;
  quadroFotoRef = modoFoto.quadro;
  fotoPosRef = modoFoto.posicao;

  // Mapa: cores de um chunk visto de cima (relevo e água)
  estado.mapaChunk = (cx: number, cz: number) => amostrarMapaChunk(provedor, blocoEm, cx, cz);

  // Controle direto (toque e gamepad): sem pointer lock
  estado.controleDireto = {
    olhar: (dx, dy) => controle.girar(dx, dy),
    mover: (frente, direita) => {
      const t = controle.teclas;
      // (o controle macio, para guiar o carrinho do bate-bate devagar ou depressa)
      analogico.frente = frente;
      analogico.direita = direita;
      t.frente = frente > 0.25;
      t.tras = frente < -0.25;
      t.direita = direita > 0.25;
      t.esquerda = direita < -0.25;
    },
    tecla: (acao, ativo) => {
      // pular passa pela detecção de toque duplo (voo no criativo)
      if (acao === 'pular') controle.pular(ativo);
      else controle.teclas[acao] = ativo;
    },
    quebrar: (ativo) => {
      // spec 026 (parte 2): sentado num brinquedo do parque, o dedo é do brinquedo
      // (spec 027, parte 3: e num passeio da festa)
      if (ativo && sentadaNoBrinquedo()) {
        // (T36: no trem, o clique também é o tchau aos fantasminhas, como o toque)
        if (passeiosBaile?.noLugar()) tchauNoTunel();
        return;
      }
      if (ativo) {
        if (amigoNaMira()) return;
        // no toque, segurar com comida na mão come em vez de quebrar (spec 032: em todo modo)
        if (comidaNaMao()) {
          comecarRefeicao();
          return;
        }
        if (!atacarNaMira()) minerador.pressionar();
      } else {
        minerador.soltar();
      }
    },
    usar: () => {
      if (toqueNoBrinquedo()) return;
      usarOuColocar(false);
    },
    mirar: (x, y) => {
      pontoToque = { x, y };
      alvoDoToque = null;
      mirarToque(x, y);
    },
    soltarMira: () => {
      pontoToque = null;
      raioToque = null;
      alvoMemoQuadro = -1;
    },
    zoom: (fator) => {
      if (Number.isFinite(fator) && fator > 0) orbita.definirZoom(orbita.zoom() * fator);
    },
    arrastar: (ativo) => {
      arrastandoCamera = ativo;
    },
    tocar: () => {
      // spec 026 (parte 2): sentado num brinquedo do parque, o toque é o "tum" (bate-bate), o
      // empurrãozinho (roda-gigante) ou o realejo (carrossel); o arrastar continua da câmera
      if (toqueNoBrinquedo()) return;
      // o corpo vira para o bloco tocado durante a animação (a mira do dedo solta já)
      const a = raioToque ? calcularAlvo() : null;
      const agora = performance.now();
      if (a) alvoDoToque = { ...a, ate: agora + 900, ateDica: agora + 2500 };
      if (amigoNaMira() || !atacarNaMira()) usarOuColocar(false);
    },
    dedoLonge: () =>
      // (sentado num brinquedo do parque nada está "longe": o toque é do brinquedo)
      // (spec 027, parte 3: nem num passeio da festa)
      !sentadaNoBrinquedo() &&
      raioToque !== null &&
      !alvoComDistancia() &&
      !criaturaApontada() &&
      !comidaNaMao() &&
      // (spec 037: o dedo num fantasma da obra no ar, sem bloco perto atrás, não é "longe")
      !(podeEncherObra() && fantasmaNaMira()) &&
      blocoLongeNoRaio(raioToque),
    avisarLonge: () => tocarSom(motorAudio, 'recusa'),
    voando: () => !!controle.jogador.voando,
  };

  // Nascimento: sem posição salva, garante que o jogador comece em ar livre.
  if (!dadosIniciais?.jogador) estado.teleportar?.(controle.jogador.x, controle.jogador.z);

  // Salvamento: o núcleo devolve o mundo (blocos, baús, criaturas, inventário, vida,
  // dia, clima); a cena junta a câmera e o que é só do jogador (diário, mapa, barra).
  function pedirNucleo(): Promise<SalvoNucleo> {
    enviarTelemetria(true);
    return cliente.pedirSalvamento();
  }
  async function coletarDados(): Promise<DadosMundo> {
    const j = controle.jogador;
    const nucleo = await pedirNucleo();
    const extras: Record<string, unknown> = { ...(dadosIniciais?.extras ?? {}) };
    for (const [k, sv] of salvaveis) extras[k] = sv.salvar();
    Object.assign(extras, nucleo.extras);
    extras['inventario'] = {
      ...((nucleo.extras['inventario'] as object | undefined) ?? {}),
      ativo: hotbar.ativo,
    };
    return {
      versao: 1,
      edicoes: nucleo.edicoes,
      jogador: { x: j.x, y: j.y, z: j.z, yaw: camera.rotation.y, pitch: camera.rotation.x },
      hora: nucleo.hora,
      extras,
    };
  }
  function miniatura(): string | undefined {
    try {
      const c = document.createElement('canvas');
      c.width = 320;
      c.height = 180;
      const ctx = c.getContext('2d');
      if (!ctx) return undefined;
      scene.render();
      const escala = Math.max(320 / canvas.width, 180 / canvas.height);
      const w = canvas.width * escala;
      const h = canvas.height * escala;
      ctx.drawImage(canvas, (320 - w) / 2, (180 - h) / 2, w, h);
      return c.toDataURL('image/jpeg', 0.7);
    } catch {
      return undefined;
    }
  }
  let salvando: Promise<void> | null = null;
  async function salvar(comMiniatura = true): Promise<boolean> {
    // na nuvem o servidor grava sozinho a cada poucos segundos (spec 041: a visita não recebe o
    // código, e o mundo dela fica sem `nuvem`; a conexão sem repositório já diz que é na nuvem)
    if (opcoes.conexao && !opcoes.repo) return true;
    const repo = opcoes.repo;
    const mundo = opcoes.mundo;
    if (!repo || !mundo || !estado.ready) return false;
    if (salvando) await salvando;
    // a miniatura sai do quadro de agora; os dados chegam do núcleo logo depois
    const foto = comMiniatura ? miniatura() : undefined;
    salvando = coletarDados().then((d) => repo.salvar(mundo.id, d, foto));
    try {
      await salvando;
      estado.ultimoSalvamento = Date.now();
      window.dispatchEvent(new CustomEvent('brumaluz:salvo'));
      return true;
    } catch {
      return false;
    } finally {
      salvando = null;
    }
  }

  // Modos: criativo voa; sobrevivência tem vida, fome, ar, queda e morte (no núcleo).
  controle.definirVoo(modo === 'criativo');
  const sobrevivenciaCliente: SobrevivenciaCliente = {
    get estado() {
      return cliente.sobrevivencia;
    },
    dano: (qtd, causa = 'outro') => enviar({ t: 'depurar', d: { f: 'dano', qtd, causa } }),
    // testes: um pulo (correndo gasta mais fome), contado na próxima telemetria
    pulo: (correndo = false) => {
      pulos++;
      if (correndo) puloCorrendo = true;
      enviarTelemetria(true);
    },
  };
  estado.sobrevivencia = sobrevivenciaCliente;
  estado.definirSpawn = (x, z) => enviar({ t: 'depurar', d: { f: 'spawn', x, z } });
  estado.renascer = () => {
    quedas = [];
    renascerPedidoEm = performance.now();
    enviar({ t: 'renascer' });
  };
  /**
   * Spec 016: "Voltar para casa" (pausa e roda do menu). O núcleo leva (e confere o
   * intervalo); aqui só o aviso: saindo agora, ou "espera um pouquinho".
   */
  let voltouCasaEm = -Infinity;
  estado.voltarCasa = () => {
    if (sobrevivenciaCliente.estado.morto) return;
    const agora = performance.now() / 1000;
    if (agora - voltouCasaEm < ESPERA_VOLTA_CASA) {
      toast(AVISO_ESPERA_CASA);
      return;
    }
    voltouCasaEm = agora;
    toast(AVISO_VOLTA_CASA);
    enviarTelemetria(true);
    enviar({ t: 'voltarCasa' });
  };
  window.addEventListener('brumaluz:voltarCasa', () => estado.voltarCasa?.());

  // Telemetria: o corpo do jogador anda aqui (resposta imediata); o núcleo recebe
  // a posição e o que pesa na sobrevivência (quedas, pulos, golpes, água).
  let quedas: number[] = [];
  let pulos = 0;
  let puloCorrendo = false;
  let golpes = 0;
  let ultimaTelemetria = -1;
  barramento.ouvir('golpe', () => golpes++);
  function enviarTelemetria(forcar = false): void {
    const agora = performance.now() / 1000;
    if (!forcar && agora - ultimaTelemetria < PASSO) return;
    ultimaTelemetria = agora;
    const j = controle.jogador;
    const olhos = camera.position;
    enviar({
      t: 'jogador',
      x: j.x,
      y: j.y,
      z: j.z,
      yaw: camera.rotation.y,
      pitch: camera.rotation.x,
      olhos: olhos.y,
      noChao: j.noChao,
      voando: !!j.voando,
      vel: velocidadeHoriz,
      correndo: corrida || puloCorrendo,
      submerso:
        blocoEm(Math.floor(olhos.x), Math.floor(olhos.y), Math.floor(olhos.z)) === Bloco.AGUA,
      quedas,
      pulos,
      golpes,
      slot: hotbar.ativo,
      raio: raioChunks,
    });
    quedas = [];
    pulos = 0;
    puloCorrendo = false;
    golpes = 0;
  }
  // testes: espera o núcleo ter processado tudo o que foi mandado (e o quadro seguinte)
  estado.sincronizar = async () => {
    await cliente.pedirSalvamento();
    const n = cliente.quadrosRecebidos;
    const fim = performance.now() + 5000;
    while (cliente.quadrosRecebidos < n + 2 && performance.now() < fim)
      await new Promise((r) => setTimeout(r, 20));
  };
  quadroSobrevivencia = () => {
    const r = controle.resultado;
    // só a queda do passo que rodou agora (parado, o resultado é o do último passo: a
    // queda que desmaiou contaria de novo depois de renascer)
    if (fisicaRodou && r.aterrissou && r.queda > 0) quedas.push(r.queda);
    enviarTelemetria();
  };

  const sincronia = cliente.sincronia;
  const conteinerAberto = () => cliente.conteiner;

  const criaturaPorId = (id: number) => replicaCriaturas.lista.find((c) => c.id === id);
  /** O volume do golpe ou da derrota de um bicho: o meu tem piso; o dos outros, pela distância. */
  const golpeMeu = (id: number) => id === meuAlvo.id && performance.now() - meuAlvo.em < MEU_GOLPE_MS;
  const volumeDoGolpe = (id: number) => {
    const c = criaturaPorId(id);
    return volumeDoGolpeNoBicho(c ? volumeDaDistancia(c) : null, golpeMeu(id));
  };
  // ------------------------------------------------ canteiro de obras (spec 014, T06)

  const cidadeObra = cidadeDoMundo(semente);
  // spec 031: o bolo do canto das missões do Doce Reino (os mesmos fantasmas da obra)
  const boloCanto: readonly CelulaPlanejada[] = (cantoDoMundo(semente)?.bolo ?? []).map((c) => ({
    ...c,
    canteiro: CANTEIRO_BOLO,
    meta: 0,
  }));
  const fantasmas =
    cidadeObra || boloCanto.length
      ? criarFantasmasObra(scene, (m) => glow.addExcludedMesh(m))
      : null;
  if (cidadeObra) criarProgressoObra();
  // spec 014 (T14): os carrinhos e ônibus, sólidos para o boneco e para a câmera
  if (cidadeObra) {
    const rv = criarRenderVeiculos(
      scene,
      cidadeObra,
      cliente.veiculos,
      // 014d: a lataria tapa o brilho das luzes de trás (não é excluída: entra preta)
      tapaOGlow,
      // 014c: nada de veículo em cima de chão que ainda não foi desenhado
      (x, z) => malhas.has(chave(Math.floor(x / 16), Math.floor(z / 16))),
    );
    renderVeiculos = rv;
    caixasVeiculosPerto = () => rv.caixasPerto(controle.jogador.x, controle.jogador.z);
    estado.veiculos = () => rv.lista();
    estado.custoVeiculos = () => rv.custo();
    estado.eventosVeiculos = [];
    estado.poseVeiculo = (id, s) => rv.poseEm(id, s);
    estado.veiculosForaDaPista = () => rv.foraDaPista();
    // os sons: motores, buzina, freio a ar, "uí-uí" e a musiquinha do sorvete
    const tocadosVeiculos: string[] = [];
    somVeiculos = criarSomVeiculos({
      motor: motorAudio,
      base: import.meta.env.BASE_URL ?? '/',
      // o motor se ouve com a música: a trilha abaixa com um carrinho andando perto
      aoAbaixarTrilha: (f) => ambiente?.definirAbaixar(f),
      aoTocar: ehTesteDeTela()
        ? (id) => {
            tocadosVeiculos.push(id);
            if (tocadosVeiculos.length > 300) tocadosVeiculos.shift();
          }
        : undefined,
    });
    const cfg = configAtual as Config | null;
    if (cfg) somVeiculos.definirVolumes(cfg.volumeMusica, cfg.volumeAmbiente);
    if (estado.ready) somVeiculos.carregar();
    window.addEventListener('pagehide', () => somVeiculos?.liberar());
    if (ehTesteDeTela()) {
      estado.somVeiculos = () => ({ ...somVeiculos!.info(), tocados: tocadosVeiculos.slice() });
      estado.calarVeiculos = (m) => somVeiculos!.definirMudo(m);
      estado.tocarSorvete = (q) => somVeiculos!.tocarSorvete(q);
      estado.tocarToqueVeiculo = (q) => somVeiculos!.tocarToque(q);
      // a régua: o volume da trilha e da natureza (null: o das Configurações)
      estado.volumesAmbiente = (musica, natureza, falas = null) => {
        const c = configAtual as Config | null;
        ambiente?.definirVolumes(
          musica ?? c?.volumeMusica ?? 0.6,
          natureza ?? c?.volumeAmbiente ?? 0.8,
        );
        // as vozes dos bichos e dos moradores (a régua mede só a rua contra a trilha)
        motorAudio.definirVolume('vozes', falas ?? c?.volumeVozes ?? 1);
      };
    }
  }
  /** Onde a criança ouve (o boneco) e a direita da câmera que se vê. */
  const ouvinteVeiculos: Ouvinte = { x: 0, z: 0, rx: 1, rz: 0 };
  const direitaCamera = new Vector3();
  function atualizarOuvinte(): Ouvinte {
    const cam = scene.activeCamera ?? camera;
    cam.getDirectionToRef(Vector3.RightReadOnly, direitaCamera);
    ouvinteVeiculos.x = controle.jogador.x;
    ouvinteVeiculos.z = controle.jogador.z;
    ouvinteVeiculos.rx = direitaCamera.x;
    ouvinteVeiculos.rz = direitaCamera.z;
    return ouvinteVeiculos;
  }
  let somVeiculosEm = -Infinity;
  let encostadoAntes: number | null = null;
  /** Os sons dos veículos, 20 vezes por segundo, e o "toc" do esbarrão. */
  function quadroSomVeiculos(): void {
    if (!somVeiculos || !renderVeiculos) return;
    const agora = performance.now() / 1000;
    const j = controle.jogador;
    const enc = renderVeiculos.encostado(j.x, j.y, j.z);
    if (enc !== null && enc !== encostadoAntes) {
      const ve = renderVeiculos.lista().find((v) => v.id === enc);
      if (ve) somVeiculos.esbarrao(ve, atualizarOuvinte(), agora);
    }
    encostadoAntes = enc;
    if (agora - somVeiculosEm < 0.05) return;
    somVeiculosEm = agora;
    somVeiculos.quadro(
      renderVeiculos.lista().filter((v) => v.ativo),
      atualizarOuvinte(),
      agora,
    );
  }
  /** Até onde os fantasmas aparecem (do centro da obra). */
  const RAIO_FANTASMAS = 24;
  /** Um aviso de bloco errado a cada 3 s, no máximo. */
  const ESPERA_AVISO_OBRA = 3000;
  let avisoObraEm = -Infinity;
  /** Fantasmas das obras abertas perto (refeitos quando o mundo muda). */
  let listaFantasmas: (CelulaPlanejada & { pulsa: boolean })[] = [];
  let chaveFantasmas = '';
  let progressoVisto: number | null = null;
  let coretoDentro = false;
  let coretoTocouEm = -Infinity;
  const vaziaNaObra = (c: CelulaPlanejada) => !mesmoBlocoDaObra(blocoEm(c.x, c.y, c.z), c.bloco);

  function atualizarFantasmas(tempo: number): void {
    if ((!cidadeObra && !boloCanto.length) || !fantasmas) return;
    const j = controle.jogador;
    const k = `${edicoes.versaoGeral},${versaoDasObras()},${Math.floor(j.x / 4)},${Math.floor(j.z / 4)}`;
    if (k !== chaveFantasmas) {
      chaveFantasmas = k;
      const lista: (CelulaPlanejada & { pulsa: boolean })[] = [];
      let fracao: number | null = null;
      let melhor = Infinity;
      // spec 031: o bolo (vazio ou pela metade), sempre à vista perto da mesa
      const vaziasBolo = boloCanto.filter(vaziaNaObra);
      if (
        vaziasBolo.length &&
        Math.hypot(vaziasBolo[0].x - j.x, vaziasBolo[0].z - j.z) < RAIO_FANTASMAS
      ) {
        const camada = Math.min(...vaziasBolo.map((c) => c.camada));
        for (const c of vaziasBolo) lista.push({ ...c, pulsa: c.camada === camada });
      }
      for (const n of cidadeObra ? canteirosAbertos() : []) {
        const centro = centroDaObra(cidadeObra!, n);
        if (!centro) continue;
        const d = Math.hypot(centro[0] - j.x, centro[2] - j.z);
        if (d > RAIO_FANTASMAS) continue;
        const celulas = celulasPlanejadas(cidadeObra!, n);
        const vazias = celulas.filter(vaziaNaObra);
        const camada = Math.min(...vazias.map((c) => c.camada));
        for (const c of vazias) lista.push({ ...c, pulsa: c.camada === camada });
        if (d < melhor) {
          melhor = d;
          fracao = 1 - vazias.length / celulas.length;
        }
      }
      listaFantasmas = lista;
      fantasmas.definir(lista);
      estado.fantasmasPerto = () =>
        [...listaFantasmas]
          .sort((a, b) => a.camada - b.camada)
          .map((c) => ({ x: c.x, y: c.y, z: c.z, bloco: c.bloco, canteiro: c.canteiro }));
      estado.fantasmasObra = lista.length;
      if (fracao !== progressoVisto) {
        progressoVisto = fracao;
        window.dispatchEvent(new CustomEvent('brumaluz:progressoObra', { detail: fracao }));
      }
    }
    // spec 037: de dentro, os fantasmas colados nos olhos somem (o da mira fica à vista), a obra
    // fica mais leve e segue a luz do lugar; e, sem fantasma bem na mira (o celular, sem o dedo na
    // tela), o próximo bloco é marcado: o da camada da vez mais perto do meio da vista, ao alcance
    const deDentroObra = primeiraPessoa.fracao() > 0.5;
    const m = podeEncherObra() ? (fantasmaNaMira() ?? (deDentroObra ? proximoBlocoDaObra() : null)) : null;
    const emPeObra = canvas.clientHeight > canvas.clientWidth;
    fantasmas.quadro(
      tempo,
      m,
      deDentroObra ? cameraVisao.globalPosition : null,
      luzJogador * (0.45 + 0.55 * luzDia),
      // (em pé: a tela mais alta que larga; o próximo bloco perto vira as quinas)
      emPeObra,
      // (portão, 5ª rodada: as quinas só inteiras na área livre, longe dos botões e da borda)
      deDentroObra && emPeObra && m
        ? { w: canvas.clientWidth, h: canvas.clientHeight, obstaculos: bracoPP?.obstaculos() ?? [] }
        : null,
    );
    // o coreto feito toca a musiquinha quando alguém entra nele (uma vez a cada 20 s)
    if (cidadeObra && situacaoDoCanteiro(6) === 'feita') {
      const centro = centroDaObra(cidadeObra, 6);
      const dentro = !!centro && Math.abs(centro[0] - j.x) < 2.6 && Math.abs(centro[2] - j.z) < 2.6;
      if (dentro && !coretoDentro && tempo - coretoTocouEm > 20) {
        coretoTocouEm = tempo;
        musiquinhaDoCoreto(motorAudio, 1, somObraGravado);
      }
      coretoDentro = dentro;
    }
  }

  /** Com a colher ou um bloco na mão, a mira prefere os fantasmas. */
  function podeEncherObra(): boolean {
    if (!listaFantasmas.length) return false;
    // spec 031: no bolo, quem tem a missão põe com a mão vazia (o núcleo confere)
    if (estado.boloLiberado && listaFantasmas.some((c) => c.canteiro === CANTEIRO_BOLO))
      return true;
    const p = hotbar.pilhaAtiva();
    return p?.item === COLHER_PEDREIRO || hotbar.blocoAtivo() !== Bloco.AR;
  }

  /** O fantasma da mira (o do dedo, com o ímã de meio bloco; o do centro, em cheio). */
  function fantasmaNaMira(): CelulaPlanejada | null {
    const r = raioMira();
    const toque = raioToque !== null;
    const olhos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    const s = mirarDaCamera(r.origem, r.direcao, olhos, ALCANCE_VER_LONGE, (x, y, z) =>
      ehAlvo(blocoEm(x, y, z)),
    );
    const solido = s ? (entradaNaCaixa(r.origem, r.direcao, s) ?? Infinity) : Infinity;
    return fantasmaNoRaio(r.origem, r.direcao, listaFantasmas, {
      limite: 40,
      ima: toque ? 0.5 : 0,
      solido,
      // o fantasma em que o boneco está não enche (o núcleo recusaria: o corpo ocupa a célula)
      alcanca: (c) =>
        !colocacaoBloqueada(c, controle.jogador) &&
        (toque
          ? clienteAlcanca(olhos, c.x, c.y, c.z)
          : alcancaDosOlhos(olhos, c.x, c.y, c.z, ALCANCE_MIRA + MEIA_DIAGONAL)),
      // spec 037: entre os que o ímã do dedo pega, o que já encosta num bloco
      apoiado: (c) => temApoio(c, blocoEm),
    });
  }

  /**
   * Spec 037: de dentro, o próximo bloco da obra (só para mostrar, sem mudar o que o toque põe):
   * entre os fantasmas da camada da vez ao alcance, o mais perto do meio da vista, a até 35° dele.
   */
  function proximoBlocoDaObra(): CelulaPlanejada | null {
    const olhos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    const v = cameraVisao.globalPosition;
    const d = direcaoDoOlhar(camera.rotation.y, camera.rotation.x);
    let melhor: CelulaPlanejada | null = null;
    let menor = Math.cos((35 * Math.PI) / 180);
    for (const c of listaFantasmas) {
      if (!c.pulsa || colocacaoBloqueada(c, controle.jogador) || !clienteAlcanca(olhos, c.x, c.y, c.z)) continue;
      const dx = c.x + 0.5 - v.x;
      const dy = c.y + 0.5 - v.y;
      const dz = c.z + 0.5 - v.z;
      const cos = (dx * d.x + dy * d.y + dz * d.z) / (Math.hypot(dx, dy, dz) || 1);
      if (cos > menor) {
        menor = cos;
        melhor = c;
      }
    }
    return melhor;
  }

  /** Bloco errado: o fantasma treme, o balão mostra o certo e pisca a casinha dele. */
  function avisarObra(certo: number | undefined, c: { x: number; y: number; z: number } | null) {
    const agora = performance.now();
    if (c && certo !== undefined) fantasmas?.avisar(c.x, c.y, c.z, certo, agora / 1000);
    if (agora - avisoObraEm < ESPERA_AVISO_OBRA) return;
    avisoObraEm = agora;
    avisosProtecao.avisar(
      certo !== undefined
        ? { motivo: 'obra', lugar: 'cidade', certo }
        : { motivo: 'obra', lugar: 'cidade' },
    );
    humDoPedreiro(motorAudio, 1, somObraGravado);
    if (certo === undefined) return;
    // o pedreiro aponta para a obra
    const ped = replicaCriaturas.lista.find(
      (q) => q.morador?.povoado === 'cidade' && q.morador.n === 0,
    );
    if (ped) gestos?.evento({ e: 'gesto', gesto: 'apontar', criatura: ped.id });
    // a casinha do bloco certo pisca (ou a da colher)
    let slot = -1;
    for (let i = 0; i < 9 && slot < 0; i++)
      if (blocoDoItem(inventario.obter(i)?.item ?? '') === certo) slot = i;
    for (let i = 0; i < 9 && slot < 0; i++)
      if (inventario.obter(i)?.item === COLHER_PEDREIRO) slot = i;
    if (slot >= 0) window.dispatchEvent(new CustomEvent('brumaluz:piscarSlot', { detail: slot }));
  }

  /** Enche o fantasma (com a colher ou o bloco certo); bloco errado não vai. */
  function encherFantasma(c: CelulaPlanejada): boolean {
    const colher = hotbar.pilhaAtiva()?.item === COLHER_PEDREIRO;
    const doBolo = c.canteiro === CANTEIRO_BOLO && !!estado.boloLiberado;
    if (!colher && !doBolo && hotbar.blocoAtivo() !== c.bloco) {
      avisarObra(c.bloco, c);
      barramento.emitir('recusa', { motivo: 'colocar' });
      return true;
    }
    // spec 037: a planta segue a planta (sem apoio), mas nunca em cima de um amigo ou bicho
    if (naoEntraAqui(c.bloco, [c], true)) {
      barramento.emitir('recusa', { motivo: 'colocar' });
      return true;
    }
    const id = proximoId();
    prever(id, c.x, c.y, c.z, c.bloco, c.meta);
    enviarTelemetria(true);
    enviar({
      t: 'colocar',
      id,
      x: c.x,
      y: c.y,
      z: c.z,
      bloco: c.bloco,
      meta: c.meta,
      slot: hotbar.ativo,
    });
    const celulas =
      c.canteiro === CANTEIRO_BOLO
        ? boloCanto
        : cidadeObra
          ? celulasPlanejadas(cidadeObra, c.canteiro)
          : [];
    plimDaObra(
      motorAudio,
      celulas.length - celulas.filter(vaziaNaObra).length,
      celulas.length,
      1,
      somObraGravado,
    );
    barramento.emitir('colocacao', { x: c.x, y: c.y, z: c.z, bloco: c.bloco });
    estado.obraColocados = (estado.obraColocados ?? 0) + 1;
    return true;
  }

  /** Os chunks que a obra feita (e o canteiro que abriu) mudam: gera e remalha de novo. */
  function regerarCanteiros(canteiros: readonly number[]): void {
    if (!cidadeObra) return;
    const chunks = new Map<string, [number, number]>();
    for (const n of canteiros)
      for (const [cx, cz] of chunksDoCanteiro(cidadeObra, n)) chunks.set(chave(cx, cz), [cx, cz]);
    const esquecer = [...chunks.keys()];
    for (const w of [worker, workerEdicao]) w.postMessage({ obras: obrasFeitas(), esquecer });
    for (const [cx, cz] of chunks.values()) {
      provedor.esquecer(cx, cz);
      edicoes.tocar?.(cx, cz);
    }
    const remalhar = new Map<string, { cx: number; cz: number }>();
    for (const [cx, cz] of chunks.values())
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++)
          remalhar.set(chave(cx + dx, cz + dz), { cx: cx + dx, cz: cz + dz });
    for (const [k, c] of remalhar) {
      if (!malhas.has(k) && !pedidos.has(k)) continue;
      prioritarios.add(k);
      pedidos.add(k);
      remalhaPendente.set(k, c);
    }
    if (!envioAgendado) {
      envioAgendado = true;
      queueMicrotask(enviarRemalhas);
    }
  }

  /** A placa "Feita por ..." de cada obra feita (em cima da placa do canteiro). */
  function placaDaObra(n: number): void {
    const l = cidadeObra ? loteDoCanteiro(cidadeObra, n) : undefined;
    const o = obrasDoMundo.get(n);
    if (!l || !o?.feita || !fantasmas || !cidadeObra) return;
    const [x, z] = noLoteObra(l, 5, 0);
    const fora = l.porta === 'n' ? -1 : 1;
    fantasmas.placa(
      n,
      x + 0.5,
      cidadeObra.h + 1 + 2.75,
      z + 0.5 + fora * 0.05,
      l.porta === 'n' ? 0 : Math.PI,
      o.nomes,
    );
  }
  for (const n of obrasDoMundo.keys()) placaDaObra(n);

  /** Confete de pedacinhos de tijolo e folhas por cima da obra, em ondas (até uns 3 s). */
  function festaDaObra(n: number, grande: boolean): void {
    const centro = cidadeObra ? centroDaObra(cidadeObra, n) : null;
    if (!centro) return;
    const cores: [number, number, number][] = [
      [0.86, 0.32, 0.26],
      [0.95, 0.55, 0.2],
      [0.42, 0.72, 0.25],
      [1, 0.84, 0.35],
      [0.4, 0.62, 1],
    ];
    const ondas = grande ? 8 : 5;
    for (let w = 0; w < ondas; w++)
      setTimeout(() => {
        pool.emitir(
          Array.from({ length: 14 }, (_, i) => {
            const ang = (i / 14) * Math.PI * 2 + rngFx() * 0.6;
            const v = 1.4 + rngFx() * 2;
            return {
              x: centro[0] + (rngFx() - 0.5) * 3,
              y: centro[1] + 1.5,
              z: centro[2] + (rngFx() - 0.5) * 3,
              vx: Math.cos(ang) * v,
              vy: 3 + rngFx() * 2.5,
              vz: Math.sin(ang) * v,
              cor: cores[(i + w) % cores.length],
              tipo: CONFETE,
            };
          }),
        );
      }, w * 380);
    // o tapume e o andaime somem num sopro de poeira
    const l = cidadeObra ? loteDoCanteiro(cidadeObra, n) : undefined;
    if (l)
      for (let i = 0; i < 8; i++) {
        const [x, z] = noLoteObra(l, i % 2 ? 0 : 7, i);
        aplicarPlano('quebra', { x, y: cidadeObra!.h + 1, z, bloco: Bloco.TAPUME });
      }
  }

  /**
   * A obra ficou pronta: vira parte da cidade (como no núcleo). As células planejadas saem das
   * edições, os chunks dela (e do canteiro que abriu) são gerados de novo, e a placa aparece.
   * Do evento da obra (com a festa) e da volta (spec 035, sem festa nem som).
   */
  function obraFicouPronta(canteiro: number, nomes: string[]): void {
    if (!cidadeObra) return;
    const antes = canteirosAbertos();
    obrasDoMundo.set(canteiro, { nomes, feita: true });
    definirObrasFeitas([...obrasDoMundo].filter(([, o]) => o.feita).map(([n]) => n));
    const abriram = canteirosAbertos().filter((k) => !antes.includes(k));
    for (const c of celulasPlanejadas(cidadeObra, canteiro)) edicoes.remover?.(c.x, c.y, c.z);
    regerarCanteiros([canteiro, ...abriram]);
    placaDaObra(canteiro);
    estado.obrasFeitas = obrasFeitas();
  }

  /** O evento da obra: o progresso dos outros, a camada fechada e a obra feita. */
  function eventoObra(e: Extract<EventoNucleo, { e: 'obra' }>): void {
    if (!cidadeObra) return;
    const centro = centroDaObra(cidadeObra, e.canteiro);
    const j = controle.jogador;
    const perto = !!centro && Math.hypot(centro[0] - j.x, centro[2] - j.z) <= 32;
    if (!e.feita) {
      // o "plim" de quem pôs já saiu na previsão; o dos amigos sai aqui (se perto)
      if (!e.meu && perto && e.x !== undefined) {
        plimDaObra(motorAudio, e.cheias, e.total, 0.7, somObraGravado, {
          x: e.x + 0.5,
          y: e.y! + 0.5,
          z: e.z! + 0.5,
        });
        aplicarPlano('colocacao', { x: e.x, y: e.y!, z: e.z!, bloco: Bloco.TIJOLOS });
      }
      // (spec 040: a obra soa dela)
      if (e.camada && perto)
        acordeDaCamada(motorAudio, 1, somObraGravado, { x: centro![0], z: centro![2] });
      return;
    }
    obraFicouPronta(e.canteiro, e.nomes ?? []);
    const todas = obrasFeitas().length >= 6;
    if (perto) {
      festaDaObra(e.canteiro, todas);
      taDa(motorAudio, todas, 1, somObraGravado, { x: centro![0], z: centro![2] });
      // a criança também bate palmas (sem travar o controle)
      gestos?.evento({ e: 'gesto', gesto: 'aplaudir', jogador: voce });
    }
    window.dispatchEvent(
      new CustomEvent('brumaluz:obra', {
        detail: { canteiro: e.canteiro, feita: true, meu: !!e.ajudou, nomes: e.nomes ?? [] },
      }),
    );
    for (const id of e.recompensa ?? [])
      window.dispatchEvent(new CustomEvent('brumaluz:desbloqueio', { detail: { id } }));
  }

  /** Spec 014 (T14): o som de um evento de veículo (buzina, freio a ar, uí-uí, musiquinha). */
  function somDoVeiculo(e: Extract<EventoNucleo, { e: 'veiculo' }>): void {
    if (!somVeiculos || !renderVeiculos) return;
    const ve = renderVeiculos.lista().find((v) => v.id === e.id);
    somVeiculos.evento(e.o, ve, atualizarOuvinte(), performance.now() / 1000);
  }
  /**
   * Spec 027 (T19): os momentos das missões da festa na tela. A porta da rua abre (e o vizinho dela
   * acena), o docinho voa até a sacola e, na terceira porta, a travessura; a lanterna que contou de
   * novo pisca; o Dudu acena para quem acendeu as cinco; a Lulu achada pula; a rega.
   */
  function eventoDaFesta(e: import('../nucleo/baileMissoes').EventoMissoesBaile): void {
    if (!renderBaile || !planoBaile) return;
    const ouvinte = ouvinteFesta();
    if (e.e === 'bailePorta') {
      const q = planoBaile.pontos.portas[e.i];
      const k = q ? renderBaile.portaDaRua(q.x, q.z) : -1;
      if (k >= 0) renderBaile.abrirPorta(k);
      if (q) acenarBaile(q.vovo ? N_BAILE.vovo : N_BAILE.rua + e.i);
      // T21: a campainha do amigo (a desta criança já tocou no toque)
      if (q && e.quem !== voce) somBaile?.tocar('campainha', { x: q.x, z: q.z }, ouvinte);
    }
    if (e.e === 'baileLanterna') {
      const l = planoBaile.pontos.lanternas[e.i];
      if (l && e.quem !== voce) somBaile?.tocar('lanterna', { x: l[0], z: l[2] }, ouvinte, e.acendeu ? 1 : 0.6);
      renderBaile.piscarLanterna(e.i);
      if (e.conta && e.quem === voce && (cliente.baile.estado?.lc.length ?? 0) >= planoBaile.pontos.lanternas.length)
        acenarBaile(N_BAILE.dudu);
    }
    // T21: o Tufinho mia quando é chamado (o desta criança já miou no toque) e ronrona quando chega
    // em casa; a cópia fugida só soa na tela de quem a tem
    if (e.e === 'baileTufinho' && (!e.copia || e.quem === voce)) {
      if (e.miou && e.quem !== voce) {
        const g = renderBaile.bichos.lista().find((b) => b.nome === 'tufinho');
        if (g) somBaile?.tocar('miau', { x: g.x, z: g.z }, ouvinte);
      }
      if (e.o === 'casa' && e.quem) {
        // (parte 2: a casa dele é o sofá da Vovó)
        const b = planoBaile.dentro.tufinho;
        somBaile?.tocar('ronrono', { x: b[0], z: b[2] }, ouvinte);
      }
    }
    renderBaile.missoes?.evento(e);
  }
  function tratarEvento(e: EventoNucleo): void {
    switch (e.e) {
      // spec 026: a Vila Neon (o final do show, o estojo, a caixa, a lhama, o pôster, o arco)
      case 'vilaArco':
      case 'vilaFinal':
      case 'vilaEstojo':
      case 'vilaCaixa':
      case 'vilaLhama':
      case 'vilaPresente':
        showVila?.evento(e);
        somVila?.evento(e, cliente.vila.tempo(performance.now() / 1000));
        estado.eventosVila?.push({ ...e, recebido: performance.now() / 1000 });
        if ((estado.eventosVila?.length ?? 0) > 200) estado.eventosVila!.splice(0, 100);
        break;
      // spec 027 (T11): o abraço do Bento
      case 'baileAbraco':
      case 'baileSolta':
        abracoBaile?.evento(e);
        // T21: o "fuf" de pelúcia e o "hum-hum" contente do abraço
        if (e.e === 'baileAbraco') somBaile?.tocar('abraco', { x: e.x, z: e.z }, ouvinteFesta());
        break;
      // spec 027, parte 2 (T27): o cabide da loja vestiu (ou tirou) a fantasia desta criança:
      // esta tela veste pela aparência de sempre (e os amigos veem por ela)
      case 'baileCabide':
        if (e.quem === voce) {
          estado.personagem?.definir({ fantasia: e.f ?? undefined });
          // (e grava no aparelho, como uma escolha da aba: recarregar não tira a roupa)
          window.dispatchEvent(new CustomEvent('brumaluz:vestirDoMundo', { detail: { f: e.f } }));
          // (T31: o "plim" de vestir da arara, do pacote do tema; sem ele, o "plim" de antes)
          if (!somBaile) tocarSomInterface('plim');
          else somBaile.tocar('arara', null, null);
          // (portão da parte 2, t32: vestiu, ela vira de frente e a câmera mostra a fantasia)
          if (e.f && !e.tirou) salaBaile?.provar();
          estado.eventosCabide = [...(estado.eventosCabide ?? []).slice(-10), { i: e.i, f: e.f?.id ?? null, tirou: !!e.tirou }];
        }
        break;
      // (T28) uma nota no órgão do castelinho, de quem tocou: todos na sala ouvem (o som e os
      // canos balançando são do desenho e do som da festa, que leem esta lista)
      // (T29) as n6 a n8: a fruta, as bolhas do caldeirão, o instrumento pego e a festa do palco
      // (o desenho da festa liga aqui; os testes leem a lista)
      case 'baileFruta':
      case 'baileCaldeirao':
      case 'baileInstrumento':
      case 'baileFesta':
        estado.eventosFesta = [...(estado.eventosFesta ?? []).slice(-30), { ...e, recebido: performance.now() / 1000 }];
        // (o caldeirão borbulha para todos; com `fim`, as estrelinhas da poção que saiu)
        if (e.e === 'baileCaldeirao') {
          renderBaile?.festa.caldeirao(!!e.fim);
          // (T31: o "blub" da fruta na poção, para todos perto)
          if (planoBaile) {
            const [cx, , cz] = planoBaile.dentro.caldeirao;
            somBaile?.tocar('blub', { x: cx, z: cz }, ouvinteFesta());
          }
        }
        // (o instrumento pego some da tela de quem pegou: o quadro da festa vê pela alma, e aqui na
        // hora, sem esperar a alma)
        if (e.e === 'baileInstrumento' && e.quem === voce && !instrumentosPegos[e.i]) {
          instrumentosPegos[e.i] = true;
          instrumentoPegoEm[e.i] = performance.now() / 1000;
          renderBaile?.festa.instrumentoPego(e.i, true);
        }
        // (a festa do palco: as cópias do desfile e a dança dos moradores; o começo dela no relógio
        // da tela é o agora menos o quanto ela já andou no núcleo)
        if (e.e === 'baileFesta') {
          const agoraTela = performance.now() / 1000;
          const tn = cliente.baile.tempo(agoraTela);
          festaDoPalco(e.tipo, e.quem, tn === null ? agoraTela : agoraTela - Math.max(0, tn - e.desde));
        }
        break;
      case 'baileOrgao':
        estado.eventosOrgao = [...(estado.eventosOrgao ?? []).slice(-30), { quem: e.quem, i: e.i, t: performance.now() / 1000 }];
        // (os canos dão um pulinho, na tela de todos)
        renderBaile?.notaNoOrgao();
        // (T31: a nota certa, o grau da escala maior que o núcleo mandou, para todos na sala)
        if (planoBaile) {
          const o = planoBaile.dentro.orgao;
          somBaile?.tocar('orgao', { x: o.x, z: o.z }, ouvinteFesta(), 1, e.i);
        }
        break;
      // spec 027 (T16): a florzinha da varinha (a mão do amigo sobe; a daqui já subiu no toque)
      case 'baileFlor':
        // T21: as estrelinhas da varinha (a desta criança já soaram no toque)
        if (e.quem !== voce) somBaile?.tocar('varinha', { x: e.x, z: e.z }, ouvinteFesta());
        floresVarinha?.evento(e);
        if (e.quem !== voce) outrosJogadores.animadorDe(e.quem)?.definirCamada(camadaDaVarinha());
        estado.eventosFlor = [...(estado.eventosFlor ?? []).slice(-20), { ...e, t: performance.now() / 1000 }];
        break;
      // spec 027 (T18): as missões n1 a n5 (as portas, as lanternas, a Lulu, a horta, o Tufinho)
      case 'bailePorta':
      case 'baileLanterna':
      case 'baileApagou':
      case 'baileLulu':
      case 'baileHorta':
      case 'baileCarinha':
      case 'baileLampiao':
      case 'baileTufinho':
        eventoDaFesta(e);
        estado.eventosBaile?.push({ ...e, recebido: performance.now() / 1000 });
        if ((estado.eventosBaile?.length ?? 0) > 200) estado.eventosBaile!.splice(0, 100);
        break;
      // spec 027 (parte 3, T33): os passeios de sentar (o "puf" e o descer são da tela; aqui, onde
      // pisar ao descer)
      case 'baileSentou':
        estado.eventosPasseios = [...(estado.eventosPasseios ?? []).slice(-40), { ...e, recebido: performance.now() / 1000 }];
        break;
      case 'baileDesceu':
        if (e.quem === voce) passeiosBaile?.desceu(e.x, e.y, e.z);
        estado.eventosPasseios = [...(estado.eventosPasseios ?? []).slice(-40), { ...e, recebido: performance.now() / 1000 }];
        break;
      // T36: a n9 (o arco aceso ou que pisca, com o tilim da lanterna) e a n10 (o fantasminha que
      // acena de volta para o amigo; o desta criança já acenou no toque)
      case 'baileArco': {
        const a = planoBaile?.passeios.arcos[e.i];
        if (a) {
          arcosNaTela?.piscar(e.i, performance.now() / 1000);
          somBaile?.tocar('lanterna', { x: a.x, z: a.z }, ouvinteFesta(), e.acendeu ? 1 : 0.6);
        }
        estado.eventosVoltas = [...(estado.eventosVoltas ?? []).slice(-40), { ...e, recebido: performance.now() / 1000 }];
        break;
      }
      case 'baileTchau': {
        if (e.quem !== voce && planoBaile) {
          const tn = cliente.baile.tempo(performance.now() / 1000);
          const l = tn === null ? null : amigoNoPasseio(planoBaile, cliente.baile.estado?.pa, e.quem, tn);
          if (l) fantasminhaResponde(l.x, l.z);
        }
        estado.eventosVoltas = [...(estado.eventosVoltas ?? []).slice(-40), { ...e, recebido: performance.now() / 1000 }];
        break;
      }
      case 'veiculo':
        renderVeiculos?.evento(e.id, e.o);
        somDoVeiculo(e);
        estado.eventosVeiculos?.push({ id: e.id, o: e.o, t: performance.now() / 1000 });
        if ((estado.eventosVeiculos?.length ?? 0) > 200) estado.eventosVeiculos!.splice(0, 100);
        break;
      case 'obra':
        eventoObra(e);
        break;
      case 'colher': {
        // a colher do pedreiro chegou: fica na mão, com um brilho e o "plim"
        if (e.slot < 9)
          window.dispatchEvent(new CustomEvent('brumaluz:selecionarSlot', { detail: e.slot }));
        window.dispatchEvent(new CustomEvent('brumaluz:piscarSlot', { detail: e.slot }));
        plimDaColher(motorAudio, somObraGravado);
        estado.colherRecebida = (estado.colherRecebida ?? 0) + 1;
        break;
      }
      case 'gesto': // spec 015: gesto de um amigo ou de um morador que respondeu
        gestos?.evento(e);
        break;
      // spec 026 (parte 2, etapa B): as missões do parque
      case 'vilaBalao':
      case 'vilaPrenda':
      case 'vilaVovo':
      case 'vilaLanche':
        eventoDasMissoes(e);
        estado.eventosVila?.push({ ...e, recebido: performance.now() / 1000 });
        break;
      // 28 nov 2026: o balão de presente solto sobe embora (todos veem); a Dona Flor deu outro
      case 'vilaBalaoSolto':
        missoesVila?.soltar(e.quem, e.x, e.y, e.z);
        estado.eventosVila?.push({ ...e, recebido: performance.now() / 1000 });
        break;
      case 'vilaBalaoNovo':
        if (e.quem === voce) {
          somRua?.tocar('balaoPresente', { x: controle.jogador.x, z: controle.jogador.z });
          acenar(VENDEDORA_DE_BALOES);
        }
        estado.eventosVila?.push({ ...e, recebido: performance.now() / 1000 });
        break;
      // spec 032: a compra na barraca (a entrega, para todos); a barrinha cheia de quem tocou
      case 'vilaCompra':
        comprasVila?.evento(e);
        comprasBaile?.evento(e);
        if (e.cheia && e.quem === voce)
          window.dispatchEvent(new CustomEvent('brumaluz:barraCheia', { detail: e.i }));
        estado.eventosVila?.push({ ...e, recebido: performance.now() / 1000 });
        break;
      // parte 3B: as missões da casa
      case 'vilaGuardou':
      case 'vilaBolo':
        eventoDaCasa(e);
        estado.eventosVila?.push({ ...e, recebido: performance.now() / 1000 });
        break;
      // spec 026 (parte 2): o parque (o que a criança mesma fez já apareceu na hora)
      case 'parqueSentou':
        estado.eventosVila?.push({ ...e, recebido: performance.now() / 1000 });
        break;
      case 'parqueDesceu': {
        estado.eventosVila?.push({ ...e, recebido: performance.now() / 1000 });
        if (e.quem === voce) passeio?.desceu(e.x, e.y, e.z);
        // o fim da volta na roda-gigante: uma festinha de estrelinhas onde ela pisa
        if (e.fim) {
          pool.emitir(
            Array.from({ length: 12 }, (_, i) => {
              const ang = (i / 12) * Math.PI * 2;
              return {
                x: e.x + Math.cos(ang) * 0.3,
                y: e.y + 0.4,
                z: e.z + Math.sin(ang) * 0.3,
                vx: Math.cos(ang) * 1.6,
                vy: 2.6 + (i % 3) * 0.5,
                vz: Math.sin(ang) * 1.6,
                cor: (i % 2 ? [1, 0.88, 0.3] : [1, 1, 1]) as [number, number, number],
                tipo: CONFETE,
              };
            }),
          );
          if (e.quem === voce) tocarSomInterface('plim');
        }
        break;
      }
      case 'parqueTum': {
        estado.eventosVila?.push({ ...e, recebido: performance.now() / 1000 });
        if ((estado.eventosVila?.length ?? 0) > 200) estado.eventosVila!.splice(0, 100);
        if (!planoVila) break;
        // (a batida do carrinho da criança já apareceu na hora, pela previsão: não repete)
        const meu = replicaBate?.meu ?? -1;
        batidaNaTela(
          { a: e.de, b: e.alvo, x: e.x, z: e.z, f: e.f },
          meu >= 0 && (e.de === meu || e.alvo === meu),
        );
        break;
      }
      case 'parqueRoda':
        if (e.quem !== voce) {
          parqueVila?.tocar('roda');
          somParque?.tocar('roda', lugarDoToque('roda') ?? undefined);
        }
        break;
      case 'chamado': // spec 021: um amigo chamou ("vem cá!")
        acharAmigo?.chamado(e.de);
        break;
      case 'alma': // spec 023: o que o núcleo decidiu que este jogador ganhou (e o quadro)
        estado.almaEventos = (estado.almaEventos ?? 0) + 1;
        window.dispatchEvent(new CustomEvent('brumaluz:alma', { detail: e }));
        break;
      case 'almaCompra': // spec 023: a banca entregou (o aparelho desconta agora)
      case 'almaCompraRecusada':
        window.dispatchEvent(new CustomEvent(`brumaluz:${e.e}`, { detail: e }));
        break;
      case 'quebra':
      case 'colocacao':
        // o que os outros fazem (o próprio jogador já viu e ouviu na previsão)
        if (!e.meu) {
          aplicarPlano(e.e, e);
          // a festa da colheita dos outros sai no evento 'colheu'
          // (spec 040: do bloco do amigo)
          tocarSomDoBloco(
            motorAudio,
            e.e === 'quebra' ? 'quebra' : 'colocar',
            e.bloco,
            'terra',
            lugarDoBloco(e),
          );
        }
        break;
      case 'porta':
        // spec 040: a porta soa dela (a porta da própria casa é parede dela: soa normal)
        tocarSom(motorAudio, 'colocar', 'madeira', lugarDoBloco(e));
        break;
      case 'coletou':
        coletou(e.item, e.qtd);
        break;
      case 'ferramentaQuebrou':
        tocarSom(motorAudio, 'recusa');
        toast(`${obterItem(e.item)?.nome ?? 'Ferramenta'} quebrou!`);
        break;
      case 'criaturaFerida': {
        // spec 019: o baque do material e do porte do bicho e o "ai" dele (nada de vidro);
        // o golpe dos outros (ou de longe) soa pela distância, e longe não soa
        const v = volumeDoGolpe(e.id);
        if (v <= 0) break;
        const c = criaturaPorId(e.id);
        // o morador não se machuca: só leva um susto ("opa!")
        if (e.tipo === 'morador') vozMorador(c, 'surpresa', v);
        else
          vozes.golpe(e.tipo, {
            volume: v,
            quem: e.id,
            // (spec 040: o golpe da própria criança soa como sempre; o dos outros, do bicho)
            lugar: lugarDoBicho(c, golpeMeu(e.id)),
          });
        break;
      }
      case 'criaturaMorreu':
        // spec 019: "puf" fofo ("plop" no peixe, robô desmontando na Lua), em vez do arbusto
        // (o espectro que o sol desfaz ao amanhecer longe daqui não soa)
        if (e.tipo !== 'morador') {
          const v = volumeDoGolpe(e.id);
          if (v > 0)
            vozes.derrota(e.tipo, {
              volume: v,
              quem: e.id,
              lugar: lugarDoBicho(criaturaPorId(e.id), golpeMeu(e.id)),
            });
        }
        if (e.drops) window.dispatchEvent(new CustomEvent('brumaluz:derrotou', { detail: e.tipo }));
        break;
      case 'criaturaSom': {
        const c = criaturaPorId(e.id);
        if (!c || Math.hypot(c.x - camera.position.x, c.z - camera.position.z) >= 20) break;
        // spec 026: no show da Vila Neon, perto do festival, nenhum bicho canta por cima
        if (silencioDoShow(c.x, c.z) || silencioDoShow(camera.position.x, camera.position.z)) break;
        // a voz gravada da noturna do tema; sem o pacote, a voz sintetizada
        vozBicho(c, 'chamado', Math.max(0.4, volumeDaDistancia(c)));
        const ang =
          Math.atan2(c.x - camera.position.x, c.z - camera.position.z) - camera.rotation.y;
        const rel = Math.atan2(Math.sin(ang), Math.cos(ang));
        const lado =
          Math.abs(rel) < 0.6
            ? 'à frente'
            : Math.abs(rel) > 2.4
              ? 'atrás'
              : rel > 0
                ? 'à direita'
                : 'à esquerda';
        legenda(`${temaAtual.textos.legendas.criaturaNoturna} ${lado}`);
        break;
      }
      case 'ataque':
        // o empurrão do golpe (o dano já veio no estado da sobrevivência)
        controle.jogador.vy = 4.5;
        break;
      case 'domou':
        tocarSom(motorAudio, 'entrada');
        toast(`${CRIATURAS.raposa.nome} confia em você!`);
        window.dispatchEvent(new CustomEvent('brumaluz:domou'));
        if (e.tipo !== 'morador') vozes.bicho(e.tipo, 'contente', { quem: 'domou' });
        break;
      case 'alimentou': {
        // corações em quem ganhou comida (todos veem); o diário é de quem deu
        coracoes.soltar(e.x, e.y + CRIATURAS[e.tipo].alt + 0.2, e.z, e.novo ? 6 : 3);
        if (e.tipo !== 'morador')
          vozes.bicho(e.tipo, 'contente', {
            volume: e.meu ? 1 : volumeDaDistancia(e),
            quem: e.id,
            lugar: lugarDoBicho(e),
          });
        if (e.meu)
          window.dispatchEvent(
            new CustomEvent('brumaluz:alimentou', { detail: { id: e.id, novo: e.novo } }),
          );
        if (e.meu && e.novo) {
          tocarSom(motorAudio, 'coleta');
          toast(`${CRIATURAS[e.tipo].nome} virou seu bichinho!`);
          window.dispatchEvent(new CustomEvent('brumaluz:criou', { detail: e.tipo }));
        }
        break;
      }
      case 'criacaoRecusada':
        toast(e.aviso || AVISO_LIMITE);
        break;
      case 'botouOvo':
        if (volumeDaDistancia(e) > 0.2)
          vozes.bicho('coelho', 'chamado', {
            volume: volumeDaDistancia(e),
            quem: 'ovo',
            lugar: lugarDoBicho(e),
          });
        break;
      case 'espantou':
        window.dispatchEvent(new CustomEvent('brumaluz:espantou', { detail: e.tipo }));
        break;
      case 'prato': {
        // spec 039b (T04): todos comem juntos na mesa: as notinhas e um coraçãozinho em cima de
        // cada um que come (os mais perto da mesa, até `quantos`)
        somMovel('comerJunto', e.x, e.z);
        const corpos = [
          { x: controle.jogador.x, y: controle.jogador.y, z: controle.jogador.z },
          ...outrosJogadores.lista.map((o) => ({ x: o.x, y: o.y, z: o.z })),
        ]
          .map((c) => ({ c, d: Math.hypot(c.x - (e.x + 1), c.z - (e.z + 0.5)) }))
          .filter((k) => k.d < 3.5)
          .sort((a, b) => a.d - b.d)
          .slice(0, e.quantos);
        for (const { c } of corpos) coracoes.soltar(c.x, c.y + 1.9, c.z, 2);
        // (T03: os pratinhos com a comida aparecem na mesa, na frente de quem come)
        moveis.prato(
          e.x,
          e.y,
          e.z,
          e.item,
          e.quantos,
          corpos.map(({ c }) => c),
        );
        pratosVistos++;
        break;
      }
      case 'comeu':
        // spec 032: a refeição já começou no toque (as mordidas fazem os sons); se ela veio de
        // outro jeito (um atalho de teste), começa agora
        if (performance.now() >= comendoAte) {
          comendoAte = performance.now() + DURACAO_REFEICAO * 1000;
          animador.evento('comer');
          refeicoes.comecar(personagem, e.item, true);
        }
        window.dispatchEvent(new CustomEvent('brumaluz:comeu', { detail: e.item }));
        break;
      case 'dano':
        tocarSom(motorAudio, 'dano');
        legenda(e.causa === 'queda' ? 'Queda' : e.causa === 'afogamento' ? 'Sem ar' : 'Dano');
        window.dispatchEvent(
          new CustomEvent('brumaluz:dano', {
            detail: { tipo: 'dano', causa: e.causa, qtd: e.qtd },
          }),
        );
        break;
      case 'morte':
        window.dispatchEvent(new CustomEvent('brumaluz:morte', { detail: e.causa }));
        break;
      case 'teleporte':
        // spec 026 (parte 2): quem vai para outro lugar de uma vez larga a cadeira do parque
        if (passeio?.largar()) enviar({ t: 'vila', a: 'sair' });
        // (spec 027, parte 3: e o lugar no passeio da festa)
        if (passeiosBaile?.largar()) enviar({ t: 'baile', a: 'sair' } as Comando);
        // spec 021: o pulo para perto tem o puf, a câmera de lado e o aceno
        if (e.pulo && e.y !== undefined && acharAmigo) {
          acharAmigo.pulou(e.x, e.y, e.z, e.pulo);
          renascerPedidoEm = -1;
          break;
        }
        estado.teleportar?.(e.x, e.z, e.y);
        controle.jogador.topoQueda = undefined;
        renascerPedidoEm = -1;
        break;
      case 'relampago': {
        // spec 019: o som da tempestade do tema (pipoca no Doce); na Lua não há clarão, só
        // o estalo de rádio da tempestade solar, com a legenda dele
        const somTempestade = somDoTrovao(temaAtual.natureza);
        if (!temaAtual.climaVisual.relampago && somTempestade !== 'estalo') break;
        if (temaAtual.climaVisual.relampago) flash = 1;
        setTimeout(() => {
          somEfeito(somTempestade, 120, lugarDoTrovao());
          legenda(temaAtual.textos.legendas.trovao);
        }, e.atrasoTrovao * 1000);
        break;
      }
      case 'sono':
        window.dispatchEvent(new CustomEvent('brumaluz:sono', { detail: { dormiu: e.dormiu } }));
        break;
      // spec 039 (T05): a pose de sentada e de deitada da criança (o núcleo decide, T04)
      case 'sentou':
        // spec 039 (T06): a tela leva o boneco até o lugar, deslizando; a pose entra quando chega
        irAoAssento({ x: e.x, y: e.y, z: e.z, d: e.d, px: e.px, pz: e.pz, ...(e.deitado ? { deitado: true } : {}) });
        break;
      case 'levantou':
        sairDoAssento();
        break;
      case 'acordou': {
        // as estações não esperam a transição: o dia novo já amanhece com elas
        const est = estacaoDoDia(cliente.ambiente.dia);
        outonoAtual = est === 'outono' ? 1 : 0;
        invernoAtual = est === 'inverno' ? 1 : 0;
        window.dispatchEvent(new CustomEvent('brumaluz:acordou'));
        break;
      }
      case 'entrou':
        toast(`${e.apelido} chegou no mundo!`);
        tocarSom(motorAudio, 'entrada');
        window.dispatchEvent(new CustomEvent('brumaluz:entrou', { detail: e }));
        break;
      case 'saiu':
        toast(`${e.apelido} saiu do mundo`);
        window.dispatchEvent(new CustomEvent('brumaluz:saiu', { detail: e }));
        break;
      case 'sonoEspera':
        window.dispatchEvent(new CustomEvent('brumaluz:sonoEspera', { detail: e.faltam }));
        break;
      case 'trocou':
        window.dispatchEvent(
          new CustomEvent('brumaluz:trocou', {
            detail: { profissao: e.profissao, troca: e.troca },
          }),
        );
        break;
      case 'trocaRecusada':
        window.dispatchEvent(new CustomEvent('brumaluz:trocaRecusada', { detail: e.motivo }));
        break;
      case 'recusa':
        // spec 016: o núcleo disse de quem é (bicho do amigo, ou a previsão errou): o cadeado
        if (e.protecao) avisarProtecao(e.protecao);
        barramento.emitir('recusa', { motivo: e.motivo === 'quebrar' ? 'quebrar' : 'colocar' });
        if (e.motivo === 'semente') toast(AVISO_SEMENTE);
        if (e.motivo === 'voltarCasa') toast(AVISO_ESPERA_CASA);
        if (e.motivo === 'pularPerto') acharAmigo?.recusado();
        break;
      case 'arou':
        if (e.meu) window.dispatchEvent(new CustomEvent('brumaluz:arou'));
        else tocarSom(motorAudio, 'quebra', 'terra');
        break;
      case 'plantou':
        window.dispatchEvent(new CustomEvent('brumaluz:plantou', { detail: e.bloco }));
        break;
      case 'colheu':
        // a festa de quem colhe já saiu na previsão; a dos outros sai aqui
        if (!e.meu && e.madura) festaDaColheita(e.x, e.y, e.z);
        if (e.meu)
          window.dispatchEvent(
            new CustomEvent('brumaluz:colheu', { detail: { bloco: e.bloco, madura: e.madura } }),
          );
        break;
      case 'amadureceu':
        brilhoDeMadura(e.x, e.y, e.z);
        break;
    }
  }

  /** Um amigo apareceu: brilho de cristal subindo no lugar. */
  function chegouAmigo(x: number, y: number, z: number): void {
    for (let k = 0; k < 3; k++)
      aplicarPlano('quebra', {
        x: Math.floor(x),
        y: Math.floor(y) + k,
        z: Math.floor(z),
        bloco: Bloco.CRISTAL_LUZ,
      });
  }
  estado.outrosJogadores = () => outrosJogadores.lista;
  let perfisDeTeste = '';
  // só nos testes de tela (auditoria 017: numa sessão de verdade trocaria os perfis dos amigos)
  if (ehTesteDeTela())
    estado.amigosDeTeste = (lista) => {
      const perfis: Record<string, { apelido: string; aparencia: Record<string, unknown> }> = {};
      for (const a of lista) perfis[a.id] = { apelido: a.id, aparencia: a.aparencia };
      // só remonta os bonecos quando a aparência muda (o teste move os amigos a cada quadro)
      const chave = JSON.stringify(perfis);
      if (chave !== perfisDeTeste) {
        perfisDeTeste = chave;
        outrosJogadores.definirPerfis(perfis);
      }
      outrosJogadores.receber(
        lista.map((a) => ({
          id: a.id,
          x: a.x,
          y: a.y,
          z: a.z,
          yaw: a.yaw ?? 0,
          pitch: 0,
          vel: a.vel ?? 0,
          voando: false,
          noChao: true,
          correndo: a.correndo ?? false,
          mao: a.mao ?? null,
          ...(a.maoQtd !== undefined ? { maoQtd: a.maoQtd } : {}),
        })),
      );
    };
  if (ehTesteDeTela()) estado.peloDeTeste = definirPeloDeTeste;
  estado.definirClima = (t) => enviar({ t: 'depurar', d: { f: 'clima', tipo: t } });
  estado.dia = () => dia;
  estado.definirDia = (d) => {
    dia = Math.max(0, Math.floor(d));
    enviar({ t: 'depurar', d: { f: 'dia', dia } });
    const e = estacaoDoDia(dia);
    outonoAtual = e === 'outono' ? 1 : 0;
    invernoAtual = e === 'inverno' ? 1 : 0;
  };

  estado.salvar = salvar;
  estado.modo = modo;
  estado.inventario = inventario;
  estado.mundo = opcoes.mundo ? { ...opcoes.mundo } : undefined;
  // a cada 30 s salva; a cada 2 min também tira a foto da miniatura (a lista de mundos mostra
  // o mundo como ele está agora, sem esperar pausar ou trocar de mundo)
  let salvamentos = 0;
  setInterval(() => void salvar(++salvamentos % 4 === 0), 30_000);
  // cópia recente do núcleo: ao fechar a aba não dá tempo de perguntar ao worker
  let copiaNucleo: SalvoNucleo | null = null;
  setInterval(() => {
    if (!estado.ready || !opcoes.repo) return;
    cliente
      .pedirSalvamento()
      .then((d) => {
        copiaNucleo = d;
      })
      .catch(() => undefined);
  }, 5_000);
  /** Salva já, sem esperar o worker: a cópia do núcleo mais o que o cliente sabe agora. */
  function salvarJa(): void {
    const repo = opcoes.repo;
    const mundo = opcoes.mundo;
    if (!repo || !mundo || !estado.ready || !copiaNucleo) return;
    const j = controle.jogador;
    const extras: Record<string, unknown> = { ...(dadosIniciais?.extras ?? {}) };
    for (const [k, sv] of salvaveis) extras[k] = sv.salvar();
    Object.assign(extras, copiaNucleo.extras);
    extras['inventario'] = { ...inventario.salvar(), ativo: hotbar.ativo };
    extras['sobrevivencia'] = cliente.sobrevivencia;
    extras['dia'] = cliente.ambiente.dia;
    void repo
      .salvar(mundo.id, {
        versao: 1,
        // as edições do cliente já têm tudo o que o núcleo confirmou (e as previsões)
        edicoes: edicoes.exportar(),
        jogador: { x: j.x, y: j.y, z: j.z, yaw: camera.rotation.y, pitch: camera.rotation.x },
        hora: cliente.ambiente.hora,
        extras,
      })
      .catch(() => undefined);
  }
  document.addEventListener('visibilitychange', () => {
    const escondida = document.visibilityState === 'hidden';
    // a aba sumiu: o mundo para junto (como antes, quando tudo rodava no quadro)
    enviar({ t: 'pausar', pausar: escondida });
    // (saindo pelo jogo, o mundo acabou de ser salvo: nada de outra gravação na troca)
    if (escondida && !saindoPorConta()) void salvar();
  });
  // saída pedida pelo jogo (trocar de mundo, ir para a sala): o mundo já foi salvo antes, e
  // uma gravação a mais no meio da troca de página pode segurar o banco da página nova no iPhone
  window.addEventListener('pagehide', () => {
    if (!saindoPorConta()) salvarJa();
  });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement !== canvas && !saindoPorConta()) void salvar();
  });

  return {
    engine,
    scene,
    camera,
    cameraVisao,
    editarBloco,
    edicoes,
    estado,
    controle,
    barramento,
    blocoEm,
    semente,
    salvar,
    /** O mundo como está agora (para levar para a nuvem). */
    dadosAtuais: () => coletarDados(),
    /** O que é só do jogador (diário, mapa): vai junto com ele na nuvem. */
    extrasDoCliente() {
      const out: Record<string, unknown> = {};
      for (const [k, sv] of salvaveis) out[k] = sv.salvar();
      return out;
    },
    /** Voltou de uma queda de internet: confere as previsões que ficaram. */
    reconferir: () => cliente.reconferir(),
    /** Spec 035: o bem-vindo da volta acerta os blocos que mudaram (devolve quantos). */
    aplicarVolta,
    /**
     * Spec 036 (T04): depois do bem-vindo da volta, a aparência de agora vai de novo (o "entrar"
     * leva a guardada, sem o montado, os patins e o skate: os amigos a veriam a pé).
     */
    reenviarAparencia: () => enviarAparenciaDeAgora(),
    /** Spec 035: a rede de segurança desistiu (travou depois das 2 ressincronizações). */
    aoDesistir(f: () => void) {
      ouvintesDesistir.push(f);
    },
    /** Usa um bloco pelo núcleo (porta, baú, fornalha, cama). */
    usarBloco(x: number, y: number, z: number) {
      pedirUso(x, y, z);
    },
    /** Fecha o baú ou a fornalha aberta (manda antes o que a tela mudou). */
    fecharConteiner() {
      // fecha o aberto e cancela o que ainda está chegando
      const havia = !!conteinerAberto() || ultimaAbertura > 0;
      sincronia.fechar(ultimaAbertura);
      ultimaAbertura = 0;
      if (havia) enviar({ t: 'fecharConteiner' });
    },
    /** Liga o cursor e a grade de criação às transações de itens. */
    definirTransito(f: {
      ler(i: number): Slot;
      gravar(i: number, p: Slot): void;
      tamanho: number;
    }) {
      sincronia.definirTransito(f);
    },
    /** A grade de criação fez uma receita (vai com a transação, para a nuvem conferir). */
    registrarFabricacao(receita: string) {
      sincronia.fabricou(receita);
    },
    /** Pede uma troca ao morador (o inventário novo chega do núcleo). */
    trocar(criatura: number, profissao: Profissao, troca: string) {
      sincronia.verificar();
      enviarTelemetria(true);
      enviar({ t: 'trocar', criatura, profissao, troca });
    },
    registrarSalvavel(chave: string, s: Salvavel) {
      salvaveis.set(chave, s);
    },
    extrasSalvos: (chave: string): unknown => dadosIniciais?.extras?.[chave],
  };
}
