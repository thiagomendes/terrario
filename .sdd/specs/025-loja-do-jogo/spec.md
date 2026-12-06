---
id: 025-loja-do-jogo
title: 'Loja do jogo: comprar moedinhas e itens pela App Store e pelo Google Play'
status: DRAFT
base_branch: main
created_at: 2026-11-13T17:00:00Z
---
## Contexto
O dono, em 13 nov 2026: "ter o dinheirinho do jogo... para que ele possa trocar isso por produtos que futuramente a gente pode vender... poder ter pacotes de comprar dinheirinhos, né? Aí sim, usando as lojas ali."

Esta spec depende de três outras:
- as moedinhas e a lojinha (023);
- a conta da família (024);
- os apps nas lojas (020).

## Direção (a esboçar quando chegar a vez)
- **Pacotes de moedinhas e itens avulsos:**
  - roupas especiais e mundos novos;
  - comprados pela compra da loja (Apple ou Google);
  - o servidor confere o recibo antes de liberar.
- **Quem compra é o adulto.** A compra fica só na área dos pais, atrás do portão dos pais. A criança pode "pedir" um item, e o pedido aparece para o adulto.
- **Jogo justo:** tudo que se compra com dinheiro também se consegue jogando, mesmo que demore. Nada dá vantagem no multijogador.
- **Web:** se houver compra pelo navegador, outro meio de pagamento, com as mesmas regras.

## Cuidados (ver `.sdd/cuidados-legais.md`)
- **Nunca sorteio pago:** nada de caixas de recompensa ou pacotes surpresa. O ECA Digital as proíbe para menores. O item é sempre visto antes.
- **Não empurrar compra para a criança:**
  - nada de oferta relâmpago, contagem regressiva ou personagem pedindo para comprar;
  - nenhum anúncio de compra no meio da brincadeira;
  - base: CDC art. 37 §2 e Resolução Conanda 163/2014.
- **Preço:** sempre em reais, claro, sem moeda confusa que esconda quanto custa de verdade (mostrar "R$" ao lado dos pacotes).
- **Reembolso e suporte:** pelas regras de cada loja.
- **Antes de abrir:** conferir com advogado.

## Decisões do dono
- 13 nov 2026: vem depois da 020. É a última da sequência combinada.
- 6 dez 2026: vem **depois da conta da família (024)**, porque quem compra são os pais, e **antes da publicação nas lojas (047)**, que é a última. As compras são feitas e testadas no modo de teste das lojas (TestFlight e teste interno do Google Play) e chegam ao público junto com a 047.
