/**
 * Valida CPF com dígito verificador oficial (Módulo 11) e rejeita sequências repetidas.
 */
export function isValidCPF(cpf: string): boolean {
  const clean = (cpf || '').replace(/\D/g, '');
  if (clean.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(clean)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(clean.charAt(i), 10) * (10 - i);
  }
  let rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(clean.charAt(9), 10)) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(clean.charAt(i), 10) * (11 - i);
  }
  rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(clean.charAt(10), 10)) return false;

  return true;
}

export interface BirthDateValidationResult {
  valid: boolean;
  date?: Date;
  age?: number;
  error?: string;
}

/**
 * Valida data de nascimento no padrão DD/MM/AAAA respeitando:
 * - Mês entre 01 e 12
 * - Quantidade exata de dias do mês (28/29 em fev, 30 ou 31 nos demais)
 * - Ano não superior ao ano atual e não anterior a 130 anos atrás
 * - Data não futura em relação ao dia de hoje
 */
export function validateBirthDateBR(raw: string): BirthDateValidationResult {
  const trimmed = (raw || '').trim();
  const match = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) {
    return { valid: false, error: 'Informe a data completa no formato DD/MM/AAAA.' };
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth() + 1;
  const currentDay = today.getDate();

  if (year > currentYear) {
    return {
      valid: false,
      error: `Ano inválido: não pode ser maior que ${currentYear}.`,
    };
  }

  if (year < currentYear - 130) {
    return {
      valid: false,
      error: 'Ano de nascimento inválido.',
    };
  }

  if (month < 1 || month > 12) {
    return {
      valid: false,
      error: 'Mês inválido: informe um mês entre 01 e 12.',
    };
  }

  const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const daysInMonth = [
    31,
    isLeapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ][month - 1];

  if (day < 1 || day > daysInMonth) {
    return {
      valid: false,
      error: `Dia inválido para o mês ${String(month).padStart(2, '0')}/${year} (máximo ${daysInMonth} dias).`,
    };
  }

  if (
    year === currentYear &&
    (month > currentMonth || (month === currentMonth && day > currentDay))
  ) {
    return {
      valid: false,
      error: 'A data de nascimento não pode ser uma data futura.',
    };
  }

  let age = currentYear - year;
  if (currentMonth < month || (currentMonth === month && currentDay < day)) {
    age--;
  }

  return {
    valid: true,
    date: new Date(Date.UTC(year, month - 1, day)),
    age,
  };
}

