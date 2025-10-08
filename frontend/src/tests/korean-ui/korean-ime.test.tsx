/**
 * 한국어 IME 및 조합 문자 처리 테스트
 *
 * 의도: 한국어 입력 시 발생하는 IME 조합 상태 처리 검증
 * 범위: Composition Events, 조합 문자, 자동완성
 * 중요성: 한국어 사용자 경험의 핵심
 */

import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { koreanTestHelpers, responsivePresets } from '../../tests/setup-enhanced';

// 테스트 대상 컴포넌트 (가상의 텍스트 입력 컴포넌트)
const KoreanTextInput: React.FC<{
  onTextChange?: (text: string) => void;
  placeholder?: string;
  maxLength?: number;
}> = ({ onTextChange, placeholder = '한국어를 입력하세요', maxLength }) => {
  const [value, setValue] = React.useState('');
  const [isComposing, setIsComposing] = React.useState(false);

  const handleCompositionStart = () => {
    setIsComposing(true);
  };

  const handleCompositionEnd = (e: React.CompositionEvent) => {
    setIsComposing(false);
    const newValue = e.currentTarget.value;
    setValue(newValue);
    onTextChange?.(newValue);
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setValue(newValue);

    // 조합 중이 아닐 때만 콜백 호출
    if (!isComposing) {
      onTextChange?.(newValue);
    }
  };

  return (
    <div className="korean-text-input">
      <textarea
        data-testid="korean-textarea"
        value={value}
        onChange={handleInput}
        onCompositionStart={handleCompositionStart}
        onCompositionEnd={handleCompositionEnd}
        placeholder={placeholder}
        maxLength={maxLength}
        className="w-full p-4 border border-gray-300 rounded-lg
                   focus:border-blue-500 focus:ring-2 focus:ring-blue-200
                   placeholder-gray-400 text-gray-900
                   dark:bg-gray-800 dark:border-gray-600
                   dark:text-white dark:placeholder-gray-300"
        rows={4}
        aria-label="한국어 텍스트 입력"
      />
      <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
        {isComposing && <span data-testid="composition-indicator">조합 중...</span>}
        <span data-testid="char-count">{value.length}자</span>
        {maxLength && <span> / {maxLength}자</span>}
      </div>
    </div>
  );
};

