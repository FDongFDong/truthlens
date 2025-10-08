/**
 * 텍스트 정리 유틸리티 - 웹 복사 텍스트의 보이지 않는 유니코드 문자 제거
 * GPT, Claude 등 AI 도구가 생성한 텍스트에 포함된 숨겨진 문자들도 정리
 */

export interface TextCleaningResult {
  cleanedText: string;
  originalLength: number;
  cleanedLength: number;
  removedCharacters: number;
  removedTypes: string[];
}

/**
 * 텍스트에서 보이지 않는 유니코드 문자들을 제거하고 순수 텍스트로 변환
 */
export function cleanText(text: string): TextCleaningResult {
  const originalLength = text.length;
  const removedTypes: string[] = [];

  let cleanedText = text;

  // 1. Zero-width characters 제거 (GPT/Claude가 자주 사용)
  const zeroWidthRegex = /[\u200B-\u200D\uFEFF]/g;
  if (zeroWidthRegex.test(cleanedText)) {
    removedTypes.push('Zero-width characters');
    cleanedText = cleanedText.replace(zeroWidthRegex, '');
  }

  // 2. Non-breaking space를 일반 공백으로 변환
  const nbspRegex = /\u00A0/g;
  if (nbspRegex.test(cleanedText)) {
    removedTypes.push('Non-breaking spaces');
    cleanedText = cleanedText.replace(nbspRegex, ' ');
  }

  // 3. Directional marks 제거 (RTL/LTR 마크)
  const directionalRegex = /[\u202A-\u202E]/g;
  if (directionalRegex.test(cleanedText)) {
    removedTypes.push('Directional marks');
    cleanedText = cleanedText.replace(directionalRegex, '');
  }

  // 4. Other formatting characters 제거
  const formattingRegex = /[\u2060-\u206F]/g;
  if (formattingRegex.test(cleanedText)) {
    removedTypes.push('Formatting characters');
    cleanedText = cleanedText.replace(formattingRegex, '');
  }

  // 5. Soft hyphen 제거
  const softHyphenRegex = /\u00AD/g;
  if (softHyphenRegex.test(cleanedText)) {
    removedTypes.push('Soft hyphens');
    cleanedText = cleanedText.replace(softHyphenRegex, '');
  }

  // 6. Word joiner 제거
  const wordJoinerRegex = /\u2060/g;
  if (wordJoinerRegex.test(cleanedText)) {
    removedTypes.push('Word joiners');
    cleanedText = cleanedText.replace(wordJoinerRegex, '');
  }

  // 7. Object replacement character 제거
  const objectReplacementRegex = /\uFFFC/g;
  if (objectReplacementRegex.test(cleanedText)) {
    removedTypes.push('Object replacement chars');
    cleanedText = cleanedText.replace(objectReplacementRegex, '');
  }

  // 8. 기타 보이지 않는 제어 문자들 제거
  const controlCharsRegex = /[\u0000-\u001F\u007F-\u009F]/g;
  if (controlCharsRegex.test(cleanedText)) {
    removedTypes.push('Control characters');
    cleanedText = cleanedText.replace(controlCharsRegex, '');
  }

  // 9. 연속된 공백을 하나로 통일
  const multiSpaceRegex = /\s+/g;
  if (/\s{2,}/.test(cleanedText)) {
    removedTypes.push('Multiple spaces');
    cleanedText = cleanedText.replace(multiSpaceRegex, ' ');
  }

  // 10. 앞뒤 공백 제거
  const trimmedText = cleanedText.trim();
  if (trimmedText !== cleanedText) {
    removedTypes.push('Leading/trailing spaces');
    cleanedText = trimmedText;
  }

  const cleanedLength = cleanedText.length;
  const removedCharacters = originalLength - cleanedLength;

  return {
    cleanedText,
    originalLength,
    cleanedLength,
    removedCharacters,
    removedTypes
  };
}

/**
 * 텍스트에 보이지 않는 문자가 포함되어 있는지 확인
 */
export function hasHiddenCharacters(text: string): boolean {
  const hiddenCharRegex = /[\u200B-\u200D\uFEFF\u00A0\u202A-\u202E\u2060-\u206F\u00AD\uFFFC\u0000-\u001F\u007F-\u009F]/;
  return hiddenCharRegex.test(text) || /\s{2,}/.test(text);
}

/**
 * 클립보드에 텍스트 복사 (브라우저 호환)
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      // 모던 브라우저용 Clipboard API
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      // 레거시 브라우저용 fallback
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const success = document.execCommand('copy');
      document.body.removeChild(textArea);
      return success;
    }
  } catch (error) {
    console.error('클립보드 복사 실패:', error);
    return false;
  }
}