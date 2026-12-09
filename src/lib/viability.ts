import { servedSessionsPerDay } from "./calc";
import type { defaultAssumptions } from "./defaults";
import { formatBRL, formatMonths, type ScaleComparison } from "./results";
import { demandOrigins, powerOrigins } from "./site";
import type { ValidForm } from "./validate";

export const viabilityStates = {
  compatible: "Compatível em tese",
  adjustment: "Requer ajuste",
  pending: "A confirmar",
};

type Assessment = {
  status: keyof typeof viabilityStates;
  reason: string;
  action: string;
};

const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 6 });

function assessSpace(input: ValidForm, points: number): Assessment {
  const spots = input.usableSpots === 1 ? "1 vaga aproveitável" : `${input.usableSpots} vagas aproveitáveis`;
  if (points > input.usableSpots) {
    return {
      status: "adjustment",
      reason: `A alternativa precisa de ${points} vagas e o local tem ${spots}.`,
      action: "Confirme mais vagas aproveitáveis ou avalie uma configuração menor.",
    };
  }
  if (input.accessCondition === "restricted") {
    return {
      status: "adjustment",
      reason: "A quantidade de vagas atende à escala, mas o estabelecimento informou restrição de acesso ou circulação.",
      action: "Revise o acesso, as manobras e os obstáculos com um croqui antes de reservar as vagas.",
    };
  }
  if (input.accessCondition !== "available") {
    return {
      status: "pending",
      reason: `O local informou ${spots}. O acesso e a circulação ainda precisam ser conferidos.`,
      action: "Confira as manobras e a posição dos carregadores no local.",
    };
  }
  return {
    status: "compatible",
    reason: `Há ${spots}, com acesso e circulação declarados disponíveis.`,
    action: "Valide o layout, as dimensões e a posição dos carregadores na vistoria.",
  };
}

function assessPower(input: ValidForm, nominalKw: number): Assessment {
  const { totalKw, powerOrigin } = input;
  const reported = totalKw === null
    ? "Potência disponível no pico ainda não informada."
    : `${number.format(totalKw)} kW no pico · ${powerOrigin ? powerOrigins[powerOrigin] : "Origem não registrada"}.`;
  if (totalKw === null || powerOrigin !== "confirmed") {
    return {
      status: "pending",
      reason: totalKw === null
        ? `${reported} A projeção assume ${number.format(nominalKw)} kW para esta escala.`
        : `${reported} O cálculo elétrico é condicional.`,
      action: "Confirme a capacidade disponível no pico em vistoria ou no projeto elétrico.",
    };
  }
  if (totalKw < nominalKw) {
    return {
      status: "adjustment",
      reason: `Os ${number.format(totalKw)} kW confirmados ficam abaixo dos ${number.format(nominalKw)} kW nominais para todos os pontos simultâneos.`,
      action: "Avalie compartilhamento de potência, carregadores de menor potência ou reforço elétrico.",
    };
  }
  return {
    status: "compatible",
    reason: `Os ${number.format(totalKw)} kW confirmados cobrem os ${number.format(nominalKw)} kW nominais com todos os pontos em uso.`,
    action: "Valide o quadro, as proteções e a instalação com um profissional habilitado.",
  };
}