describe('한국어 IME 및 조합 문자 처리', () => {
  let mockOnTextChange: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockOnTextChange = vi.fn();
  });

  describe('기본 한국어 입력', () => {
    it('한글 문자를 정상적으로 입력할 수 있어야 함', async () => {
      render(<KoreanTextInput onTextChange={mockOnTextChange} />);

      const textarea = screen.getByTestId('korean-textarea');

      await userEvent.type(textarea, '안녕하세요');

      expect(textarea).toHaveValue('안녕하세요');
      expect(screen.getByTestId('char-count')).toHaveTextContent('5자');
    });

    it('자음과 모음 조합이 올바르게 처리되어야 함', async () => {
      render(<KoreanTextInput onTextChange={mockOnTextChange} />);

      const textarea = screen.getByTestId('korean-textarea');

      // 'ㅎ' + 'ㅏ' + 'ㄴ' -> '한'
      await koreanTestHelpers.simulateKoreanIME(textarea, '한');

      expect(textarea).toHaveValue('한');
      expect(mockOnTextChange).toHaveBeenCalledWith('한');
    });

    it('복잡한 조합 문자가 올바르게 처리되어야 함', async () => {
      render(<KoreanTextInput onTextChange={mockOnTextChange} />);

      const textarea = screen.getByTestId('korean-textarea');

      // 복잡한 조합: '굉' (ㄱ + ㅗ + ㅏ + ㅇ)
      await koreanTestHelpers.simulateKoreanIME(textarea, '굉장히');

      expect(textarea).toHaveValue('굉장히');
      expect(textarea.value).toBeValidKoreanText();
    });
  });

  describe('IME 조합 상태 관리', () => {
    it('조합 시작 시 상태 표시가 나타나야 함', () => {
      render(<KoreanTextInput onTextChange={mockOnTextChange} />);

      const textarea = screen.getByTestId('korean-textarea');

      // 조합 시작 이벤트 발생
      fireEvent.compositionStart(textarea);

      expect(screen.getByTestId('composition-indicator')).toBeInTheDocument();
      expect(screen.getByTestId('composition-indicator')).toHaveTextContent('조합 중...');
    });

    it('조합 중일 때는 콜백이 호출되지 않아야 함', () => {
      render(<KoreanTextInput onTextChange={mockOnTextChange} />);

      const textarea = screen.getByTestId('korean-textarea');

      // 조합 시작
      fireEvent.compositionStart(textarea);

      // 조합 중 입력 (ㅎ)
      fireEvent.input(textarea, { target: { value: 'ㅎ' } });

      // 조합 중이므로 콜백 호출되지 않음
      expect(mockOnTextChange).not.toHaveBeenCalled();
    });

    it('조합 완료 시 최종 값으로 콜백이 호출되어야 함', () => {
      render(<KoreanTextInput onTextChange={mockOnTextChange} />);

      const textarea = screen.getByTestId('korean-textarea');

      // 조합 시작
      fireEvent.compositionStart(textarea);

      // 조합 진행
      fireEvent.input(textarea, { target: { value: 'ㅎ' } });
      fireEvent.input(textarea, { target: { value: '하' } });
      fireEvent.input(textarea, { target: { value: '한' } });

      // 조합 완료
      fireEvent.compositionEnd(textarea, { data: '한' });

      expect(mockOnTextChange).toHaveBeenCalledWith('한');
      expect(mockOnTextChange).toHaveBeenCalledTimes(1);
    });

    it('조합 완료 후 상태 표시가 사라져야 함', () => {
      render(<KoreanTextInput onTextChange={mockOnTextChange} />);

      const textarea = screen.getByTestId('korean-textarea');

      // 조합 과정
      fireEvent.compositionStart(textarea);
      fireEvent.compositionEnd(textarea, { data: '한' });

      expect(screen.queryByTestId('composition-indicator')).not.toBeInTheDocument();
    });
  });

  describe('혼합 입력 처리', () => {
    it('한글과 영문 혼합 입력이 올바르게 처리되어야 함', async () => {
      render(<KoreanTextInput onTextChange={mockOnTextChange} />);

      const textarea = screen.getByTestId('korean-textarea');

      await userEvent.type(textarea, '안녕 Hello 세계');

      expect(textarea).toHaveValue('안녕 Hello 세계');
      expect(screen.getByTestId('char-count')).toHaveTextContent('10자');
    });

    it('한글과 숫자/특수문자 혼합이 올바르게 처리되어야 함', async () => {
      render(<KoreanTextInput onTextChange={mockOnTextChange} />);

      const textarea = screen.getByTestId('korean-textarea');

      await userEvent.type(textarea, '가격: 1,000원!');

      expect(textarea).toHaveValue('가격: 1,000원!');
      expect(screen.getByTestId('char-count')).toHaveTextContent('10자');
    });

    it('이모지와 한글 혼합 입력이 올바르게 처리되어야 함', async () => {
      render(<KoreanTextInput onTextChange={mockOnTextChange} />);

      const textarea = screen.getByTestId('korean-textarea');

      await userEvent.type(textarea, '안녕하세요 👋 반갑습니다 😊');

      expect(textarea).toHaveValue('안녕하세요 👋 반갑습니다 😊');
    });
  });

  describe('입력 제한 및 검증', () => {
    it('최대 길이 제한이 올바르게 동작해야 함', async () => {
      render(<KoreanTextInput onTextChange={mockOnTextChange} maxLength={10} />);

      const textarea = screen.getByTestId('korean-textarea');

      // 10자 초과 입력 시도
      await userEvent.type(textarea, '이것은 열 글자를 초과하는 긴 텍스트입니다');

      expect(textarea.value.length).toBeLessThanOrEqual(10);
      expect(screen.getByText('/ 10자')).toBeInTheDocument();
    });

    it('빈 입력에 대한 적절한 플레이스홀더가 표시되어야 함', () => {
      render(<KoreanTextInput placeholder="여기에 한국어를 입력하세요" />);

      const textarea = screen.getByTestId('korean-textarea');

      expect(textarea).toHaveAttribute('placeholder', '여기에 한국어를 입력하세요');
    });

    it('한국어 텍스트 유효성 검증이 올바르게 동작해야 함', async () => {
      render(<KoreanTextInput onTextChange={mockOnTextChange} />);

      const textarea = screen.getByTestId('korean-textarea');

      await userEvent.type(textarea, '한국어 테스트');

      expect(textarea.value).toBeValidKoreanText();
    });
  });

  describe('접근성 (Accessibility)', () => {
    it('스크린 리더를 위한 적절한 라벨이 설정되어야 함', () => {
      render(<KoreanTextInput />);

      const textarea = screen.getByTestId('korean-textarea');

      expect(textarea).toHaveAttribute('aria-label', '한국어 텍스트 입력');
    });

    it('키보드 네비게이션이 올바르게 동작해야 함', async () => {
      render(<KoreanTextInput onTextChange={mockOnTextChange} />);

      const textarea = screen.getByTestId('korean-textarea');

      // Tab으로 포커스 이동
      await userEvent.tab();

      expect(textarea).toHaveFocus();

      // Enter로 줄바꿈
      await userEvent.type(textarea, '첫 줄{enter}둘째 줄');

      expect(textarea).toHaveValue('첫 줄\n둘째 줄');
    });

    it('접근성 기준을 충족해야 함', async () => {
      const { container } = render(<KoreanTextInput />);

      await expect(container).toBeAccessible();
    });
  });

  describe('반응형 디자인', () => {
    it('모바일 화면에서 적절한 크기를 가져야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.mobile.width, responsivePresets.mobile.height);

      render(<KoreanTextInput />);

      const textarea = screen.getByTestId('korean-textarea');

      expect(textarea).toBeResponsive('mobile');
    });

    it('태블릿 화면에서 적절한 크기를 가져야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.tablet.width, responsivePresets.tablet.height);

      render(<KoreanTextInput />);

      const textarea = screen.getByTestId('korean-textarea');

      expect(textarea).toBeResponsive('tablet');
    });

    it('데스크톱 화면에서 적절한 크기를 가져야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.desktop.width, responsivePresets.desktop.height);

      render(<KoreanTextInput />);

      const textarea = screen.getByTestId('korean-textarea');

      expect(textarea).toBeResponsive('desktop');
    });
  });

  describe('테마 지원', () => {
    it('라이트 테마에서 적절한 스타일이 적용되어야 함', () => {
      koreanTestHelpers.switchTheme('light');

      const { container } = render(<KoreanTextInput />);

      expect(container.firstChild).toSupportTheme('light');
    });

    it('다크 테마에서 적절한 스타일이 적용되어야 함', () => {
      koreanTestHelpers.switchTheme('dark');

      const { container } = render(<KoreanTextInput />);

      expect(container.firstChild).toSupportTheme('dark');
    });
  });

  describe('성능 테스트', () => {
    it('한국어 입력 처리 성능이 적절해야 함', async () => {
      const startTime = performance.now();

      render(<KoreanTextInput onTextChange={mockOnTextChange} />);

      const textarea = screen.getByTestId('korean-textarea');

      // 100자 한국어 입력
      const longKoreanText = '안녕하세요. '.repeat(20); // 100자
      await userEvent.type(textarea, longKoreanText);

      const endTime = performance.now();
      const processingTime = endTime - startTime;

      expect(processingTime).toBeLessThan(1000); // 1초 이내
      expect(textarea).toHaveValue(longKoreanText);
    });

    it('조합 이벤트 처리 성능이 적절해야 함', async () => {
      render(<KoreanTextInput onTextChange={mockOnTextChange} />);

      const textarea = screen.getByTestId('korean-textarea');

      const startTime = performance.now();

      // 여러 조합 이벤트를 빠르게 발생
      for (let i = 0; i < 50; i++) {
        await koreanTestHelpers.simulateKoreanIME(textarea, `한${i}`);
      }

      const endTime = performance.now();
      const processingTime = endTime - startTime;

      expect(processingTime).toBeLessThan(500); // 500ms 이내
    });
  });
});