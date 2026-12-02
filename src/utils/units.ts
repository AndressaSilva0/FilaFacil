/**
 * Lista oficial de Unidades Básicas de Saúde (UBS / USF) de Imperatriz - MA.
 * Base: Departamento de Atenção Primária à Saúde / SEMUS Imperatriz.
 */
export const UBS_UNITS = [
  "UBS Maria das Graças Viana Silva (Cafeteira)",
  "UBS Vila Lobão",
  "UBS Redenção II",
  "UBS Parque Amazonas",
  "UBS Centro Novo (Zona Rural)",
  "UBS Lagoa Verde (Zona Rural)",
  "UBS Coquelândia (Zona Rural)",
  "UBS Petrolina (Zona Rural)",
  "UBS Olho d'Água dos Martins (Zona Rural)",
  "UBS Beira Rio",
  "UBS Dr. Milton Lopes do Nascimento (Bacuri)",
  "UBS Caema",
  "UBS Bacuri I",
  "UBS Ana Daves Neta Silva Sousa (Parque do Buriti)",
  "UBS São Salvador",
  "UBS Vila Davi II",
  "UBS Itamar Guará",
  "UBS Prisional",
  "UBS Bom Jesus (Zona Rural)",
  "UBS Santa Lúcia",
  "UBS Camaçari",
  "UBS Nova Vitória",
  "UBS Maria Aragão (Parque Alvorada / Vilinha)",
  "UBS Vila Nova",
  "UBS Vila Fiquene",
  "UBS Ayrton Senna",
  "UBS Sanharol",
  "UBS Santa Rita",
  "UBS Vila Macedo",
  "UBS Nova Imperatriz",
  "UBS Três Poderes",
  "UBS Planalto",
  "UBS São José",
  "UBS Boca da Mata",
  "UBS Santa Inês",
  "UBS Bom Sucesso",
  "UBS Ouro Verde (Zona Rural)",
  "UBS José Wanderley Rodrigues Batista (Sebastião Régis)",
  "USF Canto da Serra",
  "UBS Vila Conceição I (Zona Rural)",
  "UBS Vila Conceição II (Zona Rural)",
  "UBS Km 1700 (Zona Rural)",
  "USF Centro",
  "USF Assistencial Docente I",
  "USF Assistencial Docente II",
] as const;

export type UbsUnitName = typeof UBS_UNITS[number] | string;

/**
 * Normaliza códigos legados (ex: "UBS-1", "UBS-2") para os nomes oficiais por extenso.
 */
export function normalizeUnitName(unit?: string | null): string {
  if (!unit || typeof unit !== 'string' || unit.trim() === '') {
    return UBS_UNITS[0];
  }

  const trimmed = unit.trim();
  switch (trimmed) {
    case 'UBS-1':
      return 'USF Centro';
    case 'UBS-2':
      return 'UBS Bacuri I';
    case 'UBS-3':
      return 'UBS Nova Imperatriz';
    case 'UBS-4':
      return 'UBS Vila Lobão';
    case 'UBS-5':
      return 'UBS Santa Rita';
    default:
      return trimmed;
  }
}