function assessDemand(input: ValidForm, scale: ScaleComparison, assumptions: typeof defaultAssumptions): Assessment {
  const visits = input.plugInVisitsPerDay;
  const measured = visits === null
    ? "A média diária de visitas ainda não foi informada."
    : `${number.format(visits)} visitas/dia · ${input.demandOrigin ? demandOrigins[input.demandOrigin] : "Origem não registrada"}.`;
  if (visits === null || input.demandOrigin !== "measured") {
    return {
      status: "pending",
      reason: input.demandOrigin === "estimated" || visits === null
        ? `${measured} A projeção de vendas está pendente.`
        : `${measured} A projeção usa o valor antigo e a contagem precisa ser confirmada.`,
      action: "Faça uma contagem de veículos elétricos em dias e horários representativos.",
    };
  }
  if (visits === 0) {
    return {
      status: "adjustment",
      reason: "A contagem registrou zero visitas de veículos elétricos por dia.",
      action: "Revise o perfil do local e confirme se a contagem representa o movimento esperado.",
    };
  }
  const target = scale.requiredSessionsPerMonth;
  if (target === null) {
    return {
      status: "pending",
      reason: `${measured} A escala ainda não tem uma meta de sessões aplicável.`,
      action: "Resolva os impedimentos de espaço ou revise as premissas econômicas da escala.",
    };
  }
  const capacity = servedSessionsPerDay({
    demand: visits,
    points: scale.points,
    hoursOpen: assumptions.hoursOpen,
    hoursPerVisit: assumptions.hoursPerVisit,
  }) * assumptions.daysOpen;
  if (target > capacity) {
    return {
      status: "adjustment",
      reason: `A meta é de ${target} recargas/mês. Com o fluxo e o giro estimados, o limite é de ${number.format(capacity)}.`,
      action: "Revise a escala ou a meta de retorno e confirme o tempo médio de ocupação das vagas.",
    };
  }
  return {
    status: "compatible",
    reason: `${number.format(visits)} visitas/dia medidas. A meta de ${target} recargas/mês cabe no fluxo e no giro estimados.`,
    action: "Teste quantas dessas visitas se convertem em recargas pagas.",
  };
}

function assessEconomics(input: ValidForm, scale: ScaleComparison): Assessment {
  const { adoption, evaluation } = scale.scenarios[1];
  const { flags, result } = evaluation;
  const adoptionLabel = `${Math.round(adoption * 100)}% de adesão`;
  const quote = input.quote?.points === scale.points ? input.quote : undefined;
  if (flags.includes("not_enough_spots")) {
    return {
      status: "pending",
      reason: "A projeção desta escala está bloqueada por falta de vagas.",
      action: "Compare uma alternativa que caiba nas vagas disponíveis.",
    };
  }
  if (flags.includes("over_budget")) {
    return {
      status: "adjustment",
      reason: `A obra ${quote ? "cotada" : "estimada"} em ${formatBRL(scale.capex)} supera o teto de ${formatBRL(input.budget)}.`,
      action: quote
        ? "Compare outra proposta ou reveja o escopo e o orçamento."
        : "Solicite uma cotação e avalie outra escala ou outro orçamento.",
    };
  }
  if (result === null || input.totalKw === null || input.powerOrigin !== "confirmed" || input.demandOrigin !== "measured") {
    return {
      status: "pending",
      reason: "O retorno depende da contagem de visitas e da confirmação da potência disponível no pico.",
      action: "Complete os dados do local e confira os custos com fatura e cotação.",
    };
  }
  if (result.paybackMonths === null) {
    return {
      status: "adjustment",
      reason: `Com ${adoptionLabel}, o saldo projetado é de ${formatBRL(result.monthlyBalance)}/mês e o investimento fica sem retorno.`,
      action: "Revise preço, custo de energia, despesas fixas e a escala da obra.",
    };
  }
  if (flags.includes("over_target")) {
    return {
      status: "adjustment",
      reason: `Com ${adoptionLabel}, o retorno de ${formatMonths(result.paybackMonths)} supera a meta de ${input.targetMonths} meses.`,
      action: "Avalie uma obra mais barata, um prazo maior ou uma demanda pagante maior.",
    };
  }
  return {
    status: "compatible",
    reason: `A obra cabe no orçamento e o retorno projetado é de ${formatMonths(result.paybackMonths)} com ${adoptionLabel}.`,
    action: quote
      ? "Confirme a vigência da proposta, a tarifa da fatura e a adesão antes de decidir pelo investimento."
      : "Confirme a cotação, a tarifa da fatura e a adesão antes de decidir pelo investimento.",
  };
}

export function assessViability(input: ValidForm, scale: ScaleComparison, assumptions: typeof defaultAssumptions) {
  return [
    { id: "space", title: "Espaço e acesso", ...assessSpace(input, scale.points) },
    { id: "electricity", title: "Infraestrutura elétrica", ...assessPower(input, scale.points * assumptions.pointKw) },
    { id: "demand", title: "Demanda", ...assessDemand(input, scale, assumptions) },
    { id: "economics", title: "Potencial econômico", ...assessEconomics(input, scale) },
  ];
}
